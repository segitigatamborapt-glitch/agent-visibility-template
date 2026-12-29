// Naskah, 28 adegan (jalur pekerja + kamera), dan pose gerak. Koordinat dunia: x melintang, z menjauh dari jalan, satuan meter.
import { clamp, lerp, smooth, lerp3, angLerp, pathOf } from './util.js';

export const CH = [
  null,
  ['07.00', 'Tiba di kandang & absen', 'Datang tepat waktu, badan sehat, isi daftar hadir.'],
  ['07.05', 'Ruang ganti & celup kaki', 'Mandi, ganti pakaian & sepatu bot kandang, celup kaki desinfektan. Pakaian kandang tidak keluar zona kandang.'],
  ['07.15', 'Cek ayam & buka tirai', 'Periksa ayam sakit atau mati, bau amonia dan suhu; gulung tirai agar udara segar masuk.'],
  ['07.30', 'Ambil pakan dari gudang', 'Pakan diambil lewat pintu utara gudang yang menghadap zona kandang. Masuk dulu, keluar dulu.'],
  ['07.40', 'Beri pakan pagi · 60%', '±115 kg untuk 2.000 ekor, ratakan di semua tempat pakan.'],
  ['08.00', 'Air minum bersih', 'Cuci dan isi ulang tempat minum. Air dari sumur bor lewat menara tandon.'],
  ['08.30', 'Buka pintu umbaran', 'Ayam keluar merumput di umbaran 45 x 38 m sampai sore.'],
  ['09.00', 'Koleksi telur pagi', 'Ambil telur dari sarang; pisahkan telur retak dan kotor.'],
  ['10.00', 'Bersihkan kandang', 'Ganti sekam basah; kotoran dibawa lewat jalan gerobak dan gerbang kotor ke rumah kompos.'],
  ['11.00', 'Cek umbaran & ayam sakit', 'Periksa pagar, air minum dan peneduh. Ayam lemas dipindah ke kandang karantina.'],
  ['12.00', 'Istirahat & makan siang', 'Keluar lewat ruang ganti, makan di mes. Makanan tidak dibawa ke kandang.'],
  ['13.00', 'Koleksi telur siang', 'Serah terima telur di gerbang zona; petugas rumah telur menyortir dan menghitung.'],
  ['14.30', 'Beri pakan sore · 40%', 'Sisa jatah harian, ±75 kg per kandang.'],
  ['15.30', 'Ayam masuk, pintu ditutup', 'Giring ayam masuk kandang, tutup pintu umbaran, atur tirai untuk malam.'],
  ['15.45', 'Catat recording harian', 'Pakan, telur, ayam mati, obat dan kejadian hari ini.'],
  ['16.00', 'Pulang lewat ruang ganti', 'Lepas pakaian kandang, mandi, cuci tangan. Kerja hari ini selesai.'],
];
export const h2 = s => { const [a, b] = s.split('.').map(Number); return a + b / 60; };

