// The renderer: marches a look's tables into a float target, averaging frames while the view holds still, and shows it.

import { program, made, FULLSCREEN_VS, texture, target, drawable, freeTarget, bindTex, GLError } from './gl.js';
import { marchFS, showFS, LIVE_FS, KEPT_FS, METER_FS, CO_METER_FS, BLUR_FS, BEAM_FS } from './shaders.js';
import { beamAu, FWHM_SIGMA, LOOK_OF_MODE } from './beam.js';
import { FACE_MAPS, mapTexels, FACE_OPACITY, pebSpan, faceReach } from './face.js';
import { DiskMap, mapSpan } from './diskmap.js';
import { Exposure } from './expose.js';
import { M, asymSm, Omega, snowLine } from '../model/disk.js';
import { pebbleEnds, PEB_H } from './fields.js';
import { Around } from './around.js';
import { World, SKY_FROM } from './world.js';
import { hasEnvelope } from './surroundings.js';
import { sunAt } from './where.js';

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// from this far (au) the disk is not marched: under a thousandth of a pixel there, and a float too coarse for its march; its star fades before
const PAST = 1.2e7;
const STAR_COL = [1.0, 0.87, 0.72];   // the 4300 K star, as the first Disk Lab drew it
const OMEGA1 = Omega(1);              // the gas's turn at 1 au, rad a second of the clock
// the gas line's moments: each frame's velocities moved by a share of a part, in the order that halves the gaps first (the old
// CO_SPREAD, coDithOf): 16 frames take 16 offsets
const CO_SPREAD = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
const CO_MODES = { chan: 0, m1: 2, m0: 3 };
// the scattered light's colour for a gas of the colour c (linear): the gas's hue at full strength in the look's own, lit, which is
// the white gas's, half way to the star's (the old litCol, disk3d.js L2285, of its MAT_DISK, the colour at 0.6)
const litOf = (c, lit) => { const d = c.map((x) => 0.6 * x), m = Math.max(d[0], d[1], d[2], 1e-4); return d.map((x, i) => x / m * lit[i]); };
// The cut (cutPlanes, cutPaint). The quarter's wedge is turned by CUT_TURN (degrees) about the axis from the azimuth it faces, so
// that a low eye that opens it stands inside the part cut away, not in the left plane (the first Disk Lab's CUT_TURN, its v2 rounds
// 6 and 7, the owner's "the left face shows a little too much" at 10 degrees); for an eye that looks down on the disk the wedge
// faces a little further round, that plane's back to it (camera.js cutAzOf). A plane's face is painted by how far the eye stands
// off the plane, the sine of the angle between the plane and the line from the star to the eye: none below CUT_PAINT[0] (6.9
// degrees), all of it from CUT_PAINT[1] (17.5 degrees).
export const CUT_TURN = -6, CUT_PAINT = [0.12, 0.30];
// The picture while it moves (resolve): its pixels at most, while the view moves and while the clock alone does; and the share of the jet's light that is drawn anew in each, by the eye's
// distance from the point looked at (au), all of it where the jet's core is thinner than some six of the march's texels
const EDGE = [1.15, 1.7];              // (an eye over the disk or beyond its edge, in the disk's radius: sceneFor)
const LIVE_PX = [1e6, 1.8e6], jetApart = (cam) => ss(2, 4, cam.d);
const WIDE = 0.035, LOCAL = 0.4;   // (the finish's local contrast: its neighbourhood, a share of the height, and its strength)
// a target's layer of light (half floats), the layers of the picture while it moves (shaders.js LIVE_FS), the meters' one, and the one
// of a target's layers that holds the light to show: the picture while it moves keeps its own light without the jet, and the two
// together apart
const LIGHT = (gl) => ({ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR });
const LIVE = (gl) => [LIGHT(gl), LIGHT(gl), { ...LIGHT(gl), internal: gl.RG16F, format: gl.RG }, LIGHT(gl)];
const METER = (gl) => [{ internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST }];
const lightOf = (T) => T.tex[3] || T.tex[0];
// The display pass's textures, each with a unit of its own (shaders.js showFS; tools/display.test.mjs holds the two together). They are all the
// sixteen a browser has to give: one more has to share a texture with another. (In the builds 33 to 35 the cut's uMhd had uBack's unit, and
// the display took the table of the field's slipping for the cloud's light: every view with the cloud was white)
export const UNIT = { uCol: 0, uFace: 1, uMap: 2, uBloom: 3, uKept: 4, uLay: 5, uFlux: 6, uMid: 7, uWide: 8, uExposed: 9, uIon: 10, uBack: 11, uFront: 12, uOver: 13, uWorld: 14, uMhd: 15 };
const give = (gl, s, name, tex) => bindTex(gl, UNIT[name], tex, s.u[name]);
export const CUT_QS = { none: 0, T: 1, rho: 2, layers: 3, ion: 4, mhd: 5 };   // (the face's quantity for the display pass: none, the cut alone)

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
    drawable(gl, [[LIGHT(gl)], [LIGHT(gl), LIGHT(gl)], [LIGHT(gl), LIGHT(gl), LIGHT(gl)], LIVE(gl), METER(gl)]);
    // (the programs of a plain picture and of its first moves, made by the browser together: gl.js program, made. The variants, of the
    // march for the gas line, for the parts seen through, for the ionization's look and for the one-sided wind, marchOf, and of the display
    // pass, showNow, are kept as marchCo, marchSee, showStars and so on, each made when it is first needed)
    this.march = program(gl, FULLSCREEN_VS, marchFS(grid), 'march');
    this.sides = 1;              // (2 while the look's tables hold both sides: looks/*.js)
    this.show = program(gl, FULLSCREEN_VS, showFS(grid), 'show');
    this.dmap = new DiskMap(gl);
    const small = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    this.around = new Around(gl, { small });
    this.world = new World(gl, { small });   // (the sky beyond the cloud, made when the page has time for it: engine.js worldStep)
    this.about = null;           // (what of the surroundings the picture shown has: aboutOf)
    this.bloomP = program(gl, FULLSCREEN_VS, showFS(grid, { bloomSrc: true }), 'bloom');
    this.blurP = program(gl, FULLSCREEN_VS, BLUR_FS, 'blur');
    this.meterP = program(gl, FULLSCREEN_VS, METER_FS, 'meter');
    this.liveP = program(gl, FULLSCREEN_VS, LIVE_FS, 'live');
    this.exposed = new Exposure(gl);   // (the automatic exposure while the picture moves)
    this.bloomA = this.bloomB = null;
    this.wideA = this.wideB = null;   // (the finished picture's luminance over a wide neighbourhood: bloom)
    this.beamP = program(gl, FULLSCREEN_VS, BEAM_FS, 'beam');
    this.beamL = [];             // (the beam's targets, a level each: beamPass)
    this.beamed = null;          // (the beam's convolution of the average the display pass reads, or null: present)
    this.vao = gl.createVertexArray();
    this.faceT = null;
    this.maps = {};
    for (const [k, m] of Object.entries(FACE_MAPS)) this.maps[k] = { ...texture(gl, { w: 64, h: 1, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data: mapTexels(m) }), m };
    this.cut = { kind: null, q: 'T', az: 0 };   // (az: the azimuth the cut faces, degrees, in the disk's frame: cutPlanes)
    this.coMeterP = program(gl, FULLSCREEN_VS, CO_METER_FS, 'co meter');
    this.keptP = program(gl, FULLSCREEN_VS, KEPT_FS, 'kept');
    this.kept = null; this.over = 0;   // (the picture shown before a change, and how much of it still lies over the one there now: keep)
    this.presented = false;            // (whether the canvas has had a picture yet)
    this.meterT = null;
    this.meterQ = null;          // a reading on its way back: { fence, buf, w, h }
    this.tab = {};
    this.look = null;
    this.tau = null;            // the starlight's optical depth on the grid (fields.js), for what reaches the eye from the star
    this.acc = null;
    this.n = 0;                 // frames averaged in acc
    this.of = { n: 0, cam: null, clock: 0 };   // what acc holds: its frames, the eye and the clock they were marched for (0: no picture)
    this.y = 0;                 // (a frame sent in bands: its rows drawn so far, from the bottom; see draw)
    this.scale = 1;
    this.mw = this.mh = 0;      // the size a frame is marched at: acc's or, while the picture moves, a corner of it (resize)
    // The picture while it moves (resolve). live: the next frames are of it; pic: the picture so far, and seen, the eye and the clock it
    // was drawn for (null: none that holds); spare: the target the next is drawn into; picOn: the display reads pic, not acc; off: where
    // the last frame's rays passed in its texels, from their middles; tick: its place in the sequences of the jitters.
    // calm: the clock alone moves it, so that there is time for a larger one.
    this.live = this.picOn = this.calm = false;
    this.pic = this.spare = this.seen = null;
    this.off = [0, 0]; this.tick = 0;
    this.opt = {
      // step, zeta: the steps of the march (shaders.js uStep, uZeta). Against steps finer by 3 at the finished picture, the rms of the
      // difference, of 255 levels, with zeta 0.3 and with the 0.6 of before v2.4: 0.7 and 1.6 (the whole), 0.5 and 1.4 (the snow line),
      // 1.2 and 4.3 (the star), for 10 to 15 % more time a frame. The disk map is read once a step: with the longer steps a frame's
      // picture hung more on where they began, 3.3 levels against 1.0, which left a weave in the picture while it moved
      step: 0.08, zeta: 0.3, rmax: 700, far: 400, exposure: 2.5, sky: 1,
      show: [1, 1, 1, 1], env: null,          // env: null follows the eye's distance; a number fixes the envelope's share
      starR: 0.0093, starI: 40, starSurf: 11,
      jet: 1,              // the jet's strength (the old JET.LOOK.model; its own light is drawn in the old way, see jetLobe)
      clock: 0,            // the model's clock (s): the jet's knots
      ice: 0,              // how far the disk outside the snow line has the colour of icy dust (engine.js iceStep)
      fx: 2,               // the finish (the old engine's opt.fx): 0 none; 1 the tone curve and the depth's haze; 2 also the glow
      map: 1,              // the disk map's strength (diskmap.js): 0, the smooth model
      waves: 0,            // the planets' spiral waves' emphasis (diskmap.js, its uWakeX): 0 their physical amplitude, 1 exaggerated
      co: { mode: 'chan', v: 2, k: 1, goal: 1, hold: false },  // the gas line: its map ('chan', 'm1', 'm0'), the channel's velocity (km/s),
                                                     // the automatic range, its goal and whether it is held (engine.js, coRead)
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
      around: null,                // what lies around the disk: { kind, stream, dist, loss } (around.js; engine.js setAround), or none
      beam: false                  // an observed look seen through a telescope's beam: its id (beam.js; the look panel's choice)
    };
    gl.disable(gl.DEPTH_TEST);
  }

  // the programs that the first pictures are drawn with, still and moving (the browser is at work on the others meanwhile)
  made(...more) { return made(this.gl, [this.march, this.show, this.dmap.p, this.bloomP, this.blurP, this.meterP, this.liveP, this.exposed.p, ...more]); }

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
    this.kStar = look.kStar || null;   // (an observed look's opacity per au at the nodes, for the star seen through it: lineTau)
    this.lineMemo = null;
    this.reset();
  }

  setStarlight(F) { this.tau = F.tauR; this.reset(); }   // (the traced depth, as the old engine's star table: the eye in the shadow)

  setFace(face) {
    const gl = this.gl;
    if (this.faceT) for (const t of [this.faceT, this.layT, this.fluxT, this.midT, this.ionT, this.mhdT]) gl.deleteTexture(t.tex);
    this.faceT = this.layT = this.fluxT = this.midT = this.ionT = this.mhdT = this.faceU = null;
    if (!face) return;
    // (with the one-sided wind lay, flux, ion and mhd hold both sides of the midplane, the lower side's rows after the upper's: face.js; the
    // display pass's variant for them, showNow)
    const hs = face.h * (face.sides || 1);
    this.faceT = texture(gl, { w: face.w, h: face.h, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.data });
    this.layT = texture(gl, { w: face.w, h: hs, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.lay });
    this.fluxT = texture(gl, { w: face.w, h: hs, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.flux });
    this.ionT = texture(gl, { w: face.w, h: hs, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.ion });
    this.mhdT = texture(gl, { w: face.w, h: hs, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: face.mhd });
    this.midT = texture(gl, { w: face.mid.length, h: 1, internal: gl.R16F, format: gl.RED, type: gl.FLOAT, data: face.mid });
    this.faceU = { radii: face.radii, crest: face.crest, rc: face.rc, env: face.env, snow: face.snow, sides: face.sides || 1, low: face.low ?? 1e9, heat: face.heat, fieldR: face.fieldR };
  }

  // The cut's planes, through the axis: [nx, ny, 0, 1] each (w 0: not in use); the part removed is where p . n > 0 for every plane
  // in use. They are fixed in the disk's frame (the owner: "in the cut's mode too, let the disk, the part that is cut, be turned"):
  // by the azimuth the cut faces, cut.az, set as it was opened (engine.js setCut). The half toward that azimuth; or the quarter on
  // its right, from CUT_TURN to 90 degrees + CUT_TURN of it: its right face is seen face-on by the eye that opened it, its left face
  // at a grazing 6 degrees from low down and not at all from above. (Before, the planes followed the eye: a drag about the axis
  // changed nothing in the picture, and the quarter's left plane held the eye, which the rounding of 32 bits put on either side of
  // it from one frame to the next: the left of the picture was painted with the face's colour at the eye's own place, or not.)
  // (these three: of the cut shown, or of another, cut)
  cutPlanes(cut = this.cut) {
    const k = cut.kind;
    if (!k) return [[0, 0, 0, 0], [0, 0, 0, 0]];
    const dir = (deg) => { const a = deg * Math.PI / 180; return [Math.cos(a), Math.sin(a), 0, 1]; };
    if (k === 'half') return [dir(cut.az), [0, 0, 0, 0]];
    return [dir(cut.az + CUT_TURN), dir(cut.az + 90 + CUT_TURN)];
  }
  // How much of each plane's face is painted for the eye (see CUT_PAINT): a face seen at a grazing angle is left unpainted, the
  // volume behind it seen as it is. So the quarter's left face is not painted from where the cut was opened (the owner: "the left
  // need not show the face"; the first Disk Lab's round 8) and comes in as the disk is turned to show it; and a face is never
  // painted from within its own plane, where the place a ray meets it is the eye's own.
  cutPaint(cam, cut = this.cut) {
    const d = Math.hypot(cam.pos[0], cam.pos[1], cam.pos[2]) || 1;
    return this.cutPlanes(cut).map((n) => (n[3] > 0 ? ss(CUT_PAINT[0], CUT_PAINT[1], Math.abs(cam.pos[0] * n[0] + cam.pos[1] * n[1]) / d) : 0));
  }
  // A ray's span in the part cut away, as the shaders' cutSpan: { lo, hi } of t along rd from ro (hi without end where the ray does
  // not leave the part), with the plane it leaves through (exit: 0 or 1, as cutPlanes and cutPaint number them) and the point there
  // (p: the face's); null without a cut, or where the ray misses the part. For the engine's own rays: a double click's, the field lines'.
  cutSpan(ro, rd, cut = this.cut) {
    if (!cut.kind) return null;
    const planes = this.cutPlanes(cut);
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

  // The canvas in device pixels, and the share of each of its sides that is marched. A frame of the picture while it moves (live) is
  // marched into a corner of the still's target, `still` the share that one has: with targets of their own size, a new one at each
  // change of the moving share, and the still's again after them, held the page up for 16 to 20 ms each.
  resize(w, h, scale = this.scale, still = scale) {
    const gl = this.gl;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    // (a picture that begins to move begins from the still, where there is one)
    if (this.live && this.of.n >= 4) this.resolve(this.of.cam, true);
    const side = (x, k) => Math.max(2, Math.round(x * k)), k = this.live ? still : scale, aw = side(w, k), ah = side(h, k);
    if (!this.acc || this.acc.w !== aw || this.acc.h !== ah) {
      freeTarget(gl, this.acc);
      // (three layers: the light that takes the exposure, the light kept out of it, oKept, and how far they stand, oFar, which only the
      // picture while it moves reads: a target without it would need the march's program made again for the first moving frame)
      this.acc = target(gl, aw, ah, [LIGHT(gl), LIGHT(gl), LIGHT(gl)]);
      this.of.n = 0;
      this.reset();
    }
    this.mw = side(w, scale); this.mh = side(h, scale);
    this.scale = scale;
  }

  reset() { this.n = 0; this.y = 0; }
  // the scene has changed, not only the eye or the clock: the pictures before say nothing of it
  forget() { this.of.n = 0; this.seen = null; this.picOn = false; }

  // The frame just marched, a sample of the picture at a fraction of its size, laid into the picture before, carried along to where the
  // eye and the clock are now (shaders.js LIVE_FS); or, `whole`, the still in acc taken for the picture.
  resolve(cam, whole = false) {
    const gl = this.gl, acc = this.acc, p = this.liveP, [w, h] = this.picSize(), clock = whole ? this.of.clock : this.opt.clock || 0;
    if (!this.pic) { this.pic = target(gl, w, h, LIVE(gl)); this.seen = null; }
    if (!this.spare || this.spare.w !== w || this.spare.h !== h) { freeTarget(gl, this.spare); this.spare = target(gl, w, h, LIVE(gl)); }
    // (the clock set to another time, not run on: the gas there was elsewhere)
    const was = this.seen && Math.abs(clock - this.seen.clock) < 2 ? this.seen : null, c0 = was ? was.cam : cam, dt = was ? clock - was.clock : 0;
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.spare.fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(p.prog);
    [[acc, 0, 'uCol'], [acc, 1, 'uKept'], [acc, 2, 'uFar'], [this.pic, 0, 'uCol0'], [this.pic, 1, 'uKept0'], [this.pic, 2, 'uHeld0']].forEach(([T, k, u], i) => bindTex(gl, i, T.tex[k].tex, p.u[u]));
    gl.uniform2f(p.u.uSize, this.mw, this.mh);
    gl.uniform2f(p.u.uSize0, w, h);
    gl.uniform2fv(p.u.uOff, this.off);
    this.eyes(p, cam, c0);
    // (the gas line's maps stand still for an eye that goes round the disk: what they show most of is which gas comes toward it and
    // which goes away, by the angle from the line of sight. So they are carried round with the eye, and not with the gas)
    const co = this.look.mode === 4;
    // (and of the star, no more than a disk from farther off, only what stands about it close up turns with it)
    gl.uniform2f(p.u.uTurn, co ? cam.az - c0.az : OMEGA1 * dt, this.magVis > 0.5 ? M.MAG.SPIN * dt : 0);
    gl.uniform1f(p.u.uPower, co ? 0 : -1.5);
    gl.uniform3fv(p.u.uLum, co ? [1, 0, 0] : [0.2126, 0.7152, 0.0722]);
    // (the channel's velocity dragged: the map before is another's)
    gl.uniform1f(p.u.uHave, whole ? -1 : !was ? 0 : co && was.v !== this.opt.co.v ? 0.5 : 99);
    this.jetUniforms(p, clock, this.opt.show[3]);
    gl.uniform1f(p.u.uPx, cam.tanY / h);
    gl.uniform1f(p.u.uFocus, cam.d);
    gl.uniform1f(p.u.uApart, jetApart(cam));
    gl.uniform1f(p.u.uMag, this.magVis || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (let i = 0; i < 6; i++) bindTex(gl, i, null);
    [this.pic, this.spare] = [this.spare, this.pic];
    this.seen = { cam, clock, v: this.opt.co.v };
    this.picOn = true;
  }
  picSize() {
    const W = this.canvas.width, H = this.canvas.height, k = Math.min(1, Math.sqrt(LIVE_PX[this.calm ? 1 : 0] / (W * H)));
    return [Math.max(2, Math.round(W * k)), Math.max(2, Math.round(H * k))];
  }

  // The jet's colour, and the jet in this look: the old JET.LOOK; by its share seen, a factor on its light, which only shines: the old
  // opt.opac[4]. The lower lobe's speed relative to the upper's, the old uJetLow, L10032: 1, or 1 / JET.LOW with the one-sided wind;
  // the model look's profile (shaders.js jetEm).
  jetUniforms(p, clock, share = 1) {
    const gl = this.gl, o = this.opt, lk = this.look;
    gl.uniform3fv(p.u.uJetCol, (!lk.mode && o.cols && o.cols.jet) || lk.jetCol);
    gl.uniform4f(p.u.uJet, o.jet * (lk.jet ?? 1) * o.see[4] * share, 1 - (1 - 1 / M.JET.LOW) * asymSm(), clock % 3600, lk.mode ? 0 : 1);
  }

  // the star is drawn with the model look's light (the gas or the skin shown) and in an observed look
  starShown() { const o = this.opt; return o.show[0] > 0 || o.show[1] > 0 || (this.look && this.look.mode > 0); }

  // What the scene looks like from the eye: how much of the star reaches it, whether it sits in the disk's shadow. In the model look
  // an eye in the shadow beyond the disk's edge has the body at its true opacity (occ), a black lane across the disk seen from the
  // side. One that comes in over the edge, to look into the disk or because a cut that held it has closed, was left in the dark by
  // that: there the body keeps its soft opacity, and the star, its magnetosphere and the jet are seen through it too (within: the
  // share of what the true opacity hides from them that they are given back), so that the midplane's rings show from inside. The
  // pebbles' own layer hides all at any opacity: for an eye in it, as the view from the side is when it goes in, the picture begins a
  // little way off (clear, au), and shows the layer as a band. veil: how far the body at its true opacity hides what lies in the
  // midplane (the field lines: lines.js sheet).
  sceneFor(cam) {
    const p = cam.pos, d = Math.hypot(...p), seen = !!this.kStar && this.look.mode !== 4 && this.seeing(), K = this.look ? this.look.occK : 0;
    const lit = seen ? this.visSeen(p) : Math.exp(-(this.kStar ? this.lineTau(p) : this.tauAt(p)));
    const R = Math.hypot(p[0], p[1]), over = K && !this.inCut(p) ? 1 - ss(EDGE[0], EDGE[1], R / M.MODEL.R_OUT) : 0, within = over * (1 - lit);
    const vis = within ? lit + within * Math.exp(-this.tauAt(p) / (1 + K)) : lit;
    const clear = within ? 0.15 * cam.d * within * (1 - ss(2, 4, Math.abs(p[2]) / (PEB_H * M.Hof(R)))) : 0;
    const dark = K ? (1 - lit) * ss(1, 3, d) : 0;
    return { d, vis, within, clear, veil: dark * (1 - over), occ: (1 + K * dark) ** (1 - over), env: hasEnvelope(this.opt.env, this.opt.around) ? this.opt.env ?? ss(160, 330, d) : 0 };
  }
  // whether a point is in the part cut away
  inCut(p) { return !!this.cut.kind && this.cutPlanes().every((n) => !n[3] || p[0] * n[0] + p[1] * n[1] > 0); }

  // The march's program for the look and the settings now: the plain one, or the gas line's; or, where a part is seen through or
  // drawn in a colour of the visitor's, their variant for it (shaders.js SEE), a program of its own made when it is first needed, as
  // the gas line's is: the plain programs are the text they were, so the default picture and its cost stay as they were. The
  // variant goes with the tables whose parts are kept apart (the model look's, visible light's and the mid-infrared's: this.apart,
  // which the engine asks for by the settings, engine.js apartWanted); in the millimetre, whose table is the pebbles' alone, and in
  // the gas line, whose pebbles are a sheet, with a share seen under 1 of what those looks draw.
  seeing(mode = this.look ? this.look.mode || 0 : 0, apart = this.apart) {
    const s = this.opt.see;
    return mode === 4 ? s[1] < 1 : apart || (mode === 3 && (s[0] < 1 || s[1] < 1));
  }
  // (and with the one-sided wind, where the look's tables hold both sides of the midplane, this.sides, the variant that reads the
  // side's half, shaders.js ASYM: of the plain march or of the variant above, made when first needed as they are)
  // (and in the look of what ionizes the gas, whose wind and envelope have their colours from the tables, looks/ion.js, the variant that
  // takes them from there, shaders.js OWN)
  marchNow() { return this.marchOf(this.look.mode === 4, this.seeing(), !!this.look.own, this.sides === 2); }
  // (the one that tables will need which are still being made, a look's by its mode and whether its colours are its own: the browser
  // makes it meanwhile, engine.js askLook)
  begin(mode, apart, asym, own) { return this.marchOf(mode === 4, this.seeing(mode, apart), !!own, asym && mode !== 2 && mode !== 3); }
  marchOf(co, see, own, asym) {
    const k = 'march' + (co ? 'Co' : '') + (see ? 'See' : '') + (own ? 'Own' : '') + (asym ? 'Asym' : '');
    return this[k] || (this[k] = program(this.gl, FULLSCREEN_VS, marchFS(this.grid, { co, see, own, asym }), 'march' + (co ? ' co' : '') + (see ? ' see' : '') + (own ? ' own' : '') + (asym ? ' asym' : '')));
  }
  // the display pass's program, or the one that gathers the glow's source: the plain ones, or their variants with the stars' number
  // set (shaders.js STARS_N), made when first needed; and, while a cut shows a face that holds both sides of the midplane (the
  // one-sided wind's: faceU.sides), the display's variant that reads them (shaders.js ASYM), made when first needed too
  showNow(bloom = false) {
    const around = !!this.about, stars = around || this.opt.stars !== 1, asym = !bloom && !!this.cut.kind && !!this.faceU && this.faceU.sides === 2;
    if (!stars && !asym) return bloom ? this.bloomP : this.show;
    const k = (bloom ? 'bloom' : 'show') + (around ? 'Around' : stars ? 'Stars' : '') + (asym ? 'Asym' : '');
    return this[k] || (this[k] = program(this.gl, FULLSCREEN_VS, showFS(this.grid, { bloomSrc: bloom, stars, asym, around }), (bloom ? 'bloom' : 'show') + (around ? ' around' : stars ? ' stars' : '') + (asym ? ' asym' : '')));
  }

  // One more frame of the view `cam` (camera.js) into the average; or, with `rows`, so many more of its rows from the bottom (a band,
  // a draw of its own: the engine sends a dear frame so, see Engine.bandRows). True when the frame is done: then present() shows it.
  draw(cam, rows = 0) {
    const gl = this.gl, o = this.opt, W = this.mw, H = this.mh, lk = this.look, m = this.marchNow();
    const sc = this.sceneFor(cam);
    // (the colours the visitor chose: in the model look alone, as on the old page; none chosen, the look's own as they were)
    const mc = lk.mode || lk.own ? null : o.cols;
    const y0 = this.y, y1 = rows > 0 ? Math.min(H, y0 + rows) : H;
    if (this.n === 0) this.of.n = 0;
    gl.bindVertexArray(this.vao);
    if (sc.d > PAST) return this.drawPast(cam);
    // the disk map for this moment and view, at the first frame of a picture and whenever the clock has moved (the footprint of a
    // render pixel fades its fine detail: while the picture moves, of one of its own pixels, which its frames fill in turn)
    if ((this.n === 0 && y0 === 0) || this.dmapT !== (o.clock || 0) || this.dmapS !== (o.stir?.key || '')) {
      this.dmap.size(this.canvas.width);
      this.dmap.draw(cam, { pixA: 2 * cam.tanY / (this.live ? this.picSize()[1] : H), time: o.clock || 0, vao: this.vao, wakeX: o.waves || 0, stir: o.stir });
      this.dmapT = o.clock || 0; this.dmapS = o.stir?.key || '';
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.fbo);
    gl.viewport(0, 0, W, H);
    gl.useProgram(m.prog);
    bindTex(gl, 0, this.tab.body.tex, m.u.uTA);
    bindTex(gl, 1, this.tab.skin.tex, m.u.uTB);
    bindTex(gl, 2, this.tab.flow.tex, m.u.uTC);
    bindTex(gl, 3, this.dmap.tex, m.u.uDiskMap);
    bindTex(gl, 6, this.dmap.texZ, m.u.uDiskMapZ);
    gl.uniform1f(m.u.uZFrom, this.dmap.zFrom);
    bindTex(gl, 4, this.dmap.gapT.tex, m.u.uGapT);
    bindTex(gl, 5, (this.tab.vel || this.tab.body).tex, m.u.uTV);   // (the gas line's velocities; read in that look alone)
    gl.uniform2fv(m.u.uGapR, this.dmap.gapR);
    gl.uniform4fv(m.u.uNA, this.tab.body.norm);
    gl.uniform4fv(m.u.uNB, this.tab.skin.norm);
    gl.uniform4fv(m.u.uNC, this.tab.flow.norm);
    gl.uniform3fv(m.u.uCam, cam.pos);
    gl.uniformMatrix3fv(m.u.uBasis, false, cam.basis);
    gl.uniform2f(m.u.uTan, cam.tanX, cam.tanY);
    gl.uniform2fv(m.u.uAt, cam.at);
    // (i: the frame's place in the sequences of its jitters: its number in the average or, while the picture moves, one that runs on)
    const k = this.n + 1, i = this.live ? (this.tick = (this.tick + 1) % 1024) : this.n;
    if (y0 === 0) this.off = i ? [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5] : [0, 0];
    gl.uniform2f(m.u.uJit, this.off[0] * 2 / W, this.off[1] * 2 / H);
    // (the march's jitters: interleaved gradient noise across the pixels, rotated each frame along a golden-ratio sequence, so that a
    // pixel's frames sample its steps evenly and the residue of a few dozen frames is fine-grained noise, not the noise's pattern)
    gl.uniform2f(m.u.uSeed, (i * 0.6180339887) % 1, (i * 0.7548776662) % 1);
    gl.uniform1f(m.u.uRmax, lk.rmax ?? o.rmax);
    gl.uniform1i(m.u.uCoMode, o.co.mode === 'chan' ? 0 : 1);
    gl.uniform1f(m.u.uCoV, o.co.v);
    gl.uniform1f(m.u.uCoR, lk.reach ?? 1);
    gl.uniform1f(m.u.uCoDith, (CO_SPREAD[i % 16] + 0.5) / 16 - 0.5);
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
    // A visitor's gas colour takes precedence over the illustration's radial tint.
    if (lk.tint) gl.uniform2fv(m.u.uModelTint, mc?.disk ? [0, 0] : lk.tint);
    gl.uniform1f(m.u.uG, lk.g);
    gl.uniform1f(m.u.uOcc, sc.occ);
    gl.uniform1f(m.u.uWithin, sc.within);
    gl.uniform1f(m.u.uClear, sc.clear);
    this.jetUniforms(m, o.clock || 0);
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
    gl.uniform1f(m.u.uPx, cam.tanY / H);
    gl.uniform1f(m.u.uApart, this.live ? jetApart(cam) : 0);
    gl.uniform1f(m.u.uFocus, cam.d);
    gl.uniform1f(m.u.uFx, Math.min(o.fx, 1) * (lk.haze ?? 1));   // (the depth's haze: not in the millimetre look, as the old pebbles')
    gl.uniform1f(m.u.uDmK, o.map ?? 1);
    gl.uniform1f(m.u.uDmSpan, mapSpan());
    gl.uniform1f(m.u.uTwice, this.live ? 1 : 0);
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
    // the planets (the engine's planetU: their own disks, how much each shows, and the points from afar)
    const pu = this.planetU || { plV: new Float32Array(16), plG: new Float32Array(16), cpd: new Float32Array(48) };
    gl.uniform4fv(m.u['uPlV[0]'] || m.u.uPlV, pu.plV);
    gl.uniform4fv(m.u['uPlG[0]'] || m.u.uPlG, pu.plG);
    gl.uniform4fv(m.u['uCpd[0]'] || m.u.uCpd, pu.cpd);
    gl.uniform2f(m.u.uRes, W, H);
    gl.uniform1f(m.u.uPxCss, W / Math.max(this.canvas.width / (o.dpr || 1), 1));   // (the march's pixels a CSS pixel: a video's too)
    const [pa, pb] = this.cutPlanes();
    gl.uniform4fv(m.u.uCutA, pa);
    gl.uniform4fv(m.u.uCutB, pb);
    // (each frame a 1/k share of the average)
    if (this.n) {
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, 1 / k);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    } else gl.disable(gl.BLEND);
    // (a band: the frame's rows from y0 to y1; the frame's every band has its n, its jitters and its weight)
    const band = y0 > 0 || y1 < H;
    if (band) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, W, y1 - y0); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (band) gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    this.drawn = [y0, y1];
    if (y1 < H) { this.y = y1; return false; }
    this.y = 0;
    this.n = k;
    this.of = { n: this.live ? 0 : k, cam, clock: o.clock || 0 };
    this.drawAround(cam, k, i);
    return true;
  }
  // (a frame of what is seen from too far for the disk: nothing of it, all of the light behind it)
  drawPast(cam) {
    const gl = this.gl, k = this.n + 1, i = this.live ? (this.tick = (this.tick + 1) % 1024) : this.n;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.fbo);
    gl.viewport(0, 0, this.mw, this.mh);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    this.magVis = 0; this.off = [0, 0]; this.y = 0; this.n = k; this.drawn = [0, this.mh];
    this.of = { n: this.live ? 0 : k, cam, clock: this.opt.clock || 0 };
    this.drawAround(cam, k, i);
    return true;
  }
  // a frame of the cloud around the disk, at a fraction of the canvas's size (around.js): k its number in the average, i its place in the
  // jitters' sequences
  drawAround(cam, k, i) {
    const o = this.opt, s = this.aboutOf(cam);
    if (s && (s.share > 0 || s.stream > 0) && this.around.ready(s.kind)) {
      const c = this.canvas, q = this.live ? 0.25 + 0.15 / Math.max(1, o.dpr) : 0.3 + 0.35 / Math.max(1, o.dpr);
      this.around.march(cam, s, c.width * q, c.height * q, this.live ? 1 : k, (i * 0.6180339887) % 1, this.vao, { live: this.live, rOut: M.MODEL.R_OUT, clock: o.clock || 0, col: (o.cols && o.cols.stream) || undefined });
    }
  }

  // What of the surroundings the view shows (around.js shows), or null: in the model look, once the cloud has been made. opt.around: { kind,
  // stream, dist, loss }, null for none
  aboutOf(cam) {
    const o = this.opt.around, d = Math.hypot(...cam.pos), sun = o && sunAt(o.kind);
    const s = o && this.look && !this.look.mode && !this.look.own ? this.around.shows(o, d, M.MODEL.R_OUT, Math.hypot(...cam.pos.map((x, i) => x - sun[i]))) : null;
    if (!s) return null;
    const up = this.around.ready(o.kind) ? this.around.grown ?? 1 : 0;   // (grown: engine.js aroundStep)
    s.share *= up; s.hot *= up;
    s.world = this.world.ready ? ss(...SKY_FROM, d) : 0;
    return s.share > 0 || s.hot > 0 || s.stream > 0 || s.world > 0 ? s : null;
  }

  // the uniforms of a pixel's display value (shade in the display pass), for the display and for the glow's source
  shadeUniforms(s, cam, sc) {
    const gl = this.gl, o = this.opt, W = this.canvas.width, H = this.canvas.height;
    // (the average or the picture while it moves, or its convolution with the telescope's beam: beamPass)
    const src = this.beamed || this.source();
    give(gl, s, 'uCol', lightOf(src).tex);
    give(gl, s, 'uKept', src.tex[1].tex);
    gl.uniform1f(s.u.uBeamOn, this.beamed ? 1 : 0);
    gl.uniform2fv(s.u.uBeamUv, this.beamed ? this.beamUv : [1, 1]);
    gl.uniformMatrix3fv(s.u.uBasis, false, cam.basis);
    gl.uniform2f(s.u.uTan, cam.tanX, cam.tanY);
    gl.uniform2fv(s.u.uAt, cam.at);
    gl.uniform2f(s.u.uRes, W, H);
    gl.uniform1f(s.u.uExposure, this.exposed.on ? 0 : o.exposure);
    give(gl, s, 'uExposed', this.exposed.tex);
    if (this.about) {
      this.around.uniforms(s, this.about, UNIT);
      give(gl, s, 'uWorld', this.about.world > 0 && this.world.T ? this.world.T.tex[0].tex : null);
      gl.uniform1f(s.u.uWorldK, this.world.T ? this.about.world : 0);
    }
    // (from far out more stars are seen past the cloud)
    if (s.u.uStarsN) gl.uniform1f(s.u.uStarsN, o.stars * (this.about && !this.about.massive ? 1 + 2.6 * ss(3e4, 6e5, cam.d) : 1));   // (the number of the stars behind, in the variant for it: showNow)
    gl.uniform1f(s.u.uPix, 2 * cam.tanY / H);
    gl.uniform1f(s.u.uDpr, o.dpr ?? 1);   // (the canvas's pixels a CSS pixel: the stars behind, the cut face's lines)
    // (no stars behind in the millimetre look: the old round 22u; none through the telescope's beam, where each would be a beam wide)
    gl.uniform1f(s.u.uSky, this.beamed ? 0 : o.sky * (this.look.sky ?? 1));
    gl.uniform2f(s.u.uSkyTurn, Math.cos(o.turn || 0), Math.sin(o.turn || 0));   // (engine.js turnStep)
    // (the gas line: its map, the automatic range, moment 1's range for the inclination and the distance, coRange)
    gl.uniform1i(s.u.uCo, this.look.mode === 4 ? CO_MODES[o.co.mode] || 1 : 0);
    gl.uniform1f(s.u.uCoK, this.exposed.on ? 0 : o.co.k);
    gl.uniform1f(s.u.uCoRange, this.coRange(cam));
    gl.uniform3fv(s.u.uCam, cam.pos);
    const snow = snowLine(); gl.uniform3f(s.u.uIce, 0.95 * snow, 1.6 * snow, this.look.mode ? 0 : o.ice);
    gl.uniform1f(s.u.uStarR, o.starR);
    // the star on the screen; in the model look sized by the picture's shorter side (shaders.js starArt)
    const st = this.starOn(cam, sc), art = this.look.mode ? 0 : Math.min(W, H);
    gl.uniform2f(s.u.uStarArt, 0.0024 * art, 0.008 * art);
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
    const x = (v[0] * cam.right[0] + v[1] * cam.right[1] + v[2] * cam.right[2]) / z / cam.tanX + cam.at[0];
    const y = (v[0] * cam.up[0] + v[1] * cam.up[1] + v[2] * cam.up[2]) / z / cam.tanY + cam.at[1];
    const px = Math.atan(o.starR / Math.max(sc.d, 1e-9)) / (2 * cam.tanY / H);
    this.starOnScreen = { x: (x + 1) * 0.5 * W, y: (y + 1) * 0.5 * H, px, W, H };
    // (its halo, which grows with the resolved disk, gives way to the magnetosphere's surface and halo close up, as the old engine's
    // glow did: its profile was a fixed few pixels, none past the limb of a star this large)
    // (in an observed look its glow as the old LOOK_STAR has it, the star's disk, where the march resolves it, as it is)
    // (and, in an observed look, as bright as the star is: the old starL's lumBase, L9887; opt.lstar)
    const lstar = this.look.mode ? (o.lstar ?? 1) : 1;
    const I = STAR_COL.map((c) => c * o.starI * (this.look.star ?? 1) * lstar * sc.vis * (1 - (this.magVis || 0)) * (1 - ss(2e6, PAST, sc.d)));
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
  // of them at most: where the exposure is largest, the mid-infrared's (28 at 54 au from the star, L up to 7; 100 from 1200 au on, L
  // 3), a twentieth to a tenth of the least step the display shows, an 8-bit step of the stretch, 3.4e-4 of light.)
  beamPass(cam, sc) {
    const gl = this.gl, acc = this.source(), id = this.opt.beam && this.look ? LOOK_OF_MODE[this.look.mode || 0] : null;
    if (!id || !acc) {
      // (the targets given back while there is no beam to draw: the switch off, the model look)
      for (const T of this.beamL) if (T) { freeTarget(gl, T.d); freeTarget(gl, T.t); }
      this.beamL = [];
      return null;
    }
    const sig = beamAu(id, this.opt.beam) / FWHM_SIGMA * acc.h / (2 * cam.d * cam.tanY);   // (sigma in the average's texels at the point looked at)
    if (!(sig > 1 / 3)) return null;
    // (the level: at most where the picture is still 4 texels across)
    const L = Math.min(sig < 6 ? 0 : Math.floor(Math.log2(sig / 3)), Math.max(0, Math.floor(Math.log2(Math.min(acc.w, acc.h) / 4))));
    const sL = sig / 2 ** L, spread = L ? 0.25 * (1 - 4 ** -L) + 1 / 6 : 0, sg = Math.sqrt(Math.max(sL * sL - spread, 0.25));
    const level = (l) => {
      const w = Math.ceil(acc.w / 2 ** l), h = Math.ceil(acc.h / 2 ** l);
      let T = this.beamL[l];
      if (!T || T.w !== w || T.h !== h) {
        if (T) { freeTarget(gl, T.d); freeTarget(gl, T.t); }
        // (d: the level's halving, and the convolution's result; t: between the convolution's two passes)
        T = this.beamL[l] = { w, h, d: target(gl, w, h, [LIGHT(gl), LIGHT(gl)]), t: target(gl, w, h, [LIGHT(gl), LIGHT(gl)]) };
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
      bindTex(gl, 0, lightOf(src).tex, p.u.uSrc0);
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
  // then y; left in bloomA. Its alpha carries the picture's luminance as the tone curves leave it (tone: their strength), which is
  // then blurred at a sixteenth, twice each way, to a sigma of WIDE of the height for the finish's local contrast; left in wideA.
  bloom(cam, sc, tone) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, bw = Math.max(1, Math.ceil(W / 4)), bh = Math.max(1, Math.ceil(H / 4));
    if (!this.bloomA || this.bloomA.w !== bw || this.bloomA.h !== bh) {
      freeTarget(gl, this.bloomA); freeTarget(gl, this.bloomB);
      this.bloomA = target(gl, bw, bh, [LIGHT(gl)]); this.bloomB = target(gl, bw, bh, [LIGHT(gl)]);
    }
    gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    const bp = this.showNow(true);
    gl.useProgram(bp.prog);
    this.shadeUniforms(bp, cam, sc);
    gl.uniform1f(bp.u.uTone, tone);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const b = this.blurP, step = Math.max(1, 0.015 * bh / 4);
    gl.useProgram(b.prog);
    const blur = (src, dst, dx, dy) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.uniform2f(b.u.uTexel, 1 / dst.w, 1 / dst.h);
      bindTex(gl, 3, src.tex[0].tex, b.u.uSrc);
      gl.uniform2f(b.u.uDir, dx, dy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    blur(this.bloomA, this.bloomB, step / bw, 0);
    blur(this.bloomB, this.bloomA, 0, step / bh);
    const ww = Math.max(1, Math.ceil(W / 16)), wh = Math.max(1, Math.ceil(H / 16));
    if (!this.wideA || this.wideA.w !== ww || this.wideA.h !== wh) {
      freeTarget(gl, this.wideA); freeTarget(gl, this.wideB);
      this.wideA = target(gl, ww, wh, [LIGHT(gl)]); this.wideB = target(gl, ww, wh, [LIGHT(gl)]);
    }
    // (the taps' own sigma is 1.69 of their spacing)
    const wide = WIDE / (1.69 * Math.SQRT2), wx = wide * bh / bw;
    blur(this.bloomA, this.wideB, wx, 0);
    blur(this.wideB, this.wideA, 0, wide);
    blur(this.wideA, this.wideB, wx, 0);
    blur(this.wideB, this.wideA, 0, wide);
    bindTex(gl, 3, null);
  }

  // what the display reads: the average, or the picture while it moves
  source() { return this.picOn ? this.pic : this.acc; }

  // the average so far, or the picture while it moves, onto the canvas
  present(cam, sc = this.sceneFor(cam)) {
    const gl = this.gl, o = this.opt, W = this.canvas.width, H = this.canvas.height;
    this.about = this.aboutOf(cam);
    if (this.about) {
      if (this.about.world > 0) this.world.draw(cam, this.about.kind, W, H, { dpr: o.dpr || 1, stars: o.sky > 0 });
      this.around.layer(cam, this.about, W, H, { dpr: o.dpr || 1 });
    }
    const s = this.showNow();
    gl.bindVertexArray(this.vao);
    this.beamed = this.beamPass(cam, sc);
    // (the look's share of the finish: all of it in the model look, 0.6 in the continuum's, none in the gas line's maps, whose colours
    // the key explains)
    const fin = this.look ? this.look.finish ?? 1 : 1, glow = o.fx > 1 && fin > 0, tone = 0.5 * Math.min(o.fx, 1) * fin, k2 = glow ? Math.min(o.fx - 1, 1) * fin : 0;
    if (glow) this.bloom(cam, sc, tone);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(s.prog);
    this.shadeUniforms(s, cam, sc);
    // the finish (the old engine's: its TONE 0.5 from the finish's first level, its BLOOM.K 0.25 at the second; and at the second the
    // local contrast)
    if (glow) { give(gl, s, 'uBloom', this.bloomA.tex[0].tex); give(gl, s, 'uWide', this.wideA.tex[0].tex); gl.uniform2f(s.u.uBloomSize, this.bloomA.w, this.bloomA.h); }
    gl.uniform1f(s.u.uBloomK, 0.25 * k2);
    gl.uniform1f(s.u.uLocal, LOCAL * k2);
    gl.uniform1f(s.u.uTone, tone);
    // the cut's face
    // (its quantity, 0 for the cut alone: nothing painted, the model as it is cut; each plane's share painted for this eye; the
    // painted face's opacity, its see-through: opt.faceA)
    const [pa, pb] = this.cutPlanes(), q = this.cut.kind && this.faceT ? CUT_QS[this.cut.q] ?? 1 : 0;
    gl.uniform4fv(s.u.uCutA, pa);
    gl.uniform4fv(s.u.uCutB, pb);
    gl.uniform1i(s.u.uCutQ, q);
    gl.uniform2fv(s.u.uCutK, this.cutPaint(cam));
    gl.uniform1f(s.u.uFaceA, o.faceA ?? FACE_OPACITY);
    gl.uniform1f(s.u.uFaceR, o.faceR ?? faceReach(this.faceU?.rc));
    if (this.faceT) {
      give(gl, s, 'uFace', this.faceT.tex);
      give(gl, s, 'uLay', this.layT.tex);
      give(gl, s, 'uFlux', this.fluxT.tex);
      give(gl, s, 'uMid', this.midT.tex);
      give(gl, s, 'uIon', this.ionT.tex); give(gl, s, 'uMhd', this.mhdT.tex); gl.uniform4fv(s.u.uMhdK, o.slip || [1, 1, 1, 1]); gl.uniform1f(s.u.uVeil, o.veil ?? 1);
      gl.uniform1f(s.u.uHeat, this.faceU.heat);
      gl.uniform2fv(s.u.uFieldR, this.faceU.fieldR);
      gl.uniform1f(s.u.uSnow, this.faceU.snow.r);
      gl.uniform3fv(s.u.uLayR, this.faceU.radii);
      if (s.u.uLayLow) gl.uniform1f(s.u.uLayLow, this.faceU.low);   // (the lower side's, in the variant for the one-sided wind)
      gl.uniform3fv(s.u.uCrest, this.faceU.crest);
      gl.uniform1f(s.u.uEnvRc, this.faceU.rc);   // (the envelope's cavity: Ulrich's r_c, the disk's radius, of the face's model)
      gl.uniform1f(s.u.uEnvOn, this.faceU.env);   // (and whether the disk has an envelope)
      gl.uniform1f(s.u.uPebSpan, +pebSpan(this.faceU.rc).toFixed(6));
    }
    gl.uniform1f(s.u.uJetF, o.show[3] > 0 && o.jet > 0 ? 1 : 0);
    gl.uniform1f(s.u.uLinesF, this.look && this.look.own ? 0 : o.flines ?? 1);   // (own: a look without the field lines, looks/ion.js)
    gl.uniform1f(s.u.uTime, o.clock || 0);
    gl.uniform1f(s.u.uAnnF, o.annot ?? 1);
    gl.uniform1f(s.u.uPebF, o.see[1]);
    gl.uniform1f(s.u.uMagF, this.magVis || 0);
    gl.uniform3fv(s.u.uMagAxisF, this.magAxis || [0, 0, 1]);
    gl.uniform3fv(s.u.uMagE1F, this.magE1 || [1, 0, 0]);
    const mp = this.maps[this.cut.q === 'rho' ? 'rho' : 'T'];
    give(gl, s, 'uMap', mp.tex);
    gl.uniform2f(s.u.uMapRange, mp.m.lo, mp.m.hi);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.over > 0 && this.kept) this.layKept(cam);
    this.presented = true;
  }

  // The picture as it is shown now, kept to lie over the ones after a change of what it shows, `over` of it (engine.js keepShown); and
  // given back
  keep(cam) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
    this.present(cam);
    this.letGo();
    this.kept = { ...texture(gl, { w, h, internal: gl.RGB8, format: gl.RGB, type: gl.UNSIGNED_BYTE }), cam };
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  letGo() { if (this.kept) this.gl.deleteTexture(this.kept.tex); this.kept = null; this.over = 0; }
  layKept(cam) {
    const gl = this.gl, p = this.keptP, was = this.kept.cam, same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
    gl.useProgram(p.prog);
    bindTex(gl, 0, this.kept.tex, p.u.uWas);
    gl.uniform1f(p.u.uA, this.over);
    gl.uniform1f(p.u.uMoved, same(cam.pos, was.pos) && same([...cam.basis], [...was.basis]) && same([cam.tanX, cam.tanY, ...cam.at], [was.tanX, was.tanY, ...was.at]) ? 0 : 1);
    gl.uniform1f(p.u.uFocus, was.d);
    gl.uniform1f(p.u.uFlat, Math.min(-cam.fwd[2] * Math.sign(cam.pos[2]), -was.fwd[2] * Math.sign(cam.pos[2])) > 0.24 && cam.pos[2] * was.pos[2] > 0 ? 1 : 0);
    this.eyes(p, cam, was);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    bindTex(gl, 0, null);
  }
  // the eye now and before, for a picture carried along (LIVE_FS, KEPT_FS)
  eyes(p, cam, was) {
    const gl = this.gl;
    gl.uniformMatrix3fv(p.u.uBasis, false, cam.basis);
    gl.uniformMatrix3fv(p.u.uBasis0, false, was.basis);
    gl.uniform2f(p.u.uTan, cam.tanX, cam.tanY);
    gl.uniform2f(p.u.uTan0, was.tanX, was.tanY);
    gl.uniform2fv(p.u.uAt, cam.at);
    gl.uniform2fv(p.u.uAt0, was.at);
    gl.uniform3fv(p.u.uCam, cam.pos);
    gl.uniform3fv(p.u.uCam0, was.pos);
  }

  // moment 1's colours span +-coRange km/s (the old coRange): 12 for a disk seen from the side, less with the height of the eye, and
  // more with the gas's orbital speed as the eye comes nearer than 30 au. (The old let it only double, which left both sides of the
  // disk one flat blue and one flat red from within 3 au.) Off the star the speed there counts, as from 3.5 times its distance.
  coRange(cam) {
    const f = cam.fwd[2], R = Math.hypot(...cam.pos.map((x, i) => x + cam.d * cam.fwd[i]));
    return Math.max(2, 12 * Math.sqrt(Math.max(0, 1 - f * f))) * Math.max(1, Math.sqrt(30 / Math.max(Math.hypot(cam.d, 3.5 * R), 1e-6)));
  }

  // The automatic exposure's meter: the average so far, reduced to a few hundred blocks and read back without waiting for the GPU.
  // In the gas line's look, its map at some 23 000 samples (coBlocks).
  meter() {
    if (!this.acc || this.meterQ) return false;
    const gl = this.gl, co = this.look && this.look.mode === 4 ? this.opt.co.mode : null;
    const { w, h, fbo } = co ? this.coBlocks() : this.meterBlocks(this.acc), buf = this.meterBuf || (this.meterBuf = gl.createBuffer());
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.meterQ = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), buf, w, h, co };
    gl.flush();
    return true;
  }
  // the blocks themselves, drawn from the picture pic
  meterBlocks(pic) {
    const gl = this.gl;
    // (blocks of a 48th of the picture's longer side: a phone held upright measures patches of the size that a wide stage does, and
    // not the thin bright core of a distant disk alone, which left all about it dark)
    const k = 48 / Math.max(pic.w, pic.h), w = Math.max(8, Math.round(k * pic.w)), h = Math.max(8, Math.round(k * pic.h));
    if (!this.meterT || this.meterT.w !== w || this.meterT.h !== h) {
      freeTarget(gl, this.meterT);
      this.meterT = target(gl, w, h, METER(gl));
    }
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.meterT.fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.meterP.prog);
    bindTex(gl, 0, lightOf(pic).tex, this.meterP.u.uCol);
    gl.uniform2f(this.meterP.u.uCell, 1 / w, 1 / h);
    const st = this.starOnScreen;
    if (st) gl.uniform4f(this.meterP.u.uStarUv, st.x / st.W, st.y / st.H, 1.08 * st.px / st.W + 0.5 / w, 1.08 * st.px / st.H + 0.5 / h);
    else gl.uniform4f(this.meterP.u.uStarUv, -9, -9, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.meterT;
  }

  // the gas line's map at the meter's samples, four a texel, 192 x 120 of them on a stage of 16 : 10 and as many on any other
  coBlocks() {
    const gl = this.gl, src = this.source(), cell = 2 * Math.sqrt(src.w * src.h / 23040);
    const w = Math.max(8, Math.round(src.w / cell)), h = Math.max(8, Math.round(src.h / cell));
    if (!this.coMeterT || this.coMeterT.w !== w || this.coMeterT.h !== h) {
      freeTarget(gl, this.coMeterT);
      this.coMeterT = target(gl, w, h, METER(gl));
    }
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.coMeterT.fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.coMeterP.prog);
    // (the maps as they are shown: through the telescope's beam, where it is on, its last convolution, present)
    bindTex(gl, 0, lightOf(this.beamed || src).tex, this.coMeterP.u.uCol);
    gl.uniform2fv(this.coMeterP.u.uBeamUv, this.beamed ? this.beamUv : [1, 1]);
    gl.uniform2f(this.coMeterP.u.uCell, 1 / w, 1 / h);
    gl.uniform1f(this.coMeterP.u.uCoScale, this.opt.co.mode === 'm0' ? 100 / 730 : 1 / 220);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.coMeterT;
  }

  // the meter's reading when it has arrived: the blocks' log2 luminance (or, in the gas line's look, the samples' values over the
  // base, 0 below 2^-8 of it, with co: the map they were taken in), or null
  meterRead() {
    const gl = this.gl, m = this.meterQ;
    if (!m) return null;
    const st = gl.clientWaitSync(m.fence, 0, 0);
    if (st === gl.WAIT_FAILED) { this.dropMeter(); return false; }
    if (st !== gl.ALREADY_SIGNALED && st !== gl.CONDITION_SATISFIED) return null;
    gl.deleteSync(m.fence);
    this.meterQ = null;
    const px = new Uint8Array(m.w * m.h * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, m.buf);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (m.co) {
      const out = new Float32Array(px.length);
      for (let i = 0; i < out.length; i++) out[i] = px[i] > 0 ? Math.pow(2, px[i] / 255 * 16 - 8) : 0;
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
