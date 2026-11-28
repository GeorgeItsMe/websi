function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[m])}
export function renderGeorgian(city){const c=esc(String(city??"").trim()||"Москва");return{html:`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Тбилисо — грузинская кухня, ${c}</title>
<meta name="description" content="Тбилисо — ресторан грузинской кухни в городе ${c}: хинкали, хачапури и тёплые встречи за одним столом. Ежедневно 12:00–23:00.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{
  --espresso:#16100d;--wood:#211712;--wood-2:#2c1f18;--cream:#f4ede3;--paper:#fbf7f1;
  --pom:#a5263a;--pom-2:#c23a4e;--gold:#d6a75c;--ink:#1b1310;--muted:#6e5f56;--line:rgba(27,19,16,.12);
  --font:"Montserrat",system-ui,-apple-system,"Segoe UI",sans-serif;
}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:var(--font);color:var(--ink);background:var(--cream);font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
.wrap{width:min(1180px,100% - 96px);margin:0 auto}
h1,h2,h3{font-weight:600;letter-spacing:-.015em;line-height:1.1}
h2{font-size:clamp(32px,3.6vw,46px)}
.eyebrow{display:block;font-size:15px;font-weight:500;color:var(--pom);margin-bottom:16px}
.on-dark .eyebrow{color:var(--gold)}
.btn{display:inline-flex;align-items:center;justify-content:center;height:58px;padding:0 34px;border-radius:7px;font-weight:600;font-size:17px;white-space:nowrap}
.btn-light{background:#fff;color:var(--ink)}
.btn-dark{background:var(--ink);color:#fff}
.btn-line{border:1.5px solid rgba(255,255,255,.55);color:#fff}

/* hero: matches the brand mock-up */
.hero{position:relative;min-height:100vh;color:#fff;background:#1a110d;overflow:hidden;display:flex;flex-direction:column}
.hero picture,.hero picture img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right center}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,12,9,.78) 0%,rgba(22,12,9,.45) 34%,rgba(22,12,9,0) 58%)}
.top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:58px 0 0}
.logo{display:inline-flex;align-items:center;gap:16px;font-size:34px;font-weight:500;letter-spacing:-.01em;color:#fff;text-shadow:0 1px 14px rgba(0,0,0,.55)}
.hero .kick,.hero h1,.hero p,.hero .hours{text-shadow:0 1px 18px rgba(0,0,0,.35)}
.logo svg{width:78px;height:30px;flex:none}
.top nav{display:flex;gap:34px;font-size:15px;font-weight:500;color:rgba(255,255,255,.82)}
.hero .main{position:relative;z-index:2;flex:1;display:flex;flex-direction:column}
.hero .body{margin:auto 0;padding:56px 0 90px;max-width:640px}
.hero .kick{font-size:27px;font-weight:500;letter-spacing:.01em;color:rgba(255,255,255,.92)}
.hero h1{font-size:clamp(52px,5.6vw,76px);line-height:1.08;font-weight:600;letter-spacing:-.02em;margin:26px 0 24px}
.hero p{font-size:19px;color:rgba(255,255,255,.88)}
.hero .btn{margin-top:42px;height:66px;padding:0 38px;font-size:21px}
.hero .hours{margin-top:30px;font-size:20px;color:rgba(255,255,255,.88)}

/* strip */
.strip{background:var(--wood);color:#efe3d6;border-top:1px solid rgba(214,167,92,.18)}
.strip .wrap{display:grid;grid-template-columns:repeat(3,1fr)}
.strip .item{display:flex;gap:18px;align-items:center;padding:34px 26px;border-right:1px solid rgba(255,255,255,.08)}
.strip .item:first-child{padding-left:0}.strip .item:last-child{border-right:0}
.strip svg{flex:none;width:38px;height:38px;color:var(--gold)}
.strip b{display:block;font-size:17px;font-weight:600;color:#fff}
.strip span span{font-size:14px;opacity:.72}

/* menu */
.menu{padding:120px 0 110px;background:var(--cream)}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:40px;margin-bottom:56px}
.head p{max-width:420px;color:var(--muted);font-size:16px}
.dishes{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}
.dish{background:var(--paper);border-radius:14px;overflow:hidden;box-shadow:0 1px 0 var(--line),0 26px 50px -36px rgba(40,20,12,.55);display:flex;flex-direction:column}
.dish figure{position:relative;aspect-ratio:4/3;overflow:hidden}
.dish img{width:100%;height:100%;object-fit:cover}
.tag{position:absolute;left:14px;top:14px;background:var(--pom);color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px}
.dish .body{padding:22px 24px 26px;display:flex;flex-direction:column;gap:8px}
.dish h3{font-size:20px;display:flex;justify-content:space-between;gap:14px;align-items:baseline}
.dish h3 span{font-size:17px;font-weight:700;color:var(--pom);white-space:nowrap}
.dish p{color:var(--muted);font-size:14.5px;line-height:1.55}
.menu .more{margin-top:48px;display:flex;justify-content:center}

/* about */
.about{background:var(--espresso);color:#efe3d6;padding:120px 0}
.about .wrap{display:grid;grid-template-columns:1fr 1fr;gap:80px;align-items:center}
.about .pics{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;align-items:end}
.about .pics img{border-radius:14px;object-fit:cover;width:100%}
.about .pics img:first-child{aspect-ratio:3/4}
.about .pics img:last-child{aspect-ratio:1;margin-bottom:40px}
.about h2{color:#fff;margin-bottom:22px}
.about p{font-size:17px;color:rgba(239,227,214,.8);margin-bottom:16px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:34px;padding-top:30px;border-top:1px solid rgba(255,255,255,.12)}
.stats b{display:block;font-size:40px;font-weight:600;color:#fff;line-height:1}
.stats span{font-size:13px;color:rgba(239,227,214,.65)}

/* supra */
.supra{position:relative;color:#fff;padding:130px 0;overflow:hidden;background:#1a110d}
.supra img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.supra:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,12,9,.9),rgba(22,12,9,.55))}
.supra .wrap{position:relative;z-index:2}
.supra .in{max-width:600px}
.supra h2{font-size:clamp(36px,4.4vw,56px);margin-bottom:18px}
.supra p{font-size:18px;color:rgba(255,255,255,.85);margin-bottom:34px}

/* reviews */
.reviews{padding:120px 0;background:var(--cream)}
.rgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.review{background:var(--paper);border-radius:14px;padding:32px 30px;box-shadow:0 1px 0 var(--line)}
.stars{color:var(--gold);letter-spacing:2px;font-size:15px}
.review p{font-size:17px;line-height:1.55;margin:14px 0 24px;font-weight:500}
.who{display:flex;align-items:center;gap:12px;font-size:14px;color:var(--muted)}
.ava{width:40px;height:40px;border-radius:50%;background:var(--pom);color:#fff;display:grid;place-items:center;font-weight:600}
.who b{display:block;color:var(--ink);font-weight:600}

/* visit */
.visit{background:var(--wood);color:#efe3d6;padding:110px 0}
.visit .wrap{display:grid;grid-template-columns:1.1fr 1fr;gap:70px;align-items:start}
.visit h2{color:#fff;margin-bottom:20px}
.visit p{color:rgba(239,227,214,.8);font-size:17px}
.info{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:36px 0 40px}
.info small{display:block;font-size:13px;color:var(--gold);margin-bottom:4px;font-weight:500}
.info b{font-size:18px;color:#fff;font-weight:600}
.hours-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:34px}
.hours-card h3{font-size:24px;color:#fff;margin-bottom:6px}
.hours-card .big{font-size:clamp(24px,2.4vw,30px);font-weight:600;color:#fff;margin:10px 0 8px;white-space:nowrap}
.hours-card li{list-style:none;display:flex;justify-content:space-between;padding:13px 0;border-bottom:1px solid rgba(255,255,255,.08);font-size:15px;color:rgba(239,227,214,.85)}
.hours-card li:last-child{border:0}
.map{margin-top:22px;height:140px;border-radius:12px;background:#3a2a22 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='140'%3E%3Cg fill='none' stroke='%23d6a75c' stroke-opacity='.2' stroke-width='2'%3E%3Cpath d='M0 38h300M0 96h300M64 0v140M176 0v140M246 0v140M0 132L300 8'/%3E%3C/g%3E%3Cpath d='M176 64a14 14 0 1 0-28 0c0 12 14 26 14 26s14-14 14-26z' fill='%23c23a4e'/%3E%3Ccircle cx='162' cy='64' r='5' fill='%23fff'/%3E%3C/svg%3E") center/cover;display:flex;align-items:flex-end;padding:12px 16px;font-size:13px;color:rgba(239,227,214,.8)}
footer{background:var(--espresso);color:rgba(239,227,214,.6);padding:34px 0 30px;font-size:13px}
footer .wrap{display:flex;justify-content:space-between;gap:20px;align-items:center;flex-wrap:wrap}
footer .logo{font-size:22px}
footer .logo svg{width:52px;height:20px}
footer .credit{width:100%;font-size:11px;opacity:.55;line-height:1.5;margin-top:10px}

@media (max-width:760px){
  .wrap{width:calc(100% - 48px)}
  .hero picture img{object-position:center top}
  .hero:after{background:linear-gradient(0deg,rgba(22,12,9,.92) 0%,rgba(22,12,9,.7) 36%,rgba(22,12,9,0) 62%)}
  .top{padding-top:30px}
  .top nav{display:none}
  .logo{font-size:26px;gap:12px}
  .logo svg{width:58px;height:22px}
  .hero .body{margin:auto 0 0;padding:0 0 40px}
  .hero .kick{font-size:19px}
  .hero h1{font-size:40px;margin:12px 0 14px}
  .hero p{font-size:17px}
  .hero .btn{margin-top:26px;height:56px;font-size:18px;padding:0 28px}
  .hero .hours{margin-top:18px;font-size:16px}
  .strip .wrap{grid-template-columns:1fr}
  .strip .item{padding:20px 0;border-right:0;border-bottom:1px solid rgba(255,255,255,.08)}
  .menu,.about,.reviews,.visit{padding:76px 0}
  .head{display:block;margin-bottom:36px}.head p{margin-top:14px}
  .dishes,.rgrid{grid-template-columns:1fr;gap:18px}
  .about .wrap,.visit .wrap{grid-template-columns:1fr;gap:48px}
  .stats b{font-size:30px}
  .info{grid-template-columns:1fr}
  .supra{padding:84px 0}
}
</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="peaks" viewBox="0 0 78 30"><path d="M2 28 L24 5 L36 17 L46 8 L76 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M17 12.5 L24 5 L30 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></symbol>
</svg>

<section class="hero">
  <picture>
    <source media="(max-width:760px)" srcset="/landing/georgian/hero-mobile.jpg">
    <img src="/landing/georgian/hero-desktop.jpg" alt="Хинкали, хачапури по-аджарски, кувшин и бокал вина на деревянном столе">
  </picture>
  <div class="wrap top">
    <a class="logo" href="#"><svg><use href="#peaks"/></svg>Тбилисо</a>
  </div>
  <div class="wrap main">
    <div class="body">
      <div class="kick">Грузинская кухня</div>
      <h1>Грузия ближе,<br>чем кажется.</h1>
      <p>Хинкали, хачапури и тёплые встречи за одним столом.</p>
      <a class="btn btn-light" href="#visit">Забронировать стол</a>
      <div class="hours">Ежедневно 12:00–23:00</div>
    </div>
  </div>
</section>

<section class="strip">
  <div class="wrap">
    <div class="item"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 26c0-8 5-13 12-13s12 5 12 13c-3 3-7 4-12 4s-9-1-12-4z"/><path d="M20 13V8m-3 1 3-1 3 1"/></svg><span><b>Хинкали ручной лепки</b><span>Не меньше 19 складочек — проверяем</span></span></div>
    <div class="item"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20 6c4 6 8 9 8 15a8 8 0 0 1-16 0c0-6 4-9 8-15z"/><path d="M20 30v4M14 34h12"/></svg><span><b>Мангал на виноградной лозе</b><span>Мцвади и люля — с огня к столу</span></span></div>
    <div class="item"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 6h12l-1 11a5 5 0 0 1-10 0z"/><path d="M20 22v10M14 33h12"/></svg><span><b>40 вин из Грузии</b><span>Саперави, Киндзмараули, вина в квеври</span></span></div>
  </div>
</section>

<section class="menu" id="menu">
  <div class="wrap">
    <div class="head">
      <div><span class="eyebrow">Меню</span><h2>То, за чем к нам<br>возвращаются</h2></div>
      <p>Шесть блюд, с которых стоит начать знакомство с грузинской кухней. Остальное расскажет официант — и обязательно подберёт вино.</p>
    </div>
    <div class="dishes">
      <article class="dish"><figure><img src="/landing/georgian/khinkali.jpg" alt="Хинкали"><span class="tag">Хит</span></figure><div class="body"><h3>Хинкали <span>110 ₽ / шт</span></h3><p>Говядина со свининой, зелень и крепкий бульон внутри. Едим руками, хвостик оставляем на тарелке.</p></div></article>
      <article class="dish"><figure><img src="/landing/georgian/khachapuri.jpg" alt="Хачапури по-аджарски"><span class="tag">Из тандыра</span></figure><div class="body"><h3>Хачапури по-аджарски <span>690 ₽</span></h3><p>Лодочка из хрустящего теста, сулугуни, имеретинский сыр, сливочное масло и желток.</p></div></article>
      <article class="dish"><figure><img src="/landing/georgian/mtsvadi.jpg" alt="Мцвади на углях"></figure><div class="body"><h3>Мцвади из телятины <span>890 ₽</span></h3><p>Маринуем в гранате и луке, жарим на углях виноградной лозы, подаём с ткемали.</p></div></article>
      <article class="dish"><figure><img src="/landing/georgian/badrijani.jpg" alt="Бадриджани с орехами"><span class="tag">Без мяса</span></figure><div class="body"><h3>Бадриджани <span>490 ₽</span></h3><p>Рулетики из печёных баклажанов с ореховой пастой, чесноком и зёрнами граната.</p></div></article>
      <article class="dish"><figure><img src="/landing/georgian/chashushuli.jpg" alt="Чашушули"></figure><div class="body"><h3>Чашушули <span>790 ₽</span></h3><p>Острое рагу из телятины с томатами и кинзой в глиняной кеци. Лучше всего — с горячим шоти.</p></div></article>
      <article class="dish"><figure><img src="/landing/georgian/ketsi.jpg" alt="Грибы на кеци"></figure><div class="body"><h3>Грибы на кеци <span>590 ₽</span></h3><p>Шампиньоны с сулугуни и сливочным маслом, запечённые в раскалённой глиняной сковороде.</p></div></article>
    </div>
    <div class="more"><a class="btn btn-dark" href="#visit">Всё меню и винная карта</a></div>
  </div>
</section>

<section class="about on-dark" id="about">
  <div class="wrap">
    <div class="pics"><img src="/landing/georgian/churchkhela.jpg" alt="Чурчхела на базаре в Тбилиси"><img src="/landing/georgian/khinkali.jpg" alt=""></div>
    <div>
      <span class="eyebrow">О нас</span>
      <h2>Грузинское гостеприимство в&nbsp;городе ${c}</h2>
      <p>«Тбилисо» открыла семья Беридзе: бабушка Нино привезла рецепты из Телави, а внуки построили вокруг них ресторан. На кухне — повара из Тбилиси и Кутаиси, специи и сыры мы возим из Грузии сами.</p>
      <p>Здесь отмечают дни рождения, знакомят родителей и просто приходят за хинкали после работы. Если вы у нас впервые — скажите официанту, он соберёт стол как для гостя из Тбилиси.</p>
      <div class="stats"><div><b>12</b><span>лет готовим для гостей</span></div><div><b>40</b><span>грузинских вин</span></div><div><b>1 500</b><span>хинкали в день</span></div></div>
    </div>
  </div>
</section>

<section class="supra" id="supra">
  <img src="/landing/georgian/supra.jpg" alt="">
  <div class="wrap"><div class="in">
    <span class="eyebrow" style="color:var(--gold)">Банкеты</span>
    <h2>Супра на 10–60 гостей</h2>
    <p>Дни рождения, свадьбы и корпоративы с тамадой, живой музыкой и столом, который не помещается на фото. Меню соберём под ваш бюджет — от 3 500 ₽ на гостя.</p>
    <a class="btn btn-light" href="#visit">Обсудить банкет</a>
  </div></div>
</section>

<section class="reviews">
  <div class="wrap">
    <div class="head"><div><span class="eyebrow">Отзывы</span><h2>Гости говорят «мадлоба»</h2></div><p>4,9 из 5 по 312 отзывам на Яндекс Картах, 2ГИС и в Google.</p></div>
    <div class="rgrid">
      <div class="review"><span class="stars">★★★★★</span><p>Лучшие хинкали в городе — сочные, с правильным бульоном. Официант подсказал вино, и вечер удался на все сто.</p><div class="who"><span class="ava">А</span><span><b>Анна</b>Google</span></div></div>
      <div class="review"><span class="stars">★★★★★</span><p>Отмечали юбилей папы на 25 человек. Тамада, музыка, стол ломился — гости до сих пор вспоминают.</p><div class="who"><span class="ava">Д</span><span><b>Дмитрий</b>Яндекс Карты</span></div></div>
      <div class="review"><span class="stars">★★★★★</span><p>Хачапури по-аджарски как в Батуми. Хожу сюда обедать уже второй год — ни разу не разочаровалась.</p><div class="who"><span class="ava">М</span><span><b>Мария</b>2ГИС</span></div></div>
    </div>
  </div>
</section>

<section class="visit on-dark" id="visit">
  <div class="wrap">
    <div>
      <span class="eyebrow">Ждём в гости</span>
      <h2>Забронируйте стол — и&nbsp;приходите голодными</h2>
      <p>Позвоните или напишите в WhatsApp: подберём стол у окна, приготовим детский стульчик и предупредим кухню, если вы празднуете.</p>
      <div class="info">
        <div><small>Адрес</small><b>${c}, ул. Виноградная, 7</b></div>
        <div><small>Телефон</small><b>+7 495 555-01-63</b></div>
        <div><small>Доставка</small><b>Хинкали и хачапури за 50 минут</b></div>
        <div><small>Парковка</small><b>Бесплатно для гостей</b></div>
      </div>
      <a class="btn btn-light" href="tel:+74955550163">Забронировать стол</a>
    </div>
    <div class="hours-card">
      <h3>Часы работы</h3>
      <div class="big">Ежедневно 12:00–23:00</div>
      <ul>
        <li><span>Кухня</span><span>до 22:30</span></li>
        <li><span>Бизнес-ланч, будни</span><span>12:00–16:00</span></li>
        <li><span>Банкеты</span><span>по предварительной записи</span></li>
      </ul>
      <div class="map">${c}, ул. Виноградная, 7 · 5 минут от метро</div>
    </div>
  </div>
</section>

<footer>
  <div class="wrap">
    <a class="logo" href="#"><svg><use href="#peaks"/></svg>Тбилисо</a>
    <span>Грузинская кухня · ${c} · +7 495 555-01-63</span>
    <span>© 2026 «Тбилисо»</span>
    <div class="credit">Фото: Wikimedia Commons — Francesc Fort, Valentina Dyptan, Irma Sharikadze (ირმა შარიქაძე) (CC BY-SA 4.0); Bestalex (CC0); salvagekat, Jon Gudorf Photography (CC BY-SA 2.0); Sergei F (CC BY 2.0); Lessormore (CC BY 4.0).</div>
  </div>
</footer>
</body>
</html>
`,templateId:"georgian-tbiliso",businessName:"Тбилисо"}}
