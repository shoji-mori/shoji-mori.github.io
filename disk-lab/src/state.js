// The page's state, and its form in a link: #v=az,el,d[,tx,ty,tz]&look=model&hide=wind,jet&place=whole&t=120&speed=3&lang=ja
// (co=chan:2, the gas line's map and the channel's velocity, km/s, in its look: co=m1, co=m0)
// (beam: an observed look seen through a telescope's beam, by its id in engine/beam.js; written in those looks alone. 1, in links from before
// there was a choice: the one that each look had then)
// (cut=half:T, the cut, half or quarter, and what its face shows: T, rho, layers, or none for the cut alone, the model as it is cut;
// cut=quarter:layers:-65, with the azimuth the cut faces, degrees, where the disk has been turned with its cut: left out while
// the cut faces the view's eye, as it does when it is opened; faceop=0.6, the opacity of the face's colours, where it is not the
// default's, FACE_OPACITY)
// (t: the model's clock, s; it starts stopped, whatever the link: the owner's choice)
// (planets=3:1,10:0.3: each planet's orbit, au, and mass, Jupiter masses, '-' a slot left free (planets.js); planets=none; left
// out for the first one, Jupiter at 10 au)
// (mp=md3e-7_ls10: the model's parameters not at their defaults, the first page's form, params.js)
// (asym=1: the wind one-sided, the field aligned with the rotation (Mori, Bai & Tomida 2025), the first page's asym; left out for
// the symmetric wind, the default)
// (ar=massive:0.1:3e-7: the disk near a massive star, 0.1 pc from it, losing 3e-7 solar masses a year (engine/surroundings.js); left out
// for the quiet cloud around it. hide=cloud, hide=stream: without the cloud, without the streamers)
// (stage=drift: "how planets form" at that stage, story.js, which sets the planets, the cut and what is shown: these are left out)
// (p=1: the view follows the planet, with the view alone: the first Disk Lab's p, its planet's place's; engine.js turnStep)
// (op=, col=, wb=, stars=: the display settings, each part's see-through and colour, the wind's brightness and the stars' number,
// the first page's forms, palette.js)
// The view is the only thing that changes continuously; the link is rewritten a moment after it stops.

// (pebbles: v2.4, a switch of their own; off, they are drawn with none of them seen, main.js tuneNow)
export const SHOW_KEYS = ['gas', 'skin', 'pebbles', 'wind', 'jet', 'env', 'stream', 'cloud', 'field', 'marks', 'labels', 'stars', 'rail'];
export const SPEEDS = [0.3, 1, 3, 10];   // the clock's speeds (the old page's)
export const QUALITIES = ['low', 'mid', 'high', 'max'];   // the finished picture's quality levels (engine.js QUALITY)

import { parFromLink, parToLink } from './params.js';
import { opDef, opFromLink, opToLink, colFromLink, colToLink, wbFrom, stFrom, factorToLink } from './palette.js';
import { placeById, stageAt } from './places.js';
import { LOOKS, isModelLook } from './engine/looks/index.js';
import { CO_LOOK } from './engine/looks/co.js';
import { beamFrom, beamOf } from './engine/beam.js';
import { cutAzOf } from './engine/camera.js';
import { FACE_OPACITY } from './engine/face.js';
import { aroundClean, aroundToLink, aroundFromLink } from './engine/surroundings.js';

const round = (x, k) => Math.round(x * k) / k;
export const PLANETS_DEF = [[10, 1, 1]];   // [a (au), on, m (M_J)]: the owner's choice, a Jupiter at 10 au
// the orbits and the masses the panel sets (planets.js, which holds the orbits within the disk: orbitMax) and the model takes
// (model/disk.js planetsFrom: its PLANETS.RANGE and MASS)
export const PL_A = [0.05, 200], PL_M = [10 / 317.83, 3];
export const samePlanets = (a, b) => a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1] && p[2] === b[i][2]);
export const storeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const storeSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return false; } };