/* ---------------- gerak ---------------- */
const br = tau => Math.sin(tau * 1.6) * 1.2;
function kaki(p, amp, ph, ay = 1) {
  const s = Math.sin(ph), c = Math.cos(ph);
  p.hpL = amp * s; p.hpR = -amp * s; p.knL = amp * 1.25 * Math.max(0, c) + 3; p.knR = amp * 1.25 * Math.max(0, -c) + 3; p.anL = -amp * .25 * s; p.anR = amp * .25 * s;
  p.py = .96 - .012 * Math.abs(Math.cos(ph)) * ay;
}
export function poseOf(tipe, tau, ph) {
  const p = { bend: 0, twist: 0, headX: 0, headY: 0, shL: 3, szL: 6, elL: 8, shR: 3, szR: 6, elR: 8, hpL: 0, hpR: 0, knL: 0, knR: 0, anL: 0, anR: 0, py: .96 };
  const s = Math.sin(ph), k = (Math.sin(tau * 2.2) + 1) / 2;
  switch (tipe) {
    case 'idle': p.shL = 3 + br(tau); p.shR = 3 - br(tau); p.headY = 6 * Math.sin(tau * .7); p.bend = 1 + br(tau) * .4; break;
    case 'walk': kaki(p, 24, ph); p.shL = -16 * s; p.shR = 16 * s; p.elL = 10 + 8 * Math.max(0, -s); p.elR = 10 + 8 * Math.max(0, s); p.bend = 4; p.twist = 4 * s; break;
    case 'walkLook': kaki(p, 20, ph); p.shL = -14 * s; p.shR = 14 * s; p.elL = 12; p.elR = 12; p.bend = 5; p.headY = 28 * Math.sin(tau * 1.1); p.headX = 9; break;
    case 'carry': kaki(p, 18, ph); p.shL = 52; p.shR = 52; p.elL = 72; p.elR = 72; p.szL = 10; p.szR = 10; p.bend = 3; break;
    case 'push': kaki(p, 20, ph); p.shL = 34; p.shR = 34; p.elL = 22; p.elR = 22; p.szL = 10; p.szR = 10; p.bend = 14; p.headX = 6; break;
    case 'trolley': kaki(p, 18, ph); p.shL = 38; p.shR = 38; p.elL = 20; p.elR = 20; p.szL = 12; p.szR = 12; p.bend = 10; p.headX = 5; break;
    case 'herd': kaki(p, 22, ph); p.szL = 55; p.szR = 55; p.shL = 25 - 10 * s; p.shR = 25 + 10 * s; p.elL = 20; p.elR = 20; p.headY = 18 * Math.sin(tau * .9); break;
    case 'stepin': kaki(p, 14, ph); p.shL = -8 * s; p.shR = 8 * s; p.bend = 3; break;
    case 'dip': { const s2 = Math.sin(tau * 5.5); p.hpL = Math.max(0, s2) * 35; p.knL = Math.max(0, s2) * 55; p.hpR = Math.max(0, -s2) * 35; p.knR = Math.max(0, -s2) * 55; p.headX = 25; p.bend = 6; break; }
    case 'lift': { const q = (Math.sin(tau * 2.2) + 1) / 2; p.bend = 48 * q; p.hpL = p.hpR = 42 * q; p.knL = p.knR = 62 * q; p.shL = p.shR = 30 + 50 * q; p.elL = p.elR = 25; p.szL = p.szR = 10; p.py = .96 - .06 * q; p.anL = p.anR = -10 * q; break; }
    case 'scoop': p.bend = 22 + 18 * k; p.hpL = 12; p.hpR = 10; p.knL = 18; p.knR = 14; p.shL = 42; p.elL = 62; p.shR = 40 + 38 * k; p.elR = 58 - 20 * k; p.szL = 10; p.szR = 10; p.headX = 20; p.twist = -12 * k; break;
    case 'drink': { const q = (Math.sin(tau * 2.2) + 1) / 2; p.bend = 34 + 14 * q; p.hpL = 28; p.hpR = 24; p.knL = 42; p.knR = 38; p.shL = 50; p.elL = 50; p.shR = 36 + 34 * q; p.elR = 40; p.headX = 22; p.szL = 12; p.szR = 12; p.py = .9; break; }
    case 'pick': { const q = smooth((tau % 2.6) / 1.1) * (1 - smooth(((tau % 2.6) - 1.5) / 1)); p.bend = 18 + 22 * q; p.shR = 40 + 40 * q; p.elR = 40 - 15 * q; p.shL = 55; p.elL = 78; p.szL = 12; p.hpL = 10 * q; p.hpR = 10 * q; p.knL = 14 * q; p.knR = 14 * q; p.headX = 18; break; }
    case 'rake': { const q = (Math.sin(tau * 2.4) + 1) / 2; p.bend = 24 + 6 * q; p.shL = 40 + 14 * q; p.elL = 36; p.shR = 36 + 16 * q; p.elR = 30; p.szL = 10; p.szR = 14; p.hpL = 6; p.hpR = -10 * q; p.knL = 8; p.knR = 10; p.headX = 14; p.twist = 8 * (q - .5); break; }
    case 'pull': { const q = (Math.sin(tau * 3) + 1) / 2; p.shL = 130 - 40 * q; p.shR = 90 + 40 * q; p.elL = 20; p.elR = 20; p.headX = -20; p.bend = -4; break; }
    case 'reachLow': { const q = smooth((tau % 2.4) / 1.0) * (1 - smooth(((tau % 2.4) - 1.4) / .8)); p.bend = 15 + 45 * q; p.hpL = 10 * q; p.hpR = 10 * q; p.knL = 25 * q; p.knR = 25 * q; p.py = .96 - .08 * q; p.shR = 20 + 60 * q; p.elR = 20; p.shL = 10 + 20 * q; p.headX = 15 * q; break; }
    case 'crouch': { const q = (Math.sin(tau * 2) + 1) / 2; p.hpL = 105; p.hpR = 92; p.knL = 128; p.knR = 118; p.anL = -22; p.anR = -22; p.bend = 30; p.shL = 55 + 15 * q; p.shR = 60 + 10 * q; p.elL = 30; p.elR = 35; p.headX = 18; p.py = .6; break; }
    case 'write': { const q = Math.sin(tau * 9) * .5; p.shL = 32; p.elL = 85; p.szL = 14; p.shR = 30 + q * 3; p.elR = 72 + q * 4; p.szR = 18; p.headX = 22; p.bend = 6; break; }
    case 'sit': { const q = Math.max(0, Math.sin(tau * 1.3)); p.py = .5; p.hpL = 88; p.hpR = 84; p.knL = 92; p.knR = 88; p.anL = 0; p.anR = 0; p.shL = 25; p.elL = 70; p.shR = 30 + 35 * q; p.elR = 70 + 55 * q; p.headX = 6 - 8 * q; p.szL = 8; p.szR = 8; break; }
    case 'hand': { const q = smooth(tau / 1.2); p.shL = 25 + 35 * q; p.shR = 25 + 35 * q; p.elL = 82 - 50 * q; p.elR = 82 - 50 * q; p.szL = 10; p.szR = 10; p.bend = 8 * q; break; }
    case 'receive': { const q = smooth((tau - .6) / 1.2); p.shL = 55 - 25 * q; p.shR = 55 - 25 * q; p.elL = 32 + 50 * q; p.elR = 32 + 50 * q; p.szL = 10; p.szR = 10; break; }
    case 'tip': { const q = smooth(tau / 1.6); p.shL = p.shR = 30 + 20 * q; p.elL = p.elR = 25; p.bend = 20 + 20 * q; p.hpL = p.hpR = 10; p.knL = p.knR = 14; break; }
    default: break;
  }
  return p;
}
const KUNCI = Object.keys(poseOf('idle', 0, 0));
export const blendPose = (a, b, k) => { const o = {}; for (const key of KUNCI) o[key] = lerp(a[key], b[key], k); return o; };
export const poseHenti = (tipe, tau) => { const p = poseOf(tipe.replace('Stop', ''), tau, 0); p.hpL = p.hpR = 0; p.knL = p.knR = 4; p.py = .96; p.anL = p.anR = 0; return p; };

