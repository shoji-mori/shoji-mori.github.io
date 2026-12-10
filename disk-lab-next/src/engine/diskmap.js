// The disk map: the old engine's own shader (DISKMAP_FS, taken out of disk3d.js word for word with the model, see
// tools/extract-model.mjs), drawn on (ln R, phi) for the moment and the view: the turbulent factors of the gas's density, of the
// irradiated skin's brightness (the corrugated surface's slopes toward the star and the shadows its crests cast, the planets'
// wakes) and of the pebbles' surface density, and the starlight on each gap (the fourth channel, the old gapLight). The march
// reads it once a step (diskMap in shaders.js), as the old march did.
//
// Compiled with TURB3D_OFF: the map of before the old round 18m, whose density factor is the column-wide pattern everywhere (the
// turbulence's planes in height, which round 18m took for it beyond the thermally ionized disk, are not drawn yet).

import { program, FULLSCREEN_VS, texture, freeTarget, bindTex, GLError } from './gl.js';
import { M, planets, wakeFor, asymSm, accK, R_OUT_SPEC } from '../model/disk.js';

const { MODEL, PLANET, PLANETS, ACC, G } = M;
const MAXP = PLANETS.MAX, GT_N = 2048;

// the old engine's header defines that touch this shader (L6341-6348): the crest of the irradiated surface (the tail's), the
// continuum looks' cylinder (its default, L6313-6317: the shared constants require it) and the flat map; and, with a disk's radius
// other than the old engine's 30 au (model/disk.js), the taper's R_c (SIG_RC, as the old page's ?rc= set it) and R_OUT, which the
// shader's constants have at 30 au (the crest follows R_c: crestJS).
// And with a disk smaller than 30 au, the skin's turbulent shadows (exp(-dtau)) out to twice R_c alone, fading to the neutral 1 over
// the last 2 % of the map's span in ln R, as the march fades the map's edge (diskMap in shaders.js): what the map has at 30 au,
// whose edge is at 60 au. The shadows' law takes the starlit surface's angle from ln tau* at the midplane, a(R) (theta^2 = 2 h^2 a),
// a law for a > 0; past about 1.5 R_c, where a < 0 (the midplane itself thin to the starlight: no surface for it), its depth along
// the ray, tau*(t R) / tau*(R) = t^-1.25 e^(-a (t^-1/2 - 1)), grows as e^(|a| ...), and the shadow's factor with it: up to 199 at
// 60 au with R_c 30 au, past the half float's 65504 beyond some 3 R_c (at 10 au the map reaches 6 R_c, a down to -213), infinite in
// the map and not a number in the march, the whole picture black. (With R_c from 30 au up, 2 R_c is at the map's edge or past it:
// nothing changes.)
const swapOnce = (src, a, b) => {
  const i = src.indexOf(a);
  if (i < 0 || src.indexOf(a, i + 1) >= 0) throw new GLError('disk map: the shader text to change is not there once: ' + a);
  return src.slice(0, i) + b + src.slice(i + a.length);
};
function source() {
  const c = M.crestJS(), defs = ['TURB3D_OFF', 'OBS_CT vec2(' + (MODEL.TAIL ? M.OBS_CT_DEF.TAIL : M.OBS_CT_DEF.CUT).map(G).join(', ') + ')'];
  if (c) defs.push('CREST vec4(' + [c.R, c.a, c.h, c.th].map(G).join(', ') + ')');
  let src = M.DISKMAP_FS;
  if (MODEL.R_OUT !== R_OUT_SPEC.def) {
    defs.push('SIG_RC ' + G(MODEL.RC));
    src = src.replace('const float R_OUT = ' + G(R_OUT_SPEC.def) + ',', 'const float R_OUT = ' + G(MODEL.R_OUT) + ',');
  }
  if (MODEL.RC < R_OUT_SPEC.def) {
    defs.push('SHADE_LN ' + G(Math.log(2 * MODEL.RC)));
    src = swapOnce(src, 'float dtau = 0.0, rPrev = 1.0;\n  for (int k = 1; k <= 5; k++) {',
      'float dtau = 0.0, rPrev = 1.0, shade = 1.0 - smoothstep(SHADE_LN - 0.02 * LNR_SPAN, SHADE_LN, lnR);\n  if (shade > 0.0) for (int k = 1; k <= 5; k++) {');
    src = swapOnce(src, '* exp(-dtau) *', '* exp(-dtau * shade) *');
  }
  return defs.reduce((s, d) => s.replace('#version 300 es\n', '#version 300 es\n#define ' + d + '\n'), src);
}

