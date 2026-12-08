// The engine's worker: work.js's requests, answered in turn (a module worker).
import { handle } from './work.js';

// (each request { n, m }: its number, and the request itself, work.js)
self.onmessage = (ev) => {
  const { n, m } = ev.data;
  try {
    const { reply, transfer } = handle(m);
    self.postMessage({ n, ok: true, reply }, transfer);
  } catch (err) {
    self.postMessage({ n, ok: false, error: String((err && err.stack) || err) });
  }
};
