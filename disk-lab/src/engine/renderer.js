// The renderer: marches a look's tables into a float target, averaging frames while the view holds still, and shows it.

import { program, FULLSCREEN_VS, texture, target, freeTarget, bindTex, GLError } from './gl.js';
import { marchFS, showFS, METER_FS, CO_METER_FS, BLUR_FS, BEAM_FS } from './shaders.js';
import { beamAu, FWHM_SIGMA, LOOK_OF_MODE } from './beam.js';
import { FACE_MAPS, mapTexels, FACE_OPACITY } from './face.js';
import { DiskMap } from './diskmap.js';
import { M, asymSm } from '../model/disk.js';
import { pebbleEnds } from './fields.js';

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const STAR_COL = [1.0, 0.87, 0.72];   // the 4300 K star, as the first Disk Lab drew it
const EMA = 1 / 3;                    // while the clock runs, the least share of each new frame in the average (see draw)
// the gas line's moments: each frame's velocities moved by a share of a part, in the order that halves the gaps first (the old
// CO_SPREAD, coDithOf): 16 frames take 16 offsets
const CO_SPREAD = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
const CO_MODES = { chan: 0, m1: 2, m0: 3 };
// the scattered light's colour for a gas of the colour c (linear): the gas's hue at full strength in the look's own, lit, which is
// the white gas's, half way to the star's (the old litCol, disk3d.js L2285, of its MAT_DISK, the colour at 0.6)
const litOf = (c, lit) => { const d = c.map((x) => 0.6 * x), m = Math.max(d[0], d[1], d[2], 1e-4); return d.map((x, i) => x / m * lit[i]); };
// The cut (cutPlanes, cutPaint). The quarter's wedge is turned by CUT_TURN (degrees) about the axis from the eye that opens it, so
// that this eye stands inside the part cut away, not in the left plane (the first Disk Lab's CUT_TURN, its v2 rounds 6 and 7, the
// owner's "the left face shows a little too much" at 10 degrees). A plane's face is painted by how far the eye stands off the
// plane, the sine of the angle between the plane and the line from the star to the eye: none below CUT_PAINT[0] (6.9 degrees), all
// of it from CUT_PAINT[1] (17.5 degrees).
export const CUT_TURN = -6, CUT_PAINT = [0.12, 0.30];
export const CUT_QS = { none: 0, T: 1, rho: 2, layers: 3 };   // (the face's quantity for the display pass: none, the cut alone)

export class Renderer {
  constructor(canvas, grid, { preserve = false } = {}) {
    const gl = canvas.getContext('webgl2', {
      antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: preserve
    });
    if (!gl) throw new GLError('no WebGL2');
    this.gl = gl;
    this.canvas = canvas;
    this.grid = grid;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new GLError('no float render targets');
    gl.getExtension('OES_texture_float_linear');
    this.march = program(gl, FULLSCREEN_VS, marchFS(grid), 'march');
    this.marchCo = null;         // (the gas line's march, a program of its own: made when that look is first set)
    // (the variants for the display settings, each made when it is first needed: the march's with the parts seen through and in the
    // visitor's colours, marchNow; the display pass's with the stars' number, showNow)
    this.marchSee = this.marchCoSee = this.showStars = this.bloomStars = null;
    // (and those for the one-sided wind, whose tables hold both sides of the midplane: marchNow's marchAsym, marchCoAsym,
    // marchSeeAsym and marchCoSeeAsym, made when first needed too)
    this.sides = 1;              // (2 while the look's tables hold both sides: looks/*.js)
    this.show = program(gl, FULLSCREEN_VS, showFS(grid), 'show');
    this.bloomP = program(gl, FULLSCREEN_VS, showFS(grid, { bloomSrc: true }), 'bloom');
    this.blurP = program(gl, FULLSCREEN_VS, BLUR_FS, 'blur');
    this.bloomA = this.bloomB = null;
    this.beamP = program(gl, FULLSCREEN_VS, BEAM_FS, 'beam');
    this.beamL = [];             // (the beam's targets, a level each: beamPass)
    this.beamed = null;          // (the beam's convolution of the average the display pass reads, or null: present)
    this.dmap = new DiskMap(gl);
    this.vao = gl.createVertexArray();
    this.faceT = null;
    this.maps = {};
    for (const [k, m] of Object.entries(FACE_MAPS)) this.maps[k] = { ...texture(gl, { w: 64, h: 1, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data: mapTexels(m) }), m };
    this.cut = { kind: null, q: 'T', az: 0 };   // (az: the azimuth the cut faces, degrees, in the disk's frame: cutPlanes)
    this.meterP = program(gl, FULLSCREEN_VS, METER_FS, 'meter');
    this.coMeterP = program(gl, FULLSCREEN_VS, CO_METER_FS, 'co meter');
    this.meterT = null;
    this.meterQ = null;          // a reading on its way back: { fence, buf, w, h }
    this.tab = {};
    this.look = null;
    this.tau = null;            // the starlight's optical depth on the grid (fields.js), for what reaches the eye from the star
    this.acc = null;
    this.n = 0;                 // frames averaged in acc
    this.y = 0;                 // (a frame sent in bands: its rows drawn so far, from the bottom; see draw)
    this.scale = 1;
    this.opt = {
      step: 0.08, zeta: 0.6, rmax: 700, far: 400, exposure: 2.5, sky: 1,
      show: [1, 1, 1, 1], env: null,          // env: null follows the eye's distance; a number fixes the envelope's share
      starR: 0.0093, starI: 40, starSurf: 11,
      jet: 1,              // the jet's strength (the old JET.LOOK.model; its own light is drawn in the old way, see jetLobe)
      clock: 0,            // the model's clock (s): the jet's knots
      fx: 2,               // the finish (the old engine's opt.fx): 0 none; 1 the tone curve and the depth's haze; 2 also the glow
      map: 1,              // the disk map's strength (diskmap.js): 0, the smooth model
      waves: 0,            // the planets' spiral waves' emphasis (diskmap.js, its uWakeX): 0 their physical amplitude, 1 exaggerated
      co: { mode: 'chan', v: 2, k: 1, hold: false },  // the gas line: its map ('chan', 'm1', 'm0'), the channel's velocity (km/s), the
                                                     // automatic range and whether it is held (engine.js, coRead)
      coMarch: [0.5, 0, 0.04, 1],  // its march's tier: the step's share of the geometric step, the halvings at most and their test, the
                                   // moments' window search's step (the old full tier 0.25, 4, 0.04, 0.25: see shaders.js)
      // The display settings (the page's palette.js; the first Disk Lab's rounds 13a, 14a, 18a-18d and 20n):
      see: [1, 1, 1, 1, 1, 1],     // the share seen of the gas, the pebbles, the wind, the envelope, the jet and the field lines (its
                                   // opt.opac: 1 wholly seen, 0 gone)
      cols: null,                  // the model look's colours chosen, linear, by the old MAT's keys (disk, rock, ice, wind, jet, env);
                                   // a key left out: the look's own
      windK: 1,                    // the wind's brightness in the model look (its WIND_GAIN)
      stars: 1,                    // the number of the stars behind, times the default's (its opt.stars)
      faceA: FACE_OPACITY,         // the cut's painted face: its opacity (1 opaque; less, what lies behind it shows through)
      beam: false                  // an observed look seen through its telescope's beam (beam.js; the look panel's switch)
    };
    gl.disable(gl.DEPTH_TEST);
  }

