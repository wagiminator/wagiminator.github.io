// The hunting reserve: height field, textured ground, water
import * as THREE from "three";
import { fbm, valueNoise, smooth, clamp, lerp } from "./noise.js";

export const SIZE = 1200;          // metres, the reserve is SIZE x SIZE around the origin
export const SEG = 300;            // 4 m grid
export const WATER = 0;            // water level

export function makeHeightField(seed) {
  const base = fbm(seed, 6), ridge = fbm(seed + 7, 4), warp = fbm(seed + 13, 3), forest = fbm(seed + 21, 4);
  const lakeN = valueNoise(seed + 33), micro = fbm(seed + 41, 3);
  const riverX = (z) => 110 * Math.sin(z / 250 + 0.6) + 45 * Math.sin(z / 91 + 2.1) - 40;
  function h(x, z) {
    const wx = x + (warp(x / 300, z / 300) - 0.5) * 120, wz = z + (warp(z / 300 + 9, x / 300) - 0.5) * 120;
    let y = (base(wx / 420, wz / 420) - 0.42) * 80 + 9;
    const r = ridge(wx / 160, wz / 160);
    y += Math.pow(Math.abs(r - 0.5) * 2, 2) * 34 * smooth(0, 30, y + 10);
    // small hills and hollows: places to hide behind
    y += (micro(wx / 38, wz / 38) - 0.5) * 9 * smooth(2, 10, y);
    // river valley winding from north to south
    const d = Math.abs(x - riverX(z));
    y = Math.max(y, lerp(1.5, 5, smooth(30, 120, d)));
    y = lerp(-3.2, y, smooth(7, 48, d));
    // a lake in the south-east
    const ld = Math.hypot(x - 260, z - 300) + (lakeN(x / 60, z / 60) - 0.5) * 50;
    y = lerp(-4, y, smooth(55, 120, ld));
    // mountains around the reserve
    const e = Math.max(Math.abs(x), Math.abs(z));
    y += smooth(SIZE / 2 - 170, SIZE / 2 - 10, e) * 110;
    return y;
  }
  return { h, forest: (x, z) => forest(x / 140, z / 140), riverX };
}

export function buildTerrain(field, tex) {
  const N = SEG + 1, step = SIZE / SEG;
  const heights = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) heights[j * N + i] = field.h(-SIZE / 2 + i * step, -SIZE / 2 + j * step);
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    // PlaneGeometry rotated: rows go from -z to +z after rotation
    const x = pos.getX(k), z = pos.getZ(k);
    const i = Math.round((x + SIZE / 2) / step), j = Math.round((z + SIZE / 2) / step);
    pos.setY(k, heights[j * N + i]);
  }
  geo.computeVertexNormals();
  // splat weights: ferns, soil, rock, mud
  const nrm = geo.attributes.normal, splat = new Float32Array(pos.count * 4);
  const patch = fbm(91, 3);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), ny = nrm.getY(k);
    let rock = smooth(0.86, 0.72, ny) + smooth(55, 80, y);
    let mud = smooth(2.2, 0.4, y);
    let soil = clamp((field.forest(x, z) - 0.52) * 4, 0, 1) * 0.8 + smooth(0.55, 0.75, patch(x / 40, z / 40)) * 0.7;
    rock = clamp(rock, 0, 1); mud = clamp(mud, 0, 1) * (1 - rock); soil = clamp(soil, 0, 1) * (1 - rock) * (1 - mud);
    const fern = Math.max(0, 1 - rock - mud - soil);
    const s = fern + soil + rock + mud;
    splat.set([fern / s, soil / s, rock / s, mud / s], k * 4);
  }
  geo.setAttribute("splat", new THREE.BufferAttribute(splat, 4));

  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tG = { value: tex.ground }; sh.uniforms.tS = { value: tex.soil }; sh.uniforms.tR = { value: tex.rock }; sh.uniforms.tM = { value: tex.mud };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 splat;\nvarying vec4 vSplat;\nvarying vec3 vWPos;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvSplat = splat;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
uniform sampler2D tG, tS, tR, tM;
varying vec4 vSplat;
varying vec3 vWPos;
vec3 tri(sampler2D t, vec2 p) { return mix(texture2D(t, p / 3.2).rgb, texture2D(t, p / 29.0 + 0.37).rgb, 0.4); }`)
      .replace("#include <map_fragment>", `
