// Dunia 3D kawasan 100 x 400 m: kandang, umbaran, bangunan servis, pagar, jalan (turunan dari model repositori)
import * as THREE from 'three';
import { buatSemua } from './tekstur.js';
import { rng } from './util.js';

export const TAN = Math.tan(25 * Math.PI / 180);

export function bangunDunia() {
  const T = buatSemua();
  const dunia = new THREE.Group(); dunia.name = 'dunia';
  const H = { tirai: null, pdoors: [], rgS: null, rgN: null, kandangs: [], pohon: [], lampu: [], genangan: [], kawat: [] };

  // ---- bahan bertekstur (UV dalam satuan "periode"; periode = ukuran dunia satu ulangan tekstur)
  const mk = (tx, o = {}) => new THREE.MeshStandardMaterial({ map: tx.map, normalMap: tx.normalMap, roughnessMap: tx.roughnessMap, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1), color: o.color ?? 0xffffff, side: o.side ?? THREE.FrontSide, metalness: o.metal ?? 0 });
  const P = { beton: 3, aspal: 3, paving: 3, sekam: 2.5, tanah: 4, plester: 3, galva: 4, kayu: 1.5, rumput: 6 };
  const mat = {
    beton: mk(T.beton, { color: 0xe8e4dc }), aspal: mk(T.aspal), paving: mk(T.paving, { color: 0xf0ece4 }), sekam: mk(T.sekam, { ns: 1.4 }), tanah: mk(T.tanah),
    plester: mk(T.plester), galva: mk(T.galva, { metal: .5, side: THREE.DoubleSide, ns: 1.2 }), kayu: mk(T.kayu, { color: 0xd9b48a }), rumput: mk(T.rumput, { color: 0xeaf7d8 }),
    umbaran: mk(T.rumput, { color: 0xf2ffd0 }), bata: new THREE.MeshStandardMaterial({ color: 0xb8653f, roughness: .9 }),
    terpal: new THREE.MeshStandardMaterial({ color: 0x2f6ea6, roughness: .55, side: THREE.DoubleSide }), air: new THREE.MeshStandardMaterial({ color: 0x4f8fc0, roughness: .12, metalness: .05 }),
    baja: new THREE.LineBasicMaterial({ color: 0xc23f8a }), pakan: new THREE.MeshStandardMaterial({ color: 0xd9c27a, roughness: .7 }), minum: new THREE.MeshStandardMaterial({ color: 0x2f7fd0, roughness: .35 }),
    sarang: new THREE.MeshStandardMaterial({ color: 0xc27a35, roughness: .8 }), gelap: new THREE.MeshBasicMaterial({ color: 0x050505 }), jagung: new THREE.MeshStandardMaterial({ color: 0xbfc35e, roughness: .9 }),
    hijau: new THREE.MeshStandardMaterial({ color: 0x6fa85a, roughness: .95 }), lantaiJemur: mk(T.beton, { color: 0xf4f0e6 }),
  };
  const M0 = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });

  // ---- kawat harmonika (berlubang, alphaTest)
  const kawatTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.strokeStyle = '#8d979c'; g.lineWidth = 2.2; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(64, 64 - i); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64 - i, 64); g.stroke(); g.beginPath(); g.moveTo(i, 64); g.lineTo(64, i); g.stroke(); g.beginPath(); g.moveTo(0, 64 - i); g.lineTo(64 - i, 0); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const kawatMat = (w, h, k = 1.2) => { const t = kawatTex.clone(); t.needsUpdate = true; t.repeat.set(w / k, h / k); return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: .5, metalness: .5 }); };

  // ---- pembantu geometri dengan UV satuan dunia
  function uvBox(g, w, h, d, per) { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / per, uv.getY(k) * dims[f][1] / per); } return g; }
  const box = (w, h, d, m, x, y, z, parent, shadow = true, per = 3) => { const o = new THREE.Mesh(uvBox(new THREE.BoxGeometry(w, h, d), w, h, d, per), m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  const plane = (w, d, m, x, y, z, parent, per = 3) => { const g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / per, uv.getY(i) * d / per); const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; parent.add(o); return o; };
  function quad(p, m, parent, per = 4) {
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), u = dist(p[0], p[1]) / per, v = dist(p[0], p[3]) / per;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  }
  function pagar(parent, pts, h = 1.8) {
    const posts = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / 2.5));
      for (let k = 0; k <= n; k++) posts.push([x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n]);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(L, h), kawatMat(L, h, 1.0)); pm.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2); pm.rotation.y = -Math.atan2(z2 - z1, x2 - x1); pm.castShadow = false; parent.add(pm);
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.11, h + .12, .11), mat.beton, posts.length), cap = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .05, .17), mat.beton, posts.length), m4 = new THREE.Matrix4();
    posts.forEach(([x, z], i) => { m4.makeTranslation(x, (h + .12) / 2, z); im.setMatrixAt(i, m4); m4.makeTranslation(x, h + .14, z); cap.setMatrixAt(i, m4); }); im.castShadow = true; parent.add(im, cap);
  }

  /* ================= KANDANG 10 x 40 m (lokal: x 0-40, z 0 = dinding selatan/umbaran, z 10 = utara) ================= */
  function kandang(detail, id) {
    const g = new THREE.Group(); const F = .30, RB = F + 2.70, L = 40, B = 10;
    box(L + .3, F, B + .3, mat.beton, L / 2, F / 2, B / 2, g);
    if (detail) plane(L - .2, B - .2, mat.sekam, L / 2, F + .015, B / 2, g, 2.5);                        // lantai sekam
    const cols = []; for (let x = 0; x <= L; x += 4) cols.push([x, 0], [x, B]); cols.push([0, 5], [L, 5]);
    cols.forEach(([x, z]) => box(.18, 2.5, .18, mat.beton, x, F + 1.25, z, g));
    box(L + .15, .2, .18, mat.beton, L / 2, F + 2.6, 0, g); box(L + .15, .2, .18, mat.beton, L / 2, F + 2.6, B, g);
    box(.18, .2, B, mat.beton, 0, F + 2.6, B / 2, g); box(.18, .2, B, mat.beton, L, F + 2.6, B / 2, g);
    const pu = [6, 10, 14, 18, 22, 26, 30, 34];
    let x0 = 0; [...pu.map(x => [x - .2, x + .2]), [L, L]].forEach(([a, b]) => { if (a > x0) box(a - x0, .5, .16, mat.plester, (a + x0) / 2, F + .25, 0, g); x0 = b; });
    box(L, .5, .16, mat.plester, L / 2, F + .25, B, g);
    [0, L].forEach(x => { box(.16, .5, 3.6, mat.plester, x, F + .25, 1.8, g); box(.16, .5, 5.2, mat.plester, x, F + .25, 7.4, g); });
    // kawat
    [[0], [B]].forEach(([z]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(L, 2), kawatMat(L, 2.0)); p.position.set(L / 2, F + 1.5, z); g.add(p); });
    [0, L].forEach(x => { const p = new THREE.Mesh(new THREE.PlaneGeometry(B, 2), kawatMat(B, 2.0)); p.position.set(x, F + 1.5, B / 2); p.rotation.y = Math.PI / 2; g.add(p); });
    [0, L].forEach(x => { const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(B, 0), new THREE.Vector2(B / 2, B / 2 * TAN)]); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), kawatMat(B, 2.3)); m.rotation.y = -Math.PI / 2; m.position.set(x, RB, 0); g.add(m); });
    // tirai
    const tir = new THREE.Mesh(new THREE.PlaneGeometry(L / 2, 1.1), mat.terpal); tir.position.set(L * .75, F + 1.15, B + .1); tir.castShadow = true; g.add(tir); g.userData.tirai = tir;
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, L, 10), mat.terpal); roll.rotation.z = Math.PI / 2; roll.position.set(L / 2, F + .62, -.1); g.add(roll);
    // atap
    const ov = 1, mh = .8, me = .4, gx = .5, yE = RB - ov * TAN, yT = RB + (B / 2 - mh) * TAN, yG = yT + .4, yA = yG + mh * TAN, yME = yG - me * TAN;
    const roofG = new THREE.Group(); g.add(roofG), xa = -gx, xb = L + gx;
    var xa, xb;
    quad([[xa, yE, -ov], [xb, yE, -ov], [xb, yT, B / 2 - mh], [xa, yT, B / 2 - mh]], mat.galva, roofG);
    quad([[xa, yE, B + ov], [xa, yT, B / 2 + mh], [xb, yT, B / 2 + mh], [xb, yE, B + ov]], mat.galva, roofG);
    quad([[xa, yME, B / 2 - mh - me], [xb, yME, B / 2 - mh - me], [xb, yA, B / 2], [xa, yA, B / 2]], mat.galva, roofG);
    quad([[xa, yME, B / 2 + mh + me], [xa, yA, B / 2], [xb, yA, B / 2], [xb, yME, B / 2 + mh + me]], mat.galva, roofG);
    // detail atap: nok (bubungan), talang, papan lisplang
    box(L + 1.2, .12, .55, mat.galva, L / 2, yA + .04, B / 2, roofG, true, 4);
    [-ov, B + ov].forEach(z => { box(L + 1.2, .22, .06, mat.kayu, L / 2, yE - .1, z + (z < 0 ? -.03 : .03), roofG, false); box(L + 1.0, .1, .14, mat.galva, L / 2, yE - .22, z + (z < 0 ? -.1 : .1), roofG, false, 4); });
    [B / 2 - mh, B / 2 + mh].forEach(z => { const p = new THREE.Mesh(new THREE.PlaneGeometry(L + 1, .4), kawatMat(L, .4)); p.position.set(L / 2, yT + .2, z); g.add(p); });
    g.userData.roof = roofG;
    // rangka baja ringan
    const pts = [], ry = z => RB + (B / 2 - Math.abs(z - B / 2)) * TAN;
    for (let x = 0; x <= L + .01; x += 1.2) {
      pts.push(x, RB, 0, x, RB, B, x, yE, -ov, x, ry(B / 2), B / 2, x, ry(B / 2), B / 2, x, yE, B + ov);
      for (let i = 1; i < 8; i++) { const z = i * 1.25; pts.push(x, RB, z, x, ry(z), z); const z2 = z + (z < B / 2 ? 1.25 : -1.25); pts.push(x, RB, z, x, ry(z2), z2); }
      pts.push(x, ry(B / 2), B / 2, x, yA, B / 2, x, yME, B / 2 - mh - me, x, yA, B / 2, x, yA, B / 2, x, yME, B / 2 + mh + me);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const truss = new THREE.LineSegments(lg, mat.baja); truss.visible = false; g.add(truss); g.userData.truss = truss;
    // pintu umbaran: daun kecil berengsel di atas + titian kayu
    const pd = [];
    pu.forEach(x => {
      box(.5, .06, .1, mat.kayu, x, F + .53, -.03, g, false);
      const r = box(.34, .03, 1.05, mat.kayu, x, F / 2 + .03, -.52, g); r.rotation.x = -Math.atan2(F, 1);
      for (let k = 0; k < 4; k++) box(.34, .018, .035, mat.kayu, x, F + .02 + k * .015, -.2 - k * .22, g, false);
      const piv = new THREE.Group(); piv.position.set(x, F + .5, -.04); g.add(piv);
      const daun = box(.4, .46, .035, mat.kayu, 0, -.23, 0, piv); piv.userData.x = x; pd.push(piv);
    });
    g.userData.pdoors = pd;
    // pintu utama kedua ujung
    [0, L].forEach(x => box(.06, 2, 1.2, mat.kayu, x, F + 1, 4.2, g));
    if (detail) {
      box(39, 1.05, .38, mat.sarang, L / 2, F + 1.02, B - .25, g);                                  // deret sarang
      for (let i = 0; i < 39; i++) for (let r = 0; r < 2; r++) box(.78, .34, .02, M0(0x3a2410), i + 1, F + .74 + r * .5, B - .44, g, false);
      for (let x = .5; x < L; x += 1) {
        [3.5, 6.5].forEach(z => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.19, .12, .35, 12), mat.pakan); c.position.set(x, F + .2, z); c.castShadow = true; g.add(c); const t = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 6, 16), mat.pakan); t.rotation.x = Math.PI / 2; t.position.set(x, F + .38, z); g.add(t); });
        const d = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .3, 10), mat.minum); d.position.set(x, F + .15, 5); g.add(d);
      }
      [[3, 1.5], [23, 1.5]].forEach(([x, z]) => { for (let k = 0; k < 3; k++) box(14, .05, .05, mat.kayu, x + 7, F + .3 + k * .3, z + .5, g, false); });
    }
    g.userData.id = id; return g;
  }

  /* ================= UMBARAN ================= */
  function umbaran(parent, x0, z0, w = 45, d = 38, id = 0) {
    plane(w, d, mat.umbaran, x0 + w / 2, .02, z0 + d / 2, parent, 6);
    // jalur tanah gundul di depan pintu
    plane(w - 2, 5, mat.tanah, x0 + w / 2, .03, z0 + 3, parent, 4);
    pagar(parent, [[x0, z0], [x0, z0 + d], [x0 + w, z0 + d], [x0 + w, z0]]);
    for (let r = 1; r <= 3; r++) for (let i = 0; i < 6; i++) H.pohon.push({ x: x0 + 4 + i * (w - 8) / 5, z: z0 + d * r / 4, s: .7 + ((i * 7 + r * 3 + id) % 5) * .05, umb: id });
  }

  /* ================= BANGUNAN UMUM ================= */
  function bangunan(parent, x, z, w, d, opts = {}) {
    const g = new THREE.Group(), Ht = opts.h ?? 3.0, F = .3, ov = .8;
    box(w, F, d, mat.beton, x + w / 2, F / 2, z + d / 2, g);
    if (opts.open) {
      [[x, z], [x + w, z], [x, z + d], [x + w, z + d]].forEach(([a, b]) => box(.2, Ht, .2, mat.beton, a, F + Ht / 2, b, g));
      box(w, 1, .16, mat.plester, x + w / 2, F + .5, z + d, g);
    } else {
      box(w, Ht, d, mat.plester, x + w / 2, F + Ht / 2, z + d / 2, g);
      box(w + .06, .35, d + .06, mat.beton, x + w / 2, F + .17, z + d / 2, g);                       // sloof
      box(w + .08, .22, d + .08, mat.beton, x + w / 2, F + Ht - .1, z + d / 2, g);                   // ring balk
      // jendela & pintu di sisi selatan (z kecil) dan utara
      const nJ = Math.max(1, Math.floor(w / 4)); for (let i = 0; i < nJ; i++) { const jx = x + (i + .5) * w / nJ;
        [z, z + d].forEach((zz, s) => { box(1.1, 1.0, .12, M0(0x2a3a44, { roughness: .2, metalness: .3 }), jx, F + 1.7, zz + (s ? .02 : -.02), g, false); box(1.3, .08, .18, mat.beton, jx, F + 1.18, zz + (s ? .06 : -.06), g, false); }); }
      box(1.0, 2.1, .14, mat.kayu, x + Math.min(2.2, w / 2), F + 1.05, z - .02, g, false);
    }
    const yE = F + Ht + .2 - ov * TAN, span = Math.min(w, d), along = w >= d, yR = F + Ht + .2 + span / 2 * TAN;
    if (along) {
      quad([[x - .5, yE, z - ov], [x + w + .5, yE, z - ov], [x + w + .5, yR, z + d / 2], [x - .5, yR, z + d / 2]], mat.galva, g);
      quad([[x - .5, yE, z + d + ov], [x - .5, yR, z + d / 2], [x + w + .5, yR, z + d / 2], [x + w + .5, yE, z + d + ov]], mat.galva, g);
      box(w + 1.2, .12, .5, mat.galva, x + w / 2, yR + .04, z + d / 2, g, true, 4);
    } else {
      quad([[x - ov, yE, z - .5], [x + w / 2, yR, z - .5], [x + w / 2, yR, z + d + .5], [x - ov, yE, z + d + .5]], mat.galva, g);
      quad([[x + w + ov, yE, z - .5], [x + w + ov, yE, z + d + .5], [x + w / 2, yR, z + d + .5], [x + w / 2, yR, z - .5]], mat.galva, g);
      box(.5, .12, d + 1.2, mat.galva, x + w / 2, yR + .04, z + d / 2, g, true, 4);
    }
    parent.add(g); return g;
  }

  /* ================= RUANG GANTI (38-44, 46-50) dengan dua pintu, bak celup kaki ================= */
  function ruangGanti(parent) {
    const x = 38, z = 46, w = 6, d = 4, Ht = 3, F = .3, g = new THREE.Group();
    box(w, F, d, mat.beton, x + w / 2, F / 2, z + d / 2, g);
    const dw = 1.0, dh = 2.15;
    // dinding selatan (z=46) dan utara (z=50) dengan celah pintu di x=39 (S) dan x=43 (N); dinding timur-barat penuh
    const sisi = (zz, dx, tebal = .22) => { box(dx - dw / 2 - x, Ht, tebal, mat.plester, (x + dx - dw / 2) / 2, F + Ht / 2, zz, g); box(x + w - (dx + dw / 2), Ht, tebal, mat.plester, (x + w + dx + dw / 2) / 2, F + Ht / 2, zz, g); box(dw, Ht - dh, tebal, mat.plester, dx, F + dh + (Ht - dh) / 2, zz, g); };
    sisi(z + .11, 39); sisi(z + d - .11, 43);
    box(.22, Ht, d, mat.plester, x + .11, F + Ht / 2, z + d / 2, g); box(.22, Ht, d, mat.plester, x + w - .11, F + Ht / 2, z + d / 2, g);
    box(w + .1, .22, d + .1, mat.beton, x + w / 2, F + Ht - .1, z + d / 2, g);
    box(w - .4, .05, d - .4, M0(0x2b2f2c), x + w / 2, F + .03, z + d / 2, g, false);               // lantai dalam gelap
    // bangku & loker di dalam
    box(.5, .45, 3, mat.kayu, x + 1.0, F + .25, z + d / 2, g, false); box(.5, 2.0, 1.2, M0(0x5b6b73, { metalness: .4 }), x + w - .7, F + 1.2, z + d / 2, g, false);
    // daun pintu berengsel
    const daun = (dx, zz, hingeSign, nama) => { const piv = new THREE.Group(); piv.position.set(dx + hingeSign * dw / 2, F, zz); const l = box(dw - .04, dh - .04, .06, mat.kayu, -hingeSign * dw / 2, dh / 2, 0, piv, true, 1.5); g.add(piv); return piv; };
    H.rgS = daun(39, z + .02, 1, 'S'); H.rgN = daun(43, z + d - .02, -1, 'N');
    // atap
    const ov = .8, yE = F + Ht + .2 - ov * TAN, yR = F + Ht + .2 + d / 2 * TAN;
    quad([[x - .5, yE, z - ov], [x + w + .5, yE, z - ov], [x + w + .5, yR, z + d / 2], [x - .5, yR, z + d / 2]], mat.galva, g);
    quad([[x - .5, yE, z + d + ov], [x - .5, yR, z + d / 2], [x + w + .5, yR, z + d / 2], [x + w + .5, yE, z + d + ov]], mat.galva, g);
    box(w + 1.2, .12, .5, mat.galva, x + w / 2, yR + .04, z + d / 2, g, true, 4);
    // bak celup kaki disinfektan di luar pintu utara
    box(1.7, .16, 1.0, mat.beton, 43, .08 + .3 * 0, z + d + .7, g); box(1.5, .05, .8, mat.air, 43, .17, z + d + .7, g, false);
    box(1.2, .1, 1.0, mat.beton, 39, .05, z - .55, g, false);                                       // keset depan pintu selatan
    parent.add(g); return g;
  }

  /* ================= KAWASAN ================= */
  function kawasan() {
    const g = dunia;
    plane(200, 520, mat.rumput, 50, -.05, 190, g, 6);
    plane(180, 10, mat.aspal, 50, .0, -9, g, 4); plane(180, .25, M0(0xe8e0c0, { roughness: .7 }), 50, .004, -9, g);   // jalan desa + marka
    plane(100, 50, mat.paving, 50, .012, 25, g, 3);                                                               // halaman servis
    plane(4, 330, mat.beton, 98, .02, 165, g, 3); plane(4, 157.5, mat.beton, 49, .02, 128.75, g, 3);
    plane(10, 50, mat.paving, 49, .02, 25, g, 3);
    // zona servis
    const S = [['Pos jaga', 41, 1.5, 4, 3], ['Parkir', 4, 4, 18, 14, 'parkir'], ['Kantor', 26, 4, 8, 6], ['Rumah telur', 32, 15, 12, 8], ['Menara tandon', 4, 24, 4, 4, 'tandon'],
               ['Mes anak kandang', 12, 30, 12, 8], ['Lantai jemur', 54, 3, 40, 18, 'jemur'], ['Rumah pakan', 54, 25, 16, 12], ['Gudang jagung', 74, 25, 20, 12], ['Gudang pakan', 54, 40, 20, 10]];
    S.forEach(([n, x, z, w, d, t]) => {
      if (t === 'parkir') plane(w, d, mat.beton, x + w / 2, .03, z + d / 2, g);
      else if (t === 'jemur') box(w, .15, d, mat.lantaiJemur, x + w / 2, .08, z + d / 2, g, false);
      else if (t === 'tandon') { [[0, 0], [1.8, 0], [0, 1.8], [1.8, 1.8]].forEach(([a, b]) => box(.2, 6, .2, mat.beton, x + 1 + a, 3, z + 1 + b, g)); box(2.4, .15, 2.4, mat.beton, x + 1.9, 6.05, z + 1.9, g);
        [0, 1.2].forEach(a => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.68, .68, 1.7, 20), M0(0x2c5d8f, { roughness: .4 })); c.position.set(x + 1.3 + a, 7, z + 1.9); c.castShadow = true; g.add(c); }); }
      else bangunan(g, x, z, w, d);
    });
    ruangGanti(g);
    // pintu gudang pakan sisi utara (z=50) dan pintu mes
    box(1.6, 2.3, .14, mat.gelap, 64.6, .3 + 1.15, 50.04, g, false);
    // zona kandang
    const cols = [[2, 47], [51, 96]], kx = [4.5, 53.5];
    for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
      const yk = 53 + 51.5 * r, k = kandang(c === 0 && r === 0, c * 3 + r); k.rotation.y = Math.PI; k.position.set(kx[c] + 40, 0, yk + 10); g.add(k); H.kandangs.push(k);
      umbaran(g, cols[c][0], yk + 10, 45, 38, c * 3 + r);
    }
    pagar(g, [[46, 50], [2, 50], [2, 207.5], [92, 207.5]]); pagar(g, [[96, 207.5], [96, 50], [74, 50]]); pagar(g, [[54, 50], [51, 50]]);
    // zona kotor
    [[78, 213, 16, 10, { open: true }], [62, 213, 12, 8, {}], [82, 230, 8, 6, {}]].forEach(([x, z, w, d, o]) => bangunan(g, x, z, w, d, o));
    plane(54, 35, mat.hijau, 29, .03, 227.5, g, 6);
    { for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) H.pohon.push({ x: 5 + i * 6, z: 214 + j * 7, s: .45, kebun: 1 }); }
    // kebun jagung
    const rt = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#c6b77a'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#7fae4a'; for (let y = 0; y < 64; y += 16) q.fillRect(0, y, 64, 9); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    [[2, 248, 45, 52], [51, 248, 45, 52], [51, 303, 45, 27]].forEach(([x, z, w, d]) => { const t = rt.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4); plane(w, d, new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), x + w / 2, .04, z + d / 2, g); });
    plane(30, 20, M0(0x9b8a63), 21, .02, 316, g); plane(26, 16, mat.air, 21, .06, 316, g); bangunan(g, 40, 313, 3, 3);
    for (let i = 0; i < 17; i++) for (let j = 0; j < 2; j++) H.pohon.push({ x: 3 + i * 6 + j * 3, z: 333 + j * 6, s: .9, sabuk: 1 });
    // sungai
    const sh = new THREE.Shape(), top = [], bot = [];
    for (let i = 0; i <= 40; i++) { const x = -30 + i * 4, yu = 346 - 5 * Math.sin(Math.PI * (x + 10) / 70); top.push([x, yu]); bot.push([x, yu + 17]); }
    sh.moveTo(top[0][0], -top[0][1]); top.forEach(([x, y]) => sh.lineTo(x, -y)); bot.reverse().forEach(([x, y]) => sh.lineTo(x, -y));
    const river = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat.air); river.rotation.x = -Math.PI / 2; river.position.y = .05; g.add(river);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) H.pohon.push({ x: 4 + i * 6.2 + (j % 2) * 3, z: 372 + j * 7, s: .8, seberang: 1 });
    // pagar keliling
    pagar(g, [[46, 0], [0, 0], [0, 343]]); pagar(g, [[54, 0], [96, 0]]); pagar(g, [[100, 0], [100, 350]]);
    // pohon pinggir jalan & halaman servis
    [[8, 20], [10, 40], [30, 44], [60, 14], [92, 18], [92, 42], [28, 30], [48, 32], [100, 6]].forEach(([x, z], i) => H.pohon.push({ x, z, s: .75 + (i % 3) * .08, servis: 1 }));
    // tiang lampu hangat (langkah 6): di halaman servis, ruang ganti, pintu gudang, dekat kandang L1
    [[36, 44], [46, 44.5], [66, 52], [47, 53], [24, 28], [40, 8], [70, 8]].forEach(([x, z]) => { box(.12, 4.6, .12, M0(0x2d2f31), x, 2.3, z, g); box(.5, .08, .12, M0(0x2d2f31), x + .2, 4.55, z, g); H.lampu.push([x + .42, 4.4, z]);
      const bola = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); bola.position.set(x + .42, 4.4, z); bola.userData.lampu = 1; g.add(bola); });
    // bangku istirahat di depan mes
    box(1.9, .1, .5, mat.kayu, 15.0, .55, 28.85, g); [14.3, 15.7].forEach(x => box(.1, .5, .45, mat.kayu, x, .27, 28.85, g, false));
    // gerobak sorong / bak sampah dll ditambahkan oleh adegan
    H.pdoors = H.kandangs[0].userData.pdoors; H.tirai = H.kandangs[0].userData.tirai;
    // penyesuaian L1: tirai utara menutup penuh; pintu utama timur terbuka
    H.tirai.scale.x = 2; H.tirai.position.x = 20;
    return g;
  }
  function papanNama(teks, w, h, x, y, z, ry, warna = '#1f5a3a') {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
    g.fillStyle = warna; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#f3c76b'; g.lineWidth = 10; g.strokeRect(14, 14, c.width - 28, c.height - 28);
    g.fillStyle = '#fff'; g.font = `800 ${Math.round(c.height * .42)}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(teks, c.width / 2, c.height / 2 + 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), [M0(0x222), M0(0x222), M0(0x222), M0(0x222), new THREE.MeshStandardMaterial({ map: t, roughness: .55 }), M0(0x333)]);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; dunia.add(m); return m; }
  function tandai() {
    // gerbang depan: dua tiang dan papan nama
    [46, 54].forEach(x => box(.35, 3.6, .35, mat.beton, x, 1.8, 0, dunia)); box(8.4, .3, .4, mat.beton, 50, 3.7, 0, dunia); papanNama('ADEVA FARM', 5.2, 1.1, 50, 4.5, 0, 0);
    papanNama('RUANG GANTI', 2.6, .5, 39, 3.4, 45.85, Math.PI); papanNama('CELUP KAKI WAJIB', 2.8, .5, 43, 3.4, 50.15, 0, '#a83228');
    papanNama('GUDANG PAKAN', 3.6, .6, 64.6, 3.9, 50.1, 0); papanNama('RUMAH TELUR', 3.6, .6, 38, 3.9, 14.85, Math.PI); papanNama('MES ANAK KANDANG', 4.2, .6, 18, 3.9, 29.85, Math.PI); papanNama('KANTOR', 2.4, .55, 30, 3.9, 3.85, Math.PI);
  }
  tandai();
  kawasan();
  return { dunia, H, mat, T, helper: { box, plane, quad, pagar, M0, mk, kawatMat } };
}
