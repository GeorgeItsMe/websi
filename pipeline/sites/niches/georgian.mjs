// Ниша «грузинская кухня»: тексты, блюда и фото. Фактов о конкретном ресторане здесь нет:
// цены, история семьи, число вин и отзывы гостей не выдумываем. Блюда — те, что есть почти в любом
// грузинском ресторане; владелец правит список под своё меню.
// Фото лежат в sites/stock/georgian/ по именам мест. Снимки с Wikimedia Commons, лицензии требуют подписи (credits).
import { PALETTES } from '../niche.mjs';
export default {
  key: 'georgian', kind: 'venue',
  match: /грузин|хинкал|хачапур|georgian|khinkal/i,
  colors: PALETTES.wine,
  logo: '<svg viewBox="0 0 78 30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M2 28 24 5l12 12 10-9 30 20"/><path d="M17 12.5 24 5l6 6"/></svg>',
  what: 'грузинская кухня',
  hero: { title: ['Грузия ближе,', 'чем кажется.'], sub: 'Хинкали, хачапури и тёплые встречи за одним столом.' },
  ui: {
    cta: 'Забронировать стол', nav: ['Меню', 'О нас', 'Как нас найти'],
    servicesLabel: 'Меню', servicesTitle: ['То, за чем сюда', 'возвращаются'],
    servicesNote: 'Блюда, с которых стоит начать знакомство с грузинской кухней. Полное меню — в ресторане.',
    servicesCta: 'Спросить про меню',
    bandLabel: 'Большой компанией', bandTitle: 'Соберём стол на всех', bandCta: 'Обсудить по телефону',
    visitLabel: 'Ждём в гости', visitTitle: 'Забронируйте стол — и приходите голодными',
    visitText: 'Позвоните или напишите: подскажем, когда свободно, и придержим стол к вашему приходу.',
  },
  band: 'День рождения, встреча с друзьями или ужин всей семьёй. Позвоните заранее — подготовим стол к вашему приходу.',
  // [название, описание, готовое фото (не используется: фото берутся из stock), метка]
  services: [
    ['Хинкали', 'Сочная начинка, зелень и крепкий бульон внутри. Едим руками, хвостик оставляем на тарелке.'],
    ['Хачапури по-аджарски', 'Лодочка из теста с сыром, сливочным маслом и желтком.'],
    ['Шашлык', 'Мясо на углях с луком, зеленью и соусом.'],
    ['Бадриджани', 'Рулетики из баклажанов с ореховой пастой, чесноком и зёрнами граната.', '', 'Без мяса'],
    ['Чашушули', 'Острое мясное рагу с томатами и кинзой.'],
    ['Грибы на кеци', 'Шампиньоны с сыром, запечённые в глиняной сковороде.'],
  ],
  aboutText: ['Готовим грузинскую кухню: хинкали, хачапури и другие блюда, за которыми приходят снова.',
    'Приходите вдвоём или большой компанией. Стол лучше забронировать заранее — позвоните, подскажем, когда свободно.'],
  steps: [
    ['Вы звоните или пишете', 'Говорите, когда хотите прийти и сколько вас будет.'],
    ['Бронируем стол', 'Подбираем место и подтверждаем время.'],
    ['Приходите в гости', 'Стол уже ждёт.'],
  ],
  formTitle: 'Забронировать стол',
  formHint: 'Например: в субботу в 19:00, шесть человек',
  // Задания на фото: что изображено. Кадрирование под место на странице добавляет шаблон.
  photoStyle: 'Realistic editorial food photography, natural warm window light, dark rustic wooden table, shallow depth of field, rich but natural colours. No text, no logos, no watermarks, no people.',
  photoPrompts: {
    hero: 'Georgian restaurant table: a plate of khinkali dumplings, Adjarian khachapuri with egg yolk on a wooden board, a clay wine jug, a glass of red wine, half a pomegranate, fresh cilantro.',
    about: 'Churchkhela, strings of nuts in grape juice, in many colours hanging at a market stall, close-up, daylight.',
    about2: 'Hands of a cook pleating khinkali dumplings on a floured wooden board, close-up of hands only.',
    band: 'A long Georgian feast table full of shared dishes: khachapuri, pkhali, grilled meat, herbs, bread, wine jugs, pomegranates, candle light.',
    services: {
      hinkali: 'Five khinkali dumplings on a dark clay plate sprinkled with black pepper, close-up.',
      'hachapuri-po-adzharski': 'Adjarian khachapuri, boat-shaped bread with melted cheese, a raw egg yolk and a piece of butter, on a wooden board, close-up.',
      shashlyk: 'Grilled meat skewers on a plate with sliced raw onion, herbs and a small bowl of plum sauce, close-up.',
      badridzhani: 'Badrijani: rolled fried eggplant slices filled with walnut paste, topped with pomegranate seeds, on a ceramic plate, close-up.',
      chashushuli: 'Chashushuli, a spicy Georgian beef and tomato stew with cilantro, served in a black clay pan, close-up.',
      'griby-na-keci': 'Mushroom caps baked with melted cheese in a hot clay pan, close-up.',
    },
  },
  credits: 'Фото: Wikimedia Commons — Francesc Fort, Valentina Dyptan, Irma Sharikadze (CC BY-SA 4.0); Bestalex (CC0); salvagekat, Jon Gudorf Photography (CC BY-SA 2.0); Sergei F (CC BY 2.0); Lessormore (CC BY 4.0).',
};
