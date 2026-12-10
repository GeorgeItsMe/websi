#!/usr/bin/env node
// Собирает из кода все строки интерфейса в lk/i18n/ru.json — исходник для переводов.
// node lk/i18n/extract.mjs
// Строкой для перевода считается первый аргумент t(), L() и N_() и второй аргумент tn() и P(),
// а в разметке — текст элементов с data-t и значения data-t-title, data-t-ph, data-t-aria.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url)); const ROOT = path.resolve(DIR, '..', '..');
const walk = (d, keep) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (['node_modules', 'data', 'test', '.chrome-profile', 'i18n'].includes(e.name) ? [] : walk(path.join(d, e.name), keep)) : keep(e.name) ? [path.join(d, e.name)] : []);
const STR = `'(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*"|\`(?:[^\`\\\\$]|\\\\.)*\``;
const one = new RegExp(`\\b(?:t|L|N_)\\(\\s*(${STR})`, 'g');
const many = new RegExp(`\\b(?:tn|P)\\(\\s*[^,()]+,\\s*(${STR})`, 'g');
const keys = new Map();   // строка -> где встретилась
const add = (k, file) => { if (typeof k === 'string' && /[а-яё]/i.test(k)) { if (!keys.has(k)) keys.set(k, new Set()); keys.get(k).add(path.relative(ROOT, file)); } };
for (const file of [...walk(path.join(ROOT, 'lk'), n => n.endsWith('.js')), ...walk(path.join(ROOT, 'pipeline'), n => n.endsWith('.mjs'))]) {
  const src = fs.readFileSync(file, 'utf8');
  for (const re of [one, many]) for (const m of src.matchAll(re)) { try { add(new Function('return ' + m[1])(), file); } catch {} }
}
for (const file of walk(path.join(ROOT, 'lk'), n => n.endsWith('.html'))) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/<([a-z0-9]+)\b[^>]*\bdata-t(?=[\s>])[^>]*>([^<]*)</gi)) add(m[2].trim(), file);
  for (const m of src.matchAll(/\bdata-t-(?:title|ph|aria)="([^"]*)"/g)) add(m[1], file);
}
const sorted = [...keys.keys()].sort((a, b) => a.localeCompare(b, 'ru'));
fs.writeFileSync(path.join(DIR, 'ru.json'), JSON.stringify(Object.fromEntries(sorted.map(k => [k, k])), null, 1) + '\n');
console.log(`${sorted.length} строк → lk/i18n/ru.json`);
if (process.argv.includes('--where')) for (const k of sorted) console.log([...keys.get(k)].join(', ').padEnd(40), JSON.stringify(k).slice(0, 90));
