// Сайт лида на диске: создание, пересборка, фото, история правок, архив и публикация.
// Папка сайта: data/sites/<slug>/ — site.json (служебное), content.json, custom.css, history.json
// и www/ — то, что видит посетитель (index.html и assets/). Наружу уходит только www/.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { DATA, ROOT, cfg } from '../lib/config.mjs';
import { isLang, L } from '../lib/i18n.mjs';
import { UserError } from '../lib/claude.mjs';
import { buildContent, validateContent } from './content.mjs';
import { resolvePack, genericPack, slugId } from './niche.mjs';
import { generate as generateImage } from '../lib/imagegen.mjs';
import { zip } from '../lib/zip.mjs';
import { putObject, publicUrl, TYPES } from '../lib/s3.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url));

const SITES = () => path.join(DATA, 'sites');
const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
export const leadKey = lead => Object.entries(lead.sources || {}).map(([k, v]) => `${k}:${v}`)[0] || '';
export const slugOf = key => key.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const dir = slug => { if (!SLUG.test(slug)) throw new UserError(L('Неверный адрес сайта'), 'bad_slug'); return path.join(SITES(), slug); };
const readJson = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1));
const stamp = () => Date.now().toString(36);

// ── шаблоны ──
let tplCache = null;
export async function templates() {
  if (!tplCache) {
    const files = fs.readdirSync(path.join(DIR, 'templates')).filter(f => f.endsWith('.mjs') && !f.startsWith('_')).sort();
    tplCache = Object.fromEntries((await Promise.all(files.map(f => import('./templates/' + f)))).map(m => [m.meta.key, m]));
  }
  return tplCache;
}
export const templateList = async () => Object.values(await templates()).map(t => ({ ...t.meta, name: L(t.meta.name), about: L(t.meta.about) }));
async function tpl(key) { const t = (await templates())[key]; if (!t) throw new UserError(L('Нет шаблона «{key}»', { key }), 'no_template'); return t; }

// ── чтение и запись ──
export function readSite(slug) {
  const d = dir(slug); const meta = readJson(path.join(d, 'site.json')); if (!meta) return null;
  let css = ''; try { css = fs.readFileSync(path.join(d, 'custom.css'), 'utf8'); } catch {}
  return { meta, content: readJson(path.join(d, 'content.json')), css, history: readJson(path.join(d, 'history.json'), []).length };
}
function save(slug, { meta, content, css }) {
  const d = dir(slug); fs.mkdirSync(path.join(d, 'www', 'assets'), { recursive: true });
  if (meta) writeJson(path.join(d, 'site.json'), { ...meta, updatedAt: new Date().toISOString() });
  if (content) writeJson(path.join(d, 'content.json'), content);
  if (css !== undefined) fs.writeFileSync(path.join(d, 'custom.css'), css);
}
export function listSites() {
  let names = []; try { names = fs.readdirSync(SITES()); } catch {}
  return names.map(n => readJson(path.join(SITES(), n, 'site.json'))).filter(Boolean)
    .map(m => ({ slug: m.slug, key: m.key, name: m.name, template: m.template, niche: m.niche, mode: m.mode, createdAt: m.createdAt, updatedAt: m.updatedAt, publishedUrl: m.publishedUrl || '', run: m.run || '', city: m.city || '' }))
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

// Собираем index.html из контента. В ручном режиме страница правится напрямую, и шаблон её не перезаписывает.
export async function render(slug) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  const t = await tpl(site.meta.template); const www = path.join(dir(slug), 'www');
  for (const f of t.meta.fonts) { const to = path.join(www, 'assets', f); if (!fs.existsSync(to)) fs.copyFileSync(path.join(DIR, 'fonts', f), to); }
  if (site.meta.mode !== 'custom') fs.writeFileSync(path.join(www, 'index.html'), t.render(site.content, { css: site.css }));
}

// ── история: один шаг на одно действие человека ──
const HISTORY = 30;
export function snapshot(slug, label) {
  const d = dir(slug); const site = readSite(slug); if (!site) return;
  const list = readJson(path.join(d, 'history.json'), []);
  const item = { at: new Date().toISOString(), label, content: site.content, css: site.css, template: site.meta.template, mode: site.meta.mode };
  if (site.meta.mode === 'custom') item.html = fs.readFileSync(path.join(d, 'www', 'index.html'), 'utf8');
  list.push(item); while (list.length > HISTORY) list.shift();
  writeJson(path.join(d, 'history.json'), list);
}
export async function undo(slug) {
  const d = dir(slug); const list = readJson(path.join(d, 'history.json'), []);
  const item = list.pop(); if (!item) throw new UserError(L('Отменять нечего'), 'no_history');
  const site = readSite(slug);
  save(slug, { meta: { ...site.meta, template: item.template, mode: item.mode }, content: item.content, css: item.css });
  writeJson(path.join(d, 'history.json'), list);
  if (item.mode === 'custom' && item.html) fs.writeFileSync(path.join(d, 'www', 'index.html'), item.html);
  await render(slug);
  return item.label;
}

