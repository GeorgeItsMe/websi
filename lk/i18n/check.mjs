#!/usr/bin/env node
// Проверка переводов: node lk/i18n/check.mjs [язык …]
// Сверяет lk/i18n/<язык>.json с ru.json (интерфейс кабинета) и pipeline/sites/locales/<язык>.json
// с тамошним ru.json (тексты готовых сайтов и сообщений владельцам).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url)); const SITES = path.resolve(DIR, '..', '..', 'pipeline', 'sites', 'locales');
const ALL = ['en', 'es', 'pt', 'de', 'fr', 'tr', 'zh', 'ja'];
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return e; } };
const bag = (s, re) => (String(s).match(re) || []).sort().join(' ');
const ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];
const forms = lang => ORDER.filter(c => new Intl.PluralRules(lang).resolvedOptions().pluralCategories.includes(c)).length;
let total = 0;
for (const lang of langs) {
  for (const [name, dir] of [['кабинет', DIR], ['сайты', SITES]]) {
    const src = read(path.join(dir, 'ru.json')), out = read(path.join(dir, lang + '.json')); const errs = [];
    if (out instanceof Error) errs.push(`файл не читается: ${out.message}`);
    else for (const [key, ru] of Object.entries(src)) {
      const v = out[key]; const id = JSON.stringify(key).slice(0, 70);
      if (typeof v !== 'string' || !v.trim()) { errs.push(`нет перевода: ${id}`); continue; }
      if (bag(ru, /\{\w+\}/g) !== bag(v, /\{\w+\}/g) && !ru.includes('|')) errs.push(`подстановки {…} не совпадают: ${id}`);
      if (ru.includes('|')) {
        const parts = v.split('|'); const want = bag(ru.split('|')[0], /\{\w+\}/g);
        if (parts.length > forms(lang)) errs.push(`форм числа больше, чем нужно языку (${forms(lang)}): ${id}`);
        if (parts.some(p => bag(p, /\{\w+\}/g) !== want)) errs.push(`в каждой форме числа должны быть подстановки ${want || '(нет)'}: ${id}`);
      } else if (v.includes('|')) errs.push(`лишний знак «|»: ${id}`);
      // Теги сверяем по формам числа: у языков разное число форм. Тегами считаем только <b> и <code>,
      // чтобы подсказки вида <niche> в строках с командами не принимались за разметку.
      const TAG = /<\/?(?:b|code)>/g; const vf = v.split('|');
      if (ru.split('|').slice(0, Math.max(1, vf.length)).some((part, i) => bag(part, TAG) !== bag(vf[Math.min(i, vf.length - 1)], TAG))) errs.push(`теги не совпадают: ${id}`);
      if (/[а-яё]/i.test(v)) errs.push(`осталась кириллица: ${id}`);
      if (/^\s|\s$/.test(v) !== /^\s|\s$/.test(ru)) errs.push(`пробел в начале или конце: ${id}`);
    }
    if (!(out instanceof Error)) for (const k of Object.keys(out)) if (!(k in src)) errs.push(`лишний ключ: ${JSON.stringify(k).slice(0, 70)}`);
    total += errs.length;
    console.log(`${lang} · ${name}: ${errs.length ? errs.length + ' ошибок' : 'в порядке'}`); for (const e of errs.slice(0, 40)) console.log('  ' + e);
  }
}
console.log(total ? `\n${total} errors` : '\n0 errors');
process.exit(total ? 1 : 0);
