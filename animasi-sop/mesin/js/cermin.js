// Lantai basah dengan pantulan planar (langkah 4 dan 5 resep): bidang transparan di atas tanah, alfa dari peta genangan x fresnel
import * as THREE from 'three';
import { fbm, clamp } from './util.js';

export function buatCermin(scene, renderer, W, H, opsi = {}) {
  const X0 = -40, X1 = 140, Z0 = -22, Z1 = 270, MW = 1024, MH = Math.round(MW * (Z1 - Z0) / (X1 - X0));
  // peta: R = area berlantai keras (basah), G = genangan
  const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d'), im = g.createImageData(MW, MH), d = im.data;
  const keras = [[-30, -14, 130, -4], [0, 0, 100, 50], [96, 50, 100, 330], [47, 40, 51, 220], [0, 46, 100, 52]];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const wx = X0 + (x + .5) / MW * (X1 - X0), wz = Z0 + (y + .5) / MH * (Z1 - Z0); let k = 0; for (const [a, b, c2, e] of keras) if (wx >= a && wx <= c2 && wz >= b && wz <= e) k = 1;
    const n = fbm(wx * .13, wz * .13, 4, 3), genang = clamp((n - .56) * 7), i = (y * MW + x) * 4; d[i] = k * 255; d[i + 1] = genang * 255 * k; d[i + 2] = 0; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const mask = new THREE.CanvasTexture(c); mask.flipY = false;
  const RT = new THREE.WebGLRenderTarget(Math.round(W * .5), Math.round(H * .5), { type: THREE.HalfFloatType });
  const virt = new THREE.PerspectiveCamera(), texM = new THREE.Matrix4(), plane = new THREE.Plane(), nrm = new THREE.Vector3(0, 1, 0), q = new THREE.Vector4(), cp = new THREE.Vector4();
  const U = { tRef: { value: RT.texture }, tMask: { value: mask }, texM: { value: texM }, kotak: { value: new THREE.Vector4(X0, Z0, X1 - X0, Z1 - Z0) }, waktu: { value: 0 }, basah: { value: opsi.basah ?? .5 }, tint: { value: new THREE.Color(.92, .96, 1) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; varying vec4 vR; uniform mat4 texM; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = texM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tRef, tMask; uniform vec4 kotak; uniform float waktu, basah; uniform vec3 tint; varying vec3 vW; varying vec4 vR;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 uv = (vW.xz - kotak.xy) / kotak.zw; vec4 m = texture2D(tMask, uv); float keras = m.r, gen = m.g;
        if (keras < .01) discard;
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - clamp(V.y, 0., 1.), 3.);
        float a = keras * (basah * .16 + gen * .75) * (.35 + .65 * fr) + keras * gen * .15;
        vec2 rip = (vec2(vn(vW.xz * 3.1 + waktu * .4), vn(vW.xz * 3.1 + 17. - waktu * .35)) - .5) * (.012 + .03 * (1. - gen));
        vec3 r = texture2DProj(tRef, vec4(vR.xy + rip * vR.w, vR.zw)).rgb;
        gl_FragColor = vec4(r * tint, clamp(a, 0., .9));
      }`, });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.set((X0 + X1) / 2, .045, (Z0 + Z1) / 2); mesh.renderOrder = 5; mesh.frustumCulled = false; scene.add(mesh);
  const tmpV = new THREE.Vector3(), tgt = new THREE.Vector3(), rot = new THREE.Matrix4(), look = new THREE.Vector3(), refl = new THREE.Vector3(), skipObjs = [];
  mesh.onBeforeRender = function (rend, sc, cam) {
    const planeY = mesh.position.y; const cpw = cam.getWorldPosition(tmpV.clone());
    virt.position.set(cpw.x, 2 * planeY - cpw.y, cpw.z);
    rot.extractRotation(cam.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cpw); tgt.set(look.x, 2 * planeY - look.y, look.z);
    virt.up.set(0, 1, 0).applyMatrix4(rot); virt.up.y *= -1; virt.lookAt(tgt); virt.far = cam.far; virt.updateMatrixWorld(); virt.projectionMatrix.copy(cam.projectionMatrix);
    texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(virt.projectionMatrix).multiply(virt.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(nrm, new THREE.Vector3(0, planeY, 0)); plane.applyMatrix4(virt.matrixWorldInverse);
    cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const pm = virt.projectionMatrix.elements;
    q.x = (Math.sign(cp.x) + pm[8]) / pm[0]; q.y = (Math.sign(cp.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14]; cp.multiplyScalar(2 / cp.dot(q));
    pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1 - .003; pm[14] = cp.w;
    mesh.visible = false; for (const o of skipObjs) o.v = o.m.visible, o.m.visible = false;
    const prev = rend.getRenderTarget(), sa = rend.shadowMap.autoUpdate, tm = rend.toneMapping; rend.shadowMap.autoUpdate = false; rend.setRenderTarget(RT); rend.clear(); rend.render(sc, virt);
    rend.setRenderTarget(prev); rend.shadowMap.autoUpdate = sa; for (const o of skipObjs) o.m.visible = o.v; mesh.visible = true;
  };
  return { mesh, U, RT, sembunyikanSaatPantul(m) { skipObjs.push({ m, v: true }); }, atur(basah, waktu) { U.basah.value = basah; U.waktu.value = waktu; } };
}
