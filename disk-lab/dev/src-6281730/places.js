// The places (nine of them the first Disk Lab's, with its owner's views; since 2026-12-29 three more, of what lies around the disk), and the landmarks of the scale rail.

import { FOV } from './engine/camera.js';
import { sunAt } from './engine/where.js';
import { AROUND_DEF, frontK } from './engine/surroundings.js';

const TAN = Math.tan(FOV * Math.PI / 360);

// view: the eye's direction (degrees) and distance (au) from the point looked at (t*; p: the planet's place is relative to the planet)
// fitW: the half-width (au) kept across on a narrow stage; show: what the place needs drawn; disk: framed for the disk's radius (its
// distance and fitW are for the old engine's 30 au, and go with the radius the model has: placeView's k); front: for the front of the gas that
// leaves the disk near a massive star, in the same way (99 au, and any larger one's: frontK); tall: on a stage held
// upright, another point looked at and the half-width about it, for a subject that lies to one side of the star
export const PLACES = [
  { id: 'whole', view: { el: 38.63, az: 0.61, d: 53.8 }, fitW: 20, look: 'model', field: 1, disk: 1 },
  // (from farther than the old page's 78 au, where the disk's dark outer edge filled the lower half: both lit faces stand clear of it)
  { id: 'wind', view: { el: 5, az: -80, d: 100 }, fitW: 28, look: 'model', field: 1 },
  // (4 degrees higher than the old page's: from there the page's planet, on the far side of its orbit, stood behind the header's words)
  { id: 'snow', view: { el: 34, az: -65, d: 9 }, fitW: 3.6, look: 'model' },
  // (of the page's planet at 10 au; one elsewhere is framed as far as its orbit is from there: placeView. It is seen along its gap, a
  // dark channel between the pebbles' ring and the inner disk, both in the picture on an upright phone too; the old page's view, from
  // azimuth 160 across it, had it on plain darkness)
  // (2026-12-30: 1.28 times farther than until then, d 8.6 and fitW 2. The gap takes the thickness that the gas's temperature gives now and is
  // half again as wide, its inner wall's line up to 5 au from the planet and its top to 7, instead of 3.8: from the old distance an upright phone showed the
  // gap alone)
  { id: 'planet', view: { p: 1, el: 32, az: 112, d: 11, tz: 0.3 }, fitW: 2.56, look: 'model', wavesOut: 2 },
  // (wavesOut: with the waves exaggerated the place is this many times farther, where they show (the old page's round 22u, the
  // owner's choice after a review of the stills, WAVES_OUT: its button changed next to nothing at the place's own distance))
  // (the whole of the ring outside the planet's gap, some 15 au in radius, from the side the whole is seen from: the planet stands at the
  // right, clear of the ring's name)
  { id: 'mm', view: { el: 50, az: 0.61, d: 64 }, fitW: 18, look: 'mm' },
  { id: 'heat', view: { el: 6, az: -65, d: 2.4 }, fitW: 1.3, look: 'model', cut: { kind: 'half', q: 'T' } },
  { id: 'deadzone', view: { el: 24, az: -65, d: 3.4 }, fitW: 1.6, tall: { tx: 0.8, ty: 0.28, fitW: 1.05 }, look: 'model', field: 1, cut: { kind: 'quarter', q: 'layers' } },
  { id: 'star', view: { el: 22, az: -65, d: 0.15 }, fitW: 0.07, look: 'model', field: 1 },
  // (around: the surroundings that its words speak of. Here the envelope, which a disk near a massive star does not have; farther out, what
  // lies around the disk: engine/around.js)
  { id: 'afar', view: { el: 14, az: -65, d: 340 }, fitW: 100, look: 'model', around: 'cloud' },
  { id: 'core', view: { el: 18, az: 20, d: 21000 }, fitW: 6000, look: 'model', around: 'cloud' },
  { id: 'cloud', view: { el: 16, az: 60, d: 1.3e6 }, fitW: 3.6e5, look: 'model', around: 'cloud' },
  { id: 'proplyd', view: { el: 12, az: 158, d: 1150, tx: 18, ty: 41, tz: -50 }, fitW: 330, look: 'model', around: 'massive', front: 1 },
  // (and beyond its cloud: the clouds near the Sun, the Galaxy, the Solar System; sun: the point looked at is the Sun. The planets'
  // orbits are seen from 52 degrees above the ecliptic, whose north pole lies 30 degrees above the Galaxy's plane)
  { id: 'near', view: { sun: 1, el: 32, az: 40, d: 2.9e8 }, fitW: 5.6e7, look: 'model', around: 'cloud' },
  { id: 'galaxy', view: { el: 42, az: 20, d: 1.25e10 }, fitW: 3.1e9, look: 'model', around: 'cloud' },
  { id: 'solar', view: { sun: 1, el: -8, az: 100, d: 128 }, fitW: 33, look: 'model', around: 'any' }
];

