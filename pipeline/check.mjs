#!/usr/bin/env node
// Проверка сайтов без сбора: node pipeline/check.mjs example.ru https://vk.com/club1 ...
import { classify } from './lib/check-site.mjs';
const urls = process.argv.slice(2);
if (!urls.length) { console.error('Использование: node pipeline/check.mjs <url> [url...]'); process.exit(1); }
for (const u of urls) {
  const r = await classify([u]);
  console.log(`${r.status.padEnd(12)} ${u}  [${r.reasons.join(', ')}]${r.confidence === 'low' ? '  (неуверенно)' : ''}`);
}
