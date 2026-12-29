import * as THREE from 'three';
import { bangunDunia } from './dunia.js';
import { buatLangit, setelCahaya } from './langit.js';
const Q = new URLSearchParams(location.search);
const VW = innerWidth, VH = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: Q.get('aa') !== '0', preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(VW, VH); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xb7c8dd, .0009);
const camera = new THREE.PerspectiveCamera(36, VW / VH, .05, 6000);
const L = buatLangit(scene);
const W = bangunDunia(); scene.add(W.dunia);
W.dunia.traverse(o => { if (o.isMesh) { o.receiveShadow = true; } });
function setTime(t) {
  const jam = +(Q.get('jam') || 8);
  setelCahaya(L, scene, renderer, jam, new THREE.Vector3(40, 0, 55), { fokus: 90 });
  const c = (Q.get('cam') || '-30,18,20,40,1,55').split(',').map(Number);
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.fov = +(Q.get('fov') || 36); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
window.__setTime = setTime; window.__total = 186; window.__ready = true;
