// Агент правок: человек пишет, что поменять на сайте, Claude меняет контент, стили, фото или саму страницу.
// Цикл «запрос → инструменты → результат» ведём сами: так видно каждый шаг, а на одно сообщение
// человека приходится ровно один шаг отмены. Инструменты трогают только папку этого сайта.
import fs from 'node:fs'; import path from 'node:path';
import { DATA, ready } from '../lib/config.mjs';
import { ask, textOf, UserError } from '../lib/claude.mjs';
import { readSite, snapshot, updateContent, setCss, setTemplate, generatePhotos, readHtml, editHtml, templateList, slotsOf, render } from './build.mjs';
import { slugId } from './niche.mjs';
import { LANGS, isLang, currentLang, L } from '../lib/i18n.mjs';

const SYSTEM = `Ты правишь одностраничный сайт местного бизнеса по просьбам человека, который этот сайт делает для владельца бизнеса. Человек пишет тебе в чате рядом с предпросмотром сайта.

Как устроен сайт. Страница собирается шаблоном из данных content.json и дополнительных стилей custom.css. В начале каждого сообщения человека ты получаешь блок <site_state> с текущим состоянием: шаблон, режим, места под фото, content.json и custom.css. Он всегда свежий — опирайся на него, а не на память о прошлых правках.

Чем править, от простого к сложному:
1. set_content — тексты, контакты, цвета, подписи кнопок, список услуг и шагов, плашка предпросмотра (поле preview). Этого хватает для большинства просьб.
2. set_css — когда нужно изменить вид: размеры, отступы, скругления, скрыть блок. Стили дописываются после стилей шаблона, поэтому перекрывают их. Передавай весь набор стилей целиком: старое содержимое custom.css заменяется.
3. set_template — сменить шаблон целиком.
4. generate_photo — новое фото для одного места на странице (доступно, если подключён сервис картинок).
5. read_page и edit_page — правка самой разметки страницы. Только когда первыми способами задачу не решить: новый блок, перестановка секций, свой скрипт. После edit_page сайт переходит в ручной режим: шаблон его больше не пересобирает, и set_content с set_css перестают действовать — дальше все правки идут через edit_page. Перед первой правкой разметки вызови read_page.

Правила:
- Меняй только то, о чём просили. Остальное оставляй как есть.
- О бизнесе известно только то, что есть в content.json и что сказал человек. Не добавляй от себя цены, сроки, гарантии, годы работы, награды, отзывы и имена. Если человек сам называет такой факт — добавляй.
- Тексты на сайте пишутся на языке сайта (он указан в <site_state>), с вежливым обращением к посетителю, принятым в этом языке (в русском «вы»), коротко и по делу. Просьба человека может быть на другом языке — сайт от этого язык не меняет, если он прямо об этом не просит.
- Цвета в content.json задаются как #rrggbb. Следи, чтобы текст оставался читаемым на фоне.
- Если просьба неясна или её можно понять по-разному — задай один короткий вопрос вместо правки.
- Если инструмент вернул ошибку — исправь вызов по её тексту; если не получается, объясни человеку, в чём дело.

Когда закончишь, ответь человеку одной-двумя фразами на языке ответа из <site_state> (по-русски — на «ты»): что изменилось на сайте. Без пересказа содержимого и без технических названий полей.`;

