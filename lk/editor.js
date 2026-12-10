// Редактор сайта: предпросмотр, чат с агентом правок, фото, шаблон, публикация.
// Без ?slug=… показывает список готовых сайтов. Общие помощники и перевод — в common.js.
const slug = new URLSearchParams(location.search).get('slug') || '';
let SITE = null, STATE = null, tab = 'chat', busy = false, live = '', note = '', draft = '';
const themeIcon = () => $('theme').innerHTML = ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
const ready = () => STATE.settings.ready;
const siteUrl = (s = slug) => `${STATE.sitesOrigin}/s/${s}/`;
const brandOf = name => name.split(',')[0];

function reloadFrame() { $('frame').src = `${siteUrl()}?v=${Date.now()}`; }
async function load({ frame = true } = {}) {
  [SITE, STATE] = await Promise.all([api('/api/sites/' + slug), api('/api/state')]);
  document.title = `${brandOf(SITE.meta.name)} — websi`;
  $('name').textContent = SITE.meta.name; $('sep').hidden = false;
  for (const id of ['view', 'undo', 'openSite', 'publish']) $(id).hidden = false;
  $('mode').hidden = SITE.meta.mode !== 'custom'; $('mode').textContent = t('ручной режим'); $('mode').title = t('Разметку страницы правили напрямую. Шаблон её больше не пересобирает; вернуть можно отменой или сменой шаблона.');
  $('undo').disabled = !SITE.history; $('openSite').href = siteUrl();
  $('publish').innerHTML = ic('globe') + esc(SITE.meta.publishedUrl ? t('Обновить на хостинге') : t('Опубликовать'));
  if (frame) reloadFrame();
  pane();
}
// Любая операция с сайтом: блокируем кнопки, показываем ход, в конце перечитываем состояние.
async function act(fn, { frame = true } = {}) {
  if (busy) return toast(t('Дождись окончания текущей операции'));
  busy = true; $('stage').classList.add('busy');
  try { await fn(); } catch (e) { toast(e.message, 7000); }
  finally { busy = false; $('stage').classList.remove('busy'); await load({ frame }).catch(e => toast(e.message)); }
}

