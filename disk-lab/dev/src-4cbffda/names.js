// The names in the picture: where each stands (at, a function of the view), what ties it to what it names (mark: layout.js; a
// region's name has none), over which distances of the eye it helps (range), whether the picture has it at all (shown), and the place
// whose words speak of it, where a click on it leads (to: ui.js nameAt). The page (ui.js updateLabels) and the saved pictures and
// videos (lettering.js) place them in this order, the first where two meet, and fade each with the gas between it and the eye
// (engine.js seen).

import { DISK_OFF } from './layout.js';
import { ionAt } from './engine/face.js';
import { RING } from './engine/lines.js';
import { PC, MASSIVE_U, STREAMERS, AROUND_DEF, mainAt, onLane, frontOf, frontApart, hasEnvelope } from './engine/surroundings.js';
import { NEAR, ARMS, LOCAL, KPC, sunAt, centreAt, toDisk, fromSolar, today } from './engine/where.js';

const RAD = Math.PI / 180;
const on = (R, az, z = 0) => [R * Math.cos(az * RAD), R * Math.sin(az * RAD), z];

// How strongly a name is drawn for the share of the light of its place that reaches the eye: none where next to nothing does, and in
// full from a little under a half on (the snow line through the gas of its own place: 0.50 to 0.53, where the name is the subject)
export const nameShown = (seen) => Math.min(1, Math.max(0, (seen - 0.15) / 0.3));

