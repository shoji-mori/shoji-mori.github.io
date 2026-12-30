// The eye: a point looked at (target), a direction from it (azimuth, elevation, in degrees), a distance (au), a roll.
// z is the disk's axis; the midplane is z = 0.

const RAD = Math.PI / 180;

export const FOV = 32;   // vertical field of view, degrees (as the first Disk Lab's, so that its views carry over)

// Whether an eye at the distance d (au) is close to the planet it follows, whose orbit is a: closer than the whole of that orbit is seen from
export const beside = (d, a) => d < 3.5 * a;

// A view turned about the disk's axis by d (rad): the point looked at and the azimuth turn with it, so the eye turns about the axis
// with all it sees (with the clock, a planet followed or the slow spin: engine.js turnStep; the path of a flight under way: view.js,
// video.js; a move's legs, set where it began: talk.js). Only what the view gives is turned: a flight's goal may leave out its
// azimuth or its point.
export function turned(v, d) {
  const o = { ...v };
  if (!d) return o;
  const c = Math.cos(d), s = Math.sin(d);
  if (v.az != null) { const az = v.az + d / RAD; o.az = az - 360 * Math.round(az / 360); }
  // (a point far outside the disk and its core, as the Sun is, does not go round with it: the eye turns about that point)
  if (v.tx != null || v.ty != null) {
    const x = v.tx || 0, y = v.ty || 0, w = 1 - Math.min(1, Math.max(0, Math.log(Math.hypot(x, y) / 2e4) / Math.log(100)));
    if (w >= 1) { o.tx = c * x - s * y; o.ty = s * x + c * y; } else if (w > 0) { const C = Math.cos(d * w), S = Math.sin(d * w); o.tx = C * x - S * y; o.ty = S * x + C * y; }
  }
  return o;
}

// The azimuth of a view's eye about the disk's axis, degrees: the view's own az while the point looked at is on the axis.
export function eyeAzOf(view) {
  const { pos } = cameraOf(view, 1);
  return Math.hypot(pos[0], pos[1]) > 1e-9 ? Math.atan2(pos[1], pos[0]) / RAD : view.az || 0;
}

// The azimuth a cut faces, opened from a view (engine.js setCut), degrees, and the one a link's cut has where it gives none
// (state.js): the eye's. But a quarter's ASIDE degrees further round for an eye that looks down on the disk, or up at it, by more
// than DOWN degrees: it stands just behind the quarter's left plane then (renderer.js CUT_TURN) and sees the disk end there at its
// edge, where from within the part cut away it saw along that face, unpainted, into the dark of the disk. A lower eye stays within
// that part: the disk's near side would hide the star from it.
const ASIDE = 9, DOWN = 18;
export function cutAzOf(view, kind) {
  const { pos } = cameraOf(view, 1), high = Math.abs(pos[2]) > Math.tan(DOWN * RAD) * Math.hypot(pos[0], pos[1]);
  return eyeAzOf(view) + (kind === 'quarter' && high ? ASIDE : 0);
}

// at: where the point looked at stands in the picture, [across, up] from its middle, in halves of its width and height (the middle
// when left out). The eye and its direction are the same wherever it stands: the picture is another piece of the same plane.
export function cameraOf(view, aspect, at = [0, 0]) {
  const { az = 0, el = 30, d = 50, roll = 0, tx = 0, ty = 0, tz = 0, fov = FOV } = view;
  const a = az * RAD, e = el * RAD, ce = Math.cos(e), se = Math.sin(e), ca = Math.cos(a), sa = Math.sin(a);
  const pos = [tx + d * ce * ca, ty + d * ce * sa, tz + d * se];
  const fwd = [-ce * ca, -ce * sa, -se];
  let right = [-sa, ca, 0];
  let up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
  if (roll) {
    // (the picture turned counterclockwise by the roll, degrees: the first Disk Lab's camera, its round 18a, L8178-8183)
    const c = Math.cos(roll * RAD), s = Math.sin(roll * RAD);
    const r2 = right.map((x, i) => c * x - s * up[i]), u2 = up.map((x, i) => s * right[i] + c * x);
    right = r2; up = u2;
  }
  const tanY = Math.tan(fov * RAD / 2);
  return { pos, right, up, fwd, tanX: tanY * aspect, tanY, at, basis: new Float32Array([...right, ...up, ...fwd]), d, az: a };
}
