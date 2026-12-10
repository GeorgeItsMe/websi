// Локальный сервер кабинета. Слушает только 127.0.0.1: ключи и данные не покидают машину.
// Отдаёт кабинет (/lk/), готовые сайты (/s/<slug>/) и API (/api/…).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { ROOT, DATA, status as settingsStatus, save as saveSettings, ready, cfg } from './lib/config.mjs';
import { UserError, ask, textOf } from './lib/claude.mjs';
import { L, P, LANGS, isLang, withLang, currentLang } from './lib/i18n.mjs';
import { scoreAll } from './lib/score.mjs';
import { listRuns, readRun, findLead, leadStates, setLeadState } from './lib/store.mjs';
import { TYPES, putObject, publicUrl } from './lib/s3.mjs';
import * as build from './sites/build.mjs';
import { runAgent, readChat, resetChat, applyChanges } from './sites/agent.mjs';
import { personalize } from './sites/copy.mjs';
import { draft, draftAi } from './sites/outreach.mjs';
import { listPacks } from './sites/niche.mjs';

const json = (res, code, body) => { const b = JSON.stringify(body); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(b) }); res.end(b); };
const fail = (res, e) => e instanceof UserError ? json(res, e.code === 'busy' ? 409 : 400, { error: e.message, code: e.code }) : (console.error(e), json(res, 500, { error: L('Внутренняя ошибка: {detail}', { detail: e?.message || e }), code: 'internal' }));
async function body(req, limit = 1 << 20) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > limit) throw new UserError(L('Слишком большой запрос'), 'too_big'); chunks.push(c); }
  return Buffer.concat(chunks);
}
async function jsonBody(req) { const b = await body(req); if (!b.length) return {}; try { return JSON.parse(b.toString('utf8')); } catch { throw new UserError(L('Запрос не в формате JSON'), 'bad_json'); } }
// Долгие операции отдают ход работы построчно: по JSON-объекту в строке, последняя — done или error.
function progress(res) {
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  const send = o => { if (!res.writableEnded) res.write(JSON.stringify(o) + '\n'); };
  return { send, done: o => { send({ type: 'done', ...o }); res.end(); }, error: e => { if (!(e instanceof UserError)) console.error(e); send({ type: 'error', message: e instanceof UserError ? e.message : L('Внутренняя ошибка: {detail}', { detail: e?.message || e }), code: e?.code || 'internal' }); res.end(); } };
}
// Один сайт — одна операция за раз: иначе правки агента и генерация фото перетрут друг друга.
const busy = new Set();
async function locked(slug, fn) { if (busy.has(slug)) throw new UserError(L('С этим сайтом уже идёт другая операция. Дождись её окончания.'), 'busy'); busy.add(slug); try { return await fn(); } finally { busy.delete(slug); } }

// ── статика ──
function file(res, base, rel, extra = {}) {
  const f = path.normalize(path.join(base, rel)); if (f !== base && !f.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
  let target = f; try { if (fs.statSync(target).isDirectory()) target = path.join(target, 'index.html'); } catch {}
  if (!fs.existsSync(target)) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(target).toLowerCase()] || 'application/octet-stream', 'content-length': fs.statSync(target).size, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra });
  fs.createReadStream(target).pipe(res);
}
// Готовые сайты отдаёт отдельный порт. Для браузера это другой источник, поэтому скрипты сайта
// (в том числе написанные агентом) не могут обратиться к API кабинета, а сам сайт ведёт себя как на настоящем хостинге.
let sitesOrigin = '';