// The turbulence's phase clock (the old engine's uploadPhaseClock, L6461-6488): per band of lifetimes 4^(i-5), the count of
// lifetimes elapsed and the fraction of the current one, so that float32 keeps the phase exact however long the clock has run.
const phasePeriods = Float32Array.from({ length: 16 }, (_, i) => 4 ** (i - 5));
function phaseClock(time, gen, res) {
  for (let i = 0; i < 16; i++) {
    const band = i - 5, q = Math.floor(time / phasePeriods[i]);
    const r = time / phasePeriods[i] - q + Math.fround(Math.fround(0.37) * band), carry = Math.floor(r);
    const g = q + carry, m = 2 ** 30;
    gen[i] = ((g % m) + m) % m; res[i] = r - carry;
  }
}

export class DiskMap {
  constructor(gl) {
    this.gl = gl;
    this.p = program(gl, FULLSCREEN_VS, source(), 'diskmap');
    this.rc = MODEL.RC;   // (the disk's radius the program was made for: made again when it changes, draw)
    this.t = null;
    this.gen = new Int32Array(16); this.res = new Float32Array(16);
    this.gapTD = new Float32Array(2 * GT_N);
    this.gapT = texture(gl, { w: GT_N, h: 1, internal: gl.RG32F, format: gl.RG, type: gl.FLOAT, data: this.gapTD, filter: gl.NEAREST });
    this.lightD = new Float32Array(128 * MAXP).fill(1);
    this.lightT = texture(gl, { w: 128, h: MAXP, internal: gl.R32F, format: gl.RED, type: gl.FLOAT, data: this.lightD, filter: gl.NEAREST });
    this.rows = null;
    this.gapR = [1e9, 0];
    this.mp = M.mpValues(); this.mpGen = M.parGen;
  }

