// Properti adegan: ember, garu, papan jalan, gerobak sorong, baki telur, troli, karung
import * as THREE from 'three';
import { rng } from './util.js';
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
const sh = o => { o.castShadow = true; o.receiveShadow = true; return o; };
const cyl = (r1, r2, h, m, seg = 16) => sh(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m));
const bx = (w, h, d, m) => sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));

export function buatEmber() { const g = new THREE.Group(), b = cyl(.17, .13, .3, M(0x2468c8, { roughness: .35 }), 20); b.position.y = -.15; g.add(b);
  const lip = sh(new THREE.Mesh(new THREE.TorusGeometry(.17, .012, 6, 24), M(0x1d54a6))); lip.rotation.x = Math.PI / 2; lip.position.y = -.005; g.add(lip);
  const h = sh(new THREE.Mesh(new THREE.TorusGeometry(.16, .008, 6, 16, Math.PI), M(0x9aa0a6, { metalness: .8, roughness: .3 }))); h.position.y = -.005; g.add(h); // gagang
  const p = cyl(.15, .15, .01, M(0xd9b565, { roughness: .9 })); p.position.y = -.03; g.add(p); return g; }
export function buatGaru() { const g = new THREE.Group(), tg = cyl(.018, .018, 1.7, M(0x9a6a3c)); tg.position.y = -.35; g.add(tg);
  const kp = bx(.5, .03, .06, M(0x7b8187, { metalness: .7, roughness: .4 })); kp.position.y = -1.2; g.add(kp); for (let i = 0; i < 9; i++) { const t = bx(.012, .14, .012, M(0x7b8187, { metalness: .7 })); t.position.set(-.22 + i * .055, -1.28, 0); g.add(t); } return g; }
export function buatPapan() { const g = new THREE.Group(), b = bx(.24, .008, .32, M(0xc89a62)); g.add(b); const k = bx(.2, .004, .28, M(0xf4f1e6)); k.position.y = .007; g.add(k);
  const c = bx(.07, .014, .03, M(0x8d949a, { metalness: .6 })); c.position.set(0, .012, -.14); g.add(c); return g; }
export function buatKarung() { const g = new THREE.Group(), m = M(0xe8dfc8, { roughness: .95 }); const s = sh(new THREE.Mesh(new THREE.CapsuleGeometry(.2, .42, 6, 12), m)); s.rotation.z = Math.PI / 2; s.scale.set(1, 1, .75); g.add(s);
  const ik = bx(.08, .02, .5, M(0xb23a2a)); ik.position.y = .03; ik.position.x = -.05; g.add(ik); return g; }
// gerobak sorong: pivot di sumbu roda; +z maju. group.userData.muat(n) / tip(k)
export function buatGerobak() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const bak = sh(new THREE.Mesh(new THREE.BoxGeometry(.62, .22, .8), M(0x1f4f95, { roughness: .45, metalness: .3 }))); bak.position.set(0, .5, .1); body.add(bak);
  const rd = cyl(.2, .2, .08, M(0x1c1c1c), 20); rd.rotation.z = Math.PI / 2; rd.position.set(0, .2, .55); g.add(rd); const hub = cyl(.07, .07, .1, M(0x888d92, { metalness: .8 })); hub.rotation.z = Math.PI / 2; hub.position.copy(rd.position); g.add(hub);
  [-1, 1].forEach(s => { const gg = cyl(.02, .02, 1.5, M(0x777d84, { metalness: .7 })); gg.rotation.x = Math.PI / 2 - .12; gg.position.set(s * .27, .55, -.4); body.add(gg); const gp = cyl(.026, .026, .14, M(0x222222)); gp.rotation.z = Math.PI / 2; gp.position.set(s * .27, .66, -1.12); body.add(gp); const kk = cyl(.015, .015, .5, M(0x777d84)); kk.position.set(s * .27, .25, -.35); g.add(kk); });
  const karung = []; for (let i = 0; i < 4; i++) { const k = buatKarung(); k.position.set(-.1 + (i % 2) * .2, .75 + Math.floor(i / 2) * .3, .1 - Math.floor(i / 2) * .12); k.rotation.y = (i % 2 ? .4 : -.3); body.add(k); karung.push(k); }
  const dung = sh(new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), M(0x5a4a38, { roughness: 1 }))); dung.scale.set(1, .55, 1.15); dung.position.set(0, .62, .1); body.add(dung);
  g.userData = { body, karung, dung, set(muat, n = 0, tip = 0) { karung.forEach((k, i) => k.visible = muat === 'sacks' && i < n); dung.visible = muat === 'dung'; if (muat === 'dung') { dung.scale.set(1, .15 + .45 * n, 1.15); dung.position.y = .6 + .06 * n; }
    body.position.set(0, 0, .55); body.rotation.x = 0; body.position.z = 0; g.userData.tip(tip); },
    tip(k) { body.rotation.x = -k * 1.0; body.position.y = k * .08; body.position.z = 0; } };
  return g;
}
// baki telur 6x5 = 30 butir; userData.set(n) menampilkan n butir
export function buatBaki() {
  const g = new THREE.Group(), tray = bx(.32, .03, .38, M(0xbfa06a, { roughness: .95 })); g.add(tray);
  const eg = new THREE.InstancedMesh(new THREE.SphereGeometry(.028, 10, 8), M(0xf0e2c8, { roughness: .6 }), 30); eg.castShadow = true; g.add(eg);
  const m4 = new THREE.Matrix4(); g.userData.set = n => { let c = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { if (c < n) { m4.makeScale(1, 1.25, 1).setPosition(-.13 + i * .052, .04, -.15 + j * .075); eg.setMatrixAt(c, m4); } else { m4.makeScale(0, 0, 0); eg.setMatrixAt(c, m4); } c++; } eg.instanceMatrix.needsUpdate = true; }; g.userData.set(30);
  return g;
}
// troli telur: dua roda, rak bertingkat penuh baki
export function buatTroli() {
  const g = new THREE.Group(), m = M(0x9ea5ab, { metalness: .7, roughness: .4 });
  const plat = bx(.8, .05, .6, m); plat.position.y = .22; g.add(plat);
  [-1, 1].forEach(s => { const r = cyl(.16, .16, .05, M(0x1c1c1c), 18); r.rotation.z = Math.PI / 2; r.position.set(s * .4, .16, 0); g.add(r); const t = bx(.03, 1.2, .03, m); t.position.set(s * .38, .8, -.28); g.add(t); });
  const h = bx(.8, .03, .03, m); h.position.set(0, 1.35, -.28); g.add(h);
  for (let k = 0; k < 6; k++) for (const [x, z] of [[-.2, -.05], [.2, -.05]]) { const b = buatBaki(); b.scale.setScalar(1.12); b.position.set(x, .27 + k * .05, z + .05); g.add(b); }
  return g;
}
export function buatBangku() { const g = new THREE.Group(), m = M(0xb07a3c, { roughness: .8 }); const d = bx(1.9, .08, .45, m); d.position.y = .5; g.add(d); [-.8, .8].forEach(x => { const k = bx(.08, .5, .4, m); k.position.set(x, .25, 0); g.add(k); }); return g; }
