// The first Disk Lab's links and scenes, read here: its view links (in the address's query: oldLinkHash, below), and its scenes
// for talks, so that a talk made there plays here (its round 11a: seq.js, and app.js L3364-3900): its list on this device
// (localStorage: the published page's, else its development page's; each under its own first key too, app.js activeSceneRaw), its
// file (disk-lab-scenes-<date>.json) and its link (#seq= and a letter for the encoding, then the JSON in base64url: z deflate-raw,
// d deflate, j the JSON as it is; seq.js seqFromHash).
// Its sequence: { v: 1, app: 'disk-lab', pace, keys }, each key a scene (seq.js checkKey): { label, place, aspect, view: { el, az,
// d, tx, ty, tz, p, pi, roll }, look, coMode, coV, set: { mode, field, ann, marks, waves, asym, ms, slice, sq, bg, planets },
// clock: { paused, speed, t }, hold, move }. Each is taken as a state of this page's and a view (talk.js makes them a scene, the
// link's form) with what this page has of it: the view (with its roll, and p, the view following the planet), the look and the
// gas line's map, the cut (in the model look: slice 1 a half, 2 a quarter; sq its quantity), what is shown (the mode's bits: 1 the
// gas, 2 its lit surface, 4 the pebbles, 8 the wind, 32 the envelope, 64 the jet; the field lines; the names, any annotation shown; the stars, any
// background but none), the planets (none without the mode's bit 16: the old engine then drew none of them, nor their gaps,
// disk3d.js L7606), the waves, the one-sided wind where this page has it, the clock's speed and reading.
// Left out, as this page has no place for them: the flow arrows (marks),
// the multiple scattering's switch (ms: always on here), the star-forming cloud behind (read as the stars), the planet followed's
// index (pi: the first planet shown is followed here; the first page's own controls set only 0), the stage's shape the scene was
// made on (a narrower stage moved the eye back), the scene's rest and its flight's own time, whether the clock ran; and the
// model's values, which the first page's scenes did not keep (a scene here sets them, so to their defaults). The numbers are
// bounded as this page bounds a link's (state.js fromHash: the planets' ranges, the gas line's velocity, the roll) and a view's
// (view.js flightPath and set: the elevation and the distance).

import { defaults, toHash, SPEEDS } from './state.js';
import { placeById } from './places.js';

const LOOKS = ['model', 'optical', 'mir', 'mm', 'co'], CO_MODES = ['chan', 'm1', 'm0'], SQS = ['T', 'rho', 'layers', 'none'];
const PACES = ['slow', 'normal', 'fast'];
export const MAX_SCENES = 60;   // (the old SEQ_MAX)
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
const bit = (v) => (v === 1 || v === true || v === '1' ? 1 : v === 0 || v === false || v === '0' ? 0 : undefined);

// The view of one of the old page's scenes or links ({ el, az, d, tx, ty, tz, roll }: numbers, or their text), or null where it
// gives none of its elevation, azimuth and distance (the old checkKey kept a scene only with one of them)
function viewOf(v) {
  const el = num(v.el), az = num(v.az), d = num(v.d);
  if (![el, az, d].some(Number.isFinite)) return null;
  // (what the view leaves out, the whole disk's, places.js: the old engine kept the camera's own then, which this page cannot know)
  return { az: Number.isFinite(az) ? az : 0.61, el: Number.isFinite(el) ? el : 38.63, d: Number.isFinite(d) && d > 0 ? d : 53.8,
    tx: num(v.tx) || 0, ty: num(v.ty) || 0, tz: num(v.tz) || 0, roll: num(v.roll) || 0 };
}

// One of the old page's scenes as { name, st, view } (st a state of this page's, from its defaults), or null where it holds no view
function sceneOf(k) {
  if (!k || typeof k !== 'object' || !k.view || typeof k.view !== 'object') return null;
  const view = viewOf(k.view);
  if (!view) return null;
  const st = defaults();
  st.view = view;
  st.follow = bit(k.view.p) === 1;
  setOld(st, k);
  return { name: typeof k.label === 'string' ? k.label.trim().slice(0, 80) : '', st, view };
}