  // A look: { tables: { body, skin, flow }, uniforms } (looks/*.js). The tables become half-float textures.
  setLook(look) {
    const gl = this.gl;
    for (const [name, t] of Object.entries(look.tables)) {
      if (this.tab[name]) gl.deleteTexture(this.tab[name].tex);
      this.tab[name] = { ...texture(gl, { w: t.w, h: t.h, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: t.data }), norm: t.norm };
    }
    this.look = look.uniforms;
    this.sides = look.sides || 1;      // (2: the tables hold both sides of the midplane, the one-sided wind's: the march's variant for them, marchNow)
    this.apart = !!look.apart;         // (the tables hold the parts apart: the march's variant reads them, marchNow)
    this.kParts = look.kParts || null;   // (and the parts' opacities at the nodes, for the star seen through them: visSeen)
    this.partMemo = null;
    if (this.look.mode === 4 && !this.marchCo) this.marchCo = program(gl, FULLSCREEN_VS, marchFS(this.grid, { co: true }), 'march co');
    this.kStar = look.kStar || null;   // (an observed look's opacity per au at the nodes, for the star seen through it: lineTau)
    this.lineMemo = null;
    this.reset();
  }

  setStarlight(F) { this.tau = F.tauR; this.reset(); }   // (the traced depth, as the old engine's star table: the eye in the shadow)

  setFace(face) {
    const gl = this.gl;
    if (this.faceT) for (const t of [this.faceT, this.layT, this.fluxT, this.midT]) gl.deleteTexture(t.tex);
    // (with the one-sided wind lay and flux hold both sides of the midplane, the lower side's rows after the upper's: face.js; the
    // display pass's variant for them, showNow)
    const hs = face.h * (face.sides || 1);
    this.faceT = texture(gl, { w: face.w, h: face.h, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.data });
    this.layT = texture(gl, { w: face.w, h: hs, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.lay });
    this.fluxT = texture(gl, { w: face.w, h: hs, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.flux });
    this.midT = texture(gl, { w: face.mid.length / 2, h: 1, internal: gl.RG16F, format: gl.RG, type: gl.FLOAT, data: face.mid });
    this.faceU = { radii: face.radii, crest: face.crest, rc: face.rc, snow: face.snow, sides: face.sides || 1, low: face.low || [1e9, 0] };
  }

  // The cut's planes, through the axis: [nx, ny, 0, 1] each (w 0: not in use); the part removed is where p . n > 0 for every plane
  // in use. They are fixed in the disk's frame (the owner: "in the cut's mode too, let the disk, the part that is cut, be turned"):
  // by the azimuth the cut faces, cut.az, the eye's when the cut was opened (engine.js setCut). The half toward that azimuth; or
  // the quarter on its right, from CUT_TURN to 90 degrees + CUT_TURN of it: its right face is then seen face-on from there and its
  // left face at a grazing 6 degrees, the eye inside the part cut away. (Before, the planes followed the eye: a drag about the axis
  // changed nothing in the picture, and the quarter's left plane held the eye, which the rounding of 32 bits put on either side of
  // it from one frame to the next: the left of the picture was painted with the face's colour at the eye's own place, or not.)
  cutPlanes() {
    const k = this.cut.kind;
    if (!k) return [[0, 0, 0, 0], [0, 0, 0, 0]];
    const dir = (deg) => { const a = deg * Math.PI / 180; return [Math.cos(a), Math.sin(a), 0, 1]; };
    if (k === 'half') return [dir(this.cut.az), [0, 0, 0, 0]];
    return [dir(this.cut.az + CUT_TURN), dir(this.cut.az + 90 + CUT_TURN)];
  }
  // How much of each plane's face is painted for the eye (see CUT_PAINT): a face seen at a grazing angle is left unpainted, the
  // volume behind it seen as it is. So the quarter's left face is not painted from where the cut was opened (the owner: "the left
  // need not show the face"; the first Disk Lab's round 8) and comes in as the disk is turned to show it; and a face is never
  // painted from within its own plane, where the place a ray meets it is the eye's own.
  cutPaint(cam) {
    const d = Math.hypot(cam.pos[0], cam.pos[1], cam.pos[2]) || 1;
    return this.cutPlanes().map((n) => (n[3] > 0 ? ss(CUT_PAINT[0], CUT_PAINT[1], Math.abs(cam.pos[0] * n[0] + cam.pos[1] * n[1]) / d) : 0));
  }
  // A ray's span in the part cut away, as the shaders' cutSpan: { lo, hi } of t along rd from ro (hi without end where the ray does
  // not leave the part), with the plane it leaves through (exit: 0 or 1, as cutPlanes and cutPaint number them) and the point there
  // (p: the face's); null without a cut, or where the ray misses the part. For the engine's own rays: the probe's, the field lines'.
  cutSpan(ro, rd) {
    if (!this.cut.kind) return null;
    const planes = this.cutPlanes();
    let lo = -Infinity, hi = Infinity, exit = 0;
    for (let k = 0; k < 2; k++) {
      const n = planes[k];
      if (!(n[3] > 0)) continue;
      const a = ro[0] * n[0] + ro[1] * n[1] + ro[2] * n[2], b = rd[0] * n[0] + rd[1] * n[1] + rd[2] * n[2];
      if (Math.abs(b) < 1e-12) { if (a <= 0) return null; } else if (b > 0) lo = Math.max(lo, -a / b); else if (-a / b < hi) { hi = -a / b; exit = k; }
    }
    return lo < hi ? { lo, hi, exit, p: [ro[0] + rd[0] * hi, ro[1] + rd[1] * hi, ro[2] + rd[2] * hi] } : null;
  }

