// Tekstur prosedural: warna dasar + normal map + roughness map (langkah 2, 3, dan 4 resep sinematik)
import * as THREE from 'three';
import { fbm, noise2, hash, clamp, lerp } from './util.js';

function kanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
// peta tinggi (0..1) -> normal map (konvensi OpenGL: hijau = atas)
function normalDariTinggi(H, n, kuat) {
  const c = kanvas(n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, at = (x, y) => H[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let nx = (at(x - 1, y) - at(x + 1, y)) * kuat, ny = (at(x, y - 1) - at(x, y + 1)) * kuat, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * n + x) * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = (nz * .5 + .5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function jadi(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// Bentuk tekstur: fungsi (u,v)->{rgb:[0..255], h:0..1, r:0..1}; u,v dalam 0..1 (berulang mulus karena derau diulang per periode)
function bangun(n, f, kuat, seed) {
  const cw = kanvas(n), gw = cw.getContext('2d'), iw = gw.createImageData(n, n), dw = iw.data;
  const cr = kanvas(n), gr = cr.getContext('2d'), ir = gr.createImageData(n, n), dr = ir.data, H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = f(x / n, y / n), i = (y * n + x) * 4;
    dw[i] = o.rgb[0]; dw[i + 1] = o.rgb[1]; dw[i + 2] = o.rgb[2]; dw[i + 3] = 255;
    const r = clamp(o.r) * 255; dr[i] = dr[i + 1] = dr[i + 2] = r; dr[i + 3] = 255; H[y * n + x] = o.h;
  }
  gw.putImageData(iw, 0, 0); gr.putImageData(ir, 0, 0);
  return { map: jadi(cw, true), roughnessMap: jadi(cr, false), normalMap: normalDariTinggi(H, n, kuat) };
}
// derau yang berulang mulus: pakai koordinat torus
const tor = (u, v, p, oct, s) => { // p = jumlah periode
  const a = u * Math.PI * 2, b = v * Math.PI * 2, R = p / (Math.PI * 2);
  return fbm(Math.cos(a) * R + 31.4, Math.sin(a) * R + Math.cos(b) * R + 7.7, oct, s) * .5 + fbm(Math.sin(b) * R + 12.9, Math.cos(a) * R + Math.sin(b) * R + 3.3, oct, s + 5) * .5;
};
// sel Worley (batu paving / kerikil)
function worley(u, v, cells, seed) {
  const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, wx = ((cx % cells) + cells) % cells, wy = ((cy % cells) + cells) % cells;
    const px = cx + hash(wx, wy, seed) * .8 + .1, py = cy + hash(wx, wy, seed + 9) * .8 + .1, d = Math.hypot(px - x, py - y);
    if (d < d1) { d2 = d1; d1 = d; id = hash(wx, wy, seed + 3); } else if (d < d2) d2 = d;
  }
  return { d1, edge: d2 - d1, id };
}

export function buatSemua() {
  const T = {};
  // beton: abu hangat, bercak, sambungan ekspansi
  T.beton = bangun(512, (u, v) => {
    const n = tor(u, v, 6, 5, 1), m = tor(u, v, 22, 3, 2), noda = tor(u, v, 3, 4, 3), j = (Math.abs(((u * 2) % 1) - .5) > .488 || Math.abs(((v * 2) % 1) - .5) > .488) ? 1 : 0;
    const k = .78 + n * .3 - noda * .12 + (m - .5) * .08 - j * .25; return { rgb: [188 * k, 184 * k, 176 * k], h: m * .5 + n * .5 - j * .6, r: .62 + (noda - .5) * .5 + j * .2 };
  }, 3.2);
  // aspal jalan: gelap berbutir halus
  T.aspal = bangun(512, (u, v) => {
    const g = tor(u, v, 60, 2, 4), n = tor(u, v, 5, 4, 5), k = .5 + n * .35 + (g - .5) * .6; return { rgb: [74 * k, 74 * k, 76 * k], h: g, r: .85 - (n - .5) * .5 };
  }, 2.5);
  // paving andesit (susunan batu) -> halaman depan kandang
  T.paving = bangun(512, (u, v) => {
    const w = worley(u, v, 16, 11), n = tor(u, v, 14, 3, 6), tepi = clamp(w.edge * 5), tone = .74 + w.id * .2 + (n - .5) * .2;
    const k = tone * (.72 + .28 * tepi); return { rgb: [168 * k, 163 * k, 155 * k], h: tepi * .8 + n * .15, r: .55 + (1 - tepi) * .3 + (n - .5) * .3 };
  }, 4.5);
  // sekam padi di dalam kandang: serpihan kuning-krem
  T.sekam = bangun(512, (u, v) => {
    const f = tor(u, v, 90, 2, 7), n = tor(u, v, 8, 4, 8), sp = hash(Math.floor(u * 256), Math.floor(v * 256), 9);
    const k = .72 + n * .35 + (sp - .5) * .35; return { rgb: [196 * k, 164 * k, 104 * k], h: f * .7 + sp * .3, r: .9 };
  }, 3);
  // tanah merah kecokelatan (halaman umbaran yang gundul)
  T.tanah = bangun(512, (u, v) => {
    const n = tor(u, v, 10, 5, 12), g = tor(u, v, 70, 2, 13), k = .6 + n * .5; return { rgb: [158 * k, 116 * k, 78 * k], h: n * .6 + g * .4, r: .92 };
  }, 3.5);
  // plester dinding: putih kusam bernoda
  T.plester = bangun(512, (u, v) => {
    const n = tor(u, v, 7, 5, 14), s = tor(u, v, 2, 3, 15), noda = clamp((s - .45) * 3) * .22, k = .9 + (n - .5) * .16 - noda; return { rgb: [238 * k, 233 * k, 220 * k], h: n, r: .85 };
  }, 1.4);
  // seng galvalum bergelombang: alur sejajar sumbu v
  T.galva = bangun(512, (u, v) => {
    const g = Math.sin(u * Math.PI * 2 * 12), n = tor(u, v, 6, 4, 16), karat = clamp((tor(u, v, 3, 3, 17) - .55) * 5) * .25, k = .86 + g * .07 + (n - .5) * .1;
    return { rgb: [(176 + karat * 60) * k, (186 - karat * 20) * k, (192 - karat * 60) * k], h: g * .5 + .5, r: .42 + karat * .4 + (n - .5) * .2 };
  }, 5);
  // kayu
  T.kayu = bangun(256, (u, v) => {
    const n = tor(u, v, 3, 4, 18), g = Math.sin((u * 14 + n * 3) * Math.PI), k = .78 + g * .1 + n * .25; return { rgb: [170 * k, 118 * k, 70 * k], h: g * .3 + n * .2, r: .78 };
  }, 2.4);
  // rumput dasar (tanah hijau); detail helai ada di instance rumput
  T.rumput = bangun(512, (u, v) => {
    const n = tor(u, v, 8, 5, 19), g = tor(u, v, 80, 2, 20), kering = tor(u, v, 3, 3, 21), k = .72 + n * .4;
    return { rgb: mix3([92, 140, 62], [150, 140, 76], clamp((kering - .5) * 2.4)).map(c => c * k), h: g, r: .94 };
  }, 2);
  return T;
}
