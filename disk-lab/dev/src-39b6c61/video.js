// The video (the first Disk Lab's round 11b: its sizes, rates, limits and words): an MP4 file, H.264 through WebCodecs' VideoEncoder
// and the old page's own writer (mp4.js), of the scenes in order (with none of one's own, the places), a hold at each and the
// presenter's flights between them, or of one of the talk's moves; for slides. Each frame is drawn to its end at the video's size
// (engine.js manualOn and shot), not in real time, on the video's own time: the flights along the presenter's paths at its pace
// (view.js flightPath), the model's clock, the look's dip, the field lines' fade and the exposure moving on by 1/fps a frame. A hold's
// picture is refined as the page refines a still, two more passes a frame up to the still's own. Each frame carries the picture's
// lettering and the site's mark (lettering.js), as a saved picture, on a stage EX_CSS_H CSS px high whatever the window: the same
// video from any window. What a step asks of the worker (the model made again, a look's tables, the cut's face) is waited for before
// the next frame, so that a video is the same on any computer. The page is put back as it was at the end, on a cancel or a failure.
// For laptops and desktops, as the presenter (style.css .present-only); not with reduced motion, where the page cuts the flights and
// the fades.

import { flightPath } from './view.js';
import { turned } from './engine/camera.js';
import { PLACES, placeView } from './places.js';
import { MOVES, TIMELAPSE, LOOK_MS, LOOK_TOUR } from './talk.js';
import { QUALITY, BAND_MS } from './engine/engine.js';
import { mp4Parts } from './mp4.js';
import { markShown, markPicture } from './share.js';
import { letter, bigLettering } from './lettering.js';

// Offline export can take minutes with the tab in front. Keep it opt-in while the reported stalls are unresolved.
export const videoOffered = () => new URLSearchParams(location.search).get('video') === '1';

export const EX_SIZE = { 720: [1280, 720], 1080: [1920, 1080], 2160: [3840, 2160] }, EX_FPS = [30, 60], EX_HOLD = [2, 3, 5];
// (the frame's stage, CSS px high: the lettering and the lines as on a laptop's stage, at 1, 1.5 and 3 pixels a CSS pixel)
const EX_CSS_H = 720;
// (bits a second at 30 and 60 frames a second, variable: dark gradients band at low rates in 8-bit 4:2:0; and the H.264 level each
// size and rate needs, 3.1 / 3.2, 4.0 / 4.2, 5.1 / 5.2; High profile, else Main, else Constrained Baseline)
const EX_RATE = { 720: [8e6, 12e6], 1080: [16e6, 24e6], 2160: [50e6, 80e6] }, EX_LEVEL = { 720: ['1f', '20'], 1080: ['28', '2a'], 2160: ['33', '34'] };
// (the encoded frames are kept in memory until the file is written: a plan over EX_MAX_BYTES at its rate is refused, and one whose
// frames come to more than 1.25 times it is stopped; at most EX_MAX_FRAMES frames, 4 minutes at 30 a second; a key frame each 2 s)
const EX_MAX_FRAMES = 7200, EX_MAX_BYTES = 1.5e9, EX_KEY_S = 2;
// (the frames averaged a video's frame, by the page's quality, whose still averages 12, 20, 28 and 40: a frame is seen for 1/30 s)
const EX_SPP = { low: 2, mid: 4, high: 8, max: 16 };
// (a look's march against the model look's, a pixel, for the estimate where the look has not been drawn on this computer: the
// engine's own measures of each still in the test Chrome, the model's 36 ns a pixel there)
const EX_RATIO = { model: 1, optical: 0.31, mir: 0.58, mm: 0.78, 'co:chan': 1.22, 'co:m1': 3.35, 'co:m0': 3.83 };
const FRAME_MS = 1000 / 60;   // (an animation frame, for the estimate)

const KEEP = 'dl-dev-video';
export const VIDEO_OK = typeof VideoEncoder === 'function' && typeof VideoFrame === 'function';

// the choices, kept on the device: what (the scenes, or a move), the size, the frame rate, the hold
export function videoOpt() {
  const o = { what: 'scenes', size: '1080', fps: 30, hold: 3 };
  try {
    const v = JSON.parse(localStorage.getItem(KEEP) || 'null');
    if (v && (v.what === 'scenes' || MOVES.includes(v.what))) o.what = v.what;
    if (v && EX_SIZE[v.size]) o.size = String(v.size);
    if (v && EX_FPS.includes(v.fps)) o.fps = v.fps;
    if (v && EX_HOLD.includes(v.hold)) o.hold = v.hold;
  } catch { /* the defaults */ }
  return o;
}
export function setVideoOpt(p) { try { localStorage.setItem(KEEP, JSON.stringify({ ...videoOpt(), ...p })); } catch { /* this visit only */ } }

