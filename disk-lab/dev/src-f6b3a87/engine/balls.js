// The bodies of "how planets form" in the disk's own picture: what each looks like (LOOKS, for the magnifier's close-ups too), and how the
// dust layer (dust.js) paints it. They were small pictures pasted onto the lines' canvas, and looked it (the owner, 2026-12-28: "like icons,
// as if stuck on"): lit alike all over beside a blazing star, cut out with a hard edge, with nothing of the dust before them. So now they
// are painted in the dust's light itself, before its glow and its curve: each a ball in the star's light from where the star is, its night
// side dark but for what the disk throws back, thin air bright at its limb where the star is behind it, its axis upright on the disk's
// plane; it hides what is behind it, throws a shadow away from the star, and some of the dust passes before it.
//
// Only the pixels about each ball are worked out, some thousand for the largest.

const RING = { c: [0.95, 0.8, 0.58], a: 1, tilt: 0.3, spin: 0.34, lump: 0.58, seed: 2.2 };
export const JUPITER = { c: [0.86, 0.66, 0.44], lump: 0.9, hue: 0 }, NEPTUNE = { c: [0.33, 0.6, 0.8], lump: 0.16, hue: 1 }, VENUS = { c: [0.95, 0.84, 0.6], lump: 0.18, seed: 8 }, URANUS = { c: [0.47, 0.76, 0.8], lump: 0.05, hue: 1, seed: 6 };
// each: its kind (lens.js), its colours (linear light) and shape, and the ring about it as the close-ups draw it
export const LOOKS = {
  rock: ['rock', { c: [0.62, 0.42, 0.28], rough: 0.8, lump: 0.3, seed: 7 }],
  ice: ['ice', { c: [0.42, 0.62, 0.8], rough: 0.5, lump: 0.28, seed: 2 }],
  body: ['molten', { c: [0.66, 0.5, 0.39], heat: 0.12, rough: 0.4, seed: 3 }],
  hot: ['molten', { c: [0.4, 0.3, 0.25], heat: 0.5, rough: 0.8, seed: 2 }],
  dark: ['rock', { c: [0.27, 0.25, 0.24], rough: 0.8, lump: 0.3, seed: 9 }],   // (a carbonaceous asteroid)
  mercury: ['rock', { c: [0.54, 0.48, 0.42], rough: 0.45, seed: 5 }],
  venus: ['giant', VENUS],
  earth: ['earth', { seed: 1, tilt: 0.41, spin: 1.2 }],
  mars: ['rock', { c: [0.78, 0.36, 0.18], rough: 0.45, seed: 3 }],
  jupiter: ['giant', { ...JUPITER, seed: 1, tilt: 0.1, spin: 0.3 }],
  young: ['giant', { ...JUPITER, seed: 1, tilt: 0.1, spin: 0.3, heat: 0.14 }],   // (Jupiter while gas falls onto it)
  warm: ['giant', { c: [0.95, 0.66, 0.46], lump: 0.05, heat: 0.5, seed: 6 }],   // (a clump of gas that has just fallen together: glowing, no bands yet)
  saturn: ['giant', { c: [0.93, 0.8, 0.56], lump: 0.35, seed: 4, tilt: 0.3 }, RING],
  uranus: ['giant', URANUS],
  neptune: ['giant', { ...NEPTUNE, seed: 2 }]
};

// A ball's numbers for the shader: its middle and radius (device px), the way to the star for the eye and how strong its light is, how much
// of the ball is there; and the shadow behind it, from its middle as far as (X, Y), px
export const BALL = 20;
const DARK = { 0: [0.5, 0.27, 0.15], 1: [0.12, 0.3, 0.62] }, SHADE = 0, ROCK = 1, GIANT = 2, EARTH = 3, RINGED = 4;
export function ball(list, name, x, y, r, L, light, a) {
  const [kind, o, ring] = LOOKS[name], air = kind === 'giant' ? (ring ? RINGED : GIANT) : kind === 'earth' ? EARTH : ROCK;
  list.push(x, y, r, air, L[0], L[1], L[2], light, ...(o.c || [0.1, 0.2, 0.4]), a, ...DARK[o.hue || 0], air === ROCK ? o.rough : o.lump || 0, o.seed || 0, o.heat || 0, ring ? 0.45 : o.tilt || 0, o.spin || 0);
}
export function shadow(list, x, y, r, X, Y, a) { list.push(x, y, r, SHADE, X, Y, 0, 0, 0, 0, 0, a, 0, 0, 0, 0, 0, 0, 0, 0); }

