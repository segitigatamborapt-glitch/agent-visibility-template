import { KABUT } from './kabut.js';
import * as THREE from 'three';
import { buatPasca } from './pasca.js';
import { buatCermin } from './cermin.js';
import { buatKerumunan } from './kerumunan.js';
import { bangunDunia } from './dunia.js';
import { buatLangit, setelCahaya } from './langit.js';
import { buatManusia, terapkanPose, tapakKaki, setPakaian, buatMasker, perbaruiGrip, sesuaikanKulit } from './manusia.js';
import { muatAyam, Kawanan } from './ayam.js';
import { buatPohon, buatRumput, buatBurung, ANGIN } from './alam.js';
import { buatEmber, buatGaru, buatPapan, buatGerobak, buatBaki, buatTroli } from './props.js';
import { CH, SHOTS, TOTAL, chapRange, workerAt, poseOf, poseHenti } from './adegan.js';
import { clamp, lerp, smooth } from './util.js';

const Q = new URLSearchParams(location.search), VW = innerWidth, VH = innerHeight, FPS = 24;
const renderer = new THREE.WebGLRenderer({ antialias: Q.get('aa') !== '0', preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(VW, VH); renderer.autoClear = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = +(Q.get('expo') || .62); renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xb7c8dd, .0009);
const camera = new THREE.PerspectiveCamera(36, VW / VH, .05, 6000);
const L = buatLangit(scene);
for (const f of ['800 20px Poppins', '700 20px Poppins', '600 20px Poppins', '600 20px Nunito']) await document.fonts.load(f);
const W = bangunDunia(); scene.add(W.dunia);

/* ---- memuat aset ---- */
const [WK, ST, FR, aAyam, alamP] = await Promise.all([buatManusia('gard'), buatManusia('chef'), buatManusia('deli'), muatAyam(), buatPohon(scene, W.H.pohon)]);
for (const H of [WK, ST, FR]) scene.add(H.R);
buatMasker(WK); sesuaikanKulit(FR);
const kawanan = new Kawanan(scene, aAyam);
// rumput: umbaran 6 unit + tepi jalan dan padang di luar pagar
const areas = []; for (let u = 0; u < 6; u++) { const c = u < 3 ? 0 : 1, r = u % 3, yk = 53 + 51.5 * r, x0 = [2, 51][c]; areas.push({ x: x0 + .5, z: yk + 14, w: 44, d: 33, dens: 3.2 }); }
areas.push({ x: -20, z: 52, w: 20, d: 200, dens: 1.2 }, { x: 100, z: 52, w: 25, d: 200, dens: 1.2 }, { x: 2, z: 100, w: 94, d: 1, dens: 0 });
const rumput = buatRumput(scene, areas); const burung = buatBurung(scene);
const kerumunan = await buatKerumunan(scene);
const pasca = buatPasca(renderer, scene, camera, VW, VH);
const cermin = buatCermin(scene, renderer, VW, VH); cermin.sembunyikanSaatPantul(rumput.mesh);

/* ---- properti ---- */
const ember = buatEmber(), garu = buatGaru(), papan = buatPapan(), gerobak = buatGerobak(), baki = buatBaki(), troli = buatTroli(), bakiStaff = buatBaki();
WK.grip.L.add(ember); WK.grip.R.add(garu); garu.rotation.set(-.55, 0, 0); garu.position.set(0, .05, 0);
const papanG = new THREE.Group(); papanG.add(papan); papanG.rotation.set(-1.1, 0, 0); papanG.position.set(0, -.02, .1); WK.grip.L.add(papanG);
scene.add(gerobak, baki, troli, bakiStaff);
const sakit = new THREE.Mesh(aAyam.geos.lookL, aAyam.mat); sakit.castShadow = true; sakit.scale.setScalar(1.15); scene.add(sakit);
for (const o of [ember, garu, papan, gerobak, baki, troli, sakit]) o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

/* ---- helpers ---- */
const jam0 = () => +(Q.get('jam') || 0);
const gerak = (H, w, ground = true) => { H.R.position.set(w.x, 0, w.z); H.R.rotation.y = w.h; terapkanPose(H, w.pose); if (ground) tapakKaki(H, 0); perbaruiGrip(H); };
const pivot = new THREE.Vector3();
function setTime(t) {
  t = clamp(t, 0, TOTAL - 1e-4);
  let S = SHOTS[0]; for (const s of SHOTS) if (t >= s.t0) S = s;
  const tau = t - S.t0, k = tau / S.dur, clockH = lerp(S.clock[0], S.clock[1], k), c = window.__ov || S.cam(tau, S);
  const tgt = new THREE.Vector3(...c.t);
  // kamera (harus lebih dulu: pemotongan frustum ayam, pohon, dan rumput memakainya)
  camera.position.set(...c.p); camera.lookAt(tgt); if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true);
  // cahaya + bayangan fokus
  const fokus = S.hide ? 130 : 32, pusat = S.hide && S.shadow ? new THREE.Vector3(...S.shadow) : tgt.clone().setY(0);
  const dalamK = camera.position.x > 4 && camera.position.x < 45 && camera.position.z > 53 && camera.position.z < 63 && camera.position.y < 4.5;
  const cah = setelCahaya(L, scene, renderer, clockH, pusat, { fokus, fill: (S.fill ?? 1) * (dalamK ? 2.3 : 1), kabut: 1 });
  ANGIN.value = t;
  // pekerja
  const tampil = !S.hide && S.segs; WK.R.visible = !!tampil; let w = null;
  if (tampil) { if (WK.pakaian !== S.outfit) setPakaian(WK, S.outfit); w = workerAt(S, tau); gerak(WK, w, true); }
  const P = S.props || {};
  ember.visible = !!P.bucket && tampil; garu.visible = !!P.rake && tampil; papanG.visible = (typeof P.clip === 'function' ? P.clip(tau) : !!P.clip) && tampil;
  // baki telur di tangan
  baki.visible = false;
  if (tampil && P.tray) { baki.visible = true; baki.userData.set(Math.min(30, P.tray(tau))); baki.position.set(w.x + Math.sin(w.h) * .36, 1.02, w.z + Math.cos(w.h) * .36); baki.rotation.y = w.h; }
  if (S.handTray) { baki.visible = true; baki.userData.set(30); const kk = smooth((tau - S.handTray[0]) / (S.handTray[1] - S.handTray[0])); baki.position.set(49, 1.02 + .08 * Math.sin(kk * Math.PI), lerp(50.38, 49.52, kk)); baki.rotation.y = 0; }
  // gerobak
  gerobak.visible = !!S.barrow && !S.hide;
  if (gerobak.visible) { const B = S.barrow; let bx, bz, bh; if (B.follow) { bh = w.h; bx = w.x + Math.sin(bh) * 1.05; bz = w.z + Math.cos(bh) * 1.05; } else { [bx, bz] = B.at; bh = B.h; }
    gerobak.position.set(bx, 0, bz); gerobak.rotation.y = bh; const tip = B.tip ? smooth((tau - B.tip[0]) / (B.tip[1] - B.tip[0])) : 0; gerobak.userData.set(B.load, B.n(tau), tip); }
  // troli
  troli.visible = !!S.trolley;
  if (troli.visible) { const T = S.trolley; if (T.follow) { troli.position.set(w.x + Math.sin(w.h) * 1.0, 0, w.z + Math.cos(w.h) * 1.0); troli.rotation.y = w.h; } else { troli.position.set(T.at[0], 0, T.at[1]); troli.rotation.y = T.h; } }
  // petugas rumah telur & teman
  ST.R.visible = !!S.staff; if (S.staff) { if (!ST.pakaian) ST.pakaian = 'x'; const sw = { x: S.staff.at[0], z: S.staff.at[1], h: S.staff.h, pose: poseOf(S.staff.act, tau, 0) }; gerak(ST, sw, true); }
  FR.R.visible = !!S.friend; if (S.friend) { gerak(FR, { x: S.friend.at[0], z: S.friend.at[1], h: S.friend.h, pose: poseOf('sit', tau + 1.7, 0) }, true); }
  // ayam sakit
  sakit.visible = S.sickAt !== undefined && tau > S.sickAt && !!tampil;
  if (sakit.visible) { sakit.position.set(w.x + Math.sin(w.h) * .42, .62 + .35 * smooth((tau - S.sickAt) / 1.2), w.z + Math.cos(w.h) * .42); sakit.rotation.y = w.h; }
  // pintu ruang ganti
  W.H.rgS.rotation.y = S.doorS ? -1.6 : 0; W.H.rgN.rotation.y = S.doorN ? 1.6 : 0;
  // tirai
  const ck = S.curtain ? smooth((tau - S.curtain[0]) / (S.curtain[1] - S.curtain[0])) : (clockH > 7.3 && clockH < 15.9 ? 1 : 0), TIR = W.H.tirai; TIR.scale.y = 1 - .82 * ck; TIR.position.y = .3 + 1.15 + .45 * ck;
  // pintu umbaran L1
  const tauPintu = {};
  W.H.pdoors.forEach((pv, j) => {
    let buka = (clockH > 8.55 && clockH < 15.66) || S.allOut ? 1 : 0;
    if (S.doors) { if (S.doors.pre.includes(j)) buka = 1; const a = (S.doors.at || []).find(d => d[0] === j); if (a) { buka = smooth((tau - a[1]) / .6); tauPintu[j] = a[1]; } const cl = (S.doors.close || []).find(d => d[0] === j); if (cl) buka = 1 - smooth((tau - cl[1]) / .6); }
    pv.rotation.x = buka * 1.35; });
  if (S.doors) W.H.pdoors.forEach((pv, j) => { if (S.doors.pre.includes(j) && tauPintu[j] === undefined) tauPintu[j] = 0; });
  // ayam
  const modeMap = { in: 'in', out: 'out', feed: 'feed', drink: 'feed', exit: 'exit', enter: 'enter', outfeed: 'out' };
  kawanan.update(t, camera, { jam: clockH, mode0: modeMap[S.hen] || 'in', pekerja: w ? { x: w.x, z: w.z } : null, tauPintu, tau });
  alamP.update(camera); rumput.update(camera, S.hide ? 70 : 120); burung.update(t); kerumunan.update(t, camera);
  L.tx.offset.x = t * .0003;
  // matahari mengikuti pusat bayangan
  overlay(t, S, tau, clockH);
  // kabut pagi menebal dekat tanah (langkah 8), lantai basah (4-5)
  const pagi = clamp(1 - (clockH - 7) / 3.2), sore = clamp((clockH - 15.2) / .8);
  KABUT.value.set(.13, .8 * pagi + .45 * sore + .08, 1); scene.fog.density *= 1;
  cermin.atur(.55 * clamp(1 - (clockH - 7) / 6) + .15, t);
  const jarak = camera.position.distanceTo(tgt), ap = S.dof !== undefined ? S.dof : (S.hide ? 1.6 : 5);
  pasca.render({ fokus: S.fokus ?? jarak, apertur: ap, bloom: .2 + .16 * cah.hangat, hangat: cah.hangat, waktu: t, ambang: .92 });
  void cah;
}