// ---- the plan ----
// A video's steps, from the state now: 'start' (set at once, before the first frame), 'fly' (what is set as it leaves, then the
// flight's frames to where its `to` says from the view it leaves, and its arrival's part), 'hold' (s seconds), 'at' (a change at a
// frame: the clock's time-lapse, a look). Each step's look is told, for the estimate.
function stepsOf(app, what, hold, aspect) {
  const t = app.talk, k = t.k, out = [], kind = (st) => (st.look === 'co' ? 'co:' + st.co.mode : st.look);
  if (what === 'scenes' && t.scenes.length) {
    t.scenes.forEach((sc, i) => {
      const st = t.stateOf(sc), to = () => (st.view ? { to: st.view, o: { pace: k } } : null);
      out.push({ kind: i ? 'fly' : 'start', set: () => t.before(st), to, look: kind(st) }, { kind: 'hold', s: hold });
    });
  } else if (what === 'scenes') {
    PLACES.forEach((p, i) => {
      const to = () => ({ to: placeView(p, aspect, app.planetAt(), app.state.waves, app.diskK(), app.state.around.kind), o: { pace: k } });
      out.push({ kind: i ? 'fly' : 'start', set: () => { app.placeShows(p); return null; }, to, look: p.look || null }, { kind: 'hold', s: hold });
    });
  } else if (what === 'timelapse') {
    const was = { speed: app.engine.clock.speed, run: app.engine.clock.run };
    out.push({ kind: 'at', set: () => app.setClock({ speed: TIMELAPSE.speed, run: true }), run: true }, { kind: 'hold', s: TIMELAPSE.ms / 1000 / k },
      { kind: 'at', set: () => app.setClock(was), run: was.run }, { kind: 'hold', s: hold });
  } else if (what === 'looks') {
    const order = LOOK_TOUR.filter((l) => l !== app.state.look).concat(app.state.look);
    order.forEach((l, i) => out.push({ kind: 'at', set: () => app.setLook(l), look: l }, { kind: 'hold', s: i < order.length - 1 ? LOOK_MS / 1000 / k : hold }));
  } else if (MOVES.includes(what)) {
    // (each leg's place turned as far as the eye has turned with a planet followed since the move began, as the page's: talk.js move)
    const turn0 = app.engine.turn;
    for (const leg of t.legs(what)) out.push({ kind: 'fly', set: () => { t.leave(leg); return null; }, to: () => ({ to: turned(leg.to, app.engine.turn - turn0), o: leg.o }) });
    out.push({ kind: 'hold', s: hold });
  }
  return out;
}

// what a flight's frames are: f of them, the arrival the last (view.js flightPath's time, whole frames)
const flightOf = (cur, g, fps) => { const P = flightPath(cur, g.to, g.o); return { P, f: Math.max(1, Math.round(P.T * fps / 1000)) }; };

