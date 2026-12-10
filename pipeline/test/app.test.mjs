// Тесты приложения: настройки, сборка сайтов, агент правок, фото, публикация, сервер.
// Настоящих ключей не нужно: Claude и сервисы картинок подменены локальными заглушками.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { mockClaude, lead } from './support/mock.mjs';

// Окружение задаём до загрузки модулей: папка данных и файл настроек — временные.
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'websi-test-'));
process.env.WEBSI_DATA = path.join(TMP, 'data'); process.env.WEBSI_ENV_FILE = path.join(TMP, '.env'); process.env.WEBSI_LANG = 'ru';   // тесты сверяют русские строки
for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'OPENAI_API_KEY', 'WEBSI_IMAGE_PROVIDER', 'YANDEX_API_KEY', 'S3_ENDPOINT', 'STUDIO_NAME', 'STUDIO_URL', 'WEBSI_MODEL']) delete process.env[k];
fs.mkdirSync(process.env.WEBSI_DATA, { recursive: true });
const config = await import('../lib/config.mjs');
const { UserError, buildParams } = await import('../lib/claude.mjs');
const { zip } = await import('../lib/zip.mjs');
const { sign } = await import('../lib/s3.mjs');
const imagegen = await import('../lib/imagegen.mjs');
const { buildContent, validateContent } = await import('../sites/content.mjs');
const niche = await import('../sites/niche.mjs');
const build = await import('../sites/build.mjs');
const agent = await import('../sites/agent.mjs');
const { draft } = await import('../sites/outreach.mjs');
const { start } = await import('../server.mjs');
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const RUN = { niche: 'цветы', city: 'Казань', collectedAt: '2026-12-01T10:00:00.000Z', leads: [lead()] };
fs.writeFileSync(path.join(process.env.WEBSI_DATA, 'цветы-казань-2026-12-01.json'), JSON.stringify(RUN));
const SLUG = 'gis2-70000001000000001';

test('настройки: сохраняются в .env, секреты наружу не выходят', () => {
  config.save({ ANTHROPIC_API_KEY: 'sk-ant-secret-1234', STUDIO_NAME: 'Студия "Ромб"', НЕИЗВЕСТНО: 'x' });
  assert.equal(config.cfg('ANTHROPIC_API_KEY'), 'sk-ant-secret-1234');
  assert.equal(config.cfg('STUDIO_NAME'), 'Студия "Ромб"');
  assert.equal(config.cfg('WEBSI_MODEL'), 'claude-opus-5-5', 'значение по умолчанию');
  const st = config.status(); const key = st.fields.find(f => f.key === 'ANTHROPIC_API_KEY');
  assert.deepEqual([key.set, key.value, key.tail], [true, '', '1234']);
  assert.ok(!JSON.stringify(st).includes('sk-ant'), 'ключ не должен попадать в сводку');
  assert.ok(!fs.readFileSync(process.env.WEBSI_ENV_FILE, 'utf8').includes('НЕИЗВЕСТНО'));
  assert.throws(() => config.save({ WEBSI_EFFORT: 'сверхсильно' }));
  config.save({ STUDIO_NAME: '' }); assert.equal(config.cfg('STUDIO_NAME'), '');
});

test('запрос к Claude: напрямую — с запасной моделью и потоковыми аргументами, через шлюз — без них', () => {
  const tools = [{ name: 'a', input_schema: { type: 'object' } }];
  const direct = buildParams({ messages: [], tools, direct: true });
  assert.equal(direct.model, 'claude-opus-5-5'); assert.deepEqual(direct.thinking, { type: 'adaptive' });
  assert.equal(direct.fallbacks, 'default'); assert.deepEqual(direct.betas, ['server-side-fallback-2026-07-01']);
  assert.equal(direct.tools[0].eager_input_streaming, true);
  const proxied = buildParams({ messages: [], tools, direct: false, schema: { type: 'object' } });
  assert.ok(!('fallbacks' in proxied) && !('betas' in proxied) && !('eager_input_streaming' in proxied.tools[0]));
  assert.equal(proxied.output_config.format.type, 'json_schema');
  assert.ok(!('fallbacks' in buildParams({ messages: [], direct: true, model: 'claude-haiku-5-5' })), 'у Haiku запасной модели нет');
});