// ── сбор компаний: отдельный процесс pipeline/run.mjs ──
const job = { status: 'idle', lines: [], niche: '', city: '', runId: '', error: '', child: null, listeners: new Set() };
const jobInfo = () => ({ status: job.status, niche: job.niche, city: job.city, runId: job.runId, error: job.error, lines: job.lines.slice(-200) });
const tell = ev => { for (const l of job.listeners) l(ev); };
function startCollect({ niche, city, limit, gis2, sources, lang }) {
  if (job.status === 'running') throw new UserError(L('Сбор уже идёт. Дождись окончания или останови его.'), 'busy');
  niche = String(niche || '').trim(); city = String(city || '').trim();
  if (!niche || !city) throw new UserError(L('Укажи нишу и город'), 'empty');
  if ((niche + city).length > 160) throw new UserError(L('Слишком длинный запрос'), 'too_big');
  const maps = (Array.isArray(sources) ? sources : []).filter(x => ['yandex', 'gis2', 'google'].includes(x));
  if (!maps.length) maps.push('yandex', ...(gis2 ? ['gis2'] : []));
  const args = [path.join(ROOT, 'pipeline', 'run.mjs'), niche, city, '--limit', String(Math.min(1000, Math.max(5, +limit || 100))), '--sources', maps.join(','), '--lang', isLang(lang) ? lang : 'ru'];
  const before = new Set(listRuns().map(r => r.id + r.collectedAt));
  Object.assign(job, { status: 'running', lines: [], niche, city, runId: '', error: '' });
  // Журнал сбора пишется на языке кабинета того, кто его запустил.
  const child = job.child = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, WEBSI_LANG: currentLang() } });
  const uiLang = currentLang();
  const onData = buf => { for (const raw of buf.toString('utf8').split('\n')) { const line = raw.replace(/^·\s*/, '').trim(); if (line) { job.lines.push(line); tell({ type: 'line', line }); } } };
  child.stdout.on('data', onData); child.stderr.on('data', onData);
  child.on('error', e => withLang(uiLang, () => { Object.assign(job, { status: 'error', error: L('Не удалось запустить сбор: {detail}', { detail: e.message }), child: null }); tell({ type: 'status', ...jobInfo() }); }));
  child.on('exit', code => withLang(uiLang, () => {
    const fresh = listRuns().find(r => !before.has(r.id + r.collectedAt));
    if (job.stopped) Object.assign(job, { status: 'idle', error: '', stopped: false });
    else if (code === 0 && fresh) Object.assign(job, { status: 'done', runId: fresh.id });
    else Object.assign(job, { status: 'error', error: code === 2 ? L('Ничего не найдено. Проверь нишу и город.') : L('Сбор завершился с ошибкой. Подробности — в последних строках хода работы.') });
    job.child = null; tell({ type: 'status', ...jobInfo() });
  }));
}

// ── API ──
const sampleOf = run => ({ categories: [...new Set(run.leads.flatMap(l => l.categories || []))].slice(0, 20), names: run.leads.slice(0, 8).map(l => l.name) });
async function siteView(slug) {
  const site = build.readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  const found = findLead(site.meta.key, site.meta.run) || findLead(site.meta.key);
  return { ...site, chat: readChat(slug), slots: await build.slotsOf(site.meta, site.content), jobs: (await build.photoJobs(slug)).map(j => ({ slot: j.slot, prompt: j.prompt })),
    url: `${sitesOrigin}/s/${slug}/`, busy: busy.has(slug), lead: found ? { name: found.lead.name, status: found.lead.site?.status, phones: found.lead.phones, runId: found.runId } : null };
}