export const placeById = (id) => PLACES.find((p) => p.id === id) || null;

// The stages of "how planets form" (story.js), each seen as a place is (view, fitW). see: the share left of the gas and of the model's own
// pebbles, over the visitor's. planets: the model's while it is told, none unless given. names: the names in the picture that its words
// speak of. rung: how far up the ladder of sizes it is, words.js story.rungs; wall: with the metre barrier on it. chapter: the part it belongs to, words.js story.chapters.
// (all from one side and as steeply, FROM: it is one disk, and from one to the next the eye only comes nearer or goes back. That is where the
// story begins; from then on the side and the height are the visitor's, and each stage takes them over: story.js viewOf. So each has to be
// understood from any side: 36 degrees up shows the cloud's cavities and the cut's face, and the orbits lie apart)
// keep: what the other stages leave out of the picture and this one shows. env: how much of the cloud is left about it. time: the words of its clock. once: it runs once, to its end
// (the order is one account, each stage beginning where the one before it ends: the disk, and the way it seldom goes (apart: a leap over the
// rungs between); dust to planetesimals; one planet at 5.2 au from its core through its gas and its gap to its move; then the gas goes, and
// what is left without it: the giants, as they stand while it goes, the rocky planets, the Moon; last, how all this is known)
const FROM = { el: 36, az: 0.61 };
export const STAGES = [
  { id: 'birth', chapter: 0, view: { ...FROM, d: 470 }, fitW: 118, see: [1, 0], names: ['star'], rung: 0, keep: ['env'] },
  { id: 'matter', chapter: 0, view: { ...FROM, d: 124 }, fitW: 32.5, see: [1, 0.6], names: [], rung: 0, keep: ['env'], env: 0.5 },
  { id: 'unstable', chapter: 0, view: { ...FROM, d: 104 }, fitW: 27, see: [0.7, 0], names: [], rung: 4, apart: true, once: true },
  { id: 'settle', chapter: 1, view: { ...FROM, d: 36 }, fitW: 6.5, see: [1, 0], cut: { kind: 'half', q: 'rho' }, names: ['star'], rung: 1, time: 'since' },
  { id: 'snow', chapter: 1, view: { ...FROM, d: 11.5 }, fitW: 3.1, see: [0.3, 0], names: [], rung: 1, time: 'aged' },
  { id: 'drift', chapter: 1, view: { ...FROM, d: 72 }, fitW: 19.5, see: [0.35, 0], names: [], rung: 1, wall: true },
  { id: 'clump', chapter: 1, view: { ...FROM, d: 12 }, fitW: 3, see: [0.28, 0], names: [], rung: 2, wall: true },
  { id: 'oligarch', chapter: 2, view: { ...FROM, d: 36 }, fitW: 9.5, see: [0.35, 0], names: [], rung: 3, time: 'since' },
  { id: 'pebble', chapter: 2, view: { ...FROM, d: 34 }, fitW: 9, see: [0.35, 0], names: [], rung: 3, time: 'since' },
  { id: 'gas', chapter: 2, view: { ...FROM, p: 1, az: 112, d: 8.6, tz: 0.1 }, fitW: 2, see: [0.9, 1], planets: [[5.2, 1, 10 / 317.83]], names: ['planet', 'gap'], rung: 4, time: 'cored', once: true },
  { id: 'trap', chapter: 2, view: { ...FROM, d: 43 }, fitW: 10.5, see: [0.6, 0.55], planets: [[5.2, 1, 1]], names: ['planet', 'gap'], rung: 4 },
  { id: 'migrate', chapter: 2, view: { ...FROM, d: 29 }, fitW: 7.6, see: [0.8, 1], planets: [[5.2, 1, 1]], names: ['planet'], rung: 4, time: 'moved', once: true },
  { id: 'life', chapter: 3, view: { ...FROM, d: 132 }, fitW: 34, see: [1, 0.3], planets: [[5.4, 1, 1], [8.7, 1, 0.3]], names: [], rung: 4, time: 'aged' },
  { id: 'scatter', chapter: 3, view: { ...FROM, d: 122 }, fitW: 33, see: [0, 0], names: [], rung: 4, time: 'gone' },
  { id: 'impact', chapter: 3, view: { ...FROM, d: 7.2 }, fitW: 1.75, see: [0, 0], names: [], rung: 4, time: 'gone' },
  { id: 'moon', chapter: 3, view: { ...FROM, d: 6 }, fitW: 1.62, see: [0, 0], names: [], rung: 4, time: 'after' },
  { id: 'ages', chapter: 4, view: { ...FROM, d: 24 }, fitW: 5.6, see: [0, 0], names: [], rung: 2, time: 'first' },
  { id: 'worlds', chapter: 4, view: { ...FROM, d: 5.3 }, fitW: 1.32, see: [0, 0], names: [], rung: 4 }
];

