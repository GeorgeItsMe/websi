// Страница лидов: сборы, таблица компаний, карточка лида, запуск поиска и создание сайтов.
// Данные приходят с сервера кабинета (/api/…); общие помощники — в common.js.
let STATE = null, RUN = { niche: '', city: '', leads: [] }, runId = '', leads = [], hot = 0, SITES = {}, STATES = {};
const ST = {
  dead:        { t: N_('Сайт не работает'), ic: 'off',  head: N_('Сайт не открывается'), say: N_('Клиент жмёт «Сайт» в карточке и видит ошибку.') },
  no_site:     { t: N_('Нет сайта'),        ic: 'none', head: N_('Сайта нет совсем'),    say: N_('В карточке на картах нет ни одной ссылки.') },
  social_only: { t: N_('Только соцсети'),   ic: 'msg',  head: N_('Вместо сайта — соцсети'), say: N_('В карточке только мессенджеры и страницы в соцсетях.') },
  outdated:    { t: N_('Устаревший сайт'),  ic: 'old',  head: N_('Сайт есть, но устарел'), say: N_('Открывается, но выглядит и работает как десять лет назад.') },
  unknown:     { t: N_('Не определили'),    ic: 'q',    head: N_('Не удалось проверить'), say: N_('Сайт закрыт защитой или контакты не прочитались. Проверь вручную.') },
  ok:          { t: N_('Сайт в порядке'),   ic: 'ok',   head: N_('С сайтом всё хорошо'), say: N_('Таким сайт предлагать незачем.') },
};
const LEAD = ['dead', 'no_site', 'social_only', 'outdated'], ORD = [...LEAD, 'unknown', 'ok'];
// Шаги работы с лидом. Отметки хранятся на сервере и переживают новые сборы.
const STAGES = [['new', N_('Новый')], ['sent', N_('Написал')], ['talk', N_('Ответил')], ['won', N_('Сделка')], ['lost', N_('Не подходит')]];
// Технические причины -> человеческий язык.
const WHY = [
  [/^parked:.*ист[её]к/, N_('Срок регистрации домена истёк')], [/^parked:/, N_('На домене заглушка')],
  [/^dns_not_found/, N_('Домен не существует')], [/^browser:ERR_TIMED_OUT|^unreachable/, N_('Сайт не отвечает')], [/^browser:/, N_('Не открывается в браузере')],
  [/^http_(\d+)/, m => t('Ошибка {status}', { status: m[1] })], [/^empty_page/, N_('Пустая страница')],
  [/^redirect_to_parking/, N_('Ведёт на парковку доменов')], [/^redirect_to_(social|aggregator)/, N_('Домен ведёт в соцсеть')],
  [/^no_links/, N_('В карточке нет ссылок')], [/^only_social_links/, N_('Только соцсети и мессенджеры')],
  [/^no_mobile_viewport/, N_('Нет мобильной версии')], [/^no_https/, N_('Нет https')], [/^https_broken/, N_('Сломан сертификат https')],
  [/^copyright_(\d+)/, m => t('Не обновлялся с {year} года', { year: m[1] })], [/^last_modified_(\d+)/, m => t('Последняя правка в {year}', { year: m[1] })],
  [/^legacy_markup/, N_('Вёрстка двухтысячных')], [/^legacy_charset/, N_('Старая кодировка')], [/^jquery_1x/, N_('Очень старые скрипты')],
  [/^builder_subdomain/, N_('Бесплатный конструктор, своего домена нет')],
  [/^blocked/, N_('Закрыт защитой от ботов')], [/^contacts_not_read/, N_('Контакты карточки не прочитались')], [/^not_checked/, N_('Не проверялся')],
  [/^redirect_to:|^до этого/, null],
];
const why = r => { for (const [re, text] of WHY) { const m = r.match(re); if (m) return typeof text === 'function' ? text(m) : text && t(text); } return r; };
const parse = u => { try { return new URL(u); } catch { return null; } };
// Домены в зоне .рф приходят в punycode (xn--…) — показываем кириллицей.
function puny(label) {
  if (!label.startsWith('xn--')) return label;
  const inp = label.slice(4), d = inp.lastIndexOf('-'), out = d > 0 ? [...inp.slice(0, d)] : [];
  let n = 128, i = 0, bias = 72;
  for (let p = d > 0 ? d + 1 : 0; p < inp.length;) {
    const old = i;
    for (let w = 1, k = 36; ; k += 36) {
      const c = inp.charCodeAt(p++), dg = c - 48 < 10 ? c - 22 : c - 97;
      i += dg * w; const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
      if (dg < t) break; w *= 36 - t;
    }
    let delta = Math.floor((i - old) / (old === 0 ? 700 : 2)); const len = out.length + 1; delta += Math.floor(delta / len);
    let k = 0; for (; delta > 455; k += 36) delta = Math.floor(delta / 35);
    bias = k + Math.floor(36 * delta / (delta + 38));
    n += Math.floor(i / len); i %= len; out.splice(i++, 0, String.fromCodePoint(n));
  }
  return out.join('');
}
const hostOf = x => x.host.replace(/^www\./, '').split('.').map(puny).join('.');
const dom = u => { const x = parse(u); return x ? hostOf(x) : u; };
const pretty = u => { const x = parse(u); return x ? hostOf(x) + (x.pathname.length > 1 ? decodeURI(x.pathname.replace(/\/$/, '')) : '') : u; };
const KIND = [[/wa\.me|whatsapp/, 'WhatsApp', 'WA', 'oklch(62% .17 150)'], [/t\.me|telegram/, 'Telegram', 'TG', 'oklch(64% .14 235)'], [/vk\.(com|ru)/, N_('ВКонтакте'), 'VK', 'oklch(55% .15 255)'], [/facebook\.com|fb\.com/, 'Facebook', 'FB', 'oklch(52% .17 262)'],
  [/youtube|rutube/, N_('Видео'), '▶', 'oklch(58% .2 25)'], [/ok\.ru/, N_('Одноклассники'), 'OK', 'oklch(68% .16 60)'], [/max\.ru/, 'MAX', 'M', 'oklch(55% .2 290)'], [/dzen\.ru|zen\.yandex/, N_('Дзен'), 'Дз', 'oklch(30% .01 285)'], [/instagram/, 'Instagram', 'IG', 'oklch(60% .2 350)']];