async function api(req, res, url) {
  const p = url.pathname.replace(/\/+$/, ''); const m = req.method;
  if (p === '/api/state' && m === 'GET') return json(res, 200, { sitesOrigin, lang: currentLang(), langs: Object.fromEntries(Object.entries(LANGS).map(([k, v]) => [k, v.name])), settings: settingsStatus(), runs: listRuns(), sites: build.listSites(), templates: await build.templateList(), niches: await listPacks(), job: jobInfo(), states: leadStates() });
  let r;
  if ((r = /^\/api\/runs\/([^/]+)$/.exec(p)) && m === 'GET') { const run = readRun(decodeURIComponent(r[1])); return run ? json(res, 200, { ...run, lang: run.lang || 'ru', leads: scoreAll(run.leads.map(l => ({ ...l }))) }) : json(res, 404, { error: L('Сбор не найден') }); }

  if (p === '/api/collect' && m === 'POST') { startCollect(await jsonBody(req)); return json(res, 200, jobInfo()); }
  if (p === '/api/collect/stop' && m === 'POST') { if (job.child) { job.stopped = true; job.child.kill('SIGTERM'); } return json(res, 200, { ok: true }); }
  if (p === '/api/collect/events' && m === 'GET') {
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' });
    const send = ev => res.write(`data: ${JSON.stringify(ev)}\n\n`);
    send({ type: 'status', ...jobInfo() }); job.listeners.add(send);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => { job.listeners.delete(send); clearInterval(ping); }); return;
  }

  if (p === '/api/settings' && m === 'GET') return json(res, 200, settingsStatus());
  if (p === '/api/settings' && m === 'POST') { try { saveSettings((await jsonBody(req)).values || {}); } catch (e) { throw new UserError(e.message, 'bad_setting'); } return json(res, 200, settingsStatus()); }
  if (p === '/api/settings/check' && m === 'POST') return json(res, 200, await check((await jsonBody(req)).what));

  if (p === '/api/leads/state' && m === 'POST') { const b = await jsonBody(req); try { return json(res, 200, setLeadState(String(b.key || ''), b)); } catch (e) { throw new UserError(e.message, 'bad_state'); } }

  if (p === '/api/sites' && m === 'GET') return json(res, 200, build.listSites());
  if (p === '/api/sites' && m === 'POST') {
    const b = await jsonBody(req); const found = findLead(String(b.key || ''), b.run || undefined);
    if (!found) throw new UserError(L('Компания не найдена в сборах'), 'no_lead');
    const slug = build.slugOf(String(b.key)); const out = progress(res);
    try {
      await locked(slug, async () => {
        out.send({ type: 'step', note: L('Подбираю тексты для ниши') });
        const made = await build.createSite({ lead: found.lead, run: found.run, runId: found.runId, template: b.template || '', nicheKey: b.niche || 'auto', sample: sampleOf(found.run) });
        if (b.ai) {
          out.send({ type: 'step', note: L('Пишу тексты под компанию') });
          try { await personalize(made.slug, found.lead); } catch (e) { if (!(e instanceof UserError)) throw e; made.warnings.push(L('Тексты под компанию не написаны: {detail}', { detail: e.message })); }
        }
        out.done(made);
      });
    } catch (e) { out.error(e); }
    return;
  }
  if ((r = /^\/api\/sites\/([a-z0-9-]+)(?:\/([a-z/]+))?$/.exec(p))) {
    const slug = r[1], act = r[2] || '';
    if (!act && m === 'GET') return json(res, 200, await siteView(slug));
    if (!act && m === 'DELETE') { await locked(slug, async () => { resetChat(slug); build.deleteSite(slug); }); return json(res, 200, { ok: true }); }
    if (act === 'chat' && m === 'POST') {
      const { text } = await jsonBody(req); const out = progress(res); const ctl = new AbortController(); res.on('close', () => { if (!res.writableEnded) ctl.abort(); });
      try { await locked(slug, async () => out.done(await runAgent({ slug, text, signal: ctl.signal, onEvent: out.send }))); } catch (e) { out.error(e); }
      return;
    }
    if (act === 'chat/reset' && m === 'POST') { resetChat(slug); return json(res, 200, { ok: true }); }
    if (act === 'undo' && m === 'POST') return json(res, 200, { undone: await locked(slug, () => build.undo(slug)) });
    if (act === 'template' && m === 'POST') { const { template } = await jsonBody(req); await locked(slug, () => build.setTemplate(slug, String(template))); return json(res, 200, { ok: true }); }
    if (act === 'content' && m === 'POST') { const { changes, label } = await jsonBody(req); if (!Array.isArray(changes)) throw new UserError(L('Нужен список изменений'), 'empty'); await locked(slug, () => build.updateContent(slug, c => applyChanges(c, changes), String(label || L('Правка вручную')).slice(0, 80))); return json(res, 200, { ok: true }); }
    if (act === 'texts' && m === 'POST') {
      const site = build.readSite(slug); const found = site && (findLead(site.meta.key, site.meta.run) || findLead(site.meta.key));
      if (!found) throw new UserError(L('Компания этого сайта не найдена в сборах'), 'no_lead');
      await locked(slug, () => personalize(slug, found.lead)); return json(res, 200, { ok: true });
    }
    if (act === 'photos' && m === 'POST') {
      const b = await jsonBody(req); const out = progress(res);
      try { await locked(slug, async () => out.done({ slots: await build.generatePhotos(slug, { slots: Array.isArray(b.slots) && b.slots.length ? b.slots.map(String) : null, prompt: String(b.prompt || '').trim(), onStep: s => out.send({ type: 'step', note: L('Фото {at} из {of}: {label}', s), ...s }) }) })); } catch (e) { out.error(e); }
      return;
    }
    if (act === 'photo' && m === 'PUT') {
      const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[(req.headers['content-type'] || '').split(';')[0]];
      if (!ext) throw new UserError(L('Подойдут файлы JPG, PNG и WebP'), 'bad_type');
      const bytes = await body(req, 15 << 20); await locked(slug, () => build.uploadPhoto(slug, String(url.searchParams.get('slot') || ''), bytes, ext)); return json(res, 200, { ok: true });
    }
    if (act === 'zip' && m === 'GET') { const z = build.zipSite(slug); const name = build.readSite(slug).meta.publicSlug || slug; res.writeHead(200, { 'content-type': 'application/zip', 'content-length': z.length, 'content-disposition': `attachment; filename="${name}.zip"` }); return res.end(z); }
    if (act === 'publish' && m === 'POST') {
      const out = progress(res);
      try { await locked(slug, async () => out.done({ url: await build.publishSite(slug, { onStep: s => out.send({ type: 'step', note: L('Загружаю {at} из {of}', s), ...s }) }) })); } catch (e) { out.error(e); }
      return;
    }
    if (act === 'message' && m === 'GET') {
      const site = build.readSite(slug); const found = site && (findLead(site.meta.key, site.meta.run) || findLead(site.meta.key));
      if (!found) throw new UserError(L('Компания этого сайта не найдена в сборах'), 'no_lead');
      return json(res, 200, url.searchParams.get('ai') ? await draftAi({ lead: found.lead, site: site.meta }) : draft({ lead: found.lead, site: site.meta }));
    }
  }
  json(res, 404, { error: L('Нет такого адреса'), code: 'not_found' });
}

