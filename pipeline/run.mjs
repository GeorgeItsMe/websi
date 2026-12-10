#!/usr/bin/env node
// Сбор и проверка сайтов: node pipeline/run.mjs "сантехник" "Казань" [--limit 300] [--2gis] [--no-check]
// Другие карты и язык: --sources yandex,gis2,google  --lang de   (для Google Maps: node pipeline/run.mjs "Friseur" "Leipzig" --sources google --lang de)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch } from './lib/cdp.mjs';
import * as yandex from './lib/sources/yandex.mjs'; import * as gis2 from './lib/sources/gis2.mjs'; import * as google from './lib/sources/google.mjs';
import { L, P, isLang, currentLang } from './lib/i18n.mjs';
import { group, toLead } from './lib/merge.mjs'; import { classify, mapLimit, recheckInBrowser, best } from './lib/check-site.mjs';
import { scoreAll } from './lib/score.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const take = n => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const value = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1]; };
const with2gis = take('2gis'), noCheck = take('no-check'); const limit = +(value('limit') || 500);
// Язык будущих сайтов и запроса к Google Maps (рубрики и часы работы приходят на нём). Без --lang — язык системы.
const lang = (l => isLang(l) ? l : currentLang())(value('lang') || '');
// Какие карты обходить. Без --sources: для русского языка — Яндекс Карты (и 2ГИС с флагом --2gis), для остальных — Google Maps.
const KNOWN = ['yandex', 'gis2', 'google'];
const sources = (value('sources') || '').split(',').map(s => s.trim()).filter(s => KNOWN.includes(s));
if (!sources.length) sources.push(...(lang === 'ru' || with2gis ? ['yandex'] : ['google']));
if (with2gis && !sources.includes('gis2')) sources.push('gis2');
const [niche, city] = args;
if (!niche || !city) { console.error(L('Использование: node pipeline/run.mjs "<ниша>" "<город>" [--limit N] [--sources yandex,gis2,google] [--lang ru] [--no-check]')); process.exit(1); }
const log = s => console.error('· ' + s);

const page = await launch({ profile: path.join(DIR, '.chrome-profile') });
let groups;
try {
  const raw = [];
  if (sources.includes('yandex')) try { raw.push(...await yandex.search({ page, niche, city, limit, log })); } catch (e) { log(L('Яндекс Карты: ошибка — {detail}', { detail: e.message })); }
  if (sources.includes('gis2')) try { raw.push(...await gis2.search({ page, niche, city, limit, log })); } catch (e) { log(L('2ГИС: ошибка — {detail}', { detail: e.message })); }
  if (sources.includes('google')) try { raw.push(...await google.search({ page, niche, city, limit, lang, log })); } catch (e) { log(L('Google Maps: ошибка — {detail}', { detail: e.message })); }
  if (!raw.length) { await page.close(); console.error(L('Ничего не собрано.')); process.exit(2); }
  groups = group(raw);
  // Карточки дочитываем только у тех, о чьих ссылках ещё ничего не известно: у 2ГИС контактов нет в выдаче,
  // у Google — в рекламных карточках.
  const blind = groups.filter(g => !g.parts.some(p => p.hasContacts));
  const lonely = blind.map(g => g.parts.find(p => p.source === 'gis2')).filter(Boolean);
  if (lonely.length) { log(P(lonely.length, '2ГИС: читаю контакты {n} компании|2ГИС: читаю контакты {n} компаний|2ГИС: читаю контакты {n} компаний')); await gis2.readContacts({ page, records: lonely, log }); }
  const ads = blind.filter(g => !g.parts.some(p => p.hasContacts)).map(g => g.parts.find(p => p.source === 'google')).filter(Boolean);
  if (ads.length) { log(P(ads.length, 'Google Maps: дочитываю {n} рекламную карточку|Google Maps: дочитываю {n} рекламные карточки|Google Maps: дочитываю {n} рекламных карточек')); await google.readContacts({ page, records: ads, lang, log }); }
} catch (e) { await page.close(); throw e; }
const leads = groups.map(toLead); log(L('компаний: {n}', { n: leads.length }));

let done = 0;
await mapLimit(leads, 12, async lead => {
  if (!lead.linksKnown) lead.site = { status: 'unknown', reasons: ['contacts_not_read'], confidence: 'low', checked: [], social: [] };
  else if (noCheck) lead.site = { status: lead.urls.length ? 'unknown' : 'no_site', reasons: ['not_checked'], confidence: 'low', checked: [], social: [] };
  else lead.site = await classify(lead.urls);
  if (++done % 25 === 0) log(L('проверено сайтов: {done} из {total}', { done, total: leads.length }));
});

// Спорные сайты (таймаут, 403, сломанный сертификат) перепроверяем в браузере. Один домен — один раз.
try {
  const seen = new Map(); const todo = leads.filter(l => l.site.checked.some(c => c.recheck));
  if (todo.length) log(L('перепроверяю в браузере: {n}', { n: todo.length }));
  for (const lead of todo) {
    for (const c of lead.site.checked.filter(c => c.recheck)) {
      const host = new URL(/^https?:/i.test(c.url) ? c.url : 'http://' + c.url).host;
      if (seen.has(host)) Object.assign(c, seen.get(host), { url: c.url });
      else { try { await recheckInBrowser(page, c); } catch (e) { c.recheck = false; c.reasons.push('recheck_failed'); } seen.set(host, { ...c }); }
    }
    const top = best(lead.site.checked);
    Object.assign(lead.site, { status: top.status, reasons: top.reasons, confidence: top.confidence });
  }
} finally { await page.close(); }

scoreAll(leads);
const ORDER = ['dead', 'no_site', 'social_only', 'outdated', 'unknown', 'ok'];
leads.sort((a, b) => b.buy.score - a.buy.score || ORDER.indexOf(a.site.status) - ORDER.indexOf(b.site.status));
const slug = `${niche}-${city}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'run';
const base = path.join(DIR, 'data', `${slug}-${new Date().toISOString().slice(0, 10)}`);
fs.mkdirSync(path.dirname(base), { recursive: true });
fs.writeFileSync(base + '.json', JSON.stringify({ niche, city, lang, sources, collectedAt: new Date().toISOString(), leads }, null, 1));
const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
fs.writeFileSync(base + '.csv', '\ufeff' + [[L('Приоритет'), L('Статус'), L('Уверенность'), L('Причины'), L('Название'), L('Телефон'), L('Ссылки'), L('Адрес'), L('Отзывы'), L('Рейтинг'), L('Рубрики'), L('Карточки')],
  ...leads.map(l => [({ hot: L('Высокий'), warm: L('Средний'), cold: L('Низкий') })[l.buy.tier] || '', l.site.status, l.site.confidence, l.site.reasons.join('; '), l.name, l.phones.join(', '), l.urls.join(' '), l.address, l.reviewCount, l.rating, l.categories.join(', '), l.cards.join(' ')])]
  .map(r => r.map(q).join(';')).join('\n'));
const count = {}; for (const l of leads) count[l.site.status] = (count[l.site.status] || 0) + 1;
console.log('\n' + P(leads.length, '{niche}, {city}: {n} компания|{niche}, {city}: {n} компании|{niche}, {city}: {n} компаний', { niche, city }));
for (const s of ORDER) if (count[s]) console.log(`  ${s.padEnd(12)} ${count[s]}`);
console.log(`\n${base}.csv\n${base}.json`);
process.exit(0);
