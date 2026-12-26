const form = document.getElementById('filters'), list = document.getElementById('list'), cards = [...list.children];
const between = (v, r) => { if (!r) return true; if (v === '') return false; const [a, b] = r.split('-').map(Number); return Number(v) >= a && Number(v) <= b; };
const word = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'ткань' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'ткани' : 'тканей'; };
function apply(save = true) {
  const v = Object.fromEntries(new FormData(form)); let n = 0;
  for (const c of cards) {
    const d = c.dataset;
    const ok = (!v.type || d.type === v.type) && (!v.color || d.color === v.color) && (!v.texture || d.texture.split('|').includes(v.texture)) && between(d.price, v.price) && between(d.dark, v.dark) && (!v.stock || d.stock);
    c.hidden = !ok; if (ok) n++;
  }
  const by = { cheap: (a, b) => a.dataset.price - b.dataset.price, dear: (a, b) => b.dataset.price - a.dataset.price, popular: (a, b) => b.dataset.popular - a.dataset.popular }[v.sort];
  [...cards].sort((a, b) => by(a, b) || a.dataset.i - b.dataset.i).forEach((c) => list.append(c));
  document.getElementById('found').textContent = n ? `${n} ${word(n)}` : ''; document.getElementById('none').hidden = n > 0;
  if (save) { const q = new URLSearchParams(Object.entries(v).filter(([k, x]) => x && !(k === 'sort' && x === 'popular'))); history.replaceState(null, '', q.size ? `?${q}` : location.pathname); }
}
for (const [k, x] of new URLSearchParams(location.search)) { const el = form.elements[k]; if (!el) continue; if (el.type === 'checkbox') el.checked = true; else el.value = x; }
form.addEventListener('change', () => apply()); form.addEventListener('submit', (e) => e.preventDefault());
document.getElementById('reset').addEventListener('click', () => { form.reset(); apply(); });
apply(false);