export function names(e, app) {
  // The azimuth (degrees) at which a ring is named: on its side nearest the eye or, with a part cut away, on the face that the eye
  // sees best (renderer.js cutPlanes: each face of the quarter lies along the other plane's normal), where the ring meets it: on the
  // half's face to the right or, on a narrow stage, whose scale stands there, to the left.
  const side = (v) => {
    const { kind } = e.r.cut;
    if (!kind) return v.az;
    const [a, b] = e.r.cutPlanes().map((n) => Math.atan2(n[1], n[0]) / RAD);
    if (kind === 'half') return a + (e.aspect < 0.8 ? -90 : 90);
    const paint = e.r.cutPaint(e.camera(v));
    return paint[0] >= paint[1] ? b : a;
  };
  // half the picture's width in au at the point looked at, and half its height where that is less
  const wide = (v) => Math.tan(e.fov * RAD / 2) * v.d * e.aspect, span = (v) => wide(v) * Math.min(1, 1 / e.aspect);
  const mode = () => (e.r.look && e.r.look.mode) || 0;   // (0 the model look, 1 visible light, 2 mid-infrared, 3 millimetre, 4 the gas line)
  const planet = (i) => { const q = e.model.planets[i]; return q ? e.model.planetPosOf(q, e.r.opt.clock || 0) : [10, 0, 0]; };

  // How far a name stands out from a planet along each axis (CSS px) to clear the planet's own disk, an ellipse on the screen: its
  // extent at 45 degrees, for the angle at which the eye sees it
  const small = (i) => {
    const q = e.model.planets[i], cam = e.camera(), P = planet(i), v = P.map((x, k) => cam.pos[k] - x), far = Math.hypot(...v);
    if (!q) return 0;
    const r = e.model.cpdState(q).rOut / (far * cam.tanY) * 0.5 * e.size.css.h, s = Math.abs(v[2]) / far;
    return DISK_OFF * r * s / Math.sqrt((1 + s * s) / 2);
  };

  // the planets shown for which has(p) holds; the one of them looked at, if any; and a point at the radius R beside it, along its orbit
  // toward the eye by s of the eye's distance (or away from it: s < 0)
  const planets = (has) => e.model.planets.map((p, i) => ({ p, i })).filter(({ p }) => p.on && p.amp > 0 && has(p));
  const lookedAt = (list, v) => list.find(({ p, i }) => { const P = planet(i); return Math.hypot(P[0] - v.tx, P[1] - v.ty, P[2] - v.tz) < 0.5 * p.a; });
  const beside = (i, R, s, v) => { const P = planet(i), az = Math.atan2(P[1], P[0]) / RAD; return on(R, az + Math.sign(Math.sin((v.az - az) * RAD)) * s * v.d / R / RAD); };
  // of several rings, each named at the point at(R), the point of the outermost that the picture holds across; or of the outermost
  // whose point it holds; or of the outermost
  const outermost = (radii, at, v) => {
    const cam = e.camera(v), { w, h } = e.size.css, all = radii.sort((a, b) => b - a);
    const holds = (P) => { const q = e.project(P, cam); return q.front && q.x > 0 && q.x < w && q.y > 0 && q.y < h; };
    return at(all.find((R) => holds(at(R)) && holds(on(R, v.az - 90))) ?? all.find((R) => holds(at(R))) ?? all[0]);
  };

  // The gap: of the planet looked at, along its orbit toward the eye; else of the outermost in sight that clears half its gas, on the
  // side nearest the eye and a little above the midplane, as the light the eye sees there comes from (the millimetre's from the
  // midplane, and what an eye in the gas sees: the lane between the pebbles' rings, which closes to one that looks along it). Whether
  // a planet has one, and a ring of pebbles outside it, is asked of the model, as the places' words ask it (model/disk.js gapOpen, ringLies);
  // in the millimetre, whose gap is the lane in the pebbles, only where there are pebbles to show it (laneOpen)
  const gapped = () => planets(mode() === 3 ? e.model.laneOpen : e.model.gapOpen);
  const gapAt = (v) => {
    const all = gapped(), near = lookedAt(all, v);
    if (near) return beside(near.i, near.p.a, 0.1, v);
    return outermost(all.map(({ p }) => p.a), (a) => on(a, side(v), e.r.cut.kind || mode() > 1 ? 0 : 0.2 * a * (1 - e.r.sceneFor(e.camera(v)).within)), v);
  };
  const open = (v) => {
    const { pos } = e.camera(v), P = gapAt(v), s = Math.abs(pos[2] - P[2]) / Math.hypot(...P.map((x, k) => pos[k] - x));
    return e.r.cut.kind ? 1 : Math.min(1, Math.max(0, 25 * s - 0.6));
  };

  // The ring of the pebbles that pile up outside a gap, at the pressure maximum there (the model's trap: only a planet above the
  // pebble isolation mass makes one, where the pebbles reach), in the looks that show the pebbles at the midplane: beyond the planet
  // looked at; else on its far left, clear of the scale, the jet and the words
  const ringed = () => planets(e.model.ringLies);
  const ringAt = (v) => {
    const all = ringed(), near = lookedAt(all, v);
    if (near) return beside(near.i, near.p.trap.R, e.aspect < 0.8 ? -0.38 : -0.44, v);
    return outermost(all.map(({ p }) => p.trap.R), (R) => on(R, v.az - 135), v);
  };
  const pebbles = () => e.lookId !== 'ion' && (mode() === 3 || (mode() === 0 && e.r.opt.see[1] > 0.3));

  // The isotherm of water's sublimation on the temperature's face (engine/face.js: the branch of it that stands on the midplane, snow.path):
  // near the star on the part that stands there, farther out on the part under the lit surface, at half the picture's reach
  const isotherm = () => !!(e.r.cut.kind && e.face && e.faceQ() === 1 && e.face.snow.path.length);
  const iceAt = (v) => {
    if (!isotherm()) return on(app.numbers().snowR, side(v));
    // (stand: how high the branch goes up over its foot; top: the highest it is there, under the lit surface, just below which the gas is a little colder than 160 K: between the two the
    // line runs in toward the star and back out, some 0.1 au by default)
    const { path } = e.face.snow, r = path[0]; let stand = 0, top = 0, end = r;
    for (let i = 0, up = true; i < path.length; i += 2) { end = Math.max(end, path[i]); if (Math.abs(path[i] / r - 1) > 0.02) up = false; else { top = Math.max(top, path[i + 1]); if (up) stand = path[i + 1]; } }
    // (f: from below 1, 0.6 of the way up the standing part; to its end at 1.5, and to the surface over it at 1.6; along that from there)
    const f = 0.5 * span(v) / r, part = (a, b) => Math.min(Math.max((f - a) / (b - a), 0), 1), z = stand * (0.6 + 0.4 * part(1, 1.5)), R = Math.min(r * f / 1.6, 0.9 * end, 1.1 * e.model.MODEL.R_OUT); let high = 0, k = 0;
    if (f >= 1.6) for (let i = 2; i < path.length; i += 2) { const a = path[i - 2], b = path[i]; if ((a <= R) !== (b <= R)) high = Math.max(high, path[i - 1] + (path[i + 1] - path[i - 1]) * (R - a) / (b - a)); }
    if (high) return on(R, side(v), high);
    while (path[k + 1] < z) k += 2;
    return on(path[k], side(v), z + (top - stand) * part(1.5, 1.6));
  };

  // What ionizes the gas (model/ionize.js), on the face painted by it: each source where its region is the widest in the picture, of ten
  // radii across it: { fuv, x, cr, slr, heat }, each its place [R, z] (au) and how high the region is there (CSS px); found once for a
  // picture's scale
  const ionized = () => !!(e.r.cut.kind && e.face && e.faceQ() === 4);
  let ionMemo = null;
  const sources = (v) => {
    const s = span(v), px = e.size.css.w / (2 * wide(v));
    if (ionMemo && ionMemo.face === e.face && ionMemo.s === s && ionMemo.px === px) return ionMemo.at;
    const at = {};
    for (let i = 0; i < 10; i++) {
      const R = s * (0.12 + 0.075 * i), H = e.model.M.Hof(R), dz = 0.1 * H;
      if (R < 1.3 * e.model.MODEL.R_IN || R > 1.1 * e.model.MODEL.R_OUT) continue;
      for (let j = 0, from = 0, lead = null; j <= 60; j++) {
        const now = j < 60 ? ionAt(e.face, e.grid, R, (j + 0.5) * dz).lead : null;
        if (now === lead) continue;
        // (a region that ends: at the midplane it goes on as far below; the FUV's has no top, and its name keeps to its foot)
        const lo = from * dz, hi = lead === 'fuv' ? Math.min(j * dz, lo + 2 * H) : j * dz, high = (from ? hi - lo : 2 * hi) * px;
        if (lead && high > 1.05 * (at[lead]?.high || 0)) at[lead] = { R, z: from ? 0.5 * (lo + hi) : 0, high };
        from = j; lead = now;
      }
    }
    ionMemo = { face: e.face, s, px, at };
    return at;
  };
  const source = (k) => ({ id: k, at: (v) => { const p = ionized() && sources(v)[k]; return p ? on(p.R, side(v), p.z) : [0, 0, 0]; }, range: [0.3, 220], dx: 0, dy: 0,
    shown: (v) => ionized() && (sources(v)[k]?.high || 0) > 15 });

  // Next to the star, in the looks that draw its magnetosphere: the disk's inner edge, held off by the star's field; and the gas that
  // falls from it, on the curtain to the left of the star (shaders.js magEm: along the tilted dipole's lines, the north one's middle at
  // the azimuth the star has turned to and the south one's opposite), a little above the star
  const nearStar = () => (e.r.magVis || 0) > 0.5 && mode() <= 1;
  const falling = (v) => {
    const { RT, DL } = e.model.MAG, th = 32 * RAD, r = RT * (1 + 0.5 * DL) * Math.sin(th) ** 2;
    const P = e.r.magAxis.map((x, k) => r * (Math.cos(th) * x + Math.sin(th) * e.r.magE1[k])), y = P[1] * Math.cos(v.az * RAD) - P[0] * Math.sin(v.az * RAD);
    return { P: y < 0 ? P : P.map((x) => -x), clear: Math.abs(y) / r };
  };

  // What lies around the disk (engine/around.js), in the model look alone: { kind, cloud, stream, dist, loss }, or null
  const about = () => (e.lookId === 'model' && e.r.opt.around) || null, inCloud = () => { const o = about(); return !!o && o.kind === 'cloud' && o.cloud; }, inFlow = () => { const o = about(); return !!o && o.kind === 'cloud' && o.stream; };
  const byHot = () => about()?.kind === 'massive', along = (u, R) => u.map((x) => x * R);
  const enveloped = () => hasEnvelope(e.r.opt.env, e.r.opt.around);   // (in every look)
  // (a place in the picture's own plane through the star, x to the right and y up, in halves of the picture's width and height)
  const at2 = (v, x, y) => { const cam = e.camera(v), a = x * wide(v), b = y * wide(v) / e.aspect; return cam.right.map((r, k) => r * a + cam.up[k] * b); };

  // Beyond the disk's cloud (engine/where.js), in the model look: the Sun's place and what is about it, the Galaxy's parts. home: whether the
  // eye looks at the disk's own cloud, sunny: at the Solar System
  const far = () => !!about(), kindOf = () => (byHot() ? 'massive' : 'cloud'), offSun = (v) => { const S = sunAt(kindOf()); return Math.hypot(v.tx - S[0], v.ty - S[1], v.tz - S[2]); };
  const sunny = (v) => far() && offSun(v) < 0.5 * v.d + 1, home = (v) => Math.hypot(v.tx, v.ty, v.tz) < 0.5 * v.d;
  const bySun = (p) => sunAt(kindOf()).map((x, k) => x + p[k]), skyRange = { mercury: 22, venus: 22, earth: 26, mars: 24, jupiter: 45, saturn: 32, uranus: 22, neptune: 18 };

  return [
    // (the Solar System's place: from out in the disk's cloud to the whole Galaxy; from near, the Sun and the planets)
    { id: 'sun', to: 'solar', at: () => sunAt(kindOf()), range: (v) => [offSun(v) < 0.3 * v.d ? 6e3 : 1e6, 4e10], dx: 16, dy: -16, mark: 'dot', shown: far },
    { id: 'sol', at: () => sunAt(kindOf()), range: [0.05, 700], dx: 14, dy: 12, mark: 'line', shown: sunny },
    ...today.map(({ id, a, pos }) => ({ id, at: () => bySun(fromSolar(pos)), range: [1.1 * a, skyRange[id] * a], dx: 10, dy: -10, mark: 'line', shown: sunny })),
    // (beside the star's disk once it is resolved, at its upper right)
    { id: 'star', to: 'star', at: () => [0, 0, 0], range: [0.03, 140], dx: 14, dy: -12, mark: 'line', off: () => { const st = e.r.starOnScreen; return st ? DISK_OFF * st.px * e.size.css.w / st.W : 0; } },
    // (the planets, one name each, clear of their own disks: these are drawn through the gas's body, at the soft opacity in the model
    // look, and their names fade as they do; numbered where the picture holds more than one: ui.js planetNames. near: the range's low end for
    // a planet looked at, as at the planet's place (1.6 au from its Jupiter at 3 au): 2.5 keeps the names of planets behind a close view
    // away. Where the picture has it: the model's planet, which follows the state's once the worker has made it again)
    ...[0, 1, 2, 3].map((i) => ({ id: 'planet', i, to: 'planet', at: () => planet(i), range: [2.5, 160], near: 0.3, dx: 14, dy: -12, mark: 'line', body: true, off: () => small(i) })),
    // (on a face painted by its regions: in the dead zone, above the pebbles along the midplane; before the snow line, whose name has
    // more places to go to and had taken this one's in the tall still, and high enough to leave it one there. From near halfway, by the
    // logarithm, from the dead zone's inner end to the snow line: that end is the hot, turbulent zone's, or the dust's where it has none)
    { id: 'dead', to: 'deadzone', at: (v) => { const R = Math.min(Math.max(0.55 * span(v), Math.sqrt(Math.max(e.model.NONIDEAL.R_HOT, e.model.MODEL.R_IN) * app.numbers().snowR)), 4); return on(R, side(v), 0.066 * R); }, range: [1.2, 26], dx: 0, dy: 0, shown: () => !!e.r.cut.kind && e.r.cut.q === 'layers' },
    // (the midplane's rings: the model look draws the gas's body half seen through and shows them in it, as it shows the planets)
    // (the snow line: seen from above, on the ring drawn for it (engine/lines.js ring), and on a cut painted by its density or its regions
    // where the pebbles along the midplane turn from rock to ice; on the temperature's face on the isotherm at which water sublimates,
    // which rises there and runs outward under the lit surface: the owner, 2026-12-24)
    { id: 'snow', to: 'snow', at: (v) => on(app.numbers().snowR, side(v)), range: RING.RANGE, dx: 14, dy: 14, mark: 'dot', body: true, shown: () => !isotherm() && !ionized() && e.lookId !== 'ion' },
    ...['x', 'cr', 'slr', 'heat', 'fuv'].map(source),
    { id: 'ice', to: 'snow', at: iceAt, range: [0.8, 150], dx: 14, dy: -14, mark: 'dot', shown: isotherm },
    { id: 'rim', at: (v) => on(e.model.MODEL.R_IN, side(v)), range: [0.1, 1.2], dx: 14, dy: 14, mark: 'dot', body: true },
    // (faded where the star, as it turns, brings one curtain before it and the other to the left)
    { id: 'acc', to: 'star', at: (v) => falling(v).P, range: [0.06, 0.8], dx: 14, dy: 12, left: true, mark: 'line', needs: 'gas', shown: nearStar, dim: (v) => Math.min(1, Math.max(0, 4 * falling(v).clear - 0.4)) },
    { id: 'edge', to: 'star', at: (v) => on(e.model.MAG.RT, e.r.cut.kind ? side(v) : v.az + 40), range: [0.08, 0.8], dx: 14, dy: -14, left: true, mark: 'dot', needs: 'gas', shown: nearStar },
    { id: 'gap', to: 'planet', at: gapAt, range: (v) => { const a = Math.hypot(...gapAt(v)); return [0.3 * a, 12 * a]; }, dx: 0, dy: 0, body: true, dim: open, shown: () => mode() <= 3 && gapped().length > 0 },
    // (the name inside the ring, in the gap's dark lane)
    { id: 'ring', to: 'mm', at: ringAt, range: (v) => { const R = Math.hypot(...ringAt(v)); return [(lookedAt(ringed(), v) ? 0.3 : 0.8) * R, 9 * R]; }, dx: 14, dy: 14, mark: 'dot', body: true, shown: () => !e.r.cut.kind && pebbles() && ringed().length > 0 },
    // (the jet, the wind, the envelope and its cavity: named in the looks that draw them)
    { id: 'jet', to: 'wind', at: (v) => [0, 0, Math.min(Math.max(0.12 * v.d, Math.min(0.6, 0.2 * v.d)), 160)], range: () => [1.4, byHot() ? 500 : 900], dx: 22, dy: 0, mark: 'line', needs: 'jet' },
    { id: 'wind', to: 'wind', at: (v) => { const R = Math.min(0.6 * span(v), 26); return on(R, v.az + 90, R); }, range: [30, 150], dx: 0, dy: 0, needs: 'wind' },
    // (from afar: the disk, small at the centre, by the outer end of its lit surface; the envelope outside the walls that the star
    // lights, on the side away from the scale and within the stage on any shape of it; the cavity between them, clear of the jet)
    { id: 'disk', to: 'whole', at: (v) => { const R = Math.min(1.4 * e.model.MODEL.R_OUT, 0.6 * wide(v)); return on(R, v.az + 90, 0.25 * R); }, range: [220, 7e8], dx: 14, dy: 12, mark: 'line', shown: (v) => home(v) || v.d > 1e5 },
    { id: 'env', to: 'afar', at: (v) => { const R = Math.min(Math.max(0.62 * wide(v), 1.2 * e.model.MODEL.R_OUT), 400); return on(R, v.az - 90, 0.25 * R); }, range: [220, 1600], dx: 0, dy: 0, needs: 'env', shown: enveloped },
    { id: 'cavity', to: 'afar', at: (v) => on(0.05 * v.d, v.az + 90, 0.2 * v.d), range: [220, 1600], dx: 0, dy: 0, needs: 'env', shown: enveloped },
    // (farther out: the streamer on its lane, the core around the disk, the filament it lies on and the cloud; by a massive star the front of
    // the gas that leaves the disk, the star and the ionized gas about it)
    { id: 'stream', to: 'core', at: (v) => onLane(STREAMERS[0], e.model.MODEL.R_OUT * STREAMERS[0].land, Math.min(0.62 * span(v), 7500)), range: [900, 4e4], dx: 14, dy: 14, mark: 'dot', shown: inFlow },
    { id: 'core', to: 'core', at: (v) => at2(v, 0.45, 0.5), range: [7e3, 6e4], dx: 0, dy: 0, shown: (v) => inCloud() && home(v) },
    { id: 'fil', to: 'cloud', at: (v) => along(mainAt(-Math.min(0.55 * span(v) / PC, 1.6)), PC), range: [1.6e5, 6e6], dx: 14, dy: 14, mark: 'dot', shown: inCloud },
    { id: 'cloud', to: 'cloud', at: (v) => at2(v, -0.4, -0.5), range: [6e5, 2.4e7], dx: 0, dy: 0, shown: (v) => inCloud() && home(v) },
    { id: 'front', to: 'proplyd', at: () => { const o = about() || AROUND_DEF; return along(MASSIVE_U, frontOf(o.dist, o.loss)); }, range: () => { const o = about() || AROUND_DEF, R = frontOf(o.dist, o.loss); return [2 * R, 60 * R]; }, dx: 14, dy: -14, mark: 'dot', shown: byHot, dim: () => frontApart(about(), e.model.MODEL.R_OUT) },
    { id: 'hot', to: 'proplyd', at: () => along(MASSIVE_U, (about() || AROUND_DEF).dist * PC), range: [100, 1.5e6], dx: 16, dy: -14, mark: 'line', shown: byHot },
    { id: 'nebula', to: 'proplyd', at: (v) => { const k = Math.min(1, 1.1e6 / v.d); return at2(v, -0.4 * k, -0.45 * k); }, range: [1.5e5, 3e7], dx: 0, dy: 0, shown: (v) => byHot() && about().cloud !== false && home(v) },
    // (the dark clouds near the Sun; the Galaxy's centre and its arms)
    ...NEAR.filter((c) => c.id).map((c) => ({ id: c.id, to: 'near', at: () => toDisk(c.g, kindOf()), range: [2.2 * c.d * PC / 5, 1.0e9], dx: 0, dy: 0, shown: () => far() && about().cloud !== false && c.id !== (byHot() ? 'orion' : 'taurus') })),
    { id: 'gc', to: 'galaxy', at: () => centreAt(kindOf()), range: [1.6e9, 4e10], dx: 16, dy: 16, mark: 'dot', shown: far },
    ...ARMS.map(({ id, g }) => ({ id, to: 'galaxy', at: () => toDisk(g, kindOf()), range: [2.2e9, 3e10], dx: 0, dy: 0, shown: far })),
    { id: 'loc', to: 'galaxy', at: () => toDisk(LOCAL, kindOf()), range: [1.6e9, 1e10], dx: 0, dy: 0, shown: far },
    // (the disk's edge while its radius is being set: main.js edgeAt)
    { id: 'rOut', at: (v) => on(e.edge?.R || 1, v.az + 38), range: [1e-3, 1e8], dx: 14, dy: 14, mark: 'dot', body: true, shown: () => !!e.edge }
  ];
}