/* ---- overlay ---- */
const $ = id => document.getElementById(id);
const fmtClock = h => { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 + 1e-6); return String(hh).padStart(2, '0') + '.' + String(mm).padStart(2, '0'); };
const tl = $('tl'); const tickEls = [];
{ const lab = [7, 10, 13, 16]; for (const l of lab) { const e = document.createElement('div'); e.className = 'tlab'; e.textContent = String(l).padStart(2, '0') + '.00'; e.style.left = ((l - 7) / 9 * 100) + '%'; tl.appendChild(e); }
  for (let i = 1; i <= 16; i++) { const t0 = SHOTS.find(s => s.ch === i); const e = document.createElement('div'); e.className = 'tick'; e.dataset.i = i; const jam = (parseFloat(CH[i][0].replace('.', ':').split(':')[0]) + parseFloat(CH[i][0].split('.')[1]) / 60); e.style.left = ((jam - 7) / 9 * 100) + '%'; tl.appendChild(e); tickEls.push(e); } }
function overlay(t, S, tau, clockH) {
  const r = chapRange[S.chap]; let fade = 0;
  if (S.chap > 0 || t > 1) fade = Math.max(1 - clamp((t - r[0]) / .45), 1 - clamp((r[1] - t) / .45));
  if (t < .9) fade = 1 - clamp(t / .9); if (t > TOTAL - 1.6) fade = Math.max(fade, clamp((t - (TOTAL - 1.6)) / 1.5)); if (S.chap === 0 && t > r[1] - .45) fade = 1 - clamp((r[1] - t) / .45);
  $('fade').style.opacity = fade.toFixed(3);
  const C = CH[S.chap], card = $('card');
  if (C) { let a = smooth((t - r[0] - .5) / .7) * (1 - smooth((t - (r[1] - .8)) / .5)); if (S.endcard) a *= 1 - smooth((tau - .8) / 1); card.style.opacity = a.toFixed(3); card.style.transform = `translateX(${(1 - smooth((t - r[0] - .5) / .7)) * -40}px)`;
    $('clock').textContent = fmtClock(clockH); $('step').textContent = String(S.chap).padStart(2, '0') + ' / 16'; $('title').textContent = C[1]; $('cap').textContent = C[2]; $('period').textContent = clockH < 11 ? 'PAGI' : clockH < 14.5 ? 'SIANG' : 'SORE'; } else card.style.opacity = 0;
  const dp = clamp((clockH - 7) / 9); $('tl-fill').style.width = (dp * 100).toFixed(2) + '%'; $('tl-dot').style.left = (dp * 100).toFixed(2) + '%';
  tl.style.opacity = S.chap === 0 ? smooth((t - 6) / 2) : (S.endcard ? 1 - smooth((tau - 1) / 1.5) : 1); tickEls.forEach(e => e.classList.toggle('on', +e.dataset.i <= S.chap));
  $('opener').style.opacity = S.chap === 0 ? (smooth((t - 1.2) / 1.6) * (1 - smooth((t - 6.6) / 1.4))).toFixed(3) : 0;
  $('ender').style.opacity = S.endcard ? (smooth((tau - 2.5) / 2) * (1 - smooth((tau - 9) / .9))).toFixed(3) : 0;
  $('hud').style.opacity = S.hud === 1 ? (smooth((tau - 1.2) / .8) * (1 - smooth((tau - 6.2) / .5))).toFixed(3) : 0;
  const ha = S.hud === 2 ? smooth((tau - 2.7) / .7) * (1 - smooth((tau - 6.0) / .5)) : 0; $('hudA').style.opacity = ha.toFixed(3); $('hudA').style.transform = `translateY(${(1 - ha) * 30}px)`;
}
await document.fonts.load('800 20px Poppins'); await document.fonts.load('600 20px Poppins'); await document.fonts.load('700 20px Poppins'); await document.fonts.load('600 20px Nunito'); await document.fonts.ready;
window.__setTime = setTime;
window.__ctxLost = () => renderer.getContext().isContextLost(); window.__total = TOTAL; window.__fps = FPS; window.__ready = true;
window.__dbg = { scene, camera, renderer, kawanan, WK, ST, FR, W, L, alamP, rumput };