const kind = u => KIND.find(k => k[0].test(u)) || [null, N_('Сайт'), '', null];
const isSite = u => !KIND.some(k => k[0].test(u));
// Фото из карточки на картах; если его нет или оно не загрузилось — первая буква названия.
const mono = (l, cls = '') => { const ch = esc((l.name.match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase());
  return `<span class="mono ${cls}">${ch}${l.photo ? `<img src="${esc(l.photo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`; };
const stars = l => l.reviewCount ? `<span class="rev"><svg viewBox="0 0 24 24"><use href="#i-star"/></svg><b class="num">${l.rating ? (+l.rating).toFixed(1) : '—'}</b><span class="num">${l.reviewCount}</span></span>` : '<span style="color:var(--muted)">—</span>';

const keyOf = l => Object.entries(l.sources || {}).map(([k, v]) => `${k}:${v}`)[0] || '';
const siteOf = l => SITES[keyOf(l)];
const stageOf = l => STATES[keyOf(l)]?.stage || 'new';
const prio = (a, b) => ORD.indexOf(a.site.status) - ORD.indexOf(b.site.status) || (a.site.confidence === 'low') - (b.site.confidence === 'low') || (b.reviewCount ?? -1) - (a.reviewCount ?? -1);
const TIER = { hot: N_('Высокий'), warm: N_('Средний'), cold: N_('Низкий') };
// Карты, с которых собрана компания.
const MAPS = { yandex: N_('Яндекс Карты'), gis2: N_('2ГИС'), google: 'Google Maps' };
const CARD = { yandex: N_('Карточка на Яндекс Картах'), gis2: N_('Карточка в 2ГИС'), google: N_('Карточка в Google Maps') };
const srcIcons = l => Object.keys(MAPS).filter(k => l.sources[k]).map(k => `<svg class="src"><title>${esc(t(MAPS[k]))}</title><use href="#m-${k === 'gis2' ? '2gis' : k}"/></svg>`).join('');
const buyOf = l => l.buy || { score: 0, tier: 'cold', parts: [] };
const lostLast = (a, b) => (stageOf(a) === 'lost') - (stageOf(b) === 'lost');
const SORT = { buy: (a, b) => lostLast(a, b) || buyOf(b).score - buyOf(a).score || prio(a, b), prio: (a, b) => lostLast(a, b) || prio(a, b), name: (a, b) => a.name.localeCompare(b.name, LANG), rev: (a, b) => (b.reviewCount ?? -1) - (a.reviewCount ?? -1) || prio(a, b) };
let filter = 'leads', query = '', sure = false, withRev = false, sort = 'buy', tier = 'all', open = null, cursor = null;
const picked = new Set();
const count = s => leads.filter(l => l.site.status === s).length;

// ── данные с сервера ──
async function refresh() {
  STATE = await api('/api/state');
  SITES = Object.fromEntries(STATE.sites.map(s => [s.key, s])); STATES = STATE.states;
  side();
}
function side() {
  $('navSites').textContent = STATE.sites.length || '';
  $('runs').innerHTML = STATE.runs.map(r => `<button class="nav saved${r.id === runId ? ' on' : ''}" data-run="${esc(r.id)}" title="${esc(r.niche)} · ${esc(r.city)}"><i></i><span class="t">${esc(r.niche)} · ${esc(r.city)}</span><span class="n num">${r.leads}</span></button>`).join('');
  const r = STATE.settings.ready; const row = (on, name, off) => `<div class="r"><i class="dot${on ? ' on' : ''}"></i>${esc(name)}<span>${esc(on ? t('подключено') : off)}</span></div>`;
  $('conn').innerHTML = row(r.claude, 'Claude', t('нет ключа')) + row(r.image, t('Фото'), t('не выбрано')) + row(r.publish, t('Публикация'), t('не настроена')) + `<button class="btn line sm" id="connBtn">${ic('gear')}${esc(t('Настройки и ключи'))}</button>`;
}
async function openRun(id) {
  runId = id || ''; picked.clear(); open = cursor = null; filter = 'leads'; tier = 'all'; query = ''; $('q').value = '';
  RUN = runId ? await api('/api/runs/' + encodeURIComponent(runId)) : { niche: '', city: '', leads: [] };
  leads = RUN.leads.map((l, i) => ({ ...l, i, site0: (l.urls || []).find(isSite) || '' }));
  hot = leads.filter(l => LEAD.includes(l.site.status)).length;
  if (runId) { localStorage.setItem('websi-run', runId); history.replaceState(null, '', '?run=' + encodeURIComponent(runId)); }
  summary(); side(); render();
}
function summary() {
  const has = !!runId;
  $('sum').hidden = !has; $('list').hidden = !has; $('welcome').hidden = has || STATE.job.status === 'running'; $('crumbSep').hidden = !has;
  $('crumb').textContent = has ? `${RUN.niche} · ${RUN.city}` : ''; $('stamp').textContent = '';
  if (!has) return;
  $('niche').value = RUN.niche; $('city').value = RUN.city;
  // Форма показывает, как был собран открытый поиск: те же карты и тот же язык сайтов.
  if (RUN.lang && STATE.langs[RUN.lang]) $('siteLang').value = RUN.lang;
  const maps = (RUN.sources || []).join(','); if ([...$('maps').options].some(o => o.value === maps)) $('maps').value = maps;
  $('hint').innerHTML = t('<b>{percent}% выдачи</b> — тем, у кого сайта нет, он не открывается или устарел. Остальным {rest} предлагать нечего.', { percent: Math.round(hot / Math.max(1, leads.length) * 100), rest: leads.length - hot });
  $('big').textContent = hot; $('of').innerHTML = tn(hot, 'лид из <b>{total}</b>|лида из <b>{total}</b>|лидов из <b>{total}</b>', { total: leads.length });
  if (RUN.collectedAt) $('stamp').textContent = t('Собрано {date}', { date: fmtDate(RUN.collectedAt) });
}

function visible() {
  const q = query.trim().toLowerCase();
  return leads.filter(l => (filter === 'leads' ? LEAD.includes(l.site.status) : l.site.status === filter)
    && (tier === 'all' || (LEAD.includes(l.site.status) && buyOf(l).tier === tier)) && (!sure || l.site.confidence === 'high') && (!withRev || l.reviewCount > 0)
    && (!q || [l.name, l.address, ...l.phones, ...l.urls].join(' ').toLowerCase().includes(q))).sort(SORT[sort]);
}
function head() {
  $('dist').innerHTML = `<i class="on" style="flex:${hot}"></i><i style="flex:${leads.length - hot}"></i>`;
  const tab = (k, name, n) => `<button class="tab${filter === k ? ' on' : ''}" data-f="${k}">${esc(name)}<b class="num">${n}</b></button>`;
  $('tabs').innerHTML = tab('leads', t('Все лиды'), hot) + LEAD.filter(count).map(s => tab(s, t(ST[s].t), count(s))).join('') +
    '<span class="tsep"></span>' + ['unknown', 'ok'].filter(count).map(s => tab(s, t(ST[s].t), count(s))).join('');
  const inTab = leads.filter(l => (filter === 'leads' ? LEAD.includes(l.site.status) : l.site.status === filter) && LEAD.includes(l.site.status));
  const inTier = k => inTab.filter(l => buyOf(l).tier === k).length;
  $('tier').innerHTML = `<span class="seg-l">${esc(t('Приоритет'))}</span><button class="${tier === 'all' ? 'on' : ''}" data-tier="all">${esc(t('Все'))}</button>` +
    ['hot', 'warm', 'cold'].map(k => `<button class="${tier === k ? 'on ' : ''}${k}" data-tier="${k}"><span class="bars"><i></i><i></i><i></i></span>${esc(t(TIER[k]))}<b class="num">${inTier(k)}</b></button>`).join('');
  $('fSure').classList.toggle('on', sure); $('fRev').classList.toggle('on', withRev);
  document.querySelectorAll('th.s').forEach(t => t.classList.toggle('act', t.dataset.s === sort));
}
let list = [];
function rows() {
  list = visible();
  $('empty').hidden = !!list.length || !runId;
  $('all').classList.toggle('on', list.length > 0 && list.every(l => picked.has(l.i)));
  $('rows').innerHTML = list.map(l => {
    const s = ST[l.site.status]; const rs = l.site.reasons.map(why).filter(Boolean); const b = buyOf(l); const made = siteOf(l);
    const site = l.site0 ? `<span class="dom${l.site.status === 'dead' ? ' x' : ''}">${esc(dom(l.site0))}</span>` : `<span class="dom none">${esc(l.urls.length ? t(kind(l.urls[0])[1]) : t('нет'))}</span>`;
    return `<tr data-i="${l.i}" class="${open === l.i || cursor === l.i ? 'sel' : ''}${picked.has(l.i) ? ' picked' : ''}${stageOf(l) === 'lost' ? ' lost' : ''}">
      <td><span class="cb${picked.has(l.i) ? ' on' : ''}" data-pick="${l.i}"><svg viewBox="0 0 24 24"><use href="#i-chk"/></svg></span></td>
      <td><div class="co">${mono(l)}<div class="tx"><div class="name">${esc(l.name)}</div><div class="cat">${esc(l.categories[0] || l.address)}</div></div></div></td>
      <td>${LEAD.includes(l.site.status) ? `<div class="buy ${b.tier}" title="${esc(b.parts.map(x => x.text).join(' · '))}"><span class="bars"><i></i><i></i><i></i></span><span>${esc(t(TIER[b.tier]))}</span></div>` : '<span style="color:var(--muted)">—</span>'}</td>
      <td><span class="st st-${l.site.status}">${ic(s.ic)}${esc(t(s.t))}</span></td>
      <td class="c-why"><div class="why">${esc(rs[0] || '')}</div>${l.site.confidence === 'low' ? `<span class="q">${esc(t('проверь вручную'))}</span>` : ''}</td>
      <td class="c-site">${site}</td>
      <td class="ph num c-ph">${esc(l.phones[0] || '—')}</td>
      <td>${stars(l)}</td>
      <td class="c-src"><div class="srcs">${srcIcons(l)}</div></td>
      <td class="c-go">${made ? `<a class="go made" href="site.html?slug=${made.slug}" title="${esc(t('Открыть редактор сайта'))}" aria-label="${esc(t('Открыть редактор сайта'))}">${ic('site')}</a>` : `<button class="go" data-make="${l.i}" title="${esc(t('Сделать сайт'))}" aria-label="${esc(t('Сделать сайт'))}">${ic('spark')}</button>`}</td></tr>`;
  }).join('');
  bulk();
}
function bulk() {
  $('bulk').hidden = !picked.size; $('tools').hidden = !!picked.size;
  $('bulkN').textContent = t('Выбрано {n}', { n: picked.size });
  $('all').classList.toggle('on', list.length > 0 && list.every(l => picked.has(l.i)));
}
const tplName = k => STATE.templates.find(t => t.key === k)?.name || k;
function drawer() {
  const el = $('drawer'); const l = leads[open];
  $('sheet').classList.toggle('split', !!l);
  if (!l) { el.classList.remove('open'); return; }
  const s = ST[l.site.status]; const rs = l.site.reasons.map(why).filter(Boolean);
  const url = l.site0 ? dom(l.site0) : l.urls[0] ? pretty(l.urls[0]) : t('сайта нет');
  const row = (icn, v, tag, copy) => `<div class="rowk">${ic(icn)}<span class="v">${esc(v)}</span>${copy ? `<button class="cp" data-copy="${esc(v)}">${esc(t('Скопировать'))}</button>` : ''}${tag ? `<span class="t">${tag}</span>` : ''}</div>`;
  const links = l.urls.map(u => { const k = kind(u); return `<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener"><span class="k" style="${k[3] ? `--k:${k[3]}` : ''}">${k[2] || ic('globe')}</span><span class="u">${esc(pretty(u))}</span><span class="t">${esc(t(k[1]))}</span>${ic('ext')}</a>`; }).join('');
  const cards = l.cards.map(c => { const k = c.includes('2gis') ? 'gis2' : c.includes('google') ? 'google' : 'yandex'; return `<a class="lnk" href="${esc(c)}" target="_blank" rel="noopener"><svg class="mapic"><use href="#m-${k === 'gis2' ? '2gis' : k}"/></svg><span class="u">${esc(t(CARD[k]))}</span>${ic('ext')}</a>`; }).join('');
  const pos = list.findIndex(x => x.i === l.i); const bq = buyOf(l); const made = siteOf(l); const stage = stageOf(l); const key = keyOf(l); const note = STATES[key]?.note || '';
  const chk = `<span class="o">${ic('chk').replace('class="ic"', 'class="ic" style="width:12px;height:12px;stroke-width:2.6"')}</span>`;
  const wrote = ['sent', 'talk', 'won'].includes(stage);
  el.innerHTML = `<div class="dtop"><span class="num">${esc(t('{at} из {of}', { at: pos + 1, of: list.length }))}</span><span class="sp"></span>
      <button class="ib" data-step="-1" aria-label="${esc(t('Предыдущий'))}">${ic('up')}</button><button class="ib" data-step="1" aria-label="${esc(t('Следующий'))}">${ic('dn')}</button><button class="ib" id="dx" aria-label="${esc(t('Закрыть'))}">${ic('x')}</button></div>
    <div class="dbody">
      ${l.photo ? `<div class="cover"><img src="${esc(l.photo.replace(/\/S$/, '/L'))}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()">${l.photoCount > 1 ? `<span>${esc(t('{n} фото в карточке', { n: l.photoCount }))}</span>` : ''}</div>` : ''}
      <div class="dhead">${mono(l)}<div><h3>${esc(l.name)}</h3><span class="st st-${l.site.status}">${ic(s.ic)}${esc(t(s.t))}</span></div></div>
      <div class="win" style="--c:var(--fg);--cs:var(--soft)">
        <div class="chrome"><span class="dots"><i></i><i></i><i></i></span><span class="url"><i></i><span>${esc(url)}</span></span></div>
        <div class="view"><div class="glyph">${ic(s.ic)}</div><b>${esc(t(s.head))}</b><p>${esc(l.site.confidence === 'low' ? t('Похоже на это, но мы не уверены — открой и проверь сам.') : t(s.say))}</p>
          <div class="facts">${rs.map(r => `<span>${esc(r)}</span>`).join('')}</div></div>
      </div>
      ${LEAD.includes(l.site.status) ? `<div class="score">
        <div class="h"><img src="assets/${{ hot: 'success', warm: 'thinking', cold: 'empty' }[bq.tier]}.webp" alt=""><div><b>${esc(t({ hot: N_('Высокий приоритет: писать первым'), warm: N_('Средний приоритет: во вторую очередь'), cold: N_('Низкий приоритет: скорее всего, не наш клиент') }[bq.tier]))}</b><span>${esc(t('Это порядок обзвона, а не вероятность продажи'))}</span></div></div>
        ${bq.parts.map(x => `<div class="part${x.value < 0.5 ? ' weak' : ''}"><div class="pl"><span>${esc(x.label)}</span><span class="pm"><i style="width:${Math.round(x.value * 100)}%"></i></span></div><p>${esc(x.text)}</p></div>`).join('')}
      </div>` : ''}
      <div class="sec"><h4>${esc(t('Путь лида'))}</h4><div class="path">
        <div class="stp done">${chk}<div><b>${esc(t('Найден'))}</b><small>${esc(Object.keys(MAPS).filter(k => l.sources[k]).map(k => t(MAPS[k])).join(', '))}</small></div><span class="when">${RUN.collectedAt ? esc(fmtDate(RUN.collectedAt)) : ''}</span></div>
        ${made ? `<div class="stp done">${chk}<div><b>${esc(t('Сайт готов'))}</b><small>${esc(t(made.publishedUrl ? N_('Шаблон «{name}», опубликован') : N_('Шаблон «{name}», ещё не опубликован'), { name: tplName(made.template) }))}</small></div></div>` : `<div class="stp next"><span class="o">2</span><div><b>${esc(t('Сайт'))}</b><small>${esc(t('Соберём с их названием, телефоном и услугами'))}</small></div></div>`}
        ${wrote ? `<div class="stp done">${chk}<div><b>${esc(t('Сообщение отправлено'))}</b><small>${esc(stage === 'sent' ? t('Ждём ответа') : t('Владелец ответил'))}</small></div></div>` : `<div class="stp${made ? ' next' : ''}"><span class="o">3</span><div><b>${esc(t('Сообщение'))}</b><small>${esc(t('Первое письмо со ссылкой на готовый сайт'))}</small></div></div>`}
        ${stage === 'won' ? `<div class="stp done">${chk}<div><b>${esc(t('Сделка'))}</b><small>${esc(t('Сайт переезжает на адрес клиента'))}</small></div></div>` : `<div class="stp${stage === 'talk' ? ' next' : ''}"><span class="o">4</span><div><b>${esc(t('Сделка'))}</b><small>${esc(t('Сайт переезжает на адрес клиента'))}</small></div></div>`}
      </div>
      <div class="stage" data-key="${esc(key)}">${STAGES.map(([k, name]) => `<button class="${stage === k ? 'on' : ''}" data-stage="${k}">${esc(t(name))}</button>`).join('')}</div>
      <textarea class="inp note" id="note" rows="2" placeholder="${esc(t('Заметка: о чём договорились, когда перезвонить'))}">${esc(note)}</textarea></div>
      <div class="sec"><h4>${esc(t('Контакты'))}</h4>
        ${l.phones.map(p => row('phone', p, '', true)).join('') || row('phone', t('Телефона нет'))}
        ${(l.emails || []).map(e => row('mail', e, '', true)).join('')}
        ${l.address ? row('pin', l.address) : ''}
        ${l.categories.length ? row('tag', l.categories.slice(0, 3).join(', ')) : ''}
        <div class="rowk"><svg class="ic"><use href="#i-star"/></svg><span class="v">${esc(l.reviewCount ? tn(l.reviewCount, 'Рейтинг {rating} · {n} отзыв|Рейтинг {rating} · {n} отзыва|Рейтинг {rating} · {n} отзывов', { rating: l.rating ? (+l.rating).toFixed(1) : '—' }) : t('Отзывов пока нет'))}</span></div>
      </div>
      ${links ? `<div class="sec"><h4>${esc(t('Ссылки из карточки'))}</h4>${links}</div>` : ''}
      <div class="sec"><h4>${esc(t('На картах'))}</h4>${cards}</div>
    </div>
    <div class="dfoot">${made
      ? `<a class="btn pri lg" href="site.html?slug=${made.slug}">${ic('site')}${esc(t('Открыть редактор сайта'))}</a><div class="two"><a class="btn line" href="${STATE.sitesOrigin}/s/${made.slug}/" target="_blank">${ic('ext')}${esc(t('Посмотреть сайт'))}</a><button class="btn line" data-msg="${l.i}">${ic('msg')}${esc(t('Написать владельцу'))}</button></div>`
      : `<button class="btn pri lg" data-make="${l.i}">${ic('spark')}${esc(t('Сделать сайт для этого бизнеса'))}</button>`}</div>`;
  el.classList.add('open');
}
const render = () => { head(); rows(); drawer(); };
const show = i => { open = cursor = i; rows(); drawer(); document.querySelector(`tr[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' }); };
const close = () => { open = null; rows(); drawer(); };
function step(d) {
  if (!list.length) return;
  const at = list.findIndex(l => l.i === (open ?? cursor)); const next = list[Math.max(0, Math.min(list.length - 1, at + d))] || list[0];
  if (open !== null) show(next.i); else { cursor = next.i; rows(); document.querySelector(`tr[data-i="${next.i}"]`)?.scrollIntoView({ block: 'nearest' }); }
}
function csv(items) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const body = [[t('Приоритет'), t('Статус'), t('Почему'), t('Название'), t('Телефон'), t('Ссылки'), t('Адрес'), t('Отзывы'), t('Рейтинг'), t('Шаг'), t('Сайт')],
    ...items.map(l => [LEAD.includes(l.site.status) ? t(TIER[buyOf(l).tier]) : '', t(ST[l.site.status].t), l.site.reasons.map(why).filter(Boolean).join('; '), l.name, l.phones.join(', '), l.urls.join(' '), l.address, l.reviewCount, l.rating,
      t(STAGES.find(s => s[0] === stageOf(l))[1]), siteOf(l)?.publishedUrl || ''])].map(r => r.map(q).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + body], { type: 'text/csv' })); a.download = `websi-${RUN.niche}-${RUN.city}.csv`.replace(/\s+/g, '-'); a.click();
  toast(tn(items.length, 'Сохранил {n} строку в CSV|Сохранил {n} строки в CSV|Сохранил {n} строк в CSV'));
}

// ── создание сайтов ──
let making = false;
const short = l => l.name.split(',')[0];
async function makeOne(l) {
  const r = await run('/api/sites', { key: keyOf(l), run: runId }, ev => toast(`${short(l)}: ${ev.note}…`, 0));
  await refresh(); return r;
}
async function make(l) {
  if (making) return toast(t('Уже собираю сайт, подожди')); making = true; toast(t('Собираю сайт для «{name}»…', { name: short(l) }), 0);
  try { const r = await makeOne(l); if (r.warnings?.length) sessionStorage.setItem('websi-warn', r.warnings.join(' ')); location.href = 'site.html?slug=' + r.slug; }
  catch (e) { toast(e.message, 6000); render(); } finally { making = false; }
}
async function makeMany(items) {
  const todo = items.filter(l => !siteOf(l)); if (!todo.length) return toast(t('У выбранных компаний сайты уже есть'));
  if (making) return toast(t('Уже собираю сайты, подожди')); making = true; let ok = 0; const failed = [];
  for (const [n, l] of todo.entries()) {
    toast(t('Собираю сайты: {at} из {of}…', { at: n + 1, of: todo.length }), 0);
    try { await makeOne(l); ok++; rows(); } catch (e) { failed.push(`${short(l)}: ${e.message}`); }
  }
  making = false; picked.clear(); render();
  toast(failed.length ? t('Готово {ok} из {total}. Не вышло: {list}', { ok, total: todo.length, list: failed.join('; ') }) : tn(ok, 'Готов {n} сайт. Открой его в списке, чтобы поправить и опубликовать.|Готово {n} сайта. Открой любой в списке, чтобы поправить и опубликовать.|Готово {n} сайтов. Открой любой в списке, чтобы поправить и опубликовать.'), 8000);
}

// ── сбор компаний ──
let jobLines = [], sawRunning = false;
function drawJob(j) {
  const el = $('job'); const running = j.status === 'running';
  $('go').textContent = running ? t('Остановить') : t('Найти'); $('go').classList.toggle('pri', !running); $('go').classList.toggle('line', running);
  if (running) {
    el.hidden = false; el.className = 'job'; $('welcome').hidden = true;
    el.innerHTML = `<div class="h"><i class="spin"></i>${esc(t('Собираю: {niche} · {city}', { niche: j.niche, city: j.city }))}</div><ul>${jobLines.slice(-7).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      <p>${esc(t('Сбор идёт в отдельном окне Chrome — не закрывай и не сворачивай его. Если карты покажут капчу, реши её в том окне: сбор продолжится сам.'))}</p>`;
    const ul = el.querySelector('ul'); ul.scrollTop = ul.scrollHeight;
  } else if (j.status === 'error') {
    el.hidden = false; el.className = 'job err';
    el.innerHTML = `<div class="h">${esc(j.error)}<span class="sp"></span><button class="ib" id="jobX" aria-label="${esc(t('Закрыть'))}">${ic('x')}</button></div><ul>${jobLines.slice(-5).map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
  } else el.hidden = true;
}
function listen() {
  const es = new EventSource('/api/collect/events');
  es.onmessage = async e => {
    const ev = JSON.parse(e.data);
    if (ev.type === 'line') { jobLines.push(ev.line); if (STATE) { STATE.job.status = 'running'; drawJob(STATE.job); } return; }
    if (ev.lines) jobLines = ev.lines;
    const was = sawRunning; sawRunning = ev.status === 'running'; if (STATE) STATE.job = ev;
    drawJob(ev);
    if (was && ev.status === 'done') { await refresh(); await openRun(ev.runId); toast(tn(hot, 'Готово: {n} лид из {total}|Готово: {n} лида из {total}|Готово: {n} лидов из {total}', { total: leads.length })); }
  };
}

// ── события ──
let dragged = false;
document.addEventListener('click', async e => {
  const el = e.target;
  const copy = el.closest('[data-copy]'); if (copy) { navigator.clipboard?.writeText(copy.dataset.copy); toast(t('Скопировано: {text}', { text: copy.dataset.copy })); return; }
  const mk = el.closest('[data-make]'); if (mk) { make(leads[+mk.dataset.make]); return; }
  const msg = el.closest('[data-msg]'); if (msg) { const l = leads[+msg.dataset.msg]; openMessage(siteOf(l).slug, { key: keyOf(l), onSent: async () => { await refresh(); render(); } }); return; }
  const stg = el.closest('[data-stage]'); if (stg) { const key = stg.parentNode.dataset.key; try { STATES[key] = await api('/api/leads/state', { method: 'POST', body: { key, stage: stg.dataset.stage } }); render(); } catch (err) { toast(err.message); } return; }
  const rn = el.closest('[data-run]'); if (rn) { openRun(rn.dataset.run).catch(err => toast(err.message)); return; }
  if (el.closest('#settings') || el.closest('#connBtn')) return openSettings();
  if (el.closest('#jobX')) { $('job').hidden = true; return; }
  if (el.closest('a')) return;
  if (dragged) { dragged = false; return; }
  const tr0 = el.closest('tbody tr');
  if (tr0 && (e.shiftKey || el.closest('[data-pick]'))) { const i = +tr0.dataset.i; if (e.shiftKey && anchor !== null) range(anchor, i, true); else { picked.has(i) ? picked.delete(i) : picked.add(i); anchor = i; } rows(); return; }
  if (el.closest('#all')) { const on = list.every(l => picked.has(l.i)); list.forEach(l => on ? picked.delete(l.i) : picked.add(l.i)); rows(); return; }
  const f = el.closest('[data-f]'); if (f) { filter = f.dataset.f; if (!LEAD.includes(filter) && filter !== 'leads') tier = 'all'; open = cursor = null; render(); return; }
  const tr1 = el.closest('[data-tier]'); if (tr1) { tier = tr1.dataset.tier; if (tier !== 'all') sort = 'buy'; head(); rows(); return; }
  const th = el.closest('th.s'); if (th) { sort = th.dataset.s; head(); rows(); return; }
  const st = el.closest('[data-step]'); if (st) { step(+st.dataset.step); return; }
  if (el.closest('#theme')) { toggleTheme(); themeIcon(); return; }
  if (el.closest('#dx')) return close();
  if (el.closest('#fSure')) { sure = !sure; head(); rows(); return; }
  if (el.closest('#fRev')) { withRev = !withRev; head(); rows(); return; }
  if (el.closest('#bulkCsv')) return csv(leads.filter(l => picked.has(l.i)));
  if (el.closest('#bulkMake')) return makeMany(leads.filter(l => picked.has(l.i)));
  if (el.closest('#bulkX')) { picked.clear(); rows(); return; }
  if (el.closest('#newSearch')) { $('niche').value = ''; $('niche').focus(); $('scroll').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (el.closest('.drawer')) return;
  const r = el.closest('tbody tr'); if (r) { const i = +r.dataset.i; open === i ? close() : show(i); }
});
// Заметка сохраняется, когда из поля ушли.
document.addEventListener('focusout', async e => {
  if (e.target.id !== 'note') return; const key = e.target.closest('.sec').querySelector('.stage').dataset.key;
  if ((STATES[key]?.note || '') === e.target.value) return;
  try { STATES[key] = await api('/api/leads/state', { method: 'POST', body: { key, note: e.target.value } }); toast(t('Заметка сохранена')); } catch (err) { toast(err.message); }
});
document.addEventListener('settings', e => { if (STATE) { STATE.settings = e.detail; side(); } });
// ── выделение протяжкой: зажал строку и повёл вниз или вверх ──
let anchor = null, drag = null;
const posOf = i => list.findIndex(l => l.i === i);
function range(a, b, on, base) {
  const [x, y] = [posOf(a), posOf(b)].sort((m, n) => m - n);
  if (base) { picked.clear(); base.forEach(i => picked.add(i)); }
  for (let k = x; k <= y; k++) on ? picked.add(list[k].i) : picked.delete(list[k].i);
}
function paint() {
  document.querySelectorAll('#rows tr').forEach(tr => { const on = picked.has(+tr.dataset.i); tr.classList.toggle('picked', on); tr.querySelector('.cb').classList.toggle('on', on); });
  bulk();
}
$('rows').addEventListener('mousedown', e => {
  if (e.button || e.shiftKey || e.target.closest('button,a')) return;
  const tr = e.target.closest('tr'); if (!tr) return;
  e.preventDefault();                                  // без выделения текста и системного перетаскивания
  document.activeElement?.blur?.();
  const i = +tr.dataset.i;
  drag = { start: i, last: i, on: !picked.has(i), base: [...picked], x: e.clientX, y: e.clientY, y0: e.clientY, live: false };
  requestAnimationFrame(dragTick);
});
$('rows').addEventListener('dragstart', e => e.preventDefault());
// Кадр протяжки: работает и когда мышь стоит на месте, а список едет под ней.
function dragTick() {
  if (!drag) return;
  const sc = $('scroll'), r = sc.getBoundingClientRect();
  const top = document.querySelector('thead').getBoundingClientRect().bottom;
  if (drag.live) {
    if (drag.y > r.bottom - 56) sc.scrollTop += Math.min(22, (drag.y - (r.bottom - 56)) / 2 + 4);
    else if (drag.y < top + 30) sc.scrollTop -= Math.min(22, (top + 30 - drag.y) / 2 + 4);
  }
  const y = Math.min(Math.max(drag.y, top + 4), r.bottom - 4);
  const tr = document.elementFromPoint(r.left + 80, y)?.closest('#rows tr');
  if (tr) {
    const i = +tr.dataset.i;
    if (!drag.live && (i !== drag.start || Math.abs(drag.y - drag.y0) > 4)) { drag.live = true; document.body.classList.add('dragging'); }
    if (drag.live && (i !== drag.last || !drag.painted)) { drag.last = i; drag.painted = true; range(drag.start, i, drag.on, drag.base); paint(); }
  }
  requestAnimationFrame(dragTick);
}
document.addEventListener('mousemove', e => {
  if (!drag) return;
  if (!(e.buttons & 1)) return endDrag();
  drag.x = e.clientX; drag.y = e.clientY;
});
function endDrag() {
  if (drag?.live) { dragged = true; anchor = drag.last; cursor = null; setTimeout(() => dragged = false, 0); rows(); }
  drag = null; document.body.classList.remove('dragging');
}
document.addEventListener('mouseup', endDrag);
window.addEventListener('blur', endDrag);
$('query').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    if (STATE.job.status === 'running') { await api('/api/collect/stop', { method: 'POST', body: {} }); toast(t('Останавливаю сбор')); return; }
    localStorage.setItem('websi-maps', $('maps').value); localStorage.setItem('websi-site-lang', $('siteLang').value);
    jobLines = []; STATE.job = await api('/api/collect', { method: 'POST', body: { niche: $('niche').value, city: $('city').value, limit: +$('limit').value, sources: $('maps').value.split(','), lang: $('siteLang').value } });
    sawRunning = true; drawJob(STATE.job);
  } catch (err) { toast(err.message, 5000); }
});
$('q').addEventListener('input', e => { query = e.target.value; rows(); });
document.addEventListener('keydown', e => {
  if (document.querySelector('.modal')) return;
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === 'Escape') { if (typing) document.activeElement.blur(); else if (open !== null) close(); else if (picked.size) { picked.clear(); rows(); } return; }
  if (typing) return;
  if (e.key === 'a' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); list.forEach(l => picked.add(l.i)); rows(); return; }
  if (e.metaKey || e.ctrlKey) return;
  if (e.key === '/') { e.preventDefault(); $('q').focus(); }
  else if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); step(-1); }
  else if (e.key === 'Enter' && cursor !== null) show(cursor);
  else if ((e.key === 'x' || e.key === 'ч') && cursor !== null) { picked.has(cursor) ? picked.delete(cursor) : picked.add(cursor); anchor = cursor; rows(); }
});
const themeIcon = () => $('theme').innerHTML = ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');

