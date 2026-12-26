// Рисунки штор. Это не фото: они показывают примерный цвет и складки, пока фото нет.
let uid = 0;
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))));
  return `rgb(${ch.join(',')})`;
};
const okHex = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? h : '#E9E6E1');

function defs(id, hex, fold, pattern) {
  const h = okHex(hex);
  const light = parseInt(h.slice(1, 3), 16) > 215;
  const d = light ? -0.1 : -0.3;
  let s = `<linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="0" x2="${fold}" y1="0" y2="0" spreadMethod="repeat">
<stop offset="0" stop-color="${shade(h, d)}"/><stop offset=".3" stop-color="${h}"/><stop offset=".52" stop-color="${shade(h, light ? 0.6 : 0.16)}"/><stop offset=".78" stop-color="${h}"/><stop offset="1" stop-color="${shade(h, d)}"/></linearGradient>`;
  const ink = shade(h, light ? -0.2 : 0.3);
  if (pattern === 'полоска') s += `<pattern id="p${id}" width="${fold}" height="10" patternUnits="userSpaceOnUse"><path d="M${fold * 0.45} 0V10M${fold * 0.62} 0V10" stroke="${ink}" stroke-width="${Math.max(0.8, fold * 0.035)}"/></pattern>`;
  if (pattern === 'узор') {
    const w = fold * 2;
    s += `<pattern id="p${id}" width="${w}" height="${w * 1.2}" patternUnits="userSpaceOnUse"><g fill="none" stroke="${ink}" stroke-width="${Math.max(0.8, fold * 0.04)}" stroke-linecap="round"><path d="M${w * 0.25} ${w * 0.5}q${w * 0.1} -${w * 0.2} 0 -${w * 0.38}M${w * 0.27} ${w * 0.34}q${w * 0.12} -.5 ${w * 0.14} -${w * 0.12}M${w * 0.28} ${w * 0.26}q-${w * 0.12} -.5 -${w * 0.14} -${w * 0.12}"/><path d="M${w * 0.75} ${w * 1.1}q-${w * 0.1} -${w * 0.2} 0 -${w * 0.38}M${w * 0.73} ${w * 0.94}q-${w * 0.12} -.5 -${w * 0.14} -${w * 0.12}M${w * 0.72} ${w * 0.86}q${w * 0.12} -.5 ${w * 0.14} -${w * 0.12}"/></g></pattern>`;
  }
  return s;
}

/** Полотно со складками. */
function panel({ x, y, w, h, folds, hex, pattern, opacity = 1 }) {
  const id = `c${++uid}`;
  const f = w / folds;
  let hem = `M0 0H${w}V${h}`;
  for (let i = 0; i < folds; i++) hem += `q${-f / 2} ${Math.min(7, f * 0.35)} ${-f} 0`;
  hem += 'Z';
  return `<g transform="translate(${x} ${y})" opacity="${opacity}"><defs>${defs(id, hex, f, pattern)}</defs><path d="${hem}" fill="url(#g${id})"/>${pattern && pattern !== 'гладкая' ? `<path d="${hem}" fill="url(#p${id})" opacity=".75"/>` : ''}</g>`;
}

