// The engine's heavy work: the model's fields on the grid (fields.js, 0.6 s), the cut's face (face.js, 0.16 s) and a look's
// tables (looks/, 0.08 to 0.3 s), made in a worker (worker.js), so that the page stays responsive meanwhile and the picture goes
// on while the model is made again. Requests are answered in turn:
//   { type: 'fields', model }     the fields of the model, set first as `model` says ({ planets, par, asym, env }: engine.js
//                                 setModel, the model's setModel), or as it is:
//                                 { rho, tauR } (copies: the worker keeps its own)
//   { type: 'bake', id, comp }    the look's tables from the last fields: { tables, uniforms, ... } (looks/); with apart, the parts
//                                 kept apart in them (looks/model.js, continuum.js: for the parts seen through and their colours)
//   { type: 'face' }              the cut's face of the last fields (face.js)
//   { type: 'proto' }             the opening's 128 x 128 envelope-and-wind table from the last fields (looks/model.js bakeProtoEnv)
// With draft: true the same from fields on a coarse grid (grid.js DRAFT_DEF), in a sixth of the time (0.1 s), read onto the nodes of
// the full one, so that the page takes them as any other: the picture while the model is still being changed (engine.js draft). They
// are asked of a worker of their own, which goes on while the other is at the tables for good.
// Each answer carries ms, the time it took. Where no worker can be made, or it does not start (a browser without module workers:
// its first import fails), Work handles the requests in the page, still in turn and each in a task of its own.

import { makeGrid, refine, GRID_DEF, DRAFT_DEF } from './grid.js';
import { buildFields } from './fields.js';
import { buildFace } from './face.js';
import { LOOKS } from './looks/index.js';
import { bakeProtoEnv } from './looks/model.js';
import * as Model from '../model/disk.js';

let grid = null, coarse = null, F = null, fieldsKey = null;

// the typed arrays' buffers in an answer, handed over rather than copied (none of them is the worker's own: the fields' are copies)
const buffersOf = (x, out = new Set()) => {
  if (ArrayBuffer.isView(x)) out.add(x.buffer);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) buffersOf(v, out);
  return [...out];
};

// a draft's answer on the full grid's nodes: what it holds at the coarse grid's (looks/, face.js), the rest as it is
function refined(r) {
  const { NR, NV } = coarse, on = (x, ch) => refine(coarse, x, GRID_DEF, ch), out = { ...r };
  const table = (t) => (t.w === NR ? { ...t, data: on(t.data, 4), w: GRID_DEF.NR, h: t.h === 1 ? 1 : t.h / NV * GRID_DEF.NV } : t);
  if (r.tables) out.tables = Object.fromEntries(Object.entries(r.tables).map(([name, t]) => [name, table(t)]));
  for (const k of ['rho', 'tauR', 'kStar']) if (r[k]) out[k] = on(r[k], 1);
  if (r.kParts) out.kParts = r.kParts.map((x) => x && on(x, 1));
  if (r.lay) Object.assign(out, { data: on(r.data, 4), lay: on(r.lay, 4), flux: on(r.flux, 4), ion: on(r.ion, 4), mhd: on(r.mhd, 4), w: GRID_DEF.NR, h: GRID_DEF.NV });
  return out;
}

export function handle(m, local = false) {
  const t0 = performance.now();
  // A failed bake may have left this worker ahead of the displayed model.
  // Each dependent job identifies its model, so the cache also works after
  // switching back, or after a worker failure midway through a build.
  const key = m.model ? (m.draft ? 'draft ' : '') + JSON.stringify(m.model) : fieldsKey;
  if (m.model && (local || key !== fieldsKey || m.type === 'fields')) Model.setModel(m.model);
  if (m.type === 'fields' || !F || key !== fieldsKey) {
    F = null;
    fieldsKey = null;
    F = buildFields(m.draft ? coarse ||= makeGrid(DRAFT_DEF) : grid ||= makeGrid());
    fieldsKey = key;
  }
  let reply;
  if (m.type === 'fields') reply = { rho: F.rho.slice(), tauR: F.tauR.slice() };
  else if (m.type === 'face') reply = buildFace(F, Model);
  else if (m.type === 'proto') reply = bakeProtoEnv(F);
  else if (m.type === 'bake') { const L = LOOKS[m.id]; reply = L.bake(F, L.params, m.comp, !!m.apart); }
  else throw new Error('unknown request ' + m.type);
  if (m.draft) reply = refined(reply);
  return { reply: { ...reply, ms: performance.now() - t0 }, transfer: buffersOf(reply) };
}

// The page's side: ask() gives a promise of the answer.
export class Work {
  constructor() {
    this.n = 0;
    this.wait = new Map();            // the requests not yet answered: id -> { m, resolve, reject }
    this.queue = Promise.resolve();   // (the page's own turn, without the worker)
    this.failed = '';                 // (why the worker was given up, for the record)
    try {
      this.w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      this.w.onmessage = (ev) => this.answer(ev.data);
      this.w.onerror = (ev) => this.lost(ev);
    } catch (err) { this.w = null; this.failed = String(err && err.message || err); }
  }

  ask(m) {
    const id = ++this.n;
    return new Promise((resolve, reject) => {
      this.wait.set(id, { m, resolve, reject });
      if (this.w) this.w.postMessage({ n: id, m });
      else this.here(id);
    });
  }

  answer(d) {
    const p = this.wait.get(d.n);
    if (!p) return;
    this.wait.delete(d.n);
    if (d.ok) p.resolve(d.reply); else p.reject(new Error(d.error));
  }

  here(id) {
    this.queue = this.queue.then(() => new Promise((go) => setTimeout(go, 0))).then(() => {
      const p = this.wait.get(id);
      if (!p) return;
      this.wait.delete(id);
      // The fallback shares the model module with the live page. Never expose
      // a candidate to the names or renderer between the fields and the bake.
      const shown = { planets: Model.planetList(), par: Model.parChosen(), asym: Model.state.asym, env: Model.state.env };
      const amp = Model.planets.map(q => q.amp);
      try {
        p.resolve(handle(p.m, true).reply);
      } catch (err) { p.reject(err); }
      finally {
        if (p.m.model) {
          Model.setModel(shown);
          Model.planets.forEach((q, i) => { q.amp = amp[i]; });
        }
      }
    });
  }

  // the worker failed to start or outside a request: it is let go, and its requests not yet answered are handled here, in order
  lost(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (!this.w) return;
    this.w.terminate();
    this.w = null;
    this.failed = String((ev && ev.message) || 'the worker failed');
    for (const id of [...this.wait.keys()].sort((a, b) => a - b)) this.here(id);
  }
}
