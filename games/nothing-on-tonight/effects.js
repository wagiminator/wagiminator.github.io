/* What a bad aerial, an old projector and other painters do to the finished scene (Nothing On Tonight): one shader that reads the canvas of the scene, and its
   picture goes back onto it. The same arithmetic as in things.cpp and paint.cpp of the game, which still do it themselves where there is no WebGL. */
"use strict";
window.EFFECTS = (() => {
  const SHADER = `precision highp float; uniform sampler2D s; uniform vec2 size; uniform int kind; uniform float q, a, seed;
  float hash(vec2 p) { vec3 v = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); v += dot(v, v.yzx + 33.33); return fract((v.x + v.y) * v.z); }
  vec3 at(vec2 p) { return texture2D(s, clamp(p, vec2(0.), size - 1.) / size + .5 / size).rgb * 255.; }
  float lum(vec3 c) { return dot(c, vec3(77., 150., 29.)) / 256.; }
  float level(float v) { return v < 50. ? 16. : v < 110. ? 92. : v < 178. ? 178. : 255.; }
  void main() {
    vec2 p = floor(vec2(gl_FragCoord.x, size.y - gl_FragCoord.y)); vec3 o = at(p), c = o; float l = lum(o);
    if (kind == 1) {                                                                  // pop art: few colours, and dots for the shades
      float d = 2. * max(1., floor(q + .6)), e = abs(l - lum(at(p + vec2(0., d)))) + abs(l - lum(at(p + vec2(d, 0.)))), z = max(4., floor(q * 7. + .5)), row = floor(p.y / z);
      vec3 w = l + (o - l) * 2.; c = vec3(level(w.r), level(w.g), level(w.b)); vec2 u = vec2(mod(p.x + mod(row, 2.) * floor(z / 2.), z), mod(p.y, z)); u = (u + .5) / z - .5;
      if (length(u) * 352. < 190. - l) c *= .586; if (e > 74.) c = vec3(23., 19., 28.);
    } else if (kind == 2 || kind == 4) {                                              // pointillism and mosaic: one colour for every cell, taken from its middle
      float z = max(4., floor(q * (kind == 4 ? 15. : 10.) + .5)), cy = floor(p.y / z), sh = kind == 2 && mod(cy, 2.) > .5 ? floor(z / 2.) : 0., cx = floor((p.x + sh) / z); vec2 u = vec2(p.x + sh, p.y) - vec2(cx, cy) * z;
      c = at(vec2(cx * z - sh, cy * z) + floor(z / 2.)); float j = floor(hash(vec2(cx, cy)) * 46.) - 23.; vec3 w = c + vec3(j, j * .5, -j); if (kind == 2) { float m = lum(c); w = m + (w - m) * 1.5 + 12.; }
      if (kind == 2) { vec2 d = 2. * u - z + 1.; c = dot(d, d) < z * z * .93 ? w : w * .6875; }
      else { float rim = max(1., floor(z / 12.)); c = u.x < rim || u.y < rim ? vec3(185., 174., 152.) : u.x < rim * 2. || u.y < rim * 2. ? w + 34. : u.x > z - rim * 2. || u.y > z - rim * 2. ? w * .766 : w; }
    } else if (kind == 3 || kind == 5) {                                              // pencil and neon: lines where neighbours differ
      float d = max(1., floor(q * 1.3 + .5)), e = abs(l - lum(at(p + vec2(d, 0.)))) + abs(l - lum(at(p + vec2(0., d))));
      if (kind == 3) { float h = max(5., floor(q * 7. + .5)), v = 250. - min(215., e * 4.), w = floor(h / 4.) + 1.; if (l < 105. && mod(p.x + p.y, h) < w) v -= 62.; if (l < 52. && mod(p.x - p.y, h) < w) v -= 62.; c = vec3(v, v - 2., v - 10.); }
      else { e = min(255., e * 5.); float top = max(max(o.r, o.g), max(o.b, 1.)), low = min(o.r, min(o.g, o.b)), w = max(24., top - low); c = e * (o - low) / w * 1.25 + vec3(e / 6. + o.r / 14., e / 9. + o.g / 16., e / 3. + o.b / 9. + 10.); }
    } else if (kind == 6) c = at(vec2(p.x, size.y - 1. - p.y));                       // a headstand
    else if (kind == 7) { float v = ((l - 118.) * 1.172 + 122.) * a; c = clamp(vec3(v), 0., 255.) * vec3(1., .953, .867); }   // a silent film
    else if (kind == 8) {                                                             // a video tape running backwards
      float v = p.y / size.y, r = hash(vec2(p.y, seed)); bool torn = fract(v + a * 1.7) < .07 || fract(v + a * .9 + .45) < .045; float shift = sin(v * 40. + a * 30.) * size.x * .0025; if (torn) shift += (r - .5) * 256. * size.x / 5200.;
      c = at(p + vec2(floor(shift), 0.)); if (torn && mod(floor(p.x / 7.) + floor(hash(p + seed) * 8.), 9.) < 1.) c = vec3(232., 232., 240.);
    } else if (kind == 9) { float z = max(1., floor(q * 2. + .5)); vec2 k = floor(p / z); float v = floor(hash(k + seed * 7.) * 256.); if (hash(vec2(k.y, seed + 3.)) < .031) v = min(255., v + 90.); c = mix(o, vec3(v), clamp(a, 0., 1.)); }   // snow
    gl_FragColor = vec4(clamp(c, 0., 255.) / 255., 1.);
  }`;
  let gl = null, el = null, at = null, dead = false;
  function setup() {
    el = document.createElement("canvas"); gl = el.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) return false;
    const make = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, "attribute vec2 v; void main() { gl_Position = vec4(v, 0., 1.); }")); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, SHADER)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link"); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const v = gl.getAttribLocation(pr, "v"); gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    at = {}; for (const n of ["size", "kind", "q", "a", "seed"]) at[n] = gl.getUniformLocation(pr, n); return true;
  }
  return {
    draw(g, kind, scale, a) {                                                         // g: the context whose canvas is to be changed
      if (dead) return false; try { if (!gl && !setup()) { dead = true; return false; } } catch (e) { console.warn("effects: " + e.message); dead = true; return false; } if (gl.isContextLost()) { gl = null; return false; }
      const c = g.canvas; if (el.width !== c.width || el.height !== c.height) { el.width = c.width; el.height = c.height; gl.viewport(0, 0, el.width, el.height); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.uniform2f(at.size, el.width, el.height); gl.uniform1i(at.kind, kind); gl.uniform1f(at.q, scale); gl.uniform1f(at.a, a); gl.uniform1f(at.seed, Math.floor(Math.random() * 500)); gl.drawArrays(gl.TRIANGLES, 0, 3);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.drawImage(el, 0, 0); g.restore(); return true;
    },
    off(on) { dead = on !== false; },                                                 // for tests: the game does it by itself
  };
})();
