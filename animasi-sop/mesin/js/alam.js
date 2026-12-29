// Pohon (ez-tree, LOD + angin), rumput kartu instans, burung
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { rng, hash, clamp, lerp, fbm } from './util.js';

const VAR = ['oak_l', 'oak_m', 'ash_m', 'aspen_m'], gl = new GLTFLoader();
export const ANGIN = { value: 0 };

async function muatPohon(nama) {
  const g = await gl.loadAsync(`https://aset.lokal/aset/pohon/${nama}.glb`); g.scene.updateMatrixWorld(true); const bag = [];
  g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    const m = [].concat(o.material)[0]; const daun = !!(m.alphaMap || m.transparent || (m.map && /leaf|daun/i.test(m.name || '')) || o.name.toLowerCase().includes('leaves') || geo.attributes.position.count > 0 && /leaf/i.test(o.name));
    bag.push({ geo, mat: m, daun, nama: o.name }); });
  return bag;
}
function bahanDaun(m, tint) {
  const mm = m.clone(); mm.alphaTest = .45; mm.transparent = false; mm.side = THREE.DoubleSide; mm.color = new THREE.Color(...tint); mm.roughness = .8; mm.metalness = 0;
  mm.onBeforeCompile = sh => { sh.uniforms.uAngin = ANGIN;
    sh.vertexShader = 'uniform float uAngin;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17;
      #else
      float ph = 0.;
      #endif
      float amp = max(position.y, 0.) * .02;
      transformed.x += sin(uAngin * 1.6 + ph + position.y * 6.) * amp; transformed.z += cos(uAngin * 1.3 + ph * 1.3 + position.x * 5.) * amp * .7; transformed.y += sin(uAngin * 2.3 + ph + position.x * 9.) * amp * .25;`); };
  return mm;
}

export async function buatPohon(scene, daftar) {
  const hi = {}, lo = {}; const tintD = { oak_l: [1.15, 1.3, 1.0], oak_m: [1.15, 1.3, 1.0], ash_m: [1.15, 1.3, 1.0], aspen_m: [.8, 1.12, .55], bush_2: [1.15, 1.3, 1.0] };
  for (const v of [...VAR, 'bush_2']) { hi[v] = await muatPohon(v); lo[v] = await muatPohon(v + '_lo'); }
  const kap = 400, grup = {};
  const mkIM = (bag, key, cap) => bag.map(p => { const mat = p.daun ? bahanDaun(p.mat, tintD[key.split('|')[1]]) : p.mat; const im = new THREE.InstancedMesh(p.geo, mat, cap); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im); return im; });
  for (const v of [...VAR, 'bush_2']) { grup['H|' + v] = mkIM(hi[v], 'H|' + v, 220); grup['L|' + v] = mkIM(lo[v], 'L|' + v, kap); }
  // blob jauh: kerucut daun sederhana
  const blob = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshStandardMaterial({ color: 0x4f8a3f, roughness: 1 }), 800); blob.count = 0; blob.frustumCulled = false; scene.add(blob);
  const tinggi = { umb: 6.5, kebun: 4.8, sabuk: 10, seberang: 10, servis: 8 };
  const T = daftar.map((p, i) => { const tipe = p.kebun ? 'kebun' : p.sabuk ? 'sabuk' : p.seberang ? 'seberang' : p.servis ? 'servis' : 'umb'; const r = hash(i, 5, 3);
    return { x: p.x, z: p.z, h: tinggi[tipe] * (p.s / (tipe === 'kebun' ? .45 : .75)) * (.9 + r * .25), rot: r * 6.28, v: tipe === 'kebun' ? 'bush_2' : VAR[Math.floor(hash(i, 9, 1) * VAR.length)] }; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    pohon: T,
    update(kamera, R1 = 80, R2 = 380) {
      for (const k in grup) grup[k].forEach(im => im.count = 0); blob.count = 0; const cp = kamera.position;
      for (const t of T) { const d = Math.hypot(t.x - cp.x, t.z - cp.z); if (d > 900) continue;
        q.setFromAxisAngle(up, t.rot); s.set(t.h * .85, t.h, t.h * .85); m4.compose(pv.set(t.x, 0, t.z), q, s);
        if (d < R1) grup['H|' + t.v].forEach(im => im.setMatrixAt(im.count++, m4)); else if (d < R2) grup['L|' + t.v].forEach(im => { if (im.count < im.instanceMatrix.count) im.setMatrixAt(im.count++, m4); });
        else { m4.compose(pv.set(t.x, t.h * .68, t.z), q, s.set(t.h * .6, t.h * .7, t.h * .6)); if (blob.count < 800) blob.setMatrixAt(blob.count++, m4); } }
      for (const k in grup) grup[k].forEach(im => im.instanceMatrix.needsUpdate = true); blob.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------------- rumput ---------------- */
export function buatRumput(scene, areas) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const rn = rng(7);
  for (let i = 0; i < 46; i++) { const x = 8 + rn() * 240, w = 5 + rn() * 9, h = 140 + rn() * 110, lean = (rn() - .5) * 50, hue = 78 + rn() * 28, l = 24 + rn() * 26;
    const gr = g.createLinearGradient(0, 256, 0, 256 - h); gr.addColorStop(0, `hsl(${hue},45%,${l * .55}%)`); gr.addColorStop(1, `hsl(${hue + 10},58%,${l + 12}%)`); g.fillStyle = gr;
    g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * .3, 256 - h * .55, x + lean, 256 - h); g.quadraticCurveTo(x + w * .3, 256 - h * .5, x + w, 256); g.fill(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tx, alphaTest: .45, side: THREE.DoubleSide, roughness: .9, color: new THREE.Color(1.05, 1.1, .9) });
  mat.onBeforeCompile = sh => { sh.uniforms.uAngin = ANGIN; sh.vertexShader = 'uniform float uAngin;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = instanceMatrix[3].x * .45 + instanceMatrix[3].z * .38; float k = pow(max(uv.y, 0.), 2.);
      transformed.x += sin(uAngin * 2.2 + ph) * .09 * k + sin(uAngin * 5.1 + ph * 2.) * .025 * k; transformed.z += cos(uAngin * 1.9 + ph * 1.4) * .07 * k;`); };
  const p = [-.3, 0, 0, .3, 0, 0, .3, .5, 0, -.3, .5, 0, 0, 0, -.3, 0, 0, .3, 0, .5, .3, 0, .5, -.3], geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); geo.computeVertexNormals();
  geo.attributes.normal.array.fill(0); for (let i = 0; i < geo.attributes.normal.count; i++) geo.attributes.normal.setXYZ(i, 0, 1, 0);
  const pos = []; const r2 = rng(11);
  for (const a of areas) { const n = Math.round(a.w * a.d * a.dens); for (let i = 0; i < n; i++) { const x = a.x + r2() * a.w, z = a.z + r2() * a.d; if (a.skip && a.skip(x, z)) continue; pos.push([x, z, .75 + r2() * .9, r2() * 6.28]); } }
  const N = pos.length, im = new THREE.InstancedMesh(geo, mat, Math.min(N, 60000)); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.count = 0; scene.add(im);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return { jumlah: N, update(kamera, R = 130) { const cp = kamera.position; let n = 0; const cap = im.instanceMatrix.count;
    for (const [x, z, sc, r] of pos) { const dx = x - cp.x, dz = z - cp.z; if (dx * dx + dz * dz > R * R) continue; const f = Math.min(1, (R * R - dx * dx - dz * dz) / (R * R * .35)); if (f < 1 && hash(Math.floor(x * 10), Math.floor(z * 10), 3) > f) continue;
      q.setFromAxisAngle(up, r); m4.compose(pv.set(x, 0, z), q, s.set(sc, sc * (.85 + .5 * hash(Math.floor(x * 3), Math.floor(z * 3), 4)), sc)); if (n >= cap) break; im.setMatrixAt(n++, m4); }
    im.count = n; im.instanceMatrix.needsUpdate = true; } };
}

