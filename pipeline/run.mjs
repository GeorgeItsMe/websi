#!/usr/bin/env node
// Этапы 1–2: node pipeline/run.mjs "сантехник" "Казань" [--limit 300] [--2gis] [--no-check]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch } from './lib/cdp.mjs';
import * as yandex from './lib/sources/yandex.mjs'; import * as gis2 from './lib/sources/gis2.mjs';
import { group, toLead } from './lib/merge.mjs'; import { classify, mapLimit, recheckInBrowser, best } from './lib/check-site.mjs';
import { scoreAll } from './lib/score.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const take = n => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const value = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1]; };
const with2gis = take('2gis'), noCheck = take('no-check'); const limit = +(value('limit') || 500);
const [niche, city] = args;
if (!niche || !city) { console.error('Использование: node pipeline/run.mjs "<ниша>" "<город>" [--limit N] [--2gis] [--no-check]'); process.exit(1); }
const log = s => console.error('· ' + s);

const page = await launch({ profile: path.join(DIR, '.chrome-profile') });
let groups;
try {
  const raw = [];
  try { raw.push(...await yandex.search({ page, niche, city, limit, log })); } catch (e) { log('яндекс: ошибка — ' + e.message); }
  if (with2gis) try { raw.push(...await gis2.search({ page, niche, city, limit, log })); } catch (e) { log('2гис: ошибка — ' + e.message); }
  if (!raw.length) { await page.close(); console.error('Ничего не собрано.'); process.exit(2); }
  groups = group(raw);
  // Карточки 2ГИС читаем только у тех, кого нет в Яндексе: у остальных контакты уже есть.
  const lonely = groups.filter(g => !g.sources.yandex).map(g => g.parts[0]);
  if (lonely.length) { log(`2гис: читаю контакты ${lonely.length} компаний, которых нет в Яндексе`); await gis2.readContacts({ page, records: lonely, log }); }
} catch (e) { await page.close(); throw e; }
const leads = groups.map(toLead); log(`компаний: ${leads.length}`);

let done = 0;
await mapLimit(leads, 12, async lead => {
  if (!lead.linksKnown) lead.site = { status: 'unknown', reasons: ['contacts_not_read'], confidence: 'low', checked: [], social: [] };
  else if (noCheck) lead.site = { status: lead.urls.length ? 'unknown' : 'no_site', reasons: ['not_checked'], confidence: 'low', checked: [], social: [] };
  else lead.site = await classify(lead.urls);
  if (++done % 25 === 0) log(`проверено сайтов: ${done}/${leads.length}`);
});

// Спорные сайты (таймаут, 403, сломанный сертификат) перепроверяем в браузере. Один домен — один раз.
try {
  const seen = new Map(); const todo = leads.filter(l => l.site.checked.some(c => c.recheck));
  if (todo.length) log(`перепроверяю в браузере: ${todo.length}`);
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
const slug = `${niche}-${city}`.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
const base = path.join(DIR, 'data', `${slug}-${new Date().toISOString().slice(0, 10)}`);
fs.mkdirSync(path.dirname(base), { recursive: true });
fs.writeFileSync(base + '.json', JSON.stringify({ niche, city, collectedAt: new Date().toISOString(), leads }, null, 1));
// Данные для прототипа кабинета (lk/index.html).
fs.writeFileSync(path.join(DIR, 'data', 'leads.js'), 'window.RUN=' + JSON.stringify({ niche, city, collectedAt: new Date().toISOString(), leads }) + ';');
const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
fs.writeFileSync(base + '.csv', '\ufeff' + [['Приоритет', 'Статус', 'Уверенность', 'Причины', 'Название', 'Телефон', 'Ссылки', 'Адрес', 'Отзывы', 'Рейтинг', 'Рубрики', 'Карточки'],
  ...leads.map(l => [({ hot: 'высокий', warm: 'средний', cold: 'низкий' })[l.buy.tier] || '', l.site.status, l.site.confidence, l.site.reasons.join('; '), l.name, l.phones.join(', '), l.urls.join(' '), l.address, l.reviewCount, l.rating, l.categories.join(', '), l.cards.join(' ')])]
  .map(r => r.map(q).join(';')).join('\n'));
const count = {}; for (const l of leads) count[l.site.status] = (count[l.site.status] || 0) + 1;
console.log(`\n${niche}, ${city}: ${leads.length} компаний`);
for (const s of ORDER) if (count[s]) console.log(`  ${s.padEnd(12)} ${count[s]}`);
console.log(`\n${base}.csv\n${base}.json`);
process.exit(0);