// Проверка подключений настоящим запросом: по ключу Claude — один короткий ответ, по хранилищу — пробный файл.
async function check(what) {
  if (what === 'claude') { const msg = await ask({ messages: [{ role: 'user', content: 'Reply with the single word: OK' }], maxTokens: 2000, effort: 'low' }); return { ok: true, note: L('Claude ответил: «{reply}». Модель {model}.', { reply: textOf(msg).slice(0, 60), model: msg.model }) }; }
  if (what === 'publish') {
    if (!ready().publish) throw new UserError(L('Заполни все поля блока «Публикация».'), 'no_publish');
    const body = Buffer.from('<!doctype html><meta charset="utf-8"><title>websi</title>OK');
    await putObject({ key: 'websi-check/index.html', body, type: 'text/html; charset=utf-8' });
    const url = publicUrl('websi-check');
    try { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); if (!r.ok) return { ok: false, note: L('Файл загружен, но по адресу {url} он не открывается (ошибка {status}). Открой бакету публичный доступ на чтение и проверь публичный адрес.', { url, status: r.status }) }; }
    catch { return { ok: false, note: L('Файл загружен, но адрес {url} не отвечает. Проверь публичный адрес бакета.', { url }) }; }
    return { ok: true, note: L('Работает: {url}', { url }) };
  }
  if (what === 'image') return ready().image ? { ok: true, note: L('Ключ задан. Генерация платная, поэтому проверяется первым настоящим фото.') } : { ok: false, note: L('Выбери сервис и задай ключ.') };
  throw new UserError(L('Нечего проверять'), 'empty');
}

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
function siteFile(req, res) {
  if (!LOCAL.test(req.headers.host || '') || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(403); return res.end(); }
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  const s = /^\/s\/([a-z0-9-]+)(\/.*)?$/.exec(p);
  if (!s) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
  if (!s[2]) { res.writeHead(302, { location: `/s/${s[1]}/` }); return res.end(); }
  file(res, path.join(DATA, 'sites', s[1], 'www'), s[2].slice(1), { 'access-control-allow-origin': '*' });
}
const listen = (server, port, host) => new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, host, () => resolve(server.address().port)); });

export async function start({ port = +process.env.PORT || 4400, host = '127.0.0.1' } = {}) {
  const server = http.createServer((req, res) => withLang(/(?:^|;\s*)websi-lang=([a-z]{2})/.exec(req.headers.cookie || '')?.[1], async () => {
    try {
      // Защита от чужих страниц: принимаем только запросы на свой локальный адрес и со своего же источника.
      if (!LOCAL.test(req.headers.host || '')) { res.writeHead(403); return res.end(); }
      const url = new URL(req.url, 'http://' + req.headers.host); const p = decodeURIComponent(url.pathname);
      if (p.startsWith('/api/')) {
        const origin = req.headers.origin, from = req.headers['sec-fetch-site'];
        if ((origin && origin !== 'http://' + req.headers.host) || (from && from !== 'same-origin' && from !== 'none')) return json(res, 403, { error: L('Запрос с чужой страницы отклонён'), code: 'origin' });
        if (req.method === 'POST' && !(req.headers['content-type'] || '').startsWith('application/json')) return json(res, 415, { error: L('Нужен JSON'), code: 'type' });
        return await api(req, res, url);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      if (p === '/' || p === '/lk') { res.writeHead(302, { location: '/lk/' }); return res.end(); }
      if (p.startsWith('/lk/')) return file(res, path.join(ROOT, 'lk'), p.slice(4));
      if (/^\/s\/[a-z0-9-]+(\/.*)?$/.test(p)) { res.writeHead(302, { location: sitesOrigin + url.pathname }); return res.end(); }
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Not found');
    } catch (e) { if (res.headersSent) { res.end(); if (!(e instanceof UserError)) console.error(e); } else fail(res, e); }
  }));
  const sites = http.createServer(siteFile);
  const main = await listen(server, port, host);
  let sitesPort;
  try { sitesPort = await listen(sites, port ? main + 1 : 0, host); } catch (e) { server.close(); throw e; }
  sitesOrigin = `http://localhost:${sitesPort}`;
  return { server, sites, url: `http://localhost:${main}/`, sitesUrl: sitesOrigin + '/', close: () => { for (const x of [server, sites]) { x.close(); x.closeAllConnections?.(); } } };
}
