#!/usr/bin/env node
// Пересчитать оценки в уже собранном файле без нового сбора: node pipeline/rescore.mjs [файл.json]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { scoreAll } from './lib/score.mjs';
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const file = process.argv[2] || fs.readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => path.join(DATA, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
const run = JSON.parse(fs.readFileSync(file, 'utf8'));
scoreAll(run.leads);
fs.writeFileSync(file, JSON.stringify(run, null, 1));
fs.writeFileSync(path.join(DATA, 'leads.js'), 'window.RUN=' + JSON.stringify(run) + ';');
const t = {}; for (const l of run.leads) t[l.buy.tier] = (t[l.buy.tier] || 0) + 1;
console.log(path.basename(file), t);
for (const l of [...run.leads].sort((a, b) => b.buy.score - a.buy.score).slice(0, 12)) console.log(String(l.buy.score).padStart(3), l.site.status.padEnd(11), l.name.slice(0, 50));