// What one of the old page's scenes or links sets besides its view (k in the scene's form: look, coMode, coV, set, clock), on st
function setOld(st, k) {
  const s = k.set && typeof k.set === 'object' ? k.set : {};
  if (LOOKS.includes(k.look)) st.look = k.look;
  if (CO_MODES.includes(k.coMode)) st.co = { ...st.co, mode: k.coMode };
  if (Number.isFinite(num(k.coV))) st.co = { ...st.co, v: num(k.coV) };
  const mode = num(s.mode);
  if (Number.isFinite(mode)) Object.assign(st.show, { gas: !!(mode & 1), skin: !!(mode & 2), pebbles: !!(mode & 4), wind: !!(mode & 8), env: !!(mode & 32), jet: !!(mode & 64) });
  if (bit(s.field) !== undefined) st.show.field = bit(s.field) === 1;
  if (Number.isFinite(num(s.ann))) st.show.labels = num(s.ann) !== 0;
  if (typeof s.bg === 'string') st.show.stars = s.bg !== 'off';
  if (bit(s.waves) !== undefined) st.waves = bit(s.waves) === 1;
  if (bit(s.asym) !== undefined && 'asym' in st) st.asym = bit(s.asym) === 1;   // (where this page has the one-sided wind)
  const slice = num(s.slice);
  // (its cut faced the eye wherever the eye stood: no azimuth of its own, so this page's faces the scene's view. Its quantity 'none',
  // the cut as it is, which its round 6 took away and read as the density from then on, is this page's cut alone again)
  if (st.look === 'model' && (slice === 1 || slice === 2)) st.cut = { kind: slice === 2 ? 'quarter' : 'half', q: SQS.includes(s.sq) ? s.sq : 'T', az: null };
  if (Array.isArray(s.planets)) {
    // ([orbit au, shown 0 or 1, mass M_J], as here; slots left free at the end dropped, as the link drops them, state.js fromHash)
    st.planets = s.planets.filter(Array.isArray).slice(0, 4).map((x) => {
      const a = num(x[0]), on = bit(x[1]), m = num(x[2] ?? 1);
      return Number.isFinite(a) && a > 0 && on !== undefined ? [a, on, Number.isFinite(m) && m > 0 ? m : 1] : [10, 0, 1];
    });
    while (st.planets.length && !st.planets[st.planets.length - 1][1]) st.planets.pop();
  }
  if (Number.isFinite(mode) && !(mode & 16)) st.planets = [];
  const c = k.clock && typeof k.clock === 'object' ? k.clock : {};
  if (SPEEDS.includes(num(c.speed))) st.time = { ...st.time, speed: num(c.speed) };
  if (Number.isFinite(num(c.t)) && num(c.t) > 0) st.time = { ...st.time, t: num(c.t) };
}

// The old page's sequence (a parsed file, link or stored list) as { pace, scenes: [{ name, st, view }] }, or null if it is not
// one (the old checkSeq: keys a list, its app 'disk-lab' where it says), or holds no scene
export function oldList(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.keys) || (o.app != null && o.app !== 'disk-lab')) return null;
  if (o.keys.length > MAX_SCENES) return null;
  const scenes = o.keys.map(sceneOf).filter(Boolean);
  return scenes.length ? { pace: PACES.includes(o.pace) ? o.pace : 'normal', scenes } : null;
}

