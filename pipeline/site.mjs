#!/usr/bin/env node
// Этап 4: сайт для лида. node pipeline/site.mjs "Радуга" [--template master] [--final]
// Берёт лид из последнего сбора, собирает контент и кладёт готовый сайт в pipeline/data/sites/<имя>/.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { buildContent } from './sites/content.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url)), DATA = path.join(DIR, 'data'), STOCK = path.join(DIR, '..', 'site');
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf('--' + n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const final = args.includes('--final'); if (final) args.splice(args.indexOf('--final'), 1);
const tplName = flag('template') || 'master'; const nicheKey = flag('niche'); const query = (args[0] || '').toLowerCase();
if (!query) { console.error('Использование: node pipeline/site.mjs "<название компании>" [--template master] [--final]'); process.exit(1); }

// Ищем лид во всех сборах, начиная со свежего.
const files = fs.readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => path.join(DATA, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
let run, lead;
for (const f of files) { run = JSON.parse(fs.readFileSync(f, 'utf8')); lead = run.leads.find(l => l.name.toLowerCase().includes(query)); if (lead) break; }
if (!lead) { console.error(`«${args[0]}» не найдено в сборах (${files.length})`); process.exit(2); }

// Ниша: по рубрикам лида и запросу сбора.
const niches = await Promise.all(fs.readdirSync(path.join(DIR, 'sites/niches')).map(f => import('./sites/niches/' + f).then(m => m.default)));
const hay = [run.niche, lead.name, ...(lead.categories || [])].join(' ');
const niche = nicheKey ? niches.find(n => n.key === nicheKey) : niches.find(n => n.match.test(hay));
if (!niche) { console.error(`Для «${lead.name}» пока нет ниши. Есть: ${niches.map(n => n.key).join(', ')}`); process.exit(3); }

const tpl = await import(`./sites/templates/${tplName}.mjs`);
const content = buildContent(lead, niche, { city: run.city, preview: !final });
const key = Object.entries(lead.sources).map(([k, v]) => `${k}:${v}`)[0];
// Сгенерированные фото: если для слота есть варианты в sites/photos/<ниша>/, берём один по номеру компании —
// так у соседних сайтов разные картинки, а генерация не тратится на каждый сайт.
const POOL = path.join(DIR, 'sites/photos', niche.key);
const pool = fs.existsSync(POOL) ? fs.readdirSync(POOL) : [];
const seed = [...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
let generated = 0;
const pick = (slot, stock) => { const v = pool.filter(f => f.startsWith(slot + '-')).sort(); if (!v.length) return stock; generated++; return path.join(POOL, v[seed % v.length]); };
for (const k of Object.keys(content.photos)) content.photos[k] = pick(k, content.photos[k]);
content.photos = { ...content.photos };
content.services = content.services.map(s => s[2] ? [s[0], s[1], pick(path.basename(s[2], path.extname(s[2])), s[2]), ...s.slice(3)] : s);
if (generated && generated >= Object.keys(content.photos).length + content.services.filter(s => s[2]).length) content.credits = '';
const slug = key.replace(':', '-') + (tplName === 'master' ? '' : '-' + tplName);
const out = path.join(DATA, 'sites', slug);
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
const a = tpl.assets(content);
for (const [name, src] of Object.entries(a)) if (name !== 'fonts') fs.copyFileSync(path.isAbsolute(src) ? src : path.join(STOCK, src), path.join(out, 'assets', name + path.extname(src)));
for (const f of a.fonts) fs.copyFileSync(path.join(DIR, 'sites/fonts', f), path.join(out, 'assets', f));
fs.writeFileSync(path.join(out, 'index.html'), tpl.render(content));
fs.writeFileSync(path.join(out, 'content.json'), JSON.stringify(content, null, 1));

// Список готовых сайтов для кабинета.
const idx = path.join(DATA, 'sites.js'); let map = {};
try { map = JSON.parse(fs.readFileSync(idx, 'utf8').replace(/^window\.SITES=/, '').replace(/;$/, '')); } catch {}
map[key] = { path: `../pipeline/data/sites/${slug}/index.html`, template: tplName, madeAt: new Date().toISOString() };
fs.writeFileSync(idx, 'window.SITES=' + JSON.stringify(map) + ';');
console.log(`${lead.name} → ${path.join(out, 'index.html')}`);
