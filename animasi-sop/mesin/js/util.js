export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const angLerp = (a, b, k) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
export const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// jalur [[x,z],...] -> {L, at(d) -> {x,z,h}}; arah h = atan2(dx,dz) dihaluskan di tikungan
export function pathOf(pts) {
  const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dz);
    if (l > 1e-6) { seg.push({ x: pts[i][0], z: pts[i][1], dx, dz, l, s: L }); L += l; }
  }
  const raw = d => { d = clamp(d, 0, L); const s = seg.find(q => d <= q.s + q.l) || seg[seg.length - 1]; const k = (d - s.s) / s.l; return { x: s.x + s.dx * k, z: s.z + s.dz * k }; };
  return { L, at(d) {
    const p = raw(d), a = raw(d - .35), b = raw(d + .35); let h = Math.atan2(b.x - a.x, b.z - a.z);
    if (Math.hypot(b.x - a.x, b.z - a.z) < 1e-6) { const s = seg.find(q => d <= q.s + q.l) || seg[seg.length - 1]; h = Math.atan2(s.dx, s.dz); }
    return { x: p.x, z: p.z, h };
  } };
}
// derau nilai 2D + fbm (deterministik)
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
}
export function fbm(x, y, oct = 4, s = 0) { let a = .5, f = 1, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * noise2(x * f, y * f, s + i * 17); n += a; a *= .5; f *= 2.03; } return t / n; }
export { hash };