  // a quantity on the grid's nodes at (ln r, latitude): bilinear in the grid's ln r and stretched latitude
  // (o: where the side's nodes begin in T: 0, or with the one-sided wind the grid's number of nodes for the lower side's, lineOf)
  gridAt(T, lnr, lam, o = 0) {
    const g = this.grid;
    const x = (lnr - g.L0) / (g.L1 - g.L0) * (g.NR - 1), i = Math.min(Math.max(Math.floor(x), 0), g.NR - 2), fx = x - i;
    const y = g.v(lnr, lam) * (g.NV - 1), j = Math.min(Math.floor(y), g.NV - 2), fy = y - j;
    const NR = g.NR, k = o + j * NR + i;
    return (T[k] * (1 - fx) + T[k + 1] * fx) * (1 - fy) + (T[k + NR] * (1 - fx) + T[k + NR + 1] * fx) * fy;
  }

  // tau* from the star to a point (beyond the grid, its last column)
  tauAt(p) {
    const g = this.grid, r = Math.hypot(p[0], p[1], p[2]);
    if (!this.tau || r < g.R0) return 0;
    return this.gridAt(this.tau, Math.min(Math.log(r), g.L1), Math.asin(Math.min(Math.abs(p[2]) / r, 1)));
  }

  // An observed look's optical depth from the star to a point (its kStar along the line from the star, 400 steps in ln r: in the
  // millimetre the pebbles' layer, which hides the star from within a degree or so of the midplane), kept for the point last asked
  lineTau(p) {
    const g = this.grid, r = Math.hypot(p[0], p[1], p[2]), K = this.kStar;
    if (!K || r <= g.R0) return 0;
    const key = p.join(',');
    if (this.lineMemo && this.lineMemo.key === key) return this.lineMemo.tau;
    const tau = this.lineOf(K, p);
    this.lineMemo = { key, tau };
    return tau;
  }
  // (the same integral of an opacity K at the nodes; none: 0. With the one-sided wind K holds the lower side's nodes after the
  // upper side's, looks/continuum.js, and a point below the midplane takes them)
  lineOf(K, p) {
    const g = this.grid, r = Math.hypot(p[0], p[1], p[2]);
    if (!K || r <= g.R0) return 0;
    const lam = Math.asin(Math.min(Math.abs(p[2]) / r, 1)), L1 = Math.min(Math.log(r), g.L1), n = 400, dl = (L1 - g.L0) / n;
    const N = g.NR * g.NV, o = K.length > N && p[2] < 0 ? N : 0;
    let tau = 0;
    for (let s = 0; s < n; s++) { const lnr = g.L0 + (s + 0.5) * dl; tau += this.gridAt(K, lnr, lam, o) * Math.exp(lnr) * dl; }
    return tau;
  }
  // What of the star reaches a point in an observed look with a part seen through: each part's own optical depth along the line from
  // the star (the gas's, the pebbles', the wind's: the tables' kParts; in the millimetre the pebbles alone, its kStar), blended as
  // the march's true transmission blends them (shaders.js SEE: f e^-tau + 1 - f, the wind's depth by its share), kept for the point
  // last asked. (The old engine's star went through its march's tr in these looks, so through the same blend.)
  visSeen(p) {
    const s = this.opt.see, P = this.kParts || [null, this.kStar, null], key = p.join(',');
    if (!this.partMemo || this.partMemo.key !== key) this.partMemo = { key, tau: P.map((K) => this.lineOf(K, p)) };
    const [tg, tp, tw] = this.partMemo.tau;
    return (s[0] * Math.exp(-tg) + 1 - s[0]) * (s[1] * Math.exp(-tp) + 1 - s[1]) * Math.exp(-s[2] * tw);
  }

  // the canvas in device pixels, and the share of them that is marched
  resize(w, h, scale = this.scale) {
    const gl = this.gl;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    const aw = Math.max(2, Math.round(w * scale)), ah = Math.max(2, Math.round(h * scale));
    if (!this.acc || this.acc.w !== aw || this.acc.h !== ah) {
      freeTarget(gl, this.acc);
      // (two layers: the light that takes the exposure, and the light kept out of it, see oKept)
      const spec = { internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR };
      this.acc = target(gl, aw, ah, [spec, spec]);
      this.reset();
    }
    this.scale = scale;
  }

  reset() { this.n = 0; this.y = 0; }

  // the star is drawn with the model look's light (the gas or the skin shown) and in an observed look
  starShown() { const o = this.opt; return o.show[0] > 0 || o.show[1] > 0 || (this.look && this.look.mode > 0); }

  // What the scene looks like from the eye: how much of the star reaches it, whether it sits in the disk's shadow.
  sceneFor(cam) {
    const d = Math.hypot(...cam.pos), seen = !!this.kStar && this.look.mode !== 4 && this.seeing();
    const vis = seen ? this.visSeen(cam.pos) : Math.exp(-(this.kStar ? this.lineTau(cam.pos) : this.tauAt(cam.pos)));
    const occW = (1 - vis) * ss(1, 3, d);
    return { d, vis, occ: 1 + (this.look ? this.look.occK : 0) * occW, env: this.opt.env ?? ss(160, 330, d) };
  }

