// The glass (style.css, "the glass"): what the page's script does for it. Where the browser can bend the picture behind a surface
// (Chromium, which takes an SVG filter as a backdrop filter: html.lg-lens), the clear glass's own lens at its edge; the light on the
// clear glass where the pointer is or presses; the press itself; the dock's selection, a pill sliding between its buttons; the panel
// grown from the dock's button that opened it. The live page's ui.js calls glass() once, the stills' stills.js glass({ lens: false });
// it is the same glass without it, but for these.

const NS = 'http://www.w3.org/2000/svg';
// The surfaces lensed: the clear glass, the small controls on the picture, where Liquid Glass's bending shows and is cheap. Not the
// regular glass, large and carrying words, under a blur that hides most of a lens: in the test Chrome (2026-12-09; 1280 x 800 at 2x,
// the show panel open, the view turning; six 3 s turns of each way, in rotation, over two runs: their mean and spread) the page ran
// at 59.5 +- 4.5 frames a second with the clear glass lensed, 58.4 +- 3.3 with no lens, 55.2 +- 6.2 with every surface lensed, the
// last's 95th-percentile frame 62 ms where the others' was 50 (the frame rates' difference within the spread, the long frames not)
const LENS = '.lg.clear';

// Whether this browser takes an SVG filter as a backdrop filter: Chromium's (Chrome, Edge, Opera, Brave, Samsung Internet), not in the
// standard. Safari and Firefox parse the url() and then draw no backdrop at all, so they are never given one (the glass's blur and
// tint stay theirs): Chromium is known by its brands, which only Chromium gives; an iPhone's browsers are all Safari's.
function lensable() {
  const ua = navigator.userAgentData, brands = ua && ua.brands;
  if (!brands || !brands.some((b) => /Chromium/.test(b.brand))) return false;
  try { return CSS.supports('backdrop-filter', 'url(#a)'); } catch { return false; }
}

// The bezel's lens: the displacement across it, a share of its largest, from its outer edge (t = 0) to its inner side (t = 1), at
// 64 steps. Its glass is a convex squircle, height (1 - (1 - t)^4)^(1/4) times the bezel's width, on a base a quarter as thick: a ray
// straight down is bent at its top into glass of index 1.5 (Snell) and carried down through the glass to the picture under it (the
// physics of kube.io's "Liquid Glass in the Browser: Refraction with CSS and SVG", 2025). The steep outer part bends most: the
// displacement is largest at the edge and falls to a third of that a quarter of the way in, to a twelfth half way, so that the glass
// looks thin and its rim magnifies.
const BEZEL = (() => {
  const SQ = (t) => Math.pow(1 - Math.pow(1 - t, 4), 0.25), N = 64, out = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const t = Math.max(i / N, 1e-4), a = Math.max(0, t - 1e-4), b = Math.min(1, t + 1e-4);
    const th1 = Math.atan((SQ(b) - SQ(a)) / (b - a)), th2 = Math.asin(Math.sin(th1) / 1.5);
    out[i] = (0.25 + SQ(t)) * Math.tan(th1 - th2);
  }
  const top = Math.max(...out);
  return out.map((v) => v / top);
})();
const bezelAt = (t) => { const x = Math.min(Math.max(t, 0), 1) * 64, i = Math.min(63, Math.floor(x)); return BEZEL[i] + (BEZEL[i + 1] - BEZEL[i]) * (x - i); };

// The lens: its bezel's width and the most it moves the picture (CSS px)
const BEZEL_W = 16, MOST = 9;

// A surface's corners, its computed radii (px; a per cent of the shorter side), reduced together where they overlap as CSS does
// (a capsule's 999px: half its height): top left, top right, bottom right, bottom left
function cornersOf(el, w, h) {
  const cs = getComputedStyle(el);
  const r = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => {
    const v = cs[`border${k}Radius`].split(' ')[0];
    return v.endsWith('%') ? parseFloat(v) / 100 * Math.min(w, h) : parseFloat(v) || 0;
  });
  const f = Math.min(1, w / Math.max(r[0] + r[1], 1e-6), w / Math.max(r[3] + r[2], 1e-6), h / Math.max(r[0] + r[3], 1e-6), h / Math.max(r[1] + r[2], 1e-6));
  return r.map((x) => x * f);
}

