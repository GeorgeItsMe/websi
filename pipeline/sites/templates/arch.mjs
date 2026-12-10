// Шаблон «Арка»: светлый сайт для места, куда приходят, — ресторан, кафе, пекарня, салон.
// Кремовая бумага, крупные заголовки курсивом, фото первого экрана в арке, печать с рейтингом,
// меню списком без фотографий. Тёмный здесь только блок «О нас» и подвал.
// Вход — контент из content.mjs, выход — готовый index.html. Картинки и шрифты лежат рядом в assets/.
// В стилях нет комментариев и кириллицы: на сайте не на русском её быть не должно.
import { h, safeCss, mapUrl, ldJson, footerBy, ribbon, favicon, formJs, strings, placeOf, N_ } from './_shared.mjs';
const ICON = {
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  wa: '<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L4 20.5l1.2-4.2A8.5 8.5 0 1 1 21 12z"/>',
  tg: '<path d="M21 4 3 11l5.5 2L10.5 20l3.2-4 4.3 3.2L21 4z"/><path d="m8.5 13 9-6.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
// Восьмиконечная звезда — единственный орнамент шаблона: разделитель в полосе блюд, метка над заголовками, звезда в печати.
const STAR_PATH = (() => {
  const pts = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? 4.6 : 11; const a = (Math.PI / 8) * i - Math.PI / 2; pts.push(`${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`); }
  return 'M' + pts.join('L') + 'Z';
})();
const star = `<svg class="star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;

export const meta = {
  key: 'arch', name: N_('Арка'), kind: 'venue',
  about: N_('Светлый сайт с фото в арке, заголовками курсивом и меню списком: рестораны, кафе, пекарни, салоны.'),
  fonts: ['onest.woff2', 'literata-italic.woff2'],
  // Места под фото. Арка первого экрана вертикальная, поэтому в неё идёт вертикальный кадр; широкий кадр стоит в блоке «О нас».
  slots: {
    heroMobile: { ratio: '9:16', label: N_('Первый экран'), from: 'hero', hint: 'Vertical shot. The subject fills the centre of the frame; nothing important in the top corners, they are cropped into an arch.' },
    hero: { ratio: '16:9', label: N_('О нас'), hint: 'Wide shot, subject centred, warm natural light.' },
    band: { ratio: '21:9', label: N_('Широкая полоса'), hint: 'Very wide atmospheric shot, evenly lit, no single focal point.' },
  },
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
  const logo = `${c.logo || ''}<span>${h(c.brand)}</span>`;
  const arch = img.heroMobile || img.hero || '';
  const wide = img.hero || '';
  const K = c.colors;
  const two = ([a, b]) => `${h(a)}${b ? `<br><em>${h(b)}</em>` : ''}`;
  // Первый абзац «О нас» собирается как «Название в городе.» — под таким же заголовком он лишний.
  const bare = s => String(s).replace(/[.\s]+$/, '').toLowerCase();
  const about = c.about.filter((p, i) => i || bare(p) !== bare([c.brand, c.inCity].filter(Boolean).join(' ')));
  const facts = [
    c.address && [T('address'), place],
    c.hours && [T('hours'), c.hours],
    c.phone && [T('phone'), c.phone.text],
  ].filter(Boolean);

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
<meta name="theme-color" content="${K.paper}">
${c.preview ? '<meta name="robots" content="noindex">' : ''}
${favicon(c)}
<link rel="preload" href="assets/literata-italic.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${ldJson(c)}</script>
<style>
@font-face{font-family:Onest;src:url(assets/onest.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:Literata;src:url(assets/literata-italic.woff2) format("woff2");font-weight:200 900;font-style:italic;font-display:swap}
:root{--ink:${K.ink};--accent:${K.accent};--paper:${K.paper};--tint:${K.tint};
  --dark:${K.dark || `color-mix(in oklab,${K.ink} 86%,#000)`};--gold:${K.gold || `color-mix(in oklab,${K.accent} 52%,#fff)`};
  --card:color-mix(in oklab,var(--paper) 55%,#fff);--muted:color-mix(in oklab,var(--ink) 62%,var(--paper));--rule:color-mix(in oklab,var(--ink) 14%,var(--paper));
  --on:color-mix(in oklab,var(--paper) 92%,#fff);--on-muted:color-mix(in oklab,var(--paper) 62%,var(--dark));--on-rule:color-mix(in oklab,var(--paper) 16%,var(--dark));
  --serif:Literata,Georgia,"Times New Roman",serif;--w:1180px;--pad:clamp(22px,5vw,48px)}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{font:16.5px/1.6 Onest,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--paper);-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
button,input,textarea{font:inherit;color:inherit}
p{text-wrap:pretty}
.wrap{max-width:var(--w);margin:0 auto;padding:0 var(--pad)}
.ic{width:1.15em;height:1.15em;flex:none}
.star{width:.72em;height:.72em;flex:none}
h1,h2,h3{font:italic 480 1em/1.02 var(--serif);letter-spacing:-.022em;text-wrap:balance}
h1 em,h2 em{font-style:inherit;color:var(--accent)}
h2{font-size:clamp(38px,5.1vw,66px)}
.kick{display:inline-flex;align-items:center;gap:10px;font-size:12.5px;font-weight:620;letter-spacing:.15em;text-transform:uppercase;color:var(--accent)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:58px;padding:0 30px;border-radius:99px;font-weight:600;font-size:16.5px;white-space:nowrap;border:1.5px solid transparent;cursor:pointer;transition:transform .15s,background .15s,color .15s,border-color .15s}
.btn:active{transform:scale(.98)}
.btn-acc{background:var(--accent);color:var(--on)}
.btn-acc:hover{background:color-mix(in oklab,var(--accent) 88%,#000)}
.btn-line{border-color:color-mix(in oklab,var(--ink) 34%,var(--paper))}
.btn-line:hover{border-color:var(--ink)}
.btn-on{background:var(--on);color:var(--dark)}
.btn-ghost{border-color:var(--on-rule);color:var(--on)}
.btn-ghost:hover{border-color:var(--on)}
.ribbon{background:var(--accent);color:#fff;font-size:13.5px;text-align:center;padding:8px 24px}
.ribbon b{font-weight:600}

.top{display:flex;align-items:center;gap:36px;height:84px}
.logo{display:inline-flex;align-items:center;gap:13px;font:italic 520 29px/1 var(--serif);letter-spacing:-.02em}
.logo svg{height:22px;width:auto;color:var(--accent)}
.top nav{display:flex;gap:34px;margin-left:auto;font-size:15.5px;font-weight:500;color:var(--muted)}
.top nav a:hover{color:var(--ink)}
.top .tel{display:inline-flex;align-items:center;height:46px;padding:0 22px;border-radius:99px;border:1.5px solid color-mix(in oklab,var(--ink) 34%,var(--paper));font-weight:600;font-size:15.5px;white-space:nowrap}
.top .tel:hover{border-color:var(--ink)}

.hero .grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(36px,5.4vw,84px);align-items:center;padding-top:14px;padding-bottom:64px}
.hero h1{font-size:clamp(44px,5.6vw,76px);line-height:.98;margin-top:26px}
.hero .sub{margin-top:26px;max-width:29em;font-size:19px;line-height:1.55;color:var(--muted)}
.hero .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:38px}
.hero .hours{display:flex;align-items:center;gap:10px;margin-top:26px;font-size:15px;color:var(--muted)}
.frame{position:relative;justify-self:end;width:100%;max-width:440px}
.frame:before{content:"";position:absolute;inset:-14px;border:1.5px solid color-mix(in oklab,var(--accent) 46%,var(--paper));border-radius:999px 999px 30px 30px;pointer-events:none}
.frame .shot{aspect-ratio:4/5;border-radius:999px 999px 18px 18px;overflow:hidden;background:var(--tint)}
.frame .shot img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.frame .letter{display:grid;place-items:center;height:100%;font:italic 420 230px/1 var(--serif);color:color-mix(in oklab,var(--accent) 74%,var(--paper))}
.seal{position:absolute;left:-58px;bottom:54px;width:158px;height:158px;border-radius:50%;background:var(--accent);color:var(--on);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:14px;transform:rotate(-9deg);box-shadow:0 0 0 7px var(--paper)}
.seal b{display:flex;align-items:center;gap:7px;font:italic 520 46px/1 var(--serif);letter-spacing:-.02em}
.seal b .star{width:19px;height:19px;color:var(--gold)}
.seal small{display:block;margin-top:6px;max-width:9.5em;font-size:11.5px;font-weight:500;line-height:1.28}

.strip{background:var(--accent);color:var(--on);overflow:hidden}
.strip div{display:flex;align-items:center;justify-content:center;gap:26px;height:74px;white-space:nowrap;font:italic 460 25px/1 var(--serif)}
.strip .star{color:var(--gold);width:13px;height:13px}

.facts .wrap{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border-bottom:1px solid var(--rule)}
.facts .item{padding:30px 34px 30px 0}
.facts .item+.item{padding-left:34px;border-left:1px solid var(--rule)}
.facts small{display:block;font-size:12px;font-weight:620;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.facts b{display:block;margin-top:7px;font-weight:560;font-size:17.5px;line-height:1.35}

section{scroll-margin-top:16px}
.menu{padding:112px 0 104px}
.menu .head{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:56px;align-items:end}
.menu .head h2{margin-top:20px}
.menu .head p{color:var(--muted);font-size:17.5px;max-width:27em;justify-self:end}
.list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:72px;margin-top:62px;border-top:1px solid var(--ink)}
.dish{display:grid;grid-template-columns:54px minmax(0,1fr);gap:4px 0;padding:30px 0 31px;border-bottom:1px solid var(--rule)}
.dish .n{grid-row:1/3;font:italic 440 21px/1.5 var(--serif);color:var(--accent)}
.dish h3{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 14px;font-size:31px;line-height:1.12}
.dish .tag{font:600 11.5px/1 Onest,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);border:1.5px solid color-mix(in oklab,var(--accent) 48%,var(--paper));border-radius:99px;padding:6px 11px 5px;transform:translateY(-5px)}
.dish p{color:var(--muted);font-size:16px;max-width:31em}
.menu .more{margin-top:46px}

.about{background:var(--dark);color:var(--on)}
.about .wrap{display:grid;grid-template-columns:minmax(0,1.04fr) minmax(0,.96fr);gap:clamp(40px,6vw,88px);align-items:center;padding-top:108px;padding-bottom:108px}
.about.solo .wrap{grid-template-columns:minmax(0,760px)}
.about .pic{position:relative}
.about .pic:before{content:"";position:absolute;inset:-14px;border:1.5px solid color-mix(in oklab,var(--gold) 46%,var(--dark));border-radius:30px;pointer-events:none}
.about .pic img{width:100%;aspect-ratio:5/4;object-fit:cover;border-radius:18px}
.about .kick{color:var(--gold)}
.about h2{margin-top:20px}
.about p{margin-top:22px;color:var(--on-muted);font-size:17.5px;max-width:31em}
.about h2+p{margin-top:30px}
.stats{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;gap:20px 44px;margin-top:40px;padding-top:32px;border-top:1px solid var(--on-rule)}
.stats b{display:block;font:italic 480 50px/1 var(--serif);color:var(--gold)}
.stats span{display:block;margin-top:7px;font-size:13.5px;color:var(--on-muted);max-width:11em;line-height:1.35}
.stats a{display:inline-flex;align-items:center;gap:8px;justify-self:end;font-weight:600;font-size:15px;border-bottom:1.5px solid var(--on-rule);padding-bottom:4px;white-space:nowrap}
.stats a:hover{border-color:var(--on)}

.steps{background:var(--tint)}
.steps .wrap{padding-top:88px;padding-bottom:92px}
.steps ol{list-style:none;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:48px;margin-top:38px}
.steps li{border-top:1px solid var(--ink);padding-top:24px}
.steps i{font:italic 440 56px/1 var(--serif);color:var(--accent)}
.steps h3{margin-top:18px;font-size:28px}
.steps p{margin-top:10px;color:var(--muted);max-width:22em}

.band{padding:112px 0;text-align:center}
.band figure{margin-bottom:64px}
.band figure img{width:100%;aspect-ratio:21/8;object-fit:cover;border-radius:18px}
.band .in{max-width:860px;margin:0 auto}
.band h2{margin-top:20px}
.band .quote{margin-top:28px;font:italic 440 clamp(24px,2.7vw,33px)/1.36 var(--serif);letter-spacing:-.012em;color:color-mix(in oklab,var(--ink) 84%,var(--paper))}
.band .btn{margin-top:40px}
.band.solo .quote{font-size:clamp(30px,4vw,50px);line-height:1.16;margin-top:26px}

.visit{border-top:1px solid var(--rule);padding:108px 0 0}
.visit .wrap{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,.94fr);gap:clamp(40px,6vw,88px);align-items:start}
.visit h2{margin-top:20px;font-size:clamp(34px,4.3vw,56px)}
.visit .lead{margin-top:24px;color:var(--muted);font-size:17.5px;max-width:29em}
.info{margin-top:40px;border-top:1px solid var(--ink)}
.info div{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px;padding:18px 0;border-bottom:1px solid var(--rule)}
.info small{font-size:12px;font-weight:620;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);padding-top:5px}
.info b{display:block;font-weight:560;font-size:17.5px;line-height:1.4}
.info a:hover{color:var(--accent)}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:34px}
.card{background:var(--card);border-radius:26px;padding:40px 38px 34px;box-shadow:0 0 0 1px var(--rule)}
.card h3{font-size:36px}
.card label{display:block;margin-top:24px;font-size:12px;font-weight:620;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.card input,.card textarea{display:block;width:100%;margin-top:9px;padding:15px 17px;border:1.5px solid var(--rule);border-radius:14px;background:var(--paper);font-size:16.5px;letter-spacing:0;text-transform:none;color:var(--ink);outline:none;resize:vertical}
.card input:focus,.card textarea:focus{border-color:var(--accent)}
.card .btn{width:100%;margin-top:26px}
.card .note{margin-top:14px;font-size:13.5px;color:var(--muted);text-align:center}
.map{margin-top:96px;height:400px;background:var(--tint)}
.map iframe{width:100%;height:100%;border:0;display:block;filter:saturate(.82)}
.visit.nomap{padding-bottom:108px}

footer{background:var(--dark);color:var(--on-muted);font-size:14.5px}
footer .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:14px 36px;padding-top:44px;padding-bottom:44px}
footer .logo{color:var(--on);font-size:25px}
footer .logo svg{color:var(--gold);height:19px}
footer span:last-of-type{margin-left:auto}
footer .by{border-bottom:1px solid var(--on-rule)}
footer .credit{flex-basis:100%;font-size:12.5px;line-height:1.5;opacity:.72}

