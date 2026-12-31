// Positions in CSS pixels on the stage.

// Where the picture's middle, the point looked at, stands while the page's words or a panel cover a part of the stage: in the middle
// of what is left free, [across, up] from the stage's own middle in halves of its width and height (engine/camera.js at). A sheet
// across the stage leaves the picture what is above it, down from `top`; a card at the left of a phone held sideways (`beside`)
// leaves it what is between the two, up to `right`. Any other leaves the picture where it is.
// (told: beside a card of "how planets form" on a wide stage, the height of what stands at the foot: half the way to the middle of what is
// free, for the magnifier too stands at the right)
export function roomAt({ w, h }, sheet, { top, right, beside, told }) {
  if (!sheet) return [0, 0];
  if (sheet.left <= w / 2 && sheet.right > w / 2) return [0, Math.max(0, 1 - (top + sheet.top) / h)];
  if (told) return [Math.max(0, (sheet.right + right) / w - 1) / 2, Math.max(0, (told - top) / h)];
  return beside ? [Math.max(0, (sheet.right + right) / w - 1), 0] : [0, 0];
}

// What ties a name to its place: 'dot', a dot on the place itself with a line to the name, where the picture shows no mark of
// its own (the snow line's ring); 'line', a line alone to a thing that shows (the star, a planet, the jet), stopping LEAD_GAP
// short of it and outside a resolved star's disk; none for the name of a region (the wind). [x, y] at the place, [x, y] at the name.
const LEAD_GAP = 5, LEAD_PAD = 5;
export const DISK_OFF = 0.72;   // (a resolved disk's radius times this: how far its name moves out along each axis, about its 45 degrees)
function leadOf({ x, y }, mark, tx, ty, u, offset) {
  if (!mark) return null;
  const k = mark === 'dot' ? 0 : Math.min(1, (LEAD_GAP * u + offset / DISK_OFF) / Math.hypot(tx - x, ty - y));
  return [x + k * (tx - x), y + k * (ty - y), tx, ty];
}

// Label coordinates are in the same space as the boxes they avoid. u is a
// type unit in screen or image pixels. A resolved disk's offset (the star's,
// a planet's) follows the image scale, independently of enlarged lettering.
// The name of a region (no mark, no offset of its own) stands centred on its
// place, any other beside it: at the right first, or the left (label.left).
export function labelPosition({ x, y }, label, width, { w, h }, occupied, u = 1, offset = 0) {
  if (x < 0 || x > w || y < 0 || y > h) return null;
  // Looking straight down the jet, it can project onto the star. Keep
  // the first (more specific) name when two dots would mark the same spot.
  if (occupied.some(b => b.anchor && Math.hypot(b.anchor.x - x, b.anchor.y - y) < 10 * u)) return null;
  const dx = Math.max(10, label.dx) * u + offset, dy = label.dy * u - offset;
  const beside = [[x + dx, false], [x - dx - width, true]];
  if (label.left) beside.reverse();
  if (!label.mark && !label.dx) beside.unshift([x - width / 2, false]);
  for (const lift of dy ? [dy, -dy] : [0]) {
    for (const [X, flip] of beside) {
      const Y = y + lift;
      const left = X - (flip ? 3 : 11) * u, right = X + width + (flip ? 11 : 3) * u;
      const top = Y - 10 * u, bottom = Y + 10 * u;
      if (left < 0 || right > w || top < 0 || bottom > h) continue;
      if (occupied.some(b => left < b.right && right > b.left && top < b.bottom && bottom > b.top)) continue;
      const lead = leadOf({ x, y }, label.mark, flip ? X + width + LEAD_PAD * u : X - LEAD_PAD * u, Y, u, offset);
      return { x: X, y: Y, flip, left, right, top, bottom, anchor: { x, y }, lead };
    }
  }
  return null;
}

// where a number under a colour bar stands, at u of the bar's length: 0 with its middle at its place; near an end flush with that end
// (-1, 1), for its middle there would put half of a long number outside of the key
export const tickSide = (u) => (u > 0.93 ? 1 : u < 0.07 ? -1 : 0);
