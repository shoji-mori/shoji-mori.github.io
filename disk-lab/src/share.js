// Sharing (the first Disk Lab's rounds 8, 11c and 20n, their words and rules): the site's mark, faint, at the stage's lower right,
// on the presenter's screen and in saved pictures (hidden by the visitor's choice, kept on this device and not in a link: it is
// not part of the view); the QR code of the view's link, or in the presenter of the scene's or the scenes', for an audience's
// phones; and the citation, one line in English for both languages.

import { qrEncode, qrSvg, qrBytes, qrCapacity } from './qr.js';
import { VERSION } from './changelog.js';

// The page's public address, its year and version, for the citation and for the QR code given from a copy on a laptop (or from
// localhost), whose own address the audience could not open. (Published at /disk-lab-next/ beside the first Disk Lab on
// 2026-12-08; at /disk-lab/ since 2026-12-10, the first one at /disk-lab-old/: the owner's choices. The version is the record of updates' latest: changelog.js.)
export const SITE = { url: 'https://shoji-mori.github.io/disk-lab/', year: 2026, version: VERSION };
// (in three parts, for the panel: the middle one, in its brackets, set fainter there, so that it is seen that the line stands without it)
export const citeParts = () => [`Mori, S. ${SITE.year}, Disk Lab`, ' (an interactive model of a protoplanetary disk)', ` [v${SITE.version}], ${SITE.url}`];
export const citeLine = () => citeParts().join('');

// ---- the mark ----
const KEEP_MARK = 'dl-next-mark';
export function markShown() { try { return localStorage.getItem(KEEP_MARK) !== '0'; } catch { return true; } }
export function setMarkShown(on) {
  try { if (on) localStorage.removeItem(KEEP_MARK); else localStorage.setItem(KEEP_MARK, '0'); } catch { /* private storage */ }
  document.getElementById('mark').hidden = !on;
}
let markImg = null;
// the mark's picture, decoded (null where it cannot be)
export async function markPicture() {
  if (!markImg) { markImg = new Image(); markImg.src = new URL('../logo-white.svg', import.meta.url).href; }
  try { await markImg.decode(); return markImg; } catch { return null; }
}
// the mark on a saved picture: 6 % of its width, 1.2 % of it from the lower right corner, at 0.2 (the old markOn)
export function stamp(c, img) {
  const g = c.getContext('2d'), w = Math.round(c.width * 0.06), h = Math.round(w * 677 / 1874), m = Math.round(c.width * 0.012);
  g.save(); g.globalAlpha = 0.2; g.drawImage(img, c.width - w - m, c.height - h - m, w, h); g.restore();
}

// ---- the QR code ----
// A link longer than a code of version 18 holds (89 modules: projected 2 m tall, some 2 cm a module, which a phone reads across a
// room) is not put in a code: the page's link with a place is, and the note says so.
export const QR_VERSION = 18, QR_BYTES = qrCapacity(QR_VERSION);
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost|.*\.test)$/;
// the address an audience can open: the page's own, served from a public host; else the public page's with the same hash
export function publicHref(href) {
  const u = new URL(href), pub = new URL(SITE.url);
  if (u.protocol === 'https:' && !LOCAL.test(u.hostname)) return u.href;
  return pub.origin + pub.pathname + u.hash;
}
// the code of a link: { svg, href, url (the address in letters, to read from the back of a room), long (it did not fit, the
// place's link instead) }, or null
export function qrFor(href, { place = 'whole', lang = 'ja', title = '' } = {}) {
  let h = publicHref(href), long = false;
  if (qrBytes(h).length > QR_BYTES) { const pub = new URL(SITE.url); h = pub.origin + pub.pathname + `#place=${place}&lang=${lang}`; long = true; }
  const code = qrEncode(h, { maxVersion: QR_VERSION });
  if (!code) return null;
  const u = new URL(h);
  return { svg: qrSvg(code, { title }), href: h, url: u.host + u.pathname.replace(/\/$/, ''), long, version: code.version };
}
