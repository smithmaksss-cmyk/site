// Корзина живёт в браузере покупателя
const KEY = 'mp-order-v1';
export function getCart() { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return window.__cart || []; } }
export function saveCart(items) {
  window.__cart = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  document.dispatchEvent(new CustomEvent('cart'));
}
export const addItem = (it) => saveCart([...getCart(), { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...it }]);
export const removeItem = (id) => saveCart(getCart().filter((i) => i.id !== id));
export const updateItem = (id, patch) => saveCart(getCart().map((i) => (i.id === id ? { ...i, ...patch } : i)));
/** Добавляет образец. Возвращает: added, exists или full. */
export function addSample(fabric, max) {
  const s = getCart().filter((i) => i.kind === 'sample');
  if (s.some((i) => i.fabric === fabric)) return 'exists';
  if (s.length >= max) return 'full';
  addItem({ kind: 'sample', fabric });
  return 'added';
}
