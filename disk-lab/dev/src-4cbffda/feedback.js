// A visitor's words to the author (the owner, 2027-01-01: reports of what is broken, wishes and questions; one form, no kinds to choose from,
// what is wanted said in the field's own pale words): the header's button and its dialog (index.html #feedback), on the live page (ui.js) and
// on the stills (stills.js). It goes where the site's own contact form does (Formspark, its challenge Cloudflare's Turnstile; the key and the
// address are in index.html): nothing of either is loaded until the dialog is opened. With it goes what is needed to see what the visitor saw,
// as the note under the field says. Words that could not be sent stay in the field.
import { VERSION } from './changelog.js';

const CHECK = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', WAIT = 20000, PATIENCE = 60000;   // (ms: for the service to answer; for the challenge to be passed)
const $ = (s) => document.querySelector(s);

// what went wrong on this page, the last three
const errors = [], failed = (v) => { errors.push(String(v?.stack || v?.message || v).slice(0, 400)); if (errors.length > 3) errors.shift(); };
if (typeof window !== 'undefined') {
  window.addEventListener('error', (ev) => failed(ev.error || ev.message));
  window.addEventListener('unhandledrejection', (ev) => failed(ev.reason));
}

// What is sent: the visitor's words, and the page as it was. (email: left out when there is none, for it is where an answer goes;
// _email: how the notice of it is headed, documentation.formspark.io. pictures: links to them, as Formspark takes no files)
export function letter({ message, email = '', token, link, lang, agent, size, errors: wrong = [], pictures = [] }) {
  const said = message.trim(), head = said.replace(/\s+/g, ' ');
  return {
    message: said, ...(email.trim() ? { email: email.trim() } : {}), ...(pictures.length ? { pictures: pictures.join('\n') } : {}), version: 'Disk Lab v' + VERSION, link, language: lang, browser: agent, screen: size,
    ...(wrong.length ? { errors: wrong.join('\n') } : {}), _email: { subject: 'Disk Lab: ' + (head.length > 40 ? head.slice(0, 40) + '…' : head) }, 'cf-turnstile-response': token
  };
}

// The address of what was seen, without what has no part in it: a talk's scenes and the visitor's names for them (#seq), a stray query
export function seenAt(href) {
  const u = new URL(href), still = u.searchParams.get('still') === '1';
  return u.origin + u.pathname + (still ? '?still=1' : '') + ((h) => h && '#' + h)(u.hash.slice(1).split('&').filter((v) => v && !v.startsWith('seq=')).join('&'));
}

// The copies of what was sent, for the visitor alone: in this browser, the newest first (the owner, 2027-01-02). Without the address given
// for an answer, as others may use the browser. A picture's link is shown for as long as the store keeps it (tools/pictures-worker KEEP).
const KEEP = 'dl-dev-sent', COPIES = 20, DAYS = 180;
export function copiesFrom(raw) {
  let a = null; try { a = JSON.parse(raw || 'null'); } catch { /* not ours */ }
  return (Array.isArray(a) ? a : []).filter((c) => c && typeof c.message === 'string' && Number.isFinite(c.at)).slice(0, COPIES)
    .map(({ at, message, pictures }) => ({ at, message, pictures: (Array.isArray(pictures) ? pictures : []).filter((v) => typeof v === 'string' && v.startsWith('https://')) }));
}
export const pictured = (c, now) => (now - c.at < DAYS * 864e5 ? c.pictures : []);

// A picture as it is sent: drawn anew, so that nothing else the file held goes with it (where a photograph was taken), no side over SIDE, and
// smaller still until the store takes it (tools/pictures-worker). Fails where the browser cannot read it.
const MOST = 3, SIDE = 2000, BYTES = 950e3;
async function small(file) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), c = document.createElement('canvas'), g = c.getContext('2d');
  try {
    for (let k = Math.min(1, SIDE / Math.max(b.width, b.height)), q = 0.86; q > 0.3; k *= 0.85, q -= 0.08) {
      c.width = Math.max(1, Math.round(k * b.width)); c.height = Math.max(1, Math.round(k * b.height));
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
      const out = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
      if (out && out.size <= BYTES) return out;
    }
  } finally { b.close(); }
  throw new Error('too large');
}