// ── фото ──
const poolDir = (niche, template) => path.join(DATA, 'photos', slugId(niche), template);
const seedOf = key => [...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
function putAsset(slug, slot, bytes, ext, fresh = false) {
  const name = `${slot}${fresh ? '-' + stamp() : ''}.${ext.replace(/^\./, '').toLowerCase()}`;
  fs.mkdirSync(path.join(dir(slug), 'www', 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir(slug), 'www', 'assets', name), bytes);
  return 'assets/' + name;
}
const setSlot = (content, slot, url) => { if (slot.startsWith('svc-')) { const s = content.services.find(x => 'svc-' + x.id === slot); if (s) s.photo = url; } else content.img[slot] = url; };
const getSlot = (content, slot) => slot.startsWith('svc-') ? content.services.find(x => 'svc-' + x.id === slot)?.photo || '' : content.img[slot] || '';
// Какие места под фото есть у сайта на этом шаблоне.
export async function slotsOf(meta, content) {
  const t = await tpl(meta.template);
  const list = Object.entries(t.meta.slots).map(([slot, s]) => ({ slot, ...s, label: L(s.label) }));
  if (t.meta.servicePhotos) for (const s of content.services) list.push({ slot: 'svc-' + s.id, label: s.title, ...t.meta.servicePhotos, service: s.id });
  return list;
}
// Заполняем пустые места: сначала сгенерированный набор ниши, потом готовые фото из пака.
async function fillPhotos(slug, meta, content) {
  const pool = poolDir(meta.niche, meta.template); let files = []; try { files = fs.readdirSync(pool); } catch {}
  const seed = seedOf(meta.key); const fromStock = [];
  for (const { slot } of await slotsOf(meta, content)) {
    if (getSlot(content, slot)) continue;
    const variants = files.filter(f => f.startsWith(slot + '-')).sort();
    let src = variants.length ? path.join(pool, variants[seed % variants.length]) : '';
    // Готовые фото ниши: sites/stock/<ниша>/<шаблон>/<место>.jpg, затем sites/stock/<ниша>/<место>.jpg.
    if (!src) for (const d of [path.join(DIR, 'stock', meta.niche, meta.template), path.join(DIR, 'stock', meta.niche)]) {
      let names = []; try { names = fs.readdirSync(d); } catch {}
      const f = names.find(n => /\.(jpe?g|png|webp)$/i.test(n) && n.replace(/\.[^.]+$/, '') === slot);
      if (f) { src = path.join(d, f); fromStock.push(slot); break; }
    }
    if (!src && meta.stock?.[slot]) { const f = path.resolve(ROOT, meta.stock[slot]); if (f.startsWith(ROOT) && fs.existsSync(f)) { src = f; fromStock.push(slot); } }
    if (src) setSlot(content, slot, putAsset(slug, slot, fs.readFileSync(src), path.extname(src)));
  }
  return fromStock;
}
// Подпись об авторах стоковых снимков нужна, пока на сайте остался хоть один из них.
function dropStock(meta, content, slots) {
  meta.stockSlots = (meta.stockSlots || []).filter(s => !slots.includes(s));
  if (!meta.stockSlots.length) content.credits = '';
}
// Задания на генерацию: что снято (из пака) + как кадрировать (из шаблона) + общий стиль ниши.
export async function photoJobs(slug, only = null) {
  const { meta, content } = readSite(slug); const p = meta.photo || {}; const jobs = [];
  for (const s of await slotsOf(meta, content)) {
    if (only && !only.includes(s.slot)) continue;
    const subject = s.service ? p.services?.[s.service] : p[s.slot] || p[s.from] || '';
    if (!subject) continue;
    jobs.push({ slot: s.slot, label: s.label, ratio: s.ratio, prompt: [subject, s.hint, p.style].filter(Boolean).join(' ') });
  }
  return jobs;
}
export async function generatePhotos(slug, { slots = null, prompt = '', onStep = () => {}, snap = true } = {}) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  let jobs = await photoJobs(slug, slots);
  // Своё описание кадра для одного места: стиль ниши и кадрирование шаблона добавляем сами.
  if (prompt && slots?.length === 1) {
    const s = (await slotsOf(site.meta, site.content)).find(x => x.slot === slots[0]);
    if (!s) throw new UserError(L('У этого шаблона нет места «{slot}»', { slot: slots[0] }), 'no_slot');
    jobs = [{ slot: s.slot, label: s.label, ratio: s.ratio, prompt: [prompt, s.hint, site.meta.photo?.style].filter(Boolean).join(' ') }];
  }
  if (!jobs.length) throw new UserError(L('Для этой ниши нет заданий на фото. Опиши нужный кадр словами.'), 'no_jobs');
  if (snap) snapshot(slug, L('Новые фото'));
  const { meta, content } = site; const pool = poolDir(meta.niche, meta.template); const done = [];
  for (const [i, job] of jobs.entries()) {
    onStep({ slot: job.slot, label: job.label, at: i + 1, of: jobs.length });
    const { bytes, ext } = await generateImage(job);
    setSlot(content, job.slot, putAsset(slug, job.slot, bytes, ext, true));
    // Кладём и в общий набор ниши: следующим сайтам этой ниши фото достанутся без новой генерации.
    if (!prompt) { fs.mkdirSync(pool, { recursive: true }); fs.writeFileSync(path.join(pool, `${job.slot}-${stamp()}.${ext}`), bytes); }
    done.push(job.slot);
    save(slug, { content });
  }
  dropStock(meta, content, done);
  save(slug, { meta, content }); await render(slug);
  return done;
}
export async function uploadPhoto(slug, slot, bytes, ext) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  if (!/^(jpe?g|png|webp)$/i.test(ext)) throw new UserError(L('Подойдут файлы JPG, PNG и WebP'), 'bad_type');
  if (!(await slotsOf(site.meta, site.content)).some(s => s.slot === slot)) throw new UserError(L('У этого шаблона нет места «{slot}»', { slot }), 'no_slot');
  snapshot(slug, L('Своё фото'));
  setSlot(site.content, slot, putAsset(slug, slot, bytes, ext, true));
  dropStock(site.meta, site.content, [slot]);
  save(slug, { meta: site.meta, content: site.content }); await render(slug);
}

