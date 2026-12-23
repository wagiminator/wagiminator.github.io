/* STARHAUL: the way from the scene to the screen – a light picture format, a glow made from small copies of the picture
   and everything put together in a single full-screen pass. */
import * as THREE from "three";

const quad = new THREE.Mesh(new THREE.BufferGeometry(), null);
quad.geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
quad.frustumCulled = false;
const cam = new THREE.Camera(), VERT = "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial(Object.assign({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }, more));
const LEVELS = 4;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.samples = -1; this.w = this.h = 0;
    this.small = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    const u = () => ({ map: { value: null }, step: { value: new THREE.Vector2() } });
    const four = (d) => `(texture2D(map, vUv + step * vec2(-${d}, -${d})).rgb + texture2D(map, vUv + step * vec2(${d}, -${d})).rgb + texture2D(map, vUv + step * vec2(-${d}, ${d})).rgb + texture2D(map, vUv + step * vec2(${d}, ${d})).rgb) * 0.25`;
    const head = "uniform sampler2D map; uniform vec2 step; varying vec2 vUv;";
    // only what is brighter than white glows
    this.pick = pass(u(), `${head} void main() { vec3 c = min(${four("1.0")}, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.9, 1.25, l), 1.0); }`);
    this.down = pass(u(), `${head} void main() { gl_FragColor = vec4(${four("1.0")}, 1.0); }`);
    this.up = pass(u(), `${head} void main() { gl_FragColor = vec4((${four("0.75")}) * 0.85, 1.0); }`, { transparent: true, blending: THREE.AdditiveBlending });
    // Without multisampling the edges are smoothed here: where the brightness jumps, the picture is blended along the edge.
    this.final = pass({ map: { value: null }, glow: { value: null }, step: { value: new THREE.Vector2() } }, `uniform sampler2D map; uniform sampler2D glow; uniform vec2 step; varying vec2 vUv;
      float luma(vec3 c) { return sqrt(min(1.0, dot(c, vec3(0.3, 0.59, 0.11)))); }
      void main() {
        vec3 c = texture2D(map, vUv).rgb;
        #if SMOOTH
          float m = luma(c), a = luma(texture2D(map, vUv - step).rgb), b = luma(texture2D(map, vUv + vec2(step.x, -step.y)).rgb), d = luma(texture2D(map, vUv + vec2(-step.x, step.y)).rgb), e = luma(texture2D(map, vUv + step).rgb);
          float lo = min(m, min(min(a, b), min(d, e))), hi = max(m, max(max(a, b), max(d, e)));
          if (hi - lo > max(0.06, hi * 0.16)) {
            vec2 dir = vec2((d + e) - (a + b), (a + d) - (b + e));
            dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + d + e) * 0.03, 0.008)), -6.0, 6.0) * step;
            vec3 n = 0.5 * (min(texture2D(map, vUv - dir / 6.0).rgb, 2.0) + min(texture2D(map, vUv + dir / 6.0).rgb, 2.0));
            vec3 f = 0.5 * n + 0.25 * (min(texture2D(map, vUv - dir * 0.5).rgb, 2.0) + min(texture2D(map, vUv + dir * 0.5).rgb, 2.0));
            float l = luma(f); c = l < lo || l > hi ? n : f;
          }
        #endif
        gl_FragColor = vec4(c + texture2D(glow, vUv).rgb * 0.32, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { toneMapped: true, defines: { SMOOTH: 1 } });
  }
  makeTarget(w, h, samples) {
    if (this.rt) this.rt.dispose();
    const make = (light) => {
      const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
      if (light) { t.texture.format = THREE.RGBFormat; t.texture.internalFormat = "R11F_G11F_B10F"; } // half the memory of the usual format
      return t;
    };
    this.rt = make(this.light !== false);
    if (this.light === undefined) {
      const gl = this.r.getContext(); gl.getError();
      this.r.setRenderTarget(this.rt); this.light = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); this.r.setRenderTarget(null);
      if (!this.light) { this.rt.dispose(); this.rt = make(false); }
    }
  }
  setSize(w, h, samples) {
    w = Math.max(16, Math.floor(w)); h = Math.max(16, Math.floor(h));
    if (w === this.w && h === this.h && samples === this.samples) return;
    this.w = w; this.h = h; this.samples = samples;
    const smooth = samples ? 0 : 1;
    if (this.final.defines.SMOOTH !== smooth) { this.final.defines.SMOOTH = smooth; this.final.needsUpdate = true; }
    this.makeTarget(w, h, samples);
    this.small.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2))));
  }
  // gives the memory back when the simplest setting is chosen
  release() { if (this.rt) { this.rt.dispose(); this.rt = null; } this.w = this.h = 0; for (const t of this.small) t.dispose(); }
  run(mat, from, to) {
    if (from) { mat.uniforms.map.value = from.texture; if (mat.uniforms.step) mat.uniforms.step.value.set(1 / from.width, 1 / from.height); }
    quad.material = mat; this.r.setRenderTarget(to); this.r.render(quad, cam);
  }
  render(scene, camera) {
    const r = this.r, s = this.small, auto = r.autoClear;
    r.setRenderTarget(this.rt); r.render(scene, camera);
    r.autoClear = false;
    this.run(this.pick, this.rt, s[0]);
    for (let i = 1; i < LEVELS; i++) this.run(this.down, s[i - 1], s[i]);
    for (let i = LEVELS - 1; i > 0; i--) this.run(this.up, s[i], s[i - 1]);
    this.final.uniforms.glow.value = s[0].texture;
    this.run(this.final, this.rt, null);
    r.autoClear = auto;
  }
}
