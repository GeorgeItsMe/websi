#!/usr/bin/env node
// Фото для ниши: node pipeline/photos.mjs georgian [--variants 3] [--dry]
// Генерирует по заданиям из ниши (photoPrompts) и складывает в pipeline/sites/photos/<ниша>/<слот>-<n>.<ext>.
// Уже готовые варианты не трогает. Провайдер подключается в lib/imagegen.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { generate, provider } from './lib/imagegen.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dry = args.includes('--dry'); const vi = args.indexOf('--variants'); const variants = vi >= 0 ? +args[vi + 1] : 1;
const key = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--variants');
if (!key) { console.error('Использование: node pipeline/photos.mjs <ниша> [--variants N] [--dry]'); process.exit(1); }
const niche = (await import(`./sites/niches/${key}.mjs`)).default;
if (!niche.photoPrompts) { console.error(`В нише «${key}» нет заданий photoPrompts`); process.exit(2); }
const out = path.join(DIR, 'sites/photos', key); fs.mkdirSync(out, { recursive: true });
const have = fs.readdirSync(out);
const jobs = [];
for (const [slot, [ratio, text]] of Object.entries(niche.photoPrompts))
  for (let n = 1; n <= variants; n++) if (!have.some(f => f.startsWith(`${slot}-${n}.`))) jobs.push({ slot, n, ratio, prompt: `${text} ${niche.photoStyle || ''}`.trim() });
console.log(`${key}: нужно сгенерировать ${jobs.length} фото, уже есть ${have.length}`);
if (dry || !jobs.length) { for (const j of jobs) console.log(`\n${j.slot}-${j.n} [${j.ratio}]\n${j.prompt}`); process.exit(0); }
if (!provider()) { console.error('Провайдер генерации не подключён (см. pipeline/lib/imagegen.mjs). Задания можно посмотреть с --dry.'); process.exit(3); }
for (const j of jobs) {
  const { bytes, ext } = await generate(j);
  fs.writeFileSync(path.join(out, `${j.slot}-${j.n}.${ext}`), bytes);
  console.log(`· ${j.slot}-${j.n}.${ext}`);
}