test('подпись S3 совпадает с эталонными примерами AWS', () => {
  const k = { region: 'us-east-1', accessKey: 'AKIAIOSFODNN7EXAMPLE', secretKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' };
  const empty = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  assert.match(sign({ ...k, method: 'GET', path: '/test.txt', payloadHash: empty, headers: { host: 'examplebucket.s3.amazonaws.com', range: 'bytes=0-9', 'x-amz-content-sha256': empty, 'x-amz-date': '20130524T000000Z' } }),
    /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
  const ph = '44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072';
  assert.match(sign({ ...k, method: 'PUT', path: '/test$file.text', payloadHash: ph, headers: { date: 'Fri, 24 May 2013 00:00:00 GMT', host: 'examplebucket.s3.amazonaws.com', 'x-amz-content-sha256': ph, 'x-amz-date': '20130524T000000Z', 'x-amz-storage-class': 'REDUCED_REDUNDANCY' } }),
    /Signature=98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd$/);
});

test('архив ZIP читается обычным unzip', t => {
  const f = path.join(TMP, 't.zip'); fs.writeFileSync(f, zip([{ name: 'index.html', data: Buffer.from('<h1>привет</h1>'.repeat(40)) }, { name: 'assets/a.bin', data: Buffer.from([1, 2, 3]) }]));
  const r = spawnSync('unzip', ['-p', f, 'index.html']); if (r.error) return t.skip('нет unzip');
  assert.equal(r.stdout.toString('utf8'), '<h1>привет</h1>'.repeat(40));
});

test('картинки: запрос к Images API и разбор ответа', async () => {
  config.save({ WEBSI_IMAGE_PROVIDER: 'openai', OPENAI_API_KEY: 'sk-img' });
  let seen; const f = async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return new Response(JSON.stringify({ data: [{ b64_json: Buffer.from('JPEG').toString('base64') }] })); };
  const out = await imagegen.generate({ prompt: 'a cat', ratio: '16:9' }, f);
  assert.equal(seen.url, 'https://api.openai.com/v1/images/generations'); assert.equal(seen.init.headers.authorization, 'Bearer sk-img');
  assert.deepEqual([seen.body.model, seen.body.size, seen.body.output_format, seen.body.n], ['gpt-image-2', '1536x1024', 'jpeg', 1]);
  assert.deepEqual([out.bytes.toString(), out.ext], ['JPEG', 'jpg']);
  await assert.rejects(imagegen.generate({ prompt: 'x', ratio: '1:1' }, async () => new Response('{"error":{"message":"bad key"}}', { status: 401 })), e => e instanceof UserError && e.code === 'auth');
});

test('картинки: YandexART ставит операцию и дожидается результата', async () => {
  config.save({ WEBSI_IMAGE_PROVIDER: 'yandex', YANDEX_API_KEY: 'yk', YANDEX_FOLDER_ID: 'b1gfolder' });
  const calls = []; let polls = 0; const waits = [];
  const f = async (url, init = {}) => { calls.push({ url, init });
    if (url.endsWith('/imageGenerationAsync')) return new Response(JSON.stringify({ id: 'op1', done: false }));
    return new Response(JSON.stringify(++polls < 2 ? { id: 'op1', done: false } : { id: 'op1', done: true, response: { image: Buffer.from('IMG').toString('base64') } })); };
  const out = await imagegen.generate({ prompt: 'x'.repeat(700), ratio: '9:16' }, f, async ms => { waits.push(ms); });
  const first = JSON.parse(calls[0].init.body);
  assert.equal(first.modelUri, 'art://b1gfolder/yandex-art/latest'); assert.equal(first.messages[0].text.length, 500);
  assert.deepEqual(first.generationOptions.aspectRatio, { widthRatio: '9', heightRatio: '16' });
  assert.equal(calls[0].init.headers.authorization, 'Api-Key yk'); assert.match(calls[1].url, /\/operations\/op1$/);
  assert.equal(out.bytes.toString(), 'IMG'); assert.equal(waits.length, 2, 'между опросами — пауза');
  config.save({ WEBSI_IMAGE_PROVIDER: '' });
});

test('контент: только факты из карточки, проверка отсекает опасные значения', async () => {
  const pack = await niche.resolvePack({ run: RUN, lead: lead(), allowGenerate: false });
  assert.equal(pack.key, 'generic');
  const { content } = buildContent(lead(), pack, { city: 'Казань', studio: { name: 'Студия', url: 'https://studio.example' } });
  assert.deepEqual(validateContent(content), []);
  assert.equal(content.brand, 'Ромашка'); assert.equal(content.phone.text, '+7 917 111-22-33', 'мобильный идёт первым');
  assert.equal(content.wa.num, '79171112233'); assert.deepEqual(content.hero.title, ['Цветы', 'в Казани']);
  assert.deepEqual(content.services.map(s => s.title), ['Цветы', 'Доставка цветов', 'Оформление праздников'], 'услуги запасного пака — рубрики карточки');
  assert.equal(content.rating.value, '4.7');
  assert.equal(buildContent(lead({ rating: 3.2 }), pack).content.rating, null, 'низкий рейтинг не показываем');
  const bad = structuredClone(content); bad.colors.accent = 'red;}body{display:none'; bad.tg = 'javascript:alert(1)'; bad.img.hero = '../../secret';
  assert.equal(validateContent(bad).length, 3);
});

test('шаблоны: собираются с фото и без, чужие стили не ломают страницу', async () => {
  const { content } = buildContent(lead(), niche.genericPack('цветы'), { city: 'Казань' });
  for (const t of Object.values(await build.templates())) {
    const html = t.render(content, { css: '.x{color:red}</style><script>alert(1)</script>' });
    assert.ok(!/undefined|\[object Object\]|NaN/.test(html), t.meta.key + ': в разметке мусор');
    assert.ok(html.includes('.x{color:red}') && !html.includes('</style><script>alert(1)'), t.meta.key + ': стили должны остаться стилями');
    assert.ok(html.includes('Ромашка') && html.includes('tel:+79171112233'));
    assert.ok(!html.includes('<img'), t.meta.key + ': без фото картинок быть не должно');
    const esc = t.render({ ...content, brand: '<b>x</b>"' }); assert.ok(!esc.includes('<b>x</b>'), 'название экранируется');
  }
});

test('сайт: создание, правка, отмена, ручной режим, архив', async () => {
  const made = await build.createSite({ lead: lead(), run: RUN, runId: 'цветы-казань-2026-12-01', allowGenerate: false });
  assert.deepEqual([made.slug, made.template, made.niche], [SLUG, 'master', 'generic']);
  const www = path.join(process.env.WEBSI_DATA, 'sites', SLUG, 'www');
  assert.ok(fs.readFileSync(path.join(www, 'index.html'), 'utf8').includes('Ромашка'));
  assert.ok(fs.existsSync(path.join(www, 'assets', 'onest.woff2')));
  await build.updateContent(SLUG, c => { c.hero.title[1] = 'с доставкой'; }, 'заголовок');
  assert.ok(build.readHtml(SLUG).includes('с доставкой'));
  await assert.rejects(build.updateContent(SLUG, c => { c.brand = ''; }), UserError);
  assert.equal(await build.undo(SLUG), 'заголовок'); assert.ok(!build.readHtml(SLUG).includes('с доставкой'));
  await build.setTemplate(SLUG, 'supra'); assert.ok(build.readHtml(SLUG).includes('montserrat'));
  build.editHtml(SLUG, '<title>Ромашка', '<title>РОМАШКА'); assert.equal(build.readSite(SLUG).meta.mode, 'custom');
  await assert.rejects(build.updateContent(SLUG, c => { c.band = 'x'; }), e => e.code === 'custom_mode');
  assert.throws(() => build.editHtml(SLUG, 'нет такого текста', 'x'), e => e.code === 'no_match');
  await build.undo(SLUG); assert.equal(build.readSite(SLUG).meta.mode, 'template');
  await build.undo(SLUG); assert.equal(build.readSite(SLUG).meta.template, 'master');
  const f = path.join(TMP, 's.zip'); fs.writeFileSync(f, build.zipSite(SLUG)); const list = spawnSync('unzip', ['-Z1', f]);
  if (!list.error) assert.deepEqual(list.stdout.toString().trim().split('\n').sort(), ['assets/literata-italic.woff2', 'assets/onest.woff2', 'index.html']);
  assert.throws(() => build.readSite('../x'), UserError);
});

test('фото: генерация заменяет слот, попадает в общий набор ниши и подхватывается новым сайтом', async () => {
  config.save({ WEBSI_IMAGE_PROVIDER: 'openai', OPENAI_API_KEY: 'sk-img' });
  const real = globalThis.fetch; const prompts = [];
  globalThis.fetch = async (url, init) => { prompts.push(JSON.parse(init.body)); return new Response(JSON.stringify({ data: [{ b64_json: Buffer.from('PHOTO' + prompts.length).toString('base64') }] })); };
  try {
    const done = await build.generatePhotos(SLUG, { slots: ['hero'], prompt: 'A bouquet of peonies on a marble table.' });
    assert.deepEqual(done, ['hero']); assert.match(prompts[0].prompt, /peonies.*Vertical photo/s); assert.equal(prompts[0].size, '1024x1536');
    const { content } = build.readSite(SLUG); assert.match(content.img.hero, /^assets\/hero-[a-z0-9]+\.jpg$/);
    assert.ok(build.readHtml(SLUG).includes(content.img.hero));
    await assert.rejects(build.generatePhotos(SLUG), e => e.code === 'no_jobs', 'у запасной ниши заданий на фото нет');
  } finally { globalThis.fetch = real; config.save({ WEBSI_IMAGE_PROVIDER: '' }); }
  await build.uploadPhoto(SLUG, 'about', Buffer.from('MINE'), 'png'); assert.match(build.readSite(SLUG).content.img.about, /^assets\/about-[a-z0-9]+\.png$/);
  await assert.rejects(build.uploadPhoto(SLUG, 'нет', Buffer.from('x'), 'png'), e => e.code === 'no_slot');
  await assert.rejects(build.uploadPhoto(SLUG, 'hero', Buffer.from('x'), 'exe'), e => e.code === 'bad_type');
});

test('публикация: файлы уходят в папку сайта, страница — последней', async () => {
  await assert.rejects(build.publishSite(SLUG), e => e.code === 'no_publish');
  config.save({ S3_ENDPOINT: 'https://storage.example', S3_BUCKET: 'sites', S3_ACCESS_KEY: 'a', S3_SECRET_KEY: 'b', S3_PUBLIC_URL: 'https://sites.website.example/' });
  const sent = []; const url = await build.publishSite(SLUG, { put: async o => sent.push(o) });
  assert.equal(url, 'https://sites.website.example/romashka-kazan-0001/'); assert.equal(build.readSite(SLUG).meta.publishedUrl, url);
  assert.equal(sent.at(-1).key, 'romashka-kazan-0001/index.html'); assert.equal(sent.at(-1).type, 'text/html; charset=utf-8');
  assert.ok(sent.every(o => o.key.startsWith('romashka-kazan-0001/')) && !sent.some(o => /site\.json|content\.json/.test(o.key)));
  const d = draft({ lead: lead(), site: build.readSite(SLUG).meta });
  assert.ok(d.text.includes(url) && d.text.includes('только страницы в соцсетях')); assert.deepEqual(d.channels.map(c => c.kind), ['wa', 'tg', 'sms', 'tel']);
});

test('правки агента по полям: запреты и целостность', () => {
  const { content } = buildContent(lead(), niche.genericPack('цветы'), { city: 'Казань' });
  const c = agent.applyChanges(structuredClone(content), [{ path: 'hero.title.0', value: 'Букеты' }, { path: 'ui.cta', value: 'Заказать букет' }, { path: 'colors.gold', value: '#d6a75c' },
    { path: 'services', value: [{ title: 'Свадебные букеты', text: 'Соберём под ваш образ.' }, { id: 'cvety', title: 'Цветы', text: '' }] }]);
  assert.equal(c.hero.title[0], 'Букеты'); assert.equal(c.ui.cta, 'Заказать букет'); assert.deepEqual(c.services.map(s => s.id), ['svadebnye-bukety', 'cvety']);
  assert.deepEqual(validateContent(c), []);
  for (const p of ['logo', 'img.hero', 'services.0.photo', 'version', 'nope', 'hero.nope', 'phone.text.x'])
    assert.throws(() => agent.applyChanges(structuredClone(content), [{ path: p, value: 'x' }]), UserError, p);
});

test('ниша через Claude: ответ по схеме превращается в пак и сохраняется', async () => {
  const raw = { kind: 'venue', palette: 'plum', what: 'цветочная мастерская', hero: { title: ['Цветы,', 'которые запомнят'], sub: 'Соберём букет к любому поводу. Позвоните или напишите.' }, band: 'Каждый букет собираем вручную.',
    services: Array.from({ length: 7 }, (_, i) => ({ title: 'Услуга ' + i, text: 'Описание.', photo: 'A bouquet number ' + i })), steps: [{ title: 'Пишете', text: 'a' }, { title: 'Собираем', text: 'b' }, { title: 'Забираете', text: 'c' }],
    formTitle: 'Заказать букет', formHint: 'Например: букет на день рождения', aboutText: ['Собираем букеты.', 'Напишите нам.'],
    ui: { cta: 'Заказать букет', nav: ['Букеты', 'О нас', 'Контакты'], servicesLabel: 'Букеты', servicesTitle: ['Что мы', 'собираем'], servicesNote: 'x', servicesCta: 'Спросить', bandLabel: 'a', bandTitle: 'b', bandCta: 'c', visitLabel: 'd', visitTitle: 'e', visitText: 'f' },
    photoStyle: 'Soft daylight. No text, no logos, no watermarks.', photoPrompts: { hero: 'Peonies in a vase.', about: 'Florist tools.', about2: 'Ribbon rolls.', band: 'A flower shop interior.' } };
  const mock = await mockClaude([{ blocks: [{ type: 'text', text: JSON.stringify(raw) }] }]);
  config.save({ ANTHROPIC_API_KEY: 'sk-test', ANTHROPIC_BASE_URL: mock.url });
  try {
    const pack = await niche.resolvePack({ run: RUN, lead: lead(), sample: { categories: ['Цветы'], names: ['Ромашка'] } });
    assert.deepEqual([pack.key, pack.kind, pack.services.length, pack.colors.accent], ['ai-цветы', 'venue', 6, niche.PALETTES.plum.accent]);
    assert.equal(pack.photoPrompts.services['usluga-0'], 'A bouquet number 0');
    const req = mock.requests[0].body; assert.equal(req.output_config.format.type, 'json_schema'); assert.equal(req.stream, true); assert.match(req.messages[0].content, /«цветы»/);
    assert.equal((await niche.resolvePack({ run: RUN, lead: lead() })).key, 'ai-цветы', 'второй раз берём сохранённый пак'); assert.equal(mock.requests.length, 1);
    const made = await build.createSite({ lead: lead(), run: RUN, runId: 'цветы-казань-2026-12-01' });
    assert.deepEqual([made.template, made.niche], ['supra', 'ai-цветы']); assert.equal((await build.photoJobs(SLUG)).length, 11);
    // Ошибка Claude не должна мешать созданию сайта: берём запасной пак и предупреждаем.
    mock.script.push({ status: 401, errorType: 'authentication_error', message: 'invalid x-api-key' });
    const other = await build.createSite({ lead: lead({ sources: { gis2: '70000001000000002' } }), run: { niche: 'ремонт часов', city: 'Казань' } });
    assert.equal(other.niche, 'generic'); assert.match(other.warnings[0], /не принял ключ/);
  } finally { await mock.close(); }
});

test('агент: меняет контент инструментом, чинит неверный вызов, один шаг отмены на сообщение', async () => {
  const mock = await mockClaude([
    { blocks: [{ type: 'text', text: 'Сейчас поправлю.' }, { type: 'tool_use', name: 'set_content', input: { changes: [{ path: 'colors.accent', value: 'ярко-красный' }] } }, { type: 'tool_use', name: 'set_css', input: {} }] },
    { blocks: [{ type: 'tool_use', name: 'set_content', input: { changes: [{ path: 'colors.accent', value: '#c2185b' }, { path: 'hero.title.0', value: 'Букеты,' }] } }, { type: 'tool_use', name: 'set_css', input: { css: '.hero h1{letter-spacing:0}' } }] },
    { blocks: [{ type: 'text', text: 'Сделал акцент малиновым и поменял заголовок.' }] },
  ]);
  config.save({ ANTHROPIC_API_KEY: 'sk-test', ANTHROPIC_BASE_URL: mock.url });
  try {
    const before = build.readSite(SLUG); const events = [];
    const out = await agent.runAgent({ slug: SLUG, text: 'Сделай акцент малиновым и заголовок «Букеты,»', onEvent: e => events.push(e) });
    assert.deepEqual(out, { reply: 'Сделал акцент малиновым и поменял заголовок.', changed: true });
    const after = build.readSite(SLUG);
    assert.equal(after.content.colors.accent, '#c2185b'); assert.equal(after.content.hero.title[0], 'Букеты,'); assert.equal(after.css, '.hero h1{letter-spacing:0}');
    assert.equal(after.history, before.history + 1, 'все правки одного сообщения — один шаг отмены');
    assert.ok(build.readHtml(SLUG).includes('#c2185b') && build.readHtml(SLUG).includes('letter-spacing:0'));
    // Второй запрос несёт результаты инструментов: отказ проверки и сообщение о неверных аргументах.
    const results = mock.requests[1].body.messages.at(-1).content;
    assert.deepEqual(results.map(r => r.is_error), [true, true]); assert.match(results[0].content, /colors/); assert.match(results[1].content, /INVALID_JSON/);
    assert.equal(mock.requests[0].body.messages[0].content[0].text.includes('<site_state>'), true);
    assert.ok(!mock.requests[0].body.tools.some(t => t.name === 'generate_photo'), 'без сервиса картинок инструмента фото нет');
    assert.ok(events.some(e => e.type === 'changed') && events.some(e => e.type === 'text'));
    assert.deepEqual(agent.readChat(SLUG).map(m => m.role), ['user', 'assistant']);
    await build.undo(SLUG); assert.equal(build.readSite(SLUG).content.colors.accent, before.content.colors.accent);
    // Ошибка API посреди хода: разговор откатывается к состоянию до сообщения.
    mock.script.push({ status: 429, errorType: 'rate_limit_error', message: 'slow down' }, { status: 429, errorType: 'rate_limit_error' }, { status: 429, errorType: 'rate_limit_error' });
    await assert.rejects(agent.runAgent({ slug: SLUG, text: 'ещё правка' }), e => e instanceof UserError && e.code === 'rate');
    mock.script.length = 0; mock.script.push({ blocks: [{ type: 'text', text: 'Что именно поменять?' }] });
    const again = await agent.runAgent({ slug: SLUG, text: 'сделай красиво' }); assert.deepEqual(again, { reply: 'Что именно поменять?', changed: false });
    assert.equal(mock.requests.at(-1).body.messages.length, 7, 'сорванный ход в разговор не попал: шесть сообщений первого хода и новое');
  } finally { await mock.close(); }
});

test('сервер: только свои запросы, создание сайта и чат через API', async () => {
  const mock = await mockClaude([{ blocks: [{ type: 'tool_use', name: 'set_content', input: { changes: [{ path: 'preview', value: false }] } }] }, { blocks: [{ type: 'text', text: 'Убрал плашку.' }] }]);
  config.save({ ANTHROPIC_API_KEY: 'sk-test', ANTHROPIC_BASE_URL: mock.url });
  const { url, sitesUrl, close } = await start({ port: 0 }); const api = (p, init) => fetch(url + p.slice(1), init);
  const post = (p, b) => api(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const lines = async r => (await r.text()).trim().split('\n').map(l => JSON.parse(l));
  try {
    const state = await (await api('/api/state')).json();
    assert.equal(state.runs[0].id, 'цветы-казань-2026-12-01'); assert.ok(state.templates.length >= 2); assert.ok(!JSON.stringify(state).includes('sk-test'));
    assert.equal((await api('/api/state', { headers: { origin: 'http://evil.example' } })).status, 403);
    assert.equal((await api('/api/collect', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' })).status, 415);
    assert.equal((await api('/api/runs/..%2F..%2F.env')).status, 404);
    assert.equal((await api('/api/state', { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403, 'запрос со страницы сайта к API отклоняется');
    assert.equal(state.sitesOrigin + '/', sitesUrl); assert.notEqual(new URL(sitesUrl).port, new URL(url).port, 'сайты живут на другом порту, то есть в другом источнике');
    assert.equal((await fetch(sitesUrl + 's/' + SLUG + '/..%2Fsite.json')).status, 403);
    assert.equal((await fetch(sitesUrl + 'api/state')).status, 404, 'на порту сайтов API нет');
    assert.ok((await (await fetch(sitesUrl + 's/' + SLUG + '/')).text()).includes('Ромашка'));
    assert.equal((await api('/s/' + SLUG + '/', { redirect: 'manual' })).headers.get('location'), sitesUrl + 's/' + SLUG + '/');
    const made = await lines(await post('/api/sites', { key: 'gis2:70000001000000001', run: 'цветы-казань-2026-12-01', template: 'master' }));
    assert.equal(made.at(-1).type, 'done'); assert.equal(made.at(-1).template, 'master');
    assert.equal((await post('/api/sites', { key: 'gis2:404' })).status, 400);
    const chat = await lines(await post(`/api/sites/${SLUG}/chat`, { text: 'убери плашку предпросмотра' }));
    assert.deepEqual(chat.at(-1), { type: 'done', reply: 'Убрал плашку.', changed: true }); assert.ok(chat.some(e => e.type === 'tool'));
    const view = await (await api(`/api/sites/${SLUG}`)).json(); assert.equal(view.content.preview, false); assert.equal(view.lead.name, lead().name); assert.ok(view.slots.some(s => s.slot === 'hero'));
    assert.equal((await (await post(`/api/sites/${SLUG}/undo`, {})).json()).undone, 'убери плашку предпросмотра');
    assert.equal((await api(`/api/sites/${SLUG}/zip`)).headers.get('content-type'), 'application/zip');
    const msg = await (await api(`/api/sites/${SLUG}/message`)).json(); assert.ok(msg.text.includes('Ромашка'));
    assert.equal((await (await post('/api/leads/state', { key: 'gis2:70000001000000001', stage: 'sent' })).json()).stage, 'sent');
    assert.equal((await post('/api/leads/state', { key: '../x', stage: 'sent' })).status, 400);
    const saved = await (await post('/api/settings', { values: { STUDIO_NAME: 'Гоша' } })).json(); assert.equal(saved.fields.find(f => f.key === 'STUDIO_NAME').value, 'Гоша');
  } finally { close(); await mock.close(); }
});
