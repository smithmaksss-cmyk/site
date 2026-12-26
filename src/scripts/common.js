import { getCart, addSample } from './cart.js';
const $ = (s) => document.querySelector(s);
const count = () => { const n = getCart().length; $('[data-cart-count]').textContent = n ? `\u00A0(${n})` : ''; };
count(); document.addEventListener('cart', count); window.addEventListener('storage', count); window.addEventListener('pageshow', count);

const btn = $('.menubtn'), menu = $('#menu');
const toggle = (open) => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Закрыть' : 'Меню'; };
btn.addEventListener('click', () => toggle(!menu.classList.contains('open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); btn.focus(); } });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sample]');
  if (!b) return;
  const max = Number(b.dataset.max) || 5, r = addSample(b.dataset.sample, max);
  const msg = b.parentElement.querySelector('[data-sample-msg]');
  if (r === 'added') b.textContent = 'Образец в заказе';
  if (msg) {
    msg.hidden = false;
    msg.innerHTML = { added: 'Образец добавлен.', exists: 'Этот образец уже в заказе.', full: `Можно выбрать до ${max} образцов. Лишний удалите в заказе.` }[r] + ` <a href="${document.body.dataset.base}zakaz/">Открыть заказ</a>`;
  }
});

// Яндекс Метрика: только если номер указан в админке и посетитель согласился
const id = Number(document.body.dataset.metrika), box = $('#cookie');
if (id && box) {
  const start = () => { window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = Date.now(); const s = document.createElement('script'); s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js'; document.head.append(s); window.ym(id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true }); };
  let saved = null; try { saved = localStorage.getItem('mp-cookie'); } catch {}
  if (saved === 'yes') start(); else if (!saved) box.hidden = false;
  box.addEventListener('click', (e) => { const v = e.target.dataset.cookie; if (!v) return; try { localStorage.setItem('mp-cookie', v); } catch {} box.hidden = true; if (v === 'yes') start(); });
}