vec2 p = vWPos.xz;
vec3 c = tri(tG, p) * vSplat.x + tri(tS, p) * vSplat.y + tri(tR, p * 0.8) * vSplat.z + tri(tM, p) * vSplat.w;
float far = smoothstep(60.0, 400.0, length(vWPos - cameraPosition));
c = mix(c, c * 0.92 + vec3(0.01, 0.015, 0.0), far);
diffuseColor.rgb *= c;`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;

  function heightAt(x, z) {
    const fx = clamp((x + SIZE / 2) / step, 0, SEG - 1e-4), fz = clamp((z + SIZE / 2) / step, 0, SEG - 1e-4);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = heights[j * N + i], b = heights[j * N + i + 1], c = heights[(j + 1) * N + i], d = heights[(j + 1) * N + i + 1];
    // same triangle split as PlaneGeometry (a-c-b, c-d-b)
    if (u + v < 1) return a + (b - a) * u + (c - a) * v;
    return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  function normalAt(x, z, out = new THREE.Vector3()) {
    const e = 1.5;
    return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
  }
  return { mesh, heightAt, normalAt, heights, N };
}

// Water: one large plane, colour from depth (height map texture), moving ripples, fresnel and sun glint
export function buildWater(terrain, sunDir) {
  const N = terrain.N, data = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { const d = clamp((WATER - terrain.heights[k]) / 4, 0, 1); data[k * 4] = d * 255; data[k * 4 + 3] = 255; }
  const depthTex = new THREE.DataTexture(data, N, N); depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, 1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    defines: {},
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, depth: { value: depthTex }, sun: { value: sunDir }, sky: { value: new THREE.Color(0x9cc4dc) }, size: { value: SIZE } }]),
    vertexShader: `varying vec3 vW; varying vec2 vUv;
#include <fog_pars_vertex>
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float t; uniform sampler2D depth; uniform vec3 sun; uniform vec3 sky; uniform float size; varying vec3 vW; varying vec2 vUv;
#include <fog_pars_fragment>
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hsh(i), hsh(i+vec2(1,0)), f.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), f.x), f.y); }
float wh(vec2 p){ return vn(p*0.35 + vec2(t*0.25, t*0.1))*0.6 + vn(p*0.9 - vec2(t*0.3, -t*0.45))*0.3 + vn(p*2.3 + vec2(t*0.7, t*0.2))*0.1; }
void main(){
  float d = texture2D(depth, vec2(vUv.x, 1.0 - vUv.y)).r;
  if (d <= 0.001) discard;
  vec2 p = vW.xz;
#ifdef LOWQ
  vec3 n = normalize(vec3(0.05*cos(p.x*0.9 + t*1.3) + 0.03*cos(p.x*2.3 - p.y*1.7 + t*2.1), 1.0, 0.05*cos(p.y*0.8 - t*1.1) + 0.03*cos(p.y*2.7 + p.x*1.3 + t*1.7)));
#else
  float e = 0.15, h0 = wh(p);
  vec3 n = normalize(vec3((h0 - wh(p + vec2(e,0.0))) * 1.6, e, (h0 - wh(p + vec2(0.0,e))) * 1.6));
#endif
  vec3 v = normalize(cameraPosition - vW);
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 deep = mix(vec3(0.22,0.27,0.18), vec3(0.04,0.11,0.12), d);
  vec3 col = mix(deep, sky, fr * 0.85);
  vec3 h = normalize(sun + v);
  col += vec3(1.0,0.92,0.75) * pow(max(dot(n,h),0.0), 220.0) * 2.5;
  float a = smoothstep(0.0, 0.12, d) * (0.75 + 0.25*fr);
  float foam = smoothstep(0.08, 0.0, d) * (0.5 + 0.5*sin(p.x*3.0 + p.y*2.0 + t*2.0));
  col = mix(col, vec3(0.85,0.85,0.8), foam*0.35);
  gl_FragColor = vec4(pow(col, vec3(2.2)), max(a, foam*0.5));
#include <fog_fragment>
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER;
  mesh.renderOrder = 2;
  return mesh;
}
