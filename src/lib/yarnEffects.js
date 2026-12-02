// Helpers for generating ombré (gradient) and marled (two-color speckle) yarn colors.

function parseHex(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length === 3) return clean.split('').map((c) => parseInt(c + c, 16));
  if (clean.length === 6) return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16));
  return [0, 0, 0];
}

function toHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

// Smooth A → B gradient across count positions
export function ombreColors(colorA, colorB, count) {
  if (count <= 0) return [];
  if (count === 1) return [colorA];
  const a = parseHex(colorA);
  const b = parseHex(colorB);
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return toHex(a.map((v, k) => v + (b[k] - v) * t));
  });
}

// Marled yarn: every end/pick shows both colours, split on the diagonal
export function marledColor(colorA, colorB) {
  return `linear-gradient(135deg, ${colorA} 0 50%, ${colorB} 50% 100%)`;
}

export function marledColors(colorA, colorB, count) {
  const speckled = marledColor(colorA, colorB);
  return Array.from({ length: count }, () => speckled);
}

// A single hex for formats that only store one colour (WIF palette, saved palettes)
export function solidHex(value, fallback = '#000000') {
  const match = String(value || '').match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : fallback;
}