// ── запуск ──
(async () => {
  themeIcon();
  if (location.protocol === 'file:') { document.querySelector('.sheet').innerHTML = '<div class="welcome"><img src="assets/thinking.webp" alt=""><b>websi</b>Run <code>npm start</code> in the project folder and open the address it prints.</div>'; return; }
  try {
    await i18nReady; applyI18n(); $('langBox').innerHTML = langSelect();
    await refresh();
    // Карты и язык сайтов: для русского кабинета — Яндекс и 2ГИС, для остальных — Google Maps на языке кабинета.
    $('siteLang').innerHTML = Object.entries(STATE.langs).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
    $('maps').value = localStorage.getItem('websi-maps') || (LANG === 'ru' ? 'yandex,gis2' : 'google'); if (!$('maps').value) $('maps').value = 'google';
    $('siteLang').value = localStorage.getItem('websi-site-lang') || LANG; if (!$('siteLang').value) $('siteLang').value = LANG;
    const want = new URLSearchParams(location.search).get('run') || localStorage.getItem('websi-run');
    await openRun(STATE.runs.find(r => r.id === want)?.id || STATE.runs[0]?.id || '');
    jobLines = STATE.job.lines || []; sawRunning = STATE.job.status === 'running'; drawJob(STATE.job); listen();
  } catch (e) { toast(e.message, 0); }
})();