export const BALL_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aA; layout(location = 1) in vec4 aL; layout(location = 2) in vec4 aC; layout(location = 3) in vec4 aD; layout(location = 4) in vec4 aS;
uniform vec2 uRes; out vec2 vP; flat out vec4 vA, vL, vC, vD, vS;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), p; vA = aA; vL = aL; vC = aC; vD = aD; vS = aS;
  if (aA.w < 0.5) { vec2 d = aL.xy, n = normalize(vec2(-d.y, d.x) + 1e-4); vP = vec2(q.x, 2.0 * q.y - 1.0); p = aA.xy + d * q.x + n * vP.y * aA.z * 1.25; }
  else { vP = (2.0 * q - 1.0) * (aA.w > 3.5 ? 2.4 : 1.3 + 2.0 / aA.z); p = aA.xy + vec2(vP.x, -vP.y) * aA.z; }
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
export const BALL_FS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec4 vA, vL, vC, vD, vS; uniform float uTilt; uniform vec3 uRound; out vec4 o;   // (the eye's height over the plane; what light comes from all round)
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// (w: a pixel's width there; what is finer is left out)
float fb(vec3 x, float w) { float s = 0.0, a = 0.5, f = 1.0; for (int i = 0; i < 4; i++) { s += a * mix(0.5, ns(x * f + float(i) * 7.3), smoothstep(0.9, 0.35, f * w)); a *= 0.5; f *= 2.1; } return s / 0.9375; }
// from linear light to what the layer's own curve (dust.js OUT_FS) makes the same of as film would
vec3 film(vec3 l) { vec3 d = pow(1.0 - exp(-max(l, 0.0)), vec3(1.0 / 2.2)); float M = max(max(d.r, d.g), d.b) + 1e-4; return d / M * -log(max(1.0 - M, 0.03)); }
void main() {
  float a = vC.a;
  if (vA.w < 0.5) { o = vec4(0.0, 0.0, 0.0, a * smoothstep(1.0, 0.3, abs(vP.y)) * pow(1.0 - vP.x, 1.3)); return; }
  vec3 L = vL.xyz, sun = vL.w * vec3(1.0, 0.93, 0.82); float rr = dot(vP, vP), r = sqrt(rr), w = 1.0 / vA.z, e = smoothstep(1.0 + 0.8 * w, 1.0 - 0.9 * w, r);
  // (its axis: upright on the disk's plane, but for its own lean)
  vec3 X = vec3(cos(vS.z), sin(vS.z), 0.0), A = vec3(-sin(vS.z), cos(vS.z), 0.0); A = normalize(vec3(A.x, A.y * cos(uTilt), max(sin(uTilt), 0.12))); X = normalize(X - A * dot(A, X)); vec3 Y = cross(X, A);
  vec3 n = r < 1.0 ? vec3(vP, sqrt(1.0 - rr)) : vec3(vP / r, 0.0), m = vec3(dot(n, X), dot(n, A), dot(n, Y));
  float c = cos(vS.w), s = sin(vS.w); m.xz = vec2(c * m.x - s * m.z, s * m.x + c * m.z);
  float mu = n.z, d = dot(n, L), fw = w / max(mu, 0.25), back = max(-L.z, 0.0), side = 0.5 + 0.5 * dot(n.xy, normalize(L.xy + 1e-4)); vec3 q = m + vS.x * 5.1, al = vC.rgb, add = vec3(0.0); float lit, air = 0.0;
  if (vA.w < 1.5) {
    float f = fb(q * 2.6, 2.6 * fw), g = fb(q * 6.0 + 4.0, 6.0 * fw), k = 0.55 * vD.a;
    vec3 u = vec3(fb((q + X * 0.05) * 6.0 + 4.0, 6.0 * fw), fb((q + A * 0.05) * 6.0 + 4.0, 6.0 * fw), 0.0) - g;   // (its ground's slant, near enough at this size)
    lit = max(dot(normalize(n - k * 4.0 * (X * u.x + A * u.y)), L), 0.0) * smoothstep(-0.05, 0.22, d); al *= mix(0.4, 1.3, smoothstep(0.3, 0.7, f)) + 0.9 * (g - 0.5);
    float h = vS.y, t = smoothstep(0.62 - 0.4 * h, 0.8 - 0.25 * h, 0.55 * f + 0.45 * g); add = h * h * (vec3(1.0, 0.3, 0.06) * 6.0 * t + vec3(0.8, 0.12, 0.02) * h);
  } else if (vA.w > 2.5 && vA.w < 3.5) {
    float land = smoothstep(0.5, 0.56, fb(q * 1.7, 1.7 * fw)), cl = smoothstep(0.47, 0.68, fb(q * vec3(2.4, 4.2, 2.4) + 0.8 * fb(q * 2.0 + 3.0, 2.0 * fw), 4.0 * fw));
    al = mix(mix(vec3(0.03, 0.09, 0.22), vec3(0.2, 0.17, 0.09), land), vec3(0.78), 0.85 * cl); lit = max(d, 0.0) * smoothstep(-0.08, 0.3, d); air = 1.0; al = mix(al, vec3(0.3, 0.5, 0.9), 0.35 * pow(1.0 - mu, 3.0));
  } else {
    float f = fb(vec3(q.x * 1.6, q.y * 7.0, q.z * 1.6), 7.0 * fw), z = m.y * 13.0 + 1.6 * (f - 0.5) + vS.x, b = sin(z) + 0.5 * sin(2.1 * z + 1.0) * smoothstep(0.3, 0.1, 2.1 * 13.0 * fw / 3.14);
    al = mix(al, mix(al, vD.rgb, 0.8), 0.75 * vD.a * smoothstep(0.9, -0.9, b)) * (1.0 + 0.4 * vD.a * (f - 0.5)) * (0.8 + 0.2 * smoothstep(1.0, 0.5, abs(m.y)));
    lit = max(d + 0.03, 0.0) * smoothstep(-0.1, 0.35, d) * mix(1.0, sqrt(max(mu, 0.0)), 0.45); air = 0.7; add = vS.y * vec3(1.0, 0.36, 0.1) * (0.35 + 0.65 * mu) * (0.5 + f);   // (a young one is still hot)
  }
  vec3 tint = mix(al, vA.w > 2.5 && vA.w < 3.5 ? vec3(0.4, 0.62, 1.0) : vec3(0.9), 0.4), v = al * (sun * lit + uRound * (0.6 + 0.4 * dot(n, A))) + add;
  // (the air at its limb, lit from behind)
  v += air * tint * sun * pow(1.0 - mu, 3.0) * side * side * (0.12 + 0.9 * back);
  float cover = e; v *= e;
  if (vA.w > 3.5) {   // (its ring, in the plane of its equator: where the line of sight meets that; the shadow of the ball on it)
    float z = -dot(vP, A.xy) / A.z; vec3 P = vec3(vP, z); float R = length(P), k = smoothstep(1.24, 1.3, R) * smoothstep(2.27, 2.2, R) * (1.0 - 0.85 * smoothstep(0.05, 0.02, abs(R - 1.98))) * mix(0.25, 0.8, smoothstep(1.45, 1.6, R)) * (0.93 + 0.07 * sin(R * 23.0));
    float t = dot(P, L), dark = t < 0.0 ? smoothstep(0.94, 1.06, sqrt(max(R * R - t * t, 0.0))) : 1.0; k *= r < 1.0 && z < n.z ? 1.0 - e : 1.0;
    v = mix(v, vec3(0.8, 0.68, 0.5) * (sun * 0.2 * dark + uRound), k); cover = mix(cover, 1.0, 0.8 * k);
  }
  // (what it shines of itself, seen in the air about it)
  float out1 = max(r - 1.0, 0.0), g = (1.0 - cover) * smoothstep(1.3 + 2.0 * w, 1.0, r);
  o = vec4(film(v / max(cover, 1e-3)) * cover + g * exp(-9.0 * out1) * (air * tint * vL.w * side * side * side * (0.10 + 0.25 * back) + vec3(1.0, 0.35, 0.1) * 0.8 * vS.y), cover) * a;
}`;
