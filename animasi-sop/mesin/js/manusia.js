// Tokoh manusia (Microsoft Rocketbox, MIT): pemuatan, rig FK berbasis rotasi ruang-karakter, dan pose berparameter derajat
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { lerp, clamp, smooth } from './util.js';

const D = Math.PI / 180, AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const qA = (a, deg) => new THREE.Quaternion().setFromAxisAngle(AX[a], deg * D);
export const TINGGI = { gard: 1.70, chef: 1.60, deli: 1.72 };
const BERKAS = { gard: ['Gardener_Male_01', 'm106', ''], chef: ['Chef_Female_01', 'f110', '_a'], deli: ['Delivery_Male_01', 'm112', ''] };
const loader = new FBXLoader(), texL = new THREE.TextureLoader(); const cache = {};
const tekstur = async (n, srgb = true) => { const t = await texL.loadAsync('https://aset.lokal/aset/rb/' + n); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };

export async function muatSumber(jenis) {
  if (cache[jenis]) return cache[jenis];
  const [nama, kode, suf] = BERKAS[jenis]; const f = await loader.loadAsync(`https://aset.lokal/aset/rb/${nama}.fbx`);
  const tex = { body: await tekstur(`${kode}_body_color.jpg`), bodyN: await tekstur(`${kode}_body_normal.jpg`, false), head: await tekstur(`${kode}_head_color${suf}.jpg`), headN: await tekstur(`${kode}_head_normal${suf}.jpg`, false) };
  if (jenis === 'gard') tex.opac = await tekstur('m106_opacity_color.png', false);
  tex.casual = null;
  return (cache[jenis] = { f, tex });
}

const KULIT = new THREE.Color(.86, .7, .58);
// bangun satu tokoh dari sumber; kembalikan objek H dengan R (grup dunia), bones, rig, dan fungsi pose
export async function buatManusia(jenis, opsi = {}) {
  const { f, tex } = await muatSumber(jenis);
  const root = SkeletonUtils.clone(f); root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root);
  const sk = TINGGI[jenis] / (bb.max.y - bb.min.y); root.scale.setScalar(sk);
  const R = new THREE.Group(); R.add(root); root.updateMatrixWorld(true);
  // bahan
  const bahan = {};
  root.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    const ms = [].concat(o.material).map(m => {
      const n = m.name || ''; if (bahan[n]) return bahan[n];
      let M;
      if (/opacity/.test(n)) M = new THREE.MeshStandardMaterial({ map: tex.head, alphaMap: tex.opac, transparent: true, alphaTest: .45, side: THREE.DoubleSide, roughness: .8, color: 0x3a2c22 });
      else if (/head/.test(n)) M = new THREE.MeshStandardMaterial({ map: tex.head, normalMap: tex.headN, normalScale: new THREE.Vector2(.8, .8), roughness: .62, color: KULIT.clone() });
      else M = new THREE.MeshStandardMaterial({ map: tex.body, normalMap: tex.bodyN, normalScale: new THREE.Vector2(1, 1), roughness: .82 });
      M.name = n; return (bahan[n] = M);
    });
    o.material = Array.isArray(o.material) ? ms : ms[0]; });
  // tulang berdasarkan nama kanonik
  const b = {}; const kanon = n => n.replace(/^Bip01_?/, '').replace(/^L_/, 'L').replace(/^R_/, 'R');
  root.traverse(o => { if (o.isBone) b[kanon(o.name) || 'Root'] = o; });
  const rootInv = new THREE.Quaternion().copy(root.getWorldQuaternion(new THREE.Quaternion())).invert();
  const C = {}; for (const k in b) C[k] = b[k].getWorldQuaternion(new THREE.Quaternion()).premultiply(rootInv);
  const wp = k => b[k].getWorldPosition(new THREE.Vector3());
  // arah lengan saat diam (A-pose) -> rotasi agar lengan tegak ke bawah
  const down = {};
  for (const s of ['L', 'R']) { const a = wp(s + 'UpperArm'), fa = wp(s + 'Forearm'); down[s] = new THREE.Quaternion().setFromUnitVectors(fa.sub(a).normalize().applyQuaternion(rootInv), new THREE.Vector3(0, -1, 0)); }
  // induk logis (paha anak tulang belakang di FBX; kita pakai Pelvis agar lenturan badan tidak ikut memutar kaki)
  const LP = { Pelvis: 'Root', Spine: 'Pelvis', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck', LClavicle: 'Neck', RClavicle: 'Neck', LUpperArm: 'LClavicle', RUpperArm: 'RClavicle', LForearm: 'LUpperArm', RForearm: 'RUpperArm', LHand: 'LForearm', RHand: 'RForearm',
    LThigh: 'Pelvis', RThigh: 'Pelvis', LCalf: 'LThigh', RCalf: 'RThigh', LFoot: 'LCalf', RFoot: 'RCalf', LToe0: 'LFoot', RToe0: 'RFoot' };
  const urut = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LClavicle', 'RClavicle', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm', 'LHand', 'RHand', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LFoot', 'RFoot', 'LToe0', 'RToe0'];
  const rel = {}; for (const k of urut) rel[k] = C[LP[k]].clone().invert().multiply(C[k]);   // rotasi diam relatif induk logis
  const hipsY = b.Pelvis.position.y; const footH = { L: wp('LFoot').y, R: wp('RFoot').y }, toeH = { L: wp('LToe0').y, R: wp('RToe0').y };
  const H = { jenis, R, root, b, C, rel, down, LP, urut, hipsY, footH, toeH, sk, bahan, mask: null, grip: { L: new THREE.Group(), R: new THREE.Group() } };
  H.grip.L.name = 'gripL'; H.grip.R.name = 'gripR'; R.add(H.grip.L, H.grip.R);
  return H;
}

