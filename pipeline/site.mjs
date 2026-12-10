#!/usr/bin/env node
// Сайт для лида из командной строки: node pipeline/site.mjs "Радуга" [--template master|supra|arch] [--niche ключ] [--ai] [--final]
// То же самое делает кнопка «Сделать сайт» в кабинете.
import path from 'node:path';
import { DATA } from './lib/config.mjs';
import { listRuns, readRun } from './lib/store.mjs';
import { createSite, readSite, updateContent } from './sites/build.mjs';
import { personalize } from './sites/copy.mjs';
import { UserError } from './lib/claude.mjs';
const args = process.argv.slice(2);
const take = n => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const value = n => { const i = args.indexOf('--' + n); return i < 0 ? '' : args.splice(i, 2)[1]; };
const final = take('final'), ai = take('ai'); const template = value('template'), niche = value('niche') || 'auto';
const query = (args[0] || '').toLowerCase();
if (!query) { console.error('Usage: node pipeline/site.mjs "<business name>" [--template master|supra|arch] [--niche key] [--ai] [--final]'); process.exit(1); }

// Ищем лид во всех сборах, начиная со свежего.
let found = null;
for (const r of listRuns()) { const run = readRun(r.id); const lead = run.leads.find(l => l.name.toLowerCase().includes(query)); if (lead) { found = { lead, run, runId: r.id }; break; } }
if (!found) { console.error(`"${args[0]}" was not found in any search. Collect it first: node pipeline/run.mjs "<niche>" "<city>"`); process.exit(2); }
try {
  const made = await createSite({ ...found, template, nicheKey: niche, sample: { categories: [...new Set(found.run.leads.flatMap(l => l.categories || []))].slice(0, 20), names: found.run.leads.slice(0, 8).map(l => l.name) } });
  if (ai) await personalize(made.slug, found.lead);
  if (final) await updateContent(made.slug, c => { c.preview = false; }, 'Preview banner off');
  for (const w of made.warnings) console.error('! ' + w);
  const { meta } = readSite(made.slug);
  console.log(`${found.lead.name} → ${path.join(DATA, 'sites', made.slug, 'www', 'index.html')} (template ${meta.template}, niche ${meta.niche})`);
} catch (e) { console.error(e instanceof UserError ? e.message : e); process.exit(3); }