// The stages of "the physics of the disk" (the owner, 2026-12-29: "I want learning on the physical processes too, such as an explanation of the MRI, as is often
// done in slides, shown by pictures; and disk winds and the accretion they drive; and the non-ideal MHD effects: which is coupled to which, a little microscopic"):
// how the gas loses its angular momentum. In the order that lectures have it: what has to be lost; the MRI, which does it where the gas is coupled to
// the field; the wind, which does it where it is not; what couples them, few charged particles and their collisions, and the three ways in which the
// field slips; and last where each is at work. (From the wind on it is one cut through the disk, from one side, of which other things are shown)
const SIDE_ON = { el: 27, az: 0.61 }, half = (q) => ({ kind: 'half', q });
export const PROCESSES = [
  { id: 'spin', chapter: 0, view: { ...SIDE_ON, el: 40, d: 62 }, fitW: 16, see: [0.45, 0], names: ['star'] },
  { id: 'mri', chapter: 1, view: { ...SIDE_ON, el: 34, d: 0.833 }, fitW: 0.22, see: [0.6, 0], names: [] },
  { id: 'eddy', chapter: 1, view: { ...SIDE_ON, el: 34, d: 1.133 }, fitW: 0.3, see: [0.8, 0], names: [] },
  { id: 'sling', chapter: 2, view: { ...SIDE_ON, d: 32 }, fitW: 6.6, see: [1, 0], cut: half('none'), names: ['star'], keep: ['wind', 'jet'] },
  { id: 'brake', chapter: 2, view: { ...SIDE_ON, d: 24 }, fitW: 5.6, see: [1, 0], cut: half('layers'), names: ['star'], keep: [] },
  { id: 'ions', chapter: 3, view: { ...SIDE_ON, d: 27 }, fitW: 6.6, see: [1, 0], cut: half('ion'), names: ['star'], keep: [] },
  { id: 'tied', chapter: 3, view: { ...SIDE_ON, d: 27 }, fitW: 6.6, see: [1, 0], cut: half('mhd'), names: ['star'], keep: ['field'] },
  { id: 'ohm', chapter: 3, view: { ...SIDE_ON, d: 5.4 }, fitW: 1.3, see: [1, 0], cut: half('mhd'), names: ['star'], keep: ['field'] },
  { id: 'hall', chapter: 3, view: { ...SIDE_ON, d: 27 }, fitW: 6.6, see: [1, 0], cut: half('mhd'), names: ['star'], keep: ['field'] },
  { id: 'ambi', chapter: 3, view: { ...SIDE_ON, d: 27 }, fitW: 6.6, see: [1, 0], cut: half('mhd'), names: ['star'], keep: ['field'] },
  { id: 'zones', chapter: 4, view: { ...SIDE_ON, d: 27 }, fitW: 7, see: [1, 0], cut: half('mhd'), names: [], keep: ['field', 'wind', 'jet'] }
];
// The two parts of Learn, by name (story.js: one of them is told at a time); which a stage belongs to; and its place in it (-1: none's)
export const TRACKS = { planets: STAGES, disk: PROCESSES };
export const trackOf = (id) => Object.keys(TRACKS).find((k) => TRACKS[k].some((s) => s.id === id)) || null;
export const stageAt = (id) => { const k = trackOf(id); return k ? TRACKS[k].findIndex((s) => s.id === id) : -1; };

// A place as a stage of this aspect frames it (tall); and whether it then looks at something other than the star
const framed = (place, aspect) => (place.tall && aspect < 0.8 ? { ...place, fitW: place.tall.fitW, view: { ...place.view, tx: place.tall.tx, ty: place.tall.ty } } : place);
export const looksAside = (place, aspect) => !!place && (!!place.view.p || !!place.view.sun || !!framed(place, aspect).view.tx);

// The distance at which a half-width w (au) around the point looked at fills the stage across, for a stage of width / height =
// aspect: the field of view is vertical, so a narrow stage needs the eye farther away.
export function fitDistance(place, aspect) {
  const d = place.view.d;
  if (!place.fitW || !(aspect > 0)) return d;
  return Math.max(d, place.fitW / (TAN * aspect));
}

// How far the eye stands to see the whole disk from the side, both its lit faces clear of its dark edge; nearer, as at the first
// view's distance, that edge fills the picture (the angle button and the rising move: ui.js angleTo, talk.js legs). disk: as below
const SIDE = { view: { d: 140 }, fitW: 40 };
export const sideD = (aspect, disk = 1) => disk * fitDistance(SIDE, aspect);