// ------- pose: p = {bend,twist,headX,headY, shL,szL,elL, shR,szR,elR, hpL,hpR,knL,knR,anL,anR, py}
const Wp = new Map();
export function terapkanPose(H, p) {
  const d = {};   // delta rotasi ruang-karakter per tulang
  const bend = p.bend || 0, tw = p.twist || 0;
  d.Spine = qA('x', bend * .3).multiply(qA('y', tw * .33)); d.Spine1 = qA('x', bend * .35).multiply(qA('y', tw * .33)); d.Spine2 = qA('x', bend * .35).multiply(qA('y', tw * .34));
  d.Neck = qA('x', (p.headX || 0) * .4).multiply(qA('y', (p.headY || 0) * .4)); d.Head = qA('x', (p.headX || 0) * .6).multiply(qA('y', (p.headY || 0) * .6));
  d.LUpperArm = qA('x', -(p.shL || 0)).multiply(qA('z', (p.szL ?? 4) - 4)).multiply(H.down.L);
  d.RUpperArm = qA('x', -(p.shR || 0)).multiply(qA('z', -((p.szR ?? 4) - 4))).multiply(H.down.R);
  d.LForearm = qA('x', -(p.elL || 0)); d.RForearm = qA('x', -(p.elR || 0));
  d.LThigh = qA('x', -(p.hpL || 0)); d.RThigh = qA('x', -(p.hpR || 0));
  d.LCalf = qA('x', p.knL || 0); d.RCalf = qA('x', p.knR || 0);
  d.LFoot = qA('x', p.anL || 0); d.RFoot = qA('x', p.anR || 0);
  const W = { Root: H.C.Root.clone() };
  for (const k of H.urut) {
    const par = W[H.LP[k]];
    W[k] = (d[k] || new THREE.Quaternion()).clone().multiply(par).multiply(H.rel[k]);
  }
  // lokal = (induk nyata)^-1 * W
  const real = k => { const o = H.b[k].parent; for (const j in H.b) if (H.b[j] === o) return j; return null; };
  for (const k of H.urut) {
    const pr = real(k); const Wpar = pr ? (W[pr] || H.C[pr]) : H.C.Root;
    H.b[k].quaternion.copy(Wpar.clone().invert().multiply(W[k]));
  }
  // tinggi pinggul
  H.b.Root.position.y = H.b.Root.userData.y0 ??= H.b.Root.position.y; H.b.Root.position.y = H.b.Root.userData.y0 + H.hipsY * ((p.py ?? .96) / .96 - 1);
  H.root.updateMatrixWorld(true);
}
// letakkan telapak kaki di tanah (y = 0 relatif R): geser R.y
export function tapakKaki(H, tanah = 0) {
  H.R.updateMatrixWorld(true);
  const y = k => H.b[k].getWorldPosition(new THREE.Vector3()).y - (H.R.position.y);
  const m = Math.min(y('LToe0') - H.toeH.L * H.sk, y('RToe0') - H.toeH.R * H.sk, y('LFoot') - H.footH.L * H.sk, y('RFoot') - H.footH.R * H.sk);
  H.R.position.y = tanah - m;
}

