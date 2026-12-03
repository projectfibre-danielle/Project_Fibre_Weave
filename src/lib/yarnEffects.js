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

// Ombré yarn: smooth A → B gradient swatch stored for palettes & stash
export function ombreColor(colorA, colorB) {
  return `linear-gradient(90deg, ${colorA}, ${colorB})`;
}

// Marled yarn: every end/pick shows both colours, split on the diagonal
export function marledColor(colorA, colorB) {
  return `linear-gradient(135deg, ${colorA} 0 50%, ${colorB} 50% 100%)`;
}

export function marledColors(colorA, colorB, count) {
  const speckled = marledColor(colorA, colorB);
  return Array.from({ length: count }, () => speckled);
}

// Parse a stored color value (solid hex, ombré gradient, or marled gradient)
export function parseYarnEffect(value) {
  const raw = String(value || '').trim();
  const matches = raw.match(/#[0-9a-fA-F]{3,8}/g) || [];
  if (/^linear-gradient\(/i.test(raw) && matches.length >= 2) {
    const isMarled = /135deg|50%/i.test(raw);
    return {
      mode: isMarled ? 'marled' : 'ombre',
      colorA: matches[0],
      colorB: matches[1],
    };
  }
  return {
    mode: 'solid',
    colorA: matches[0] || '#e8b4c8',
    colorB: matches[1] || '#c084cf',
  };
}

// A single hex for formats that only store one colour (WIF palette, native color inputs)
export function solidHex(value, fallback = '#000000') {
  const match = String(value || '').match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : fallback;
}

// Normalize solid hex, ombré, or marled CSS values for case-insensitive color matching
export function normalizeYarnColor(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}