// A surface's displacement map, for feDisplacementMap (red the x, green the y; 128 none, 255 and 1 the largest each way: 128 + 127 u),
// at one pixel a CSS pixel (the filter stretches it to the device's, and the blur after it smooths it): over the bezel, the picture
// is taken from further inside, along the edge's inward normal (in the corners, toward their centres), so that nothing outside the
// box is read (a backdrop holds only what is under the box). w, h: the box (CSS px); R: its corners; b: the bezel's width. The
// rounded box's distance and normal as in Inigo Quilez's sdRoundBox; only the bands near the edges are computed, the rest is none.
function lensMap(cv, w, h, R, b) {
  const W = Math.max(1, Math.round(w)), H = Math.max(1, Math.round(h));
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }), img = g.createImageData(W, H), d = img.data;   // (kept by the CPU: the GPU's would be read back, below, only once it has done all it was sent, 0.6 s in a first visit)
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 128; d[i + 3] = 255; }
  const span = Math.ceil(Math.max(...R) + b), hw = W / 2, hh = H / 2;
  for (let y = 0; y < H; y++) {
    const py = y + 0.5 - hh, all = y < b || y >= H - b, reach = all ? W : Math.min(W, y < span || y >= H - span ? span : Math.ceil(b));
    for (let x = 0; x < W; x++) {
      if (!all && x >= reach && x < W - reach) { x = W - reach - 1; continue; }
      const px = x + 0.5 - hw, r = px > 0 ? (py > 0 ? R[2] : R[1]) : (py > 0 ? R[3] : R[0]);
      const qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r;
      let dist, nx, ny;
      if (qx > 0 && qy > 0) { const L = Math.hypot(qx, qy); dist = L - r; nx = Math.sign(px) * qx / L; ny = Math.sign(py) * qy / L; }
      else if (qx > qy) { dist = qx - r; nx = Math.sign(px); ny = 0; }
      else { dist = qy - r; nx = 0; ny = Math.sign(py); }
      if (dist > 0 || -dist >= b) continue;   // (outside the corner's curve, or past the bezel)
      const u = bezelAt(-dist / b), o = 4 * (y * W + x);
      d[o] = Math.round(128 - 127 * u * nx);
      d[o + 1] = Math.round(128 - 127 * u * ny);
    }
  }
  g.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}

const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const frame = () => new Promise((ok) => requestAnimationFrame(ok));

