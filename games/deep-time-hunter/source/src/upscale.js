// Render the 3D view at a lower resolution and scale it up to the screen with contrast-adaptive sharpening.
// The scene is drawn into a linear half-float target; tone mapping and sRGB output happen in the upscale pass.
import * as THREE from "three";

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const FS = `
precision highp float;
uniform sampler2D src; uniform vec2 srcSize; uniform float sharp; uniform float exposure;
varying vec2 vUv;
// ACES filmic (same curve as three.js)
vec3 RRTAndODTFit(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
vec3 aces(vec3 c){
  const mat3 i = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
  const mat3 o = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
  c *= exposure / 0.6; c = i * c; c = RRTAndODTFit(c); c = o * c; return clamp(c, 0.0, 1.0);
}
vec3 tap(vec2 uv){ return aces(texture2D(src, uv).rgb); }
vec3 srgb(vec3 c){ return mix(c * 12.92, pow(c, vec3(1.0/2.4)) * 1.055 - 0.055, step(0.0031308, c)); }
void main(){
  vec2 p = 1.0 / srcSize;
  vec3 c = tap(vUv), n = tap(vUv + vec2(0.0, p.y)), s = tap(vUv - vec2(0.0, p.y)), e = tap(vUv + vec2(p.x, 0.0)), w = tap(vUv - vec2(p.x, 0.0));
  vec3 mn = min(c, min(min(n, s), min(e, w))), mx = max(c, max(max(n, s), max(e, w)));
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0));
  vec3 wt = amp * (-1.0 / mix(8.0, 5.0, sharp));
  vec3 col = (c + (n + s + e + w) * wt) / (1.0 + 4.0 * wt);
  gl_FragColor = vec4(srgb(clamp(col, 0.0, 1.0)), 1.0);
}`;

export class Upscaler {
  constructor(renderer) {
    this.r = renderer;
    this.scale = 1;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0, depthBuffer: true });
    this.rt.texture.minFilter = this.rt.texture.magFilter = THREE.LinearFilter;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { src: { value: this.rt.texture }, srcSize: { value: new THREE.Vector2(4, 4) }, sharp: { value: 0.6 }, exposure: { value: 1 } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // samples: multisampling inside the small target (0 on the low level)
  setSamples(n) { if (this.rt.samples !== n) { this.rt.samples = n; this.rt.dispose(); } }
  setScale(s) { this.scale = Math.max(0.5, Math.min(1, s)); this.resize(); }
  resize() {
    const v = this.r.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(16, Math.round(v.x * this.scale)), h = Math.max(16, Math.round(v.y * this.scale));
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    this.mat.uniforms.srcSize.value.set(w, h);
    // sharpen more when the picture is scaled up more
    this.mat.uniforms.sharp.value = 0.35 + (1 - this.scale) * 0.9;
  }
  begin() { this.r.setRenderTarget(this.rt); }
  end() {
    this.mat.uniforms.exposure.value = this.r.toneMappingExposure;
    this.r.setRenderTarget(null);
    this.r.render(this.scene, this.cam);
  }
}
