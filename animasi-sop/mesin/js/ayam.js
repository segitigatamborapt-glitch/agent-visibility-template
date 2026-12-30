// Ayam KUB (model Rocketbox) -- pose dipanggang jadi geometri statis, dirender sebagai InstancedMesh per pose
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { rng, lerp, clamp, smooth, hash } from './util.js';

const D = Math.PI / 180, AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const qA = (a, deg) => new THREE.Quaternion().setFromAxisAngle(AX[a], deg * D);
export const POSE_NAMA = ['idle', 'lookL', 'lookR', 'peck1', 'peck2', 'peck3', 'walk0', 'walk1', 'walk2', 'walk3', 'scratch'];
const POSE = {
  idle: {}, lookL: { hy: 38, ny: 14, neck: 6 }, lookR: { hy: -38, ny: -14, neck: 6 },
  peck1: { body: 8, neck: 22, head: 18 }, peck2: { body: 18, neck: 40, head: 28 }, peck3: { body: 28, neck: 58, head: 34 },
  walk0: { thL: 28, thR: -24, clL: 8, clR: 30, neck: -4, body: 2 }, walk1: { thL: 6, thR: -4, clL: 34, clR: 4, neck: 0 },
  walk2: { thL: -24, thR: 28, clL: 30, clR: 8, neck: -4, body: 2 }, walk3: { thL: -4, thR: 6, clL: 4, clR: 34, neck: 0 },
  scratch: { thL: 62, clL: 70, body: -4, neck: 6, thR: -6 },
};

let cache = null;
export async function muatAyam() {
  if (cache) return cache;
  const L = new FBXLoader(), f = await L.loadAsync('https://aset.lokal/aset/rb/Bird_Chicken_Brown_01.fbx');
  const tl = new THREE.TextureLoader(); const map = tl.load('https://aset.lokal/aset/rb/chicken_brown_color.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bump = tl.load('https://aset.lokal/aset/rb/chicken_brown_bump.jpg');
  const root = SkeletonUtils.clone(f); root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root), sk = .4 / (bb.max.y - bb.min.y); root.scale.setScalar(sk); root.updateMatrixWorld(true);
  let mesh = null; const b = {}; root.traverse(o => { if (o.isSkinnedMesh) mesh = o; if (o.isBone) b[o.name.replace(/^chicken_|^Bip01_?/, '') || 'Root'] = o; });
  const rinv = root.getWorldQuaternion(new THREE.Quaternion()).invert(); const C = {}; for (const k in b) C[k] = b[k].getWorldQuaternion(new THREE.Quaternion()).premultiply(rinv);
  const LP = { Pelvis: 'Root', Spine: 'Pelvis', Neck: 'Spine', Neck1: 'Neck', Neck2: 'Neck1', Head: 'Neck2', L_Thigh: 'Pelvis', R_Thigh: 'Pelvis', L_Calf: 'L_Thigh', R_Calf: 'R_Thigh', L_Foot: 'L_Calf', R_Foot: 'R_Calf' };
  const urut = Object.keys(LP), rel = {}; for (const k of urut) rel[k] = C[LP[k]].clone().invert().multiply(C[k]);
  const real = k => { const o = b[k].parent; for (const j in b) if (b[j] === o) return j; return null; };
  const geos = {};
  for (const nm of POSE_NAMA) {
    const p = POSE[nm], d = {};
    d.Pelvis = qA('x', p.body || 0); d.Neck = qA('x', p.neck || 0).multiply(qA('y', p.ny || 0)); d.Neck1 = qA('x', (p.neck || 0) * .5); d.Neck2 = qA('x', (p.neck || 0) * .3); d.Head = qA('x', p.head || 0).multiply(qA('y', p.hy || 0));
    d.L_Thigh = qA('x', p.thL || 0); d.R_Thigh = qA('x', p.thR || 0); d.L_Calf = qA('x', -(p.clL || 0)); d.R_Calf = qA('x', -(p.clR || 0));
    const W = { Root: C.Root.clone() };
    for (const k of urut) W[k] = (d[k] || new THREE.Quaternion()).clone().multiply(W[LP[k]]).multiply(rel[k]);
    for (const k of urut) { const pr = real(k); b[k].quaternion.copy((pr ? (W[pr] || C[pr]) : C.Root).clone().invert().multiply(W[k])); }
    root.updateMatrixWorld(true); mesh.skeleton.update();
    // panggang: posisi vertex setelah skinning, ke ruang dunia (root di origin)
    const g0 = mesh.geometry, n = g0.attributes.position.count, pos = new Float32Array(n * 3), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', g0.attributes.uv); g.setIndex(g0.index); g.computeVertexNormals(); g.computeBoundingSphere(); geos[nm] = g;
  }
  // geser agar telapak kaki di y=0 dan badan menghadap +z
  const g = geos.idle; g.computeBoundingBox(); const minY = g.boundingBox.min.y; for (const nm in geos) { geos[nm].translate(0, -minY, 0); geos[nm].computeBoundingSphere(); }
  // versi murah: badan elips + kepala + ekor (jauh dari kamera)
  const lo = new THREE.BufferGeometry(); { const parts = [];
    const e = (r, sx, sy, sz, x, y, z) => { const s = new THREE.SphereGeometry(r, 8, 6); s.scale(sx, sy, sz); s.translate(x, y, z); parts.push(s); };
    e(.1, 1, 1.1, 1.5, 0, .2, 0); e(.045, 1, 1.2, 1, 0, .33, .11); e(.03, 1, 1, 1.2, 0, .3, .16); e(.06, .5, 1.4, 1.2, 0, .24, -.17);
    const pos = [], uv = [], idx = []; let off = 0; for (const s of parts) { const p = s.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(.5, .5); } for (const i of s.index.array) idx.push(i + off); off += p.count; }
    lo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lo.setIndex(idx); lo.computeVertexNormals(); }
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: .85 });
  cache = { geos, lo, mat, map }; return cache;
}