export function defaults() {
  const ja = (typeof navigator !== 'undefined' && navigator.language || '').toLowerCase().startsWith('ja');
  const lg = storeGet('dl-next-lang'), q = storeGet('dl-next-quality');
  return {
    lang: ['ja', 'en'].includes(lg) ? lg : (ja ? 'ja' : 'en'),
    place: 'whole',
    stage: null,    // the stage of "how planets form" that is told (story.js; places.js STAGES)
    view: null,
    look: 'model',
    co: { mode: 'chan', v: 2 },   // the gas line's map and channel (the old page's coMode, coV: 2 km/s)
    beam: false,    // an observed look seen through a telescope's beam (the look panel's choice, none at first: the id in engine/beam.js)
    cut: { kind: null, q: 'T', az: null },   // (az: the azimuth the cut faces, degrees; null: as it is opened from the view)
    faceOp: FACE_OPACITY,   // the opacity of the colours on the cut's face (1: opaque)
    show: Object.fromEntries(SHOW_KEYS.map((k) => [k, true])),
    time: { t: 0, speed: 1 },
    planets: PLANETS_DEF.map((p) => [...p]),
    waves: false,   // the planets' waves exaggerated (the planet's place's own control: waves=1)
    asym: false,    // the wind one-sided (the wind's place's own control and a switch among the wind's values in the model's panel: asym=1)
    follow: false,  // the view follows the first planet on as the clock runs (the planet's place; p=1)
    around: aroundClean(),   // what lies around the disk: the quiet cloud, or a massive star near it (ar=)
    par: {},   // the model's parameters chosen (params.js): none, every one at its default
    // the display settings (palette.js): the share seen of each part, the model look's colours chosen (none: every default), the
    // wind's brightness and the number of the stars behind, times the defaults'
    op: opDef(), col: {}, wb: 1, nstars: 1,
    quality: QUALITIES.includes(q) ? q : 'high'
  };
}

export function fromHash(st, hash = location.hash) {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  if (q.has('v')) {
    const a = q.get('v').split(',').map(Number);
    if (a.length >= 3 && a[2] > 0 && a.every(Number.isFinite)) st.view = { az: a[0], el: a[1], d: a[2], tx: a[3] || 0, ty: a[4] || 0, tz: a[5] || 0, roll: 0 };
    st.place = null;
  }
  // (the view's roll about the line of sight, degrees: the first Disk Lab's roll= of its round 18a, with the view alone)
  if (q.has('roll') && st.view) { const r = Number(q.get('roll')); if (Number.isFinite(r)) st.view.roll = ((r % 360) + 540) % 360 - 180; }
  if (q.has('v')) st.follow = q.get('p') === '1';
  if (stageAt(q.get('stage')) >= 0) { st.stage = q.get('stage'); st.place = null; }
  const place = placeById(q.get('place') ?? st.place);
  st.place = place?.id ?? null;
  // Older shared cuts omitted look=model even at a place that defaults to an observation.
  const look = q.get('look') ?? (q.has('cut') ? 'model' : place?.look);
  if (look) st.look = Object.hasOwn(LOOKS, look) ? look : 'model';
  if (q.has('co')) {
    const [m, v] = q.get('co').split(':'), vn = Number(v);
    st.co = { mode: ['chan', 'm1', 'm0'].includes(m) ? m : 'chan', v: v != null && Number.isFinite(vn) ? Math.max(-CO_LOOK.vmax, Math.min(CO_LOOK.vmax, round(vn, 100))) : st.co.v };
  }
  if (q.has('beam')) st.beam = beamFrom(st.look, q.get('beam'));
  if (q.has('cut')) {
    const [kind, qq, az] = q.get('cut').split(':'), a = Number(az);
    if (['half', 'quarter'].includes(kind)) st.cut = { kind, q: ['rho', 'layers', 'ion', 'mhd', 'none'].includes(qq) ? qq : 'T', az: az != null && az.trim() !== '' && Number.isFinite(a) ? a : null };
  }
  if (!isModelLook(st.look)) st.cut = { kind: null, q: st.cut.q, az: null };
  else if (st.look === 'model' && place?.cut && !st.view && !q.has('cut')) st.cut = { ...place.cut, az: null };
  if (q.has('faceop')) { const f = Number(q.get('faceop')); if (q.get('faceop').trim() !== '' && Number.isFinite(f)) st.faceOp = Math.min(1, Math.max(0, f)); }
  if (q.has('lang') && ['ja', 'en'].includes(q.get('lang'))) st.lang = q.get('lang');
  if (q.has('hide')) for (const k of q.get('hide').split(',')) if (k in st.show) st.show[k] = false;
  if (q.has('planets')) {
    const v = q.get('planets');
    st.planets = v === 'none' ? [] : v.split(',').slice(0, 4).map((x) => {
      if (x === '-') return [10, 0, 1];
      // (read as the model reads them: within the panel's ranges, to three figures; so the page frames and names the planet the
      // picture draws, a link's 300 au at 200 au)
      const [a, m] = x.split(':').map(Number), within = (v, [lo, hi]) => Math.min(hi, Math.max(lo, +v.toPrecision(3)));
      return Number.isFinite(a) && a > 0 ? [within(a, PL_A), 1, Number.isFinite(m) && m > 0 ? within(m, PL_M) : 1] : [10, 0, 1];
    });
    while (st.planets.length && !st.planets[st.planets.length - 1][1]) st.planets.pop();
  }
  if (q.has('mp')) st.par = parFromLink(q.get('mp'));
  if (q.has('ar')) st.around = aroundFromLink(q.get('ar')); else if (place?.around && !st.view) st.around = aroundClean({ kind: place.around });
  if (q.has('op')) st.op = opFromLink(q.get('op'));
  if (q.has('col')) st.col = colFromLink(q.get('col'));
  if (q.has('wb')) st.wb = wbFrom(q.get('wb'));
  if (q.has('stars')) st.nstars = stFrom(q.get('stars'));
  if (q.has('waves')) st.waves = q.get('waves') === '1';
  if (q.has('asym')) st.asym = q.get('asym') === '1';
  const t = Number(q.get('t')), sp = Number(q.get('speed'));
  if (q.has('t') && Number.isFinite(t) && t >= 0) st.time = { ...st.time, t };
  if (SPEEDS.includes(sp)) st.time = { ...st.time, speed: sp };
  return st;
}