function segState(seg, tau) {
  if (seg.path) {
    const P = seg._p || (seg._p = pathOf(seg.path)), d = clamp((tau - seg.t) * seg.v, 0, P.L), a = P.at(d), bergerak = (tau - seg.t) * seg.v < P.L;
    const tipe = bergerak ? seg.act : (seg.act === 'push' || seg.act === 'trolley' ? seg.act + 'Stop' : 'idle');
    return { x: a.x, z: a.z, h: a.h, pose: tipe.endsWith('Stop') ? poseHenti(tipe, tau - seg.t) : poseOf(tipe, tau - seg.t, 2 * Math.PI * d / 1.4), tipeAct: tipe, jalan: d };
  }
  return { x: seg.at[0], z: seg.at[1], h: seg.h, pose: poseOf(seg.act, tau - seg.t, 0), tipeAct: seg.act, jalan: 0 };
}
export function workerAt(S, tau) {
  const segs = S.segs || []; let k = 0; for (let i = 0; i < segs.length; i++) if (tau >= segs[i].t) k = i;
  const cur = segState(segs[k], tau);
  if (k > 0 && tau - segs[k].t < .4) { const prev = segState(segs[k - 1], segs[k].t), b = smooth((tau - segs[k].t) / .4); cur.pose = blendPose(prev.pose, cur.pose, b); cur.h = angLerp(prev.h, cur.h, b); }
  return cur;
}