  // The march's program for the look and the settings now: the plain one, or the gas line's; or, where a part is seen through or
  // drawn in a colour of the visitor's, their variant for it (shaders.js SEE), a program of its own made when it is first needed, as
  // the gas line's is: the plain programs are the text they were, so the default picture and its cost stay as they were. The
  // variant goes with the tables whose parts are kept apart (the model look's, visible light's and the mid-infrared's: this.apart,
  // which the engine asks for by the settings, engine.js apartWanted); in the millimetre, whose table is the pebbles' alone, and in
  // the gas line, whose pebbles are a sheet, with a share seen under 1 of what those looks draw.
  seeing() {
    const s = this.opt.see, mode = this.look ? this.look.mode || 0 : 0;
    return mode === 4 ? s[1] < 1 : this.apart || (mode === 3 && (s[0] < 1 || s[1] < 1));
  }
  // (and with the one-sided wind, where the look's tables hold both sides of the midplane, this.sides, the variant that reads the
  // side's half, shaders.js ASYM: of the plain march or of the variant above, made when first needed as they are)
  marchNow() {
    const co = this.look.mode === 4, see = this.seeing(), asym = this.sides === 2;
    if (!see && !asym) return co ? this.marchCo : this.march;
    const k = 'march' + (co ? 'Co' : '') + (see ? 'See' : '') + (asym ? 'Asym' : '');
    return this[k] || (this[k] = program(this.gl, FULLSCREEN_VS, marchFS(this.grid, { co, see, asym }), 'march' + (co ? ' co' : '') + (see ? ' see' : '') + (asym ? ' asym' : '')));
  }
  // the display pass's program, or the one that gathers the glow's source: the plain ones, or their variants with the stars' number
  // set (shaders.js STARS_N), made when first needed; and, while a cut shows a face that holds both sides of the midplane (the
  // one-sided wind's: faceU.sides), the display's variant that reads them (shaders.js ASYM), made when first needed too
  showNow(bloom = false) {
    const stars = this.opt.stars !== 1, asym = !bloom && !!this.cut.kind && !!this.faceU && this.faceU.sides === 2;
    if (!stars && !asym) return bloom ? this.bloomP : this.show;
    const k = (bloom ? 'bloom' : 'show') + (stars ? 'Stars' : '') + (asym ? 'Asym' : '');
    return this[k] || (this[k] = program(this.gl, FULLSCREEN_VS, showFS(this.grid, { bloomSrc: bloom, stars, asym }), (bloom ? 'bloom' : 'show') + (stars ? ' stars' : '') + (asym ? ' asym' : '')));
  }

