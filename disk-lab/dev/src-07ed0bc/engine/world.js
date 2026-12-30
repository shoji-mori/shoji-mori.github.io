// What lies beyond the disk's own cloud, behind it in the picture: the sky with the Milky Way as it is seen from about the Sun, the
// stars around the Sun, the Galaxy from outside, and the Solar System from near. The pictures are the opening's (opening/render.js, its
// shaders and its bakes), made in the engine's own context when the page has time for it, and drawn for the engine's eye (where.js has
// the frames). Into a target of the canvas's size, in the light the display pass takes: shaders.js AROUND adds it behind the cloud.

import { target, freeTarget, bindTex } from './gl.js';
import { KPC, TAN, toGalaxy, dirGalaxy, dirSolar, sunAt, today } from './where.js';
import { M, SUN_G, ss } from '../opening/path.js';

const HALF = (gl) => ({ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR });
const GAL_PX = [420000, 150000];   // (the Galaxy's march, dear and soft, at so many pixels: opening/render.js NEAR_GALAXY_PX)
// from where (au) the page's own few stars give way to this sky
export const SKY_FROM = [1500, 14000];
// log10 of a gain by the picture's scale, joined linearly
const keyed = (keys, L) => { let i = 0; while (i < keys.length - 2 && L > keys[i + 1][0]) i++; const [a, u] = keys[i], [b, v] = keys[i + 1]; return 10 ** (u + (v - u) * Math.min(1, Math.max(0, (L - a) / (b - a)))); };

export class World {
  constructor(gl, { small = false } = {}) { this.gl = gl; this.small = small; this.ready = false; this.busy = null; this.T = this.G = null; this.key = ''; }

  // made once, over some tens of frames; what: called when it is there. (A page whose browser cannot make it keeps its own few stars)
  begin(what = () => {}) {
    if (this.busy) return this.busy;
    return (this.busy = import('../opening/render.js').then(async ({ OpeningRender, PL_LOOK }) => {
      if (this.dead) return;
      const R = this.R = new OpeningRender(this.gl.canvas, { gl: this.gl });
      await R.prepareWorld({ big: !this.small });
      const P = today;
      this.pos = new Float32Array(P.flatMap((p) => [...p.pos, PL_LOOK.R[p.id]]));
      this.col = new Float32Array(P.flatMap((p) => PL_LOOK.C[p.id]));
      this.ready = true;
      what();
    }).catch((err) => { if (!this.dead) console.warn('the sky beyond the cloud:', err); this.failed = true; }));
  }
  end() { this.dead = true; if (this.R) { this.R.dead = true; this.R.kick(); } }

  // What each part is given for an eye (its place, kpc from the Galaxy's centre) at the distance d (au) from what it looks at
  gains(d, sunD) {
    const R = this.R, L = Math.log10(d * TAN * M.AU), Ls = Math.log10(Math.max(sunD, 1e-3) * TAN * M.AU), pano = 1 - ss(17.6, 18.8, L), x = ss(17.0, 20.3, L);
    // (the exposure: up between the stars, where little else is seen; down beside the Sun, whose planets and orbits would be lost among them)
    const rise = keyed([[13.6, 0], [15.4, 0.34], [17.2, 0.18], [18.1, -0.1], [18.7, -0.34], [19.4, -0.3], [20.3, 0]], L) * keyed([[10.6, -1.5], [12.85, -1.05], [14.4, 0]], Ls);
    return { mw: R.cal.pano ** (1 - x) * R.cal.gal ** x * rise, rise, pano, galaxy: 1 - pano, grain: 1 - ss(18.2, 19.0, L), stars: 1 - ss(19.1, 20.0, L),
      solar: 1 - ss(14.2, 15.3, Ls), orbits: 1 - ss(13.3, 14.3, Ls), dots: 1 - ss(13.0, 14.0, Ls) };
  }

