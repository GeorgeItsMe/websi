#!/usr/bin/env node
// Фото из командной строки.
//   node pipeline/photos.mjs "Радуга" [--dry] [--slot hero]        фото для сайта компании (как вкладка «Фото» в редакторе)
//   node pipeline/photos.mjs --stock plumbing [--template master] [--dry]
//                                                                 готовые фото ниши в pipeline/sites/stock/<ниша>/<шаблон>/
// --dry только печатает задания: что снять и в каком соотношении сторон.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { listSites, photoJobs, generatePhotos, templates } from './sites/build.mjs';
import { filePacks, slugId } from './sites/niche.mjs';
import { generate } from './lib/imagegen.mjs';
import { UserError } from './lib/claude.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const value = n => { const i = args.indexOf('--' + n); return i < 0 ? '' : args.splice(i, 2)[1] || ''; };
const dry = args.includes('--dry'); if (dry) args.splice(args.indexOf('--dry'), 1);
const slot = value('slot'), stock = value('stock'), template = value('template');
const print = jobs => { for (const j of jobs) console.log(`\n${j.file || j.slot}  [${j.ratio}]\n${j.prompt}`); };

try {
  if (stock) {
    const pack = (await filePacks()).find(p => p.key === stock);
    if (!pack) throw new UserError(`No niche "${stock}". Available: ${(await filePacks()).map(p => p.key).join(', ')}`);
    if (!pack.photoPrompts) throw new UserError(`The niche "${stock}" has no photo briefs (photoPrompts)`);
    const all = await templates(); const keys = template ? [template] : Object.keys(all).filter(k => all[k].meta.kind === (pack.kind || 'service'));
    for (const key of keys) {
      const t = all[key]; if (!t) throw new UserError(`No template "${key}"`);
      const dir = path.join(DIR, 'sites', 'stock', stock, key); const p = pack.photoPrompts;
      const jobs = Object.entries(t.meta.slots).map(([name, s]) => ({ slot: name, ratio: s.ratio, subject: p[name] || p[s.from] || '', hint: s.hint }));
      if (t.meta.servicePhotos) for (const [title] of pack.services) { const id = slugId(title); jobs.push({ slot: 'svc-' + id, ratio: t.meta.servicePhotos.ratio, subject: p.services?.[id] || '', hint: t.meta.servicePhotos.hint }); }
      const todo = jobs.filter(j => j.subject).map(j => ({ ...j, file: `pipeline/sites/stock/${stock}/${key}/${j.slot}.jpg`, prompt: [j.subject, j.hint, pack.photoStyle].filter(Boolean).join(' ') }));
      console.log(`\n${stock} · template ${key}: ${todo.length} photos`);
      if (dry) { print(todo); continue; }
      fs.mkdirSync(dir, { recursive: true });
      for (const [i, j] of todo.entries()) { console.log(`· ${i + 1}/${todo.length} ${j.slot}`); const { bytes, ext } = await generate(j); fs.writeFileSync(path.join(dir, `${j.slot}.${ext}`), bytes); }
    }
  } else {
    const query = (args.find(a => !a.startsWith('--')) || '').toLowerCase();
    if (!query) { console.error('Usage:\n  node pipeline/photos.mjs "<business name>" [--dry] [--slot hero]\n  node pipeline/photos.mjs --stock <niche> [--template master] [--dry]'); process.exit(1); }
    const site = listSites().find(s => s.name.toLowerCase().includes(query));
    if (!site) throw new UserError(`There is no site for "${query}" yet. Build it first: node pipeline/site.mjs "${query}"`);
    const jobs = await photoJobs(site.slug, slot ? [slot] : null);
    console.log(`${site.name}: ${jobs.length} photos`);
    if (dry) print(jobs);
    else { await generatePhotos(site.slug, { slots: slot ? [slot] : null, onStep: s => console.log(`· ${s.at}/${s.of} ${s.slot}`) }); console.log('Done'); }
  }
} catch (e) { console.error(e instanceof UserError ? e.message : e); process.exit(3); }