  // the map's size: as the old engine's (diskTarget, L6867-6874), from the canvas at a nominal render scale of one half, so that a
  // change of the render scale does not make it again
  size(canvasW) {
    const gl = this.gl, nx = Math.min(2048, Math.max(512, 2 ** Math.ceil(Math.log2(canvasW * 0.5 * 1.6))));
    if (this.t && this.t.w === nx) return;
    if (this.t) { freeTarget(gl, this.t); }
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const tex = [
      texture(gl, { w: nx, h: 256, internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.REPEAT }),
      texture(gl, { w: nx, h: 256, internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.REPEAT })   // (the accretion layers' streaks)
    ];
    tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.tex, 0));
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (st !== gl.FRAMEBUFFER_COMPLETE) throw new GLError('disk map target incomplete');
    this.t = { fbo, tex, w: nx, h: 256 };
  }

  get tex() { return this.t ? this.t.tex[0].tex : null; }

  // Draw the map for the eye at cam.pos, a render pixel subtending pixA radians, at the model's clock time (the old frame's disk
  // map pass, L9966-9976, and planetUniforms, L7956-8000: the planets acting now first, their gap's depth, phase and wake)
  draw(cam, { pixA, time = 0, seed = 2.0, vao, wakeX = 0 }) {
    const gl = this.gl;
    // (with another disk's radius the program itself, whose constants have it: made again, a compile at the model's change)
    if (this.rc !== MODEL.RC) { const p = program(gl, FULLSCREEN_VS, source(), 'diskmap'); gl.deleteProgram(this.p.prog); this.p = p; this.rc = MODEL.RC; }
    const u = this.p.u;
    // (round 8: the wake's amplitude as the planet's mass in thermal masses, q / h_p^3, up to 1; in the model look weaker from afar)
    const wakes = planets.map((p) => { const hp = MODEL.H0 * Math.pow(p.a, 0.25); return p.amp * wakeFor(cam.pos, p.a) * Math.min(1, p.q / (hp * hp * hp)); });
    const act = planets.filter((p, i) => p.d > 0 || wakes[i] > 0);
    const pl = new Float32Array(4 * MAXP);
    for (let i = 0; i < MAXP; i++) {
      const p = act[i];
      // (the planet's azimuth now, planetPhiOf, L7608: phi0 + Omega(a) t)
      pl.set(p ? [p.a, p.d, (p.phi0 + 0.5236 * Math.pow(p.a, -1.5) * time) % (2 * Math.PI), wakes[planets.indexOf(p)]] : [PLANET.A, 0, 0, 0], 4 * i);
    }
    // (the model's parameters: R_TI, the eddies' span and the alphas, the old mpUpload's uMP)
    if (this.mpGen !== M.parGen) { this.mp = M.mpValues(); this.mpGen = M.parGen; }
    // the gap-light rows and the gaps' table, again when a gap changes (or the parameters: the gaps' shape follows their viscosity)
    const key = act.map((p) => p.a + '/' + p.q + '/' + p.d).join(',') + ':' + M.parGen;
    if (key !== this.rows) {
      this.rows = key;
      this.lightD.fill(1);
      act.slice(0, MAXP).forEach((p, i) => this.lightD.set(p.light, 128 * i));
      M.fillGapTable(act, this.gapTD);
      gl.bindTexture(gl.TEXTURE_2D, this.lightT.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, MAXP, gl.RED, gl.FLOAT, this.lightD);
      gl.bindTexture(gl.TEXTURE_2D, this.gapT.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GT_N, 1, gl.RG, gl.FLOAT, this.gapTD);
    }
    const on = act.filter((p) => p.d > 0);
    const gapR = on.length ? [Math.min(...on.map((p) => p.a - 1.02 * M.gapK(p.a, p.q).dR2)), Math.max(...on.map((p) => p.a + 1.02 * M.gapK(p.a, p.q).dR2))] : [1e9, 0];
    this.gapR = gapR;   // (the march reads the gaps' table too: the gas disk inside the dust's edge)
    phaseClock(time, this.gen, this.res);
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.t.fbo);
    gl.viewport(0, 0, this.t.w, this.t.h);
    gl.disable(gl.BLEND);
    gl.useProgram(this.p.prog);
    gl.uniform2f(u.uMapRes, this.t.w, this.t.h);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uSeed, seed);
    gl.uniform3fv(u.uCam, cam.pos);
    gl.uniform1f(u.uPixA, pixA);
    gl.uniform1i(u.uNP, Math.min(act.length, MAXP));
    gl.uniform4fv(u.uPl, pl);
    gl.uniform2fv(u.uGapR, gapR);
    gl.uniform1f(u.uWakeX, wakeX);   // (the waves' emphasis, the old page's button: engine.js setWaves)
    // (the accretion layers' streaks, the map's second layer: the layers' inflow, upper and lower, and the streaks' contrast, as the
    // old frame set them, L9974-9975: K_SYM c_s each and the faint C_SYM with the symmetric wind; with the one-sided wind K_ASYM
    // below and C_ASYM, the clumps that Mori, Bai & Tomida 2025 find on the one-sided accreting surface. Nothing reads this layer
    // here: the layers' own light, which the old march drew only with ?acclayer=1, is not drawn)
    gl.uniform2fv(u.uAccK, accK());
    { const c = ACC.C_SYM + (ACC.C_ASYM - ACC.C_SYM) * asymSm(); gl.uniform2f(u.uAccC, c, c); }
    if (u.uMP) gl.uniform4fv(u.uMP, this.mp);
    gl.uniform1iv(u.uFpGeneration, this.gen);
    gl.uniform1fv(u.uFpResidual, this.res);
    gl.uniform1fv(u.uFpPeriod, phasePeriods);
    bindTex(gl, 6, this.lightT.tex, u.uPlLight);
    bindTex(gl, 7, this.gapT.tex, u.uGapT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
