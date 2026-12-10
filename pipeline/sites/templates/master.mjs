// Шаблон «Мастер»: одностраничный сайт для мастера или сервиса на выезде.
// Тёплая бумага, тёмно-синий текст, один акцентный цвет; заголовки с курсивным словом.
// Вход — контент из content.mjs, выход — готовый index.html. Картинки и шрифты лежат рядом в assets/.
import { h, safeCss, mapUrl, ldJson, footerBy, ribbon, favicon, formJs, strings, placeOf, N_ } from './_shared.mjs';
const ICON = {
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  wa: '<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L4 20.5l1.2-4.2A8.5 8.5 0 1 1 21 12z"/><path d="M9.2 8.8c-.3 1.2.5 2.8 1.9 4.1 1.3 1.3 2.8 2 3.9 1.8l.9-1.3-1.9-1-.8.8c-.800-.300-2-1.5-2.4-2.4l.800-.800-.900-1.9z" stroke-width="1.2"/>',
  tg: '<path d="M21 4 3 11l5.5 2L10.5 20l3.2-4 4.3 3.2L21 4z"/><path d="m8.5 13 9-6.5"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  star: '<path d="m12 2.5 2.9 6.2 6.6.800-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.800L12 2.5z" fill="currentColor" stroke="none"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

export const meta = {
  key: 'master', name: N_('Мастер'), kind: 'service',
  about: N_('Светлый сайт для мастеров и сервисов: услуги списком, три шага работы, форма заявки.'),
  fonts: ['onest.woff2', 'literata-italic.woff2'],
  // Места под фото: соотношение сторон и как кадрировать. По ним составляются задания на генерацию.
  slots: {
    hero: { ratio: '3:4', label: N_('Первый экран'), hint: 'Vertical photo; the main subject is in the centre and lower half.' },
    about: { ratio: '4:3', label: N_('О нас'), hint: 'Horizontal photo, subject centred.' },
    band: { ratio: '21:9', label: N_('Широкая полоса'), hint: 'Very wide shot; the lower third is calmer and darker, leaving room for a caption.' },
  },
};

export function render(c, { css = '' } = {}) {
  const msg = c.wa || c.tg;
  const msgUrl = c.wa ? c.wa.url : c.tg;
  const msgName = c.wa ? 'WhatsApp' : 'Telegram';
  const map = mapUrl(c); const img = c.img || {};
  const T = strings(c);
  const ui = { cta: T('request'), nav: [T('navServices'), T('navAbout'), T('navContacts')], servicesLabel: T('servicesLabel'), servicesTitle: [T('servicesTitleA'), T('servicesTitleB')], servicesNote: '', ...c.ui };

  return `<!doctype html>
<html lang="${h(c.lang || 'ru')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(c.seo.title)}</title>
<meta name="description" content="${h(c.seo.description)}">
<meta property="og:title" content="${h(c.seo.title)}">
<meta property="og:description" content="${h(c.seo.description)}">
${img.hero ? `<meta property="og:image" content="${h(img.hero)}">` : ''}
<meta name="theme-color" content="${c.colors.paper}">
${c.preview ? '<meta name="robots" content="noindex">' : ''}
${favicon(c)}
<link rel="preload" href="assets/onest.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${ldJson(c)}</script>
<style>
@font-face{font-family:Onest;src:url(assets/onest.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:Literata;src:url(assets/literata-italic.woff2) format("woff2");font-weight:200 900;font-style:italic;font-display:swap}
:root{--ink:${c.colors.ink};--accent:${c.colors.accent};--paper:${c.colors.paper};--tint:${c.colors.tint};
  --ink-2:color-mix(in oklab,var(--ink) 68%,var(--paper));--ink-3:color-mix(in oklab,var(--ink) 42%,var(--paper));--rule:color-mix(in oklab,var(--ink) 13%,var(--paper));
  --w:1160px;--pad:clamp(20px,5vw,40px)}
*{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;font:17px/1.55 Onest,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--paper);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
button,input,textarea{font:inherit;color:inherit}
.wrap{max-width:var(--w);margin:0 auto;padding:0 var(--pad)}
.ic{width:1.15em;height:1.15em;flex:none}
h1,h2,h3{margin:0;font-weight:640;letter-spacing:-.035em;line-height:1.02;text-wrap:balance}
h1 em,h2 em{font:italic 480 1.04em/1 Literata,Georgia,serif;letter-spacing:-.03em;color:var(--accent)}
h2{font-size:clamp(32px,5vw,54px)}
p{margin:0;text-wrap:pretty}
.kicker{font-size:13px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--ink-3)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:56px;padding:0 26px;border-radius:99px;font-weight:620;font-size:16.5px;white-space:nowrap;border:0;cursor:pointer;transition:transform .15s,background .15s,box-shadow .15s}
.btn:active{transform:scale(.98)}
.btn.pri{background:var(--ink);color:var(--paper)}
.btn.pri:hover{background:color-mix(in oklab,var(--ink) 86%,#000)}
.btn.acc{background:var(--accent);color:#fff}
.btn.acc:hover{background:color-mix(in oklab,var(--accent) 88%,#000)}
.btn.line{box-shadow:inset 0 0 0 1.5px var(--rule);background:transparent}
.btn.line:hover{box-shadow:inset 0 0 0 1.5px var(--ink)}
.btn.sm{height:44px;padding:0 18px;font-size:15px}

.ribbon{background:var(--ink);color:var(--paper);font-size:13.5px;text-align:center;padding:8px var(--pad)}
.ribbon b{font-weight:620}

header{position:sticky;top:0;z-index:20;background:color-mix(in oklab,var(--paper) 92%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid transparent;transition:border-color .2s}
header.on{border-color:var(--rule)}
.bar{display:flex;align-items:center;gap:28px;height:72px}
.logo{display:flex;align-items:center;gap:12px;font-weight:680;font-size:19px;letter-spacing:-.02em}
.logo i{width:38px;height:38px;border-radius:12px;background:var(--accent);color:#fff;display:grid;place-items:center;font:italic 560 21px/1 Literata,Georgia,serif}
.logo small{display:block;font-size:12px;font-weight:480;color:var(--ink-3);letter-spacing:0;margin-top:1px}
nav{display:flex;gap:26px;margin-left:auto;font-size:15px;font-weight:520;color:var(--ink-2)}
nav a:hover{color:var(--ink)}
.bar .tel{font-weight:660;font-size:17px;letter-spacing:-.01em;white-space:nowrap}

.hero{padding:clamp(20px,3vw,40px) 0 clamp(48px,6vw,88px)}
.hero .wrap{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:clamp(28px,5vw,72px);align-items:center}
h1{font-size:clamp(42px,5.6vw,78px);margin:18px 0 22px}
.hero .sub{font-size:clamp(17px,1.5vw,20px);color:var(--ink-2);max-width:33em}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:34px}
.trust{display:flex;flex-wrap:wrap;gap:10px 26px;margin-top:34px;padding-top:24px;border-top:1px solid var(--rule);font-size:15px;color:var(--ink-2)}
.trust > *{display:flex;align-items:center;gap:9px}
.trust b{color:var(--ink);font-weight:660}
.trust .star{color:var(--accent)}
.shot{position:relative}
.shot img{width:100%;height:clamp(420px,calc(100vh - 230px),640px);object-fit:cover;object-position:50% 72%;border-radius:28px}
.shot .card{position:absolute;left:-28px;bottom:36px;background:var(--paper);border-radius:20px;padding:16px 20px 16px 16px;display:flex;align-items:center;gap:14px;box-shadow:0 1px 0 var(--rule),0 24px 48px -20px color-mix(in oklab,var(--ink) 45%,transparent)}
.shot .card .dot{width:44px;height:44px;border-radius:99px;background:var(--tint);display:grid;place-items:center;color:var(--accent)}
.shot .card small{display:block;font-size:13px;color:var(--ink-3)}
.shot .card b{font-weight:680;font-size:18px;letter-spacing:-.01em}

section{padding:clamp(56px,8vw,112px) 0}
.head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px 72px;align-items:end;margin-bottom:clamp(32px,4vw,56px)}
.head p{color:var(--ink-2);max-width:30em}
.services{background:var(--tint)}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--rule)}
.svc{padding:30px 28px 34px 0;border-bottom:1px solid var(--rule);display:grid;gap:12px;align-content:start}
.svc:not(:nth-child(3n+1)){padding-left:28px;border-left:1px solid var(--rule)}
.svc .n{font:italic 480 17px/1 Literata,Georgia,serif;color:var(--accent)}
.svc h3{font-size:23px;letter-spacing:-.025em;line-height:1.12}
.svc p{color:var(--ink-2);font-size:16px}

.band{padding:0}
.band figure{margin:0;position:relative}
.band img{width:100%;height:clamp(300px,46vw,560px);object-fit:cover}
.band figcaption{position:absolute;inset:auto 0 0 0;padding:clamp(72px,10vw,140px) 0 clamp(26px,4vw,48px);background:linear-gradient(transparent,color-mix(in oklab,var(--ink) 82%,transparent));color:#fff}
.band figcaption p{font:italic 480 clamp(26px,3.6vw,46px)/1.12 Literata,Georgia,serif;letter-spacing:-.02em;max-width:17em}

.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;counter-reset:s}
.step{background:#fff;border-radius:24px;padding:28px 28px 32px;display:grid;gap:12px;align-content:start;counter-increment:s}
.step::before{content:counter(s);width:42px;height:42px;border-radius:99px;background:var(--ink);color:var(--paper);display:grid;place-items:center;font-weight:660;margin-bottom:10px}
.step h3{font-size:22px;letter-spacing:-.025em;line-height:1.15}
.step p{color:var(--ink-2);font-size:16px}

.about .wrap{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(28px,6vw,88px);align-items:center}
.about img{width:100%;aspect-ratio:5/4;object-fit:cover;border-radius:28px}
.about .txt{display:grid;gap:18px}
.about .txt p{color:var(--ink-2)}
.about .txt p:first-of-type{font-size:clamp(19px,1.9vw,24px);color:var(--ink);line-height:1.38;letter-spacing:-.012em}
.rate{display:flex;align-items:center;gap:16px;margin-top:10px;padding:18px 22px;border-radius:20px;background:var(--tint)}
.rate .v{font-size:38px;font-weight:680;letter-spacing:-.04em;line-height:1}
.rate .stars{display:flex;gap:2px;color:var(--accent);font-size:15px}
.rate small{display:block;font-size:14.5px;color:var(--ink-2);margin-top:3px}
.rate a{margin-left:auto;font-weight:620;font-size:15px;display:flex;align-items:center;gap:6px;white-space:nowrap}

.ask{background:var(--ink);color:var(--paper)}
.ask .wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(28px,6vw,88px);align-items:start}
.ask h2 em{color:color-mix(in oklab,var(--accent) 62%,#fff)}
.ask .lead{color:color-mix(in oklab,var(--paper) 72%,var(--ink));margin-top:20px;max-width:26em}
.ask .direct{display:grid;gap:10px;margin-top:32px}
.ask .direct a{display:flex;align-items:center;gap:12px;font-size:clamp(22px,2.6vw,30px);font-weight:660;letter-spacing:-.02em}
.ask .direct a .ic{color:color-mix(in oklab,var(--accent) 62%,#fff);font-size:.820em}
form{background:var(--paper);color:var(--ink);border-radius:28px;padding:clamp(22px,3vw,34px);display:grid;gap:14px}
label{display:grid;gap:7px;font-size:14px;font-weight:560;color:var(--ink-2)}
input,textarea{border:0;border-radius:14px;background:#fff;padding:15px 16px;font-size:16.5px;box-shadow:inset 0 0 0 1.5px var(--rule);outline:0;width:100%;resize:vertical}
input:focus,textarea:focus{box-shadow:inset 0 0 0 2px var(--ink)}
form .btn{width:100%;margin-top:4px}
form small{color:var(--ink-3);font-size:13.5px;text-align:center}

.where .wrap{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(24px,5vw,64px);align-items:stretch}
.where dl{margin:28px 0 0;display:grid;gap:22px}
.where dt{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin-bottom:5px}
.where dd{margin:0;font-size:19px;font-weight:560;letter-spacing:-.01em;line-height:1.35}
.where dd a{border-bottom:1.5px solid var(--rule)}
.where dd a:hover{border-color:var(--ink)}
.map{border-radius:28px;overflow:hidden;min-height:400px;background:var(--tint)}
.map iframe{width:100%;height:100%;min-height:400px;border:0;display:block}

footer{border-top:1px solid var(--rule);padding:28px 0 36px;font-size:14.5px;color:var(--ink-3)}
footer .wrap{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between}
footer a{color:var(--ink-2);border-bottom:1px solid var(--rule)}

.hero.solo .wrap{grid-template-columns:minmax(0,1fr)}.hero.solo h1{max-width:14em}.hero.solo{padding:clamp(40px,7vw,96px) 0 clamp(8px,2vw,24px)}
.band.flat{background:var(--ink);color:#fff;padding:clamp(48px,7vw,96px) 0}
.band.flat p{font:italic 480 clamp(26px,3.6vw,46px)/1.12 Literata,Georgia,serif;letter-spacing:-.02em;max-width:17em}
.about.solo .wrap{grid-template-columns:minmax(0,1fr)}.about.solo .txt{max-width:44em}
.svc p:empty{display:none}
.dock{display:none}
@media(max-width:900px){
  nav{display:none}
  .bar{height:64px;gap:14px}.bar .tel{margin-left:auto;font-size:16px}.bar .btn{display:none}
  .hero .wrap,.head,.about .wrap,.ask .wrap,.where .wrap{grid-template-columns:minmax(0,1fr)}
  .shot{order:-1}.shot img{height:auto;aspect-ratio:5/4;border-radius:22px}.shot .card{display:none}
  .grid,.steps{grid-template-columns:minmax(0,1fr)}
  .svc,.svc:not(:nth-child(3n+1)){padding:24px 0 26px;border-left:0}
  .rate{flex-wrap:wrap}.rate a{margin-left:0;width:100%}
  .cta .btn{flex:1 1 100%}
  body{padding-bottom:76px}
  .dock{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:30;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:color-mix(in oklab,var(--paper) 94%,transparent);backdrop-filter:blur(12px);border-top:1px solid var(--rule)}
  .dock .btn{height:52px;padding:0 12px}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
${safeCss(css)}
</style>
</head>
<body>
${ribbon(c, T)}
<header id="top">
  <div class="wrap bar">
    <a class="logo" href="#top"><i>${h(c.mark)}</i><span>${h(c.brand)}${c.descriptor ? `<small>${h(c.descriptor)}</small>` : ''}</span></a>
    <nav>${c.services.length ? `<a href="#services">${h(ui.nav[0])}</a>` : ''}${c.steps.length ? `<a href="#how">${h(T('howLabel'))}</a>` : ''}<a href="#about">${h(ui.nav[1])}</a><a href="#contacts">${h(ui.nav[2])}</a></nav>
    ${c.phone ? `<a class="tel" href="${c.phone.href}">${h(c.phone.text)}</a>` : ''}
    <a class="btn pri sm" href="#ask">${h(ui.cta)}</a>
  </div>
</header>

<main>
<div class="hero${img.hero ? '' : ' solo'}"><div class="wrap">
  <div>
    <div class="kicker">${h(c.eyebrow)}</div>
    <h1>${h(c.hero.title[0])} <em>${h(c.hero.title[1])}</em></h1>
    <p class="sub">${h(c.hero.sub)}</p>
    <div class="cta">
      ${c.phone ? `<a class="btn pri" href="${c.phone.href}">${ic('phone')}${h(T('call'))}</a>` : ''}
      ${msg ? `<a class="btn line" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${h(T('writeIn', { app: msgName }))}</a>` : `<a class="btn line" href="#ask">${h(ui.cta)}</a>`}
    </div>
    <div class="trust">
      ${c.rating ? `<a href="${h(c.rating.url)}" target="_blank" rel="noopener">${ic('star', 'star')}<span><b>${c.rating.value}</b> · ${h(c.rating.countText)}</span></a>` : ''}
      ${c.address ? `<span>${ic('pin')}${h(placeOf(c))}</span>` : ''}
      ${c.hours ? `<span>${ic('clock')}${h(c.hours)}</span>` : ''}
    </div>
  </div>
  ${img.hero ? `<div class="shot">
    <img src="${h(img.hero)}" alt="" fetchpriority="high">
    ${c.phone ? `<a class="card" href="${c.phone.href}"><span class="dot">${ic('phone')}</span><span><small>${h(T('callUs'))}</small><b>${h(c.phone.text)}</b></span></a>` : ''}
  </div>` : ''}
</div></div>

${c.services.length ? `<section class="services" id="services"><div class="wrap">
  <div class="head"><div><div class="kicker">${h(ui.servicesLabel)}</div><h2 style="margin-top:14px">${h(ui.servicesTitle[0])} <em>${h(ui.servicesTitle[1])}</em></h2></div>
    <p>${h(ui.servicesNote)}</p></div>
  <div class="grid">
    ${c.services.map((v, i) => `<article class="svc"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${h(v.title)}</h3><p>${h(v.text)}</p></article>`).join('\n    ')}
  </div>
</div></section>` : ''}

${!c.band ? '' : img.band
  ? `<section class="band"><figure><img src="${h(img.band)}" alt="" loading="lazy"><figcaption><div class="wrap"><p>${h(c.band)}</p></div></figcaption></figure></section>`
  : `<section class="band flat"><div class="wrap"><p>${h(c.band)}</p></div></section>`}

${c.steps.length ? `<section id="how"><div class="wrap">
  <div class="head"><div><div class="kicker">${h(T('howLabel'))}</div><h2 style="margin-top:14px">${h(T(c.steps.length === 3 ? 'howTitleThree' : 'howTitleSteps'))} <em>${h(T('howTitleAccent'))}</em></h2></div><p></p></div>
  <div class="steps">
    ${c.steps.map(v => `<article class="step"><h3>${h(v.title)}</h3><p>${h(v.text)}</p></article>`).join('\n    ')}
  </div>
</div></section>` : ''}

<section class="about${img.about ? '' : ' solo'}" id="about"${c.steps.length ? ' style="padding-top:0"' : ''}><div class="wrap">
  ${img.about ? `<img src="${h(img.about)}" alt="" loading="lazy">` : ''}
  <div class="txt">
    <div class="kicker">${h(T('aboutLabel'))}</div>
    <h2>${h(c.brand)}${c.inCity ? ` <em>${h(c.inCity)}</em>` : ''}</h2>
    ${c.about.map(p => `<p>${h(p)}</p>`).join('\n    ')}
    ${c.rating ? `<div class="rate"><span class="v">${c.rating.value}</span><span><span class="stars">${ic('star').repeat(Math.round(c.rating.value))}</span><small>${h(c.rating.countText)}</small></span><a href="${h(c.rating.url)}" target="_blank" rel="noopener">${h(T('readReviews'))}${ic('arrow')}</a></div>` : ''}
  </div>
</div></section>

<section class="ask" id="ask"><div class="wrap">
  <div>
    <div class="kicker" style="color:color-mix(in oklab,var(--paper) 60%,var(--ink))">${h(T('askLabel'))}</div>
    <h2 style="margin-top:14px">${h(c.form.title.split(',')[0])}${c.form.title.includes(',') ? `, <em>${h(c.form.title.split(',').slice(1).join(',').trim())}</em>` : ''}</h2>
    <p class="lead">${h(T('askLead'))}</p>
    <div class="direct">
      ${c.phones.slice(0, 2).map(p => `<a href="${p.href}">${ic('phone')}${h(p.text)}</a>`).join('\n      ')}
    </div>
  </div>
  <form id="form" data-wa="${c.wa ? c.wa.num : ''}" data-tel="${c.phone ? c.phone.href : ''}">
    <label>${h(T('formName'))}<input name="name" autocomplete="name" placeholder="${h(T('formNamePh'))}"></label>
    <label>${h(T('formTask'))}<textarea name="task" rows="4" placeholder="${h(c.form.hint)}" required></textarea></label>
    <button class="btn acc">${c.wa ? `${ic('wa')}${h(T('sendIn', { app: 'WhatsApp' }))}` : `${ic('phone')}${h(T('formCall'))}`}</button>
    <small>${c.wa ? h(T('formNoteApp', { app: 'WhatsApp' })) : h(T('formNotePhone'))}</small>
  </form>
</div></section>

<section class="where" id="contacts"><div class="wrap">
  <div>
    <div class="kicker">${h(T('contactsLabel'))}</div>
    <h2 style="margin-top:14px">${h(T('findUsA'))} <em>${h(T('findUsB'))}</em></h2>
    <dl>
      ${c.address ? `<div><dt>${h(T('address'))}</dt><dd>${h(placeOf(c))}</dd></div>` : ''}
      ${c.phones.length ? `<div><dt>${h(T('phone'))}</dt><dd>${c.phones.map(p => `<a href="${p.href}">${h(p.text)}</a>`).join('<br>')}</dd></div>` : ''}
      ${c.wa || c.tg || c.vk ? `<div><dt>${h(T('messengers'))}</dt><dd>${[c.wa && `<a href="${h(c.wa.url)}" target="_blank" rel="noopener">WhatsApp</a>`, c.tg && `<a href="${h(c.tg)}" target="_blank" rel="noopener">Telegram</a>`, c.vk && `<a href="${h(c.vk)}" target="_blank" rel="noopener">${h(T('vk'))}</a>`].filter(Boolean).join(' · ')}</dd></div>` : ''}
      ${c.hours ? `<div><dt>${h(T('hours'))}</dt><dd>${h(c.hours)}</dd></div>` : ''}
    </dl>
  </div>
  ${map ? `<div class="map"><iframe src="${map}" loading="lazy" title="${h(T('map'))}" allowfullscreen></iframe></div>` : ''}
</div></section>
</main>

<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${h(c.brand)}${c.city ? ', ' + h(c.city) : ''}</span><span>${footerBy(c, T)}</span></div></footer>

<div class="dock">
  ${c.phone ? `<a class="btn pri" href="${c.phone.href}">${ic('phone')}${h(T('call'))}</a>` : ''}
  ${msg ? `<a class="btn acc" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${msgName}</a>` : ''}
</div>

<script>
addEventListener('scroll', () => document.querySelector('header').classList.toggle('on', scrollY > 8), { passive: true });
${formJs(T)}
</script>
</body>
</html>
`;
}
