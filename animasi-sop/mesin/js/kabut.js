// Kabut volumetrik berbasis ketinggian (langkah 8): kerapatan menebal dekat tanah, diintegrasikan sepanjang sinar kamera
import * as THREE from 'three';
export const KABUT = { value: new THREE.Vector3(.12, 0, 1) };   // x = laju turun kerapatan terhadap tinggi, y = tambahan kerapatan di tanah, z = kerapatan dasar
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying float vFogY;\n#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogY = (inverse(viewMatrix) * mvPosition).y;\n#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying float vFogDepth; varying float vFogY; uniform vec3 uKabut;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear; uniform float fogFar;
 #endif
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 #ifdef FOG_EXP2
  float dyF = vFogY - cameraPosition.y, akF = uKabut.x * dyF, tF = abs(akF) > 1e-3 ? (1.0 - exp(-akF)) / akF : 1.0;
  float rapat = uKabut.z + uKabut.y * exp(-uKabut.x * cameraPosition.y) * tF;
  float fogFactor = 1.0 - exp( - pow(fogDensity * rapat * vFogDepth, 2.0) );
 #else
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
 #endif
 gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
// uniform uKabut dipasang lewat onBeforeCompile global: hook ke WebGLRenderer melalui prototipe Material
const asal = THREE.Material.prototype.onBeforeCompile;
THREE.Material.prototype.onBeforeCompile = function (sh, r) { if (sh.fragmentShader.includes('uKabut')) sh.uniforms.uKabut = KABUT; if (asal) asal.call(this, sh, r); };
