// The dust layer of "how planets form": light added to the disk's picture, on a canvas of its own between it and the lines. Some ten
// thousand motes of dust go round with the gas (placed by the GPU alone, from a seed each and the time), and what a stage's own solids
// give (solids.js: a place on the screen, where it was a moment ago, a colour, a flux). All of it is light: each mote is smeared along
// its way as in an exposure, its flux kept, summed in half floats, with the glow that bright points have in a lens, and then through one
// curve onto the page. The canvas is premultiplied, so a pixel of little alpha adds its light to the disk; what alpha there is dims the
// disk beneath (its middle tones are deepened towards the picture's edges, so that the star and the dust are what is bright). Never of none:
// some browsers leave out a pixel of alpha 0 whatever its light, and a black patch stood over the star (OUT_FS).

import { BALL, BALL_FS, BALL_VS } from './balls.js';
import { bindTex, FULLSCREEN_VS, freeTarget, program, target } from './gl.js';

const HALF = (gl) => [{ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR }];
// (where a machine cannot keep up, step by step: the share of the motes, the pixels to one of the canvas's)
const STEPS = [[1, 1], [0.55, 1], [0.4, 0.7], [0.2, 0.5]], SHARE = 130000, MOST = 9;   // (SHARE: as many motes as the stages' fluxes are set for: fewer are each the brighter)
const FRONT = 0.2;   // (the share of the motes that passes before the bodies)
const STRIDE = 11;   // (a streak: x0 y0 x1 y1 in device px from the top left, its colour, its light, its width, how strong at its head and end; an end < 0: a mote)

const QUAD = `
out vec2 vP; out vec2 vL; out vec4 vC; out vec2 vE;
uniform vec2 uRes;
// a quad about the way from b (a moment ago) to a (now), in device px; s: the width (a Gaussian's sigma)
void quad(vec2 a, vec2 b, float s, vec4 c) {
  vec2 d = a - b; float L = length(d); vec2 u = L > 1e-3 ? d / L : vec2(1.0, 0.0), v = vec2(-u.y, u.x);
  vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1); float m = 3.0 * s + 0.5;
  vec2 q = vec2(mix(-L - m, m, k.x), mix(-m, m, k.y)), p = a + u * q.x + v * q.y;
  vP = q; vL = vec2(L, s); vC = c; vE = vec2(1.0, -1.0);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vP; in vec2 vL; in vec4 vC; in vec2 vE; out vec4 o;
void main() {
  float L = vL.x, s = vL.y, x = vP.x;
  // (a piece of a line: no round ends, so that pieces meet without a bead; its light is its brightness)
  if (vE.y >= 0.0) { if (x > 0.0 || x < -L) discard; o = vec4(vC.rgb * vC.a * mix(vE.y, vE.x, 1.0 + x / L) * exp(-0.5 * vP.y * vP.y / (s * s)), 1.0); return; }
  float e = x > 0.0 ? x : min(x + L, 0.0), d2 = vP.y * vP.y + e * e;
  // (brightest at its head, nothing at its end; the flux of the whole kept)
  float f = L > 0.01 ? pow(clamp(1.0 + x / (L + 2.0 * s), 0.0, 1.0), 1.6) : 1.0;
  o = vec4(vC.rgb * vC.a * f * exp(-0.5 * d2 / (s * s)) / (6.283 * s * s + 1.0 * L * s), 1.0);
}`;

// the motes that go round with the gas
const MOTE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aS;
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec4 uTan;   // (tanX, tanY, at)
uniform float uT, uSmear, uPx, uFlux;
uniform vec2 uTint; uniform vec4 uDisk;   // (from, to (au), the turn's R0 and its rate there)
uniform sampler2D uSig;   // (how much dust there is at each radius, even in ln R)
${QUAD}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 scr(vec3 P) { vec3 q = P - uEye; float d = dot(q, uFwd);
  return vec3(((dot(q, uRight) / (d * uTan.x) + uTan.z) * 0.5 + 0.5) * uRes.x, (0.5 - 0.5 * (uTan.w + dot(q, uUp) / (d * uTan.y))) * uRes.y, d); }