const TOOLS = [
  { name: 'set_content', description: 'Меняет поля content.json и пересобирает страницу. path — путь к полю через точку: «hero.title.0», «services.2.text», «colors.accent», «ui.cta», «preview», «phone.text». Чтобы добавить, убрать или переставить услуги или шаги, передай массив services или steps целиком. У каждой услуги есть id (латиница, цифры, дефис); у новой услуги id придумай сам. Поля img, logo и photo услуг этим инструментом не меняются. Все изменения одного вызова применяются вместе; если хоть одно не подходит, не применяется ни одно.',
    input_schema: { type: 'object', properties: { changes: { type: 'array', description: 'Список изменений', items: { type: 'object', properties: { path: { type: 'string' }, value: { description: 'Новое значение: строка, число, true/false, null, массив или объект — того же вида, что и текущее' } }, required: ['path', 'value'] } } }, required: ['changes'] } },
  { name: 'set_css', description: 'Заменяет дополнительные стили сайта (custom.css) целиком и пересобирает страницу. Стили идут после стилей шаблона. Пустая строка убирает все дополнительные стили.',
    input_schema: { type: 'object', properties: { css: { type: 'string' } }, required: ['css'] } },
  { name: 'set_template', description: 'Меняет шаблон сайта. Контент остаётся тем же, меняется оформление и набор блоков. Возвращает сайт из ручного режима в шаблонный: правки разметки, сделанные через edit_page, при этом теряются.',
    input_schema: { type: 'object', properties: { template: { type: 'string', description: 'Ключ шаблона из <site_state>' } }, required: ['template'] } },
  { name: 'generate_photo', description: 'Генерирует новое фото для одного места на странице и ставит его туда. slot — название места из <site_state>. prompt — что изображено, на английском, одно-два предложения: предмет съёмки и обстановка, без текста и логотипов на картинке. Кадрирование под место и общий стиль добавятся сами. Генерация платная и занимает до минуты — вызывай, только когда человек просит новое фото.',
    input_schema: { type: 'object', properties: { slot: { type: 'string' }, prompt: { type: 'string' } }, required: ['slot', 'prompt'] } },
  { name: 'read_page', description: 'Возвращает текущую разметку страницы (index.html) целиком. Нужна перед edit_page.', input_schema: { type: 'object', properties: {} } },
  { name: 'edit_page', description: 'Заменяет в разметке страницы фрагмент old_text на new_text. old_text должен встречаться в странице ровно один раз и совпадать с ней посимвольно. Переводит сайт в ручной режим.',
    input_schema: { type: 'object', properties: { old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['old_text', 'new_text'] } },
];
const MUTATING = new Set(['set_content', 'set_css', 'set_template', 'generate_photo', 'edit_page']);

// Потоковая передача аргументов отключает проверку на стороне API, поэтому проверяем сами (см. lib/claude.mjs).
const isStr = v => typeof v === 'string';
const VALID = {
  set_content: i => Array.isArray(i?.changes) && i.changes.length > 0 && i.changes.every(c => c && isStr(c.path) && c.path && 'value' in c),
  set_css: i => isStr(i?.css),
  set_template: i => isStr(i?.template),
  generate_photo: i => isStr(i?.slot) && isStr(i?.prompt) && i.prompt.trim().length > 3,
  read_page: () => true,
  edit_page: i => isStr(i?.old_text) && i.old_text.length > 0 && isStr(i?.new_text),
};

// Поля, которые агенту менять нельзя: служебные и те, у которых свой инструмент.
const LOCKED = /^(version|lang|logo|img(\.|$)|services\.\d+\.(photo|id)$)/;
const OPEN = /^(ui\.[A-Za-z]+(\.\d+)?|colors\.(dark|dark2|gold))$/;   // эти можно создавать, остальные должны существовать
export function applyChanges(content, changes) {
  for (const { path: p, value } of changes) {
    if (LOCKED.test(p)) throw new UserError(`Поле «${p}» этим инструментом не меняется`, 'locked');
    const keys = p.split('.'); let node = content;
    for (const k of keys.slice(0, -1)) {
      if (node === null || typeof node !== 'object' || !(k in node)) throw new UserError(`Нет поля «${p}»`, 'no_path');
      node = node[k];
    }
    const last = keys.at(-1);
    if (node === null || typeof node !== 'object') throw new UserError(`Нет поля «${p}»`, 'no_path');
    if (!(last in node) && !OPEN.test(p)) throw new UserError(`Нет поля «${p}». Новые поля создавать нельзя`, 'no_path');
    if (Array.isArray(node) && !/^\d+$/.test(last)) throw new UserError(`«${p}»: у массива нужен номер элемента`, 'no_path');
    node[last] = value;
  }
  // Массив услуг могли передать целиком: фото сохраняем по id, а недостающие id достраиваем.
  if (Array.isArray(content.services)) {
    const seen = new Set();
    content.services = content.services.map(s => {
      if (!s || typeof s !== 'object') return s;
      let id = isStr(s.id) && /^[a-z0-9-]+$/.test(s.id) ? s.id : slugId(s.title || 'x'); while (seen.has(id)) id += '-2'; seen.add(id);
      return { id, title: s.title, text: s.text ?? '', tag: s.tag ?? '', photo: s.photo ?? '' };
    });
  }
  return content;
}

// Разговор с агентом по каждому сайту держим в памяти процесса; история для показа — в chat.json.
const sessions = new Map();
const MAX_MESSAGES = 60, MAX_STEPS = 14;
const chatFile = slug => path.join(DATA, 'sites', slug, 'chat.json');
export const readChat = slug => { try { return JSON.parse(fs.readFileSync(chatFile(slug), 'utf8')); } catch { return []; } };
const logChat = (slug, item) => { const list = [...readChat(slug), { ...item, at: new Date().toISOString() }].slice(-200); fs.writeFileSync(chatFile(slug), JSON.stringify(list, null, 1)); };
export function resetChat(slug) { sessions.delete(slug); fs.rmSync(chatFile(slug), { force: true }); }

async function state(slug) {
  const { meta, content, css } = readSite(slug);
  const tpls = (await templateList()).map(t => `${t.key} — «${t.name}»: ${t.about}`).join('\n');
  const slots = (await slotsOf(meta, content)).map(s => `${s.slot} (${s.label}, ${s.ratio})`).join(', ');
  return `<site_state>
Шаблон: ${meta.template}. Режим: ${meta.mode === 'custom' ? 'ручной (правки только через edit_page)' : 'шаблонный'}.
Язык сайта: ${LANGS[isLang(content.lang) ? content.lang : 'ru'].english}. Язык ответа человеку: ${LANGS[currentLang()].english}.
Шаблоны:\n${tpls}
Места под фото: ${slots}. Сервис картинок: ${ready().image ? 'подключён' : 'не подключён'}.
content.json:
${JSON.stringify(content, null, 1)}
custom.css:
${css || '(пусто)'}
</site_state>`;
}

async function runTool(slug, name, input, emit) {
  switch (name) {
    case 'set_content': await updateContent(slug, c => applyChanges(c, input.changes), '', { snap: false }); return 'Готово, страница пересобрана.';
    case 'set_css': await setCss(slug, input.css, { snap: false }); return 'Готово, стили применены.';
    case 'set_template': await setTemplate(slug, input.template, { snap: false }); return `Готово, шаблон теперь ${input.template}.`;
    case 'generate_photo':
      emit({ type: 'tool', name, note: L('Генерирую фото') });
      await generatePhotos(slug, { slots: [input.slot], prompt: input.prompt, snap: false }); return 'Готово, фото заменено.';
    case 'read_page': return readHtml(slug);
    case 'edit_page': editHtml(slug, input.old_text, input.new_text, { snap: false }); return 'Готово, фрагмент заменён. Сайт в ручном режиме.';
    default: throw new UserError(`Нет инструмента «${name}»`, 'no_tool');
  }
}
// N_ помечает строку для словаря; переводится она в момент показа.
const N_ = s => s;
const NOTE = { set_content: N_('Меняю содержимое'), set_css: N_('Меняю оформление'), set_template: N_('Меняю шаблон'), generate_photo: N_('Готовлю фото'), read_page: N_('Читаю страницу'), edit_page: N_('Правлю разметку') };

export async function runAgent({ slug, text, onEvent = () => {}, signal }) {
  const site = readSite(slug); if (!site) throw new UserError(L('Сайт не найден'), 'no_site');
  const request = String(text || '').trim(); if (!request) throw new UserError(L('Напиши, что поменять'), 'empty');
  let session = sessions.get(slug);
  if (!session || session.messages.length > MAX_MESSAGES) { session = { messages: [] }; sessions.set(slug, session); }
  const start = session.messages.length;
  const tools = ready().image ? TOOLS : TOOLS.filter(t => t.name !== 'generate_photo');
  session.messages.push({ role: 'user', content: [{ type: 'text', text: await state(slug) }, { type: 'text', text: request }] });
  logChat(slug, { role: 'user', text: request });
  let changed = false, snapped = false, reply = '';
  try {
    for (let step = 0; ; step++) {
      if (step >= MAX_STEPS) { reply = L('Остановился: слишком много шагов на одну просьбу. Проверь, что получилось, и напиши, что осталось.'); break; }
      const message = await ask({ system: SYSTEM, tools, messages: session.messages, signal, onText: delta => onEvent({ type: 'text', delta }) });
      const calls = message.content.filter(b => b.type === 'tool_use');
      // Аргументы, оборванные по длине, выглядят как целые — такие инструменты не выполняем.
      if (message.stop_reason === 'max_tokens' && calls.length) throw new UserError(L('Ответ Claude оборвался по длине на середине правки. Попроси сделать её по частям.'), 'truncated');
      session.messages.push({ role: 'assistant', content: message.content });
      if (!calls.length) { reply = textOf(message); break; }
      onEvent({ type: 'text', delta: '\n' });
      const results = [];
      for (const call of calls) {
        if (!VALID[call.name]?.(call.input)) {
          results.push({ type: 'tool_result', tool_use_id: call.id, is_error: true, content: JSON.stringify({ INVALID_JSON: JSON.stringify(call.input ?? null) }) });
          continue;
        }
        onEvent({ type: 'tool', name: call.name, note: NOTE[call.name] ? L(NOTE[call.name]) : call.name });
        try {
          if (MUTATING.has(call.name) && !snapped) { snapshot(slug, request.slice(0, 80)); snapped = true; }
          const out = await runTool(slug, call.name, call.input, onEvent);
          if (MUTATING.has(call.name)) { changed = true; onEvent({ type: 'changed' }); }
          results.push({ type: 'tool_result', tool_use_id: call.id, content: out });
        } catch (e) {
          if (!(e instanceof UserError)) throw e;
          results.push({ type: 'tool_result', tool_use_id: call.id, is_error: true, content: e.message });
        }
      }
      session.messages.push({ role: 'user', content: results });
    }
  } catch (e) {
    // Незавершённый ход из разговора убираем, иначе следующий запрос упрётся в вызов без результата.
    session.messages.length = start;
    if (changed) await render(slug).catch(() => {});
    logChat(slug, { role: 'error', text: e instanceof UserError ? e.message : L('Внутренняя ошибка: {detail}', { detail: e?.message || e }), changed });
    throw e;
  }
  logChat(slug, { role: 'assistant', text: reply, changed });
  return { reply, changed };
}
