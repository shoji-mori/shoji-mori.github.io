// The places of Disk Lab: where the camera goes, in which look, and what must be shown there for the text to be true.
// The views come from the (now archived) preview page's tour and presets (its disk3d.js, TOUR and VIEWS); distances are
// for a wide stage and are lengthened on narrow ones (see fitDistance). The text of each place is in words.js under the
// same id.
//
//   view    el, az (degrees), d (au); p: 1 follows the planet (az is then measured from the planet); tx, ty, tz (au): the point looked
//           at, off the star (or the planet), 0 unless given (round 22k)
//   fitW    half-width (au) that must stay in view across the stage; 0 when the subject sits at the centre
//   panW    (round 22k) on a stage narrower than high, the point looked at moved this far (au) to the picture's right: a cut's face,
//           there a fifth of the frame about the star, at the centre
//   look    the look the place is written for
//   field   the field lines drawn there (the engine's lines over the volume)
//   cut     null, or { slice: 1 (half) | 2 (quarter), sq } with sq one of T, rho, tau, layers, none
//   needs   bits of the engine's mode that the text describes (1 gas, 2 its small dust (the lit surface in the observed looks; the page
//           shows 1 and 2 as one, the gas), 4 pebbles, 8 wind, 16 planet,
//           32 envelope, 64 jet (round 8)); turned on when arriving, other bits left as the visitor set them
//   hides   bits turned off when arriving (default none; until round 7 the envelope everywhere but afar, as it showed only
//           from about 150 au: on a narrow stage the whole disk, seen from 135 au, showed a part of it. Round 8: it shows
//           faintly from 40 au and in full from afar, so it is left as the visitor set it)
//   action  the one control of the place (see app.js): 'asym', 'burst', 'waves', 'noplanet', or 'cut' (the quantities)

export const FOV = 32;   // the engine's vertical field of view (data-fov), degrees

export const PLACES = [
  // (round 8: the whole disk seen from 16 degrees, 22 before, so that its flared, lit surface and the dark band under it show)
  // (round 15a, the owner's link of 2026-11-04: from 38.6 degrees and 53.8 au, closer and higher, with the field lines; the near edge
  // leaves the picture at the bottom. fitW 20 au: the view kept on a stage at least 1.3 times as wide as high, as most places are,
  // and farther on a narrower one, so that the start's planet at 10 au and its gap stay across. It was 31 at 90 au: the whole disk
  // across down to 1.2)
  { id: 'whole', view: { el: 38.63, az: 0.61, d: 53.8 }, fitW: 20, look: 'model', field: 1, cut: null, needs: 1 | 2 | 4 | 8 },
  // (round 22u, the owner's choice after a review of the stills: from 5 degrees at 78 au, 10 at 60 before, so that both faces' wind and
  // jet are in the picture, the star still hidden, as the text says; from 10 degrees the lower face lay behind the disk's lane, and
  // the one-sided wind could not be compared)
  { id: 'wind', view: { el: 5, az: -80, d: 78 }, fitW: 22, look: 'model', field: 1, cut: null, needs: 1 | 2 | 8 | 64, action: 'asym' },
  { id: 'snow', view: { el: 30, az: -65, d: 9 }, fitW: 3.6, look: 'model', field: 0, cut: null, needs: 1 | 2 | 4, action: 'burst' },
  // (round 22k, the visual review: looking 0.12 au above the planet, so that on a wide stage the crest of the gap's lit outer wall, which
  // the text speaks of, is in the picture: it was cut by the top edge)
  { id: 'planet', view: { p: 1, el: 30, az: 160, d: 1.6, tz: 0.12 }, fitW: 0.6, look: 'model', field: 0, cut: null, needs: 1 | 2 | 4 | 16, action: 'waves' },
  { id: 'mm', view: { el: 50, az: -65, d: 15 }, fitW: 6, look: 'mm', field: 0, cut: null, needs: 4 | 16, action: 'noplanet' },
  { id: 'heat', view: { el: 6, az: -65, d: 2.4 }, fitW: 1.3, panW: 0.65, look: 'model', field: 0, cut: { slice: 1, sq: 'T' }, needs: 1 | 2, action: 'cut' },
  // (round 22u, the owner's choice: with the field lines, which the text says bend in the accretion layer; none before)
  { id: 'deadzone', view: { el: 24, az: -65, d: 3.4 }, fitW: 1.6, panW: 0.8, look: 'model', field: 1, cut: { slice: 2, sq: 'layers' }, needs: 1 | 2, action: 'cut' },
  { id: 'star', view: { el: 22, az: -65, d: 0.15 }, fitW: 0.07, look: 'model', field: 1, cut: null, needs: 1 | 2 },
  { id: 'afar', view: { el: 14, az: -65, d: 340 }, fitW: 0, look: 'model', field: 0, cut: null, needs: 1 | 2 | 8 | 32 | 64 }
];

export const placeById = (id) => PLACES.find((p) => p.id === id) || null;

// The distance at which a half-width w (au) around the point looked at fills the stage across, for a stage of
// width / height = aspect: the engine's field of view is vertical, so a narrow stage needs the camera farther away.
export function fitDistance(place, aspect) {
  const d = place.view.d;
  if (!place.fitW || !(aspect > 0)) return d;
  return Math.max(d, place.fitW / (Math.tan(FOV * Math.PI / 360) * aspect));
}

// The engine's state for arriving at a place (diskSet keys), given the components shown now and the stage's aspect.
export function placeState(place, mode, aspect) {
  // (round 18a: a place's view is unrolled, roll 0)
  // (round 22k: the point looked at, view.t*, and on a narrow stage a cut's face at the centre, panW along the picture's right, which
  // for an unrolled view at azimuth az is (-sin az, cos az, 0))
  const v = place.view, pan = place.panW && aspect > 0 && aspect < 1 ? place.panW : 0, az = v.az * Math.PI / 180;
  const st = { p: v.p ? 1 : 0, el: v.el, az: v.az, d: Math.round(fitDistance(place, aspect) * 1000) / 1000,
    tx: Math.round(((v.tx ?? 0) - pan * Math.sin(az)) * 1000) / 1000, ty: Math.round(((v.ty ?? 0) + pan * Math.cos(az)) * 1000) / 1000, tz: v.tz ?? 0,
    roll: 0, look: place.look, field: place.field, mode: (mode | place.needs) & ~(place.hides ?? 0) };
  if (place.cut) { st.slice = place.cut.slice; st.sq = place.cut.sq; } else st.slice = 0;
  return st;
}
