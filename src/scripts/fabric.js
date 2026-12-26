import { addItem } from './cart.js';
import { rub, num } from '../lib/calc.js';
const form = document.getElementById('cut'), input = document.getElementById('meters'), msg = document.getElementById('cutmsg');
const val = () => Math.round(input.valueAsNumber * 10) / 10;
input.addEventListener('input', () => { const v = val(); document.getElementById('cutsum').textContent = v > 0 ? ` ${rub(v * form.dataset.price)}` : ''; });
form.addEventListener('submit', (e) => {
  e.preventDefault(); const v = val(); msg.hidden = false;
  if (!(v >= 0.5 && v <= 200)) { msg.className = 'err'; msg.textContent = 'Укажите длину от 0,5 до 200 метров'; input.focus(); return; }
  addItem({ kind: 'cut', fabric: form.dataset.fabric, meters: v }); msg.className = 'small';
  msg.innerHTML = `Отрез ${num(v)} м добавлен. <a href="${document.body.dataset.base}zakaz/">Открыть заказ</a>`;
});

// Галерея: ткань, комната днём и вечером
const g = document.querySelector('[data-gallery]');
g?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]'); if (!b) return;
  g.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  [...g.querySelector('.main').children].forEach((x, i) => x.classList.toggle('on', i === Number(b.dataset.view)));
});