// ── вкладки панели ──
const IDEAS = [N_('Убери плашку предпросмотра'), N_('Сделай заголовок короче'), N_('Поменяй акцентный цвет на тёмно-зелёный'), N_('Добавь услугу и опиши её одной фразой')];
function pane() {
  const el = $('pane'); el.className = 'pbody' + (tab === 'chat' ? ' chat' : '');
  document.querySelectorAll('#ptabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if (tab === 'chat') return chat(el);
  if (tab === 'photo') return photos(el);
  if (tab === 'look') return look(el);
  out(el);
}
function chat(el) {
  const msgs = SITE.chat.map(m => `<div class="bub ${m.role === 'user' ? 'user' : m.role === 'error' ? 'err' : 'bot'}">${esc(m.text)}${m.role === 'assistant' && m.changed ? `<div class="did">${ic('chk')}${esc(t('сайт обновлён'))}</div>` : ''}</div>`).join('');
  const hello = !ready().claude
    ? `<div class="hello"><img src="assets/thinking.webp" alt=""><b>${esc(t('Подключи Claude'))}</b>${t('Правки словами делает Claude. Нужен ключ API или вход через <code>ant auth login</code>.')}<div class="ideas"><button data-set="claude">${esc(t('Открыть настройки'))}</button></div></div>`
    : `<div class="hello"><img src="assets/welcome.webp" alt=""><b>${esc(t('Напиши, что поменять'))}</b>${esc(t('Тексты, цвета, услуги, фото, порядок блоков — словами, как коллеге.'))}<div class="ideas">${IDEAS.map(i => `<button data-idea="${esc(t(i))}">${esc(t(i))}</button>`).join('')}</div></div>`;
  el.innerHTML = `<div class="msgs" id="msgs">${msgs || hello}${note ? `<div class="bub bot" id="live">${esc(live.trim())}</div><div class="working"><i class="spin"></i><span id="note">${esc(note)}</span></div>` : ''}</div>
    <form class="ask" id="askForm"><div class="askbox"><textarea id="ask" rows="1" placeholder="${esc(ready().claude ? t('Что поменять на сайте') : t('Сначала подключи Claude'))}"${ready().claude ? '' : ' disabled'}>${esc(draft)}</textarea><button class="btn pri" aria-label="${esc(t('Отправить'))}"${ready().claude ? '' : ' disabled'}>${ic('send')}</button></div>
      <small><span>${esc(t('Enter — отправить, Shift+Enter — новая строка'))}</span><span class="sp" style="flex:1"></span>${SITE.chat.length ? `<button type="button" id="chatReset">${esc(t('Очистить диалог'))}</button>` : ''}</small></form>`;
  const m = $('msgs'); m.scrollTop = m.scrollHeight; if (!$('live')?.textContent) $('live')?.remove();
  const a = $('ask'); const fit = () => { a.style.height = 'auto'; a.style.height = Math.min(140, a.scrollHeight) + 'px'; }; a.addEventListener('input', () => { draft = a.value; fit(); }); fit();
  a.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('askForm').requestSubmit(); } });
}
async function send(text) {
  text = text.trim(); if (!text) return;
  draft = ''; SITE.chat.push({ role: 'user', text }); live = ''; note = t('Думаю…');
  await act(async () => {
    pane();
    try {
      await run(`/api/sites/${slug}/chat`, { text }, ev => {
        if (ev.type === 'text') { live += ev.delta; const b = $('live'); if (b) b.textContent = live.trim(); else if (tab === 'chat') pane(); }
        if (ev.type === 'tool') { note = ev.note + '…'; const n = $('note'); if (n) n.textContent = note; }
        if (ev.type === 'changed') reloadFrame();
        const m = $('msgs'); if (m) m.scrollTop = m.scrollHeight;
      });
    } finally { live = ''; note = ''; }
  }, { frame: false });
  reloadFrame();
}
function photos(el) {
  const img = s => s.slot.startsWith('svc-') ? SITE.content.services.find(x => 'svc-' + x.id === s.slot)?.photo : SITE.content.img[s.slot];
  const can = ready().image; const jobs = new Set(SITE.jobs.map(j => j.slot));
  el.innerHTML = `<div class="psec"><h4>${esc(t('Фото на сайте'))}</h4><p>${esc(can ? t('Сгенерируй новое фото для любого места или загрузи своё. Сгенерированные фото запоминаются для ниши и достаются следующим сайтам без новой генерации.') : t('Сервис генерации не подключён — можно загрузить свои фото.'))}</p>
    ${can && jobs.size ? `<div class="mrow" style="margin:0 0 12px"><button class="btn pri sm" data-gen="all">${ic('spark')}${esc(t('Сгенерировать все ({n})', { n: jobs.size }))}</button><span class="sp"></span></div>` : ''}
    ${!can ? `<div class="mrow" style="margin:0 0 12px"><button class="btn line sm" data-set="image">${ic('gear')}${esc(t('Подключить генерацию'))}</button></div>` : ''}
    ${SITE.slots.map(s => { const u = img(s); return `<div class="slot"><div class="th" style="${u ? `background-image:url('${siteUrl()}${esc(u)}')` : ''}">${u ? '' : ic('image')}</div><div><b>${esc(s.label)}</b><small>${s.ratio}${u ? '' : ' · ' + esc(t('пусто'))}</small>
      ${can ? `<input class="inp" data-prompt="${esc(s.slot)}" placeholder="${esc(jobs.has(s.slot) ? t('Что на фото — пусто: по заданию ниши') : t('Что на фото, по-английски'))}">` : ''}
      <div class="acts">${can ? `<button class="btn line sm" data-gen="${esc(s.slot)}">${ic('spark')}${esc(t('Сгенерировать'))}</button>` : ''}<label class="btn line sm">${ic('upload')}${esc(t('Своё'))}<input type="file" accept="image/jpeg,image/png,image/webp" data-up="${esc(s.slot)}" hidden></label></div></div></div>`; }).join('')}</div>`;
}
function look(el) {
  const m = SITE.meta;
  el.innerHTML = `<div class="psec"><h4>${esc(t('Шаблон'))}</h4><p>${esc(t('Контент остаётся тем же, меняется оформление и набор блоков.'))}</p>
    ${STATE.templates.map(x => `<button class="tcard${x.key === m.template ? ' on' : ''}" data-tpl="${x.key}"><b>${esc(x.name)}${x.key === m.template ? `<span class="chip">${esc(t('сейчас'))}</span>` : ''}</b><span>${esc(x.about)}</span></button>`).join('')}
    ${m.mode === 'custom' ? `<p class="mwarn" style="margin-top:10px">${esc(t('Сайт в ручном режиме. Смена шаблона вернёт его в шаблонный, а правки разметки пропадут. Шаг можно отменить.'))}</p>` : ''}</div>
    <div class="psec"><h4>${esc(t('Тексты'))}</h4><p>${esc(m.generic ? t('Для этой ниши нет готовых текстов: сайт собран по общему образцу из рубрик карточки.') : t('Тексты ниши: {name}.', { name: m.nicheName || m.niche }))} ${esc(t('Язык сайта: {lang}.', { lang: LANG_NAMES[SITE.content.lang] || SITE.content.lang || '' }))}</p>
      <div class="prow"><div><b>${esc(t('Тексты под компанию'))}</b><small>${esc(t('Claude перепишет первый экран и блок «О нас» по данным карточки, ничего не выдумывая.'))}</small></div><button class="btn line sm" id="texts"${ready().claude && m.mode !== 'custom' ? '' : ' disabled'}>${ic('text')}${esc(t('Переписать'))}</button></div>
      <div class="prow"><div><b>${esc(t('Плашка «предварительная версия»'))}</b><small>${esc(t('Показывается сверху, пока сайт не согласован с владельцем.'))}</small></div><button class="tog${SITE.content.preview ? ' on' : ''}" id="ribbon"${m.mode === 'custom' ? ' disabled' : ''}><i></i></button></div>
      <div class="prow"><div><b>${esc(t('Собрать заново'))}</b><small>${esc(t('Вернёт исходные тексты и фото ниши. Шаг можно отменить.'))}</small></div><button class="btn line sm" id="rebuild">${ic('refresh')}${esc(t('Пересобрать'))}</button></div></div>`;
}
function out(el) {
  const m = SITE.meta; const pub = ready().publish;
  el.innerHTML = `<div class="psec"><h4>${esc(t('Публикация'))}</h4><p>${esc(t('Сайт загружается в твоё хранилище и получает публичную ссылку — её и отправляешь владельцу.'))}</p>
      ${m.publishedUrl ? `<div class="pub"><b>${esc(m.publishedAt ? t('Опубликован {date}', { date: new Date(m.publishedAt).toLocaleString(LANG, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) }) : t('Опубликован'))}</b><a href="${esc(m.publishedUrl)}" target="_blank" rel="noopener">${esc(m.publishedUrl)}</a>
        <div class="mrow" style="margin:0"><button class="btn line sm" data-copy="${esc(m.publishedUrl)}">${ic('copy')}${esc(t('Скопировать ссылку'))}</button></div></div>` : ''}
      <div class="mrow" style="margin:0">${pub ? `<button class="btn pri sm" id="publish2">${ic('globe')}${esc(m.publishedUrl ? t('Обновить на хостинге') : t('Опубликовать'))}</button>` : `<button class="btn line sm" data-set="publish">${ic('gear')}${esc(t('Настроить публикацию'))}</button>`}
        <a class="btn line sm" href="/api/sites/${slug}/zip" download>${ic('down')}${esc(t('Скачать архив'))}</a></div>
      ${pub ? '' : `<p class="mnote" style="margin:10px 0 0">${esc(t('Без хранилища сайт можно скачать архивом и выложить на любой хостинг: это обычная папка с index.html.'))}</p>`}</div>
    <div class="psec"><h4>${esc(t('Владельцу'))}</h4><p>${esc(SITE.lead ? SITE.lead.name : t('Компания этого сайта не найдена в сборах.'))}</p>
      <div class="mrow" style="margin:0"><button class="btn line sm" id="message"${SITE.lead ? '' : ' disabled'}>${ic('msg')}${esc(t('Написать владельцу'))}</button></div></div>
    <div class="psec"><h4>${esc(t('Удаление'))}</h4><p>${esc(t('Удаляет сайт и его историю с этого компьютера. С хостинга опубликованная копия не убирается.'))}</p>
      <button class="btn line sm danger" id="del">${ic('trash')}${esc(t('Удалить сайт'))}</button></div>`;
}
async function publish() {
  if (!ready().publish) { tab = 'out'; pane(); return openSettings('publish'); }
  await act(async () => { toast(t('Публикую…'), 0); const r = await run(`/api/sites/${slug}/publish`, {}, ev => toast(ev.note + '…', 0)); toast(t('Опубликовано: {url}', { url: r.url }), 7000); tab = 'out'; }, { frame: false });
}

