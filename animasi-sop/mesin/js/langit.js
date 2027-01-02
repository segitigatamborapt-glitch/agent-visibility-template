// Langit, matahari, awan. Langkah 6 (cahaya hangat) dan 8 (kabut) diatur di sini.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { clamp, lerp, smooth, fbm } from './util.js';

const D2R = Math.PI / 180;
// posisi matahari untuk Konawe Selatan (lintang -4,3; tanggal 17 Okt; waktu WITA). Elevasi dibatasi agar bayangan tetap terbaca.
export function sunAt(jam) {
  const lat = -4.3 * D2R, dec = -9.5 * D2R, H = (jam - 11.83) * 15 * D2R;
  const sinE = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
  let el = Math.asin(sinE); el = Math.min(el, 60 * D2R);
  const az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H));   // 0 = utara, searah jarum jam
  // sumbu dunia: +z = arah "selatan peta" (menjauh dari jalan); timur = -x kita pilih agar pagi menyinari dari kiri-depan
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el) * -1, Math.sin(el), -Math.cos(az) * Math.cos(el) * -1).normalize();
  return { dir, el: el / D2R };
}

export function buatLangit(scene) {
  const sky = new Sky(); sky.scale.setScalar(4500); scene.add(sky);
  const U = sky.material.uniforms; U.turbidity.value = 3.2; U.rayleigh.value = 1.6; U.mieCoefficient.value = .004; U.mieDirectionalG.value = .86;
  // awan: bidang besar di ketinggian dengan tekstur fbm, bergeser pelan
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), im = g.createImageData(1024, 512), d = im.data;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) {
    const n = fbm(x / 140, y / 90, 6, 31) * .8 + fbm(x / 40, y / 28, 3, 7) * .2, a = clamp((n - .5) * 3.2), i = (y * 1024 + x) * 4;
    const sh = clamp(1 - fbm(x / 60 + 5, y / 40, 4, 11) * .9); d[i] = 245 - sh * 40; d[i + 1] = 246 - sh * 38; d[i + 2] = 250 - sh * 30; d[i + 3] = a * 235;
  }
  g.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.repeat.set(3, 2);
  const awan = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, opacity: .95 }));
  awan.rotation.x = -Math.PI / 2; awan.position.y = 1400; scene.add(awan);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
  const S = sun.shadow.camera; S.near = 5; S.far = 500; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x8a7550, .8); scene.add(hemi);
  return { sky, U, awan, sun, hemi, tx };
}

// menyetel langit + cahaya untuk jam tertentu. warna hangat bertambah di pagi dan sore (langkah 6)
export function setelCahaya(L, scene, renderer, jam, pusat, ekstra = {}) {
  const { dir, el } = sunAt(jam), hi = clamp(el / 50);
  L.U.sunPosition.value.copy(dir);
  const hangat = clamp(1 - clamp((el - 6) / 36) + .4 * clamp((jam - 14.8) / 1.4));
  L.sun.position.copy(pusat).addScaledVector(dir, 220); L.sun.target.position.copy(pusat);
  L.sun.color.setRGB(1, lerp(.97, .72, hangat), lerp(.92, .45, hangat));
  L.sun.intensity = lerp(2.2, 4.4, clamp((el - 4) / 30)) * (ekstra.sun ?? 1);
  L.hemi.intensity = lerp(.55, 1.0, hi) * (ekstra.fill ?? 1); L.hemi.color.setRGB(lerp(.85, .78, hangat), lerp(.9, .86, hangat), 1); L.hemi.groundColor.setRGB(.5, lerp(.42, .36, hangat), .27);
  const sc = ekstra.fokus ?? 70; const S = L.sun.shadow.camera; S.left = -sc; S.right = sc; S.top = sc; S.bottom = -sc; S.updateProjectionMatrix();
  scene.fog.color.setRGB(lerp(.66, .95, hangat * .7), lerp(.76, .74, hangat * .7), lerp(.9, .6, hangat * .7)).multiplyScalar(lerp(1, .9, hi));
  scene.fog.density = lerp(.0007, .0012, hangat) * (ekstra.kabut ?? 1);
  return { dir, el, hangat };
}