// The video's plan from the choices and the page now: its frames (an estimate where a flight starts where the one before it ends,
// and the planet's place where the planet is now), each frame's time here (per), its seconds, bytes and the whole time it will take
// here (ms), or why it cannot be made ('why').
export function planVideo(app, o = videoOpt()) {
  const [w, h] = EX_SIZE[o.size] || EX_SIZE[1080], fps = o.fps, e = app.engine, out = { ...o, w, h, frames: 0, why: '' };
  out.why = !VIDEO_OK ? 'noEncoder' : app.reduce ? 'noMotion' : e.lost ? 'lost' : support[o.size + '@' + fps] === null ? 'codec' : '';
  if (out.why) return out;
  const gl = e.r.gl, most = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
  if (w > most || h > most) return { ...out, why: 'gpu' };
  const steps = stepsOf(app, o.what, o.hold, w / h), level = QUALITY[e.quality] ? e.quality : 'high';
  if (!steps.length) return { ...out, why: 'none' };
  const spp = EX_SPP[level], full = Math.max(spp, QUALITY[level].spp), scale = Math.min(1, Math.sqrt(QUALITY[level].px * 1e6 / (w * h)));
  // Each frame's time, as the engine draws it, in animation frames (FRAME_MS): a video's frames are drawn as the page's stills, in
  // bands of BAND_MS of the GPU's work at most, one let through an animation frame (a band's fence is seen signalled only at a frame:
  // longer bands, 48 ms, made no frame quicker), nb of them a pass; a picture's second pass sent alone, each band once the one before
  // is seen drawn (engine.js bandReady: their times measured); the read back, the lettering and the encoder some three frames after
  // passes, half a frame after none. A picture is drawn anew at a flight's frames, a running clock's and a new look's first; a hold
  // refines it by two passes a frame up to the still's own (makeVideo). Measured in the test Chrome: a look's
  // change 0.53 s planned 0.52, a refining frame 80 ms planned 83, a running clock's 305 ms planned 367. (The march's cost changes
  // with the view several times over, near the star and in the cuts, where these times are the view's now: the progress takes them
  // as shares and scales them by the frames' own, ui.js videoProgress.)
  const nb = (k) => Math.max(1, Math.ceil(passMs(e, k, w * h * scale * scale) / BAND_MS));
  const per = [];
  let cur = { ...e.view }, look = kindNow(app), clock = e.clock.run, n = 0, sw = -1;
  const frame = (to, anew) => {
    if (anew) n = 0;
    const p = Math.max(0, to - n), alone = n < 2 && to >= 2 ? nb(look) + 1 : 0;
    n = Math.max(n, to);
    per.push((p * nb(look) + alone + (p ? 3 : 0.5)) * FRAME_MS);
  };
  for (const s of steps) {
    if (s.kind === 'start') { const g = s.to(); if (g) cur = flightPath(cur, g.to, { duration: 1 }).to; if (s.look) look = s.look; }
    else if (s.kind === 'fly') {
      // (the gas line's look, from another, is taken on arrival: talk.js before)
      const g = s.to(), late = !!s.look && s.look.startsWith('co') && !look.startsWith('co');
      if (s.look && !late) look = s.look;
      if (g) { const { P, f } = flightOf(cur, g, fps); for (let j = 0; j < f; j++) frame(spp, true); cur = P.to; }
      if (late) { look = s.look; sw = 0; }
    } else if (s.kind === 'at') { if (s.look && s.look !== look) { look = s.look; sw = 0; } if (s.run != null) clock = s.run; }
    else if (s.kind === 'hold') {
      const f = Math.round(s.s * fps);
      for (let j = 0; j < f; j++) frame(clock ? spp : Math.min(full, spp + 2 * j), clock || j === sw);
      sw = -1;
    }
  }
  const nf = Math.max(per.length, 1);
  // (and before the frames the first state settled on the wall clock: its still, the exposure, half a second's checks)
  const ms = per.reduce((a, b) => a + b, 0) + ((full + 1) * nb(kindNow(app)) + 30) * FRAME_MS;
  const rate = EX_RATE[o.size][fps === 60 ? 1 : 0];
  Object.assign(out, { frames: nf, seconds: Math.round(10 * nf / fps) / 10, spp, scale, level, rate, bytes: Math.round(rate * nf / fps / 8), ms, per });
  out.why = nf > EX_MAX_FRAMES ? 'long' : out.bytes > EX_MAX_BYTES ? 'big' : '';
  return out;
}
// whether the browser has been asked about a size and rate's encoder (videoConfig)
export const videoAsked = (size, fps) => (size + '@' + fps) in support;
const kindNow = (app) => (app.state.look === 'co' ? 'co:' + app.state.co.mode : app.state.look);
// a pass of the march at px pixels (ms): the engine's measure of this look on this computer (engine.js bandCost: ms a pixel down the
// picture), else the model look's times EX_RATIO, else a guess
function passMs(e, kind, px) {
  const mean = (k) => { const c = e.cost.get(k); if (!c) return NaN; let s = 0, n = 0; for (const x of c) if (x > 0) { s += x; n++; } return n ? s / n : NaN; };
  const own = mean(kind), base = mean('model');
  const per = own > 0 ? own : base > 0 ? base * (EX_RATIO[kind] || 1) : 2e-5 * (EX_RATIO[kind] || 1);
  return per * px;
}