export function toHash(st, view) {
  const v = [round(view.az, 100), round(view.el, 100), round(view.d, view.d < 1 ? 1e4 : 1000)];
  if (Math.abs(view.tx) + Math.abs(view.ty) + Math.abs(view.tz) > 1e-6) v.push(round(view.tx, 1e4), round(view.ty, 1e4), round(view.tz, 1e4));
  const parts = [`v=${v.join(',')}`];
  if (Math.abs(view.roll || 0) >= 0.05) parts.push(`roll=${round(view.roll, 10)}`);
  if (st.follow) parts.push('p=1');
  if (st.stage) parts.push(`stage=${st.stage}`);
  if (st.place) parts.push(`place=${st.place}`);
  if (st.look !== 'model' || (st.place && placeById(st.place)?.look !== 'model')) parts.push(`look=${st.look}`);
  if (st.look === 'co') parts.push(`co=${st.co.mode}${st.co.mode === 'chan' ? ':' + round(st.co.v, 100) : ''}`);
  if (beamOf(st.look, st.beam)) parts.push(`beam=${beamOf(st.look, st.beam).id}`);
  if (st.cut && st.cut.kind && !st.stage) {
    // (the azimuth the cut faces, where it is not as opened from the view by more than the link's own rounding)
    const da = st.cut.az == null ? 0 : st.cut.az - cutAzOf(view, st.cut.kind), turnedOff = Math.abs(da - 360 * Math.round(da / 360)) > 0.005;
    parts.push(`cut=${st.cut.kind}:${st.cut.q}${turnedOff ? ':' + round(st.cut.az - 360 * Math.round(st.cut.az / 360), 100) : ''}`);
  }
  if (st.faceOp != null && st.faceOp !== FACE_OPACITY) parts.push(`faceop=${round(st.faceOp, 100)}`);
  const hidden = Object.entries(st.show).filter(([, on]) => !on).map(([k]) => k);
  if (hidden.length) parts.push(`hide=${hidden.join(',')}`);
  if (st.planets && !st.stage && !samePlanets(st.planets, PLANETS_DEF)) parts.push(`planets=${st.planets.length ? st.planets.map((p) => (p[1] ? `${+p[0].toPrecision(4)}:${+p[2].toPrecision(3)}` : '-')).join(',') : 'none'}`);
  if (st.waves) parts.push('waves=1');
  if (st.asym) parts.push('asym=1');
  const mp = parToLink(st.par);
  if (mp) parts.push(`mp=${mp}`);
  const ar = aroundToLink(st.around);
  if (ar) parts.push(`ar=${ar}`);
  const op = opToLink(st.op), col = colToLink(st.col);
  if (op) parts.push(`op=${op}`);
  if (col) parts.push(`col=${col}`);
  if (st.wb && st.wb !== 1) parts.push(`wb=${factorToLink(st.wb)}`);
  if (st.nstars && st.nstars !== 1) parts.push(`stars=${factorToLink(st.nstars)}`);
  if (st.time && st.time.t > 0) parts.push(`t=${round(st.time.t, 100)}`);
  if (st.time && st.time.speed !== 1) parts.push(`speed=${st.time.speed}`);
  parts.push(`lang=${st.lang}`);
  return '#' + parts.join('&');
}