// ── список сайтов ──
async function list() {
  $('listbox').hidden = false;
  const sites = await api('/api/sites'); STATE = await api('/api/state');
  $('name').textContent = '';
  $('listbox').innerHTML = sites.length ? `<div class="cards">${sites.map(s => `<a class="scard" href="site.html?slug=${s.slug}"><div class="pv"><iframe src="${siteUrl(s.slug)}" loading="lazy" tabindex="-1" sandbox></iframe></div><div class="tx"><b>${esc(s.name)}</b>
      <small>${esc(STATE.templates.find(x => x.key === s.template)?.name || s.template)} · ${esc(s.publishedUrl ? t('опубликован') : t('не опубликован'))} · ${esc(fmtDate(s.updatedAt))}</small></div></a>`).join('')}</div>`
    : `<div class="welcome"><img src="assets/empty.webp" alt=""><b>${esc(t('Сайтов пока нет'))}</b>${esc(t('Открой лид в списке и нажми «Сделать сайт для этого бизнеса».'))}<div class="ideas"><button onclick="location.href='./'">${esc(t('К лидам'))}</button></div></div>`;
}

// ── события ──
document.addEventListener('click', async e => {
  const el = e.target;
  if (el.closest('#theme')) { toggleTheme(); themeIcon(); return; }
  if (el.closest('#settings')) return openSettings();
  const set = el.closest('[data-set]'); if (set) return openSettings(set.dataset.set);
  const copy = el.closest('[data-copy]'); if (copy) { navigator.clipboard?.writeText(copy.dataset.copy); toast(t('Ссылка скопирована')); return; }
  if (!slug) return;
  const tb = el.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; pane(); return; }
  const v = el.closest('[data-view]'); if (v) { document.querySelectorAll('#view button').forEach(b => b.classList.toggle('on', b === v)); $('stage').classList.toggle('phone', v.dataset.view === 'phone'); return; }
  const idea = el.closest('[data-idea]'); if (idea) { draft = idea.dataset.idea; pane(); $('ask').focus(); return; }
  if (el.closest('#chatReset')) { await api(`/api/sites/${slug}/chat/reset`, { method: 'POST', body: {} }).catch(err => toast(err.message)); await load({ frame: false }); return; }
  if (el.closest('#undo')) return act(async () => { const r = await api(`/api/sites/${slug}/undo`, { method: 'POST', body: {} }); toast(t('Отменено: {what}', { what: r.undone || t('последняя правка') })); });
  if (el.closest('#publish') || el.closest('#publish2')) return publish();
  const tp = el.closest('[data-tpl]'); if (tp && tp.dataset.tpl !== SITE.meta.template) return act(async () => { await api(`/api/sites/${slug}/template`, { method: 'POST', body: { template: tp.dataset.tpl } }); toast(t('Шаблон изменён')); });
  if (el.closest('#texts')) return act(async () => { toast(t('Claude пишет тексты под компанию…'), 0); await api(`/api/sites/${slug}/texts`, { method: 'POST', body: {} }); toast(t('Тексты обновлены')); });
  if (el.closest('#ribbon')) return act(() => api(`/api/sites/${slug}/content`, { method: 'POST', body: { changes: [{ path: 'preview', value: !SITE.content.preview }], label: t('Плашка предпросмотра') } }));
  if (el.closest('#rebuild')) { if (!confirm(t('Собрать сайт заново? Тексты и фото вернутся к исходным. Шаг можно отменить.'))) return; return act(async () => { toast(t('Пересобираю…'), 0); await run('/api/sites', { key: SITE.meta.key, run: SITE.meta.run, template: SITE.meta.template }); toast(t('Сайт собран заново')); }); }
  const gen = el.closest('[data-gen]'); if (gen) {
    const all = gen.dataset.gen === 'all'; const prompt = all ? '' : document.querySelector(`[data-prompt="${CSS.escape(gen.dataset.gen)}"]`)?.value.trim() || '';
    if (all && !confirm(t('Сгенерировать {n} фото? Сервис картинок спишет деньги за каждое.', { n: SITE.jobs.length }))) return;
    return act(async () => { toast(t('Готовлю фото…'), 0); await run(`/api/sites/${slug}/photos`, all ? {} : { slots: [gen.dataset.gen], prompt }, ev => { toast(ev.note + '…', 0); }); toast(t('Фото готовы')); });
  }
  if (el.closest('#message')) return openMessage(slug, { key: SITE.meta.key });
  if (el.closest('#del')) { if (!confirm(t('Удалить этот сайт с компьютера?'))) return; try { await api(`/api/sites/${slug}`, { method: 'DELETE' }); location.href = 'site.html'; } catch (err) { toast(err.message); } }
});
document.addEventListener('submit', e => { if (e.target.id !== 'askForm') return; e.preventDefault(); if (busy) return toast(t('Дождись окончания текущей правки')); send($('ask').value); });
document.addEventListener('change', e => {
  const up = e.target.closest('[data-up]'); if (!up || !up.files[0]) return; const f = up.files[0];
  if (f.size > 15 * 1024 * 1024) return toast(t('Файл больше 15 МБ'));
  act(async () => { await api(`/api/sites/${slug}/photo?slot=${encodeURIComponent(up.dataset.up)}`, { method: 'PUT', raw: { data: f, type: f.type } }); toast(t('Фото заменено')); });
});
document.addEventListener('settings', async () => { if (slug && !busy) await load({ frame: false }).catch(() => {}); });

(async () => {
  themeIcon();
  if (location.protocol === 'file:') { $('ed').insertAdjacentHTML('beforeend', '<div class="stagebox"><div class="welcome"><b>websi</b>Run <code>npm start</code> in the project folder and open the address it prints.</div></div>'); return; }
  try {
    await i18nReady; applyI18n(); $('langBox').innerHTML = langSelect();
    if (!slug) return await list();
    $('work').hidden = false; await load();
    const warn = sessionStorage.getItem('websi-warn'); if (warn) { sessionStorage.removeItem('websi-warn'); toast(warn, 9000); }
  } catch (e) { toast(e.message, 0); }
})();
