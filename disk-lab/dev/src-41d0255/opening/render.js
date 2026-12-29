// The opening's pictures (player.js plays them): a WebGL2 context of its own on its own canvas over the stage, so that nothing of
// the engine's is touched and all of it is let go at the end. First the bakes, in bands of a frame each so that the page stays
// responsive: the Earth's maps (before its first frame), the Galaxy seen face-on, the sky as seen from the Sun. Then a frame of any
// moment of the path (path.js frameAt): its layers, each drawn in its own frame of reference, added into a floating-point picture
// (at a share of the canvas's pixels that the player sets from the time the GPU takes) and shown with the display's curve.

import { FULLSCREEN_VS, texture, updateTexture, target, drawable, freeTarget, bindTex, GLError } from '../engine/gl.js';
import { MODEL_LOOK } from '../engine/looks/model.js';
import { lin } from '../engine/tables.js';
import * as SH from './shaders.js';
import { LAND, WATER, DOTS } from './coast.js';
import { makeStars, STRIDE } from './stars.js';
import { M, TAN, PLANETS, SUN_DIR_E, NPOLE_E, MOON_E, CAM_E, U_T, Q_TAURUS, CORE_G, SUN_G, T_PEAK, FAR, frameAt, inFrame, ss } from './path.js';

const RAD = Math.PI / 180;
// The live model's envelope and wind as a table for the last stage (requestEngineFields): off for now. Once it first arrived (on
// 2026-12-10, a slip, gl for this.gl, had kept it from ever arriving) its wind's light drew rings near the star, the march's few
// steps crossing the table's sharp edges in latitude (shaders.js PROTO_FS); the last stage keeps the analytic fit, as v2.2 drew it,
// with the live disk's radius, jet and display settings (syncEngine), until its march takes the table without them.
const ENV_TABLE = false;
// The near-plane dust march took 24–31 ms at 2.4 Mpx before the player's feedback could respond.
// Limit just that diffuse layer to about 1/7 of the work. Stars, clouds and the Galactic overview retain their resolution.
const NEAR_GALAXY_PX = 360000;
// (the lit gas's colour in the outer disk of the model look, which is what shows from afar: its light times shaders.js marchFS's cool tint)
const coolOf = (lit) => lit.map((x, i) => x * [0.54, 0.91, 1.46][i]);
const litOf = (c, lit) => { const d = c.map((x) => 0.6 * x), m = Math.max(d[0], d[1], d[2], 1e-4); return d.map((x, i) => x / m * lit[i]); };

// ---- the world's fixed numbers ----
// The Earth's own axes in the ecliptic's (render.js EARTH_FS uRot): z its north pole; longitude 135 E (Japan) toward the eye at the
// start, so that its morning side faces the eye with the Sun to the right
const EARTH_AXES = (() => {
  const z = NPOLE_E, d = CAM_E.map((c, i) => c - (CAM_E[0] * z[0] + CAM_E[1] * z[1] + CAM_E[2] * z[2]) * z[i]);
  const n = Math.hypot(...d), a = d.map((c) => c / n), b = [z[1] * a[2] - z[2] * a[1], z[2] * a[0] - z[0] * a[2], z[0] * a[1] - z[1] * a[0]];
  const l = 135 * RAD, c = Math.cos(l), s = Math.sin(l);
  const x = a.map((v, i) => c * v - s * b[i]), y = a.map((v, i) => s * v + c * b[i]);
  return [...x, ...y, ...z];
})();
// the planets: their places (au), true radii (au) and colours (their dots')
const PL_R = { mercury: 1.63e-5, venus: 4.05e-5, earth: 4.26e-5, mars: 2.27e-5, jupiter: 4.67e-4, saturn: 3.89e-4, uranus: 1.70e-4, neptune: 1.65e-4 };
const PL_C = { mercury: [0.62, 0.6, 0.57], venus: [1.0, 0.93, 0.78], earth: [0.45, 0.66, 1.0], mars: [1.0, 0.56, 0.36], jupiter: [1.0, 0.86, 0.66],
  saturn: [1.0, 0.89, 0.64], uranus: [0.62, 0.9, 1.0], neptune: [0.42, 0.62, 1.0] };
export const PL_LOOK = { R: PL_R, C: PL_C };   // (for engine/world.js, which draws them where they are today)
const PL_POS = new Float32Array(PLANETS.flatMap((p) => [...p.pos, PL_R[p.id]]));
const MOON_AU = 60.3 * M.RE / M.AU;
// The Taurus clouds' sheets (pc along the view from the core, from the back) and their young stars: a place on a sheet (pc, along
// the view's right and up), the sheet, a light. (The middle sheet's core holds the newborn star the opening ends at.)
const SHEETS = [3.0, 1.5, 0.6, 0.0, -0.5, -1.2, -2.0, -3.0];
const YOUNG = [[-2.1, 0.35, 3, 1.0], [1.4, -0.25, 2, 0.7], [3.2, 0.6, 4, 1.2], [-0.6, 0.9, 5, 0.5], [0.9, 0.12, 3, 0.4],
  [-3.5, -0.8, 1, 0.8], [2.4, -1.4, 6, 0.6], [-1.3, -0.4, 3, 0.35], [4.6, 1.8, 2, 1.0], [-4.8, 1.1, 4, 0.9]];
const CORE_L = inFrame('L', CORE_G);   // (the core from the Sun, pc: the stars' passes about the clouds' plane)