// the encoder's configuration for a size and rate, as the browser says it can (asked once): High, else Main, else Constrained
// Baseline, with the rate control and latency asked for, else without them; null: none
const support = {};
export async function videoConfig(size, fps) {
  const key = size + '@' + fps;
  if (key in support) return support[key];
  let got = null;
  if (VIDEO_OK && typeof VideoEncoder.isConfigSupported === 'function') {
    const [w, h] = EX_SIZE[size], lv = EX_LEVEL[size][fps === 60 ? 1 : 0], bitrate = EX_RATE[size][fps === 60 ? 1 : 0];
    outer: for (const prof of ['6400', '4d00', '42e0']) {
      for (const more of [{ bitrateMode: 'variable', latencyMode: 'quality' }, {}]) {
        const c = { codec: 'avc1.' + prof + lv, width: w, height: h, bitrate, framerate: fps, avc: { format: 'avc' }, ...more };
        try {
          const r = await encoderWait(VideoEncoder.isConfigSupported(c), null, 'Encoder support check timed out', 5000);
          if (r?.supported) { got = c; break outer; }
        } catch (err) {
          if (err.name !== 'TypeError' && err.name !== 'NotSupportedError') { console.warn(err); break outer; }
        }
      }
    }
  }
  support[key] = got;
  return got;
}

// ---- the making ----
let making = null;
export const videoBusy = () => !!making;
export function cancelVideo() { if (!making) return false; making.cancelled = true; making.abort.abort(); return true; }
const CANCEL = { cancelled: true };

// Dropped codec callbacks must not keep the export overlay or its buffers alive.
// Unsubscribe after every wait, including a successful flush.
export function encoderWait(promise, signal, message, ms = 60000) {
  return new Promise((resolve, reject) => {
    const finish = (done, value) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      done(value);
    };
    const cancel = () => finish(reject, CANCEL);
    const timer = setTimeout(() => finish(reject, new Error(message)), ms);
    promise.then(value => finish(resolve, value), error => finish(reject, error));
    if (signal?.aborted) cancel();
    else signal?.addEventListener('abort', cancel, { once: true });
  });
}

