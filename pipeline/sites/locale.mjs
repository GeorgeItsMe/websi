// Язык готового сайта и сообщения владельцу. Это язык бизнеса и его клиентов, а не язык кабинета:
// кабинет может быть на русском, а сайт для парикмахерской в Лейпциге — на немецком.
// Строки лежат в locales/<язык>.json; если перевода нет, берётся русская.
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { isLang, loadDict, fill, pluralForm } from '../lib/i18n.mjs';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'locales');

export function siteStrings(lang) {
  const code = isLang(lang) ? lang : 'ru';
  const ru = loadDict(path.join(DIR, 'ru.json')); const own = code === 'ru' ? ru : loadDict(path.join(DIR, code + '.json'));
  const raw = key => { const s = own[key]; return s === undefined || s === '' ? ru[key] ?? key : s; };
  const t = (key, params) => fill(raw(key), params);
  // Форма числа считается по правилам языка сайта.
  t.n = (key, n, params) => fill(pluralForm(own[key] ? code : 'ru', n, raw(key)), { n, ...params });
  t.lang = code;
  return t;
}