// An old link's sequence (the value after seq=), parsed, or null: not one of the old page's, or not readable in this browser
const OLD_LINK = /^([zdj])([A-Za-z0-9_-]{1,65536})$/;
export const isOldLink = (v) => OLD_LINK.test(v || '');
export async function oldFromLink(v) {
  const m = OLD_LINK.exec(v || '');
  if (!m) return null;
  try {
    const s = atob(m[2].replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((m[2].length + 3) % 4));
    let bytes = Uint8Array.from(s, (ch) => ch.charCodeAt(0));
    if (m[1] !== 'j') {
      if (typeof DecompressionStream !== 'function') return null;
      // (at most 256 kB inflated, as the old unsqueeze: a link that inflates to megabytes is not a talk)
      const r = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(m[1] === 'z' ? 'deflate-raw' : 'deflate')).getReader(), parts = [];
      let n = 0;
      for (;;) {
        const { done, value } = await r.read();
        if (done) break;
        n += value.length;
        if (n > 1 << 18) { try { await r.cancel(); } catch { /* gone */ } return null; }
        parts.push(value);
      }
      bytes = new Uint8Array(n);
      let o = 0;
      for (const p of parts) { bytes.set(p, o); o += p.length; }
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

// The first page's links (its app.js linkFor: the place, the view and what is shown in the address's query, ?place=heat&el=6&az=-65
// &d=2.4&mode=127&...; read by its stateFromLink), so that a link or a QR code made there opens here as it did there. Read as a
// scene is, with the mode's bits 1 and 2 as one (its linkMode), the planets' pl= (orbit:shown:mass; empty for none), the place
// (its caption here; its view, look, cut and planets where the link gives none: main.js start), and the model's values and the
// display settings, whose link forms this page keeps (mp=, op=, col=, wb=, stars=: params.js, palette.js). Left out besides what a
// scene leaves out: the planets' own accretion (pmd=) and the own light (glow=, selfk= and the like), which this page has not.
const OLD_KEYS = ['place', 'el', 'az', 'd', 'tx', 'ty', 'tz', 'roll', 'p', 'pi', 'mode', 'field', 'ann', 'asym', 'marks', 'waves', 'ms',
  'slice', 'sq', 'look', 'com', 'cov', 'bg', 'speed', 'paused', 't', 'pl', 'pmd', 'mp', 'op', 'col', 'wb', 'stars', 'glow', 'selfk',
  'selfkp', 'selfkw', 'selfke', 'selft', 'selfint', 'selfnc', 'selfr'];
// such a query as this page's link (its hash, without the '#'), or null where it has none of the first page's keys
export function oldLinkHash(search) {
  const q = new URLSearchParams(search), g = (x) => q.get(x);
  if (!OLD_KEYS.some((x) => q.has(x))) return null;
  const st = defaults(), mode = num(g('mode')), place = placeById(g('place'));
  const view = viewOf({ el: g('el'), az: g('az'), d: g('d'), tx: g('tx'), ty: g('ty'), tz: g('tz'), roll: g('roll') });
  if (view) { st.view = view; st.follow = bit(g('p')) === 1; }
  setOld(st, { look: g('look'), coMode: g('com'), coV: g('cov'),
    set: { mode: Number.isInteger(mode) && (mode & 3) ? mode | 3 : mode, field: g('field'), ann: g('ann'), waves: g('waves'), asym: g('asym'),
      slice: g('slice'), sq: g('sq'), bg: g('bg'), planets: q.has('pl') ? g('pl').split(',').filter(Boolean).map((x) => x.split(':')) : undefined },
    clock: { speed: g('speed'), t: g('t') } });
  st.place = place ? place.id : null;
  // (without the language, the visitor's own here; with the look the link names, the model look too, which a place of another look
  // would otherwise give; without a view where the link gives none, the place's then)
  let parts = toHash(st, view || { az: 0, el: 0, d: 1, tx: 0, ty: 0, tz: 0 }).replace(/^#/, '').split('&').filter((x) => !/^(lang|look)=/.test(x));
  if (!view) parts = parts.filter((x) => !/^(v|roll|p)=/.test(x));
  if (LOOKS.includes(g('look'))) parts.push('look=' + g('look'));
  // (as they were written there: their own characters, a comma among them, as they are)
  for (const x of ['mp', 'op', 'col', 'wb', 'stars']) if (q.has(x)) parts.push(x + '=' + (/^[\w.,:-]*$/.test(g(x)) ? g(x) : encodeURIComponent(g(x))));
  return parts.join('&');
}
// The address, where it is one of the first page's links, made this page's in place (no new entry in the history; the query's other
// keys kept, ?still=1 among them), and its hash returned for the state to be read from (main.js); null where it is not one: it has
// none of the first page's keys, or a hash of its own (this page's link, or a list of scenes), taken as it is
export function takeOldLink() {
  try {
    if (location.hash.replace(/^#/, '')) return null;
    const hash = oldLinkHash(location.search);
    if (hash === null) return null;
    const q = new URLSearchParams(location.search);
    for (const x of OLD_KEYS) q.delete(x);
    const rest = q.toString();
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + '#' + hash);
    return '#' + hash;
  } catch { return null; }
}

// The old page's list kept on this device, parsed, or null: the published page's (its store's prefix none), else its development
// page's ('disk-lab-dev:'); each the list that page shows, under the key of its scene lists if it is there (an emptied list too),
// else of its first form (the old activeSceneRaw; the copy kept beside it, its previous, is not taken), with the pace that page
// keeps apart from its scenes (its PACE_KEY)
export function oldOnDevice() {
  for (const ns of ['', 'disk-lab-dev:']) {
    try {
      const raw = localStorage.getItem(ns + 'disk-lab-scene-lists') ?? localStorage.getItem(ns + 'disk-lab-seq');
      const o = raw ? JSON.parse(raw) : null;
      if (oldList(o)) return { ...o, pace: localStorage.getItem(ns + 'disk-lab-pace') };
    } catch { /* private storage, or not a list */ }
  }
  return null;
}
