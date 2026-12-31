// The picture's own lettering, drawn over a picture of the stage (a saved picture, a video's frame) on its 2D canvas: the names, the
// key of the cut or of the gas line, a scale bar at the point looked at (and beside it the telescope's beam, where it is on), and the
// site's mark. On the page the lettering is HTML over
// the stage (ui.js); a picture is made apart from it, so it is drawn here as the page lays it out: in CSS px of a stage of the
// picture's shape, k picture px each, and larger by s for a talk or a slide (the first Disk Lab's round 22j, the owner: 「発表と保存で
// 大きく」: the type then 2.1 % of the shorter side, as on a stage of 520 px). The names are placed and faded by the page's own rules
// (ui.js updateLabels: their scales, the gas between them and the eye, the looks that draw what they name), for the view and the shape
// of the picture, and kept off the key.

import { labelPosition, tickSide } from './layout.js';
import { nameShown } from './names.js';
import { stamp } from './share.js';
import { beamAu, beamAuText } from './engine/beam.js';
import { PC } from './engine/surroundings.js';
import { ION_COLORS } from './model/ionize.js';
import { GREYS, LAYERS } from './engine/face.js';
import { MARK_COLORS } from './engine/marks.js';

const SANS = "Inter,'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic','Noto Sans JP',system-ui,sans-serif";
const TEXT = '#e9edf3', TEXT2 = '#aeb6c3', TEXT3 = '#7d8796';
export const LETTER_REF = 520, LETTER_MAX = 3;
// the lettering's scale for a talk or a slide: by the shorter side over LETTER_REF CSS px, never under the page's own
export const bigLettering = (cssW, cssH) => Math.min(LETTER_MAX, Math.max(1, Math.min(cssW, cssH) / LETTER_REF));

const font = (px, weight = 400) => `${weight} ${px}px ${SANS}`;
function rounded(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
// text with the page's dark edge (style.css --halo: how far down each layer lies, and its blur). The layers alone come first, cast by
// the words drawn off the canvas, so that the letters themselves are drawn once and stay as thin as the page's
const HALO = [[1, 2], [0, 2], [0, 6], [0, 3], [0, 10]];
function halo(g, text, x, y, u) {
  const off = 2 * g.canvas.width;
  g.save();
  g.shadowColor = '#060911'; g.shadowOffsetX = off;
  for (const [down, blur] of HALO) { g.shadowOffsetY = down * u; g.shadowBlur = blur * u; g.fillText(text, x - off, y); }
  g.restore();
  g.fillText(text, x, y);
}

// The lettering on the canvas c, whose picture is the engine's view now at the engine's size (k: its pixels per CSS px; s: the
// lettering's scale). Returns what was drawn, for checks.
export function letter(c, ui, { k = 1, s = 1, mark = null } = {}) {
  const g = c.getContext('2d'), u = k * s, pad = Math.min(22, Math.max(12, 0.022 * c.width / k)) * k, out = { names: [], key: false, scale: '', beam: '' };
  g.save();
  g.textBaseline = 'middle';
  // (in the corner, as far in as the scale bar is in its own: a picture has no header for the key to lie under)
  const box = ui.keySpec ? drawKey(g, ui.keySpec, pad, pad, u) : null;
  out.key = !!box;
  const occupied = box ? [box] : [];
  const bar = drawScale(g, ui, pad, c.height - pad, k, u);
  out.scale = bar.name;
  occupied.push({ left: 0, top: c.height - pad - 25 * u, right: pad + bar.w, bottom: c.height });
  out.beam = drawBeam(g, ui, pad + bar.w + 18 * u, c.height - pad, k, u, occupied);
  if (mark) occupied.push({ left: 0.925 * c.width, top: c.height - 0.037 * c.width, right: c.width, bottom: c.height });
  out.names = drawNames(g, ui, k, u, occupied);
  g.restore();
  if (mark) stamp(c, mark);
  return out;
}

// the names, at the page's places for this view and shape (CSS px from the engine's projection, k picture px each), their type u
function drawNames(g, ui, k, u, occupied) {
  const e = ui.e, st = ui.app.state, v = e.view, cam = e.camera(), { w, h: H } = e.size.css, drawn = [];
  if (!st.show.labels) return drawn;
  const size = { w: w * k, h: H * k };
  g.font = font(12 * u);
  for (const L of ui.labels) {
    const fade = ui.labelFade(L, v);
    if (!(fade > 0)) continue;
    const P = L.at(v), q = e.project(P, cam);
    if (!q.front || q.x < 0 || q.x > w || q.y < 0 || q.y > H) continue;
    const a = fade * nameShown(e.seen(P, cam, 48, L.body));
    if (!(a > 0.01)) continue;
    const text = L.el.textContent, tw = g.measureText(text).width;
    const pos = labelPosition({ x: q.x * k, y: q.y * k }, L, tw, size, occupied, u, L.off ? L.off() * k : 0);
    if (!pos) continue;
    const { x, y, lead } = pos;
    occupied.push(pos);
    g.globalAlpha = a;
    if (lead) drawLead(g, lead, L.mark, u);
    g.fillStyle = 'rgba(245,248,254,.96)';
    halo(g, text, x, y, u);
    drawn.push(text);
  }
  g.globalAlpha = 1;
  return drawn;
}

// the line from a name to its place, and the dot on a place without a mark of its own (style.css .lbl)
function drawLead(g, [x1, y1, x2, y2], mark, u) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 2 * u;
  const fade = g.createLinearGradient(x2, y2, x1, y1);
  fade.addColorStop(0, 'rgba(236,240,246,.4)'); fade.addColorStop(1, 'rgba(236,240,246,.85)');
  g.strokeStyle = fade; g.lineWidth = u;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  if (mark === 'dot') { g.fillStyle = 'rgba(236,240,246,.9)'; g.beginPath(); g.arc(x1, y1, 2.25 * u, 0, 2 * Math.PI); g.fill(); }
  g.restore();
}