  // stars: whether the stars are shown (the show panel's switch): those about the Sun, but the Sun itself, the first of them (opening/stars.js),
  // and the grain of faint ones in the Milky Way's light. Without them the light of the Galaxy stays, from within it and from outside, where the
  // points on its plane are of its own body; and the Sun, the planets and their orbits
  draw(cam, kind, w, h, { dpr = 1, stars = true } = {}) {
    const gl = this.gl, R = this.R, key = [w, h, dpr, stars, kind, cam.d, ...cam.pos, ...cam.basis, cam.tanX, ...cam.at].join();
    if (key === this.key && this.T) return this.T;
    this.key = key;
    if (!this.T || this.T.w !== w || this.T.h !== h) { freeTarget(gl, this.T); this.T = target(gl, w, h, [HALF(gl)]); }
    const eye = (pos, turn) => ({ pos, right: turn(cam.right), up: turn(cam.up), fwd: turn(cam.fwd) }), sun = sunAt(kind), rel = cam.pos.map((x, i) => x - sun[i]), sunD = Math.hypot(...rel);
    const pG = toGalaxy(cam.pos, kind), G = eye(pG, dirGalaxy), S = eye(dirSolar(rel), dirSolar), N = eye(dirGalaxy(rel).map((x) => x / KPC * 1e3), dirGalaxy);
    const g = this.gains(cam.d, sunD), pix = 2 * cam.tanY / h;
    const use = (p, e, share) => {
      gl.useProgram(p.prog);
      gl.uniformMatrix3fv(p.u.uBasis, false, [...e.right, ...e.up, ...e.fwd]);
      gl.uniform2f(p.u.uTan, cam.tanX, cam.tanY);
      gl.uniform2fv(p.u.uAt, cam.at);
      gl.uniform3fv(p.u.uEye, e.pos);
      if (p.u.uW) gl.uniform1f(p.u.uW, share);
      return p;
    };
    gl.bindVertexArray(R.vao);
    gl.disable(gl.BLEND);
    // the Galaxy, at fewer pixels
    if (g.galaxy > 0) {
      const k = Math.min(1, Math.sqrt(GAL_PX[this.small ? 1 : 0] / (w * h))), gw = Math.max(1, Math.round(k * w)), gh = Math.max(1, Math.round(k * h));
      if (!this.G || this.G.w !== gw || this.G.h !== gh) { freeTarget(gl, this.G); this.G = target(gl, gw, gh, [HALF(gl)]); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.G.fbo);
      gl.viewport(0, 0, gw, gh);
      const p = use(R.p.galaxy, G, g.galaxy);
      bindTex(gl, 0, R.galT.tex[0].tex, p.u.uMap);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, R.noise); gl.uniform1i(p.u.uN3, 1);
      gl.uniform1f(p.u.uGain, g.mw);
      gl.uniform1f(p.u.uDetail, 1 - ss(0.4, 1.5, Math.abs(pG[2])));
      gl.uniform1i(p.u.uSteps, Math.abs(pG[2]) < 1.5 ? 200 : 130);
      gl.uniform1f(p.u.uRay, 2 * cam.tanY / gh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_3D, null);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.G.fbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.T.fbo);
      gl.blitFramebuffer(0, 0, gw, gh, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.T.fbo);
    gl.viewport(0, 0, w, h);
    if (!(g.galaxy > 0)) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const away = g.galaxy * ss(0.15, 0.6, Math.abs(pG[2]));
    if (away > 0) {
      const p = use(R.p.galStars, G, away);
      bindTex(gl, 0, R.galT.tex[0].tex, p.u.uMap);
      gl.uniform1f(p.u.uGain, g.mw * 0.15);
      gl.uniform1f(p.u.uRay, pix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // the sky from about the Sun, its stars
    if (g.grain > 0) {
      const p = use(R.p.pano, G, g.pano);
      bindTex(gl, 0, R.panoT.tex[0].tex, p.u.uPano);
      gl.uniform1f(p.u.uGain, g.mw);
      gl.uniform1f(p.u.uGrain, stars ? g.grain : 0);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uLod0, Math.log2(R.panoW / (2 * Math.PI)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (g.stars > 0) {
      const p = use(R.p.stars, N);
      gl.bindVertexArray(R.starVao);
      gl.uniform1f(p.u.uK, 40 * g.rise * g.stars);
      gl.uniform1f(p.u.uPx, dpr);
      gl.uniform4f(p.u.uCut, 0, 0, 1, 0);
      gl.uniform1f(p.u.uSide, 0);
      gl.uniform1f(p.u.uSunW, 1 - g.solar);
      gl.drawArrays(gl.POINTS, 0, stars ? R.nStars : 1);
      gl.bindVertexArray(R.vao);
    }
    // the Sun, the planets and their orbits
    if (g.solar > 0) {
      const p = use(R.p.solar, S, g.solar);
      gl.uniform4fv(p.u.uPl, this.pos);
      gl.uniform3fv(p.u.uPlC, this.col);
      gl.uniform4f(p.u.uMoonO, 0, 0, 0, 1);
      gl.uniform1f(p.u.uPix, pix);
      gl.uniform1f(p.u.uGain, 1);
      gl.uniform1f(p.u.uOrbits, g.orbits);
      gl.uniform2f(p.u.uDots, 0.5, g.dots);
      gl.uniform1f(p.u.uLine, Math.min(Math.max(h / 1000, 0.8), 2.5));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    bindTex(gl, 0, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
    return this.T;
  }
}
export { SUN_G };
