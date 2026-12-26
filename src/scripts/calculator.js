import { calcWindow, checkSize, priceText, num, rub } from '../lib/calc.js';
import { addItem } from './cart.js';
import { tone } from './room.js';

const root = document.querySelector('[data-calc]');
const form = root.querySelector('form');
const { fabrics, rates, example } = JSON.parse(root.querySelector('[data-calc-data]').textContent);
const $ = (s) => root.querySelector(s);
const fixed = root.dataset.fixed;
let touched = false;

const q = new URLSearchParams(location.search);
if (!fixed) {
  for (const k of ['tulle', 'portiere']) if (fabrics[q.get(k)]?.kind === k) form.elements[k].value = q.get(k);
  if (['set', 'tulle', 'portiere'].includes(q.get('product'))) form.elements.product.value = q.get('product');
}

function read() {
  const e = form.elements;
  return {
    product: fixed || e.product.value, width: e.width.valueAsNumber, height: e.height.valueAsNumber, fullness: Number(e.fullness.value), mount: e.mount.value,
    panels: Number(e.panels.value), weight: e.weight.checked, lining: e.lining.checked, tulle: e.tulle.value, portiere: e.portiere.value,
  };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function render() {
  const w = read(), has = { tulle: w.product !== 'portiere', portiere: w.product !== 'tulle' };
  root.querySelectorAll('[data-for]').forEach((el) => { el.hidden = !has[el.dataset.for] || (!!fixed && el.classList.contains('field')); });
  const fold = { 1.5: 'лёгкие', 2: 'обычные', 2.5: 'пышные', 3: 'очень пышные' }[w.fullness];
  const sum = [`Складки ${fold}`, { tape: 'шторная лента', grommets: 'люверсы', loops: 'петли' }[w.mount]];
  if (has.portiere && w.panels === 1) sum.push('одна портьера');
  if (has.tulle && w.weight) sum.push('утяжелитель');
  if (has.portiere && w.lining) sum.push('подкладка');
  $('[data-summary]').textContent = sum.join(', ');

  const errW = checkSize('width', w.width), errH = checkSize('height', w.height), err = errW || errH;
  form.elements.width.setAttribute('aria-invalid', !!errW); form.elements.height.setAttribute('aria-invalid', !!errH);
  $('[data-size-err]').hidden = !err; $('[data-size-err]').textContent = err;
  const bar = document.querySelector('[data-barprice]');
  if (err) { $('[data-total]').textContent = 'Проверьте размеры'; if (bar) bar.textContent = 'Проверьте размеры'; $('[data-breakdown]').hidden = true; $('[data-manual]').hidden = true; $('[data-hint]').textContent = ''; return null; }

  const r = calcWindow(w, fabrics, rates);
  const scene = $('[data-scene]');
  for (const k of ['main', 'tulle', 'portiere']) scene.querySelector(`.sc-${k}`).hidden = k !== (w.product === 'set' ? 'main' : w.product);
  scene.querySelectorAll('.room').forEach((n) => n.style.setProperty('--c', tone(fabrics[w.portiere]?.colorHex)));
  $('[data-dw]').textContent = `${num(w.width)} см`; $('[data-dh]').textContent = `${num(w.height)} см`;
  root.querySelectorAll('[data-pick]').forEach((p) => p.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === w[p.dataset.pick])));
  $('[data-total]').textContent = priceText(r);
  if (bar) bar.innerHTML = `${priceText(r)}<small>${touched ? 'ваше окно' : 'окно для примера'}</small>`;
  $('[data-manual]').hidden = !r.manual;
  if (r.manual) {
    const p = r.parts.find((x) => x.manual);
    $('[data-manual]').textContent = p.reason === 'height' ? `Нужен раскрой полотнищами: высоты рулона «${p.fabric.title}» не хватает на такую штору с припусками. Рассчитаем вручную, добавьте окно в заказ.` : 'Размер рулона уточняется. Рассчитаем вручную, добавьте окно в заказ.';
  }
  $('[data-breakdown]').hidden = r.manual;
  $('[data-lines]').innerHTML = r.parts.filter((p) => !p.manual).map((p) =>
    `<li class="h"><span>${p.kind === 'tulle' ? 'Тюль' : 'Портьеры'}</span><span>${rub(p.total)}</span></li>` +
    p.lines.map((l) => `<li><span>${esc(l.label)}, ${num(l.qty)} ${l.unit}${l.rate === null ? '' : ` × ${rub(l.rate)}`}</span><span>${l.sum === null ? 'уточним' : rub(l.sum)}</span></li>`).join('')).join('');
  const notes = [];
  if (r.partial && !r.manual) notes.push('Точную цену назовём, когда уточним строки из расчёта.');
  if (r.checkRoll) notes.push('Высоту рулона проверим.');
  notes.push('Итог подтвердим после проверки размеров.');
  $('[data-hint]').textContent = notes.join(' ');
  return w;
}

form.addEventListener('input', (e) => {
  const s = e.target.dataset.sync;
  if (s) { form.elements[s].value = e.target.value; touched = true; }
  else { const r = form.querySelector(`[data-sync="${e.target.name}"]`); if (r) r.value = e.target.value; } if (['width', 'height'].includes(e.target.name)) touched = true; $('[data-done]').hidden = true; $('[data-asked]').hidden = true; render(); });
form.addEventListener('change', (e) => { if (e.target.name === 'height' && e.target.valueAsNumber > 0) { e.target.value = Math.round(e.target.valueAsNumber / 5) * 5; render(); } });
form.addEventListener('click', (e) => { const b = e.target.closest('[data-pick] button'); if (!b) return; form.elements[b.parentElement.dataset.pick].value = b.dataset.v; $('[data-done]').hidden = true; render(); });
form.addEventListener('submit', (e) => e.preventDefault());

function add() {
  const w = render();
  if (!w) { form.elements.width.getAttribute('aria-invalid') === 'true' ? form.elements.width.focus() : form.elements.height.focus(); return; }
  if (w.product === 'tulle') { delete w.portiere; delete w.lining; } if (w.product === 'portiere') { delete w.tulle; delete w.weight; }
  addItem({ kind: 'window', room: '', ...w });
  $('[data-asked]').hidden = true; $('[data-done]').hidden = false; $('[data-done]').scrollIntoView({ block: 'center' });
}
function tryAdd() {
  if (!touched && form.elements.width.valueAsNumber === example.width && form.elements.height.valueAsNumber === example.height) { $('[data-asked]').hidden = false; $('[data-asked]').scrollIntoView({ block: 'center' }); return; }
  add();
}
$('[data-add]').addEventListener('click', tryAdd);
document.querySelector('[data-baradd]')?.addEventListener('click', tryAdd);
$('[data-yes]').addEventListener('click', () => { touched = true; add(); });
$('[data-no]').addEventListener('click', () => { $('[data-asked]').hidden = true; form.elements.width.focus(); form.elements.width.select(); });
render();