// The eye's view for a place: the planet's place looks at the planet (where it is now), its azimuth and its offsets in the frame
// turning with the planet (as the old engine's view following a planet: its viewOff), so that the eye stands where the place means
// whatever the planet's phase; waves: the planets' waves exaggerated (wavesOut); disk: the disk's radius over the old engine's 30 au
// (main.js diskK), which a place framed for the disk is scaled by.
// (a view about the planet is the place's for one at 10 au, scaled with the planet's orbit as its Hill sphere, its own disk and its
// gap are)
// around: the surroundings that the picture has ({ kind, dist, loss }), for where the Sun is and for how large the front is
export function placeView(at0, aspect, planet = { x: 10, y: 0 }, waves = false, disk = 1, around = AROUND_DEF) {
  const place = framed(at0, aspect), v = place.view, ph = v.p ? Math.atan2(planet.y, planet.x) : 0, c = Math.cos(ph), s = Math.sin(ph), k = v.p ? Math.hypot(planet.x, planet.y) / 10 : place.disk ? disk : place.front ? frontK(around) : 1;
  const at = v.p ? [planet.x, planet.y, 0] : v.sun ? sunAt(place.around === 'any' ? around.kind : place.around) : [0, 0, 0], ox = k * (v.tx || 0), oy = k * (v.ty || 0), d = k * fitDistance(place, aspect) * (waves && place.wavesOut || 1);
  return { az: v.az + ph * 180 / Math.PI, el: v.el, d, tx: at[0] + c * ox - s * oy, ty: at[1] + s * ox + c * oy, tz: at[2] + k * (v.tz || 0), roll: 0 };
}

// The scale: what the view's half-height at the point looked at is, in au. A landmark sits at its own size on the rail.
export const scaleOf = (d) => d * TAN;
export const distanceFor = (s) => s / TAN;

// The rail's landmarks: a size (au) and, on a click, the view that frames it (the eye keeps its direction unless one is given); disk:
// the disk's, whose size and view go with its radius (landmarkD, as placeView's disk). around: only in those surroundings. The snow line, the edge
// of the turbulent zone and a proplyd's front have the sizes and the views that they have with the page's first settings, and go with their own (main.js marksK).
export const LANDMARKS = [
  { id: 'galaxy', size: 3e9, view: { el: 42, d: 1.25e10 }, far: 1 },
  { id: 'near', size: 8e7, view: { el: 32, d: 2.9e8 }, far: 1 },
  { id: 'cloud', size: 5e5, view: { el: 16, d: 1.3e6 }, around: 'cloud' },
  { id: 'nebula', size: 7e5, view: { el: 12, d: 2.2e6 }, around: 'massive' },
  { id: 'cluster', size: 3e4, view: { el: 12, d: 9e4 }, around: 'massive' },
  { id: 'core', size: 1e4, view: { el: 12, d: 2.1e4 }, around: 'cloud' },
  { id: 'proplyd', size: 250, view: { el: 10, d: 820 }, around: 'massive' },
  { id: 'env', size: 400, view: { el: 14, d: 340 } },
  { id: 'disk', size: 30, view: { d: 53.8 }, disk: 1 },
  { id: 'planet', size: 10, view: { d: 14 } },
  { id: 'snow', size: 1.2, view: { d: 4.2 } },
  { id: 'mri', size: 0.22, view: { d: 0.78 } },
  { id: 'rim', size: 0.08, view: { d: 0.42 } },
  { id: 'mag', size: 0.05, view: { d: 0.15 } },
  { id: 'star', size: 0.0093, view: { d: 0.04 } }
];
// a landmark's distance for the disk's radius over 30 au, disk (main.js diskK), and for what others are over their size here, by (marksK: by their id)
export const landmarkD = (L, disk = 1, by = {}) => L.view.d * (L.disk ? disk : by[L.id] ?? 1);

// whether a landmark is there: the surroundings' in their own (around: 'cloud', 'massive' or null), the envelope but by a massive star; and not one
// that has no size now (by: null)
export const landmarkIn = (L, around, by = {}) => by[L.id] !== null && (L.far ? around !== null : L.around ? L.around === around : L.id !== 'env' || around !== 'massive');

// At some scales two landmarks are closer than one line of text. Mark just
// the nearest in logarithmic distance. The dots keep their exact positions.
export function nearestLandmark(d, disk = 1, around = null, by = {}) {
  let name = null, best = 0.18;
  for (const L of LANDMARKS) {
    if (!landmarkIn(L, around, by)) continue;
    const distance = Math.abs(Math.log10(landmarkD(L, disk, by) / d));
    if (distance < best) { name = L.id; best = distance; }
  }
  return name;
}