// a text in lines as wide as w at most, broken after a space or a middle dot (not after a space that holds) or before a bracket, as the page breaks it there
export function broken(g, text, w) {
  const out = [''];
  for (const part of text.match(/\(?[^ \u30fb(]+[ \u30fb]?|[ \u30fb(]/g)) { if (out.at(-1) && g.measureText((out.at(-1) + part).trimEnd()).width > w) out.push(part); else out[out.length - 1] += part; }
  return out.map((l) => l.trimEnd());
}

// The key as the page draws it (style.css #key: 250 px wide, its padding, its rows), from the page's own spec of it (ui.js keySpec:
// the title and its range's note, the bar's colours and numbers, or the regions' colours, the lines, the channel's velocity), at
// (x, y) in picture px, its unit u; returns its box
function drawKey(g, spec, x, y, u) {
  const W = 250 * u, px = 12 * u, inner = W - 2 * px, rows = [];
  let hgt = 10 * u;
  // (laid out first, then drawn on its ground)
  g.font = font(11.5 * u, 500);
  const titleW = g.measureText(spec.title).width;
  g.font = font(11.5 * u);
  const rngW = spec.rng ? g.measureText(spec.rng).width : 0, rngLine = spec.rng && titleW + rngW > inner;
  rows.push({ kind: 'title', y: hgt + 8 * u, rngLine });
  hgt += 18 * u + (rngLine ? 16 * u : 0) + 6 * u - 4 * u;
  if (spec.stops) { rows.push({ kind: 'bar', y: hgt + 4 * u }); hgt += 9 * u; rows.push({ kind: 'ticks', y: hgt + 2 * u + 8 * u }); hgt += 18 * u; }
  if (spec.sw) {
    // (the regions' swatches wrap as the page's flex rows do: 11 px square, 6 px to the name, 12 px between, 4 px between rows)
    let cx = 0, line = 0;
    const items = spec.sw.map(([col, name]) => { const iw = 11 * u + 6 * u + g.measureText(name).width; if (cx > 0 && cx + iw > inner) { cx = 0; line++; } const it = { col, name, x: cx, line }; cx += iw + 12 * u; return it; });
    rows.push({ kind: 'sw', y: hgt + u, items });
    hgt += u + (line + 1) * 18 * u - 4 * u + 7 * u;
  }
  if (spec.lines && spec.lines.length) {
    // (a row 18 px, 16 for each further line of its words)
    let top = 0;
    const items = spec.lines.map(([kind, name]) => { const text = broken(g, name, inner - 30 * u), it = { kind, text, top, h: (18 + 16 * (text.length - 1)) * u }; top += it.h; return it; });
    rows.push({ kind: 'lines', y: hgt + 4 * u, items }); hgt += 4 * u + top - 3 * u;
  }
  if (spec.vel) { rows.push({ kind: 'vel', y: hgt + 4 * u + 9 * u }); hgt += 22 * u; }
  hgt += 9 * u;
  g.fillStyle = 'rgba(14,17,25,.72)';
  rounded(g, x, y, W, hgt, 12 * u); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = u; g.stroke();
  for (const r of rows) {
    const ry = y + r.y;
    if (r.kind === 'title') {
      g.font = font(11.5 * u, 500); g.fillStyle = TEXT; g.fillText(spec.title, x + px, ry);
      if (spec.rng) { g.font = font(11.5 * u); g.fillStyle = TEXT3; g.fillText(r.rngLine ? spec.rng.replace(/^[\s\u30fb\u00b7]+/, '') : spec.rng, r.rngLine ? x + px : x + px + titleW, r.rngLine ? ry + 16 * u : ry); }
    } else if (r.kind === 'bar') {
      const grad = g.createLinearGradient(x + px, 0, x + px + inner, 0);
      for (const [p, col] of spec.stops) grad.addColorStop(Math.min(1, Math.max(0, p)), col);
      g.fillStyle = grad; rounded(g, x + px, ry - 4 * u, inner, 9 * u, 2 * u); g.fill();
    } else if (r.kind === 'ticks') {
      g.font = font(10.5 * u); g.fillStyle = TEXT2;
      for (const [p, t] of spec.ticks) {
        const s = tickSide(p);
        g.textAlign = ['left', 'center', 'right'][s + 1];
        g.fillText(t, x + px + (s ? (s + 1) / 2 : p) * inner, ry);
      }
      g.textAlign = 'left';
    } else if (r.kind === 'sw') {
      g.font = font(11.5 * u);
      for (const it of r.items) {
        const iy = ry + it.line * 18 * u + 9 * u, ix = x + px + it.x;
        g.fillStyle = it.col; g.fillRect(ix, iy - 5.5 * u, 11 * u, 11 * u);
        g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = u; g.strokeRect(ix + 0.5 * u, iy - 5 * u, 10 * u, 10 * u);
        g.fillStyle = TEXT2; g.fillText(it.name, ix + 17 * u, iy);
      }
    } else if (r.kind === 'lines') {
      g.font = font(11.5 * u);
      for (const it of r.items) {
        line(g, it.kind, x + px, ry + it.top + it.h / 2, 22 * u, u);
        g.fillStyle = TEXT2; it.text.forEach((t, i) => g.fillText(t, x + px + 30 * u, ry + it.top + (9 + 16 * i) * u));
      }
    } else if (r.kind === 'vel') {
      g.font = font(11.5 * u); g.fillStyle = TEXT2; g.fillText(spec.vel[0], x + px, ry);
      g.fillStyle = TEXT; g.textAlign = 'right'; g.fillText(spec.vel[1], x + px + inner, ry); g.textAlign = 'left';
    }
  }
  return { left: x, top: y, right: x + W, bottom: y + hgt };
}
// the key's line samples (style.css #key .lines i: the starlight's depth, the snow line's dashes, the depths the sources reach (marks.js), the pebbles' two colours, the field, the two greys close to the star, and the thin one where the model has no field)
function line(g, kind, x, y, w, u) {
  g.save();
  if (kind === 'dash') {
    g.fillStyle = 'rgba(10,13,24,.6)'; g.fillRect(x - u, y - 2.5 * u, w + 2 * u, 5 * u);
    g.fillStyle = '#6fd0ff'; for (let s = 0; s < w; s += 11 * u) g.fillRect(x + s, y - 1.5 * u, Math.min(7 * u, w - s), 3 * u);
  } else if (kind === 'dec') {
    g.fillStyle = ION_COLORS.cr; g.fillRect(x, y - 4.5 * u, w, 9 * u);
    g.fillStyle = '#4e8a5e'; g.fillRect(x + 10 * u, y - 4.5 * u, 1.5 * u, 9 * u);
  } else if (kind === 'deep') {
    ['fuv', 'x', 'cr'].forEach((c, i) => { g.fillStyle = MARK_COLORS[c]; g.fillRect(x + 8 * i * u, y - 0.6 * u, 6 * u, 1.2 * u); });
  } else if (kind === 'peb') {
    g.fillStyle = 'rgba(10,13,24,.45)'; g.fillRect(x - u, y - 2 * u, w + 2 * u, 4 * u);
    g.fillStyle = '#b07a52'; g.fillRect(x, y - u, w / 2, 2 * u);
    g.fillStyle = '#e3f1ff'; g.fillRect(x + w / 2, y - u, w / 2, 2 * u);
  } else if (kind === 'mag') {
    [GREYS.MAG, GREYS.STREAM].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + i * w / 2, y - 4.5 * u, w / 2, 9 * u); });
  } else if (kind === 'out') {
    g.fillStyle = GREYS.OUT; g.globalAlpha = LAYERS.A.MHD; g.fillRect(x, y - 4.5 * u, w, 9 * u); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = u; g.strokeRect(x + 0.5 * u, y - 4 * u, w - u, 8 * u);
  } else {
    g.strokeStyle = kind === 'fl' ? 'rgba(207,227,255,.6)' : '#fff3df'; g.lineWidth = (kind === 'fl' ? 1 : 1.5) * u;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
  }
  g.restore();
}

