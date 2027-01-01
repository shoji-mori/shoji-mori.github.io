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
// _email: how the notice of it is headed, documentation.formspark.io)
export function letter({ message, email = '', token, link, lang, agent, size, errors: wrong = [] }) {
  const said = message.trim(), head = said.replace(/\s+/g, ' ');
  return {
    message: said, ...(email.trim() ? { email: email.trim() } : {}), version: 'Disk Lab v' + VERSION, link, language: lang, browser: agent, screen: size,
    ...(wrong.length ? { errors: wrong.join('\n') } : {}), _email: { subject: 'Disk Lab: ' + (head.length > 40 ? head.slice(0, 40) + '…' : head) }, 'cf-turnstile-response': token
  };
}

// The dialog, once for the page. words(): the page's words now (words.js feedback); lang(): its language; link(): the address of what is seen.
// Returns what writes its words anew. (Asked for again, when the live page gives way to the stills: the same dialog, told by these from then on.)
let page = null, paint = null;
export function feedback(asks) {
  page = asks; if (paint) return paint;
  const words = () => page.words(), lang = () => page.lang();
  const d = $('#feedback'), form = $('#feedback form'), box = form.querySelector('.check'), said = form.querySelector('.state'), go = form.querySelector('[type=submit]');
  let api = null, id = null, token = '', asked = false, busy = false, at = '', shown = '', late = 0;
  const tell = (key = '') => { shown = key; said.textContent = key && words()[key]; };
  const ready = () => { go.disabled = busy || asked; };
  const halt = (key) => { clearTimeout(late); asked = false; ready(); tell(key); };
  // (the script once; after a failure, again at the next try)
  const load = () => (api ||= new Promise((ok, no) => {
    if (window.turnstile) { ok(window.turnstile); return; }
    const s = document.createElement('script');
    s.src = CHECK; s.async = true;
    s.onload = () => (window.turnstile ? ok(window.turnstile) : no(new Error('no challenge')));
    s.onerror = () => { s.remove(); no(new Error('the challenge did not load')); };
    document.head.append(s);
  }).catch((e) => { api = null; throw e; }));
  // (it shows only where it has something to ask)
  const check = async () => {
    try {
      const t = await load();
      if (!d.open || id !== null) return;
      id = t.render(box, {
        sitekey: box.dataset.sitekey, theme: 'dark', language: lang(), appearance: 'interaction-only', size: form.clientWidth < 300 ? 'compact' : 'flexible',
        callback: (v) => { token = v; if (shown === 'unchecked') tell(); if (asked) { clearTimeout(late); asked = false; send(); } },
        'before-interactive-callback': () => requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest' })),
        'expired-callback': () => { token = ''; },
        'error-callback': () => { token = ''; halt('unchecked'); return true; }
      });
    } catch { if (d.open) halt('unchecked'); }
  };
  const uncheck = () => { if (id !== null) window.turnstile.remove(id); id = null; token = ''; };
  async function send() {
    busy = true; ready(); tell('sending');
    try {
      const f = new FormData(form), body = letter({ message: f.get('message'), email: f.get('email'), token, link: at, lang: lang(), agent: navigator.userAgent, size: `${innerWidth} x ${innerHeight}, x${devicePixelRatio}`, errors });
      token = '';   // (good for one sending)
      const r = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT) });
      if (!r.ok) throw new Error(String(r.status));
      form.reset(); tell('sent');
    } catch { tell('unsent'); }
    busy = false; ready();
    if (id !== null) window.turnstile.reset(id);
  }
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const text = form.elements.message;
    if (busy || asked || form.elements._honeypot.value) return;
    if (!text.value.trim()) { text.value = ''; text.reportValidity(); return; }
    if (token) { send(); return; }
    // (not yet through the challenge: sent as soon as it is)
    asked = true; ready(); tell('checking'); late = setTimeout(() => halt('unchecked'), PATIENCE); if (id === null) check(); else if (window.turnstile.isExpired(id)) window.turnstile.reset(id);
  });
  $('#feedbackBtn').addEventListener('click', () => { at = page.link(); tell(); d.showModal(); check(); });
  form.querySelector('.close').addEventListener('click', () => d.close());
  d.addEventListener('close', () => { clearTimeout(late); asked = false; ready(); uncheck(); });
  return (paint = () => {
    const w = words(), b = $('#feedbackBtn');
    b.querySelector('span').textContent = w.btn; b.setAttribute('aria-label', w.title); b.title = w.title;
    form.querySelector('h2').textContent = w.title;
    for (const [name, ph, label] of [['message', w.ask, w.message], ['email', w.email, w.email]]) { form.elements[name].placeholder = ph; form.elements[name].setAttribute('aria-label', label); }
    form.querySelector('.note').textContent = w.note; form.querySelector('.close').textContent = w.close; go.textContent = w.send;
    tell(shown);
  });
}