// The dialog, once for the page. words(): the page's words now (words.js feedback); lang(): its language; link(): the address of what is seen.
// Returns what writes its words anew. (Asked for again, when the live page gives way to the stills: the same dialog, told by these from then on.)
let page = null, paint = null;
export function feedback(asks) {
  page = asks; if (paint) return paint;
  const words = () => page.words(), lang = () => page.lang();
  const d = $('#feedback'), form = $('#feedback form'), box = form.querySelector('.check'), said = form.querySelector('.state'), go = form.querySelector('[type=submit]');
  const row = form.querySelector('.pics'), add = row.querySelector('.add'), file = row.querySelector('input'), store = form.dataset.pictures;
  const after = d.querySelector('.after'), list = after.querySelector('.copies'), past = form.querySelector('.past'), all = after.querySelector('.past');
  let view = 'write', news = false, mine = null;   // (write, sent, past; news: sent while the dialog was closed; mine: the copies, where the browser keeps none)
  let api = null, id = null, token = '', stale = false, waits = null, stop = null, busy = false, reading = 0, at = '', shown = '', pics = [], links = null;
  const tell = (key = '') => { shown = key; said.textContent = key && words()[key]; };
  const ready = () => { go.disabled = busy || reading > 0; add.disabled = busy || pics.length + reading >= MOST; for (const p of pics) p.out.disabled = busy; for (const n of ['message', 'email']) form.elements[n].readOnly = busy; };
  const copies = () => { if (mine) return mine; try { return copiesFrom(localStorage.getItem(KEEP)); } catch { return (mine = []); } };
  const keep = (v) => { const a = v.slice(0, COPIES); if (!mine) try { localStorage.setItem(KEEP, JSON.stringify(a)); return; } catch { /* this visit only */ } mine = a; };
  // one copy: when, the words, its pictures, and its own way out (taken back until the view changes)
  const copy = (c) => {
    const w = words(), li = document.createElement('li'), t = document.createElement('time'), x = document.createElement('button'), p = document.createElement('p'), links = pictured(c, Date.now());
    t.dateTime = new Date(c.at).toISOString(); t.textContent = new Date(c.at).toLocaleString(lang(), { dateStyle: 'medium', timeStyle: 'short' });
    p.textContent = c.message; x.type = 'button'; x.className = 'chip ghost'; x.textContent = w.forget;
    x.addEventListener('click', () => {
      const out = li.classList.toggle('out'); x.textContent = out ? w.restore : w.forget;
      const rest = copies().filter((v) => v.at !== c.at); keep(out ? rest : [...rest, c].sort((a, b) => b.at - a.at));
    });
    li.append(t, x, p);
    if (links.length) { const s = document.createElement('div'); s.className = 'links'; links.forEach((u, i) => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = w.picture(i + 1); s.append(a); }); li.append(s); }
    return li;
  };
  // What the dialog shows: the form; what was just sent; all that was
  const show = (v, focus = true) => {
    view = v; const w = words(), a = copies(), write = v === 'write';
    form.hidden = !write; after.hidden = write; after.classList.toggle('sent', v === 'sent'); d.setAttribute('aria-labelledby', write ? 'feedbackT' : 'feedbackA');
    past.hidden = !a.length; past.textContent = w.past;
    if (!write) {
      after.querySelector('h2').textContent = v === 'sent' ? w.sent : w.past; after.querySelector('.thanks').textContent = v === 'sent' ? w.thanks : '';
      list.replaceChildren(...(v === 'sent' ? a.slice(0, 1) : a).map(copy));
      after.querySelector('.note').textContent = mine ? w.visit : w.copies; all.hidden = v !== 'sent' || a.length < 2; all.textContent = w.past; after.querySelector('.again').textContent = w.again; after.querySelector('.close').textContent = w.close;
    }
    if (!focus || !d.open) return;
    d.scrollTop = 0; (write ? form.elements.message : after.querySelector('h2')).focus(); if (write && id === null) check();
  };
  // (the script once; after a failure, again at the next try)
  const load = () => (api ||= new Promise((ok, no) => {
    if (window.turnstile) { ok(window.turnstile); return; }
    const s = document.createElement('script');
    s.src = CHECK; s.async = true;
    s.onload = () => (window.turnstile ? ok(window.turnstile) : no(new Error('no challenge')));
    s.onerror = () => { s.remove(); no(new Error('the challenge did not load')); };
    document.head.append(s);
  }).catch((e) => { api = null; throw e; }));
  // (told only to who is waiting for it; else tried anew at the next sending)
  const fail = () => { token = ''; stale = true; waits?.no(new Error('unchecked')); };
  // (it shows only where it has something to ask)
  const check = async () => {
    try {
      const t = await load();
      if (!d.open || id !== null) return;
      id = t.render(box, {
        sitekey: box.dataset.sitekey, theme: 'dark', language: lang(), appearance: 'interaction-only', size: form.clientWidth < 300 ? 'compact' : 'flexible',
        callback: (v) => { token = v; stale = false; waits?.ok(); },
        'before-interactive-callback': () => requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest' })),
        'expired-callback': () => { token = ''; },
        'error-callback': () => { fail(); return true; }
      });
    } catch { fail(); }
  };
  const uncheck = () => { if (id !== null) window.turnstile.remove(id); id = null; token = ''; stale = false; };
  // A token, now or as soon as the challenge is passed. Each is good for one sending.
  const pass = async () => {
    if (!token) {
      tell('checking');
      let late = 0;
      const got = new Promise((ok, no) => { waits = { ok, no }; late = setTimeout(no, PATIENCE, new Error('unchecked')); });
      if (id === null) check(); else if (stale) { stale = false; window.turnstile.reset(id); }
      try { await got; } finally { clearTimeout(late); waits = null; }
    }
    const t = token; token = ''; stale = true;
    return t;
  };
  const post = async (to, o, wait) => { const r = await fetch(to, { method: 'POST', ...(wait ? { signal: AbortSignal.timeout(wait) } : {}), ...o }); if (!r.ok) throw new Error(String(r.status)); return r; };
  // (what goes is what was there when it was sent: the fields are held until it is over. Closed before the words themselves are on their way,
  // it is given up, and they stay in the field)
  async function send() {
    const off = new AbortController(), f = new FormData(form), what = { message: f.get('message'), email: f.get('email'), link: at, lang: lang(), agent: navigator.userAgent, size: `${innerWidth} x ${innerHeight}, x${devicePixelRatio}`, errors: [...errors] };
    let wrong = 'unchecked', closed = false; busy = true; stop = () => { closed = true; off.abort(); waits?.no(new Error('closed')); }; ready();
    const on = (v) => { off.signal.throwIfAborted(); return v; };
    try {
      // (the pictures first; kept as sent if only the words fail after them)
      if (pics.length && !links) {
        const g = new FormData(); g.append('token', on(await pass())); for (const p of pics) g.append('picture', p.blob, 'picture.jpg');
        wrong = 'unpictured'; tell('sending');
        const late = setTimeout(() => off.abort(), 3 * WAIT);
        try { links = (await (await post(store, { body: g, signal: off.signal })).json()).links; } finally { clearTimeout(late); }
        wrong = 'unchecked';
      }
      on(); const t = on(await pass());
      wrong = 'unsent'; stop = null; tell('sending');
      await post(form.action, { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(letter({ ...what, token: t, pictures: links || [] })) }, WAIT);
      keep([{ at: Date.now(), message: what.message.trim(), pictures: links || [] }, ...copies()]);
      for (const p of [...pics]) drop(p);
      form.reset(); tell(); news = !d.open; show('sent');
    } catch { tell(closed ? '' : wrong); }
    busy = false; stop = null; ready();
  }
  // the pictures: chosen, pasted or dropped; each small as soon as it is there, seen beside the button, and taken out again by its own
  const drop = (p) => { pics = pics.filter((q) => q !== p); links = null; URL.revokeObjectURL(p.url); p.out.remove(); label(); ready(); };
  const label = () => pics.forEach((p, i) => { const s = words().remove(i + 1); p.out.setAttribute('aria-label', s); p.out.title = s; });
  const bring = async (files) => {
    const all = [...files].filter((f) => f.type.startsWith('image/')); if (!store || busy || !all.length) return;
    const room = MOST - pics.length - reading, some = all.slice(0, Math.max(0, room));
    let bad = false; reading += some.length; ready();
    for (const f of some) {
      try {
        const blob = await small(f), p = { blob, url: URL.createObjectURL(blob), out: document.createElement('button') }, img = new Image();
        img.src = p.url; img.alt = ''; p.out.type = 'button'; p.out.className = 'pic'; p.out.append(img); p.out.addEventListener('click', () => { drop(p); add.focus(); });
        pics.push(p); links = null; row.insertBefore(p.out, add); label();
      } catch { bad = true; }
      reading--; ready();
    }
    tell(bad ? 'unreadable' : all.length > some.length ? 'many' : '');
  };
  row.hidden = !store;
  add.addEventListener('click', () => file.click());
  file.addEventListener('change', () => { bring([...file.files]); file.value = ''; });
  // (words that come with a picture of themselves, as from a word processor, are pasted as words)
  d.addEventListener('paste', (ev) => { const c = ev.clipboardData, f = [...(c?.files || [])].filter((v) => v.type.startsWith('image/')); if (store && f.length && !c.types.includes('text/plain')) { ev.preventDefault(); bring(f); } });
  for (const kind of ['dragover', 'drop']) d.addEventListener(kind, (ev) => { if (!ev.dataTransfer?.types.includes('Files')) return; ev.preventDefault(); if (kind === 'drop') bring(ev.dataTransfer.files); });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const text = form.elements.message;
    if (busy || reading || form.elements._honeypot.value) return;
    if (!text.value.trim()) { text.value = ''; text.reportValidity(); return; }
    send();
  });
  $('#feedbackBtn').addEventListener('click', () => { at = seenAt(page.link()); if (!busy) tell(); d.showModal(); show(news ? 'sent' : 'write'); news = false; });
  for (const b of d.querySelectorAll('.close')) b.addEventListener('click', () => d.close());
  for (const b of [past, all]) b.addEventListener('click', () => show('past'));
  after.querySelector('.again').addEventListener('click', () => show('write'));
  d.addEventListener('close', () => { stop?.(); uncheck(); });
  return (paint = () => {
    const w = words(), b = $('#feedbackBtn');
    b.querySelector('span').textContent = w.btn; b.setAttribute('aria-label', w.title); b.title = w.title;
    form.querySelector('h2').textContent = w.title;
    for (const [name, ph, label] of [['message', w.ask, w.message], ['email', w.email, w.email]]) { form.elements[name].placeholder = ph; form.elements[name].setAttribute('aria-label', label); }
    form.querySelector('.note').textContent = store ? w.note + w.kept + w.stays : w.note + w.stays; add.textContent = w.add; label(); form.querySelector('.close').textContent = w.close; go.textContent = w.send;
    tell(shown); show(view, false);
  });
}
