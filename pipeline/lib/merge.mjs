// Склейка одной и той же компании из Яндекса и 2ГИС.
export const phoneKey = p => { const d = String(p).replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
const STOP = /\b(ооо|ип|зао|ао|оао|компания|сервис|служба|центр|студия|салон|магазин|фирма|группа)\b/g;
export const nameKey = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[«»"'`.,()!?\-–—/\\|]/g, ' ').replace(STOP, ' ').replace(/\s+/g, ' ').trim();
const dist = (a, b) => {                        // метры
  if ([a.lat, a.lon, b.lat, b.lon].some(v => typeof v !== 'number')) return Infinity;
  const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos((a.lat + b.lat) * k / 2), y = (b.lat - a.lat) * k;
  return Math.hypot(x, y) * 6_371_000;
};
// Названия совпадают, если слова одного целиком входят в другое («Сантехник Север» и «Север, сантехник»).
const similar = (a, b) => {
  if (!a || !b) return false;
  const A = new Set(a.split(' ')), B = new Set(b.split(' '));
  const [small, big] = A.size <= B.size ? [A, B] : [B, A];
  return [...small].every(w => big.has(w)) && [...small].join('').length >= 4;
};

export function same(a, b) {
  const pa = new Set(a.phones.map(phoneKey).filter(Boolean));
  const phone = b.phones.some(p => pa.has(phoneKey(p)));
  const name = similar(nameKey(a.name), nameKey(b.name));
  const d = dist(a, b);
  return (phone && (name || d < 300)) || (name && d < 150);
}

const uniq = a => [...new Set(a.filter(Boolean))];

// Группы одной компании. Отдельно от toLead: между ними дочитываются контакты 2ГИС.
export function group(records) {
  const out = [];
  for (const r of records) {
    const hit = out.find(o => !o.sources[r.source] && o.parts.some(p => same(p, r)));
    if (hit) { hit.parts.push(r); hit.sources[r.source] = r.id; }
    else out.push({ parts: [r], sources: { [r.source]: r.id } });
  }
  return out;
}
export const merge = records => group(records).map(toLead);

export function toLead({ parts, sources }) {
    const pick = f => parts.map(p => p[f]).find(v => v != null && v !== '');
    const g = parts.find(p => p.source === 'gis2');
    return {
      name: pick('name'), address: pick('address'), city: pick('city'), lat: pick('lat'), lon: pick('lon'),
      phones: uniq(parts.flatMap(p => p.phones)), phoneLocal: Object.assign({}, ...parts.map(p => p.phoneLocal || {})), emails: uniq(parts.flatMap(p => p.emails || [])),
      urls: uniq(parts.flatMap(p => p.urls)), categories: uniq(parts.flatMap(p => p.categories)),
      reviewCount: g?.reviewCount ?? pick('reviewCount') ?? null, rating: g?.rating ?? pick('rating') ?? null,
      branchCount: g?.branchCount ?? null, photo: pick('photo') ?? null, photoCount: Math.max(0, ...parts.map(p => p.photoCount || 0)), closed: pick('closed') ?? null, hours: pick('hours') ?? '',
      // Видели ли мы контакты карточки. Без них отсутствие ссылки ничего не значит.
      linksKnown: parts.some(p => p.hasContacts),
      sources, cards: parts.map(p => p.cardUrl),
    };
}
