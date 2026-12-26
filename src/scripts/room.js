// Цвет ткани для наложения на белую штору: чуть светлее, чтобы складки не темнили лишнего
export function tone(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#e9e4dd';
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * 1.14))).join(',')})`;
}