void main() {
  float R = uDisk.x + (uDisk.y - uDisk.x) * pow(aS.x, 1.15), w = uDisk.w / (pow(R / uDisk.z, 1.5) + 0.12);
  float ph = 6.28318 * aS.y + w * uT, z = R * 0.022 * (aS.z - 0.5) * 2.0 * abs(aS.z - 0.5) * 2.0, q = ph - w * uSmear;
  vec3 P = vec3(R * cos(ph), R * sin(ph), z), A = vec3(R * cos(q), R * sin(q), z), a = scr(P), b = scr(A);
  // (denser and thinner by long trailing streams, which go round slowly)
  float lr = log(R), arm = ph + 2.6 * lr - 0.05 * uT, n = 0.0;
  for (int i = 0; i < 2; i++) { float k = i == 0 ? 3.0 : 7.0; vec2 c = vec2(cos(arm), sin(arm)) * k; n += (i == 0 ? 0.62 : 0.38) * noise(c + vec2(lr * (3.0 + 3.0 * float(i)), 9.0 * float(i))); }
  float str = smoothstep(0.32, 0.78, n);
  // (starlight goes on forwards more than back: the side between the star and the eye is the brighter one)
  vec3 l = normalize(P), v = normalize(uEye - P); float mu = dot(l, v), g = 0.42, hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
  float big = pow(aS.w, 14.0), sig = texture(uSig, vec2((lr - log(uDisk.x)) / log(uDisk.y / uDisk.x), 0.5)).r;
  float flux = uFlux * (0.3 + 0.8 * str) * (0.3 + 3.2 * big) * hg * pow(R / uDisk.z, -0.35) * smoothstep(0.0, 0.42, R / uDisk.z) * sig;
  vec3 c = mix(vec3(1.0, 0.63, 0.34), vec3(0.60, 0.74, 1.0), smoothstep(uTint.x, uTint.y, R)); c = mix(c, vec3(1.0, 0.95, 0.88), 0.25 + 0.4 * big);
  if (a.z < 0.0 || b.z < 0.0 || flux < 1e-3) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  quad(a.xy, b.xy, uPx * (0.42 + 0.3 * big), vec4(c, flux));
}`;
// the stage's own
const STREAK_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aP; layout(location = 1) in vec4 aC; layout(location = 2) in vec3 aW;
${QUAD}
void main() { quad(aP.xy, aP.zw, aW.x, aC); vE = aW.yz; }`;
const DOWN_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 4; vec4 s = vec4(0.0); for (int i = 0; i < 16; i++) s += texelFetch(uSrc, p + ivec2(i & 3, i >> 2), 0); o = s / 16.0; }`;
const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uDir; out vec4 o;
void main() { vec2 t = 1.0 / vec2(textureSize(uSrc, 0)), p = gl_FragCoord.xy * t; vec4 s = vec4(0.0); float w = 0.0;
  for (int i = -8; i <= 8; i++) { float k = exp(-0.5 * float(i * i) / 12.0); s += k * texture(uSrc, p + uDir * t * float(i)); w += k; } o = s / w; }`;
