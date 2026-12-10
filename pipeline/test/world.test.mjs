// Тесты «для всего мира»: Google Maps как источник, сайты и сообщения на языке бизнеса, переводы кабинета.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'websi-world-'));
process.env.WEBSI_DATA = path.join(TMP, 'data'); process.env.WEBSI_ENV_FILE = path.join(TMP, '.env'); process.env.WEBSI_LANG = 'ru';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const google = await import('../lib/sources/google.mjs');
const { merge } = await import('../lib/merge.mjs');
const { scoreAll } = await import('../lib/score.mjs');
const i18n = await import('../lib/i18n.mjs');
const { buildContent, validateContent, fmtPhone } = await import('../sites/content.mjs');
const niche = await import('../sites/niche.mjs');
const build = await import('../sites/build.mjs');
const { draft } = await import('../sites/outreach.mjs');
const { siteStrings } = await import('../sites/locale.mjs');
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));

// Запись о месте в том виде, в каком её отдаёт Google: массив без имён полей.
function place({ name, id = '0x1:0x2', placeId = 'ChIJtest_-1', site, phone = ['030 1234567', null, null, '+49 30 1234567'], full = true, rating = [4.8, 37] }) {
  const d = []; d[10] = id; d[11] = name; d[2] = ['Hauptstr. 1', '04109 Leipzig', 'Deutschland']; d[9] = [null, null, 51.34, 12.37]; d[13] = ['Schuhreparatur', 'Schlüsseldienst'];
  d[4] = [null, null, null, null, null, null, null, rating[0], rating[1]]; d[178] = [phone]; d[227] = [[id, null, null, '/g/1', placeId]];
  d[203] = [[1, 2, 3, 4, 5, 6, 7].map(n => [['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][n - 1], n, [2026, 12, n], [[n < 6 ? '09:00–18:00' : 'Geschlossen', [[9], [18]]]], 0, 1])];
  d[72] = [[null, [null, null, null, null, null, null, ['https://lh3.googleusercontent.com/abc=w80-h102-k-no']]]];
  if (full) d[25] = [1]; if (site) d[7] = [site, 'example.de'];
  return d;
}

test('Google Maps: место находится в любой вложенности, поля читаются, рекламная карточка помечена неполной', () => {
  const full = place({ name: 'Schuhmacher Müller, Leipzig', site: '/url?q=https://mueller-schuhe.de/%3Futm_source%3Dgoogle&sa=U' });
  const ad = place({ name: 'Mister Minit', id: '0x3:0x4', placeId: 'ChIJad', full: false });
  const inner = ")]}'\n" + JSON.stringify([['q', [null, [null, full]], [[ad]]]]);
  const found = google.findPlaces([null, { a: [inner.padEnd(600, ' ')] }, 'мусор']);
  assert.equal(found.length, 2);
  const [a, b] = found.map(google.normalize);
  assert.deepEqual([a.source, a.id, a.name, a.hasContacts], ['google', 'ChIJtest_-1', 'Schuhmacher Müller, Leipzig', true]);
  assert.deepEqual(a.urls, ['https://mueller-schuhe.de/'], 'ссылка развёрнута из переадресации и очищена от меток');
  assert.deepEqual([a.phones, a.phoneLocal], [['+49 30 1234567'], { '+49 30 1234567': '030 1234567' }]);
  assert.deepEqual([a.lat, a.lon, a.rating, a.reviewCount], [51.34, 12.37, 4.8, 37]);
  assert.equal(a.hours, 'Montag–Freitag: 09:00–18:00; Samstag–Sonntag: Geschlossen');
  assert.match(a.photo, /=w240-h240-k-no$/); assert.equal(a.cardUrl, 'https://www.google.com/maps/place/?q=place_id:ChIJtest_-1');
  assert.deepEqual([b.hasContacts, b.urls], [false, []], 'в рекламной карточке сайта не видно — это не значит, что его нет');
  assert.equal(google.normalize(['не место']), null);
});

test('лид из Google: ключ годится для адреса сайта, приоритет считается, тексты приоритета переводятся', () => {
  const [lead] = merge([google.normalize(place({ name: 'Absatz-Bar' }))]);
  assert.deepEqual(lead.sources, { google: 'ChIJtest_-1' }); assert.equal(build.slugOf(build.leadKey(lead)), 'google-chijtest-1');
  lead.site = { status: 'no_site', reasons: ['no_links'], confidence: 'high', checked: [], social: [] };
  scoreAll([lead]); assert.equal(lead.buy.tier, 'hot'); assert.equal(lead.buy.parts[0].label, 'Нужен сайт');
  if (fs.existsSync(path.join(ROOT, 'lk/i18n/en.json'))) i18n.withLang('en', () => { scoreAll([lead]); assert.ok(!/[а-яё]/i.test(JSON.stringify(lead.buy.parts)), 'пояснения приоритета должны быть на языке кабинета'); });
});

test('телефоны: российские приводятся к одному виду, зарубежные остаются в местной записи', () => {
  assert.deepEqual(fmtPhone('8 (843) 200-10-20'), { text: '+7 843 200-10-20', href: 'tel:+78432001020', mobile: false });
  assert.deepEqual(fmtPhone('+79171112233'), { text: '+7 917 111-22-33', href: 'tel:+79171112233', mobile: true });
  assert.deepEqual(fmtPhone('+49 30 1234567', '030 1234567'), { text: '030 1234567', href: 'tel:+49301234567', mobile: false });
  assert.deepEqual(fmtPhone('+15124360832'), { text: '+15124360832', href: 'tel:+15124360832', mobile: false });
});

test('формы числа считаются по правилам языка', () => {
  assert.deepEqual([1, 2, 5, 21].map(n => i18n.pluralForm('ru', n, 'отзыв|отзыва|отзывов')), ['отзыв', 'отзыва', 'отзывов', 'отзыв']);
  assert.deepEqual([1, 2, 0].map(n => i18n.pluralForm('en', n, 'review|reviews')), ['review', 'reviews', 'reviews']);
  assert.deepEqual([0, 1, 2].map(n => i18n.pluralForm('fr', n, 'avis|avis!')), ['avis', 'avis', 'avis!']);
  assert.equal(i18n.pluralForm('es', 1_000_000, 'reseña|reseñas'), 'reseñas'); assert.equal(i18n.pluralForm('ja', 5, '件'), '件');
  assert.equal(i18n.P(3, '{n} отзыв|{n} отзыва|{n} отзывов'), '3 отзыва'); assert.equal(i18n.L('Нет шаблона «{key}»', { key: 'x' }), 'Нет шаблона «x»');
});

const LEAD = { name: 'Absatz-Bar, Schuh & Schlüssel', address: 'Hauptstr. 1, 04109 Leipzig', lat: 51.34, lon: 12.37, phones: ['+49 30 1234567'], phoneLocal: { '+49 30 1234567': '030 1234567' }, urls: [], emails: [],
  categories: ['Schuhreparatur', 'Schlüsseldienst'], reviewCount: 37, rating: 4.8, hours: 'Montag–Freitag: 09:00–18:00', sources: { google: 'ChIJtest_-1' }, cards: ['https://www.google.com/maps/place/?q=place_id:ChIJtest_-1'],
  site: { status: 'no_site', reasons: ['no_links'], confidence: 'high' } };
const LOCALES = Object.keys(i18n.LANGS).filter(l => l === 'ru' || fs.existsSync(path.join(ROOT, 'pipeline/sites/locales', l + '.json')));

test('сайт на языке бизнеса: строки шаблонов, карта Google, местный телефон, название не делится по запятой', async () => {
  for (const lang of LOCALES) {
    const pack = await niche.resolvePack({ run: { niche: 'Schuhreparatur', city: 'Leipzig', lang }, lead: LEAD, allowGenerate: false });
    assert.equal(pack.key, 'generic', 'русские готовые ниши чужим языкам не подставляются');
    const { content } = buildContent(LEAD, pack, { city: 'Leipzig', lang });
    assert.deepEqual(validateContent(content), [], lang);
    assert.deepEqual([content.lang, content.map, content.brand, content.phone.text, content.phone.href], [lang, 'google', 'Absatz-Bar, Schuh & Schlüssel', '030 1234567', 'tel:+49301234567']);
    // Рубрики латиницей на русский сайт не идут: так отсекаются английские рубрики, которые Яндекс отдаёт через VPN.
    assert.deepEqual(content.services.map(s => s.title), lang === 'ru' ? [] : ['Schuhreparatur', 'Schlüsseldienst']);
    for (const t of Object.values(await build.templates())) {
      const html = t.render(content);
      assert.ok(html.includes(`<html lang="${lang}">`) && html.includes('google.com/maps?q=51.34,12.37') && !html.includes('yandex.ru/map-widget'), `${lang}/${t.meta.key}: язык и карта`);
      assert.ok(!/undefined|\[object Object\]|\{[a-z]+\}/i.test(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')), `${lang}/${t.meta.key}: в разметке мусор или незаполненная подстановка`);
      if (lang !== 'ru') assert.ok(!/[а-яё]/i.test(html), `${lang}/${t.meta.key}: на сайте осталась кириллица`);
    }
    const d = draft({ lead: LEAD, site: { lang, publishedUrl: 'https://x.example/a/' } });
    assert.ok(d.text.includes('https://x.example/a/') && d.text.includes('Absatz-Bar, Schuh & Schlüssel')); assert.deepEqual(d.channels.map(c => c.kind + (c.guess ? '?' : '')), ['wa?', 'sms', 'tel']);
    if (lang !== 'ru') assert.ok(!/[а-яё]/i.test(d.text), `${lang}: в сообщении владельцу осталась кириллица`);
  }
  const ru = siteStrings('ru'), xx = siteStrings('xx'); assert.equal(xx.lang, 'ru'); assert.equal(ru.n('reviews_google', 2), '2 отзыва в Google Картах');
});

test('словари переводов полные: каждый язык проходит проверку', async t => {
  const { spawnSync } = await import('node:child_process');
  const have = Object.keys(i18n.LANGS).filter(l => l !== 'ru' && fs.existsSync(path.join(ROOT, 'lk/i18n', l + '.json')));
  if (!have.length) return t.skip('переводов пока нет');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'lk/i18n/check.mjs'), ...have], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout.split('\n').filter(l => /ошибок|^\s{2}/.test(l)).slice(0, 12).join('\n'));
});

test('исходный словарь соответствует коду: новых непереведённых строк нет', async () => {
  const { spawnSync } = await import('node:child_process');
  const before = fs.readFileSync(path.join(ROOT, 'lk/i18n/ru.json'), 'utf8');
  spawnSync(process.execPath, [path.join(ROOT, 'lk/i18n/extract.mjs')]);
  const after = fs.readFileSync(path.join(ROOT, 'lk/i18n/ru.json'), 'utf8'); fs.writeFileSync(path.join(ROOT, 'lk/i18n/ru.json'), before);
  assert.equal(after, before, 'в коде появились или исчезли строки: запусти node lk/i18n/extract.mjs и допереведи');
});