// a gain keyed in log S: [log S, log10 of the gain] pairs joined linearly, flat beyond the ends
function keyed(keys, L) {
  if (L <= keys[0][0]) return Math.pow(10, keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    if (L <= keys[i][0]) { const [a, ya] = keys[i - 1], [b, yb] = keys[i]; return Math.pow(10, ya + (yb - ya) * (L - a) / (b - a)); }
  }
  return Math.pow(10, keys[keys.length - 1][1]);
}

// ---- the programs, compiled in parallel where the browser can (KHR_parallel_shader_compile) ----
function numbered(src, log) {
  const hit = new Set();
  for (const m of log.matchAll(/ERROR:\s*\d+:(\d+)/g)) for (let k = -2; k <= 2; k++) hit.add(+m[1] + k);
  return src.split('\n').map((l, i) => String(i + 1).padStart(4) + '  ' + l).filter((_, i) => hit.has(i + 1)).join('\n');
}

// the targets' layers: light in half floats, a colour, and two numbers
const HALF = (gl) => ({ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT });
const COLOUR = (gl) => ({ internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE });
const PAIR = (gl) => ({ internal: gl.RG8, format: gl.RG, type: gl.UNSIGNED_BYTE });

export class OpeningRender {
  constructor(canvas, { keep = false, gl: given = null } = {}) {
    // (keep: the drawing buffer kept between frames, for the development pages' pictures of the page: dev/capture.js. gl: a context to
    // draw in, the live engine's own, where its views from beyond the cloud take the Galaxy from here: engine/world.js)
    const gl = given || canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: keep });
    if (!gl) throw new GLError('no WebGL 2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new GLError('no floating-point targets');
    gl.getExtension('OES_texture_float_linear');
    this.gl = gl;
    this.canvas = canvas;
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.anisoMax = this.aniso ? gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
    // (what the browser can draw into, asked now, before the GPU has work that the answer would wait for: gl.js target)
    drawable(gl, [[HALF(gl)], [COLOUR(gl), PAIR(gl)], [PAIR(gl)]]);
    this.vao = gl.createVertexArray();
    this.scale = 1;          // the floating-point picture's share of the canvas's size (the player's)
    this.dpr = 1;            // the canvas's pixels a CSS pixel (the player's: the stars' sizes)
    this.jetT = 0;           // the engine's clock (s), at which its jet's knots are where they are (the player's)
    this.planets = new Float32Array(16);   // the engine's planets: where they are (au, its axes) and their light (the player's)
    const defEnv = lin(MODEL_LOOK.colors.env), defWind = lin(MODEL_LOOK.colors.wind), defJet = lin(MODEL_LOOK.colors.jet);
    this.proto = {
      rc: 30, exp: 8, starI: 4.12, env: 1, windK: 1, windS: 1, diskS: 1, skinS: 1,
      jet: [0.2, 1], sky: 1, starsN: 1,
      envCol: defEnv, windCol: defWind, jetCol: defJet, litCol: coolOf(MODEL_LOOK.lit)
    };
    this.envT = null;
    this.envGen = -1;
    this.envAsk = -1;
    this.envWait = null;
    this.gpu = [];           // the GPU's time for the last frames whose reading is in (ms), and their count since the start
    this.gpuN = 0;
    this.queries = [];
    this.cal = { pano: 1, panoMean: 0.02, gal: 1 };   // (the Milky Way's gains, from the bakes: calibrate)
    this.p = {};
  }

  // the next animation frame, between the steps of the preparation; none once the opening is over (the preparation then stops: the
  // player takes the error for what it is)
  async frame() {
    await new Promise((ok) => { this.wake = ok; requestAnimationFrame(() => ok()); });
    this.wake = null;
    if (this.dead) throw new GLError('opening: over');
  }
  // (the development pages, whose page may be hidden, without animation frames: the preparation's next step at once)
  kick() { if (this.wake) this.wake(); }

  build(name, fs, vs = FULLSCREEN_VS) {
    const gl = this.gl, prog = gl.createProgram(), sh = [];
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
      sh.push({ s, src });
    }
    gl.linkProgram(prog);
    return (this.p[name] = { name, prog, sh, u: null });
  }

  // the programs linked (waiting a frame at a time while the browser compiles them), their uniforms looked up
  async linked(list) {
    const gl = this.gl;
    while (this.par && !list.every((p) => gl.getProgramParameter(p.prog, this.par.COMPLETION_STATUS_KHR))) await this.frame();
    for (const p of list) {
      if (p.u) continue;
      if (!gl.getProgramParameter(p.prog, gl.LINK_STATUS)) {
        const logs = p.sh.map(({ s, src }) => { const log = gl.getShaderInfoLog(s) || ''; return log ? log + '\n' + numbered(src, log) : ''; }).join('\n');
        throw new GLError(`opening ${p.name}: ${logs}\n${gl.getProgramInfoLog(p.prog) || ''}`);
      }
      for (const { s } of p.sh) { gl.detachShader(p.prog, s); gl.deleteShader(s); }
      p.sh = null;
      p.u = {};
      const n = gl.getProgramParameter(p.prog, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p.prog, i); p.u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p.prog, info.name); }
    }
  }

  // Everything the frames need. onEarth: called once the Earth's frames can be drawn (the rest bakes on behind them). big: the
  // Earth's maps at 4096 by 2048 rather than 2048 by 1024 (a large screen's), the sky's at 2048 by 1024 rather than 1024 by 512.
  async prepare({ big = true, onEarth = () => {} } = {}) {
    const gl = this.gl, t0 = performance.now();
    this.times = {};
    const first = [this.build('earthBake', SH.EARTH_BAKE_FS), this.build('earth', SH.EARTH_FS), this.build('show', SH.SHOW_FS)];
    const rest = [this.build('galMap', SH.GALAXY_MAP_FS), this.build('panoBake', SH.PANO_BAKE_FS), this.build('pano', SH.PANO_FS),
      this.build('galaxy', SH.GALAXY_FS), this.build('galStars', SH.GALAXY_STARS_FS), this.build('stars', SH.STARS_FS, SH.STARS_VS), this.build('solar', SH.SOLAR_FS),
      this.build('cloudBake', SH.CLOUD_BAKE_FS), this.build('cloud', SH.CLOUD_FS), this.build('proto', SH.PROTO_FS), this.build('sky', SH.SKY_FS)];
    this.noise = this.noiseTexture();
    const mask = this.maskT = this.landMask(big ? 4096 : 2048);
    this.times.mask = performance.now() - t0;
    await this.linked(first);
    this.times.compile1 = performance.now() - t0;
    await this.bakeEarth(mask);
    this.times.earth = performance.now() - t0;
    onEarth();
    await this.linked(rest);
    this.times.compile2 = performance.now() - t0;
    this.starBuffer();
    await this.bakeGalaxy();
    await this.bakePano(big ? 2048 : 1024);
    await this.bakeClouds();
    this.calibrate();
    this.times.all = performance.now() - t0;
    this.ready = true;
  }

  // What the live engine's views from far out need (engine/world.js), in its own context: the Galaxy, the sky from the Sun, the stars about
  // it, the Solar System. at: the shaders' picture shifted as the engine's may be (camera.js at)
  async prepareWorld({ big = true } = {}) {
    const at = (fs) => fs.replace('uniform vec2 uTan;', 'uniform vec2 uTan, uAt;').replace('(vUv * 2.0 - 1.0) * uTan', '(vUv * 2.0 - 1.0 - uAt) * uTan');
    const list = [this.build('galMap', SH.GALAXY_MAP_FS), this.build('panoBake', SH.PANO_BAKE_FS), this.build('pano', at(SH.PANO_FS)), this.build('galaxy', at(SH.GALAXY_FS)),
      this.build('galStars', at(SH.GALAXY_STARS_FS)), this.build('solar', at(SH.SOLAR_FS)),
      this.build('stars', SH.STARS_FS, SH.STARS_VS.replace('uniform vec2 uTan;', 'uniform vec2 uTan, uAt;').replace('c.x / (c.z * uTan.x), c.y / (c.z * uTan.y)', 'c.x / (c.z * uTan.x) + uAt.x, c.y / (c.z * uTan.y) + uAt.y'))];
    this.times = {};
    this.noise = this.noiseTexture();
    await this.linked(list);
    this.starBuffer();
    await this.bakeGalaxy(big ? 2048 : 1024);
    await this.bakePano(big ? 2048 : 1024);
    this.calibrate();
    this.ready = true;
  }

  // ---- the bakes ----
  // value noise's lattice: 64^3 random bytes in four channels, wrapping (shaders.js NOISE)
  noiseTexture() {
    const gl = this.gl, N = 64, data = new Uint8Array(N * N * N * 4);
    let s = 0x2545f491;
    for (let i = 0; i < data.length; i += 4) {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = ((t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t) >>> 0;
      t = (t ^ (t >>> 14)) >>> 0;
      data[i] = t & 255; data[i + 1] = (t >>> 8) & 255; data[i + 2] = (t >>> 16) & 255; data[i + 3] = t >>> 24;
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT);
    return tex;
  }

  // The land: coast.js's polygons filled on a 2D canvas, an equirectangular map (longitude -180 to 180 from the left, latitude 90 at
  // the top), each at its longitude and 360 degrees either side (those that cross the date line); the inland waters cleared; the
  // islands as dots (wider with latitude, as the map stretches them). Its mipmaps are the bake's blurs.
  landMask(W) {
    const gl = this.gl, H = W / 2, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    const X = (lon) => (lon + 180) / 360 * W, Y = (lat) => (90 - lat) / 180 * H;
    const fill = (list, col) => {
      g.fillStyle = col;
      for (const str of list) {
        const a = str.trim().split(/\s+/).map(Number);
        for (const off of [-360, 0, 360]) {
          g.beginPath();
          for (let i = 0; i < a.length; i += 2) { if (i) g.lineTo(X(a[i] + off), Y(a[i + 1])); else g.moveTo(X(a[i] + off), Y(a[i + 1])); }
          g.closePath();
          g.fill();
        }
      }
    };
    fill(LAND, '#fff');
    fill(WATER, '#000');
    const d = DOTS.trim().split(/\s+/).map(Number);
    g.fillStyle = '#fff';
    for (let i = 0; i < d.length; i += 3) {
      const rx = d[i + 2] / Math.max(Math.cos(d[i + 1] * RAD), 0.2) / 360 * W;
      for (const off of [-360, 0, 360]) {
        const x = X(d[i] + off);
        if (x + rx < 0 || x - rx > W) continue;
        g.beginPath();
        g.ellipse(x, Y(d[i + 1]), rx, d[i + 2] / 180 * H, 0, 0, 2 * Math.PI);
        g.fill();
      }
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, H, 0, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    c.width = c.height = 0;   // (its memory let go)
    return { tex, w: W, h: H };
  }

  // a bake's draw in bands of rows, a band a frame; set(): the program's state, set again for each (frames are drawn between)
  async bands(fbo, W, H, rows, set) {
    const gl = this.gl;
    for (let y = 0; y < H; y += rows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.vao);
      set();
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, y, W, Math.min(rows, H - y));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.flush();
      await this.frame();
    }
  }

  mipmapped(t, wrapS, aniso = 8) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, this.anisoMax));
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // The Earth's maps (shaders.js EARTH_BAKE_FS): the colours with the open water, and the clouds
  async bakeEarth(mask) {
    const gl = this.gl, { w: W, h: H } = mask, p = this.p.earthBake;
    this.earthT = target(gl, W, H, [COLOUR(gl), PAIR(gl)]);
    await this.bands(this.earthT.fbo, W, H, (1 << 19) / W, () => {
      gl.useProgram(p.prog);
      bindTex(gl, 0, mask.tex, p.u.uMask);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.noise); gl.uniform1i(p.u.uN3, 1);
      gl.uniform2f(p.u.uSize, W, H);
      gl.uniform1f(p.u.uK0, Math.log2(W / 1024));
    });
    for (const t of this.earthT.tex) this.mipmapped(t, gl.REPEAT);
    gl.deleteTexture(mask.tex);
    if (this.maskT === mask) this.maskT = null;
    this.earthW = W;
  }

  // The Galaxy face-on (GALAXY_MAP_FS), in four bands
  async bakeGalaxy(N = 2048) {
    const gl = this.gl, p = this.p.galMap;
    this.galT = target(gl, N, N, [HALF(gl)]);
    await this.bands(this.galT.fbo, N, N, N / 4, () => {
      gl.useProgram(p.prog);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.noise); gl.uniform1i(p.u.uN3, 1);
      gl.uniform2f(p.u.uSize, N, N);
    });
    this.mipmapped(this.galT.tex[0], gl.CLAMP_TO_EDGE, 4);   // (8 costs the march a third more, for no visible gain)
  }

  // The sky as seen from the Sun (PANO_BAKE_FS), marched finely; in bands of 32 rows
  async bakePano(W) {
    const gl = this.gl, p = this.p.panoBake, H = W / 2;
    this.panoT = target(gl, W, H, [HALF(gl)]);
    await this.bands(this.panoT.fbo, W, H, 32 * 2048 / W, () => {
      gl.useProgram(p.prog);
      bindTex(gl, 0, this.galT.tex[0].tex, p.u.uMap);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.noise); gl.uniform1i(p.u.uN3, 1);
      gl.uniform2f(p.u.uSize, W, H);
      gl.uniform3fv(p.u.uSun, SUN_G);
      gl.uniform1f(p.u.uRay, 2 * Math.PI / W);
    });
    this.mipmapped(this.panoT.tex[0], gl.REPEAT);
    this.panoW = W;
  }

  // The filaments of the clouds (CLOUD_BAKE_FS)
  async bakeClouds() {
    const gl = this.gl, p = this.p.cloudBake, N = 1024;
    this.filT = target(gl, N, N, [PAIR(gl)]);
    await this.bands(this.filT.fbo, N, N, N / 2, () => { gl.useProgram(p.prog); gl.uniform2f(p.u.uSize, N, N); });
    this.mipmapped(this.filT.tex[0], gl.REPEAT, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  }

  // a texture's level read back as floats (RGBA), or null where the browser cannot (as floats, or else as halves: a target of
  // half floats alone, EXT_color_buffer_half_float, may read back only so)
  readLevel(tex, level, w, h) {
    const gl = this.gl, fbo = gl.createFramebuffer();
    let out = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, level);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      gl.getError();
      const f = new Float32Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, f);
      if (gl.getError() === gl.NO_ERROR) out = f;
      else {
        const u = new Uint16Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.HALF_FLOAT, u);
        if (gl.getError() === gl.NO_ERROR) {
          // (a half's bits to its value: sign, five bits of exponent, ten of fraction)
          out = Float32Array.from(u, (b) => { const e = (b >> 10) & 31, m = b & 1023, s = b >> 15 ? -1 : 1; return s * (e ? (e === 31 ? Infinity : Math.pow(2, e - 15) * (1 + m / 1024)) : Math.pow(2, -14) * m / 1024); });
        }
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    return out;
  }

  // The Milky Way's gains, from its own pictures, so that it is shown at a set brightness whatever its model's units: the sky from
  // the Sun (the panorama at 128 by 64), its brightest 2 % at a luminance of 0.08 (the engine's curve shows that at about a third
  // of white; the bulge, brighter, rolls off); the Galaxy from afar (a small picture of the turn's view, path.js T_PEAK), its
  // brightest 0.5 % at 1.6
  calibrate() {
    const gl = this.gl, lum = (a) => { const L = []; for (let i = 0; i < a.length; i += 4) L.push(0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]); return L.sort((x, y) => x - y); };
    const lv = Math.log2(this.panoW / 128), sky = this.readLevel(this.panoT.tex[0].tex, lv, 128, 64);
    if (sky) {
      const L = lum(sky), top = L[Math.floor(L.length * 0.98)], mean = L.reduce((s, x) => s + x, 0) / L.length;
      if (top > 0) { this.cal.pano = 0.08 / top; this.cal.panoMean = mean * this.cal.pano; }
    }
    const W = 160, H = 100, t = target(gl, W, H, [HALF(gl)]);
    const fr = frameAt(T_PEAK, W / H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vao);
    this.galaxyPass(fr, W / H, 1, 1, 96, H);
    const pic = this.readLevel(t.tex[0].tex, 0, W, H);
    freeTarget(gl, t);
    if (pic) { const L = lum(pic), top = L[Math.floor(L.length * 0.995)]; if (top > 0) this.cal.gal = 1.6 / top; }
    this.times.cal = { ...this.cal };
  }

  starBuffer() {
    const gl = this.gl, p = this.p.stars, data = makeStars();
    this.nStars = data.length / STRIDE;
    this.starVao = gl.createVertexArray();
    gl.bindVertexArray(this.starVao);
    this.starBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.starBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(p.prog, 'aPos'), aCol = gl.getAttribLocation(p.prog, 'aCol');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, STRIDE * 4, 0);
    gl.enableVertexAttribArray(aCol);
    gl.vertexAttribPointer(aCol, 4, gl.FLOAT, false, STRIDE * 4, 12);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  // The live engine's envelope and wind sampled in the worker onto a 128 x 128 table on (ln r, signed sqrt|mu|), so the opening's
  // final frames match any disk radius R_out, wind parameters, or one-sided wind asymmetry in the live model.
  requestEngineFields(e, onDone = null) {
    if (!ENV_TABLE || !e || !e.F || !e.work || this.dead) return Promise.resolve(false);
    const gen = e.builtGen;
    if (this.envGen === gen && this.envT) return Promise.resolve(true);
    if (this.envAsk === gen && this.envWait) return this.envWait;
    this.envAsk = gen;
    this.envWait = e.work.ask({ type: 'proto' }).then((t) => {
      this.envWait = null;
      if (this.dead || !this.gl || this.gl.isContextLost()) return false;
      if (this.envT && this.envT.w === t.w && this.envT.h === t.h) updateTexture(this.gl, this.envT, t.data);
      else {
        if (this.envT) this.gl.deleteTexture(this.envT.tex);
        this.envT = texture(this.gl, { w: t.w, h: t.h, internal: this.gl.RGBA16F, format: this.gl.RGBA, type: this.gl.FLOAT, data: t.data });
      }
      this.envGen = gen;
      if (onDone) onDone();
      if (e.builtGen !== gen) return this.requestEngineFields(e, onDone);
      return true;
    }, (err) => {
      this.envWait = null;
      this.envAsk = -1;
      console.warn('opening proto:', err);
      return false;
    });
    return this.envWait;
  }

  // Keep the newborn star's radius, exposure, starlight, layers, colours, jet and planets coupled to the live engine.
  syncEngine(e, eyePos, onDone = null) {
    if (!e || !e.r || !e.model) return;
    this.requestEngineFields(e, onDone);
    const D = e.model, M = D.M, o = e.r.opt, lk = e.r.look, mc = lk && lk.mode ? null : o.cols, t = e.clock.t;
    const farCam = e.camera(FAR);
    const exp = e.ae.on ? (e.ae.blocks ? Math.exp(e.ae.goal) : (o.exposure || 8)) : e.gain(farCam);
    const vis = lk ? e.r.sceneFor({ pos: eyePos }).vis : Math.exp(-e.r.tauAt(eyePos));
    const lstar = lk && lk.mode ? (o.lstar ?? 1) : 1;
    this.proto = {
      rc: M.MODEL.R_OUT,
      exp,
      starI: e.r.starShown() ? o.starI * ((lk && lk.star) ?? 1) * lstar * vis : 0,
      env: (o.env === 0 ? 0 : 1) * o.see[3],
      windK: (lk && lk.mode ? 1 : (o.windK ?? 1)) * o.see[2] * o.show[2],
      windS: o.see[2] * o.show[2],
      diskS: Math.max(o.show[0] * o.see[0], o.see[1]),
      skinS: o.show[1] * o.see[0],
      jet: [(exp / 8) * 0.2 * o.show[3] * o.jet * ((lk && lk.jet) ?? 1) * o.see[4], 1 - (1 - 1 / M.JET.LOW) * D.asymSm()],
      sky: o.sky * ((lk && lk.sky) ?? 1),
      starsN: o.stars ?? 1,
      envCol: (mc && mc.env) || (lk && lk.envCol) || lin(MODEL_LOOK.colors.env),
      windCol: (mc && mc.wind) || (lk && lk.windCol) || lin(MODEL_LOOK.colors.wind),
      jetCol: (mc && mc.jet) || (lk && lk.jetCol) || lin(MODEL_LOOK.colors.jet),
      litCol: mc && mc.disk ? litOf(mc.disk, (lk && lk.lit) || MODEL_LOOK.lit) : lk && lk.mode ? lk.lit || MODEL_LOOK.lit : coolOf((lk && lk.lit) || MODEL_LOOK.lit)
    };
    this.jetT = t;
    const pl = this.planets.fill(0);
    D.planets.forEach((q, i) => {
      if (i < 4 && q.amp > 0) {
        const pos = D.planetPosOf(q, t);
        pl.set([...pos, q.amp * D.glowOf(q) * e.seen(pos, farCam, 48, true)], 4 * i);
      }
    });
  }

  // ---- a frame ----
  // the eye in a layer's frame: its axes, the picture's half-angles, its place, the layer's share
  eyeUniforms(p, e, aspect, w) {
    const gl = this.gl;
    gl.uniformMatrix3fv(p.u.uBasis, false, [...e.right, ...e.up, ...e.fwd]);
    gl.uniform2f(p.u.uTan, TAN * aspect, TAN);
    gl.uniform3fv(p.u.uEye, e.pos);
    if (p.u.uW) gl.uniform1f(p.u.uW, w);
  }

  galaxyPass(fr, aspect, w, gain, steps, rows) {
    const gl = this.gl, p = this.p.galaxy;
    gl.useProgram(p.prog);
    this.eyeUniforms(p, fr.eye.G, aspect, w);
    bindTex(gl, 0, this.galT.tex[0].tex, p.u.uMap);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.noise); gl.uniform1i(p.u.uN3, 1);
    gl.uniform1f(p.u.uGain, gain);
    // (the clouds of the dust and of the glowing gas, which the map is too coarse for, while the eye is within a kpc of the plane)
    gl.uniform1f(p.u.uDetail, 1 - ss(0.4, 1.5, Math.abs(fr.eye.G.pos[2])));
    gl.uniform1i(p.u.uSteps, steps);
    gl.uniform1f(p.u.uRay, 2 * TAN / rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // What each layer is given at a moment (the weights from path.js, the gains here): see the notes at each
  gainsAt(fr) {
    const L = fr.logS, ly = fr.layers, out = fr.t < T_PEAK;
    // the exposure's rise from the sunlit Earth to the stars: the Milky Way and the stars unseen beside the Earth (as in a picture of
    // it), and still faint behind the Solar System, whose planets and orbits were lost among them; they come up as it shrinks
    // (keyed on the path's own scale, that a narrow picture shows it as dark)
    // (and on the way back in, a little less light as the eye nears the disk, which would fill the picture with its glow)
    const rise = out ? keyed([[8.6, -3], [10.6, -1.4], [12.85, -1.0], [14.2, 0], [15.2, 0.45]], fr.scale) * keyed([[17.6, 0], [18.8, -0.45]], L) : keyed([[18.4, 0], [19.4, -0.3], [20.3, 0]], L);
    // the Milky Way's gain: the sky's from the Sun's neighbourhood, the Galaxy's from afar, between them as the eye leaves the disk
    const mw = Math.pow(this.cal.pano, 1 - ss(17.0, 20.3, L)) * Math.pow(this.cal.gal, ss(17.0, 20.3, L)) * rise;
    return {
      mw, rise,
      // (the sky's grain of stars stays till the plane's own stars take over: GALAXY_STARS_FS)
      pano: ly.pano * (out ? 1 : 1 - ly.star), grain: out ? 1 - ss(18.2, 19.0, L) : (1 - ss(18.6, 19.3, L)) * (1 - ly.star), galaxy: ly.galaxy,
      // (the stars: their light L / d^2 in Suns and pc times 40 shows the sixth magnitude and Sirius white; behind the
      // clouds, as the newborn star comes in, they give way to the live model's own, sky, so that its stars are there when it fades in)
      stars: ly.stars * (out ? 1 : 1 - ly.star), starK: 40 * rise, sky: out ? 0 : ly.star,
      sunW: out ? (1 - ly.solar) * ss(12.0, 13.0, L) : 0,
      solar: ly.solar, orbits: ly.orbits, dots: out ? ss(9.5, 10.4, fr.scale) * (1 - ss(12.9, 13.8, fr.scale)) : 0, moonOrbit: out ? ss(8.1, 8.6, L) * (1 - ss(9.6, 10.3, L)) : 0,
      earth: ly.earth, cloud: ly.cloud, proto: ly.star,
      curve: out ? ss(8.0, 10.0, L) : 1, grad: out ? 0 : ly.star
    };
  }

  // Allocate both targets at startup and on resize. Adaptive resolution only
  // changes the viewport. No allocation or framebuffer check during the flight.
  fit() {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height;
    const w = Math.max(1, Math.round(W * this.scale)), h = Math.max(1, Math.round(H * this.scale));
    if (this.hdr && this.hdr.w === w && this.hdr.h === h) return;
    freeTarget(gl, this.hdr);
    this.hdr = target(gl, w, h, [HALF(gl)]);
    freeTarget(gl, this.nearGal);
    this.nearGal = null;
    if (w * h > NEAR_GALAXY_PX) {
      const width = Math.max(1, Math.round(Math.sqrt(NEAR_GALAXY_PX * W / H)));
      this.nearGal = target(gl, width, Math.max(1, Math.round(width * H / W)), [HALF(gl)]);
    }
  }

  // Draw the Galaxy first. Near the midplane, resolve it into the main target before adding the panorama and point sources.
  galaxyBackground(fr, aspect, weight, gain, w, h) {
    const gl = this.gl, { fbo } = this.hdr, height = Math.abs(fr.eye.G.pos[2]);
    const steps = height < 1.5 ? 200 : 110;
    if (height >= 3 || w * h <= NEAR_GALAXY_PX) {
      this.galaxyPass(fr, aspect, weight, gain, steps, h);
      return;
    }
    const { w: width, h: rows } = this.nearGal;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.nearGal.fbo);
    gl.viewport(0, 0, width, rows);
    gl.disable(gl.BLEND);
    this.galaxyPass(fr, aspect, weight, gain, steps, rows);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo);
    gl.blitFramebuffer(0, 0, width, rows, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.BLEND);
  }

  // the GPU's time for a frame, where the browser measures it (a query a frame, read when its answer is in)
  timeBegin() {
    const gl = this.gl, tq = this.tq;
    if (!tq) return;
    while (this.queries.length) {
      const q = this.queries[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
      if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) { this.gpu.push(ns / 1e6); this.gpuN++; if (this.gpu.length > 240) this.gpu.shift(); }
      gl.deleteQuery(q);
      this.queries.shift();
    }
    if (this.queries.length > 4) return;
    this.query = gl.createQuery();
    gl.beginQuery(tq.TIME_ELAPSED_EXT, this.query);
  }
  timeEnd() {
    if (!this.query) return;
    this.gl.endQuery(this.tq.TIME_ELAPSED_EXT);
    this.queries.push(this.query);
    this.query = null;
  }

  // A frame of the path's moment fr (frameAt) on the canvas; fade: the whole picture's share (from black at the start)
  draw(fr, { fade = 1 } = {}) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, aspect = W / H;
    this.timeBegin();
    const w = Math.max(1, Math.round(W * this.scale)), h = Math.max(1, Math.round(H * this.scale));
    const pix = 2 * TAN / h, g = this.gainsAt(fr), e = fr.eye;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.hdr.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.vao);
    const noise = (p, unit = 1) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, this.noise); gl.uniform1i(p.u.uN3, unit); };
    const all = this.ready;

    // the Milky Way, then the sky from the Sun
    if (all && g.galaxy > 0) {
      this.galaxyBackground(fr, aspect, g.galaxy, g.mw, w, h);
      const away = ss(0.15, 0.6, Math.abs(e.G.pos[2]));
      if (away > 0) {
        const p = this.p.galStars;
        gl.useProgram(p.prog);
        this.eyeUniforms(p, e.G, aspect, g.galaxy * away);
        bindTex(gl, 0, this.galT.tex[0].tex, p.u.uMap);
        gl.uniform1f(p.u.uGain, g.mw * 0.15);
        gl.uniform1f(p.u.uRay, pix);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    if (all && g.grain > 0 && g.mw > 0) {
      const p = this.p.pano;
      gl.useProgram(p.prog);
      this.eyeUniforms(p, e.G, aspect, g.pano);
      bindTex(gl, 0, this.panoT.tex[0].tex, p.u.uPano);
      gl.uniform1f(p.u.uGain, g.mw);
      gl.uniform1f(p.u.uGrain, g.grain);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uLod0, Math.log2(this.panoW / (2 * Math.PI)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // the stars: behind the clouds' plane, the clouds, the stars in front of it (or all at once when there are no clouds)
    const stars = (side) => {
      const p = this.p.stars;
      gl.useProgram(p.prog);
      gl.bindVertexArray(this.starVao);
      gl.uniformMatrix3fv(p.u.uBasis, false, [...e.L.right, ...e.L.up, ...e.L.fwd]);
      gl.uniform2f(p.u.uTan, TAN * aspect, TAN);
      gl.uniform3fv(p.u.uEye, e.L.pos);
      gl.uniform1f(p.u.uK, g.starK * g.stars);
      gl.uniform1f(p.u.uPx, this.scale * this.dpr);
      gl.uniform4f(p.u.uCut, U_T[0], U_T[1], U_T[2], U_T[0] * CORE_L[0] + U_T[1] * CORE_L[1] + U_T[2] * CORE_L[2]);
      gl.uniform1f(p.u.uSide, side);
      gl.uniform1f(p.u.uSunW, g.sunW);
      gl.drawArrays(gl.POINTS, 0, this.nStars);
      gl.bindVertexArray(this.vao);
    };
    const cloud = all && g.cloud > 0;
    if (all && g.stars > 0) stars(cloud ? 1 : 0);
    // (the live model's stars, in the newborn star's axes, which are its own: behind the clouds)
    if (all && g.sky * this.proto.sky > 0) {
      const p = this.p.sky;
      gl.useProgram(p.prog);
      this.eyeUniforms(p, e.P, aspect, g.sky * this.proto.sky);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uCss, 2 * TAN * this.dpr / H);
      gl.uniform1f(p.u.uStarsN, this.proto.starsN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (cloud) {
      const p = this.p.cloud, dist = Math.hypot(...e.C.pos);
      gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
      gl.useProgram(p.prog);
      this.eyeUniforms(p, e.C, aspect, g.cloud);
      bindTex(gl, 0, this.filT.tex[0].tex, p.u.uFil);
      gl.uniform3fv(p.u.uN, U_T);
      gl.uniform3fv(p.u.uE1, Q_TAURUS[0]);
      gl.uniform3fv(p.u.uE2, Q_TAURUS[1]);
      gl.uniform1fv(p.u.uSheet, SHEETS);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uS, dist * TAN);
      gl.uniform1f(p.u.uDist, dist);
      gl.uniform4fv(p.u.uStar, YOUNG.flat());
      gl.uniform1f(p.u.uGain, 1);
      // (the dust lit by the Galaxy's light: some times the sky's mean, so that its thinner parts show brown against the stars; the
      // exposure up by half as the eye goes in among the clouds and their stars, few and faint, are most of what it sees)
      gl.uniform1f(p.u.uAmb, 4.0 * this.cal.panoMean / this.cal.pano * g.mw * (1.5 - 0.5 * ss(16.6, 17.4, fr.logS)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (g.stars > 0) stars(-1);
    }

    // the Sun, the planets and their orbits
    if (all && g.solar > 0) {
      const p = this.p.solar, pc = new Float32Array(24);
      // (the Earth's dot comes in as its own picture, below, shrinks to a point)
      PLANETS.forEach((q, i) => { const k = q.id === 'earth' ? Math.max(1 - g.earth, g.dots) : 1; pc.set(PL_C[q.id].map((x) => x * k), i * 3); });
      gl.useProgram(p.prog);
      this.eyeUniforms(p, e.S, aspect, g.solar);
      gl.uniform4fv(p.u.uPl, PL_POS);
      gl.uniform3fv(p.u.uPlC, pc);
      const E = PLANETS[2].pos;
      gl.uniform4f(p.u.uMoonO, E[0], E[1], g.moonOrbit, MOON_AU);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uGain, 1);
      gl.uniform1f(p.u.uOrbits, g.orbits);
      gl.uniform2f(p.u.uDots, 0.5, g.dots);
      gl.uniform1f(p.u.uLine, Math.min(Math.max(h / 1000, 0.8), 2.5));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // the Earth and the Moon, over what is behind them
    if (g.earth > 0) {
      const p = this.p.earth;
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(p.prog);
      this.eyeUniforms(p, e.E, aspect, g.earth);
      bindTex(gl, 0, this.earthT.tex[0].tex, p.u.uAlb);
      bindTex(gl, 2, this.earthT.tex[1].tex, p.u.uCld);
      noise(p, 1);
      gl.uniformMatrix3fv(p.u.uRot, false, EARTH_AXES);
      gl.uniform3fv(p.u.uSun, SUN_DIR_E);
      gl.uniform3fv(p.u.uMoon, MOON_E);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uLod0, Math.log2(this.earthW / (2 * Math.PI)));
      gl.uniform1f(p.u.uGain, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.blendFunc(gl.ONE, gl.ONE);
    }

    // the newborn star in its envelope
    if (all && g.proto > 0) {
      const p = this.p.proto, pr = this.proto;
      gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
      gl.useProgram(p.prog);
      this.eyeUniforms(p, e.P, aspect, g.proto);
      bindTex(gl, 0, this.envT ? this.envT.tex : this.panoT.tex[0].tex, p.u.uEnvT);
      gl.uniform1f(p.u.uHasEnv, this.envT ? 1 : 0);
      bindTex(gl, 2, this.filT.tex[0].tex, p.u.uFil);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uShort, 2 * TAN * Math.min(W, H) / H);
      gl.uniform1f(p.u.uCss, 2 * TAN * this.dpr / H);
      gl.uniform4fv(p.u.uPlG, this.planets);
      gl.uniform1f(p.u.uGain, 1);
      gl.uniform1f(p.u.uJetT, (this.jetT || 0) % 3600);
      gl.uniform1f(p.u.uRc, pr.rc);
      gl.uniform1f(p.u.uExp, pr.exp);
      gl.uniform1f(p.u.uStarI, pr.starI);
      gl.uniform1f(p.u.uEnv, pr.env);
      gl.uniform1f(p.u.uWindK, pr.windK);
      gl.uniform1f(p.u.uWindS, pr.windS);
      gl.uniform1f(p.u.uDiskS, pr.diskS);
      gl.uniform1f(p.u.uSkinS, pr.skinS);
      gl.uniform2f(p.u.uJet, pr.jet[0], pr.jet[1]);
      gl.uniform3fv(p.u.uEnvCol, pr.envCol);
      gl.uniform3fv(p.u.uWindCol, pr.windCol);
      gl.uniform3fv(p.u.uJetCol, pr.jetCol);
      gl.uniform3fv(p.u.uLitCol, pr.litCol);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // shown
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const p = this.p.show;
    gl.useProgram(p.prog);
    bindTex(gl, 0, this.hdr.tex[0].tex, p.u.uHdr);
    gl.uniform2f(p.u.uDrawSize, w, h);
    gl.uniform1f(p.u.uCurve, g.curve);
    gl.uniform1f(p.u.uGrad, g.grad);
    gl.uniform1f(p.u.uFade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.timeEnd();
  }

  dispose() {
    const gl = this.gl;
    this.dead = true;
    if (!gl || gl.isContextLost()) return;
    for (const t of [this.earthT, this.galT, this.panoT, this.filT, this.nearGal, this.hdr]) freeTarget(gl, t);
    if (this.maskT) { gl.deleteTexture(this.maskT.tex); this.maskT = null; }
    if (this.envT) { gl.deleteTexture(this.envT.tex); this.envT = null; }
    for (const p of Object.values(this.p)) {
      if (p.sh) for (const { s } of p.sh) { gl.detachShader(p.prog, s); gl.deleteShader(s); }
      gl.deleteProgram(p.prog);
    }
    if (this.query && this.tq) { gl.endQuery(this.tq.TIME_ELAPSED_EXT); gl.deleteQuery(this.query); this.query = null; }
    for (const q of this.queries) gl.deleteQuery(q);
    this.queries.length = 0;
    if (this.noise) gl.deleteTexture(this.noise);
    if (this.starBuf) gl.deleteBuffer(this.starBuf);
    if (this.starVao) gl.deleteVertexArray(this.starVao);
    if (this.vao) gl.deleteVertexArray(this.vao);
    // (the context itself, so that its memory goes at once rather than when the page lets the canvas go)
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
  }
}