/** Ткань крупно, для карточки. */
export function swatch(fabric, { w = 400, h = 300, folds = 7 } = {}) {
  const tulle = fabric.type === 'Тюль';
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="${w}" height="${h}" fill="${tulle ? '#C9D8DF' : okHex(fabric.colorHex)}"/>${panel({ x: -4, y: -4, w: w + 8, h: h + 24, folds, hex: fabric.colorHex, pattern: fabric.pattern, opacity: tulle ? 0.86 : 1 })}</svg>`;
}

/** Окно со шторами в пропорциях клиента. */
export function windowScene({ width = 200, height = 250, fullness = 2, product = 'set', panels = 2, mount = 'tape', tulle, portiere } = {}) {
  const VW = 440, VH = 380, top = 34, pad = 34;
  const k = Math.min((VW - pad * 2) / width, (VH - top - 34) / height);
  const cw = width * k, ch = height * k, x0 = (VW - cw) / 2, bottom = top + ch;
  const long = height > 200;
  const winTop = top + Math.min(30, ch * 0.12), winBot = long ? top + ch * 0.68 : bottom - Math.min(14, ch * 0.08);
  const wx = x0 + cw * 0.14, ww = cw * 0.72, wh = winBot - winTop;
  let s = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Схема окна со шторами"><rect width="${VW}" height="${VH}" fill="#F3E9EA"/>`;
  s += `<rect x="0" y="${bottom + 4}" width="${VW}" height="${Math.max(0, VH - bottom - 4)}" fill="${long ? '#D9C5BC' : '#F3E9EA'}"/>`;
  s += `<rect x="${wx - 6}" y="${winTop - 6}" width="${ww + 12}" height="${wh + 12}" fill="#fff"/><rect x="${wx}" y="${winTop}" width="${ww}" height="${wh}" fill="#BFD6E2"/><path d="M${wx} ${winTop + wh * 0.72}q${ww * 0.25} -${wh * 0.16} ${ww * 0.5} -${wh * 0.03}t${ww * 0.5} -${wh * 0.05}V${winBot}H${wx}Z" fill="#A9C3B4"/>`;
  s += `<path d="M${wx + ww / 2} ${winTop}V${winBot}" stroke="#fff" stroke-width="6"/><rect x="${wx - 14}" y="${winBot + 4}" width="${ww + 28}" height="6" fill="#fff"/>`;
  const foldCm = 26 / fullness;
  const nf = (cm) => Math.max(3, Math.round(cm / foldCm));
  const drop = mount === 'tape' ? 0 : 5;
  if (product !== 'portiere') s += panel({ x: x0, y: top + 2, w: cw, h: ch - 2, folds: nf(width), hex: tulle?.colorHex, pattern: tulle?.pattern, opacity: 0.72 });
  if (product !== 'tulle') {
    const pw = cw * (panels === 1 ? 0.36 : 0.25), o = { y: top + drop - 1, w: pw, h: ch - drop + 1, folds: nf(width * (pw / cw)), hex: portiere?.colorHex, pattern: portiere?.pattern };
    s += panel({ x: x0, ...o });
    if (panels !== 1) s += panel({ x: x0 + cw - pw, ...o });
  }
  s += `<rect x="${x0 - 12}" y="${top - 6}" width="${cw + 24}" height="8" rx="4" fill="#5B2743"/><circle cx="${x0 - 14}" cy="${top - 2}" r="7" fill="#5B2743"/><circle cx="${x0 + cw + 14}" cy="${top - 2}" r="7" fill="#5B2743"/>`;
  s += `<g fill="#2C2230" font-size="14" font-family="Golos Text, sans-serif"><text x="${VW / 2}" y="17" text-anchor="middle">${Math.round(width)} см</text><text x="${Math.min(VW - 8, x0 + cw + 30)}" y="${top + ch / 2}" text-anchor="middle" transform="rotate(90 ${Math.min(VW - 8, x0 + cw + 30)} ${top + ch / 2})" dy="5">${Math.round(height)} см</text></g>`;
  return s + '</svg>';
}

/** Складки «вид сверху» для выбора пышности. */
export function foldIcon(fullness) {
  const n = Math.round(fullness * 3), w = 108 / n, a = 3 + fullness * 5;
  let d = 'M6 24';
  for (let i = 0; i < n; i++) d += `q${w / 2} ${(i % 2 ? 1 : -1) * a} ${w} 0`;
  return `<svg viewBox="0 0 120 48" aria-hidden="true" focusable="false"><path d="M2 4H118" stroke="#B79AA6" stroke-width="3" stroke-linecap="round"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;
}

/** Портьера по краю первого экрана. */
export function drape(hex = '#5B2743', folds = 5) {
  return `<svg viewBox="0 0 200 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">${panel({ x: 0, y: -2, w: 200, h: 596, folds, hex })}</svg>`;
}