// ── создание ──
export async function createSite({ lead, run = {}, runId = '', template = '', nicheKey = 'auto', preview = true, allowGenerate = true, sample, lang = run.lang } = {}) {
  lang = isLang(lang) ? lang : 'ru';
  const key = leadKey(lead); if (!key) throw new UserError(L('У компании нет номера карточки'), 'no_key');
  const slug = slugOf(key); const warnings = [];
  let pack;
  try { pack = await resolvePack({ run, lead, nicheKey, allowGenerate, sample, lang }); }
  catch (e) { if (!(e instanceof UserError)) throw e; pack = genericPack(run.niche, lang); warnings.push(L('Тексты ниши собраны по общему образцу: {detail}', { detail: e.message })); }
  const all = await templates();
  const tKey = template && all[template] ? template : pack.kind === 'venue' && all.supra ? 'supra' : 'master';
  const { content, stock } = buildContent(lead, pack, { city: run.city, preview, lang, studio: { name: cfg('STUDIO_NAME'), url: cfg('STUDIO_URL') } });
  const old = readSite(slug);
  if (old) snapshot(slug, L('Сайт пересобран заново'));
  const [brand] = lead.name.split(',');
  const meta = { slug, key, name: lead.name, run: runId, query: run.niche || '', city: run.city || '', template: tKey, niche: pack.key, nicheName: pack.what || '', lang, mode: 'template',
    createdAt: old?.meta.createdAt || new Date().toISOString(), publicSlug: old?.meta.publicSlug || `${slugId(brand)}-${slugId(run.city || '')}-${key.slice(-4)}`.replace(/-+/g, '-'),
    publishedUrl: old?.meta.publishedUrl || '', stock, photo: { style: pack.photoStyle || '', ...(pack.photoPrompts || {}) }, generic: !!pack.generic };
  fs.rmSync(path.join(dir(slug), 'www', 'index.html'), { force: true });
  meta.stockSlots = await fillPhotos(slug, meta, content);
  if (!meta.stockSlots.length) content.credits = '';
  save(slug, { meta, content, css: old?.css || '' });
  if (!old) writeJson(path.join(dir(slug), 'history.json'), []);
  await render(slug);
  return { slug, warnings, template: tKey, niche: pack.key };
}