/* ---------------- kamera ---------------- */
export function camFollow(S, tau, o) {
  const n = 7, lag = o.lag ?? .5; let x = 0, z = 0, hx = 0, hz = 0;
  for (let k = 0; k < n; k++) { const s = workerAt(S, Math.max(0, tau - lag - k * .12)); x += s.x; z += s.z; hx += Math.sin(s.h); hz += Math.cos(s.h); }
  x /= n; z /= n; const h = Math.atan2(hx, hz) + (o.rot || 0), fx = Math.sin(h), fz = Math.cos(h), rx = -fz, rz = fx, w = workerAt(S, tau);
  return { p: [x + fx * (o.f || 0) + rx * (o.r || 0), o.u ?? 1.6, z + fz * (o.f || 0) + rz * (o.r || 0)], t: [w.x + fx * (o.tf || 0), o.tu ?? 1.2, w.z + fz * (o.tf || 0)], fov: o.fov || 34 };
}

/* ---------------- 28 adegan ---------------- */
export const SHOTS = [
  { dur: 9, ch: 0, clock: [6.83, 6.93], hide: true, hen: 'in', shadow: [50, 70, 150],
    cam: tau => { const k = smooth(tau / 9); return { p: k < .5 ? lerp3([52, 46, -62], [47, 30, 4], k * 2) : lerp3([47, 30, 4], [40, 22, 34], k * 2 - 1), t: lerp3([50, 0, 72], [34, 0, 92], k), fov: 40 }; } },
  { dur: 8, ch: 1, clock: [7.0, 7.03], outfit: 'casual', hen: 'in', props: { clip: tau => tau > 2.3 && tau < 6.3 }, hud: 2,
    segs: [{ t: 0, act: 'idle', at: [16.5, 29.7], h: Math.PI }, { t: .4, act: 'walk', path: [[16.5, 29.7], [16.5, 27.0]], v: 1.3 }, { t: 2.5, act: 'write', at: [16.5, 27.0], h: Math.PI }, { t: 6.0, act: 'walk', path: [[16.5, 27.0], [17.3, 25.9], [27, 25.6]], v: 1.3 }],
    cam: (tau, S) => camFollow(S, tau, { f: 3.6, r: 1.5, u: 1.25, tu: 1.3, lag: .3, fov: 32 }) },
  { dur: 4.5, ch: 2, clock: [7.08, 7.1], outfit: 'casual', hen: 'in', doorS: 1,
    segs: [{ t: 0, act: 'walk', path: [[39, 40], [39, 45.7]], v: 1.3 }],
    cam: (tau, S) => camFollow(S, tau, { f: -3.4, r: .9, u: 1.7, tf: 2.5, tu: 1.2, lag: .4, fov: 34 }) },
  { dur: 6.5, clock: [7.18, 7.2], outfit: 'kandang', hen: 'in', doorN: 1,
    segs: [{ t: 0, act: 'stepin', path: [[43, 50.15], [43, 50.9]], v: 1.0 }, { t: .75, act: 'dip', at: [43, 50.9], h: 0 }, { t: 3.3, act: 'walk', path: [[43, 50.9], [43, 51.5], [45.8, 51.65]], v: 1.25 }],
    cam: (tau, S) => { const w = workerAt(S, tau), k = smooth((tau - 2.6) / 2.4); return { p: lerp3([44.7, .42, 52.3], [45.0, 1.25, 53.7], k), t: lerp3([43, .32, 50.9], [w.x, 1.3, w.z], k), fov: lerp(30, 34, k) }; } },
  { dur: 5, ch: 3, clock: [7.25, 7.28], outfit: 'kandang', hen: 'in',
    segs: [{ t: 0, act: 'walk', path: [[45.8, 54.2], [45.8, 58.0], [45.4, 58.8], [44.7, 58.8], [41, 58.8]], v: 1.3 }],
    cam: (tau, S) => camFollow(S, tau, { f: -2.3, r: .55, u: 1.75, tf: 3, tu: 1.3, lag: .35, fov: 36 }) },
  { dur: 7, clock: [7.3, 7.35], outfit: 'kandang', hen: 'in', curtain: [2.6, 6.2],
    segs: [{ t: 0, act: 'walkLook', path: [[41.2, 51.55], [36.8, 51.55]], v: 1.1 }, { t: 4.0, act: 'pull', at: [36.8, 51.55], h: 0 }],
    cam: tau => ({ p: [lerp(45.2, 44.2, tau / 7), 1.5, 50.55], t: [lerp(38.2, 37.2, tau / 7), 1.4, 52.9], fov: 42 }) },
  { dur: 6, ch: 4, clock: [7.5, 7.55], outfit: 'kandang', hen: 'in', barrow: { at: [64.6, 51.35], h: -Math.PI / 2, load: 'sacks', n: tau => 1 + Math.floor(tau / 2.2) },
    segs: [{ t: 0, act: 'lift', at: [63.5, 50.9], h: Math.PI / 2 }],
    cam: tau => ({ p: [lerp(60.2, 60.8, tau / 6), 1.45, 52.55], t: [64, .85, 50.7], fov: 36 }) },
  { dur: 6, clock: [7.58, 7.62], outfit: 'kandang', hen: 'in', barrow: { follow: true, load: 'sacks', n: () => 3 },
    segs: [{ t: 0, act: 'push', path: [[63.5, 51.65], [48.8, 51.65]], v: 1.0 }],
    cam: (tau, S) => { const w = workerAt(S, tau); return { p: [w.x - 4.2, 1.3, 50.65], t: [w.x - .3, .95, w.z], fov: 34 }; } },
  { dur: 7, ch: 5, fill: 1.6, clock: [7.67, 7.8], outfit: 'kandang', hen: 'feed', props: { bucket: 1 },
    segs: [{ t: 0, act: 'walk', path: [[40.2, 58.85], [38.6, 58.85]], v: 1.1 }, { t: 1.45, act: 'scoop', at: [38.6, 58.85], h: .25 }, { t: 3.0, act: 'walk', path: [[38.6, 58.85], [36.6, 58.85]], v: 1.1 }, { t: 4.8, act: 'scoop', at: [36.6, 58.85], h: .25 }],
    cam: (tau, S) => { const w = workerAt(S, tau); return { p: [w.x - 3.3, .85, 58.25], t: [w.x + .2, .95, 58.9], fov: 36 }; } },
  { dur: 5, fill: 1.6, clock: [7.85, 7.9], outfit: 'kandang', hen: 'feed', feedT: 4, props: { bucket: 1 },
    segs: [{ t: 0, act: 'scoop', at: [36.6, 58.85], h: .25 }],
    cam: tau => ({ p: [lerp(38.3, 38.0, tau / 5), .95, 61.0], t: [36.4, .5, 59.3], fov: 32 }) },
  { dur: 7, ch: 6, fill: 1.6, clock: [8.0, 8.1], outfit: 'kandang', hen: 'drink', props: { bucket: 1 },
    segs: [{ t: 0, act: 'drink', at: [30.5, 58.95], h: Math.PI }],
    cam: tau => ({ p: [lerp(33.6, 33.2, tau / 7), 1.25, 56.4], t: [30.4, .5, 58.3], fov: 34 }) },
  { dur: 9, ch: 7, clock: [8.5, 8.65], outfit: 'kandang', hen: 'exit', doors: { pre: [0, 3, 4, 5, 6, 7], at: [[1, 1.6], [2, 6.0]] },
    segs: [{ t: 0, act: 'walk', path: [[36.4, 64.7], [34.5, 64.7]], v: 1.3 }, { t: 1.4, act: 'reachLow', at: [34.5, 64.7], h: Math.PI }, { t: 3.2, act: 'walk', path: [[34.5, 64.7], [30.5, 64.7]], v: 1.3 }, { t: 6.2, act: 'reachLow', at: [30.5, 64.7], h: Math.PI }, { t: 8.0, act: 'walk', path: [[30.5, 64.7], [29.5, 64.7]], v: 1.3 }],
    cam: (tau, S) => { const w = workerAt(S, tau); return { p: [w.x + 1.9, 1.15, 69.0], t: [w.x - .4, 1.1, 64.2], fov: 38 }; } },
  { dur: 5, clock: [8.7, 8.75], outfit: 'kandang', hen: 'out', hide: true, shadow: [30, 75, 80],
    cam: tau => { const k = smooth(tau / 5); return { p: lerp3([24, 2.2, 79], [18, 30, 110], k), t: lerp3([26, .5, 70], [26, 0, 62], k), fov: 40 }; } },
  { dur: 8, ch: 8, fill: 1.6, clock: [9.0, 9.15], outfit: 'kandang', hen: 'out', props: { tray: tau => 5 + Math.floor(tau * 2.3) },
    segs: [{ t: 0, act: 'pick', at: [30, 54.4], h: Math.PI }, { t: 2.8, act: 'carry', path: [[30, 54.4], [28.8, 54.4]], v: .8 }, { t: 4.4, act: 'pick', at: [28.8, 54.4], h: Math.PI }],
    cam: (tau, S) => { const w = workerAt(S, tau); return { p: [w.x - 2.3, 1.5, 53.95], t: [w.x + .3, 1.15, 54.3], fov: 38 }; } },
  { dur: 4, fill: 1.6, clock: [9.18, 9.2], outfit: 'kandang', hen: 'out', props: { tray: tau => 22 + Math.floor(tau * 2) },
    segs: [{ t: 0, act: 'pick', at: [28.8, 54.4], h: Math.PI }],
    cam: tau => ({ p: [lerp(27.45, 27.6, tau / 4), 1.38, 53.85], t: [28.85, 1.05, 54.0], fov: 34 }) },
  { dur: 6, ch: 9, fill: 1.6, clock: [10.0, 10.1], outfit: 'kandang', hen: 'out', props: { rake: 1 }, barrow: { at: [42.5, 57.5], h: Math.PI / 2, load: 'dung', n: tau => .4 + tau / 6 * .6 },
    segs: [{ t: 0, act: 'rake', at: [40.7, 57.4], h: Math.PI / 2 }],
    cam: tau => ({ p: [lerp(38.4, 38.8, tau / 6), 1.65, 61.0], t: [40.9, .8, 57.6], fov: 38 }) },
  { dur: 8, clock: [10.15, 10.2], outfit: 'kandang', hen: 'out', barrow: { follow: true, load: 'dung', n: () => 1 }, shadow: [49, 75, 45],
    segs: [{ t: 0, act: 'push', path: [[49, 65.5], [49, 80]], v: 1.0 }],
    cam: (tau, S) => { const w = workerAt(S, tau), k = tau / 8; return { p: [w.x + 9 - 2 * k, 9 + 6 * k, w.z - 11 + 3 * k], t: [w.x, .6, w.z + 2], fov: 36 }; } },
  { dur: 5, clock: [10.35, 10.4], outfit: 'kandang', hen: 'out', barrow: { follow: true, load: 'dung', n: () => 1, tip: [1.2, 2.6] },
    segs: [{ t: 0, act: 'push', path: [[86, 210.6], [86, 211.6]], v: .8 }, { t: 1.25, act: 'tip', at: [86, 211.6], h: 0 }],
    cam: tau => ({ p: [lerp(82.2, 82.6, tau / 5), 1.6, 208.6], t: [86.4, .8, 213.4], fov: 36 }) },
  { dur: 8, ch: 10, clock: [11.0, 11.1], outfit: 'kandang', hen: 'out', sickAt: 4.6,
    segs: [{ t: 0, act: 'walkLook', path: [[31, 75], [26.2, 80.4]], v: .9 }, { t: 3.6, act: 'crouch', at: [26.2, 80.4], h: -.75 }, { t: 6.0, act: 'walk', path: [[26.2, 80.4], [28.4, 76.6], [31.5, 73.2]], v: 1.0 }],
    cam: (tau, S) => { const w = workerAt(S, tau);
      if (tau >= 5.9) return { p: [w.x + 3.9, 1.25, w.z - 3.3], t: [w.x, 1.0, w.z], fov: 36 };
      return { p: [lerp(23.6, 24.4, tau / 8), .62, lerp(84.2, 83.4, tau / 8)], t: [w.x, lerp(1.15, .75, smooth((tau - 3.2) / 1.5)), w.z], fov: 32 }; } },
  { dur: 7, ch: 11, clock: [12.0, 12.05], outfit: 'casual', hen: 'out', friend: { at: [15.25, 28.85], h: Math.PI },
    segs: [{ t: 0, act: 'sit', at: [14.05, 28.85], h: Math.PI }],
    cam: tau => { const k = smooth(tau / 7); return { p: lerp3([12.6, 1.15, 25.0], [13.3, 1.05, 25.9], k), t: [14.7, .85, 28.9], fov: 32 }; } },
  { dur: 6, ch: 12, clock: [13.0, 13.06], outfit: 'kandang', hen: 'out', trolley: { follow: true },
    segs: [{ t: 0, act: 'trolley', path: [[49, 58.4], [49, 52.4]], v: 1.0 }],
    cam: (tau, S) => camFollow(S, tau, { f: 4.4, r: 1.3, u: .85, tu: 1.0, lag: .2, fov: 34 }) },
  { dur: 6, clock: [13.1, 13.14], outfit: 'kandang', hen: 'out', trolley: { at: [49, 51.85], h: Math.PI }, staff: { at: [49, 49.15], h: 0, act: 'receive' }, handTray: [1.0, 2.4],
    segs: [{ t: 0, act: 'hand', at: [49, 50.75], h: Math.PI }],
    cam: tau => ({ p: [lerp(51.9, 51.5, tau / 6), 1.5, 47.5], t: [49, 1.1, 50.0], fov: 34 }) },
  { dur: 7, ch: 13, fill: 1.6, clock: [14.5, 14.62], outfit: 'kandang', hen: 'outfeed', props: { bucket: 1 },
    segs: [{ t: 0, act: 'walk', path: [[26.2, 58.85], [24.6, 58.85]], v: 1.1 }, { t: 1.45, act: 'scoop', at: [24.6, 58.85], h: .25 }, { t: 3.0, act: 'walk', path: [[24.6, 58.85], [22.6, 58.85]], v: 1.1 }, { t: 4.8, act: 'scoop', at: [22.6, 58.85], h: .25 }],
    cam: (tau, S) => { const w = workerAt(S, tau); return { p: [w.x + 2.7, 2.3, 60.7], t: [w.x - 1, .55, 58.5], fov: 36 }; } },
  { dur: 8, ch: 14, clock: [15.5, 15.63], outfit: 'kandang', hen: 'enter',
    segs: [{ t: 0, act: 'herd', path: [[30, 78], [30, 70]], v: .9 }],
    cam: (tau, S) => { const w = workerAt(S, tau); return { p: [w.x - 2.6, 1.25, w.z + 4.6], t: [w.x + 1, 1.0, 63], fov: 34 }; } },
  { dur: 5, clock: [15.68, 15.72], outfit: 'kandang', hen: 'in', doors: { pre: [0, 1, 3, 4, 5, 6, 7], close: [[2, 1.0]] },
    segs: [{ t: 0, act: 'reachLow', at: [30.5, 64.7], h: Math.PI }],
    cam: tau => ({ p: [lerp(27.0, 27.3, tau / 5), 1.45, 67.6], t: [30.4, .75, 63.8], fov: 36 }) },
  { dur: 7, ch: 15, clock: [15.75, 15.83], outfit: 'kandang', hen: 'in', props: { clip: 1 }, hud: 1,
    segs: [{ t: 0, act: 'write', at: [45.65, 58.8], h: Math.PI / 2 }],
    cam: tau => ({ p: [48.3, 1.6, lerp(59.9, 59.5, tau / 7)], t: [45.7, 1.38, 58.8], fov: 30 }) },
  { dur: 6, ch: 16, clock: [16.0, 16.04], outfit: 'casual', hen: 'in', doorS: 1,
    segs: [{ t: 0, act: 'walk', path: [[39, 45.7], [39, 39], [38.4, 38]], v: 1.3 }],
    cam: (tau, S) => camFollow(S, tau, { f: 3.6, r: 1.0, u: 1.35, tu: 1.3, lag: .3, fov: 34 }) },
  { dur: 10, clock: [16.06, 16.12], outfit: 'casual', hen: 'in', hide: true, shadow: [50, 70, 160], endcard: 1,
    cam: tau => { const k = smooth(tau / 10); return { p: lerp3([36, 3, 40], [10, 70, -60], k), t: lerp3([40, 1, 52], [48, 0, 120], k), fov: 40 }; } },
];
export const TOTAL = SHOTS.reduce((a, s) => a + s.dur, 0);
{ let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; } let chap = 0; for (const s of SHOTS) { if (s.ch !== undefined) chap = s.ch; s.chap = chap; } }
export const chapRange = (() => { const r = []; for (const s of SHOTS) { const c = s.chap; if (!r[c]) r[c] = [s.t0, s.t0 + s.dur]; else r[c][1] = s.t0 + s.dur; } return r; })();
