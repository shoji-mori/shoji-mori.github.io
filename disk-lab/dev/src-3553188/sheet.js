// A sheet put away with the finger, on a phone, where the panel and a place's words stand over the foot of the picture: the sheet
// goes down with the finger and, let go far enough or while it moves fast, goes on its way and is closed; else it springs back. Its
// cross does the same, and for the panel a touch on the picture. (The style leaves these drags to the page, touch-action, and marks
// the sheet with a pill at its top: style.css.)

const SLOP = 6;                // px: a tap that shakes leaves the sheet where it is
const FAR = 72, FAST = 0.5;    // px, and px/ms: let go past the one, or faster than the other, it is closed

// el: the sheet; by: the part of it the finger takes; shown(): what it shows, null where it is not to be put away now; away(): closes
// it; still(): whether the visitor wants no motion. Not from a button or a link, nor from words that scroll (.scrolls).
export function putAway(el, by, { shown, away, still }) {
  let drag = null;
  by.addEventListener('pointerdown', (ev) => {
    const what = drag || ev.pointerType === 'mouse' || ev.target.closest('button, a, .scrolls') ? null : shown();
    if (!what) return;
    drag = { id: ev.pointerId, y: ev.clientY + SLOP, what, down: 0, past: [[ev.timeStamp, 0]] };
    by.setPointerCapture(ev.pointerId);
  });
  by.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    drag.down = Math.max(0, ev.clientY - drag.y);
    drag.past = [...drag.past.filter(([t]) => ev.timeStamp - t < 100), [ev.timeStamp, drag.down]];
    el.style.translate = `0 ${drag.down}px`;
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const { what, down, past: [[t, y]] } = drag, fast = (down - y) / Math.max(ev.timeStamp - t, 1) > FAST;
    drag = null;
    el.style.translate = '';
    if (!down) return;
    const from = { translate: `0 ${down}px`, opacity: 1 };
    if (ev.type !== 'pointerup' || !(down > FAR || (fast && down > SLOP))) {
      if (!still()) el.animate([from, { translate: '0 0', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.25,1.2,.5,1)' });
      return;
    }
    if (still()) { away(); return; }
    // (closed at the end of its way, unless it was closed or shows something else by then)
    const go = el.animate([from, { translate: `0 ${down + 90}px`, opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
    go.onfinish = () => { if (shown() === what) away(); go.cancel(); };
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) by.addEventListener(type, end);
}
