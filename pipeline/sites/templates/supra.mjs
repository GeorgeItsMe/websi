// Шаблон «Застолье»: сайт для места, куда приходят, — ресторан, кафе, салон, студия.
// Сделан из образца «Тбилисо»: фото на весь первый экран, тёмные секции, карточки с фотографиями.
// В отличие от образца здесь нет цен, истории владельцев и текстов отзывов — в карточке компании их нет.
// Вход — контент из content.mjs, выход — готовый index.html. Картинки и шрифты лежат рядом в assets/.
import { h, safeCss, mapUrl, ldJson, footerBy, ribbon, favicon, formJs, strings, placeOf, N_ } from './_shared.mjs';
const ICON = {
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  wa: '<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L4 20.5l1.2-4.2A8.5 8.5 0 1 1 21 12z"/>',
  tg: '<path d="M21 4 3 11l5.5 2L10.5 20l3.2-4 4.3 3.2L21 4z"/><path d="m8.5 13 9-6.5"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8L12 3z"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

export const meta = {
  key: 'supra', name: N_('Застолье'), kind: 'venue',
  about: N_('Тёмный сайт с фото на весь первый экран и карточками с фотографиями: рестораны, кафе, салоны, студии.'),
  fonts: ['montserrat.woff2'],
  // Места под фото: соотношение сторон и как кадрировать. По ним составляются задания на генерацию.
  slots: {
    hero: { ratio: '16:9', label: N_('Первый экран'), hint: 'Wide shot. The subject sits in the right two thirds; the left third is dark, calm and out of focus, leaving room for a headline.' },
    heroMobile: { ratio: '9:16', label: N_('Первый экран на телефоне'), from: 'hero', hint: 'Vertical shot seen slightly from above. The subject fills the upper two thirds; the bottom third fades into darkness, leaving room for a headline.' },
    about: { ratio: '3:4', label: N_('О нас, большое'), hint: 'Vertical photo, subject centred.' },
    about2: { ratio: '1:1', label: N_('О нас, малое'), hint: 'Square close-up.' },
    band: { ratio: '21:9', label: N_('Широкая полоса'), hint: 'Very wide, dark and moody; the left half is calmer, leaving room for text.' },
  },
  servicePhotos: { ratio: '4:3', hint: 'Horizontal close-up, the subject fills the frame.' },
};

export function render(c, { css = '' } = {}) {
  const img = c.img || {};
  const T = strings(c);
  const ui = { cta: T('request'), nav: [T('navServices'), T('navAbout'), T('navContacts')], servicesLabel: T('servicesLabel'), servicesTitle: [T('servicesTitleA'), T('servicesTitleB')], servicesNote: '', servicesCta: T('servicesCta'),
    bandLabel: '', bandTitle: '', bandCta: T('call'), visitLabel: T('contactsLabel'), visitTitle: T('visitTitle'), visitText: T('visitText'), ...c.ui };
  const msgUrl = c.wa ? c.wa.url : c.tg, msgName = c.wa ? 'WhatsApp' : 'Telegram';
  const call = c.phone ? c.phone.href : '#visit';
  const map = mapUrl(c);
  const place = placeOf(c);
  const logo = `${c.logo || ''}${h(c.brand)}`;
  // Полоса под первым экраном: только то, что известно из карточки.
  const facts = [
    c.address && ['pin', place, T('address')],
    c.hours && ['clock', c.hours, T('hours')],
    c.phone && ['phone', c.phone.text, T('callUsDash')],
    c.rating && ['star', T('outOf5', { value: c.rating.value }), c.rating.countText],
  ].filter(Boolean).slice(0, 3);
  const K = c.colors;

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
<meta name="theme-color" content="${K.dark || K.ink}">
${c.preview ? '<meta name="robots" content="noindex">' : ''}
${favicon(c)}
<link rel="preload" href="assets/montserrat.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${ldJson(c)}</script>
<style>
@font-face{font-family:Montserrat;src:url(assets/montserrat.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{--ink:${K.ink};--accent:${K.accent};--cream:${K.paper};--paper:${K.tint};
  --dark:${K.dark || `color-mix(in oklab,${K.ink} 78%,#000)`};--dark2:${K.dark2 || `color-mix(in oklab,${K.ink} 92%,#000)`};--gold:${K.gold || `color-mix(in oklab,${K.accent} 55%,#fff)`};
  --muted:color-mix(in oklab,var(--ink) 62%,var(--cream));--line:color-mix(in oklab,var(--ink) 12%,transparent);--on:#efe3d6}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{font:16px/1.6 Montserrat,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--cream);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
button,input,textarea{font:inherit;color:inherit}
.wrap{width:min(1180px,100% - 96px);margin:0 auto}
.ic{width:1.2em;height:1.2em;flex:none}
h1,h2,h3{font-weight:600;letter-spacing:-.015em;line-height:1.1;text-wrap:balance}
h2{font-size:clamp(30px,3.6vw,46px)}
p{text-wrap:pretty}
.eyebrow{display:block;font-size:15px;font-weight:500;color:var(--accent);margin-bottom:16px}
.on-dark .eyebrow{color:var(--gold)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:58px;padding:0 34px;border-radius:7px;font-weight:600;font-size:17px;white-space:nowrap;border:0;cursor:pointer;transition:transform .15s,filter .15s}
.btn:hover{filter:brightness(.94)}.btn:active{transform:scale(.98)}
.btn-light{background:#fff;color:var(--ink)}
.btn-dark{background:var(--ink);color:#fff}
.btn-acc{background:var(--accent);color:#fff}
.btn-line{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5);color:#fff}

.ribbon{background:var(--accent);color:#fff;font-size:13.5px;text-align:center;padding:8px 24px}
.ribbon b{font-weight:600}

.hero{position:relative;min-height:min(100vh,900px);color:#fff;background:var(--dark);overflow:hidden;display:flex;flex-direction:column}
.hero picture,.hero picture img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right center}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,12,9,.8) 0%,rgba(22,12,9,.5) 36%,rgba(22,12,9,.08) 64%)}
.top{position:relative;z-index:2;display:flex;align-items:center;gap:34px;padding:40px 0 0}
.logo{display:inline-flex;align-items:center;gap:14px;font-size:30px;font-weight:500;letter-spacing:-.01em;color:#fff;text-shadow:0 1px 14px rgba(0,0,0,.55)}
.logo svg{width:68px;height:26px;flex:none}
.top nav{display:flex;gap:30px;margin-left:auto;font-size:15px;font-weight:500;color:rgba(255,255,255,.86);text-shadow:0 1px 10px rgba(0,0,0,.5)}
.top nav a:hover{color:#fff}
.top .tel{font-size:17px;font-weight:600;white-space:nowrap;text-shadow:0 1px 10px rgba(0,0,0,.5)}
.hero .main{position:relative;z-index:2;flex:1;display:flex;flex-direction:column}
.hero .body{margin:auto 0;padding:56px 0 84px;max-width:640px;text-shadow:0 1px 18px rgba(0,0,0,.35)}
.hero .kick{font-size:clamp(18px,1.9vw,25px);font-weight:500;color:rgba(255,255,255,.92)}
.hero h1{font-size:clamp(44px,5.6vw,76px);line-height:1.08;letter-spacing:-.02em;margin:22px 0 22px}
.hero p{font-size:19px;color:rgba(255,255,255,.9);max-width:30em}
.hero .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:38px;text-shadow:none}
.hero .cta .btn{height:64px;padding:0 34px;font-size:19px}
.hero .hours{display:flex;align-items:center;gap:10px;margin-top:28px;font-size:18px;color:rgba(255,255,255,.9)}

.strip{background:var(--dark2);color:var(--on);border-top:1px solid color-mix(in oklab,var(--gold) 18%,transparent)}
.strip .wrap{display:grid;grid-template-columns:repeat(${facts.length || 1},1fr)}
.strip .item{display:flex;gap:18px;align-items:center;padding:30px 26px;border-right:1px solid rgba(255,255,255,.08);min-width:0}
.strip .item:first-child{padding-left:0}.strip .item:last-child{border-right:0}
.strip .ic{width:34px;height:34px;color:var(--gold)}
.strip b{display:block;font-size:17px;font-weight:600;color:#fff;line-height:1.3}
.strip small{font-size:14px;opacity:.72}

.menu{padding:112px 0 104px}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:40px;margin-bottom:52px}
.head p{max-width:420px;color:var(--muted)}
.dishes{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}
.dish{background:var(--paper);border-radius:14px;overflow:hidden;box-shadow:0 1px 0 var(--line),0 26px 50px -36px rgba(40,20,12,.55);display:flex;flex-direction:column}
.dish figure{position:relative;aspect-ratio:4/3;overflow:hidden}
.dish img{width:100%;height:100%;object-fit:cover;transition:transform .5s}
.dish:hover img{transform:scale(1.04)}
.tag{position:absolute;left:14px;top:14px;background:var(--accent);color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px}
.dish .body{padding:22px 24px 26px;display:grid;gap:8px}
.dish h3{font-size:20px}
.dish p{color:var(--muted);font-size:14.5px;line-height:1.55}
.dish.plain .body{padding:28px 26px 30px}
.dish.plain .n{font-size:13px;font-weight:600;color:var(--accent)}
.menu .more{margin-top:46px;display:flex;justify-content:center}

.about{background:var(--dark);color:var(--on);padding:112px 0}
.about .wrap{display:grid;grid-template-columns:1fr 1fr;gap:80px;align-items:center}
.about .pics{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;align-items:end}
.about .pics.one{grid-template-columns:1fr}
.about .pics img{border-radius:14px;object-fit:cover;width:100%}
.about .pics img:first-child{aspect-ratio:3/4}
.about .pics.one img{aspect-ratio:5/4}
.about .pics img:nth-child(2){aspect-ratio:1;margin-bottom:40px}
.about h2{color:#fff;margin-bottom:22px}
.about p{font-size:17px;color:color-mix(in oklab,var(--on) 82%,transparent);margin-bottom:16px}
.stats{display:flex;gap:44px;align-items:flex-end;margin-top:30px;padding-top:28px;border-top:1px solid rgba(255,255,255,.12)}
.stats b{display:block;font-size:40px;font-weight:600;color:#fff;line-height:1}
.stats span{font-size:13px;color:color-mix(in oklab,var(--on) 65%,transparent)}
.stats a{margin-left:auto;font-weight:600;font-size:15px;color:var(--gold);border-bottom:1px solid color-mix(in oklab,var(--gold) 45%,transparent)}

.supra{position:relative;color:#fff;padding:124px 0;overflow:hidden;background:var(--dark)}
.supra > img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.supra:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,12,9,.9),rgba(22,12,9,.5))}
.supra .wrap{position:relative;z-index:2}
.supra .in{max-width:600px}
.supra h2{font-size:clamp(34px,4.4vw,56px);margin-bottom:18px}
.supra p{font-size:18px;color:rgba(255,255,255,.88);margin-bottom:32px}

.visit{background:var(--dark2);color:var(--on);padding:104px 0}
.visit .wrap{display:grid;grid-template-columns:1.05fr 1fr;gap:70px;align-items:start}
.visit h2{color:#fff;margin-bottom:20px}
.visit .lead{color:color-mix(in oklab,var(--on) 82%,transparent);font-size:17px}
.info{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:34px 0 36px}
.info small{display:block;font-size:13px;color:var(--gold);margin-bottom:4px;font-weight:500}
.info b{font-size:18px;color:#fff;font-weight:600;line-height:1.35;display:block}
.info a:hover{color:var(--gold)}
.acts{display:flex;flex-wrap:wrap;gap:12px}
.card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:30px;display:grid;gap:14px}
.card h3{font-size:24px;color:#fff}
.card label{display:grid;gap:7px;font-size:13px;font-weight:500;color:color-mix(in oklab,var(--on) 75%,transparent)}
.card input,.card textarea{border:1px solid rgba(255,255,255,.14);border-radius:9px;background:rgba(0,0,0,.22);padding:14px 15px;font-size:16px;color:#fff;outline:0;width:100%;resize:vertical}
.card input::placeholder,.card textarea::placeholder{color:rgba(239,227,214,.4)}
.card input:focus,.card textarea:focus{border-color:var(--gold)}
.card .btn{width:100%}
.card .note{font-size:13px;text-align:center;color:color-mix(in oklab,var(--on) 60%,transparent)}
.map{margin-top:18px;height:300px;border-radius:16px;overflow:hidden;background:var(--dark)}
.map iframe{width:100%;height:100%;border:0;display:block}

footer{background:var(--dark);color:color-mix(in oklab,var(--on) 60%,transparent);padding:34px 0 30px;font-size:13px}
footer .wrap{display:flex;justify-content:space-between;gap:14px 20px;align-items:center;flex-wrap:wrap}
footer .logo{font-size:22px;text-shadow:none}
footer .logo svg{width:52px;height:20px}
footer a.by{border-bottom:1px solid rgba(255,255,255,.2)}
footer .credit{width:100%;font-size:11px;opacity:.6;line-height:1.5;margin-top:6px}

.hero.plain{background:linear-gradient(120deg,var(--dark) 20%,color-mix(in oklab,var(--accent) 38%,var(--dark)));min-height:min(86vh,760px)}
.hero.plain:after{display:none}
.supra.plain{background:linear-gradient(120deg,var(--dark2),color-mix(in oklab,var(--accent) 30%,var(--dark)))}
.supra.plain:after{display:none}
.about.solo .wrap{grid-template-columns:1fr}.about.solo .wrap > div{max-width:44em}
.dish p:empty{display:none}
.dock{display:none}
@media (max-width:900px){
  .top nav{display:none}.top .tel{margin-left:auto}
  .dishes{grid-template-columns:repeat(2,1fr)}
  .about .wrap,.visit .wrap{grid-template-columns:1fr;gap:48px}
}
@media (max-width:760px){
  .wrap{width:calc(100% - 44px)}
  .hero{min-height:min(100svh,820px)}
  .hero picture img{object-position:center top}
  .hero:after{background:linear-gradient(0deg,rgba(22,12,9,.94) 0%,rgba(22,12,9,.74) 40%,rgba(22,12,9,.05) 68%)}
  .top{padding-top:24px}.top .tel{display:none}
  .logo{font-size:24px;gap:11px}.logo svg{width:54px;height:21px}
  .hero .body{margin:auto 0 0;padding:0 0 34px}
  .hero h1{font-size:40px;margin:10px 0 12px}
  .hero p{font-size:17px}
  .hero .cta{margin-top:24px}.hero .cta .btn{height:56px;font-size:17px;padding:0 24px;flex:1 1 100%}
  .hero .hours{margin-top:16px;font-size:15px}
  .strip .wrap{grid-template-columns:1fr}
  .strip .item{padding:18px 0;border-right:0;border-bottom:1px solid rgba(255,255,255,.08)}
  .strip .item:last-child{border-bottom:0}
  .menu,.about,.visit{padding:72px 0}
  .head{display:block;margin-bottom:32px}.head p{margin-top:14px}
  .dishes{grid-template-columns:1fr;gap:18px}
  .about .pics img:nth-child(2){margin-bottom:24px}
  .stats{flex-wrap:wrap;gap:22px 34px}.stats a{margin-left:0;width:100%;border:0}
  .stats b{font-size:32px}
  .info{grid-template-columns:1fr;gap:18px}
  .supra{padding:80px 0}
  .acts .btn{flex:1 1 100%}
  .card{padding:22px}
  footer{padding-bottom:104px}
  .dock{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:30;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:color-mix(in oklab,var(--dark) 94%,transparent);backdrop-filter:blur(12px);border-top:1px solid rgba(255,255,255,.1)}
  .dock .btn{height:52px;padding:0 12px;font-size:16px}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
${safeCss(css)}
</style>
</head>
<body>
${ribbon(c, T)}
<section class="hero${img.hero ? '' : ' plain'}" id="top">
  ${img.hero ? `<picture>
    ${img.heroMobile ? `<source media="(max-width:760px)" srcset="${h(img.heroMobile)}">` : ''}
    <img src="${h(img.hero)}" alt="" fetchpriority="high">
  </picture>` : ''}
  <div class="wrap top">
    <a class="logo" href="#top">${logo}</a>
    <nav>${c.services.length ? `<a href="#menu">${h(ui.nav[0])}</a>` : ''}<a href="#about">${h(ui.nav[1])}</a><a href="#visit">${h(ui.nav[2])}</a></nav>
    ${c.phone ? `<a class="tel" href="${c.phone.href}">${h(c.phone.text)}</a>` : ''}
  </div>
  <div class="wrap main">
    <div class="body">
      <div class="kick">${h(c.eyebrow)}</div>
      <h1>${h(c.hero.title[0])}<br>${h(c.hero.title[1])}</h1>
      <p>${h(c.hero.sub)}</p>
      <div class="cta">
        <a class="btn btn-light" href="${call}">${h(ui.cta)}</a>
        ${msgUrl ? `<a class="btn btn-line" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${h(T('writeIn', { app: msgName }))}</a>` : ''}
      </div>
      ${c.hours ? `<div class="hours">${ic('clock')}${h(c.hours)}</div>` : c.rating ? `<div class="hours">${ic('star')}${c.rating.value} · ${h(c.rating.countText)}</div>` : ''}
    </div>
  </div>
</section>

${facts.length ? `<section class="strip"><div class="wrap">
  ${facts.map(([i, t, s]) => `<div class="item">${ic(i)}<span><b>${h(t)}</b><small>${h(s)}</small></span></div>`).join('\n  ')}
</div></section>` : ''}

${c.services.length ? `<section class="menu" id="menu"><div class="wrap">
  <div class="head">
    <div><span class="eyebrow">${h(ui.servicesLabel)}</span><h2>${h(ui.servicesTitle[0])}<br>${h(ui.servicesTitle[1])}</h2></div>
    ${ui.servicesNote ? `<p>${h(ui.servicesNote)}</p>` : ''}
  </div>
  <div class="dishes">
    ${c.services.map((v, i) => v.photo
      ? `<article class="dish"><figure><img src="${h(v.photo)}" alt="${h(v.title)}" loading="lazy">${v.tag ? `<span class="tag">${h(v.tag)}</span>` : ''}</figure><div class="body"><h3>${h(v.title)}</h3><p>${h(v.text)}</p></div></article>`
      : `<article class="dish plain"><div class="body"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${h(v.title)}</h3><p>${h(v.text)}</p></div></article>`).join('\n    ')}
  </div>
  <div class="more"><a class="btn btn-dark" href="${msgUrl ? h(msgUrl) : call}"${msgUrl ? ' target="_blank" rel="noopener"' : ''}>${h(ui.servicesCta)}</a></div>
</div></section>` : ''}

<section class="about on-dark${img.about ? '' : ' solo'}" id="about"><div class="wrap">
  ${img.about ? `<div class="pics${img.about2 ? '' : ' one'}"><img src="${h(img.about)}" alt="" loading="lazy">${img.about2 ? `<img src="${h(img.about2)}" alt="" loading="lazy">` : ''}</div>` : ''}
  <div>
    <span class="eyebrow">${h(T('aboutLabel'))}</span>
    <h2>${h(c.brand)}${c.inCity ? ` ${h(c.inCity)}` : ''}</h2>
    ${c.about.map(p => `<p>${h(p)}</p>`).join('\n    ')}
    ${c.rating ? `<div class="stats"><div><b>${c.rating.value}</b><span>${h(c.rating.ratingLabel || '')}</span></div><div><b>${c.rating.count}</b><span>${h(c.rating.label || '')}</span></div>${c.rating.url ? `<a href="${h(c.rating.url)}" target="_blank" rel="noopener">${h(T('readReviews'))}</a>` : ''}</div>` : ''}
  </div>
</div></section>

${c.band ? `<section class="supra${img.band ? '' : ' plain'}">
  ${img.band ? `<img src="${h(img.band)}" alt="" loading="lazy">` : ''}
  <div class="wrap"><div class="in">
    ${ui.bandLabel ? `<span class="eyebrow" style="color:var(--gold)">${h(ui.bandLabel)}</span>` : ''}
    ${ui.bandTitle ? `<h2>${h(ui.bandTitle)}</h2>` : ''}
    <p>${h(c.band)}</p>
    <a class="btn btn-light" href="${call}">${h(ui.bandCta)}</a>
  </div></div>
</section>` : ''}

<section class="visit on-dark" id="visit"><div class="wrap">
  <div>
    <span class="eyebrow">${h(ui.visitLabel)}</span>
    <h2>${h(ui.visitTitle)}</h2>
    <p class="lead">${h(ui.visitText)}</p>
    <div class="info">
      ${c.address ? `<div><small>${h(T('address'))}</small><b>${h(place)}</b></div>` : ''}
      ${c.phones.length ? `<div><small>${h(T('phone'))}</small>${c.phones.slice(0, 2).map(p => `<b><a href="${p.href}">${h(p.text)}</a></b>`).join('')}</div>` : ''}
      ${c.hours ? `<div><small>${h(T('hours'))}</small><b>${h(c.hours)}</b></div>` : ''}
      ${c.wa || c.tg || c.vk ? `<div><small>${h(T('messengers'))}</small><b>${[c.wa && `<a href="${h(c.wa.url)}" target="_blank" rel="noopener">WhatsApp</a>`, c.tg && `<a href="${h(c.tg)}" target="_blank" rel="noopener">Telegram</a>`, c.vk && `<a href="${h(c.vk)}" target="_blank" rel="noopener">${h(T('vk'))}</a>`].filter(Boolean).join(' · ')}</b></div>` : ''}
    </div>
    <div class="acts">
      ${c.phone ? `<a class="btn btn-light" href="${c.phone.href}">${ic('phone')}${h(T('call'))}</a>` : ''}
      ${msgUrl ? `<a class="btn btn-line" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${msgName}</a>` : ''}
    </div>
    ${map ? `<div class="map"><iframe src="${map}" loading="lazy" title="${h(T('map'))}" allowfullscreen></iframe></div>` : ''}
  </div>
  <form class="card" id="form" data-wa="${c.wa ? c.wa.num : ''}" data-tel="${c.phone ? c.phone.href : ''}">
    <h3>${h(c.form.title)}</h3>
    <label>${h(T('formName'))}<input name="name" autocomplete="name" placeholder="${h(T('formNamePh'))}"></label>
    <label>${h(T('formWish'))}<textarea name="task" rows="4" placeholder="${h(c.form.hint)}" required></textarea></label>
    <button class="btn btn-acc">${c.wa ? `${ic('wa')}${h(T('sendIn', { app: 'WhatsApp' }))}` : `${ic('phone')}${h(T('call'))}`}</button>
    <div class="note">${c.wa ? h(T('formNoteApp', { app: 'WhatsApp' })) : h(T('formNotePhone'))}</div>
  </form>
</div></section>

<footer><div class="wrap">
  <a class="logo" href="#top">${logo}</a>
  <span>${h([c.descriptor, c.city, c.phone?.text].filter(Boolean).join(' · '))}</span>
  <span>© ${new Date().getFullYear()} ${h(c.brand)}${c.footer?.name ? ' · ' + footerBy(c, T) : ''}</span>
  ${c.credits ? `<div class="credit">${h(c.credits)}</div>` : ''}
</div></footer>

<div class="dock">
  ${c.phone ? `<a class="btn btn-light" href="${c.phone.href}">${ic('phone')}${h(T('call'))}</a>` : ''}
  ${msgUrl ? `<a class="btn btn-acc" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${msgName}</a>` : ''}
</div>

<script>
${formJs(T)}
</script>
</body>
</html>
`;
}
