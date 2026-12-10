import test from 'node:test'; import assert from 'node:assert/strict';
import { analyzeHtml, classify } from '../lib/check-site.mjs';
import { hostKind, baseDomain } from '../lib/hosts.mjs';
import { merge } from '../lib/merge.mjs';
import { scoreLead, ownership } from '../lib/score.mjs';
import * as yandex from '../lib/sources/yandex.mjs'; import * as gis2 from '../lib/sources/gis2.mjs';
process.env.WEBSI_LANG = 'ru';   // тесты сверяют русские строки

const now = new Date('2026-11-28');
const live = `<html><head><title>Сантехник Север</title><meta name="viewport" content="width=device-width"></head><body>${'Услуги сантехника в Казани. '.repeat(80)}© 2026</body></html>`;

test('живой сайт не помечается', () => {
  const a = analyzeHtml(live, { now }); assert.deepEqual(a.dead, []); assert.deepEqual(a.outdated, []);
});
test('заглушки регистратора и хостера', () => {
  for (const t of ['Срок регистрации домена example.ru истёк', 'Домен припаркован', 'Сайт временно заблокирован', 'Welcome to nginx!', 'This domain is for sale'])
    assert.match(analyzeHtml(`<html><body><h1>${t}</h1></body></html>`, { now }).dead[0] || '', /^parked:/, t);
});
test('слова заглушки в длинном живом тексте не считаются', () => {
  assert.deepEqual(analyzeHtml(live.replace('© 2026', 'Поможем купить домен. © 2026'), { now }).dead, []);
});
test('пустая страница', () => assert.deepEqual(analyzeHtml('<html><body></body></html>', { now }).dead, ['empty_page']));
test('признаки устаревшего сайта', () => {
  const a = analyzeHtml(`<html><head><meta charset="windows-1251"></head><body><font>${'текст '.repeat(100)}</font> © 2009-2014</body></html>`, { now, lastModified: 'Tue, 01 Jan 2019 00:00:00 GMT' });
  assert.deepEqual(a.outdated, ['no_mobile_viewport', 'copyright_2014', 'legacy_markup', 'legacy_charset', 'last_modified_2019']);
});
test('типы хостов', () => {
  assert.equal(hostKind('vk.com'), 'social'); assert.equal(hostKind('m.vk.com'), 'social');
  assert.equal(hostKind('firma.tilda.ws'), 'builder'); assert.equal(hostKind('www.avito.ru'), 'aggregator');
  assert.equal(hostKind('santehnik-sever.ru'), 'own'); assert.equal(hostKind('vk.company.ru'), 'own');
  assert.equal(baseDomain('www.shop.firma.ru'), 'firma.ru');
});
test('без ссылок и только соцсети — без сети', async () => {
  assert.equal((await classify([])).status, 'no_site');
  const r = await classify(['https://vk.com/sever', 'https://t.me/sever']);
  assert.equal(r.status, 'social_only'); assert.equal(r.social.length, 2);
});

const ya = { id: '111', title: 'Сантехник Север', fullAddress: 'Казань, ул. Баумана, 1', coordinates: [49.1, 55.79],
  urls: ['http://santehnik-sever.ru/?utm_source=yandex&yclid=1'], phones: [{ number: '+7 (843) 555-01-34' }],
  socialLinks: [{ type: 'vkontakte', href: 'https://vk.ru/sever' }], ratingData: { reviewCount: 12, ratingValue: 4.8 }, categories: [{ name: 'Сантехнические работы' }], status: 'open' };
const g = { id: '70000001_abc', type: 'branch', name: 'Север, сантехник', address_name: 'Баумана, 1', point: { lat: 55.7901, lon: 49.1002 },
  reviews: { general_review_count: 37, general_rating: 4.6 }, org: { branch_count: 1 }, rubrics: [{ name: 'Сантехнические работы' }] };

