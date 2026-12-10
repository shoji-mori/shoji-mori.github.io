// The nine places (the first Disk Lab's, with its owner's views), and the landmarks of the scale rail.

import { FOV } from './engine/camera.js';

const TAN = Math.tan(FOV * Math.PI / 360);

// view: the eye's direction (degrees) and distance (au) from the point looked at (t*; p: the planet's place is relative to the planet)
// fitW: the half-width (au) kept across on a narrow stage; show: what the place needs drawn; disk: framed for the disk's radius (its
// distance and fitW are for the old engine's 30 au, and go with the radius the model has: placeView's k)
export const PLACES = [
  { id: 'whole', view: { el: 38.63, az: 0.61, d: 53.8 }, fitW: 20, look: 'model', field: 1, disk: 1 },
  { id: 'wind', view: { el: 5, az: -80, d: 78 }, fitW: 22, look: 'model', field: 1 },
  { id: 'snow', view: { el: 30, az: -65, d: 9 }, fitW: 3.6, look: 'model' },
  // (the planet's place and the millimetre place: the old page's views, of a Jupiter at 3 au that they set (planets.js placePlanets);
  // a visitor's planet elsewhere is framed as far as its orbit is from 3 au: placeView)
  { id: 'planet', view: { p: 1, el: 30, az: 160, d: 1.6, tz: 0.12 }, fitW: 0.6, look: 'model', wavesOut: 2.5 },
  // (wavesOut: with the waves exaggerated the place is this many times farther, where they show (the old page's round 22u, the
  // owner's choice after a review of the stills, WAVES_OUT: its button changed next to nothing at the place's own distance))
  { id: 'mm', view: { el: 50, az: -65, d: 15 }, fitW: 6, look: 'mm' },
  { id: 'heat', view: { el: 6, az: -65, d: 2.4 }, fitW: 1.3, look: 'model', cut: { kind: 'half', q: 'T' } },
  { id: 'deadzone', view: { el: 24, az: -65, d: 3.4 }, fitW: 1.6, look: 'model', field: 1, cut: { kind: 'quarter', q: 'layers' } },
  { id: 'star', view: { el: 22, az: -65, d: 0.15 }, fitW: 0.07, look: 'model', field: 1 },
  { id: 'afar', view: { el: 14, az: -65, d: 340 }, look: 'model' }
];

export const placeById = (id) => PLACES.find((p) => p.id === id) || null;

// The distance at which a half-width w (au) around the point looked at fills the stage across, for a stage of width / height =
// aspect: the field of view is vertical, so a narrow stage needs the eye farther away.
export function fitDistance(place, aspect) {
  const d = place.view.d;
  if (!place.fitW || !(aspect > 0)) return d;
  return Math.max(d, place.fitW / (TAN * aspect));
}

// The eye's view for a place: the planet's place looks at the planet (where it is now), its azimuth and its offsets in the frame
// turning with the planet (as the old engine's view following a planet: its viewOff), so that the eye stands where the place means
// whatever the planet's phase; waves: the planets' waves exaggerated (wavesOut); disk: the disk's radius over the old engine's 30 au
// (main.js diskK), which a place framed for the disk is scaled by.
// (a view about the planet is the place's for one at 3 au, scaled with the planet's orbit as its Hill sphere, its own disk and its gap
// are)
export function placeView(place, aspect, planet = { x: 10, y: 0 }, waves = false, disk = 1) {
  const v = place.view, ph = v.p ? Math.atan2(planet.y, planet.x) : 0, c = Math.cos(ph), s = Math.sin(ph), k = v.p ? Math.hypot(planet.x, planet.y) / 3 : place.disk ? disk : 1;
  const at = v.p ? [planet.x, planet.y, 0] : [0, 0, 0], ox = k * (v.tx || 0), oy = k * (v.ty || 0), d = k * fitDistance(place, aspect) * (waves && place.wavesOut || 1);
  return { az: v.az + ph * 180 / Math.PI, el: v.el, d, tx: at[0] + c * ox - s * oy, ty: at[1] + s * ox + c * oy, tz: k * (v.tz || 0), roll: 0 };
}

// The scale: what the view's half-height at the point looked at is, in au. A landmark sits at its own size on the rail.
export const scaleOf = (d) => d * TAN;
export const distanceFor = (s) => s / TAN;

// The rail's landmarks: a size (au) and, on a click, the view that frames it (the eye keeps its direction unless one is given); disk:
// the disk's, whose size and view go with its radius (landmarkD, as placeView's disk).
export const LANDMARKS = [
  { id: 'env', size: 400, view: { el: 14, d: 340 } },
  { id: 'disk', size: 30, view: { d: 53.8 }, disk: 1 },
  { id: 'planet', size: 10, view: { d: 14 } },
  { id: 'snow', size: 1.2, view: { d: 4.2 } },
  { id: 'mri', size: 0.69, view: { d: 2.4 } },
  { id: 'rim', size: 0.08, view: { d: 0.42 } },
  { id: 'mag', size: 0.05, view: { d: 0.15 } },
  { id: 'star', size: 0.0093, view: { d: 0.04 } }
];
// a landmark's distance for the disk's radius over 30 au, disk (main.js diskK)
export const landmarkD = (L, disk = 1) => L.view.d * (L.disk ? disk : 1);