// ── правки ──
// mutate получает копию контента и меняет её; если после правки контент не годится для шаблона, ничего не сохраняем.
export async function updateContent(slug, mutate, label = L('Правка'), { snap = true } = {}) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  if (site.meta.mode === 'custom') throw new UserError(L('Сайт в ручном режиме: его страница правится напрямую, а не через поля контента.'), 'custom_mode');
  const next = structuredClone(site.content); await mutate(next);
  const errors = validateContent(next); if (errors.length) throw new UserError('Правка не подходит: ' + errors.join('; '), 'invalid');
  if (snap) snapshot(slug, label);
  save(slug, { meta: site.meta, content: next }); await render(slug);
  return next;
}
export async function setCss(slug, css, { snap = true } = {}) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  if (site.meta.mode === 'custom') throw new UserError(L('Сайт в ручном режиме: стили правятся прямо в странице.'), 'custom_mode');
  if (css.length > 60000) throw new UserError(L('Слишком много стилей'), 'too_big');
  if (snap) snapshot(slug, L('Стили'));
  save(slug, { meta: site.meta, css }); await render(slug);
}
export async function setTemplate(slug, key, { snap = true } = {}) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  await tpl(key);
  if (snap) snapshot(slug, L('Смена шаблона'));
  const meta = { ...site.meta, template: key, mode: 'template' };
  meta.stockSlots = [...new Set([...(meta.stockSlots || []), ...await fillPhotos(slug, meta, site.content)])];
  save(slug, { meta, content: site.content }); await render(slug);
}
// Ручной режим: страница правится как код. Обратно в шаблонный возвращает смена шаблона или отмена.
export function readHtml(slug) { return fs.readFileSync(path.join(dir(slug), 'www', 'index.html'), 'utf8'); }
export function editHtml(slug, oldText, newText, { snap = true } = {}) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  const html = readHtml(slug); const n = html.split(oldText).length - 1;
  if (!oldText || n === 0) throw new UserError('Такого фрагмента в странице нет. Прочитай страницу и возьми фрагмент точно как в ней.', 'no_match');
  if (n > 1) throw new UserError(`Фрагмент встречается ${n} раза. Возьми больше окружающего текста, чтобы он был один.`, 'ambiguous');
  if (snap) snapshot(slug, L('Правка кода'));
  fs.writeFileSync(path.join(dir(slug), 'www', 'index.html'), html.replace(oldText, () => newText));
  save(slug, { meta: { ...site.meta, mode: 'custom' } });
}
export function deleteSite(slug) { fs.rmSync(dir(slug), { recursive: true, force: true }); }

// ── выдача наружу ──
function walk(base, rel = '') {
  return fs.readdirSync(path.join(base, rel), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(base, path.join(rel, e.name)) : [path.join(rel, e.name)]);
}
// В архив и на хостинг идут только файлы, на которые страница ссылается: старые версии фото остаются для отмены.
function publicFiles(slug) {
  const www = path.join(dir(slug), 'www'); const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
  return walk(www).map(f => f.split(path.sep).join('/')).filter(f => f === 'index.html' || html.includes(f)).map(name => ({ name, data: fs.readFileSync(path.join(www, name)) }));
}
export function zipSite(slug) { if (!readSite(slug)) throw new UserError(L('Сайт не найден'), 'no_site'); return zip(publicFiles(slug)); }
export async function publishSite(slug, { onStep = () => {}, put = putObject } = {}) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  for (const k of ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY', 'S3_SECRET_KEY', 'S3_PUBLIC_URL']) if (!cfg(k)) throw new UserError(L('Публикация не настроена: заполни блок «Публикация» в настройках.'), 'no_publish');
  const files = publicFiles(slug); const folder = site.meta.publicSlug;
  // Страница уходит последней: пока не загрузились фото и шрифты, старая версия остаётся целой.
  files.sort((a, b) => (a.name === 'index.html') - (b.name === 'index.html'));
  for (const [i, f] of files.entries()) {
    onStep({ at: i + 1, of: files.length, name: f.name });
    await put({ key: `${folder}/${f.name}`, body: f.data, type: TYPES[path.extname(f.name).toLowerCase()] || 'application/octet-stream' });
  }
  const url = publicUrl(folder);
  save(slug, { meta: { ...site.meta, publishedUrl: url, publishedAt: new Date().toISOString() } });
  return url;
}