/* ---------------- burung ---------------- */
export function buatBurung(scene, jml = 14) {
  const bd = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: .8, side: THREE.DoubleSide }), list = [];
  for (let i = 0; i < jml; i++) {
    const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), bd); body.scale.set(.7, .6, 1.9); g.add(body);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .15, 0, 0, -.2, .9, 0, -.05], 3)); wg.computeVertexNormals();
    const wl = new THREE.Mesh(wg, bd), wr = new THREE.Mesh(wg, bd); wr.scale.x = -1; g.add(wl, wr); scene.add(g);
    list.push({ g, wl, wr, cx: 20 + hash(i, 1, 2) * 80, cz: 40 + hash(i, 2, 2) * 200, r: 25 + hash(i, 3, 2) * 70, h: 22 + hash(i, 4, 2) * 40, w: (hash(i, 5, 2) > .5 ? 1 : -1) * (.12 + hash(i, 6, 2) * .12), ph: hash(i, 7, 2) * 6.28 });
  }
  return { update(t) { for (const b of list) { const a = t * b.w + b.ph; b.g.position.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(t * .3 + b.ph) * 3, b.cz + Math.sin(a) * b.r); b.g.rotation.y = -a + (b.w > 0 ? 0 : Math.PI) + Math.PI / 2 * (b.w > 0 ? -1 : 1) * 0 + (b.w > 0 ? Math.PI : 0);
      const fl = Math.sin(t * 7 + b.ph) * .6; b.wl.rotation.z = fl; b.wr.rotation.z = -fl; } } };
}