// The lenses: an SVG filter for each surface (its map an feImage, then the displacement), made for the surface's size and corners
// and made again when its size changes (a ResizeObserver, its changes taken once an animation frame). Under the map a flood of
// 128, none: where the map is not, or not yet loaded, the picture is not moved (a missing map would read as black, which moves
// the whole picture by half the displacement's scale). A surface takes its filter (class `lensed`, its url in --lg-lens:
// style.css) once its first map is loaded; while a new one is made the old one is stretched to the new size. Of the maps made
// for a surface only the last asked for is put in, whatever order they come in. color-interpolation-filters sRGB: the map's 128
// is read as it is written, not as a linear value (which would move everything).
function lenses() {
  const defs = svg('svg', { 'aria-hidden': 'true', width: '0', height: '0' });
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.append(defs);
  const cv = document.createElement('canvas'), all = new Map(), due = new Set();
  let n = 0, queued = false;
  const add = (el) => {
    if (all.has(el)) return;
    const id = `lg${++n}`, f = svg('filter', { id, x: '0', y: '0', width: '1', height: '1', filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    const flat = svg('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' });
    const im = svg('feImage', { x: '0', y: '0', width: '1', height: '1', preserveAspectRatio: 'none', result: 'drawn' });
    const map = svg('feComposite', { in: 'drawn', in2: 'flat', operator: 'over', result: 'map' });
    const dm = svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: '0', xChannelSelector: 'R', yChannelSelector: 'G' });
    f.append(flat, im, map, dm);
    defs.append(f);
    all.set(el, { id, f, im, dm, w: 0, h: 0, made: '', want: '' });
    ro.observe(el, { box: 'border-box' });
  };
  const drop = (el) => { const s = all.get(el); if (!s) return; ro.unobserve(el); s.f.remove(); all.delete(el); due.delete(el); };
  // (the filter's region and its map's place: the box's size, the map stretched to it)
  const fit = (s, w, h) => { for (const e of [s.f, s.im]) { e.setAttribute('width', String(w)); e.setAttribute('height', String(h)); } };
  const make = async (el) => {
    const s = all.get(el);
    if (!s || s.w < 4 || s.h < 4) return;
    const R = cornersOf(el, s.w, s.h), key = [Math.round(s.w), Math.round(s.h), ...R.map((r) => r.toFixed(1))].join(' ');
    s.want = key;
    if (key === s.made) return;
    const w = s.w, h = s.h, b = Math.min(BEZEL_W, Math.min(w, h) / 2), url = lensMap(cv, w, h, R, b), pic = new Image();
    pic.src = url;
    try { await pic.decode(); } catch { return; }
    if (s.want !== key) return;   // (another size asked for since: its own map comes)
    s.im.setAttribute('href', url);
    fit(s, w, h);
    // (feDisplacementMap moves by scale (C - 0.5): 128 + 127 u gives (0.498 u + 0.002) scale)
    s.dm.setAttribute('scale', (MOST / 0.498).toFixed(2));
    s.made = key;
    if (!el.classList.contains('lensed')) {
      await frame(); await frame();
      if (!all.has(el)) return;
      el.style.setProperty('--lg-lens', `url(#${s.id})`);
      el.classList.add('lensed');
    }
  };
  const run = () => { queued = false; for (const el of due) make(el); due.clear(); };
  const ro = new ResizeObserver((entries) => {
    for (const en of entries) {
      const s = all.get(en.target), box = en.borderBoxSize && en.borderBoxSize[0];
      if (!s) continue;
      const w = box ? box.inlineSize : en.target.offsetWidth, h = box ? box.blockSize : en.target.offsetHeight;
      if (w < 1 || h < 1) continue;   // (hidden: its lens kept for when it is shown)
      s.w = w; s.h = h;
      if (s.made) fit(s, w, h);
      due.add(en.target);
    }
    if (due.size && !queued) { queued = true; requestAnimationFrame(run); }
  });
  for (const el of document.querySelectorAll(LENS)) add(el);
  // (a surface made later, the opening's Skip, with the opening's player after this and again at each replay; one taken away
  // takes its filter with it)
  const later = document.getElementById('opening');
  if (later) new MutationObserver((ms) => {
    for (const m of ms) {
      for (const el of m.removedNodes) drop(el);
      for (const el of m.addedNodes) if (el.nodeType === 1 && el.matches(LENS)) add(el);
    }
  }).observe(later, { childList: true });
}

// The light on the clear glass where the pointer is: its place in the surface under the pointer, --lx and --ly, once an animation
// frame; style.css draws it while the surface is hovered (a mouse, a pen) or pressed (.lit: press). A finger's moves light it only
// while it is down on the glass.
const at = (el, x, y) => {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--lx', `${(x - r.left).toFixed(0)}px`);
  el.style.setProperty('--ly', `${(y - r.top).toFixed(0)}px`);
};
function light() {
  let el = null, x = 0, y = 0, queued = false;
  const put = () => { queued = false; if (el && el.isConnected) at(el, x, y); };
  document.addEventListener('pointermove', (ev) => {
    const g = ev.target.closest ? ev.target.closest('.lg.clear') : null;
    if (!g || (ev.pointerType === 'touch' && !g.classList.contains('lit'))) return;
    el = g; x = ev.clientX; y = ev.clientY;
    if (!queued) { queued = true; requestAnimationFrame(put); }
  }, { passive: true });
}