/* ---------- pakaian & warna kulit (tekstur didaur ulang di kanvas) ---------- */
function daurTeks(t, fn, flipY) {
  const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, hsl = {}, col = new THREE.Color();
  for (let i = 0; i < a.length; i += 4) { col.setRGB(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255); col.getHSL(hsl); fn(hsl, col, (i >> 2) % c.width, ((i >> 2) / c.width) | 0); a[i] = Math.min(255, col.r * 255); a[i + 1] = Math.min(255, col.g * 255); a[i + 2] = Math.min(255, col.b * 255); }
  g.putImageData(d, 0, 0); const o = new THREE.CanvasTexture(c); o.colorSpace = THREE.SRGBColorSpace; o.flipY = t.flipY; o.anisotropy = 8; o.wrapS = t.wrapS; o.wrapT = t.wrapT; return o;
}
const _sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const leher = (h, c, x, y) => { if (x > 880 && x < 1160 && y > 800 && y < 1080 && h.s < .12 && h.l > .35) { const k = h.l / .62; c.setRGB(.6 * k, .44 * k, .35 * k); return true; } return false; };
export function sesuaikanKulit(H) {   // kurir (m112): wajah terlalu gelap, tangan pucat, leher abu-abu -> sawo matang
  if (H.jenis !== 'deli' || H._kulit) return; H._kulit = true; const bm = H.bahan.m112_body, hm = H.bahan.m112_head;
  hm.map = daurTeks(hm.map, (h, c) => { const f = 1 + .3 * _sm((c.r + c.g + c.b) / 3, .1, .28); c.r *= f; c.g *= f; c.b *= f * .96; }); hm.color.setRGB(1, 1, 1);
  bm.map = daurTeks(bm.map, (h, c, x, y) => {
    if (y > 1690 && (x < 600 || x > 1450) && h.h < .1 && h.s > .15 && h.l > .45) { c.r *= .81; c.g *= .8; c.b *= .79; }
    else if (y > 1730 && y < 1960 && x > 820 && x < 1260 && h.s < .1 && h.l > .3) { const k = c.r / .59; c.setRGB(.63 * k, .42 * k, .33 * k); } });
}
export function setPakaian(H, o) {
  if (H.jenis !== 'gard') return; const bm = H.bahan.m106_body; if (!H._asli) H._asli = bm.map;
  if (o === 'casual') {
    if (!H._casual) H._casual = daurTeks(H._asli, (h, c, x, y) => { if (leher(h, c, x, y)) return;
      if (h.s > .45 && h.h > .1 && h.h < .17) c.setHSL(.07, .35, h.l * .45);
      else if (h.h > .17 && h.h < .3 && h.s < .35 && h.l > .35) { const k = Math.min(1.3, h.l / .55); c.setRGB(.6 * k, .44 * k, .35 * k); }
      else if (h.h < .12 || h.h > .9) c.setHSL(.6, .38, Math.min(.75, h.l * 1.25)); });
    bm.map = H._casual;
  } else bm.map = H._asli;
  if (H.mask) H.mask.visible = o === 'kandang'; H.pakaian = o;
}
export function buatMasker(H) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.075, 18, 8, Math.PI / 2 - 1.15, 2.3, 1.45, .66), new THREE.MeshStandardMaterial({ color: 0xeef2f3, roughness: .9, side: THREE.DoubleSide })); m.castShadow = true; H.mask = m; H.R.add(m); return m;
}
// posisi grip tangan + masker, dalam ruang H.R (grup karakter)
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export function perbaruiGrip(H) {
  H.R.updateMatrixWorld(true);
  for (const s of ['L', 'R']) { H.b[s + 'Hand'].getWorldPosition(_v); const f = H.b[s + 'Finger1']; if (f) { f.getWorldPosition(_w); _v.lerp(_w, .35); } H.R.worldToLocal(_v); H.grip[s].position.copy(_v); }
  if (H.mask) {
    const rq = H.R.getWorldQuaternion(new THREE.Quaternion()).invert(), W = H.b.Head.getWorldQuaternion(new THREE.Quaternion()).premultiply(rq), extra = W.multiply(H.C.Head.clone().invert());
    H.b.Head.getWorldPosition(_v); H.R.worldToLocal(_v); H.mask.position.copy(_v).add(new THREE.Vector3(0, 6.3 * H.sk, 6.5 * H.sk).applyQuaternion(extra)); H.mask.quaternion.copy(extra);
  }
}
