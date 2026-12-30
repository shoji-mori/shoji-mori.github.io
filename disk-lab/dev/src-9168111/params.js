// The model's parameters as the visitor sets them (the first Disk Lab's round 14a: its app.js MP-LINK and the Model section's
// rows): { key: value } of those not at their defaults, for PAR_SPEC's keys (model/disk3d-model.js: each one's default, range and
// scale; and the disk's radius, rOut, model/disk.js). In a link as mp=, each by a name of two letters and its value to three figures
// (mp=md3e-7_ls10), the old page's form, so that its links read the same here; a pair not known, or not a number, is passed over.
// Pure: the page's state goes through these, the model follows it (engine.js setModel).

import { PAR_SPEC, PAR_DEF } from './model/disk.js';

// (ro, the disk's radius, this page's own parameter: a name the old page never used, which its links therefore never carry)
const MP_KEYS = { md: 'mdot', ls: 'lum', ai: 'alphaIn', ti: 'tTI', lt: 'lamTI', lo: 'lamOut', cc: 'chic', ga: 'alphaGap', ro: 'rOut' };
const MP_NAME = Object.fromEntries(Object.entries(MP_KEYS).map(([n, k]) => [k, n]));
// the panel's tabs and each one's groups (the old MP_GROUPS; round 15a, the owner: no T*, and lambda at R_TI and at the disk's edge; the owner,
// 2026-12-29: "go over the settings of the physical values a little more; it would be good if the disk's radius could be changed": it stood
// in the middle of one long list, on the second tab. Now it is the first thing on the first; then what heats the disk; the wind and the
// planets' gaps have the tabs of their own)
// Keep the 1000 K threshold off the sliders. Old mp=ti… links still set it, the readout shows it and Reset restores 1000 K.
export const PAR_GROUPS = { disk: [['disk', ['rOut']], ['heat', ['lum', 'mdot', 'alphaIn']]], wind: [['wind', ['lamTI', 'lamOut', 'chic']]], planets: [['planets', ['alphaGap']]] };
export const parDef = (k) => PAR_DEF[k];
const spec = (k) => PAR_SPEC[k];
const num3 = (v) => Number(Number(v).toPrecision(3));

// the parameters chosen: only the model's keys and finite numbers, held within their ranges, none at its default
export function parClean(par) {
  const out = {};
  for (const k of Object.values(MP_KEYS)) {
    const v = par && par[k] != null && par[k] !== '' ? Number(par[k]) : NaN;
    if (!Number.isFinite(v)) continue;
    const x = Math.min(spec(k).max, Math.max(spec(k).min, v));
    if (x !== parDef(k)) out[k] = x;
  }
  return out;
}
export const parToLink = (par) => Object.entries(parClean(par)).map(([k, v]) => MP_NAME[k] + num3(v)).join('_');
export function parFromLink(v) {
  const out = {};
  for (const pair of typeof v === 'string' ? v.split('_') : []) {
    const k = MP_KEYS[pair.slice(0, 2)], x = pair.slice(2).trim() !== '' ? Number(pair.slice(2)) : NaN;   // (a blank value is none, not 0)
    if (k && Number.isFinite(x)) out[k] = x;
  }
  return parClean(out);
}

// a slider's position (0 to 1000) for a value, and the value for a position, on the spec's scale: the default's own position gives
// the default exactly, elsewhere three figures
export const parPos = (k, v) => {
  const s = spec(k), u = s.log ? Math.log(v / s.min) / Math.log(s.max / s.min) : (v - s.min) / (s.max - s.min);
  return Math.round(1000 * Math.min(1, Math.max(0, u)));
};
export const parOf = (k, pos) => {
  const s = spec(k), u = Number(pos) / 1000;
  if (Number(pos) === parPos(k, parDef(k))) return parDef(k);
  return num3(s.log ? s.min * Math.pow(s.max / s.min, u) : s.min + (s.max - s.min) * u);
};
export const parValue = (par, k) => (par && k in par ? par[k] : parDef(k));

// a value as the panel writes it, with its unit: the accretion rate and the alphas as powers of ten
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sci = (v) => {
  const e = Math.floor(Math.log10(v) + 1e-9), m = v / Math.pow(10, e);
  return (Math.abs(m - 1) < 5e-3 ? '' : m.toFixed(1) + ' × ') + '10' + String(e).replace(/./g, (c) => SUP[c]);
};
export function parText(k, v, lang) {
  const t = k === 'mdot' || k === 'alphaIn' || k === 'alphaGap' ? sci(v) : k === 'tTI' ? String(Math.round(v)) : String(num3(v));
  return t + ({ mdot: lang === 'ja' ? ' M☉/年' : ' M☉/yr', lum: ' L☉', tTI: ' K', rOut: ' au' }[k] || '');
}
