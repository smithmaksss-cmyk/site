import test from 'node:test';
import assert from 'node:assert/strict';
import { calcPart, calcWindow, grommetsPerPanel, round10, checkSize, priceText } from '../src/lib/calc.js';
import { buildOrderText, cartTotal, orderNumber } from '../src/lib/order.js';

const rates = { sewPerM: 60, tapePerM: 50, grommetPrice: 40, grommetStep: 18, loopsPerM: 100, weightPerM: 30, liningPerM: 200, sideAllowance: 5, heightAllowance: 15 };
const byHeight = { title: 'А', sku: 'Т-01', price: 700, cutMethod: 'height', rollHeight: 300 };
const byWidth = { title: 'Б', price: 1000, cutMethod: 'width', rollWidth: 150 };
const base = { kind: 'tulle', width: 200, height: 250, fullness: 2, mount: 'tape', panels: 2 };

test('тюль по высоте рулона: 200×2+10=410 см, 4,1 м', () => {
  const r = calcPart(base, byHeight, rates);
  assert.equal(r.bottom, 410); assert.equal(r.meters, 4.1);
  // 4,1×700 + 4,1×60 + 4,1×50 = 2870 + 246 + 205 = 3321 → 3320
  assert.equal(r.total, 3320); assert.equal(r.partial, false);
});
test('портьеры из двух полотен: припуск на каждый край каждого полотна', () => {
  const r = calcPart({ ...base, kind: 'portiere' }, byHeight, rates);
  assert.equal(r.bottom, 420); assert.equal(r.meters, 4.2);
  assert.equal(calcPart({ ...base, kind: 'portiere', panels: 1 }, byHeight, rates).bottom, 410);
});
test('высота больше рулона: считаем вручную, ровно по рулону: можно', () => {
  assert.equal(calcPart({ ...base, height: 285 }, byHeight, rates).manual, false);
  const r = calcPart({ ...base, height: 290 }, byHeight, rates);
  assert.equal(r.manual, true); assert.equal(r.reason, 'height');
});
test('высота рулона не заполнена: цена есть, но с пометкой', () => {
  const r = calcPart(base, { ...byHeight, rollHeight: null }, rates);
  assert.equal(r.checkRoll, true); assert.equal(r.total, 3320);
});
test('раскрой по ширине рулона', () => {
  const r = calcPart(base, byWidth, rates);
  assert.equal(r.drops, 3);           // вверх(410/150)
  assert.equal(r.meters, 7.95);       // 3×(250+15)/100
  assert.equal(r.total, round10(7.95 * 1000 + 7.95 * 60 + 4.1 * 50));
});
test('ширина рулона не заполнена: вручную', () => assert.equal(calcPart(base, { ...byWidth, rollWidth: null }, rates).manual, true));
test('люверсы: чётное число на полотне', () => {
  assert.equal(grommetsPerPanel(210, 18), 12); assert.equal(grommetsPerPanel(220, 18), 14);
  const r = calcPart({ ...base, kind: 'portiere', mount: 'grommets' }, byHeight, rates);
  assert.equal(r.lines.find((l) => l.key === 'mount').qty, 24);
});
test('утяжелитель только у тюля, подкладка только у портьер', () => {
  const t = calcPart({ ...base, weight: true, lining: true }, byHeight, rates);
  assert.deepEqual(t.lines.map((l) => l.key), ['fabric', 'sew', 'mount', 'weight']);
  const p = calcPart({ ...base, kind: 'portiere', weight: true, lining: true }, byHeight, rates);
  assert.deepEqual(p.lines.map((l) => l.key), ['fabric', 'sew', 'mount', 'lining']);
});
test('пустая ставка: цена «от», а не ноль молча', () => {
  const r = calcPart(base, byHeight, { ...rates, tapePerM: null });
  assert.equal(r.partial, true); assert.equal(r.total, 3120);
  assert.match(priceText(r), /^от /);
});
test('комплект складывается из двух изделий', () => {
  const f = { a: byHeight, b: { ...byHeight, price: 1800 } };
  const r = calcWindow({ ...base, product: 'set', tulle: 'a', portiere: 'b' }, f, rates);
  assert.equal(r.total, r.parts[0].total + r.parts[1].total);
});
test('проверка размеров', () => {
  assert.equal(checkSize('width', 200), ''); assert.ok(checkSize('width', NaN)); assert.ok(checkSize('height', 2.5));
});
test('текст заявки и номер', () => {
  const d = new Date(2026, 11, 26, 23, 5, 7);
  assert.equal(orderNumber(d), '261226-230507');
  const items = [{ kind: 'window', product: 'tulle', tulle: 'a', width: 200, height: 250, fullness: 2, mount: 'tape', panels: 2, room: 'Кухня' }, { kind: 'cut', fabric: 'a', meters: 2.5 }, { kind: 'sample', fabric: 'a' }];
  const fabrics = { a: byHeight };
  const t = buildOrderText({ number: '1', date: d, items, form: { name: 'Анна', phone: '+7', city: 'Тула', contact: 'Звонок', comment: '' }, fabrics, rates, brand: 'Мудрый портной' });
  assert.match(t, /Кухня\. Тюль/); assert.match(t, /расход 4,1 м/); assert.match(t, /Бесплатные образцы \(1\)/); assert.match(t, /Анна/);
  assert.equal(cartTotal(items, fabrics, rates).total, 3320 + 1750);
});
