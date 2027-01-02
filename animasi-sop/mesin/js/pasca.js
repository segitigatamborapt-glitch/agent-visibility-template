// Pemrosesan akhir (langkah 10 resep): MSAA, fokus kabur (DOF) dari kedalaman, bloom, tone mapping, lalu grading + vignette + butiran film
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const DOF = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, near: { value: .05 }, far: { value: 6000 }, fokus: { value: 6 }, apertur: { value: 0 }, maks: { value: 10 }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform float near, far, fokus, apertur, maks; uniform vec2 res; varying vec2 vUv;
    float lin(float d){ float z = d * 2. - 1.; return (2. * near * far) / (far + near - z * (far - near)); }
    float coc(float dist){ return clamp(apertur * abs(dist - fokus) / max(dist, .01), 0., maks); }
    void main(){
      vec4 c0 = texture2D(tDiffuse, vUv); if (apertur <= 0.) { gl_FragColor = c0; return; }
      float d0 = lin(texture2D(tDepth, vUv).x), r0 = coc(d0); vec3 acc = c0.rgb; float wsum = 1.;
      const int N = 28; float ga = 2.39996323;
      for (int i = 1; i <= N; i++) {
        float fi = float(i), rr = sqrt(fi / float(N)) * maks, a = fi * ga; vec2 off = vec2(cos(a), sin(a)) * rr / res;
        vec2 uv = vUv + off; float ds = lin(texture2D(tDepth, uv).x), rs = coc(ds);
        // sampel menyumbang bila lingkaran blurnya menjangkau titik ini
        float w = smoothstep(rr - 1., rr + 1., rs);
        if (ds > d0) w *= smoothstep(rr - 1., rr + 1., r0);   // latar yang jauh tidak bocor ke objek yang lebih dekat dan tajam
        acc += texture2D(tDiffuse, uv).rgb * w; wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.);
    }`,
};
const GRADE = {
  uniforms: { tDiffuse: { value: null }, waktu: { value: 0 }, hangat: { value: 0 }, kontras: { value: 1.08 }, jenuh: { value: 1.14 }, vignet: { value: .32 }, butir: { value: .028 }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float waktu, hangat, kontras, jenuh, vignet, butir; uniform vec2 res; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + waktu * 17.13) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(l), c, jenuh);
      c = (c - .5) * kontras + .5;
      // bayangan sejuk kebiruan, sorotan hangat keemasan (resep "warm lighting")
      c += (vec3(-.012, .0, .02) * (1. - smoothstep(.0, .5, l)) + vec3(.03, .012, -.03) * smoothstep(.45, 1., l)) * (.6 + hangat);
      c *= mix(vec3(1.), vec3(1.05, .985, .9), hangat);
      vec2 q = vUv - .5; q.x *= res.x / res.y; float v = 1. - vignet * smoothstep(.35, 1.0, length(q) * 1.15); c *= v;
      c += (h(vUv * res) - .5) * butir;
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }`,
};

export function buatPasca(renderer, scene, camera, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType;
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, camera));
  const dof = new ShaderPass(DOF); dof.uniforms.res.value.set(W, H); comp.addPass(dof);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .35, .7, .88); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const grade = new ShaderPass(GRADE); grade.uniforms.res.value.set(W, H); comp.addPass(grade);
  const baca = dof.render.bind(dof);
  dof.render = function (renderer, writeBuffer, readBuffer, dt, mask) { this.uniforms.tDepth.value = readBuffer.depthTexture; baca(renderer, writeBuffer, readBuffer, dt, mask); };
  return {
    comp, dof, bloom, grade,
    render(o = {}) {
      dof.uniforms.near.value = camera.near; dof.uniforms.far.value = camera.far; dof.uniforms.fokus.value = o.fokus ?? 8; dof.uniforms.apertur.value = o.apertur ?? 0; dof.uniforms.maks.value = o.maks ?? 9 * W / 1920;
      bloom.strength = o.bloom ?? .35; bloom.threshold = o.ambang ?? .88; bloom.radius = o.radius ?? .7;
      grade.uniforms.waktu.value = o.waktu ?? 0; grade.uniforms.hangat.value = o.hangat ?? 0; grade.uniforms.vignet.value = o.vignet ?? .32;
      comp.render();
    },
  };
}