// A scale bar at the lower left: a round length (1, 2 or 5 times a power of ten, au, or pc from a tenth on, kpc from a thousand) as long as it is at the point looked at, at
// most 150 of the lettering's units (a larger lettering a longer bar, as true to the picture), its length named above it
function drawScale(g, ui, x, y, k, u) {
  const e = ui.e, cssPerAu = e.size.css.h / 2 / (e.view.d * Math.tan(e.fov * Math.PI / 360));
  const au = 150 * u / k / cssPerAu, [unit, of] = au >= 1e3 * PC ? [1e3 * PC, 'kpc'] : au >= 0.1 * PC ? [PC, 'pc'] : [1, 'au'], most = au / unit, p = Math.pow(10, Math.floor(Math.log10(most)));
  const len = [5, 2, 1].map((m) => m * p).find((L) => L <= most) || p, w = len * unit * cssPerAu * k;
  const name = (len >= 1 ? String(len) : String(+len.toPrecision(1))) + ` ${of}`;
  g.save();
  g.strokeStyle = 'rgba(236,240,246,.9)'; g.lineWidth = 1.5 * u; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 3 * u;
  g.beginPath(); g.moveTo(x, y - 5 * u); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y - 5 * u); g.stroke();
  g.shadowBlur = 0;
  g.font = font(12 * u, 500); g.fillStyle = 'rgba(236,240,246,.92)'; g.textBaseline = 'alphabetic';
  halo(g, name, x, y - 9 * u, u);
  const nameW = g.measureText(name).width;
  g.restore();
  return { name, w: Math.max(w, nameW) };   // (what it takes of the line, for the beam beside it)
}

