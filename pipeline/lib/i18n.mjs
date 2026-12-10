// Языки и перевод строк. Русский — исходный: строка в коде и есть ключ словаря (lk/i18n/<язык>.json).
// Один и тот же словарь читают сервер и страницы кабинета. Язык запроса хранится на время его обработки.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Те же языки, что и у лендинга. name — как язык называет себя сам; english — для подсказок модели.
export const LANGS = { ru: { name: 'Русский', english: 'Russian' }, en: { name: 'English', english: 'English' }, es: { name: 'Español', english: 'Spanish' }, pt: { name: 'Português', english: 'Portuguese' },
  de: { name: 'Deutsch', english: 'German' }, fr: { name: 'Français', english: 'French' }, tr: { name: 'Türkçe', english: 'Turkish' }, zh: { name: '中文', english: 'Simplified Chinese' }, ja: { name: '日本語', english: 'Japanese' } };
export const isLang = l => Object.hasOwn(LANGS, l);
const als = new AsyncLocalStorage();
export const withLang = (lang, fn) => als.run({ lang: isLang(lang) ? lang : 'ru' }, fn);
// Язык вне запроса (командная строка, журнал сбора): WEBSI_LANG, иначе язык системы, иначе английский.
const systemLang = () => { const l = String(process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || '').slice(0, 2).toLowerCase(); return isLang(l) ? l : 'en'; };
export const currentLang = () => als.getStore()?.lang || (isLang(process.env.WEBSI_LANG) ? process.env.WEBSI_LANG : systemLang());

const cache = new Map();
export function loadDict(file) {
  let mt = 0; try { mt = fs.statSync(file).mtimeMs; } catch { return {}; }
  const hit = cache.get(file); if (hit?.mt === mt) return hit.dict;
  let dict = {}; try { dict = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  cache.set(file, { mt, dict }); return dict;
}
export const fill = (s, params) => params ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in params ? params[k] : m) : String(s);
// Формы числа записаны через «|» в порядке категорий языка: для русского «отзыв|отзыва|отзывов», для английского «review|reviews».
const ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];
const rules = new Map();
export function pluralForm(lang, n, forms) {
  if (!rules.has(lang)) { const pr = new Intl.PluralRules(lang); rules.set(lang, { pr, cats: ORDER.filter(c => pr.resolvedOptions().pluralCategories.includes(c)) }); }
  const { pr, cats } = rules.get(lang); const list = String(forms).split('|');
  return list[Math.min(Math.max(0, cats.indexOf(pr.select(n))), list.length - 1)];
}

const uiDict = lang => lang === 'ru' ? {} : loadDict(path.join(ROOT, 'lk', 'i18n', lang + '.json'));
// L — строка интерфейса на языке текущего запроса. P — то же с формой числа: P(3, '{n} отзыв|{n} отзыва|{n} отзывов').
export function L(text, params) { const s = uiDict(currentLang())[text]; return fill(s === undefined || s === '' ? text : s, params); }
export function P(n, forms, params) { const lang = currentLang(); const s = uiDict(lang)[forms]; return fill(pluralForm(lang, n, s === undefined || s === '' ? forms : s), { n, ...params }); }
