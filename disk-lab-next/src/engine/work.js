// The engine's heavy work: the model's fields on the grid (fields.js, 0.6 s), the cut's face (face.js, 0.16 s) and a look's
// tables (looks/, 0.08 to 0.3 s), made in a worker (worker.js), so that the page stays responsive meanwhile and the picture goes
// on while the model is made again. Requests are answered in turn:
//   { type: 'fields', model }     the fields of the model, set first as `model` says ({ planets, par, asym }: engine.js setModel,
//                                 the model's setModel), or as it is:
//                                 { rho, tauR } (copies: the worker keeps its own)
//   { type: 'bake', id, comp }    the look's tables from the last fields: { tables, uniforms, ... } (looks/); with apart, the parts
//                                 kept apart in them (looks/model.js, continuum.js: for the parts seen through and their colours)
//   { type: 'face' }              the cut's face of the last fields (face.js)
//   { type: 'proto' }             the opening's 128 x 128 envelope-and-wind table from the last fields (looks/model.js bakeProtoEnv)
// Each answer carries ms, the time it took. Where no worker can be made, or it does not start (a browser without module workers:
// its first import fails), Work handles the requests in the page, still in turn and each in a task of its own.

import { makeGrid } from './grid.js';
import { buildFields } from './fields.js';
import { buildFace } from './face.js';
import { LOOKS } from './looks/index.js';
import { bakeProtoEnv } from './looks/model.js';
import * as Model from '../model/disk.js';

let grid = null, F = null;

// the typed arrays' buffers in an answer, handed over rather than copied (none of them is the worker's own: the fields' are copies)
const buffersOf = (x, out = new Set()) => {
  if (ArrayBuffer.isView(x)) out.add(x.buffer);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) buffersOf(v, out);
  return [...out];
};

export function handle(m) {
  const t0 = performance.now();
  grid = grid || makeGrid();
  if (m.model) Model.setModel(m.model);
  // (the fields made first where a request finds none: requests handed to the page after the worker failed)
  if (m.type === 'fields' || !F) F = buildFields(grid);
  let reply;
  if (m.type === 'fields') reply = { rho: F.rho.slice(), tauR: F.tauR.slice() };
  else if (m.type === 'face') reply = buildFace(F, Model);
  else if (m.type === 'proto') reply = bakeProtoEnv(F);
  else if (m.type === 'bake') { const L = LOOKS[m.id]; reply = L.bake(F, L.params, m.comp, !!m.apart); }
  else throw new Error('unknown request ' + m.type);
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
      try { p.resolve(handle(p.m).reply); } catch (err) { p.reject(err); }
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
