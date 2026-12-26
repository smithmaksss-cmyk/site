// Расчёт штор. Чистые функции без зависимостей: работают и в браузере, и при сборке, и в тестах.

export const FULLNESS = [1.5, 2, 2.5, 3];
export const MOUNTS = { tape: 'Шторная лента', grommets: 'Люверсы', loops: 'Петли' };

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const round10 = (n) => Math.round(r2(n) / 10) * 10;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Люверсы: чётное число на каждом полотне. */
export function grommetsPerPanel(panelWidthCm, stepCm) {
  const n = Math.max(2, Math.ceil(panelWidthCm / stepCm));
  return n % 2 ? n + 1 : n;
}

/**
 * Одно изделие: тюль или портьеры.
 * part:   { kind: 'tulle'|'portiere', width, height, fullness, mount, panels, weight, lining }
 * fabric: { price, cutMethod: 'height'|'width', rollHeight, rollWidth }
 */
export function calcPart(part, fabric, rates) {
  const panels = part.kind === 'tulle' ? 1 : part.panels || 2;
  const side = rates.sideAllowance ?? 5;
  const vert = rates.heightAllowance ?? 15;
  const bottom = part.width * part.fullness + side * 2 * panels; // ширина по низу, см
  const cutHeight = part.height + vert;

  const base = { panels, bottom: r2(bottom), lines: [], total: null, partial: false, checkRoll: false, manual: false, drops: null };

  let meters;
  if (fabric.cutMethod === 'width') {
    if (!isNum(fabric.rollWidth) || fabric.rollWidth <= 0) return { ...base, manual: true, reason: 'roll' };
    base.drops = Math.ceil(bottom / fabric.rollWidth);
    meters = (base.drops * cutHeight) / 100;
  } else {
    if (isNum(fabric.rollHeight) && cutHeight > fabric.rollHeight) return { ...base, manual: true, reason: 'height' };
    base.checkRoll = !isNum(fabric.rollHeight);
    meters = bottom / 100;
  }
  meters = r2(meters);

  const lines = [];
  const add = (key, label, qty, unit, rate) =>
    lines.push({ key, label, qty: r2(qty), unit, rate: isNum(rate) ? rate : null, sum: isNum(rate) ? r2(qty * rate) : null });

  add('fabric', 'Ткань', meters, 'м', fabric.price);
  add('sew', 'Пошив', meters, 'м', rates.sewPerM);
  if (part.mount === 'grommets') {
    add('mount', 'Люверсы', panels * grommetsPerPanel(bottom / panels, rates.grommetStep || 18), 'шт', rates.grommetPrice);
  } else if (part.mount === 'loops') {
    add('mount', 'Петли', bottom / 100, 'м', rates.loopsPerM);
  } else {
    add('mount', 'Шторная лента', bottom / 100, 'м', rates.tapePerM);
  }
  if (part.kind === 'tulle' && part.weight) add('weight', 'Утяжелитель', bottom / 100, 'м', rates.weightPerM);
  if (part.kind === 'portiere' && part.lining) add('lining', 'Подкладка', meters, 'м', rates.liningPerM);

  const total = lines.reduce((s, l) => s + (l.sum || 0), 0);
  return { ...base, meters, lines, total: round10(total), partial: lines.some((l) => l.sum === null) };
}

/**
 * Окно целиком. win: { product: 'tulle'|'portiere'|'set', width, height, fullness, mount, panels, weight, lining, tulle, portiere }
 * fabrics: { [slug]: fabric }
 */
export function calcWindow(win, fabrics, rates) {
  const kinds = win.product === 'set' ? ['tulle', 'portiere'] : [win.product];
  const parts = kinds.map((kind) => {
    const fabric = fabrics[win[kind]];
    if (!fabric) return { kind, missing: true, manual: true, lines: [], total: null, partial: true };
    return { kind, fabric, ...calcPart({ ...win, kind }, fabric, rates) };
  });
  const manual = parts.some((p) => p.manual);
  return {
    parts,
    manual,
    partial: parts.some((p) => p.partial),
    checkRoll: parts.some((p) => p.checkRoll),
    total: manual ? null : parts.reduce((s, p) => s + p.total, 0),
  };
}

export const rub = (n) => `${Math.round(n).toLocaleString('ru-RU').replace(/\s/g, '\u00A0')}\u00A0₽`;
export const num = (n) => String(r2(n)).replace('.', ',');

export function priceText(res) {
  if (res.manual) return 'Рассчитаем вручную';
  return (res.partial ? 'от ' : '') + rub(res.total);
}

export const LIMITS = { width: [40, 1500], height: [40, 500] };
/** Возвращает текст ошибки или пустую строку. */
export function checkSize(name, value) {
  const [min, max] = LIMITS[name];
  const what = name === 'width' ? 'ширину карниза' : 'высоту шторы';
  if (!isNum(value) || value <= 0) return `Укажите ${what} в сантиметрах`;
  if (value < min || value > max) return `Проверьте ${what}: нужно число от ${min} до ${max} см`;
  return '';
}