const OUT_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc, uNear, uFar; uniform vec2 uRes, uSun; uniform vec4 uShade; uniform float uAmp, uGain; out vec4 o;
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec4 uTan, uVeil; uniform vec2 uVeilR;   // (the eye; a veil over the disk's plane: its colour, how much it covers, from-to au)
void main() {
  vec2 p = gl_FragCoord.xy / uRes;
  vec4 src = texture(uSrc, p); vec3 c = src.rgb + 0.7 * texture(uNear, p).rgb + 0.6 * texture(uFar, p).rgb;
  // (one curve on the brightness, its hue kept, paler only where it is very bright)
  c *= uGain; float Y = max(max(c.r, c.g), c.b) + 1e-5, T = 1.0 - exp(-Y); c = mix(c / Y, vec3(1.0, 0.97, 0.93), 0.75 * smoothstep(0.9, 5.0, Y)) * T;
  float d = length((gl_FragCoord.xy - uSun) / uRes.y), e = length((p - 0.5) * vec2(1.15, 1.0));
  float a = mix(uShade.x, uShade.y, smoothstep(0.02, uShade.w, d)); a = mix(a, uShade.z, smoothstep(0.3, 0.75, e));
  if (uVeil.a > 0.0) {
    vec2 q = 2.0 * p - 1.0 - uTan.zw; vec3 w = uFwd + uRight * q.x * uTan.x + uUp * q.y * uTan.y; float t = -uEye.z / w.z, R = t > 0.0 ? length(uEye.xy + t * w.xy) : 1e6;
    float k = smoothstep(uVeilR.x, uVeilR.y, R); a = mix(a, max(a, uVeil.a), k); c += uVeil.rgb * k * pow(uVeilR.y / max(R, uVeilR.y), 0.6) * (1.0 - 0.75 * smoothstep(0.3, 0.75, e));
  }
  a = 1.0 - (1.0 - a) * (1.0 - clamp(src.a, 0.0, 1.0));   // (a body hides the disk behind it, and its shadow dims it)
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  o = vec4(max(c + n / 255.0, 0.0), 0.0) * uAmp; o.a = clamp(a + n / 255.0, 1.2 / 255.0, 1.0);
}`;

export class Dust {
  // (made when a stage first asks for it, not with the page; kept for a picture saved of it: preserveDrawingBuffer. Without it, or once it
  // fails, ok is false and the solids are drawn on the lines' canvas alone, as marks)
  constructor(canvas, n = 80000) {
    this.k = 1;   // (how strong what is added now is: one stage gives way to the next, solids.js draw)
    this.canvas = canvas; this.n = n; this.on = false; this.list = []; this.near = []; this.balls = []; this.state = canvas ? 'new' : 'none'; this.step = 0; this.late = 0; this.took = []; this.asked = null;
    canvas?.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.state = 'lost'; });
    canvas?.addEventListener('webglcontextrestored', () => { this.full = this.a = this.b = this.c = this.d = this.asked = null; this.state = 'new'; });
  }
  get ok() {
    if (this.state === 'new') { try { this.make(); this.state = 'ok'; } catch (e) { console.warn('dust layer:', e); this.fail(); } }
    return this.state === 'ok';
  }
  fail() { this.state = 'none'; this.canvas.style.opacity = 0; this.on = false; this.drop(); }
  drop() { this.list.length = this.near.length = this.balls.length = 0; }
  make() {
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }), { n } = this;
    if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no half-float targets');
    this.mote = program(gl, MOTE_VS, FS, 'motes'); this.streak = program(gl, STREAK_VS, FS, 'streaks'); this.orb = program(gl, BALL_VS, BALL_FS, 'balls');
    this.down = program(gl, FULLSCREEN_VS, DOWN_FS, 'dust down'); this.blur = program(gl, FULLSCREEN_VS, BLUR_FS, 'dust blur'); this.out = program(gl, FULLSCREEN_VS, OUT_FS, 'dust out');
    for (const p of [this.mote, this.streak, this.orb, this.down, this.blur, this.out]) p.u;   // (an error in one is found here)
    this.empty = gl.createVertexArray();
    // (seeds: by chance, the same each time; an even sequence shows as a lattice once the orbits have pulled it apart)
    const s = new Float32Array(4 * n); let a = 20261227;
    for (let i = 0; i < 4 * n; i++) { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; s[i] = ((x ^ (x >>> 14)) >>> 0) / 4294967296; }
    // (in two lots: those drawn behind the bodies, and those before them)
    const seeds = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW);
    [this.vm, this.vn] = [0, Math.round((1 - FRONT) * n)].map((from) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 16 * from); gl.vertexAttribDivisor(0, 1); return v; });
    this.vs = gl.createVertexArray(); gl.bindVertexArray(this.vs); this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    [[4, 0], [4, 4], [3, 8]].forEach(([size, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 4 * STRIDE, 4 * at); gl.vertexAttribDivisor(i, 1); });
    this.vb = gl.createVertexArray(); gl.bindVertexArray(this.vb); this.bbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bbuf);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 4 * BALL, 16 * i); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.sigs = new Map();
  }
  // (near: before the bodies, not behind them)
  add(x0, y0, x1, y1, rgb, light, w, head = 1, end = -1, near = false) { (near ? this.near : this.list).push(x0, y0, x1, y1, rgb[0], rgb[1], rgb[2], light * this.k, w, head, end); }
  // how much dust there is at each radius, as a texture (the last few kept)
  sigOf(m) {
    const { gl, sigs } = this; let tex = sigs.get(m.key);
    if (tex) return tex;
    if (sigs.size > 3) { const [k, old] = sigs.entries().next().value; gl.deleteTexture(old); sigs.delete(k); }
    const N = 256, v = new Float32Array(N); for (let i = 0; i < N; i++) v[i] = m.sig ? m.sig(m.lo * Math.pow(m.hi / m.lo, (i + 0.5) / N)) : 1;
    sigs.set(m.key, tex = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, 1, 0, gl.RED, gl.FLOAT, v);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    return tex;
  }
  clear() { if (!this.on) return; this.on = false; this.drop(); this.canvas.style.opacity = 0; }
  size(w, h) {
    const gl = this.gl;
    if (this.full?.w === w && this.full.h === h) return;
    this.canvas.width = w; this.canvas.height = h;
    for (const k of ['full', 'a', 'b', 'c', 'd']) freeTarget(gl, this[k]);
    const q = [Math.ceil(w / 4), Math.ceil(h / 4)], e = [Math.ceil(w / 16), Math.ceil(h / 16)];
    this.full = target(gl, w, h, HALF(gl)); this.a = target(gl, ...q, HALF(gl)); this.b = target(gl, ...q, HALF(gl)); this.c = target(gl, ...e, HALF(gl)); this.d = target(gl, ...e, HALF(gl));
  }
  // o: { amp, motes: a list of { t, lo, hi, R0, P, flux, sig(R), key }, shade: [at the star, over the disk, at the edges, how far the star's own reaches], gain, sun }
  // how much finer than a CSS pixel it is drawn
  px(W, H, dpr) { return Math.min(dpr, 2, Math.sqrt(6e6 / (W * H))) * STEPS[this.step][1]; }
  // What a picture costs the GPU, where the browser tells (one asked at a time; the middle one of 15): over MOST ms, a step lighter from
  // then on. Elsewhere: whether it has not done one within 70 ms, again and again. (Only of a picture made while the disk's own
  // stands (o.quiet): the time counts what waits for the GPU too, and for some 4 s after a flight the disk is being refined on it, which
  // took a fast machine for a slow one.)
  watch() {
    const gl = this.gl, X = this.timer;
    let slow = false;
    if (X) {
      if (this.asked && gl.getQueryParameter(this.asked, gl.QUERY_RESULT_AVAILABLE)) {
        if (!gl.getParameter(X.GPU_DISJOINT_EXT)) this.took.push(gl.getQueryParameter(this.asked, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(this.asked); this.asked = null;
      }
      if (this.took.length >= 15) { this.ms = this.took.sort((a, b) => a - b)[7]; this.took.length = 0; slow = this.ms > MOST; }
    } else if (this.asked) {
      if (gl.getSyncParameter(this.asked.sync, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(this.asked.sync); this.asked = null; this.late = Math.max(0, this.late - 1); }
      else if (performance.now() - this.asked.t > 70) { this.asked.t = Infinity; this.late += 2; slow = this.late > 16; }
    }
    if (slow && this.step < STEPS.length - 1) { this.step++; this.late = 0; }
  }
  draw(cam, W, H, dpr, o) {
    this.watch();
    const gl = this.gl, ask = !this.asked && !!o.quiet; if (ask && this.timer) gl.beginQuery(this.timer.TIME_ELAPSED_EXT, this.asked = gl.createQuery());
    const n = Math.round(this.n * STEPS[this.step][0]), w = Math.round(W * dpr), h = Math.round(H * dpr);
    this.size(w, h); if (!this.on) { this.on = true; this.canvas.style.opacity = 1; }
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.full.fbo); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // (light adds up; the layer's alpha is how much the bodies hide)
    const adds = () => gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE), lines = (list) => {
      if (!list.length) return;
      const { prog, u } = this.streak; gl.useProgram(prog); gl.uniform2f(u.uRes, w, h);
      gl.bindVertexArray(this.vs); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / STRIDE);
    };
    gl.enable(gl.BLEND); adds();
    // (vm: those behind the bodies; vn: those before them)
    const motes = (vao, share) => { for (const m of o.motes || []) {
      const tex = this.sigOf(m), { prog, u } = this.mote; gl.useProgram(prog); bindTex(gl, 0, tex, u.uSig);
      gl.uniform3fv(u.uEye, cam.pos); gl.uniform3fv(u.uRight, cam.right); gl.uniform3fv(u.uUp, cam.up); gl.uniform3fv(u.uFwd, cam.fwd);
      gl.uniform4f(u.uTan, cam.tanX, cam.tanY, cam.at[0], cam.at[1]); gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uT, m.t); gl.uniform1f(u.uSmear, m.smear ?? 0.07); gl.uniform1f(u.uPx, dpr); gl.uniform1f(u.uFlux, m.flux * dpr * dpr * SHARE / n); gl.uniform2fv(u.uTint, m.tint || [0.25 * m.R0, 1.9 * m.R0]);
      gl.uniform4f(u.uDisk, m.lo, m.hi, m.R0, 2 * Math.PI / m.P);
      gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(share * n));
    } };
    motes(this.vm, 1 - FRONT);
    lines(this.list);
    if (this.balls.length) {
      const { prog, u } = this.orb; gl.useProgram(prog); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTilt, o.tilt ?? 0.6); gl.uniform3fv(u.uRound, o.round || [0.02, 0.02, 0.024]);
      gl.bindVertexArray(this.vb); gl.bindBuffer(gl.ARRAY_BUFFER, this.bbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.balls), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.balls.length / BALL); adds();
    }
    motes(this.vn, FRONT);
    lines(this.near); this.drop();
    gl.disable(gl.BLEND); gl.bindVertexArray(this.empty);
    const pass = (p, src, dst, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo); gl.viewport(0, 0, dst.w, dst.h); gl.useProgram(p.prog); bindTex(gl, 0, src.tex[0].tex, p.u.uSrc); set?.(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const blur = (a, b, k) => { pass(this.blur, a, b, (u) => gl.uniform2f(u.uDir, k, 0)); pass(this.blur, b, a, (u) => gl.uniform2f(u.uDir, 0, k)); };
    pass(this.down, this.full, this.a); blur(this.a, this.b, 0.5); pass(this.down, this.a, this.c); blur(this.c, this.d, 1);
    const p = this.out; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(p.prog);
    bindTex(gl, 0, this.full.tex[0].tex, p.u.uSrc); bindTex(gl, 1, this.a.tex[0].tex, p.u.uNear); bindTex(gl, 2, this.c.tex[0].tex, p.u.uFar);
    gl.uniform2f(p.u.uRes, w, h); gl.uniform2f(p.u.uSun, (o.sun?.[0] ?? W / 2) * dpr, h - (o.sun?.[1] ?? H / 2) * dpr); gl.uniform4fv(p.u.uShade, o.shade || [0, 0, 0, 1]); gl.uniform1f(p.u.uAmp, o.amp); gl.uniform1f(p.u.uGain, o.gain ?? 1);
    const v = o.veil; gl.uniform4f(p.u.uVeil, ...(v ? [...v.rgb, v.a] : [0, 0, 0, 0])); gl.uniform2f(p.u.uVeilR, v ? v.from : 0, v ? v.to : 1);
    gl.uniform3fv(p.u.uEye, cam.pos); gl.uniform3fv(p.u.uRight, cam.right); gl.uniform3fv(p.u.uUp, cam.up); gl.uniform3fv(p.u.uFwd, cam.fwd); gl.uniform4f(p.u.uTan, cam.tanX, cam.tanY, cam.at[0], cam.at[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (ask && this.timer) gl.endQuery(this.timer.TIME_ELAPSED_EXT); else if (ask) this.asked = { sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now() };
    gl.flush();
  }
}