  // One more frame of the view `cam` (camera.js) into the average; or, with `rows`, so many more of its rows from the bottom (a band,
  // a draw of its own: the engine sends a dear frame so, see Engine.bandRows). True when the frame is done: then present() shows it.
  draw(cam, rows = 0) {
    const gl = this.gl, o = this.opt, acc = this.acc, lk = this.look, m = this.marchNow();
    const sc = this.sceneFor(cam);
    // (the colours the visitor chose: in the model look alone, as on the old page; none chosen, the look's own as they were)
    const mc = lk.mode ? null : o.cols;
    const y0 = this.y, y1 = rows > 0 ? Math.min(acc.h, y0 + rows) : acc.h;
    gl.bindVertexArray(this.vao);
    // the disk map for this moment and view, at the first frame of a picture and whenever the clock has moved (the footprint of a
    // render pixel fades its fine detail)
    if ((this.n === 0 && y0 === 0) || this.dmapT !== (o.clock || 0)) {
      this.dmap.size(this.canvas.width);
      this.dmap.draw(cam, { pixA: 2 * cam.tanY / acc.h, time: o.clock || 0, vao: this.vao, wakeX: o.waves || 0 });
      this.dmapT = o.clock || 0;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.fbo);
    gl.viewport(0, 0, acc.w, acc.h);
    gl.useProgram(m.prog);
    bindTex(gl, 0, this.tab.body.tex, m.u.uTA);
    bindTex(gl, 1, this.tab.skin.tex, m.u.uTB);
    bindTex(gl, 2, this.tab.flow.tex, m.u.uTC);
    bindTex(gl, 3, this.dmap.tex, m.u.uDiskMap);
    bindTex(gl, 4, this.dmap.gapT.tex, m.u.uGapT);
    bindTex(gl, 5, (this.tab.vel || this.tab.body).tex, m.u.uTV);   // (the gas line's velocities; read in that look alone)
    gl.uniform2fv(m.u.uGapR, this.dmap.gapR);
    gl.uniform4fv(m.u.uNA, this.tab.body.norm);
    gl.uniform4fv(m.u.uNB, this.tab.skin.norm);
    gl.uniform4fv(m.u.uNC, this.tab.flow.norm);
    gl.uniform3fv(m.u.uCam, cam.pos);
    gl.uniformMatrix3fv(m.u.uBasis, false, cam.basis);
    gl.uniform2f(m.u.uTan, cam.tanX, cam.tanY);
    const k = this.n + 1;
    gl.uniform2f(m.u.uJit, this.n ? (halton(k, 2) - 0.5) * 2 / acc.w : 0, this.n ? (halton(k, 3) - 0.5) * 2 / acc.h : 0);
    // (the march's jitters: interleaved gradient noise across the pixels, rotated each frame along a golden-ratio sequence, so that a
    // pixel's frames sample its steps evenly and the residue of a few dozen frames is fine-grained noise, not the noise's pattern)
    gl.uniform2f(m.u.uSeed, (this.n * 0.6180339887) % 1, (this.n * 0.7548776662) % 1);
    gl.uniform1f(m.u.uRmax, lk.rmax ?? o.rmax);
    gl.uniform1i(m.u.uCoMode, o.co.mode === 'chan' ? 0 : 1);
    gl.uniform1f(m.u.uCoV, o.co.v);
    gl.uniform1f(m.u.uCoDith, (CO_SPREAD[this.n % 16] + 0.5) / 16 - 0.5);
    gl.uniform4fv(m.u.uCoMarch, o.coMarch);
    gl.uniform1f(m.u.uTmax, o.far * cam.d);
    gl.uniform1f(m.u.uStarR, o.starR);
    gl.uniform3fv(m.u.uStarCol, STAR_COL.map((x) => x * o.starSurf));
    gl.uniform1f(m.u.uStep, o.step);
    gl.uniform1f(m.u.uZeta, o.zeta);
    gl.uniform4fv(m.u.uShow, o.show);
    // (the envelope, thin, by its share seen: its light and its extinction both go with uEnv, the old uOpac.w)
    gl.uniform1f(m.u.uEnv, sc.env * o.see[3]);
    gl.uniform3fv(m.u.uEnvCol, (mc && mc.env) || lk.envCol);
    gl.uniform3fv(m.u.uWindCol, (mc && mc.wind) || lk.windCol);
    gl.uniform3fv(m.u.uExt, lk.ext);
    // (the wind's brightness as the visitor set it, in the model look, the old uWindK; and its light by its share seen, uOpac.z)
    gl.uniform1f(m.u.uWindK, (lk.mode ? 1 : o.windK ?? 1) * o.see[2] * (0.35 + 0.65 * ss(22, 68, Math.hypot(...cam.pos))));
    gl.uniform3fv(m.u.uLit, mc && mc.disk ? litOf(mc.disk, lk.lit) : lk.lit);
    gl.uniform1f(m.u.uG, lk.g);
    gl.uniform1f(m.u.uOcc, sc.occ);
    gl.uniform3fv(m.u.uJetCol, (mc && mc.jet) || lk.jetCol);
    // (the jet in this look: the old JET.LOOK; by its share seen, a factor on its light, which only shines: the old opt.opac[4]. The
    // lower lobe's speed relative to the upper's, the old uJetLow, L10032: 1, or 1 / JET.LOW with the one-sided wind)
    gl.uniform4f(m.u.uJet, o.jet * (lk.jet ?? 1) * o.see[4], 1 - (1 - 1 / M.JET.LOW) * asymSm(), (o.clock || 0) % 3600, 0);
    // (the variant's: the shares seen of the gas, the pebbles and the wind, the gas's soft opacity over its true one, and the
    // colours that the tables with the parts apart leave to the march)
    if (m.u.uSee) {
      // (the pebbles' ends over the levels the table holds their lights at, looks/model.js pebK)
      const pe = mc && (mc.rock || mc.ice) ? pebbleEnds(mc.rock, mc.ice) : lk.peb || pebbleEnds(), pk = lk.pebK || [1, 1];
      gl.uniform4f(m.u.uSee, o.see[0], o.see[1], o.see[2], lk.softK ?? 1);
      gl.uniform3fv(m.u.uGasCol, (mc && mc.disk) || lk.gasCol || [1, 1, 1]);
      gl.uniform3fv(m.u.uRockCol, pe.rock.map((c) => c / pk[0]));
      gl.uniform3fv(m.u.uIceCol, pe.ice.map((c) => c / pk[1]));
    }
    gl.uniform1i(m.u.uLook, lk.mode || 0);
    gl.uniform1f(m.u.uPx, cam.tanY / acc.h);
    gl.uniform1f(m.u.uFocus, cam.d);
    gl.uniform1f(m.u.uFx, Math.min(o.fx, 1) * (lk.haze ?? 1));   // (the depth's haze: not in the millimetre look, as the old pebbles')
    gl.uniform1f(m.u.uDmK, o.map ?? 1);
    // the star's magnetosphere (the old frame's, disk3d.js L9853, L10012-10019): shown within MAG.SHOW au of the star, fully within 1;
    // the dipole tilted by MAG.TILT toward the azimuth the star has turned to (it turns with the star, MAG.SPIN)
    {
      const MAG = M.MAG, time = o.clock || 0, phS = (MAG.SPIN * time) % (2 * Math.PI), sT = Math.sin(MAG.TILT), cT = Math.cos(MAG.TILT);
      const ax = [sT * Math.cos(phS), sT * Math.sin(phS), cT], e1 = [Math.cos(phS) - sT * ax[0], Math.sin(phS) - sT * ax[1], -sT * ax[2]], e1n = Math.hypot(...e1);
      this.magVis = o.mag ?? (this.starShown() ? 1 - ss(1, MAG.SHOW, sc.d) : 0);   // (o.mag: a fixed share, to compare)
      gl.uniform1f(m.u.uMag, this.magVis);
      this.magAxis = ax; this.magE1 = e1.map((x) => x / e1n);
      gl.uniform3fv(m.u.uMagAxis, ax);
      gl.uniform3fv(m.u.uMagE1, this.magE1);
      gl.uniform1f(m.u.uMagT, time % 600);
    }
    // the planets (the engine's planetU: the one shown close up, the points from afar, the close one's disk)
    const pu = this.planetU || { plV: [0, 0, 0, 0], plG: new Float32Array(16), cpd: new Float32Array(12) };
    gl.uniform4fv(m.u.uPlV, pu.plV);
    gl.uniform4fv(m.u['uPlG[0]'] || m.u.uPlG, pu.plG);
    gl.uniform4fv(m.u['uCpd[0]'] || m.u.uCpd, pu.cpd);
    gl.uniform2f(m.u.uRes, acc.w, acc.h);
    gl.uniform1f(m.u.uPxCss, acc.w / Math.max(this.canvas.width / (o.dpr || 1), 1));   // (the march's pixels a CSS pixel: a video's too)
    const [pa, pb] = this.cutPlanes();
    gl.uniform4fv(m.u.uCutA, pa);
    gl.uniform4fv(m.u.uCutB, pb);
    // (each frame a 1/k share of the average; while the clock runs, at least EMA: the last few frames, as the moment moves on)
    if (this.n) {
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, this.ema ? Math.max(1 / k, EMA) : 1 / k);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    } else gl.disable(gl.BLEND);
    // (a band: the frame's rows from y0 to y1; the frame's every band has its n, its jitters and its weight)
    const band = y0 > 0 || y1 < acc.h;
    if (band) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, acc.w, y1 - y0); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (band) gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    this.drawn = [y0, y1];
    if (y1 < acc.h) { this.y = y1; return false; }
    this.y = 0;
    this.n = k;
    return true;
  }

  // the uniforms of a pixel's display value (shade in the display pass), for the display and for the glow's source
  shadeUniforms(s, cam, sc) {
    const gl = this.gl, o = this.opt, W = this.canvas.width, H = this.canvas.height;
    // (the average, or its convolution with the telescope's beam: beamPass)
    const src = this.beamed || this.acc;
    bindTex(gl, 0, src.tex[0].tex, s.u.uCol);
    bindTex(gl, 4, src.tex[1].tex, s.u.uKept);
    gl.uniform1f(s.u.uBeamOn, this.beamed ? 1 : 0);
    gl.uniform2fv(s.u.uBeamUv, this.beamed ? this.beamUv : [1, 1]);
    gl.uniformMatrix3fv(s.u.uBasis, false, cam.basis);
    gl.uniform2f(s.u.uTan, cam.tanX, cam.tanY);
    gl.uniform2f(s.u.uRes, W, H);
    gl.uniform1f(s.u.uExposure, o.exposure);
    if (s.u.uStarsN) gl.uniform1f(s.u.uStarsN, o.stars);   // (the number of the stars behind, in the variant for it: showNow)
    gl.uniform1f(s.u.uPix, 2 * cam.tanY / H);
    gl.uniform1f(s.u.uDpr, o.dpr ?? 1);   // (the canvas's pixels a CSS pixel: the stars behind, the cut face's lines)
    // (no stars behind in the millimetre look: the old round 22u; none through the telescope's beam, where each would be a beam wide)
    gl.uniform1f(s.u.uSky, this.beamed ? 0 : o.sky * (this.look.sky ?? 1));
    gl.uniform1f(s.u.uDip, o.dip ?? 1);
    gl.uniform2f(s.u.uSkyTurn, Math.cos(o.turn || 0), Math.sin(o.turn || 0));   // (engine.js turnStep)
    // (the gas line: its map, the automatic range, moment 1's range for the inclination and the distance, the old coRange: +-12 km/s
    // times the sine of the inclination, at least 2, up to twice that closer in than 30 au as the square root of the distance)
    gl.uniform1i(s.u.uCo, this.look.mode === 4 ? CO_MODES[o.co.mode] || 1 : 0);
    gl.uniform1f(s.u.uCoK, o.co.k);
    gl.uniform1f(s.u.uCoRange, this.coRange(cam));
    gl.uniform3fv(s.u.uCam, cam.pos);
    gl.uniform1f(s.u.uStarR, o.starR);
    // the star on the screen
    const st = this.starOn(cam, sc);
    if (st) {
      gl.uniform3f(s.u.uStarScr, st.x, st.y, 1);
      gl.uniform1f(s.u.uStarPx, st.px);
      gl.uniform3fv(s.u.uStarI, st.I);
    } else gl.uniform3f(s.u.uStarScr, 0, 0, 0);
  }

  // The star on the screen (the canvas's pixels), its radius in pixels and its light as a point; null (and starOnScreen) where it is
  // behind the eye or not drawn.
  starOn(cam, sc) {
    const o = this.opt, W = this.canvas.width, H = this.canvas.height;
    const v = cam.pos.map((x) => -x), z = v[0] * cam.fwd[0] + v[1] * cam.fwd[1] + v[2] * cam.fwd[2];
    if (!(z > 1e-6 && this.starShown())) return (this.starOnScreen = null);
    const x = (v[0] * cam.right[0] + v[1] * cam.right[1] + v[2] * cam.right[2]) / z / cam.tanX;
    const y = (v[0] * cam.up[0] + v[1] * cam.up[1] + v[2] * cam.up[2]) / z / cam.tanY;
    const px = Math.atan(o.starR / Math.max(sc.d, 1e-9)) / (2 * cam.tanY / H);
    this.starOnScreen = { x: (x + 1) * 0.5 * W, y: (y + 1) * 0.5 * H, px, W, H };
    // (its halo, which grows with the resolved disk, gives way to the magnetosphere's surface and halo close up, as the old engine's
    // glow did: its profile was a fixed few pixels, none past the limb of a star this large)
    // (in an observed look its glow as the old LOOK_STAR has it, the star's disk, where the march resolves it, as it is)
    // (and, in an observed look, as bright as the star is: the old starL's lumBase, L9887; opt.lstar)
    const lstar = this.look.mode ? (o.lstar ?? 1) : 1;
    const I = STAR_COL.map((c) => c * o.starI * (this.look.star ?? 1) * lstar * sc.vis * (1 - (this.magVis || 0)));
    return { ...this.starOnScreen, I };
  }

  // The telescope's beam (beam.js; the look panel's switch, opt.beam), in an observed look: the average convolved with a round
  // Gaussian of the beam's FWHM at the point looked at, before the display pass reads it as it reads the average (the light, the kept
  // light; in the gas line its maps, moment 1 then from the convolved moment 0 and its product with the velocity, as a convolved
  // cube's is). The star's glow is drawn into the kept light in the first pass (shaders.js BEAM_FS), so that it is convolved with the
  // rest. A beam of sigma under 6 texels of the average is taken on the average itself; a wider one at a level of halvings (each
  // texel of a level 2 x 2 of the one before, in a tent: BEAM_FS), where it is 3 to 6 texels, less the spread the halvings and the
  // display's bilinear reading give there (a quarter of a texel squared, 1 - 4^-L of it, and a sixth). Under a third of a texel the
  // picture is left as it is. Returns the target the display pass reads, or null; beamUv, the picture's texture coordinates in it.
  // (Its targets are half floats, as the average is: below 6e-5 they step by 6e-8, and a pass may round a value down by a step, 2 + L
  // of them at most: where the gain is the observed looks' largest, 32 (the mid-infrared's, 60 to 120 au from the star: L up to 7),
  // about a twentieth of the least step the display shows, an 8-bit step of the stretch, 3.4e-4 of light.)
  beamPass(cam, sc) {
    const gl = this.gl, acc = this.acc, id = this.opt.beam && this.look ? LOOK_OF_MODE[this.look.mode || 0] : null;
    if (!id || !acc) {
      // (the targets given back while there is no beam to draw: the switch off, the model look)
      for (const T of this.beamL) if (T) { freeTarget(gl, T.d); freeTarget(gl, T.t); }
      this.beamL = [];
      return null;
    }
    const sig = beamAu(id) / FWHM_SIGMA * acc.h / (2 * cam.d * cam.tanY);   // (sigma in the average's texels at the point looked at)
    if (!(sig > 1 / 3)) return null;
    // (the level: at most where the picture is still 4 texels across)
    const L = Math.min(sig < 6 ? 0 : Math.floor(Math.log2(sig / 3)), Math.max(0, Math.floor(Math.log2(Math.min(acc.w, acc.h) / 4))));
    const sL = sig / 2 ** L, spread = L ? 0.25 * (1 - 4 ** -L) + 1 / 6 : 0, sg = Math.sqrt(Math.max(sL * sL - spread, 0.25));
    const level = (l) => {
      const w = Math.ceil(acc.w / 2 ** l), h = Math.ceil(acc.h / 2 ** l);
      let T = this.beamL[l];
      if (!T || T.w !== w || T.h !== h) {
        if (T) { freeTarget(gl, T.d); freeTarget(gl, T.t); }
        const spec = { internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR };
        // (d: the level's halving, and the convolution's result; t: between the convolution's two passes)
        T = this.beamL[l] = { w, h, d: target(gl, w, h, [spec, spec]), t: target(gl, w, h, [spec, spec]) };
      }
      return T;
    };
    const p = this.beamP, star = this.look.mode !== 4 ? this.starOn(cam, sc) : null;   // (the gas line draws no star)
    gl.useProgram(p.prog);
    gl.uniform2f(p.u.uRes, this.canvas.width, this.canvas.height);
    if (star) {
      gl.uniform3f(p.u.uStarScr, star.x, star.y, 1);
      gl.uniform1f(p.u.uStarPx, star.px);
      gl.uniform3fv(p.u.uStarI, star.I);
      gl.uniform1f(p.u.uCore, Math.max(0.8, this.canvas.width / acc.w));   // (the core at least as wide as the average's texels)
    }
    let src = acc, glow = star ? 1 : 0;
    const pass = (dst, T, kind, dir) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, T.w, T.h);
      bindTex(gl, 0, src.tex[0].tex, p.u.uSrc0);
      bindTex(gl, 1, src.tex[1].tex, p.u.uSrc1);
      gl.uniform2f(p.u.uSrcTexel, 1 / src.tex[0].w, 1 / src.tex[0].h);
      gl.uniform2f(p.u.uDstTexel, 1 / T.w, 1 / T.h);
      gl.uniform1i(p.u.uPass, kind);
      gl.uniform1f(p.u.uGlow, glow);
      if (dir) gl.uniform2fv(p.u.uDir, dir);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      src = dst; glow = 0;
    };
    for (let l = 1; l <= L; l++) { const T = level(l); pass(T.d, T, 0, null); }
    const T = level(L);
    gl.uniform1f(p.u.uSig, sg);
    gl.uniform1i(p.u.uTaps, Math.min(32, Math.ceil(3 * sg)));
    pass(T.t, T, 1, [1 / T.w, 0]);
    pass(T.d, T, 1, [0, 1 / T.h]);
    bindTex(gl, 0, null); bindTex(gl, 1, null);
    this.beamUv = [acc.w / (2 ** L * T.w), acc.h / (2 ** L * T.h)];
    return T.d;
  }

  // The glow of the bright parts (the old engine's bloomPass): gathered at a quarter of the canvas on each side, blurred along x and
  // then y; left in bloomA.
  bloom(cam, sc) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, bw = Math.max(1, Math.ceil(W / 4)), bh = Math.max(1, Math.ceil(H / 4));
    if (!this.bloomA || this.bloomA.w !== bw || this.bloomA.h !== bh) {
      freeTarget(gl, this.bloomA); freeTarget(gl, this.bloomB);
      const spec = [{ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR }];
      this.bloomA = target(gl, bw, bh, spec); this.bloomB = target(gl, bw, bh, spec);
    }
    gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    const bp = this.showNow(true);
    gl.useProgram(bp.prog);
    this.shadeUniforms(bp, cam, sc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const b = this.blurP, step = Math.max(1, 0.015 * bh / 4);
    gl.useProgram(b.prog);
    gl.uniform2f(b.u.uTexel, 1 / bw, 1 / bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
    bindTex(gl, 3, this.bloomA.tex[0].tex, b.u.uSrc);
    gl.uniform2f(b.u.uDir, step / bw, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    bindTex(gl, 3, this.bloomB.tex[0].tex, b.u.uSrc);
    gl.uniform2f(b.u.uDir, 0, step / bh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    bindTex(gl, 3, null);
  }

  // the average so far, onto the canvas
  present(cam, sc = this.sceneFor(cam)) {
    const gl = this.gl, o = this.opt, s = this.showNow(), W = this.canvas.width, H = this.canvas.height;
    gl.bindVertexArray(this.vao);
    this.beamed = this.beamPass(cam, sc);
    // (the finish in the model look only, as the old engine's: an observed look keeps the plain stretch it is compared by, its
    // DESIGN.md section 21)
    const fin = this.look ? this.look.finish ?? 1 : 1, glow = o.fx > 1 && fin > 0;
    if (glow) this.bloom(cam, sc);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(s.prog);
    this.shadeUniforms(s, cam, sc);
    // the finish (the old engine's: its TONE 0.5 from the finish's first level, its BLOOM.K 0.25 at the second)
    if (glow) { bindTex(gl, 3, this.bloomA.tex[0].tex, s.u.uBloom); gl.uniform2f(s.u.uBloomSize, this.bloomA.w, this.bloomA.h); }
    gl.uniform1f(s.u.uBloomK, glow ? 0.25 * Math.min(o.fx - 1, 1) * fin : 0);
    gl.uniform1f(s.u.uTone, 0.5 * Math.min(o.fx, 1) * fin);
    // the cut's face
    // (its quantity, 0 for the cut alone: nothing painted, the model as it is cut; each plane's share painted for this eye; the
    // painted face's opacity, its see-through: opt.faceA)
    const [pa, pb] = this.cutPlanes(), q = this.cut.kind && this.faceT ? CUT_QS[this.cut.q] ?? 1 : 0;
    gl.uniform4fv(s.u.uCutA, pa);
    gl.uniform4fv(s.u.uCutB, pb);
    gl.uniform1i(s.u.uCutQ, q);
    gl.uniform2fv(s.u.uCutK, this.cutPaint(cam));
    gl.uniform1f(s.u.uFaceA, o.faceA ?? FACE_OPACITY);
    gl.uniform1f(s.u.uFaceR, o.faceR ?? 80);
    if (this.faceT) {
      bindTex(gl, 1, this.faceT.tex, s.u.uFace);
      bindTex(gl, 5, this.layT.tex, s.u.uLay);
      bindTex(gl, 6, this.fluxT.tex, s.u.uFlux);
      bindTex(gl, 7, this.midT.tex, s.u.uMid);
      const sn = this.faceU.snow;
      gl.uniform4f(s.u.uSnow, sn.r, sn.top, sn.last[0], sn.last[1]);
      gl.uniform2f(s.u.uSnowE, sn.end[0], sn.end[1]);
      gl.uniform3fv(s.u.uLayR, this.faceU.radii);
      if (s.u.uLayLow) gl.uniform2fv(s.u.uLayLow, this.faceU.low);   // (the lower side's, in the variant for the one-sided wind)
      gl.uniform3fv(s.u.uCrest, this.faceU.crest);
      gl.uniform1f(s.u.uEnvRc, this.faceU.rc);   // (the envelope's cavity: Ulrich's r_c, the disk's radius, of the face's model)
    }
    gl.uniform1f(s.u.uJetF, o.show[3] > 0 && o.jet > 0 ? 1 : 0);
    gl.uniform1f(s.u.uLinesF, o.flines ?? 1);
    gl.uniform1f(s.u.uAnnF, o.annot ?? 1);
    gl.uniform1f(s.u.uMagF, this.magVis || 0);
    gl.uniform3fv(s.u.uMagAxisF, this.magAxis || [0, 0, 1]);
    gl.uniform3fv(s.u.uMagE1F, this.magE1 || [1, 0, 0]);
    const mp = this.maps[this.cut.q === 'rho' ? 'rho' : 'T'];
    bindTex(gl, 2, mp.tex, s.u.uMap);
    gl.uniform2f(s.u.uMapRange, mp.m.lo, mp.m.hi);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // moment 1's colours span +-coRange km/s (the old coRange)
  coRange(cam) {
    const f = cam.fwd[2];
    return Math.max(2, 12 * Math.sqrt(Math.max(0, 1 - f * f))) * Math.min(2, Math.max(1, Math.sqrt(30 / Math.max(cam.d, 1e-6))));
  }

  // The automatic exposure's meter: the average so far, reduced to a few hundred blocks and read back without waiting for the GPU.
  // In the gas line's look, its values at as many samples, unreduced (coMeter).
  meter() {
    const gl = this.gl, acc = this.acc;
    if (!acc || this.meterQ) return false;
    if (this.look && this.look.mode === 4) return this.coMeter();
    const w = 48, h = Math.max(8, Math.round(48 * acc.h / acc.w));
    if (!this.meterT || this.meterT.w !== w || this.meterT.h !== h) {
      freeTarget(gl, this.meterT);
      this.meterT = target(gl, w, h, [{ internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST }]);
    }
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.meterT.fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.meterP.prog);
    bindTex(gl, 0, acc.tex[0].tex, this.meterP.u.uCol);
    gl.uniform2f(this.meterP.u.uCell, 1 / w, 1 / h);
    const st = this.starOnScreen;
    if (st) gl.uniform4f(this.meterP.u.uStarUv, st.x / st.W, st.y / st.H, 1.08 * st.px / st.W + 0.5 / w, 1.08 * st.px / st.H + 0.5 / h);
    else gl.uniform4f(this.meterP.u.uStarUv, -9, -9, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const buf = this.meterBuf || (this.meterBuf = gl.createBuffer());
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.meterQ = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), buf, w, h };
    gl.flush();
    return true;
  }

  coMeter() {
    const gl = this.gl, acc = this.acc, o = this.opt;
    const w = 192, h = Math.max(32, Math.round(192 * acc.h / acc.w));
    if (!this.coMeterT || this.coMeterT.w !== w || this.coMeterT.h !== h) {
      freeTarget(gl, this.coMeterT);
      this.coMeterT = target(gl, w, h, [{ internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST }]);
    }
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.coMeterT.fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.coMeterP.prog);
    // (the maps as they are shown: through the telescope's beam, where it is on, its last convolution, present)
    bindTex(gl, 0, (this.beamed || acc).tex[0].tex, this.coMeterP.u.uCol);
    gl.uniform2fv(this.coMeterP.u.uBeamUv, this.beamed ? this.beamUv : [1, 1]);
    gl.uniform1f(this.coMeterP.u.uCoScale, o.co.mode === 'm0' ? 100 / 730 : 1 / 220);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const buf = this.meterBuf || (this.meterBuf = gl.createBuffer());
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.meterQ = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), buf, w, h, co: o.co.mode };
    gl.flush();
    return true;
  }

  // the meter's reading when it has arrived: the blocks' log2 luminance (or, in the gas line's look, the samples' values over the
  // base, 0 below 2^-8 of it, with co: the map they were taken in), or null
  meterRead() {
    const gl = this.gl, m = this.meterQ;
    if (!m) return null;
    const st = gl.clientWaitSync(m.fence, 0, 0);
    if (st !== gl.ALREADY_SIGNALED && st !== gl.CONDITION_SATISFIED) return null;
    gl.deleteSync(m.fence);
    this.meterQ = null;
    const px = new Uint8Array(m.w * m.h * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, m.buf);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (m.co) {
      const out = new Float32Array(m.w * m.h);
      for (let i = 0; i < out.length; i++) out[i] = px[4 * i] > 0 ? Math.pow(2, px[4 * i] / 255 * 16 - 8) : 0;
      out.co = m.co;
      return out;
    }
    // (a block on the star's disk alone is not measured: NaN)
    const out = new Float32Array(m.w * m.h);
    for (let i = 0; i < out.length; i++) out[i] = px[4 * i + 1] > 0 ? px[4 * i] / 255 * 28 - 22 : NaN;
    out.w = m.w; out.h = m.h;
    return out;
  }

  dropMeter() {
    if (!this.meterQ) return;
    this.gl.deleteSync(this.meterQ.fence);
    this.meterQ = null;
  }

  // the canvas as it is now, top row first (for saving)
  pixels() {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height, buf = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    const out = new Uint8ClampedArray(w * h * 4), row = w * 4;
    for (let y = 0; y < h; y++) out.set(buf.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    return new ImageData(out, w, h);
  }
}