test('Яндекс: карточка из выдачи, рекламные хвосты срезаны', () => {
  const n = yandex.normalize(ya);
  assert.deepEqual(n.urls, ['http://santehnik-sever.ru/', 'https://vk.ru/sever']);
  assert.deepEqual(n.phones, ['+7 (843) 555-01-34']); assert.equal(n.lat, 55.79); assert.equal(n.reviewCount, 12);
  assert.equal(yandex.findItems({ a: [{ stack: { results: { items: [ya] } } }] }).length, 1);
});
test('2ГИС: состояние страницы и контакты карточки', () => {
  const state = { data: { entity: { profile: { 70000001: { data: { ...g, contact_groups: [{ contacts: [
    { type: 'phone', text: '+7 (843) 555-01-34', value: '+78435550134' }, { type: 'website', text: 'sever.ru', url: 'https://sever.ru', value: 'https://link.2gis.ru/1.2/abc' },
    { type: 'email', value: 'a@sever.ru' }, { type: 'whatsapp', url: 'https://wa.me/79000000000' }] }] } } } } } };
  const html = `<script>var initialState = JSON.parse('${JSON.stringify(state).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}');</script>`;
  const n = gis2.normalize(gis2.stateFromHtml(html).data.entity.profile[70000001].data);
  assert.deepEqual(n.urls, ['https://sever.ru/', 'https://wa.me/79000000000']); assert.deepEqual(n.emails, ['a@sever.ru']);
  assert.equal(n.hasContacts, true); assert.equal(gis2.normalize(g).hasContacts, false);
});
test('склейка Яндекса и 2ГИС по названию и координатам', () => {
  const out = merge([yandex.normalize(ya), gis2.normalize(g), gis2.normalize({ ...g, id: '9', name: 'Аквамастер', point: { lat: 55.9, lon: 49.3 } })]);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0].sources, { yandex: '111', gis2: '70000001' });
  assert.equal(out[0].reviewCount, 37); assert.equal(out[0].linksKnown, true); assert.equal(out[1].linksKnown, false);
});

test('приоритет: один провал обнуляет лид, а не перекрывается отзывами', () => {
  const lead = (name, more = {}) => ({ name, categories: [], phones: ['+7 (917) 000-00-00'], urls: ['https://wa.me/79170000000'], reviewCount: 188, rating: 5,
    site: { status: 'dead', confidence: 'high', reasons: ['dns_not_found'] }, ...more });
  assert.equal(scoreLead(lead('Сантехник Север')).tier, 'hot');
  for (const n of ['МУП Водоканал', 'Volgokommunenergo', 'Казанская эксплуатационная компания', 'Управляющая компания Уют', 'Городская Сантехническая Компания', 'Энергосетьтранс, электромонтажная фирма'])
    assert.notEqual(scoreLead(lead(n)).tier, 'hot', n);
  assert.ok(scoreLead(lead('Атум, Склад')).score < scoreLead(lead('Сантехник Север')).score);   // магазин или склад — ниже мастера
  assert.equal(ownership(lead('Частный мастер', { categories: ['municipal housing authority'] })), 'state');
  assert.equal(ownership(lead('Городок, кафе')), 'private');
  assert.equal(scoreLead(lead('Лемана Про'), 3).tier, 'cold');                                  // сеть
  assert.equal(scoreLead(lead('Мастер', { phones: [], urls: [] })).tier, 'cold');               // не достучаться
  assert.equal(scoreLead(lead('Мастер', { reviewCount: 0 })).tier, 'cold');                     // мёртвый сайт и ни одного отзыва
  assert.notEqual(scoreLead(lead('Мастер', { site: { status: 'dead', confidence: 'low', reasons: ['unreachable:TIMEOUT/TIMEOUT'] } })).tier, 'hot');
  assert.equal(scoreLead(lead('Кафе', { site: { status: 'ok', confidence: 'high', reasons: [] } })).tier, 'none');
  assert.deepEqual(scoreLead(lead('Сантехник Север')).parts.map(x => x.key), ['need', 'alive', 'fit', 'reach']);
});