// Makes the video. o: the choices (what, size, fps, hold), with download (false: not saved, for checks) and keep (the Blob returned).
// Resolves { ok, frames, bytes, name, ms, perFrame, blob? }, { ok: false, cancelled }, or { ok: false, why | error }.
export async function makeVideo(app, o = {}) {
  if (making || app.pictureClock) return { ok: false, why: 'busy' };
  const opts = { ...videoOpt(), ...o }, plan = planVideo(app, opts);
  if (plan.why) return { ok: false, why: plan.why, plan };
  const cfg = await videoConfig(opts.size, opts.fps);
  if (!cfg) return { ok: false, why: 'codec', plan };
  if (making || app.pictureClock) return { ok: false, why: 'busy' };
  const e = app.engine, t = app.talk, ui = app.ui, { w, h, fps } = plan;
  const ex = making = { plan, i: 0, n: plan.frames, phase: 'prepare', abort: new AbortController(), cancelled: false, error: null, t0: performance.now(), times: [], bytes: 0, chunks: [], desc: null };
  t.stop();
  // (the page as it was: what a scene keeps, with the model's values, the view and the clock exactly as they were, and the place)
  const was = { h: t.hashNow(), par: { ...app.state.par }, planets: JSON.parse(JSON.stringify(app.state.planets)), view: { ...e.view },
    clock: { t: e.clock.t, speed: e.clock.speed, run: e.clock.run }, place: app.state.place, co: { ...app.state.co }, cutQ: app.state.cut.q,
    turn: e.turn, beam: app.state.beam };
  ui.videoShown(true);
  let enc = null, res, back = false;
  const putBack = () => {
    if (back) return;
    back = true;
    e.manualOff();
    e.out(null);
    const st = t.stateOf({ h: was.h });
    st.par = was.par; st.planets = was.planets;
    const late = t.before(st);
    if (late) late();
    // (the gas line's map and channel, and the cut's quantity, are in the link only while they are shown: put back as they were)
    app.setCo(was.co);
    if (app.state.beam !== was.beam) app.setBeam(was.beam);
    if (app.state.cut.q !== was.cutQ) app.setCut(app.state.cut.kind, was.cutQ);
    app.control.stop();
    // (the eye's turn with the clock too, which the clock's run in the video carried on: so that the sky behind is turned as it was
    // with the view it was turned with, engine.js turnStep)
    e.turn = was.turn; e.r.opt.turn = was.turn;
    e.setView(was.view);
    app.setClock(was.clock);
    if (was.place) { app.state.place = was.place; ui.placeTitle(); }
    app.writeHash();
  };
  try {
    const { signal } = ex.abort;
    const wait = p => encoderWait(p, signal, app.words.video.timeout);
    const mark = markShown() ? await wait(markPicture()) : null;
    if (document.fonts?.load) await wait(Promise.allSettled([document.fonts.load('400 20px Inter'), document.fonts.load('500 20px Inter')]));
    enc = new VideoEncoder({
      output: (chunk, meta) => {
        if (making !== ex) return;
        const d = meta && meta.decoderConfig && meta.decoderConfig.description;
        if (d && !ex.desc) ex.desc = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        ex.chunks.push({ data, key: chunk.type === 'key', ts: chunk.timestamp });
        ex.bytes += data.length;
      },
      error: (err) => { ex.error = ex.error || String((err && err.message) || err); }
    });
    enc.configure(cfg);
    // the video's size, then its steps (the places framed for its shape) and its first state, settled on the wall clock (the exposure,
    // the look's dip, the fades, what the worker makes); then the video's own time
    e.out({ w, h, k: h / EX_CSS_H });
    const steps = stepsOf(app, opts.what, opts.hold, w / h);
    if (steps[0].kind === 'start') {
      const s = steps.shift(), late = s.set(), g = s.to();
      if (late) late();
      if (g) e.setView(g.to);
    }
    // (settled as a still: while the clock runs the engine never holds still, so it is stopped while the first state settles and runs
    // again from that moment with the video's frames, on the video's time)
    const run = e.clock.run;
    if (run) e.setClock({ run: false });
    if (!(await settle(e, () => ex.cancelled))) throw ex.cancelled ? CANCEL : new Error(e.lost ? app.words.video.lost : app.words.video.stuck);
    const c = document.createElement('canvas'), g2 = c.getContext('2d');
    c.width = w; c.height = h;
    const s = ui.largeLetters() ? bigLettering(w / (h / EX_CSS_H), EX_CSS_H) : 1;
    e.manualOn({ spp: plan.spp, scale: plan.scale, coFine: !!QUALITY[plan.level].coFine });
    if (run) e.setClock({ run: true });
    const vt0 = performance.now(), T = (i) => vt0 + i * 1000 / fps;
    ex.phase = 'frames'; ex.tf = performance.now();
    // a frame: what the worker makes waited for, drawn at its time, lettered and encoded
    const frame = async () => {
      const i = ex.i;
      if (i >= EX_MAX_FRAMES) throw new Error(app.words.video.long(i, EX_MAX_FRAMES, EX_MAX_FRAMES / 30 / 60));
      if (!(await e.idle(60000, () => ex.cancelled))) throw ex.cancelled ? CANCEL : new Error(e.lost ? app.words.video.lost : app.words.video.worker);
      const img = await e.shot(T(i), () => ex.cancelled, signal);
      if (ex.cancelled) throw CANCEL;
      if (!img) throw new Error(e.lost ? app.words.video.lost : app.words.video.noPicture);
      if (ex.error) throw new Error(ex.error);
      g2.putImageData(img, 0, 0);
      const lc = e.lines && e.lines.canvas;
      if (e.solids?.dust?.on) g2.drawImage(e.solids.dust.canvas, 0, 0, w, h);
      if (lc && lc.width && e.lines.drawn) g2.drawImage(lc, 0, 0, w, h);
      letter(c, ui, { k: h / EX_CSS_H, s, mark });
      const queued = performance.now();
      while (enc.encodeQueueSize > 2 && !ex.error && !ex.cancelled) {
        if (performance.now() - queued > 60000) throw new Error(app.words.video.timeout);
        await new Promise(ok => setTimeout(ok, 10));
      }
      if (ex.cancelled) throw CANCEL;
      if (ex.error) throw new Error(ex.error);
      const vf = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps), alpha: 'discard' });
      try { enc.encode(vf, { keyFrame: i % (EX_KEY_S * fps) === 0 }); }
      finally { vf.close(); }
      ex.times.push(performance.now());
      ex.i = i + 1;
      ui.videoProgress(ex, c);
      if (ex.bytes > 1.25 * EX_MAX_BYTES) throw new Error(app.words.video.big((ex.bytes / 1e9).toFixed(1), EX_MAX_BYTES / 1e9));
    };
    for (const st of steps) {
      if (ex.cancelled) throw CANCEL;
      e.vt = T(ex.i);   // (what a step sets happens at its first frame's time: a look's dip starts there)
      if (st.kind === 'at') st.set();
      else if (st.kind === 'hold') {
        // (a hold's picture refined as the page refines a still, two more pictures averaged a frame up to the still's own; where the
        // clock runs each frame is a new moment, drawn at the video's)
        const f = Math.round(st.s * fps), most = Math.max(plan.spp, QUALITY[plan.level].spp);
        for (let j = 0; j < f; j++) { e.manual.spp = e.clock.run ? plan.spp : Math.min(most, plan.spp + 2 * j); await frame(); }
        e.manual.spp = plan.spp;
      }
      else if (st.kind === 'fly') {
        const late = st.set();
        if (!(await e.idle(60000, () => ex.cancelled))) throw ex.cancelled ? CANCEL : new Error(e.lost ? app.words.video.lost : app.words.video.worker);
        const g = st.to();
        if (g) {
          // (its path turned as far as the eye turns with a planet followed meanwhile, as the page's flights: view.js along)
          const { P, f } = flightOf({ ...e.view }, g, fps), turn0 = e.turn;
          for (let j = 1; j <= f; j++) { e.vt = T(ex.i); e.setView(turned(P.at(j / f), e.turn - turn0)); await frame(); }
        }
        if (late) { e.vt = T(ex.i); late(); }
      }
    }
    putBack();
    ex.phase = 'file'; ui.videoProgress(ex);
    await wait(enc.flush());
    if (ex.cancelled) throw CANCEL;
    if (ex.error) throw new Error(ex.error);
    if (ex.chunks.length !== ex.i) throw new Error(ex.chunks.length + ' frames encoded of ' + ex.i);
    const file = mp4Parts({ width: w, height: h, fps, avcC: ex.desc, samples: ex.chunks, time: Date.now() });
    const blob = new Blob(file.parts, { type: 'video/mp4' }), name = `disk-lab-${opts.what}-${w}x${h}-${fps}fps.mp4`;
    const ms = performance.now() - ex.t0, frameMs = ex.times.length > 1 ? (ex.times[ex.times.length - 1] - ex.times[0]) / (ex.times.length - 1) : ms;
    if (opts.download !== false) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);   // (a large file is read by the download for a while)
    }
    res = { ok: true, frames: ex.i, planned: plan.frames, keys: ex.chunks.filter((x) => x.key).length, bytes: file.size, name, ms: Math.round(ms), perFrame: Math.round(frameMs) / 1000,
      codec: cfg.codec, spp: plan.spp, scale: plan.scale, ...(opts.keep ? { blob } : {}) };
  } catch (err) {
    if (err !== CANCEL) console.error(err);
    res = err === CANCEL ? { ok: false, cancelled: true, frames: ex.i } : { ok: false, error: String((err && err.message) || err), frames: ex.i };
  } finally {
    if (enc && enc.state !== 'closed') { try { enc.close(); } catch { /* closed by its error */ } }
    try { putBack(); } finally {
      making = null;
      ui.videoShown(false);
      const wv = app.words.video;
      const mb = res.ok ? res.bytes / 1e6 : 0;   // (two figures, whole megabytes from 100)
      ui.toast(res.ok ? wv.done(res.name, mb < 100 ? mb.toPrecision(2) : String(Math.round(mb))) : res.cancelled ? wv.cancelled : wv.failed(res.error || res.why), res.ok ? 8000 : 6000);
    }
  }
  return res;
}

// the first frame's state settled on the wall clock (its still drawn, the exposure, a dissolve and the fades over, nothing on its way
// from the worker); false when stopped, lost, or after 30 s with the tab in front (behind, the browser draws nothing: the time there
// is not counted, as the page's own note asks the tab kept in front)
function settle(e, stop) {
  return new Promise((done) => {
    let waited = 0, last = performance.now();
    const check = (kind) => {
      const n = performance.now();
      if (!document.hidden) waited += Math.min(n - last, 300);
      last = n;
      if (stop() || e.lost || e.exportError() || kind === 'rendererror' || waited > 30000) { off(); clearInterval(tick); done(false); return; }
      if (kind === 'still' && !e.awaited() && !e.moving && !e.lookGo && !e.cutGo && !e.over) { off(); clearInterval(tick); done(true); }
    };
    const off = e.on((kind) => check(kind));
    const tick = setInterval(() => check(''), 250);
    e.changed();   // (a still already reached is drawn again, to hear it)
  });
}
