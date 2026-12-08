// The picture's display settings as a presenter tunes them (the first Disk Lab's rounds 13a, 14a, 18a to 18d and 20n: its app.js
// COMPS, COL-LINK, opList, wbFrom and ST_RANGE): each part's see-through, its colour in the model look, the wind's brightness and
// the number of the stars behind. In a link as the old page wrote them, so that its links read the same here:
//   op=1,0.5,1,1,1,1        the share seen of the gas, the pebbles, the wind, the envelope, the jet and the field lines (1 wholly
//                           seen, the default; 0 gone: a see-through of 100 %); all six when one is not 1
//   col=ff8800.....c080ff   the colours of the gas ('disk'), the pebbles' rock and ice, the wind, the jet, the envelope and the field
//                           lines: six hex digits each in that order, separated by dots, a field left empty for a colour at its
//                           default and the empty ones at the end left out (col=ff8800 is the gas alone)
//   wb=2.5                  the wind's brightness in the model look, times the default's (0.3 to 10)
//   stars=3                 the number of the stars behind, times the default's (0.3 to 5)
// Pure: the page's state goes through these (state.js), and the engine takes the settings from the page (main.js applyTune).

// the parts by their place in op, the looks where each one's see-through has something to act on (the old COMPS' op and opLooks; the
// pebbles' in every look) and each one's colours (its cols)
export const OP_KEYS = ['gas', 'pebbles', 'wind', 'env', 'jet', 'field'];
export const OP_LOOKS = {
  gas: ['model', 'optical', 'mir', 'mm'], pebbles: ['model', 'optical', 'mir', 'mm', 'co'], wind: ['model', 'optical'],
  env: ['model', 'optical'], jet: ['model', 'optical'], field: ['model']
};
export const COL_OF = { gas: ['disk'], pebbles: ['rock', 'ice'], wind: ['wind'], env: ['env'], jet: ['jet'], field: ['field'] };
// The colours a link carries, in its order, and their defaults: the engine's own (looks/model.js MODEL_LOOK.colors; fields.js MAT_ROCK
// and MAT_ICE; lines.js TINT.core), which the picture keeps wherever none is chosen
export const COL_ORDER = ['disk', 'rock', 'ice', 'wind', 'jet', 'env', 'field'];
export const COL_DEF = { disk: '#ffffff', rock: '#232323', ice: '#7a7a7a', wind: '#a8c6fe', jet: '#ffe4a8', env: '#ad89d6', field: '#bed7ff' };

// ---- the see-through (op=) ----
export const opDef = () => [1, 1, 1, 1, 1, 1];
// six shares, each from 0 to 1 (one that is no number: 1); a list of four (the old links before its round 18d) has the jet's and the
// field lines' at 1; any other list is none
export const opClean = (op) => (Array.isArray(op) && (op.length === 6 || op.length === 4)
  ? [...op, 1, 1].slice(0, 6).map((f) => (Number.isFinite(Number(f)) ? Math.min(1, Math.max(0, Number(f))) : 1)) : opDef());
export const opToLink = (op) => { const o = opClean(op); return o.some((f) => f !== 1) ? o.map((f) => String(f)).join(',') : ''; };
export const opFromLink = (v) => opClean(String(v).split(',').map((x) => (x.trim() === '' ? 1 : Number(x))));
// the slider reads the share taken away, 0 to 100 % in steps of 1 % (the old opPos, opOf)
export const opPos = (f) => String(Math.round(100 * (1 - f)));
export const opOf = (pos) => Math.min(1, Math.max(0, Number((1 - Number(pos) / 100).toFixed(2))));

// ---- the colours (col=; the old colHex, colClean, colToLink, colFromLink) ----
// a colour as '#rrggbb' in small letters, from '#rrggbb' or 'rrggbb' in either case; null if it is not one
const colHex = (v) => (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? '#' + v.replace('#', '').toLowerCase() : null);
// the colours chosen ({ key: colour }): only COL_ORDER's keys, only real colours, none at its default
export function colClean(cols) {
  const out = {};
  for (const k of COL_ORDER) { const h = colHex(cols && cols[k]); if (h && h !== COL_DEF[k]) out[k] = h; }
  return out;
}
export function colToLink(cols) {
  const c = colClean(cols), f = COL_ORDER.map((k) => (c[k] ? c[k].slice(1) : ''));
  while (f.length && !f[f.length - 1]) f.pop();
  return f.join('.');
}
export function colFromLink(s) {
  const f = typeof s === 'string' ? s.split('.') : [], cols = {};
  COL_ORDER.forEach((k, i) => { if (/^[0-9a-f]{6}$/i.test(f[i] || '')) cols[k] = '#' + f[i].toLowerCase(); });
  return colClean(cols);
}
export const colValue = (cols, k) => (cols && cols[k]) || COL_DEF[k];

// ---- the wind's brightness (wb=) and the stars' number (stars=): factors on a log slider, 0 to 1000, the default exactly at its
// place and two figures elsewhere (the old wbPos, wbOf, wbFrom; stPos, stOf) ----
export const WB_RANGE = [0.3, 10], ST_RANGE = [0.3, 5];
const posOf = (rg) => (k) => String(Math.round(1000 * Math.log(k / rg[0]) / Math.log(rg[1] / rg[0])));
const ofPos = (rg) => (pos) => (String(pos) === posOf(rg)(1) ? 1 : Number((rg[0] * Math.pow(rg[1] / rg[0], Number(pos) / 1000)).toPrecision(2)));
// a link's value: within the range; a blank one, or one that is no number, is none (1)
const from = (rg) => (v) => { const x = v != null && String(v).trim() !== '' ? Number(v) : NaN; return Number.isFinite(x) ? Math.min(rg[1], Math.max(rg[0], x)) : 1; };
export const wbPos = posOf(WB_RANGE), wbOf = ofPos(WB_RANGE), wbFrom = from(WB_RANGE);
export const stPos = posOf(ST_RANGE), stOf = ofPos(ST_RANGE), stFrom = (v) => Math.round(100 * from(ST_RANGE)(v)) / 100;
export const factorToLink = (k) => (k !== 1 ? String(Number(Number(k).toPrecision(3))) : '');
// a factor as the panel writes it (the old wbText)
export const factorText = (k) => '× ' + (k >= 1 ? k.toFixed(1) : k.toFixed(2));