// The telescope's beam (ui.js beamShown, as the page draws it): a circle of its FWHM at the point looked at, at its true size, its
// foot on the scale bar's line, up to the scale bar's own longest (150 CSS px; beyond, its size alone), and its size in au on the
// scale bar's baseline; while the beam is on in an observed look.
function drawBeam(g, ui, x, y, k, u, occupied) {
  const st = ui.app.state, au = beamAu(st.look, st.beam);
  if (!au) return '';
  const e = ui.e, d = au * k * e.size.css.h / 2 / (e.view.d * Math.tan(e.fov * Math.PI / 360)), name = `${ui.w.beam.mark} ${beamAuText(st.look, st.beam)} au`;
  g.save();
  if (d <= 150 * u) {
    const r = Math.max(d, k) / 2;
    occupied.push({ left: x, top: y - 2 * r, right: x + 2 * r, bottom: y });
    g.beginPath(); g.arc(x + r, y - r, r, 0, 2 * Math.PI);
    g.fillStyle = 'rgba(236,240,246,.18)'; g.fill();
    g.strokeStyle = 'rgba(236,240,246,.85)'; g.lineWidth = k; g.stroke();
    x += 2 * r + 8 * u;
  }
  g.font = font(12 * u, 500); g.fillStyle = 'rgba(236,240,246,.92)'; g.textBaseline = 'alphabetic';
  halo(g, name, x, y - 9 * u, u);
  occupied.push({ left: x, top: y - 25 * u, right: x + g.measureText(name).width, bottom: y });
  g.restore();
  return name;
}
