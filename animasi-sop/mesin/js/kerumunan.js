// Kerumunan bergerak (langkah 7): lalu lintas di jalan desa, pikap pengangkut, dan anak kandang lain
import * as THREE from 'three';
import { buatManusia, terapkanPose, tapakKaki, setPakaian, perbaruiGrip } from './manusia.js';
import { poseOf } from './adegan.js';
import { pathOf, clamp, hash } from './util.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });
const sh = o => { o.castShadow = true; o.receiveShadow = true; return o; };
const bx = (w, h, d, m, x = 0, y = 0, z = 0, p) => { const o = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(x, y, z); p && p.add(o); return o; };
const cy = (r, h, m, seg = 20) => sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m));

function roda(r, lebar, parent, x, y, z) { const g = new THREE.Group(); const ban = cy(r, lebar, M(0x161616, { roughness: .9 })); ban.rotation.z = Math.PI / 2; g.add(ban); const pel = cy(r * .55, lebar * 1.05, M(0xb7bcc2, { metalness: .8, roughness: .35 })); pel.rotation.z = Math.PI / 2; g.add(pel); g.position.set(x, y, z); parent.add(g); return g; }
export function buatMotor(warna = 0xc02020) {
  const g = new THREE.Group(), body = M(warna, { roughness: .35, metalness: .4 }), gelap = M(0x1f2124);
  const d = roda(.3, .09, g, 0, .3, .62), b = roda(.3, .11, g, 0, .3, -.62);
  bx(.16, .16, .8, body, 0, .55, .05, g); bx(.2, .1, .5, gelap, 0, .8, -.15, g); bx(.2, .22, .34, body, 0, .72, .35, g);   // rangka, jok, tangki
  bx(.1, .5, .06, gelap, 0, .6, .62, g).rotation.x = -.35; bx(.62, .05, .05, gelap, 0, .98, .5, g);            // garpu + setang
  const lamp = sh(new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c2 }))); lamp.position.set(0, .88, .66); g.add(lamp);
  bx(.12, .08, .5, body, 0, .46, -.85, g); g.userData.depan = d; g.userData.belakang = b; return g;
}
export function buatPikap(warna = 0xe9ecef) {
  const g = new THREE.Group(), body = M(warna, { roughness: .35, metalness: .35 }), kaca = M(0x1d2a33, { roughness: .1, metalness: .4 }), gelap = M(0x1c1d20);
  bx(1.8, .6, 4.5, body, 0, .75, 0, g); bx(1.7, .75, 1.6, body, 0, 1.4, .95, g); bx(1.55, .5, .06, kaca, 0, 1.45, 1.78, g);  // kabin
  bx(1.55, .4, .05, kaca, 0, 1.45, .15, g); [-1, 1].forEach(s => bx(.05, .45, 1.2, kaca, s * .87, 1.47, .98, g));
  bx(1.7, .28, 2.0, gelap, 0, 1.0, -1.2, g); bx(1.84, .06, .3, gelap, 0, .5, 2.25, g);
  [[-.9, 1.4], [.9, 1.4], [-.9, -1.4], [.9, -1.4]].forEach(([x, z]) => { const r = roda(.38, .24, g, x, .38, z); });
  for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .35, 5, 8), M(0xe8dfc8, { roughness: .95 })); k.rotation.z = Math.PI / 2; k.position.set(-.35 + (i % 2) * .7, 1.28 + Math.floor(i / 3) * .3, -1.5 + (i % 3) * .55); sh(k); g.add(k); }
  return g;
}