// The press: while a pointer of any kind is down on a control, the class `pressed` on it (style.css "the press": the clear glass's
// controls swell, what lies flat on the regular glass gives a little), and on the clear glass under it `lit`, its light where it was
// pressed; on the dock, `press-sel` while the open panel's button is pressed (its pill swells with it). A class rather than :active,
// which iOS gives only where there are touch listeners. Taken in the capture phase: a control that stops its pointer's events (the
// opening's Skip stops its pointerup) still lets go.
const PRESS = '.chip, .brand .site, #dock button, .seg button, .moves button, .places button, .swb, .scene button, .planet .x, #caption .close, #probe .x';
function press() {
  let held = null, lit = null, dock = null, id = null;
  const end = (ev) => {
    if (ev && ev.pointerId !== undefined && id !== null && ev.pointerId !== id) return;
    if (held) held.classList.remove('pressed');
    if (lit) lit.classList.remove('lit');
    if (dock) dock.classList.remove('press-sel');
    held = lit = dock = id = null;
  };
  document.addEventListener('pointerdown', (ev) => {
    end();
    if (ev.button > 0) return;   // (the main button, a finger, a pen's tip)
    const t = ev.target.closest ? ev.target : null;
    if (!t) return;
    id = ev.pointerId;
    const c = t.closest(PRESS);
    if (c && !c.disabled) {
      held = c;
      c.classList.add('pressed');
      if (c.matches('#dock button[aria-expanded="true"]')) { dock = c.parentElement; dock.classList.add('press-sel'); }
    }
    const g = t.closest('.lg.clear');
    if (g) { lit = g; at(g, ev.clientX, ev.clientY); g.classList.add('lit'); }
  }, { capture: true, passive: true });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, end, { capture: true, passive: true });
  window.addEventListener('blur', () => end());
}

// The dock's selection: the open panel's button marked by a pill under it (#dock::after), which slides from one button to the next
// as Liquid Glass's tab bars do; it appears in place when a panel opens from none (no slide from where the last one was), and is
// put in place without a slide when the dock's size changes (its words in another language, a narrower window).
function pill() {
  const dock = document.getElementById('dock');
  if (!dock) return;
  let was = null;
  const place = (still) => {
    const b = dock.querySelector('button[aria-expanded="true"]');
    if (!b || !b.offsetWidth) { dock.classList.remove('pill'); was = null; return; }
    const jump = still || !was;
    if (jump) dock.classList.add('pill-jump');
    dock.style.setProperty('--pill-x', `${b.offsetLeft}px`);
    dock.style.setProperty('--pill-w', `${b.offsetWidth}px`);
    if (jump) { void dock.offsetWidth; dock.classList.remove('pill-jump'); }
    dock.classList.add('pill');
    was = b;
  };
  dock.classList.add('pilled');
  new MutationObserver(() => place(false)).observe(dock, { subtree: true, attributes: true, attributeFilter: ['aria-expanded'] });
  new ResizeObserver(() => { if (was) place(true); }).observe(dock);
  place(false);
}

// The panel grown from the dock's button that opened it (its entrance, style.css #panel's animation, about this point): the
// button's centre in the panel's own frame, before its transforms (its layout box: offsetLeft, offsetTop within #app)
function grow() {
  const panel = document.getElementById('panel'), dock = document.getElementById('dock');
  if (!panel || !dock) return;
  new MutationObserver(() => {
    if (panel.hidden) return;
    const b = dock.querySelector('button[aria-expanded="true"]');
    if (!b) return;
    const r = b.getBoundingClientRect();
    panel.style.setProperty('--grow-x', `${(r.left + r.width / 2 - panel.offsetLeft).toFixed(0)}px`);
    panel.style.setProperty('--grow-y', `${(r.top + r.height / 2 - panel.offsetTop).toFixed(0)}px`);
  }).observe(panel, { attributes: true, attributeFilter: ['hidden', 'class'] });
}

// glass({ lens }): once for the page (a second call only takes the lens away). lens false: no lens, the stills' (stills.js), which
// are for browsers that draw in software, where an SVG filter on the backdrop would be the CPU's work each frame.
let done = false, noLens = false;
export function glass({ lens = true } = {}) {
  const root = document.documentElement;
  if (!lens) { noLens = true; root.classList.remove('lg-lens'); }
  if (done) return;
  done = true;
  const plain = matchMedia('(prefers-reduced-transparency: reduce)');
  // (the lens where the browser has it and the visitor has not asked for less transparency: then no glass at all, style.css)
  if (!noLens && lensable()) {
    const on = () => root.classList.toggle('lg-lens', !plain.matches && !noLens);
    on();
    plain.addEventListener('change', on);
    lenses();
  }
  light();
  press();
  pill();
  grow();
}
