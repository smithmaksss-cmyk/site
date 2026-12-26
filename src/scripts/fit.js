// Примерка ткани на первом экране
import { tone } from './room.js';
const hero = document.querySelector('.hero'), info = document.getElementById('fitinfo'), link = document.getElementById('fitlink');
const setNight = (v) => { hero.classList.toggle('is-night', v); document.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.time === 'night') === v)); };
document.querySelectorAll('[data-fit]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('[data-fit]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  hero.style.setProperty('--c', tone(b.dataset.c));
  info.innerHTML = ''; const t = document.createElement('b'); t.textContent = b.dataset.t; const s = document.createElement('span'); s.textContent = b.dataset.p; info.append(t, s);
  link.href = b.dataset.href;
}));
document.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => setNight(b.dataset.time === 'night')));
