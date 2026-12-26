import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';
import YAML from 'yaml';
import { calcWindow, num, rub } from './calc.js';
import { IS_TEST } from '../../site.config.mjs';

const list = (mods) => Object.entries(mods).map(([p, m]) => ({ slug: p.split('/').pop().replace(/\.(json|md)$/, ''), ...(m.default ?? m) }));
const settings = Object.fromEntries(list(import.meta.glob('../data/settings/*.json', { eager: true })).map((s) => [s.slug, s]));

export const general = settings.general, home = settings.home, terms = settings.terms, calculator = settings.calculator, services = settings.services;
export const shops = settings.shops.shops || [], cities = settings.cities.cities || [], faq = settings.faq.items || [];

const numOrNull = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

// Ставки калькулятора: пустая ставка остаётся пустой, цена тогда показывается как «от»
export const rates = {
  ...Object.fromEntries(['sewPerM', 'tapePerM', 'grommetPrice', 'loopsPerM', 'weightPerM', 'liningPerM'].map((k) => [k, numOrNull(calculator[k])])),
  grommetStep: numOrNull(calculator.grommetStep) || 18,
  sideAllowance: numOrNull(calculator.sideAllowance) ?? 5,
  heightAllowance: numOrNull(calculator.heightAllowance) ?? 15,
};
export const example = { width: numOrNull(calculator.exampleWidth) || 200, height: numOrNull(calculator.exampleHeight) || 250 };

export const fabrics = list(import.meta.glob('../data/fabrics/*.json', { eager: true }))
  .filter((f) => f.title && numOrNull(f.price))
  .map((f) => ({
    ...f, price: Number(f.price), textures: f.textures || [], photos: (f.photos || []).filter(Boolean),
    cutMethod: f.cutMethod === 'По ширине рулона' ? 'width' : 'height', cutLabel: f.cutMethod,
    rollHeight: numOrNull(f.rollHeight), rollWidth: numOrNull(f.rollWidth), blackout: numOrNull(f.blackout),
    kind: f.type === 'Тюль' ? 'tulle' : 'portiere',
    // визуализация ткани, пока нет фото
    render: existsSync(join(process.cwd(), `public/render/fabrics/${f.slug}.webp`)) ? `/render/fabrics/${f.slug}.webp` : '',
  }))
  .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'tulle' ? -1 : 1) || (a.sku || '').localeCompare(b.sku || '', 'ru') || a.title.localeCompare(b.title, 'ru'));
export const fabricMap = Object.fromEntries(fabrics.map((f) => [f.slug, f]));

/** Только то, что нужно браузеру. */
export const clientFabrics = Object.fromEntries(fabrics.map((f) => [f.slug, {
  title: f.title, sku: f.sku, kind: f.kind, type: f.type, price: f.price, cutMethod: f.cutMethod, rollHeight: f.rollHeight, rollWidth: f.rollWidth,
  colorHex: f.colorHex, pattern: f.pattern, photo: f.photos[0] || f.render || '', sample: f.sample !== false,
}]));

const defaults = { ...example, fullness: 2, mount: 'tape', panels: 2, weight: false, lining: false };
/** Цена «от» за окно из примера. */
export const examplePrice = (win) => calcWindow({ ...defaults, ...win }, fabricMap, rates);

// цена готовой шторы на окно из примера: её понять проще, чем цену за метр
for (const f of fabrics) { const r = examplePrice({ product: f.kind, [f.kind]: f.slug }); f.windowPrice = r.manual ? null : r.total; }
export const sizeText = `${example.width}\u00A0×\u00A0${example.height}\u00A0см`;

export const sets = list(import.meta.glob('../data/sets/*.json', { eager: true }))
  .filter((s) => fabricMap[s.tulle] && fabricMap[s.portiere])
  .map((s) => {
    const r = examplePrice({ product: 'set', tulle: s.tulle, portiere: s.portiere });
    return { ...s, photos: (s.photos || []).filter(Boolean), tulleFabric: fabricMap[s.tulle], portiereFabric: fabricMap[s.portiere], price: numOrNull(s.priceManual) || r.total };
  })
  .sort((a, b) => (a.order || 99) - (b.order || 99));

export const works = list(import.meta.glob('../data/works/*.json', { eager: true })).map((w) => ({ ...w, photos: (w.photos || []).filter(Boolean) })).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
export const reviews = list(import.meta.glob('../data/reviews/*.json', { eager: true })).filter((r) => r.text).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

const missing = (t) => (IS_TEST ? `<mark class="todo">${t}</mark>` : t);
const vars = () => ({
  brand: general.brand, phone: general.phone || missing('телефон уточняется'), email: general.email || missing('почта уточняется'),
  ownerName: general.ownerName || missing('ИП, заполнить'), ownerInn: general.ownerInn || missing('заполнить'), ownerOgrnip: general.ownerOgrnip || missing('заполнить'), ownerAddress: general.ownerAddress || missing('заполнить'),
  sewingDays: terms.sewingDays, prepay: terms.prepay, deliveryText: terms.deliveryText, defectText: terms.defectText, returnText: terms.returnText,
  freeDelivery: numOrNull(terms.freeDeliveryFrom) ? `Бесплатно доставим заказ от ${rub(Number(terms.freeDeliveryFrom))}.` : '',
});

export const pages = Object.entries(import.meta.glob('../data/pages/*.md', { eager: true, query: '?raw', import: 'default' })).map(([p, raw]) => {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta = (m && YAML.parse(m[1])) || {};
  const v = vars();
  const body = (m?.[2] ?? raw).replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? '');
  return { slug: p.split('/').pop().replace('.md', ''), title: meta.title || '', description: meta.description || '', html: marked.parse(body) };
});

export { num, rub };