/* ======================= kawanan: perilaku dan render ======================= */
const KX = [4.5, 53.5], COLS = [2, 51], PU = [6, 10, 14, 18, 22, 26, 30, 34];
export const unitInfo = u => { const c = u < 3 ? 0 : 1, r = u % 3, yk = 53 + 51.5 * r; return { c, r, yk, kx: KX[c], ux: COLS[c],
  dalam: { x0: KX[c] + 1.2, x1: KX[c] + 38.8, z0: yk + 1.3, z1: yk + 8.7 }, luar: { x0: COLS[c] + 1.5, x1: COLS[c] + 43.5, z0: yk + 11.5, z1: yk + 47 },
  pintu: j => ({ x: KX[c] + 40 - PU[j], zIn: yk + 9.3, zOut: yk + 11 }) }; };
const R = (id, k, s) => hash(id, k, s);
const MAKS = 900, ALAS = .31;

export class Kawanan {
  constructor(scene, aset, jumlah = [800, 480, 480, 480, 480, 480]) {
    this.aset = aset; this.hens = []; const rn = rng(42);
    jumlah.forEach((n, u) => { for (let i = 0; i < n; i++) this.hens.push({ id: this.hens.length, u, ph: rn() * 100, per: 4 + rn() * 4.5, pintu: Math.floor(rn() * 8), delay: rn(), tint: rn() }); });
    this.mesh = {}; const tint = [new THREE.Color(1.45, 1.4, 1.3), new THREE.Color(.8, .76, .72), new THREE.Color(1.8, 1.65, 1.3), new THREE.Color(1.2, 1.05, .9), new THREE.Color(2.6, 2.55, 2.5)];
    this.tintC = tint;
    const mk = (g, cap, shadow) => { const m = new THREE.InstancedMesh(g, aset.mat, cap); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); scene.add(m); return m; };
    for (const nm of POSE_NAMA) this.mesh[nm] = mk(aset.geos[nm], MAKS, true);
    this.lo = mk(aset.lo, 4000, false);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._f = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._sp = new THREE.Sphere();
  }
  // posisi & perilaku satu ayam pada waktu t. mode: 'in'|'out'|'exit'|'enter'|'feed'; ctx: {pekerja:{x,z}, tauPintu:{j:detik}, tau, unit0Mode}
  keadaan(h, t, mode, ctx, hasil) {
    const u = unitInfo(h.u), per = h.per, k = Math.floor((t + h.ph) / per), ph = ((t + h.ph) / per) - k;
    const tStay = .55, jalan = ph > tStay ? smooth((ph - tStay) / (1 - tStay)) : 0, bergerak = ph > tStay && ph < 1;
    const spot = (kk, m) => {
      const rg = m === 'out' ? u.luar : u.dalam; let rx = R(h.id, kk, 1), rz = R(h.id, kk, 2); if (m === 'out') rz = Math.pow(rz, 1.5);
      let x = rg.x0 + (rg.x1 - rg.x0) * rx, z = rg.z0 + (rg.z1 - rg.z0) * rz;
      if (m === 'feed' && ctx.pekerja) { const a = R(h.id, kk, 3) * 6.283, rr = 1 + R(h.id, kk, 4) * 3.2; x = ctx.pekerja.x + Math.cos(a) * rr; z = ctx.pekerja.z + Math.sin(a) * rr; x = clamp(x, u.dalam.x0, u.dalam.x1); z = clamp(z, u.dalam.z0, u.dalam.z1); }
      return [x, z];
    };
    const base = mode === 'feed' ? 'feed' : (mode === 'out' ? 'out' : 'in');
    let [x0, z0] = spot(k, base), [x1, z1] = spot(k + 1, base);
    let x = lerp(x0, x1, jalan), z = lerp(z0, z1, jalan), hd = Math.atan2(x1 - x0, z1 - z0);
    let walk = bergerak && Math.hypot(x1 - x0, z1 - z0) > .4, kj = 1;
    if (mode === 'exit' || mode === 'enter') {
      const pj = u.pintu(h.pintu), dur = 5 + h.tint * 3, buka = ctx.tauPintu ? (ctx.tauPintu[h.pintu] ?? 0) : 0, mulai = mode === 'exit' ? buka + .4 + h.delay * 5.5 : h.delay * 5;
      const f = clamp((ctx.tau - mulai) / dur);
      const [ia, ib] = spot(k, 'in'), [oa, ob] = spot(k, 'out');
      const A = [ia, ib], B = [pj.x, pj.zIn], Cc = [pj.x, pj.zOut], Dd = [oa, ob];
      const pts = mode === 'exit' ? [A, B, Cc, Dd] : [Dd, Cc, B, A], Ls = [Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), 1.7, Math.hypot(pts[3][0] - pts[2][0], pts[3][1] - pts[2][1])], T = Ls[0] + Ls[1] + Ls[2];
      let d = f * T, i = 0; while (i < 2 && d > Ls[i]) { d -= Ls[i]; i++; }
      const s = Ls[i] > 0 ? clamp(d / Ls[i]) : 0; x = lerp(pts[i][0], pts[i + 1][0], s); z = lerp(pts[i][1], pts[i + 1][1], s); hd = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      if (f <= 0) { [x, z] = pts[0]; walk = false; hd = R(h.id, k, 5) * 6.28; } else if (f < 1) { walk = true; } else { [x, z] = pts[3]; walk = false; hd = R(h.id, k, 5) * 6.28; }
    } else if (!bergerak) hd = R(h.id, k, 6) * 6.28 + (ph < tStay ? 0 : 0);
    // menghindari pekerja
    if (ctx.pekerja) { const dx = x - ctx.pekerja.x, dz = z - ctx.pekerja.z, dd = Math.hypot(dx, dz); if (dd < 1.1 && dd > 1e-4) { const pu = (1.1 - dd) / 1.1; x += dx / dd * pu * 1.1; z += dz / dd * pu * 1.1; hd = Math.atan2(dx, dz); } }
    // pose
    let pose; const tt = t * 2 + h.ph;
    if (walk) pose = 'walk' + (Math.floor(tt * 2.2) % 4);
    else { const c = Math.floor((t + h.ph * 3) / 1.1) + h.id, r = R(c, h.id, 7); pose = r < .45 ? 'peck' + (1 + Math.floor((t * 4 + h.ph) % 3)) : r < .6 ? 'lookL' : r < .75 ? 'lookR' : r < .82 ? 'scratch' : 'idle'; if (pose.startsWith('peck') && (Math.floor(t * 3 + h.ph) % 2)) pose = 'peck1'; }
    // lantai kandang (sekam) 0,31 m di atas tanah; turun mengikuti jalur pintu pop-door (zIn -> zOut) ke tanah umbaran
    hasil.y = ALAS * (1 - smooth(clamp((z - (u.yk + 9.3)) / 1.7)));
    hasil.x = x; hasil.z = z; hasil.h = hd; hasil.pose = pose;
  }
  update(t, kamera, ctx) {
    this._pm.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse); this._f.setFromProjectionMatrix(this._pm);
    for (const nm of POSE_NAMA) this.mesh[nm].count = 0; this.lo.count = 0;
    const cp = kamera.position, h = {}; const jam = ctx.jam;
    for (const e of this.hens) {
      const luar = jam > 8.55 && jam < 15.66; let mode = luar ? 'out' : 'in';
      if (e.u === 0 && ctx.mode0) mode = ctx.mode0;
      this.keadaan(e, t, mode, e.u === 0 ? ctx : { ...ctx, pekerja: null, tauPintu: null }, h);
      const dx = h.x - cp.x, dz = h.z - cp.z, dist = Math.hypot(dx, dz, cp.y - .2);
      if (dist > 170) continue; this._sp.set(this._p.set(h.x, h.y + .2, h.z), .5); if (!this._f.intersectsSphere(this._sp)) continue;
      this._q.setFromAxisAngle(AX.y, h.h); this._s.setScalar(.88 + e.tint * .2); this._m.compose(this._p.set(h.x, h.y, h.z), this._q, this._s);
      const ti = this.tintC[e.tint < .5 ? 0 : e.tint < .68 ? 3 : e.tint < .82 ? 2 : e.tint < .93 ? 1 : 4];
      const m = dist < 38 ? this.mesh[h.pose] : this.lo; if (m.count >= m.instanceMatrix.count) continue;
      m.setMatrixAt(m.count, this._m); m.instanceColor.setXYZ(m.count, ti.r, ti.g, ti.b); m.count++;
    }
    for (const nm of POSE_NAMA) { const m = this.mesh[nm]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    this.lo.instanceMatrix.needsUpdate = true; this.lo.instanceColor.needsUpdate = true;
  }
}