.dock{display:none}
@media (max-width:980px){
  .top nav{display:none}.top .tel{margin-left:auto}
  .hero .grid{grid-template-columns:minmax(0,1fr) minmax(0,.8fr);gap:44px}
  .seal{left:-34px;width:136px;height:136px}.seal b{font-size:38px}
  .list{column-gap:44px}
  .about .wrap,.visit .wrap{grid-template-columns:minmax(0,1fr);gap:56px}
  .menu .head{grid-template-columns:minmax(0,1fr);gap:22px}.menu .head p{justify-self:start}
}
@media (max-width:760px){
  body{font-size:16px;padding-bottom:calc(74px + env(safe-area-inset-bottom))}
  .top{height:70px;gap:14px}.logo{font-size:25px;gap:10px}.logo svg{height:18px}
  .top .tel{height:40px;padding:0 15px;font-size:14px}
  .hero .grid{grid-template-columns:minmax(0,1fr);gap:0;padding-top:6px;padding-bottom:56px}
  .hero .text{display:contents}
  .hero .kick{order:1}
  .hero h1{order:2;margin-top:16px;font-size:clamp(40px,11.6vw,54px)}
  .frame{order:3;justify-self:center;max-width:none;width:calc(100% - 28px);margin:36px 14px 0}
  .frame .shot{aspect-ratio:4/4.6}
  .frame .letter{font-size:170px}
  .seal{left:auto;right:-6px;bottom:26px;width:122px;height:122px;padding:10px;box-shadow:0 0 0 6px var(--paper)}
  .seal b{font-size:34px}.seal b .star{width:15px;height:15px}.seal small{font-size:10px}
  .hero .sub{order:4;margin-top:40px;font-size:17.5px}
  .hero .cta{order:5;margin-top:28px}.hero .cta .btn{flex:1 1 100%}
  .hero .hours{order:6}
  .strip div{justify-content:flex-start;height:60px;font-size:21px;gap:20px;padding-left:22px}
  .facts .wrap{grid-auto-flow:row}
  .facts .item{padding:20px 0}.facts .item+.item{padding-left:0;border-left:0;border-top:1px solid var(--rule)}
  .menu{padding:72px 0 68px}
  .list{grid-template-columns:minmax(0,1fr);margin-top:40px}
  .dish{grid-template-columns:44px minmax(0,1fr);padding:24px 0}.dish h3{font-size:27px}
  .about .wrap{padding-top:72px;padding-bottom:72px}
  .about .pic{margin:14px}
  .stats{grid-template-columns:auto minmax(0,1fr);gap:18px 32px}.stats b{font-size:42px}.stats a{grid-column:1/-1;justify-self:start}
  .steps .wrap{padding-top:64px;padding-bottom:68px}
  .steps ol{grid-auto-flow:row;gap:34px}
  .band{padding:72px 0}.band figure{margin-bottom:44px}.band figure img{aspect-ratio:16/10}
  .visit{padding-top:72px}.visit.nomap{padding-bottom:72px}
  .info div{grid-template-columns:minmax(0,1fr);gap:2px}
  .acts .btn{flex:1 1 100%}
  .card{padding:30px 22px 26px;border-radius:22px}.card h3{font-size:31px}
  .map{margin-top:64px;height:320px}
  footer .wrap{flex-direction:column;align-items:flex-start;gap:12px}footer span:last-of-type{margin-left:0}
  .dock{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:30;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:color-mix(in oklab,var(--paper) 92%,transparent);backdrop-filter:blur(12px);border-top:1px solid var(--rule)}
  .dock .btn{height:52px;padding:0 12px;font-size:16px}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
${safeCss(css)}
</style>
</head>
<body>
${ribbon(c, T)}
<header class="wrap top" id="top">
  <a class="logo" href="#top">${logo}</a>
  <nav>${c.services.length ? `<a href="#menu">${h(ui.nav[0])}</a>` : ''}<a href="#about">${h(ui.nav[1])}</a><a href="#visit">${h(ui.nav[2])}</a></nav>
  ${c.phone ? `<a class="tel" href="${c.phone.href}">${h(c.phone.text)}</a>` : ''}
</header>

<section class="hero"><div class="wrap grid">
  <div class="text">
    <div class="kick">${star}${h(c.eyebrow)}</div>
    <h1>${two(c.hero.title)}</h1>
    <p class="sub">${h(c.hero.sub)}</p>
    <div class="cta">
      <a class="btn btn-acc" href="${call}">${h(ui.cta)}</a>
      ${msgUrl ? `<a class="btn btn-line" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${h(T('writeIn', { app: msgName }))}</a>` : ''}
    </div>
    ${c.hours ? `<div class="hours">${ic('clock')}${h(c.hours)}</div>` : ''}
  </div>
  <div class="frame">
    <div class="shot">${arch ? `<img src="${h(arch)}" alt="" fetchpriority="high">` : `<div class="letter">${h(c.mark)}</div>`}</div>
    ${c.rating ? `<div class="seal"><b>${h(c.rating.value)}${star}</b><small>${h(c.rating.countText)}</small></div>` : ''}
  </div>
</div></section>

${c.services.length > 2 ? `<section class="strip"><div>
  ${c.services.map(v => `<span>${h(v.title)}</span>`).join(`\n  ${star}\n  `)}
</div></section>` : ''}

${facts.length ? `<section class="facts"><div class="wrap">
  ${facts.map(([s, t]) => `<div class="item"><small>${h(s)}</small><b>${h(t)}</b></div>`).join('\n  ')}
</div></section>` : ''}

${c.services.length ? `<section class="menu" id="menu"><div class="wrap">
  <div class="head">
    <div><span class="kick">${star}${h(ui.servicesLabel)}</span><h2>${two(ui.servicesTitle)}</h2></div>
    ${ui.servicesNote ? `<p>${h(ui.servicesNote)}</p>` : ''}
  </div>
  <div class="list">
    ${c.services.map((v, i) => `<article class="dish"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${h(v.title)}${v.tag ? `<span class="tag">${h(v.tag)}</span>` : ''}</h3>${v.text ? `<p>${h(v.text)}</p>` : ''}</article>`).join('\n    ')}
  </div>
  <div class="more"><a class="btn btn-line" href="${msgUrl ? h(msgUrl) : call}"${msgUrl ? ' target="_blank" rel="noopener"' : ''}>${h(ui.servicesCta)}${ic('arrow')}</a></div>
</div></section>` : ''}

<section class="about${wide ? '' : ' solo'}" id="about"><div class="wrap">
  ${wide ? `<div class="pic"><img src="${h(wide)}" alt="" loading="lazy"></div>` : ''}
  <div>
    <span class="kick">${star}${h(T('aboutLabel'))}</span>
    <h2>${h(c.brand)}${c.inCity ? ` <em>${h(c.inCity)}</em>` : ''}</h2>
    ${about.map(p => `<p>${h(p)}</p>`).join('\n    ')}
    ${c.rating ? `<div class="stats"><div><b>${h(c.rating.value)}</b><span>${h(c.rating.ratingLabel || '')}</span></div><div><b>${h(c.rating.count)}</b><span>${h(c.rating.label || '')}</span></div>${c.rating.url ? `<a href="${h(c.rating.url)}" target="_blank" rel="noopener">${h(T('readReviews'))}${ic('arrow')}</a>` : ''}</div>` : ''}
  </div>
</div></section>

${c.steps.length ? `<section class="steps"><div class="wrap">
  <span class="kick">${star}${h(T('howLabel'))}</span>
  <ol>
    ${c.steps.map((s, i) => `<li><i>${i + 1}</i><h3>${h(s.title)}</h3><p>${h(s.text)}</p></li>`).join('\n    ')}
  </ol>
</div></section>` : ''}

${c.band ? `<section class="band${ui.bandTitle ? '' : ' solo'}"><div class="wrap">
  ${img.band ? `<figure><img src="${h(img.band)}" alt="" loading="lazy"></figure>` : ''}
  <div class="in">
    ${ui.bandLabel ? `<span class="kick">${star}${h(ui.bandLabel)}</span>` : ''}
    ${ui.bandTitle ? `<h2>${h(ui.bandTitle)}</h2>` : ''}
    <p class="quote">${h(c.band)}</p>
    <a class="btn btn-acc" href="${call}">${h(ui.bandCta)}</a>
  </div>
</div></section>` : ''}

<section class="visit${map ? '' : ' nomap'}" id="visit"><div class="wrap">
  <div>
    <span class="kick">${star}${h(ui.visitLabel)}</span>
    <h2>${h(ui.visitTitle)}</h2>
    <p class="lead">${h(ui.visitText)}</p>
    <div class="info">
      ${c.address ? `<div><small>${h(T('address'))}</small><b>${h(place)}</b></div>` : ''}
      ${c.phones.length ? `<div><small>${h(T('phone'))}</small><span>${c.phones.slice(0, 2).map(p => `<b><a href="${p.href}">${h(p.text)}</a></b>`).join('')}</span></div>` : ''}
      ${c.hours ? `<div><small>${h(T('hours'))}</small><b>${h(c.hours)}</b></div>` : ''}
      ${c.wa || c.tg || c.vk ? `<div><small>${h(T('messengers'))}</small><b>${[c.wa && `<a href="${h(c.wa.url)}" target="_blank" rel="noopener">WhatsApp</a>`, c.tg && `<a href="${h(c.tg)}" target="_blank" rel="noopener">Telegram</a>`, c.vk && `<a href="${h(c.vk)}" target="_blank" rel="noopener">${h(T('vk'))}</a>`].filter(Boolean).join(' · ')}</b></div>` : ''}
    </div>
    <div class="acts">
      ${c.phone ? `<a class="btn btn-acc" href="${c.phone.href}">${ic('phone')}${h(T('call'))}</a>` : ''}
      ${msgUrl ? `<a class="btn btn-line" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${msgName}</a>` : ''}
    </div>
  </div>
  <form class="card" id="form" data-wa="${c.wa ? c.wa.num : ''}" data-tel="${c.phone ? c.phone.href : ''}">
    <h3>${h(c.form.title)}</h3>
    <label>${h(T('formName'))}<input name="name" autocomplete="name" placeholder="${h(T('formNamePh'))}"></label>
    <label>${h(T('formWish'))}<textarea name="task" rows="4" placeholder="${h(c.form.hint)}" required></textarea></label>
    <button class="btn btn-acc">${c.wa ? `${ic('wa')}${h(T('sendIn', { app: 'WhatsApp' }))}` : `${ic('phone')}${h(T('call'))}`}</button>
    <div class="note">${c.wa ? h(T('formNoteApp', { app: 'WhatsApp' })) : h(T('formNotePhone'))}</div>
  </form>
</div>
${map ? `<div class="map"><iframe src="${map}" loading="lazy" title="${h(T('map'))}" allowfullscreen></iframe></div>` : ''}
</section>

<footer><div class="wrap">
  <a class="logo" href="#top">${logo}</a>
  <span>${h([c.descriptor, c.city, c.phone?.text].filter(Boolean).join(' · '))}</span>
  <span>© ${new Date().getFullYear()} ${h(c.brand)}${c.footer?.name ? ' · ' + footerBy(c, T) : ''}</span>
  ${c.credits ? `<div class="credit">${h(c.credits)}</div>` : ''}
</div></footer>

<div class="dock">
  ${c.phone ? `<a class="btn btn-line" href="${c.phone.href}">${ic('phone')}${h(T('call'))}</a>` : ''}
  ${msgUrl ? `<a class="btn btn-acc" href="${h(msgUrl)}" target="_blank" rel="noopener">${ic(c.wa ? 'wa' : 'tg')}${msgName}</a>` : ''}
</div>

<script>
${formJs(T)}
</script>
</body>
</html>
`;
}
