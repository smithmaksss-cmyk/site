import { getCart, removeItem, updateItem } from './cart.js';
import { calcWindow, priceText, num, rub } from '../lib/calc.js';
import { buildOrderText, cartTotal, orderNumber, productName, totalText, windowDetails } from '../lib/order.js';

const $ = (id) => document.getElementById(id);
const D = JSON.parse($('order-data').textContent);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };

function draw() {
  const items = getCart();
  $('empty').hidden = items.length > 0; $('order').hidden = !items.length;
  $('items').replaceChildren(...items.map((it) => {
    let title, price = '', details = [], extra;
    if (it.kind === 'window') {
      const r = calcWindow(it, D.fabrics, D.rates);
      title = productName(it.product); price = priceText(r); details = [r.parts.map((p) => p.fabric?.title || 'ткани больше нет в каталоге').join('; '), windowDetails(it).join(', ')];
      extra = el('label', { className: 'field' }, el('span', { textContent: 'Какая комната' }), el('input', { className: 'input', value: it.room || '', placeholder: 'Например, кухня', oninput: (e) => updateItem(it.id, { room: e.target.value.trim() }) }));
    } else if (it.kind === 'cut') {
      const f = D.fabrics[it.fabric]; title = `Отрез ${num(it.meters)} м`; price = f ? rub(f.price * it.meters) : 'уточним'; details = [f?.title || 'ткани больше нет в каталоге'];
    } else { title = 'Образец ткани'; price = 'бесплатно'; details = [D.fabrics[it.fabric]?.title || 'ткани больше нет в каталоге']; }
    return el('li', {}, el('div', { className: 'row' }, el('span', { textContent: title }), el('span', { textContent: price })), ...details.map((d) => el('p', { className: 'soft', textContent: d })), extra,
      el('button', { className: 'linkbtn', type: 'button', textContent: 'Удалить', style: 'justify-self:start', ariaLabel: `Удалить: ${title}`, onclick: () => { removeItem(it.id); draw(); } }));
  }));
  $('totalrow').hidden = !items.some((i) => i.kind !== 'sample');
  $('total').textContent = totalText(cartTotal(items, D.fabrics, D.rates));
}
draw(); window.addEventListener('pageshow', (e) => e.persisted && draw());

const form = $('form');
const rules = {
  name: (v) => (v.trim() ? '' : 'Напишите, как к вам обращаться'),
  phone: (v) => (v.replace(/\D/g, '').length >= 10 ? '' : 'Проверьте телефон: нужно не меньше 10 цифр'),
  city: (v) => (v.trim() ? '' : 'Укажите город, чтобы мы посчитали доставку'),
};
function check(name) {
  const input = form.elements[name];
  const msg = name === 'agree' ? (input.checked ? '' : 'Без согласия мы не можем принять заявку') : rules[name](input.value);
  const err = input.closest('.field').querySelector('.err');
  err.id = `e-${name}`; err.textContent = msg; err.hidden = !msg; input.setAttribute('aria-invalid', !!msg); input.setAttribute('aria-describedby', err.id);
  return !msg;
}
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name); });

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = el('textarea', { value: text }); t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  }
}
const said = (t) => { $('sent').hidden = false; $('sent').textContent = t; };

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = ['name', 'phone', 'city', 'agree'].filter((n) => !check(n));
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  const v = Object.fromEntries(new FormData(form)), date = new Date(), number = orderNumber(date);
  const text = buildOrderText({ number, date, items: getCart(), form: { ...v, name: v.name.trim(), city: v.city.trim(), comment: v.comment.trim() }, fabrics: D.fabrics, rates: D.rates, brand: D.brand });
  $('number').textContent = `№ ${number}`; $('text').textContent = text; $('sent').hidden = true;

  const chat = (link, name, label) => ({ on: link, label, ph: `Здесь будет ссылка на ${name}`, tag: 'a', props: { href: link, target: '_blank', rel: 'noopener', onclick: () => { copy(text).then((ok) => said(ok ? `Текст скопирован. Вставьте его в чат ${name} и отправьте.` : 'Не получилось скопировать. Откройте текст заявки ниже и скопируйте его сами.')); } } });
  const ways = [
    chat(D.max, 'MAX', 'Скопировать и открыть MAX'), chat(D.vk, 'ВКонтакте', 'Скопировать и открыть ВК'),
    { on: D.email, label: 'Отправить на почту', ph: 'Здесь будет почта', tag: 'a', props: { href: `mailto:${D.email}?subject=${encodeURIComponent(`Заявка № ${number}`)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}` } },
    { on: D.phone, label: `Позвонить ${D.phone}`, ph: 'Здесь будет телефон', tag: 'a', props: { href: D.tel } },
    { on: true, label: 'Только скопировать текст', tag: 'button', props: { type: 'button', onclick: () => copy(text).then((ok) => said(ok ? 'Текст заявки скопирован.' : 'Не получилось скопировать. Откройте текст заявки ниже и скопируйте его сами.')) } },
  ].filter((w) => w.on || D.test);
  $('send').replaceChildren(...ways.map((w, i) => (w.on ? el(w.tag, { className: i ? 'btn line' : 'btn', textContent: w.label, ...w.props }) : el('span', { className: 'btn', textContent: w.ph, ariaDisabled: 'true' }))));
  form.hidden = true; $('ready').hidden = false; $('ready').focus(); $('ready').scrollIntoView({ block: 'start' });
});
$('back').addEventListener('click', () => { $('ready').hidden = true; form.hidden = false; form.elements.name.focus(); });
