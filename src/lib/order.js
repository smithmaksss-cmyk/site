// Текст заявки. Чистые функции: проверяются тестами.
import { calcWindow, MOUNTS, num, rub, priceText } from './calc.js';

const p2 = (n) => String(n).padStart(2, '0');
export const orderNumber = (d = new Date()) =>
  `${p2(d.getDate())}${p2(d.getMonth() + 1)}${String(d.getFullYear()).slice(2)}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;

const PRODUCT = { tulle: 'Тюль', portiere: 'Портьеры', set: 'Комплект: тюль и портьеры' };
export const productName = (p) => PRODUCT[p];
const fabricLabel = (f) => (f ? `${f.title}${f.sku ? ` (арт. ${f.sku})` : ''}` : 'ткань уточнить');

export function windowDetails(win) {
  const out = [`карниз ${num(win.width)} см, высота ${num(win.height)} см`, `складки ×${num(win.fullness)}`, MOUNTS[win.mount].toLowerCase()];
  if (win.product !== 'tulle') out.push(win.panels === 1 ? 'портьера 1 полотно' : 'портьеры 2 полотна');
  if (win.weight && win.product !== 'portiere') out.push('утяжелитель для тюля');
  if (win.lining && win.product !== 'tulle') out.push('подкладка для портьер');
  return out;
}

/** Итог по корзине: сумма известных цен и признаки «от» и «вручную». */
export function cartTotal(items, fabrics, rates) {
  let total = 0, partial = false, manual = false;
  for (const it of items) {
    if (it.kind === 'window') {
      const r = calcWindow(it, fabrics, rates);
      if (r.manual) manual = true; else total += r.total;
      if (r.partial) partial = true;
    } else if (it.kind === 'cut') {
      const f = fabrics[it.fabric];
      if (f) total += Math.round(f.price * it.meters); else manual = true;
    }
  }
  return { total, partial: partial || manual, manual };
}

export function totalText(t) {
  if (!t.total) return t.manual ? 'рассчитаем вручную' : '0 ₽';
  return (t.partial ? 'от ' : '') + rub(t.total);
}

export function buildOrderText({ number, date, items, form, fabrics, rates, brand }) {
  const L = [`Заявка № ${number}`, `Сайт «${brand}», ${date.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}`, ''];
  let n = 0;
  for (const it of items.filter((i) => i.kind === 'window')) {
    n++;
    const r = calcWindow(it, fabrics, rates);
    L.push(`${n}. ${it.room ? `${it.room}. ` : ''}${productName(it.product)}`);
    L.push(`   ${windowDetails(it).join(', ')}`);
    for (const p of r.parts) L.push(`   ${p.kind === 'tulle' ? 'Тюль' : 'Портьеры'}: ${fabricLabel(p.fabric)}${p.meters ? `, расход ${num(p.meters)} м` : ''}`);
    L.push(`   Цена: ${priceText(r).toLowerCase()}`);
  }
  for (const it of items.filter((i) => i.kind === 'cut')) {
    n++;
    const f = fabrics[it.fabric];
    L.push(`${n}. Ткань на отрез: ${fabricLabel(f)}, ${num(it.meters)} м${f ? `, ${rub(f.price * it.meters)}` : ''}`);
  }
  const samples = items.filter((i) => i.kind === 'sample');
  if (samples.length) {
    n++;
    L.push(`${n}. Бесплатные образцы (${samples.length}):`);
    samples.forEach((s) => L.push(`   ${fabricLabel(fabrics[s.fabric])}`));
  }
  if (items.some((i) => i.kind !== 'sample')) L.push('', `Итого: ${totalText(cartTotal(items, fabrics, rates))}, без доставки`, 'Цена предварительная, до проверки размеров.');
  L.push('', `Имя: ${form.name}`, `Телефон: ${form.phone}`, `Город: ${form.city}`, `Удобная связь: ${form.contact}`);
  if (form.comment) L.push(`Комментарий: ${form.comment}`);
  L.push('Согласие на обработку персональных данных: да');
  return L.join('\n');
}