export async function buatKerumunan(scene) {
  const aktor = [];
  // ---- kendaraan di jalan desa (z = -9, dua arah) dan keluar-masuk gerbang (x = 50)
  const rute = [
    { j: 'motor', w: 0xc02020, p: [[-60, -10.8], [160, -10.8]], v: 7, ph: 0, per: 70 }, { j: 'motor', w: 0x2554a8, p: [[160, -7.2], [-60, -7.2]], v: 9, ph: 31, per: 83 },
    { j: 'pikap', w: 0xe9ecef, p: [[160, -7.2], [-60, -7.2]], v: 8, ph: 12, per: 97 }, { j: 'motor', w: 0x2a8a4a, p: [[-60, -10.8], [160, -10.8]], v: 6, ph: 52, per: 64 },
    { j: 'pikap', w: 0x3a6ea5, p: [[-60, -10.8], [30, -10.8], [48, -8], [50, 0], [50, 12], [62, 30], [74, 38]], v: 6, ph: 20, per: 150, henti: 1 },
  ];
  for (const r of rute) { const o = r.j === 'motor' ? buatMotor(r.w) : buatPikap(r.w); const P = pathOf(r.p); o.visible = false; scene.add(o); const a = { tipe: r.j, o, P, v: r.v, ph: r.ph, per: r.per, rider: null }; if (r.j === 'motor') { const H = await buatManusia('deli'); H.R.visible = false; scene.add(H.R); a.rider = H; } aktor.push(a); }
  // parkir: pikap dan beberapa motor diam
  const parkir = [[buatPikap(0x8a8f94), 7, 14, Math.PI / 2], [buatMotor(0x333333), 15, 9, 0], [buatMotor(0xd0a020), 17, 9, .15], [buatMotor(0x1f6f9f), 19, 9, -.1], [buatPikap(0xe9ecef), 66, 43, -Math.PI / 2]];
  for (const [o, x, z, r] of parkir) { o.position.set(x, 0, z); o.rotation.y = r; scene.add(o); }
  // anak kandang lain berjalan di jalur halaman (klon tukang kebun / kurir)
  const orang = [
    { k: 'gard', p: [[30, 36], [30, 24], [16, 22], [16, 36], [30, 36]], v: 1.2, ph: 0, per: 60 }, { k: 'deli', p: [[60, 9], [88, 9]], v: 1.1, ph: 5, per: 50 },
    { k: 'gard', p: [[98, 70], [98, 150], [98, 70]], v: 1.3, ph: 14, per: 120 }, { k: 'deli', p: [[49, 80], [49, 120], [49, 80]], v: 1.2, ph: 3, per: 70 },
  ];
  for (const r of orang) { const H = await buatManusia(r.k); if (r.k === 'gard') setPakaian(H, 'casual'); scene.add(H.R); aktor.push({ tipe: 'orang', H, P: pathOf(r.p), v: r.v, ph: r.ph, per: r.per }); }
  const cp = new THREE.Vector3();
  return {
    update(t, kamera) {
      kamera.getWorldPosition(cp);
      for (const a of aktor) {
        const T = a.P.L / a.v, u = ((t + a.ph) % a.per); const d = u < T ? u * a.v : -1; const vis = d >= 0;
        const pos = vis ? a.P.at(d) : null;
        if (a.tipe === 'orang') { a.H.R.visible = vis; if (!vis) continue; if (Math.hypot(pos.x - cp.x, pos.z - cp.z) > 240) { a.H.R.visible = false; continue; }
          a.H.R.position.set(pos.x, 0, pos.z); a.H.R.rotation.y = pos.h; terapkanPose(a.H, poseOf('walk', t, 2 * Math.PI * d / 1.4)); tapakKaki(a.H, 0); continue; }
        a.o.visible = vis; if (a.rider) a.rider.R.visible = vis; if (!vis) continue;
        a.o.position.set(pos.x, 0, pos.z); a.o.rotation.y = pos.h;
        const rot = d / .3; if (a.o.userData.depan) { a.o.userData.depan.children[0].rotation.x = rot; }
        if (a.rider) { const R = a.rider.R; R.visible = Math.hypot(pos.x - cp.x, pos.z - cp.z) < 240 && vis; R.position.set(pos.x, 0, pos.z); R.rotation.y = pos.h; terapkanPose(a.rider, { bend: 12, headX: -6, shL: 62, shR: 62, elL: 28, elR: 28, szL: 12, szR: 12, hpL: 72, hpR: 72, knL: 74, knR: 74, anL: 0, anR: 0, py: .56 });
          a.rider.R.updateMatrixWorld(true); const pel = a.rider.b.Pelvis.getWorldPosition(new THREE.Vector3()); R.position.y += .86 - pel.y; R.position.add(new THREE.Vector3(Math.sin(pos.h), 0, Math.cos(pos.h)).multiplyScalar(-.08)); }
      }
    },
  };
}
