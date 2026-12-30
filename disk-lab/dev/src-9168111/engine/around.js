// What lies around the disk, drawn behind it, before it and beside it (surroundings.js has the plan of it): the cloud, its stars, the
// streamers and, near a massive star, the disk's own ionized front. In the model look alone.
//   bake: the density (an optical depth a parsec, on a log scale) in nested boxes of N^3 cells, half as wide 0.0875 pc to 1.4 kpc, one above
//     another in a 3D texture; and at half as many cells a side the light in it: red the share of the sky's light that reaches the place,
//     green that of the light from the Galaxy's inner side, blue the light of the young stars within the dust about it (or, by a massive
//     star, of the ionized gas), alpha the blue light that stars beside the dust throw on it (or what of the massive star's light arrives).
//   march: a ray through it for each pixel at a fraction of the picture's size, its steps finest about the point looked at and longer
//     and longer away from it, so that the same number serves a view of 1000 au and one of 5 pc. The light in two layers, what lies
//     beyond the point looked at and what lies before it: the display pass (shaders.js AROUND) sets the disk's picture between them.
//   layer: the stars and the fronts, at the canvas's own size, over them.

import { program, target, freeTarget, texture, bindTex, FULLSCREEN_VS } from './gl.js';
import { PC, LEVELS, FIL_U, MASSIVE_U, LANE_N, STREAMERS, planOf, farCloud, laneTable, frontOf, frontApart } from './surroundings.js';
import { NEAR, BUBBLE, toDisk, sunAt, dirDisk } from './where.js';

const HALF = (gl) => ({ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.LINEAR });
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const f = (x) => { const s = String(+x.toPrecision(7)); return /[.e]/.test(s) ? s : s + '.0'; };
// where most of the sky's light comes from, for the clouds: the Galaxy's inner side, a little above its dusty plane
const KEY = (() => { const v = dirDisk([1, 0.15, 0.62]), l = Math.hypot(...v); return v.map((x) => x / l); })();
const SEGS = 1600, CELLS = 8, NL = LEVELS.length;
const RHO0 = 0.004, RHOL = Math.log2(1 + 1600 / RHO0);   // (the density's log scale: 0.004 to 1600 optical depths a parsec)
// from where (au) the cloud shows, in the model look: under it the page's picture is as it was
export const SHOWS = [620, 2600];

const COMMON = `
const float PC = ${f(PC)}, RHO0 = ${f(RHO0)}, RHOL = ${f(RHOL)};
const float HALFW[${NL}] = float[${NL}](${LEVELS.map(f).join(', ')});
uniform highp sampler3D uDens, uLight, uNoise;
uniform float uN;                  // the density's cells a side of a box
float dec(float v) { return RHO0 * (exp2(v * RHOL) - 1.0); }
float enc(float r) { return log2(1.0 + r / RHO0) / RHOL; }
vec3 inBox(int k, vec3 p, float n) { vec3 q = clamp(p / HALFW[k] * 0.5 + 0.5, 0.5 / n, 1.0 - 0.5 / n); return vec3(q.xy, (q.z + float(k)) * ${f(1 / NL)}); }
// Which box holds p (pc): the smallest that does and whose cells are not finer than the step s; its number, and how far (0 to 1) the next
// larger is mixed in, over a quarter of their ratio. -1: none does
vec2 boxOf(vec3 p, float s) {
  float m = max(max(abs(p.x), abs(p.y)), abs(p.z));
  if (m > 0.98 * HALFW[0]) return vec2(-1.0, 0.0);
  float g = clamp(max(log(m / ${f(0.96 * LEVELS[NL - 1])}), log(0.5 * s * uN / ${f(LEVELS[NL - 1])})) / log(4.0), 0.0, ${f(NL - 1)}), up = ceil(g - 1e-4);
  return vec2(${f(NL - 1)} - up, ${f(NL - 1)} - up > 0.5 ? smoothstep(0.72, 1.0, 1.0 - (up - g)) : 0.0);
}
float rhoIn(vec2 b, vec3 p) {
  if (b.x < 0.0) return 0.0;
  int k = int(b.x);
  float a = textureLod(uDens, inBox(k, p, uN), 0.0).r;
  if (b.y > 0.0) a = mix(a, textureLod(uDens, inBox(k - 1, p, uN), 0.0).r, b.y);
  return dec(a);
}
vec4 lightIn(vec2 b, vec3 p) {
  if (b.x < 0.0) return vec4(1.0, 1.0, 0.0, 0.0);
  int k = int(b.x);
  vec4 a = textureLod(uLight, inBox(k, p, 0.5 * uN), 0.0);
  return b.y > 0.0 ? mix(a, textureLod(uLight, inBox(k - 1, p, 0.5 * uN), 0.0), b.y) : a;
}
float rhoAt(vec3 p, float s) { return rhoIn(boxOf(p, s), p); }
vec4 nz4(vec3 p) { return textureLod(uNoise, p * ${f(1 / CELLS)}, 0.0); }
float nz(vec3 p) { return nz4(p).r; }
`;

// Gradient noise that repeats after CELLS cells, four of them, each with two octaves more: a slice of the 3D texture they are held in
const NOISE_FS = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 o; uniform float uZ;
uint h3(uvec3 v) { uint h = v.x * 0x8da6b343u ^ v.y * 0xd8163841u ^ v.z * 0xcb1ab31fu; h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16; return h; }
vec3 g3(ivec3 c, int n, uint s) { uvec3 v = uvec3((c % n + n) % n) + s * 97u; uint h = h3(v); float u = float(h & 65535u) / 32767.5 - 1.0, a = float(h >> 16) / 65535.0 * 6.2831853, q = sqrt(1.0 - u * u); return vec3(q * cos(a), q * sin(a), u); }
float gn(vec3 p, int n, uint s) {
  ivec3 c = ivec3(floor(p)); vec3 f = p - vec3(c), w = f * f * f * (f * (6.0 * f - 15.0) + 10.0); float r = 0.0;
  for (int i = 0; i < 8; i++) { ivec3 k = ivec3(i & 1, (i >> 1) & 1, i >> 2); vec3 e = vec3(k), x = mix(1.0 - w, w, e); r += x.x * x.y * x.z * dot(g3(c + k, n, s), f - e); }
  return r;
}
void main() {
  vec3 p = vec3(vUv, uZ) * ${f(CELLS)}; vec4 v;
  for (int i = 0; i < 4; i++) { uint s = uint(3 * i + 1); v[i] = gn(p, ${CELLS}, s) + 0.45 * gn(2.0 * p, ${2 * CELLS}, s + 1u) + 0.2 * gn(4.0 * p, ${4 * CELLS}, s + 2u); }
  o = clamp(0.5 + 0.62 * v, 0.0, 1.0);
}`;

// ---- the bake ----
const SHAPE = `
uniform sampler2D uSegs;
uniform int uCount;
uniform float uZ, uMassive;
uniform vec3 uSunP;                 // the Sun (pc)
uniform vec4 uCores[96];
uniform float uCoreK[96];
uniform int uCoresN;
in vec2 vUv;
out vec4 o;
vec4 fbm4(vec3 p) { return 0.5 * nz4(p) + 0.27 * nz4(p * 2.03 + 3.1) + 0.15 * nz4(p * 4.1 + 7.7) + 0.08 * nz4(p * 8.3 + 1.9); }
float fbm(vec3 p) { return fbm4(p).r; }
vec3 warp(vec3 p) { return fbm4(p + 11.3).gba - 0.5; }
`;
const DENS_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
${COMMON}${SHAPE}
uniform int uLevel;
uniform vec3 uO;
const vec3 ALONG = vec3(${FIL_U.map(f).join(', ')});
// Two fields of noise are both at their mean along lines, and each is on sheets: gas gathered there is a web of filaments where sheets meet.
// q: the place in the noise's cells; k: how fast the fields change there (a cell); R: the lines' radius, cells. x: the lines, y: the sheets
vec2 web(vec3 q, float k, float R) {
  vec2 n = (fbm4(q + 21.7).rg - 0.5) / k; float a = n.x, b = n.y;
  return vec2(pow(1.0 + (a * a + b * b) / (R * R), -1.5), exp(-a * a / 0.03) + 0.6 * exp(-b * b / 0.02));
}
// a field of noise with the mean 0 and a spread of 1
vec4 gz(vec3 p) { return (fbm4(p) - 0.5) / 0.082; }
void main() {
  float L = HALFW[uLevel], h = 2.0 * L / uN;
  vec3 p0 = (vec3(gl_FragCoord.xy, uZ + 0.5) / uN * 2.0 - 1.0) * L;
  float r = length(p0);
  // (the filaments sway at every scale, from a tenth of a parsec up, but not where the disk is)
  vec3 p = p0;
  for (int k = 0; k < 5; k++) { float l = 0.12 * exp2(1.75 * float(k)); if (l < 1.5 * h) continue; p += l * (k > 2 ? 0.2 : 0.10) * smoothstep(0.4 * l, 2.5 * l, r) * gz(p0 * (0.7 / l) + 5.3 * float(k)).gba; }
  float rho = 0.0, thin = 0.0, best = 1e9, tp = 1.0; vec4 F = vec4(0.0);
  int id = -1;
  for (int i = 0; i <= uCount; i++) {
    vec4 A = i < uCount ? texelFetch(uSegs, ivec2(i, 0), 0) : vec4(0.0, 0.0, 0.0, 1e6);
    int k = int(floor(A.w));
    if (k != id && id >= 0) {
      // (a filament: a flat core and wings as r^-2.4, closed at fifteen radii, thinning out toward its ends (tp), denser and thinner along it;
      // and the thin gas about it)
      float R = F.x * mix(0.55, 1.0, tp), Rh = max(R, 0.7 * h), w = max(0.0, 1.0 - best / (225.0 * Rh * Rh));
      rho += F.y * tp * exp(0.75 * gz(p0 * (0.085 / F.x) + float(id) * 3.7).r - 0.2) * w * w * pow(R / Rh, 1.25) * pow(1.0 + best / (Rh * Rh), -1.2);
      float Rs = max(F.z, 0.8 * h);
      thin += F.w * min(1.0, 3.0 * tp) * pow(F.z / Rs, 1.5) * exp(-best / (Rs * Rs));
      best = 1e9;
    }
    if (i == uCount) break;
    vec4 B = texelFetch(uSegs, ivec2(i, 1), 0);
    id = k;
    vec3 pa = p - A.xyz, ba = B.xyz - A.xyz;
    float s = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
    vec3 q = pa - ba * s;
    if (dot(q, q) < best) { best = dot(q, q); F = texelFetch(uSegs, ivec2(i, 2), 0); tp = mix(fract(A.w), B.w, s) / 0.98; }
  }
  // (the thin gas: uneven at every scale, and in it a web of finer lines)
  if (thin > 1e-4) {
    float u = 0.0, v = 0.0;
    for (int k = 0; k < 4; k++) { float l = 0.5 * exp2(2.0 * float(k)); if (l < 1.2 * h) continue; vec4 n = gz(p0 * (0.6 / l) + 1.7 * float(k) + 20.0); u += 0.62 * n.r * smoothstep(0.2 * l, 1.5 * l, r + 0.5); v += 0.5 * n.g; }
    thin *= exp(1.05 * u - 0.55);
    if (h < 0.5) {
      vec3 q1 = p0 - 0.45 * ALONG * dot(p0, ALONG) + 0.55 * warp(p0 * 0.8 + 9.0) + 0.12 * warp(p0 * 4.0 + 3.0); float R1 = max(0.03, 0.75 * h), R0 = max(0.018, 0.75 * h);
      vec2 A = web(q1 * 0.9, 0.42, R1 * 0.9), B = web(q1 * 2.7 + 5.0, 0.42, R0 * 2.7);
      rho += smoothstep(0.5, 0.2, h) * min(thin, 1.5) * (30.0 * pow(0.03 / R1, 1.2) * A.x * exp(0.8 * v) + 11.0 * (0.018 / R0) * B.x * (0.2 + A.y));
    }
  }
  for (int i = 0; i < uCoresN; i++) {
    vec3 q = p0 - uCores[i].xyz; float R = max(uCores[i].w, 0.8 * h), d2 = dot(q, q);
    if (d2 < 0.09) rho += uCoreK[i] * 620.0 * pow(uCores[i].w / R, 2.0) * pow(1.0 + d2 / (R * R), -1.4) * (1.0 - smoothstep(0.03, 0.09, d2));
  }
  rho += thin;
  if (uMassive > 0.5) {
    // (the cavity the hot stars have made in the cloud: its far wall under and behind the disk, open toward uO; the wall uneven, with
    // ridges that stand into the cavity; from some 4 pc on the cloud it is the edge of, Orion A, drawn as the others are. It is centred on the
    // disk (r, p0: from the disk's star), not on the hot star, whose direction alone it takes (uO): the gas is gone within 0.35 pc of the
    // disk and the wall some 1 pc off, so that the star stands inside at any distance that can be set, 0.01 to 0.3 pc. Its light: LIGHT_FS)
    float n = fbm(p * 0.8 + 2.0), t = fbm(p0 * 2.7 + warp(p0 * 2.0) * 1.2);
    float open = dot(p0, uO), wall = 1.05 + 0.75 * smoothstep(-0.5, 1.4, open) + 2.3 * (fbm(p0 * 0.7 + 4.0) - 0.5) + 0.42 * (abs(fbm(p0 * 2.6) - 0.5) * 2.0 - 0.3) * smoothstep(0.3, 1.0, r);
    float sd = r - wall, body = smoothstep(-0.02, 0.10 + h, sd) * (1.0 - smoothstep(0.9, 2.3, open + 0.9 * (n - 0.5))), own = 1.0 - smoothstep(0.5, 1.5, sd + 0.8 * (n - 0.5));
    rho = rho * smoothstep(0.35, 0.8, r) * mix(1.0 - smoothstep(-1.0, 3.0, open - 0.4 * r), 1.0, own) + own * body * (9.0 + 70.0 * pow(smoothstep(0.3, 0.75, t), 2.0)) + own * 0.35 * smoothstep(0.45, 0.8, t);
  }
  // (the thin gas between the clouds, in a layer about the Galaxy's plane, the Sun's bubble empty of it)
  if (h > 0.3) {
    vec4 n = gz(p0 * 0.0045 + 3.0), m = gz(p0 * 0.017 + 0.35 * n.gba);
    vec4 e = gz(p0 * 0.05 + 0.5 * m.gba);
    rho += 0.0075 * exp(-pow((p0.z - uSunP.z) / 75.0, 2.0)) * smoothstep(0.75, 1.15, length(p0 - uSunP) / ${f(BUBBLE)} + 0.05 * n.g) * exp(-m.r * m.r / 0.16) * exp(0.8 * n.r + 0.9 * e.r - 0.9);
  }
  o = vec4(enc(max(rho, 0.0)), 0.0, 0.0, 1.0);
}`;
const LIGHT_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
${COMMON}${SHAPE}
uniform int uLevel;
uniform vec4 uStars[96];
uniform float uStarC[96];
uniform int uStarsN;
uniform vec3 uHot, uKeyU;
const vec3 DIR[12] = vec3[12](vec3(0.0, 0.526, 0.851), vec3(0.0, -0.526, 0.851), vec3(0.0, 0.526, -0.851), vec3(0.0, -0.526, -0.851),
  vec3(0.526, 0.851, 0.0), vec3(-0.526, 0.851, 0.0), vec3(0.526, -0.851, 0.0), vec3(-0.526, -0.851, 0.0),
  vec3(0.851, 0.0, 0.526), vec3(-0.851, 0.0, 0.526), vec3(0.851, 0.0, -0.526), vec3(-0.851, 0.0, -0.526));
float depth(vec3 p, vec3 u, float h, float far, int n) {
  float t = 0.0, tau = 0.0, k = pow(far / h, 1.0 / float(n)), a = h;
  for (int i = 0; i < n; i++) { float b = a * k, ds = a - t; tau += rhoAt(p + u * (t + 0.5 * ds), ds) * ds; t = a; a = b; }
  return tau;
}
void main() {
  float L = HALFW[uLevel], n = 0.5 * uN, h = 2.0 * L / n;
  vec3 p = (vec3(gl_FragCoord.xy, uZ + 0.5) / n * 2.0 - 1.0) * L;
  float rho = rhoIn(vec2(float(uLevel), 0.0), p), far = max(3.2, 1.5 * L);
  float sky = 0.0;
  for (int i = 0; i < 12; i++) sky += exp(-0.55 * depth(p, DIR[i], h, far, 9));
  float key = exp(-0.6 * depth(p, uKeyU, 0.7 * h, far, 16)), glow = 0.0, blue = 0.0;
  if (uMassive < 0.5) {
    // (young stars within their cores light the dust about them, reddened; those that have come out of theirs, the near side of what
    // dust there is, blue: a reflection nebula)
    for (int i = 0; i < uStarsN; i++) {
      vec3 q = uStars[i].xyz - p; float d2 = dot(q, q);
      if (uStarC[i] < 0.5) glow += uStars[i].w * 0.0008 / (d2 + 0.0004) * exp(-d2 / 0.012);
      else blue += uStars[i].w * uStars[i].w * 0.0016 / (d2 + 0.0016) * exp(-d2 / 0.16);
    }
    blue = blue / (1.0 + blue);
  } else {
    // (what reaches the place of the hot star's light, and the gas it ionizes: bright where the cloud's surface faces the star, as the
    // gas that streams off it is densest there, and a thin glow through the cavity. uHot: where the star stands, at the distance that the
    // visitor has set, as its picture, its cluster and the fronts have it)
    vec3 q = uHot - p; float d = length(q), a = min(d, 1.5 * h);
    blue = exp(-1.4 * depth(p + q / d * a, q / d, max(1.2 * h, 0.012), max(d, 2.5 * h), 14));
    float skin = 0.0;
    for (int i = 0; i < 12; i++) skin += rhoAt(p + DIR[i] * (0.05 + 0.7 * h), h);
    skin = min(skin / 12.0, 34.0);
    float F = 1.0 / (0.05 + d * d), veil = 0.12 + 0.9 * exp(13.0 * (fbm(p * 1.1 + 1.6 * warp(p * 0.9)) - 0.5) + 6.0 * (fbm(p * 4.3 + 2.2 * warp(p * 2.6)) - 0.5) - 0.6);
    glow = blue * exp(-0.13 * rho) * F * (0.055 * skin + 0.13 * veil * (1.0 - smoothstep(1.2, 4.2, length(p))));
  }
  o = vec4(sky / 12.0, key, glow / (1.0 + glow), blue);
}`;

// ---- the march ----
const MARCH_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
in vec2 vUv;
layout(location = 0) out vec4 oBack;
layout(location = 1) out vec4 oFront;
${COMMON}
uniform vec3 uCam, uHot;           // pc
uniform mat3 uBasis;
uniform vec2 uTan, uAt, uSeed;
uniform vec3 uKeyU;                // toward the Galaxy's inner side
uniform float uPix;                // the angle of a pixel of this picture
uniform int uFine;                 // how many octaves finer than the boxes' cells, at most
uniform float uD, uShare, uMassive, uCore, uGain, uCoreG, uDeep, uR, uEm, uEmR;   // uGain: the exposure for the cloud's light, uCoreG: that of the star's own core; uR: how far out the march goes (pc); uEm, uEmR: the cold dust's own light, and from what density on it shows
uniform ivec2 uSteps;
uniform sampler2D uLanes;                                   // the streamers (surroundings.js laneTable)
uniform vec4 uLane[${STREAMERS.length}];
uniform vec4 uFlow;                                         // their colour, their share
uniform float uFlowT;                                       // the clock, in the noise's cells: the clumps are carried in, in ln r, so that they pass at the same pace on the screen whatever the scale
// the light a length of the streamers at p, r from the star (pc): each a ribbon that wanders, wider and narrower, in strands along its way and
// uneven along it. Its light per length goes as 1 / its width, so that it is seen as bright near the disk as far out, and a little brighter
float flow(vec3 p, float r) {
  float lr = log(r * ${f(PC)}), sum = 0.0;
  for (int i = 0; i < ${STREAMERS.length}; i++) {
    vec4 L = uLane[i]; float u = (lr - L.x) / (L.y - L.x);
    if (u <= 0.0 || u >= 1.0) continue;
    vec4 c = texture(uLanes, vec2((u * ${f(LANE_N - 1)} + 0.5) / ${f(LANE_N)}, (float(i) + 0.5) / ${f(STREAMERS.length)}));
    vec3 ax = normalize(c.xyz), d = p / r;
    if (dot(ax, d) < 0.6) continue;
    vec3 e1 = normalize(cross(ax, vec3(0.0, 0.0, 1.0))), e2 = cross(ax, e1);
    vec2 q = vec2(dot(d, e1), dot(d, e2)) / c.w;
    float x = 2.4 * lr + uFlowT;
    q += 1.0 * (vec2(nz(vec3(0.8 * x, L.w, 1.3)), nz(vec3(0.8 * x + 4.0, L.w, 5.1))) - 0.5) * smoothstep(0.0, 0.5, u);
    q += 0.9 * (vec2(nz(vec3(1.2 * q, 1.4 * x + 2.0)), nz(vec3(1.2 * q + 3.3, 1.4 * x + 6.0))) - 0.5);
    float w = 1.0 + 1.1 * (nz(vec3(0.7 * x, 3.7, L.w)) - 0.5), a = dot(q, q) / (w * w);
    if (a > 5.0) continue;
    float strand = 0.38 + 1.9 * pow(smoothstep(0.30, 0.78, nz(vec3(1.3 * q, 0.40 * x + L.w))), 1.4) + 0.7 * smoothstep(0.45, 0.8, nz(vec3(3.1 * q, 0.9 * x + 2.0 * L.w)));
    float clump = 0.35 + 1.7 * pow(smoothstep(0.25, 0.85, nz(vec3(0.45 * q, 1.15 * x + 3.0 * L.w))), 1.3);
    sum += L.z * exp(-1.25 * a) * strand * clump * (1.0 - smoothstep(0.55, 1.0, u + 0.5 * (nz(vec3(0.9 * q, x)) - 0.5))) * smoothstep(0.0, 0.03, u) / (r * c.w) * mix(1.0, 4.2, smoothstep(0.002, 0.03, r));
  }
  return sum;
}
// The finer structure, for what the boxes' cells do not hold: p is moved by up to a cell or two, which tears the soft edges into wisps, and
// the density gets finer lines and gaps down to the step's own scale, each octave carried along by the one before. m: how wide the cells are
// about there, s: the finest scale wanted (pc). (Less in the dense cores, whose gas is quiet)
vec4 grain(vec3 q, float oc) { return nz4(q * exp2(oc) + 2.7 * oc); }
float lines(vec4 n) { vec2 v = n.rg - 0.5; return 1.9 * exp(-20.0 * dot(v, v)) + 1.1 * (n.b - 0.5) - 0.92; }
float finer(inout vec3 p, float m, float s, float rho, float quiet) {
  float oc = -log2(5.0 * m), b = floor(oc), fr = oc - b;
  vec4 n = mix(grain(p, b), grain(p, b + 1.0), fr);
  vec3 q = p + 11.0 * m * (n.gba - 0.5);
  float sum = 0.55 * lines(n), end = -log2(2.6 * s);
  p = mix(q, p, quiet);
  for (int j = 1; j < uFine; j++) {
    float k = b + 1.0 + float(j), on = clamp(end - k + 1.0, 0.0, 1.0) * (j == 1 ? fr : 1.0) ;
    if (on <= 0.0) break;
    vec4 g = grain(q, k);
    q += 0.45 * exp2(-k) * (g.gba - 0.5);
    sum += on * 0.42 * lines(g);
  }
  return exp(1.9 * (1.0 - quiet) * (1.0 - 0.6 * smoothstep(20.0, 150.0, rho)) * sum - 0.1);
}
// the star's own core seen from near: its cold dust, a warm brown
vec3 hue(float rho) {
  float l = log2(max(rho, 1e-3));
  return mix(mix(vec3(0.26, 0.42, 0.80) * 0.065, vec3(0.78, 0.68, 0.76) * 0.080, smoothstep(0.0, 3.8, l)), vec3(1.15, 0.62, 0.30) * 0.21, smoothstep(3.2, 8.6, l));
}
void main() {
  vec3 rd = normalize(uBasis * vec3((vUv * 2.0 - 1.0 - uAt) * uTan, 1.0)), ro = uCam;
  // (within the ball that holds the cloud)
  float b0 = -dot(ro, rd), disc = b0 * b0 - dot(ro, ro) + uR * uR;
  oBack = oFront = vec4(0.0, 0.0, 0.0, 1.0);
  if (disc <= 0.0) return;
  float q = sqrt(disc), t0 = max(b0 - q, 0.0), t1 = b0 + q;
  if (t1 <= 0.0) return;
  float tc = clamp(uD * dot(uBasis[2], rd), t0 + 1e-6, t1), b = 0.075 * uD * (1.0 + 0.35 * min(uD, 5.0));
  float kl = log(1.0 + (tc - t0) / b), kr = log(1.0 + (t1 - tc) / b);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeed.x);
  vec3 col = vec3(0.0); float T = 1.0, was = 0.0;
  float kc = dot(rd, uKeyU), phase = 0.55 + 0.55 * 0.84 / pow(1.16 - 0.8 * kc, 1.5), near = uMassive > 0.5 ? 0.014 : uDeep * mix(0.3, 1.0, smoothstep(1.5, 15.0, uD));
  for (int i = 0; i < uSteps.x + uSteps.y; i++) {
    if (i == uSteps.x) { oFront = vec4(col, T); col = vec3(0.0); T = 1.0; }
    float t, dt;
    if (i < uSteps.x) { float k = kl / float(uSteps.x), v = kl - (float(i) + j) * k; t = tc - b * (exp(v) - 1.0); dt = b * exp(v) * k; }
    else { float k = kr / float(uSteps.y), v = (float(i - uSteps.x) + j) * k; t = tc + b * (exp(v) - 1.0); dt = b * exp(v) * k; }
    if (T < 0.004) continue;
    vec3 p = ro + rd * t;
    // (the cells read are finer than the steps, down to a pixel or so: the frames' steps begin at other places, and their average fills them in)
    float fine = max(0.16 * dt, 1.2 * t * uPix);
    vec2 B = boxOf(p, fine);
    float r = length(p), m = max(max(max(abs(p.x), max(abs(p.y), abs(p.z))), 0.08), 0.5 * fine * uN) * 2.6 / uN;
    float quiet = uMassive < 0.5 ? smoothstep(0.10, 0.03, r) * 0.8 : 0.0, rho = rhoIn(B, p);
    // (what lies between the eye and the point looked at is drawn thinner, so that it is seen from every side, but not from far out; and the
    // quiet cloud is seen into, a third of its depth in visible light, so that a filament is the brightest along its middle)
    float on = uShare * (i < uSteps.x ? near : uMassive > 0.5 ? mix(1.0, 0.33, smoothstep(6.0, 20.0, uD)) : uDeep);
    // (next to nothing there: most of the way)
    if (rho * dt * on < 8e-4 && r > 0.42) continue;
    vec3 p1 = p;
    float det = finer(p1, m, max(0.08 * dt, 0.8 * t * uPix), rho, quiet);
    rho = rhoIn(B, p1) * det;
    vec4 c = lightIn(B, p1);
    float glow = c.b / max(1.0 - c.b, 0.02);
    vec3 J = vec3(0.0), add = vec3(0.0), cold = vec3(0.0);
    if (uMassive < 0.5) {
      // (the dust in visible light: the sky's light on it, pale where it comes in freely and brown where dust has taken the blue out of
      // it; more on the side of the Galaxy's middle, whose light goes on forward through the dust; the young stars' light about them)
      J = uGain * (0.0085 * c.r * c.r * mix(vec3(1.0, 0.56, 0.30), vec3(0.86, 0.80, 0.74), smoothstep(0.2, 0.9, c.r)) + 0.0165 * phase * c.g * mix(vec3(1.15, 0.62, 0.32), vec3(1.0, 0.84, 0.66), c.g) + 0.0007 * vec3(1.0, 0.60, 0.42))
        + 0.075 * glow * vec3(1.40, 0.76, 0.38) + 0.16 * uGain * c.a / max(1.0 - c.a, 0.03) * vec3(0.34, 0.60, 1.20);
      if (uCore > 0.0 && r < 0.4) {
        // the star's own core: its density flat within some 4000 au and falling as r^-2, with the two cavities that the outflow has
        // cleared about the axis, R = 0.5 (|z| / 1e4 au)^0.8 x 1e4 au wide; the star's light comes out through them and lights their walls
        float A = 0.021, z = abs(p.z), R = length(p.xy), ct = max(z / max(r, 1e-6), 1e-4), tt = R / max(z, 1e-6);
        float wall = 0.0485 * 0.5 * pow(z / 0.0485, 0.8), in1 = smoothstep(0.82, 1.12, R / max(wall, 1e-6) + 0.35 * (det - 1.0));
        float body = 235.0 / (1.0 + r * r / (A * A)) * (1.0 - smoothstep(0.12, 0.4, r)), rx = min(0.0485 * pow(0.5 / max(tt, 1e-3), 5.0) / ct, 1e3);
        float d0 = body * (0.03 + 0.97 * in1) * clamp(det, 0.3, 3.0);
        float ts = r > rx ? 235.0 * A * (atan(r / A) - atan(rx / A)) : 0.0;
        // (as much of it as reaches the place, its blue first gone; more toward the way it was going: dust throws light forward)
        float g2 = 0.45, ph = (1.0 - g2 * g2) / pow(1.0 + g2 * g2 - 2.0 * g2 * dot(rd, -p / max(r, 1e-6)), 1.5);
        vec3 L = 6.0e-5 * mix(0.4, 1.0, smoothstep(0.008, 0.06, uD)) / (r * r + 0.7e-4) * (0.35 + 0.65 * ph) * vec3(0.80, 0.92, 1.05) * exp(-1.1 * ts * vec3(0.62, 1.0, 1.5));
        // (within some 700 au the page's own envelope is drawn: shaders.js)
        d0 *= uCore * smoothstep(0.0018, 0.0060, r);
        float off = smoothstep(0.015, 0.08, r), sum = rho * off + d0;
        J = (J * rho * off + d0 * (L + uCoreG * hue(sum) * mix(0.10, 0.75, smoothstep(0.002, 0.032, r)))) / max(sum, 1e-4);
        rho = sum;
      }
    }
    if (r > 0.0) {
      // (and the light of the cold dust itself, orange, as submillimetre maps are laid over such pictures: its dense lines and cores)
      cold += (uMassive > 0.5 ? smoothstep(1.8, 4.6, r) * smoothstep(3.0, 12.0, uD) : 1.0) * pow(T, 0.35) * uEm * mix(vec3(1.0, 0.30, 0.10), vec3(1.0, 0.52, 0.20), smoothstep(20.0, 200.0, rho)) * 0.060 * uGain * rho * rho * rho / (rho * rho + uEmR * uEmR) / (1.0 + rho / 130.0) * dt * uDeep * uShare;
    }
    if (uMassive > 0.5) {
      // (near the hot star: the cloud's dust in its light, and the light of the ionized gas, bluish-green from oxygen close to the
      // star and red from hydrogen and nitrogen farther out)
      float d = length(p - uHot);
      J = uCoreG * (c.a * vec3(1.0, 0.66, 0.50) * 0.030 / (0.12 + d * d) + 0.0038 * c.r * vec3(0.8, 0.85, 1.1));
      J = mix(J, uGain * (0.0125 * c.r * mix(vec3(0.95, 0.58, 0.36), vec3(0.72, 0.78, 0.92), smoothstep(0.1, 0.8, c.r)) + 0.017 * phase * c.g * vec3(1.05, 0.76, 0.56)), smoothstep(3.0, 9.0, r));
      vec3 tint = mix(vec3(0.42, 0.82, 0.92), mix(vec3(1.10, 0.40, 0.33), vec3(0.90, 0.13, 0.09), smoothstep(0.4, 1.5, d)), smoothstep(0.04, 0.62, d + 1.3 * (nz(p * 1.7 + 4.0) - 0.5)));
      add = 0.115 * uCoreG * pow(glow, 1.35) * mix(1.0, det * det, 0.9) * tint;
    }
    float a = 1.0 - exp(-rho * dt * on);
    col += T * (a * J + add * dt * on) + cold;
    if (uFlow.a > 0.0 && r < ${f(1.1 * STREAMERS[0].far / 206265)}) col += pow(T, 0.3) * uFlow.rgb * (uFlow.a * flow(p, r) * dt);   // (as its molecules' lines show it: the dust before it takes little of these)
    T *= 1.0 - a;
  }
  oBack = vec4(col, T);
}`;

// ---- the layer over them: stars, fronts ----
const EYE = `
uniform vec3 uCam; uniform mat3 uBasis; uniform vec2 uTan, uAt, uRes;
// a point's place on the canvas (clip), its distance along the line of sight in w's stead
vec3 onto(vec3 p) { vec3 v = p - uCam; float z = dot(v, uBasis[2]); return vec3(vec2(dot(v, uBasis[0]), dot(v, uBasis[1])) / max(z, 1e-9) / uTan + uAt, z); }
`;
const STARS_VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
layout(location = 0) in vec4 aP;   // pc, light
layout(location = 1) in vec2 aC;   // colour 0 (red) to 2 (blue-white); 1: of the hot group
${COMMON}${EYE}
uniform float uD, uPx, uOn, uMassive, uDust;   // (uDust: 0 where the cloud is switched off)
out vec2 vQ; out vec3 vC; flat out float vS;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec3 s = onto(aP.xyz), v = aP.xyz - uCam; float L = length(v), T = 0.0;
  // (the dust before it)
  for (int i = 0; i < 18; i++) { float a = 1.0 - pow(0.70, float(i)), b = 1.0 - pow(0.70, float(i + 1)), ds = (b - a) * L; T += rhoAt(uCam + v * 0.5 * (a + b), ds) * ds; }
  float hot = aC.y, I = aP.w * uOn * (hot > 0.5 ? 1.0 : pow(clamp(uD / L, 0.0, 3.0), 1.4)), big = hot > 1.5 ? 1.0 : 0.0;
  vS = (hot > 1.5 ? 90.0 : 9.0 + 7.0 * min(I, 2.0)) * uPx;
  vec3 c = aC.x < 1.0 ? mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.86, 0.66), aC.x) : mix(vec3(1.0, 0.86, 0.66), vec3(0.78, 0.88, 1.0), aC.x - 1.0);
  vC = c * I * exp(-(uMassive > 0.5 ? 0.02 : 0.25) * uDust * T * vec3(0.7, 1.0, 1.4)) * (hot > 1.5 ? 1.5 : 0.22);
  vQ = q * vS;
  gl_Position = s.z > 0.0 && max(max(vC.r, vC.g), vC.b) > 1e-4 ? vec4(s.xy + q * vS * 2.0 / uRes, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
}`;
const STARS_FS = `#version 300 es
precision highp float;
in vec2 vQ; in vec3 vC; flat in float vS; uniform float uPx; out vec4 o;
void main() {
  float r = length(vQ), e = 1.0 - smoothstep(0.55 * vS, vS, r), s = vS > 40.0 * uPx ? 1.7 : 0.85, h = r / (uPx * s * 2.6);
  o = vec4(vC * (exp(-0.5 * r * r / (uPx * uPx * s * s)) + 0.030 / pow(1.0 + h * h, vS > 40.0 * uPx ? 0.95 : 1.35)) * e, 0.0);
}`;
// A proplyd: the gas ionized at the front, a drop with its round end to the massive star and its tail away from it. In units of the
// front's radius, x toward the star. Its shape and light after the pictures of the Hubble telescope and of MUSE (Bally, O'Dell & McCaughrean
// 2000, AJ 119, 2919; Ricci, Robberto & Soderblom 2008, AJ 136, 2136; Aru et al. 2024, A&A 687, A93, figures 1 and 2): the head a crescent
// far brighter than the rest, white where its lines add up; the tail drawn in to a point, brighter along its two edges than between them,
// the light falling along it. The proportions are HST 10's (182-413), 1.0 by 2.5 arcseconds, some 420 by 1000 au: the tail 3.8 of the
// head's radii long.
const FRONT_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aP;   // au, the front's radius (au)
layout(location = 1) in vec4 aX;   // toward the hot star; what lies in it: 0 this disk (drawn by the page), 1 a disk of its own
layout(location = 2) in vec4 aN;   // that disk's axis, its radius over the front's
${EYE}
out vec2 vP; flat out vec4 vA; flat out vec4 vU; flat out vec4 vN; flat out float vF;
uniform float uD, uApart;                // (uApart: how much of this disk's own there is)
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec3 c = aP.xyz - aX.xyz * 1.4 * aP.w; float R = 3.4 * aP.w;
  vec3 v = c - uCam; float z = dot(v, uBasis[2]), L = length(v);
  vA = aP; vU = aX; vN = aN;
  float px = aP.w / max(length(aP.xyz - uCam), 1e-6) / uTan.y * 0.5 * uRes.y;
  vF = smoothstep(0.35, 1.6, px) * (aX.w > 0.5 ? 1.0 : uApart);
  vec2 pos = q;
  if (z > 1.05 * R) { vec3 s = onto(c); pos = s.xy + q * 1.12 * R / sqrt(max(z * z - R * R, 1e-9)) / uTan; }
  else if (z < -R || L > 2e6) pos = vec2(3.0);
  if (vF <= 0.0) pos = vec2(3.0);
  vP = pos;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;
const FRONT_FS = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 vP; flat in vec4 vA; flat in vec4 vU; flat in vec4 vN; flat in float vF;
uniform vec3 uCam; uniform mat3 uBasis; uniform vec2 uTan, uAt;
uniform float uSeedF;
uniform sampler3D uNoise;
out vec4 o;
float nz(vec3 p) { return texture(uNoise, p * ${f(1 / CELLS)}).r; }
// the front's radius about its axis at x: a half sphere toward the star; behind, a tail that narrows to a point at x = -TAIL
const float TAIL = 3.8;
float sq2(float x) { return x * x; }
float edge(float x) { return x > 0.0 ? sqrt(max(1.0 - x * x, 0.0)) : 1.0 - pow(min(-x / TAIL, 1.0), 1.25); }
float sdf(vec3 p) { float r = length(p.yz); return p.x > 0.0 ? length(p) - 1.0 : (r - edge(p.x)) * 0.93; }
void main() {
  vec3 rd = normalize(uBasis * vec3((vP - uAt) * uTan, 1.0)), X = vU.xyz, Y = normalize(cross(X, abs(X.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0))), Z = cross(X, Y);
  vec3 r0 = (uCam - vA.xyz) / vA.w, ro = vec3(dot(r0, X), dot(r0, Y), dot(r0, Z)), d = vec3(dot(rd, X), dot(rd, Y), dot(rd, Z));
  // (within the ball about the drop)
  vec3 q = ro + vec3(1.4, 0.0, 0.0); float b = dot(q, d), D = b * b - dot(q, q) + 3.4 * 3.4;
  if (D <= 0.0) { o = vec4(0.0); return; }
  float t0 = max(-b - sqrt(D), 0.0), t1 = -b + sqrt(D);
  vec3 col = vec3(0.0); float tau = 0.0;
  const int N = 72; float dt = (t1 - t0) / float(N), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeedF);
  float w = max(0.055, 0.5 * dt), id = 7.3 * vA.w;
  for (int i = 0; i < N; i++) {
    vec3 p = ro + d * (t0 + (float(i) + j) * dt);
    // (the skin a little uneven, drawn out along the tail)
    float un = nz(vec3(0.9 * p.x, 2.2 * p.yz) + id) - 0.5, s = sdf(p) + 0.14 * un * smoothstep(0.7, -0.6, p.x);
    if (s > 0.9) continue;
    float r = length(p), cs = p.x / max(r, 1e-4), back = max(-p.x, 0.0) / TAIL;
    // (the light goes as the ionizing light that meets the skin: as the cosine from the star's way over the head; along the tail, which lies
    // along the star's light, the little that comes from the gas around)
    float lit = 3.4 * pow(max(cs, 0.0), 1.9) + 0.45 * smoothstep(-0.1, 0.5, cs) + 0.24 * exp(-2.4 * back) * smoothstep(1.15, 0.85, back);
    float skin = s > 0.0 ? exp(-s / mix(0.06, 0.13, max(cs, 0.0))) : exp(-s * s / (w * w));
    lit *= 1.0 + 1.1 * un;
    // (its colours: hydrogen's and nitrogen's red along the tail; toward the star oxygen's green and blue add up to white with them)
    col += dt * lit * skin * mix(vec3(1.0, 0.36, 0.30), mix(vec3(1.0, 0.88, 0.70), vec3(0.72, 0.92, 1.0), smoothstep(0.06, 0.5, s)), smoothstep(0.15, 1.1, lit));
    // (within: the gas on its way out from the disk, neutral and thinly dusty)
    if (s < 0.0) { float g = min(1.0 / (0.12 + dot(p, p)), 3.0) * exp(-2.0 * back); tau += dt * (0.075 * g + 0.05 * exp(-3.0 * dot(p.yz, p.yz) / (0.05 + sq2(edge(p.x)))) * step(p.x, 0.0)); col += dt * 0.010 * g * vec3(1.0, 0.62, 0.45); }
  }
  float a = 1.0 - exp(-tau);
  col *= 0.55;
  if (vU.w > 0.5) {
    // (the others' own disks, dark before the light, and the star in each)
    vec3 n = vec3(dot(vN.xyz, X), dot(vN.xyz, Y), dot(vN.xyz, Z)); float k = -dot(ro, n) / (abs(dot(d, n)) > 1e-4 ? dot(d, n) : 1e-4);
    vec3 h = ro + d * k; float c = length(cross(ro, d));
    float disk = 1.0 - smoothstep(0.8, 1.15, length(h) / vN.w), slab = exp(-pow(abs(dot(ro - d * dot(ro, d), n)) / (0.13 * vN.w), 2.0)) * (1.0 - smoothstep(0.8, 1.1, c / vN.w));
    float dk = 0.86 * max(disk, slab);
    a = 1.0 - (1.0 - a) * (1.0 - dk); col *= 1.0 - 0.5 * dk;
    col += vec3(1.0, 0.72, 0.45) * 0.35 * exp(-c * c / 0.004) ;
  }
  o = vec4(col, a) * vF;
}`;

export class Around {
  constructor(gl, { small = false } = {}) {
    this.gl = gl;
    const most = gl.getParameter(gl.MAX_3D_TEXTURE_SIZE);
    this.N = small || most < 160 * NL ? 96 : 160;
    this.nN = small ? 64 : 128;   // (the noise's)
    this.steps = small ? 48 : 84;
    this.atlas = {};            // the baked clouds: kind -> { dens, light, dist (the massive star's when the light was made), at (the slices done), done }
    this.p = null;
    this.n = 0;                 // the frames averaged
    this.T = null; this.lay = null; this.layKey = '';
  }
  programs() {
    if (this.p) return this.p;
    const gl = this.gl;
    return (this.p = {
      noise: program(gl, FULLSCREEN_VS, NOISE_FS, 'cloud noise'), dens: program(gl, FULLSCREEN_VS, DENS_FS, 'cloud density'), light: program(gl, FULLSCREEN_VS, LIGHT_FS, 'cloud light'), march: program(gl, FULLSCREEN_VS, MARCH_FS, 'cloud march'),
      stars: program(gl, STARS_VS, STARS_FS, 'cloud stars'), front: program(gl, FRONT_VS, FRONT_FS, 'proplyds')
    });
  }

  // how much of the surroundings a view shows: { kind, share (of the cloud), hot (of what belongs to the massive star, with the
  // cloud or without it: itself, its cluster and the fronts of the disks about it), stream, front (of this disk's own) }, or null where there is
  // nothing to draw
  // (the streamers from farther out around a larger disk, rOut au: near it their strands would be seen one by one)
  // d, sun: the eye's distance from the disk's star and from the Sun (au): beside the Sun the clouds are the sky's own dark lanes (world.js),
  // and from some kiloparsecs off the Galaxy's
  shows(o, d, rOut = 30, sun = 1e9) {
    if (!o) return null;
    const wide = Math.max(1, rOut / 30) ** 0.7, massive = o.kind === 'massive', near = ss(8 * PC, 40 * PC, sun) * (1 - ss(2200 * PC, 5500 * PC, d)), share = o.cloud === false ? 0 : (massive ? 1 : ss(...SHOWS, d)) * near, stream = !massive && o.stream ? ss(420 * wide, 1700 * wide, d) * (1 - ss(6e4, 2.2e5, d)) : 0;
    return { massive, kind: o.kind, share, hot: massive ? near : 0, stream, front: massive ? frontApart(o, rOut) : 0, dist: o.dist, loss: o.loss };
  }
  // whether a view will want the cloud soon: it is made beforehand (about a massive star with the cloud switched off too: what stays comes in with it)
  wants(o, d) { return !!o && (o.kind === 'massive' || (o.cloud !== false && d > 90)); }

  tex3(w, h, d, internal, format, data, wrap, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (data) gl.texImage3D(gl.TEXTURE_3D, 0, internal, w, h, d, 0, format, gl.UNSIGNED_BYTE, data); else gl.texStorage3D(gl.TEXTURE_3D, 1, internal, w, h, d);
    for (const [k, v] of [['MIN_FILTER', filter], ['MAG_FILTER', filter], ['WRAP_S', wrap], ['WRAP_T', wrap], ['WRAP_R', wrap]]) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_' + k], v);
    gl.bindTexture(gl.TEXTURE_3D, null);
    return t;
  }
  bind3(unit, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, tex); if (loc) gl.uniform1i(loc, unit); }

  // the noise, once: some hundred small draws
  noiseTile() {
    const gl = this.gl, N = this.nN, p = this.programs().noise, t = this.tex3(N, N, N, gl.RGBA8, gl.RGBA, null, gl.REPEAT, gl.LINEAR), fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, N, N);
    gl.useProgram(p.prog);
    for (let z = 0; z < N; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z); gl.uniform1f(p.u.uZ, (z + 0.5) / N); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.deleteFramebuffer(fbo);
    return t;
  }

  // the clouds made, `most` of their slices at a time (the density's, then the light's, half as many cells a side); true when they are done.
  // o: { kind, dist }, the surroundings as they are set. The light about a massive star is that star's at its distance: where that has changed
  // the light alone is made again (next, of the star at `to`), and the cloud keeps the light it had until the new one is whole.
  bake(o, most, vao) {
    const gl = this.gl, N = this.N, { kind } = o, A = this.atlas[kind] || (this.atlas[kind] = { at: 0, done: false });
    if (this.lit(o)) return true;
    const p = this.programs(), plan = planOf(kind), massive = kind === 'massive', first = NL * N, total = first + NL * N / 2;
    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);
    if (!this.noise) this.noise = this.noiseTile();
    if (A.to !== o.dist) { A.to = o.dist; A.at = Math.min(A.at, first); }
    A.next ||= this.tex3(N / 2, N / 2, NL * N / 2, gl.RGBA8, gl.RGBA, null, gl.CLAMP_TO_EDGE, gl.LINEAR);
    A.fbo ||= gl.createFramebuffer();
    if (!A.dens) {
      A.dens = this.tex3(N, N, NL * N, gl.R8, gl.RED, null, gl.CLAMP_TO_EDGE, gl.LINEAR);
      A.segs = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, A.segs);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, SEGS, 3);
      for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.NEAREST);
      // (each piece with how much of the filament is left at its two ends: none at the filament's own, all of it from a third of the way in)
      // (in the larger boxes the disk's own cloud by its longer filaments alone, a point in four of them)
      const far = NEAR.flatMap((c, i) => (c.id === (massive ? 'orion' : 'taurus') ? [] : farCloud(toDisk(c.g, kind).map((x) => x / PC), c.r, c.k, 100 + 7 * i)));
      const less = plan.fil.filter((F) => F.p.length > 14).map((F) => ({ ...F, p: F.p.filter((_, k) => k % 4 === 0 || k === F.p.length - 1) }));
      const pieces = (all) => all.flatMap((F, i) => { const n = F.p.length - 1, tp = (k) => 0.98 * ss(0, 0.34, Math.min(k, n - k) / n); return F.p.slice(1).map((b, k) => ({ a: F.p[k], b, i: i + tp(k), t: tp(k + 1), F: [F.R, F.rho, F.Rs, F.rhoS] })); });
      A.list = [pieces([...plan.fil, ...far]), pieces([...less, ...far])];
      A.sun = sunAt(kind).map((x) => x / PC);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.fbo);
    for (let n = 0; n < most && A.at < total; n++, A.at++) {
      const second = A.at >= first, M = second ? N / 2 : N, i = second ? A.at - first : A.at, k = Math.floor(i / M), z = i % M, L = LEVELS[k], P = second ? p.light : p.dens;
      gl.viewport(0, 0, M, M);
      gl.useProgram(P.prog);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, second ? A.next : A.dens, 0, i);
      gl.uniform1f(P.u.uN, N);
      this.bind3(0, this.noise, P.u.uNoise);
      gl.uniform1i(P.u.uLevel, k);
      gl.uniform1f(P.u.uZ, z);
      gl.uniform1f(P.u.uMassive, massive ? 1 : 0);
      if (!second) {
        // (the filaments' pieces near the slice)
        const h = 2 * L / N, zc = ((z + 0.5) / N * 2 - 1) * L, near = (a, b, c, w) => Math.min(a, b) < c + w && Math.max(a, b) > c - w;
        const list = A.list[L > 50 ? 1 : 0].filter((s) => { const w = Math.max(15 * Math.max(s.F[0], 0.7 * h) * 0.6, 2.4 * Math.max(s.F[2], 0.8 * h)) + 0.5 * Math.min(3, s.F[2]); return near(s.a[2], s.b[2], zc, w) && near(s.a[0], s.b[0], 0, L + w) && near(s.a[1], s.b[1], 0, L + w); }), data = new Float32Array(12 * SEGS);
        if (list.length > SEGS) { A.most = Math.max(A.most || 0, list.length); list.length = SEGS; }
        list.forEach((s, j) => { data.set([...s.a, s.i], 4 * j); data.set([...s.b, s.t], 4 * (SEGS + j)); data.set(s.F, 4 * (2 * SEGS + j)); });
        bindTex(gl, 1, A.segs, P.u.uSegs);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SEGS, 3, gl.RGBA, gl.FLOAT, data);
        gl.uniform1i(P.u.uCount, list.length);
        const C = plan.cores.slice(0, 96);
        gl.uniform4fv(P.u.uCores, C.flatMap((c) => [...c.p, c.r]));
        gl.uniform1fv(P.u.uCoreK, C.map((c) => c.k));
        gl.uniform1i(P.u.uCoresN, L > 100 ? 0 : C.length);
        gl.uniform3fv(P.u.uO, MASSIVE_U);
        gl.uniform3fv(P.u.uSunP, A.sun);
      } else {
        this.bind3(2, A.dens, P.u.uDens);
        const S = plan.stars.slice(0, 96);
        gl.uniform4fv(P.u.uStars, S.flatMap((s) => [...s.p, s.L]));
        gl.uniform1fv(P.u.uStarC, S.map((s) => s.c));
        gl.uniform1i(P.u.uStarsN, S.length);
        gl.uniform3fv(P.u.uHot, MASSIVE_U.map((x) => x * A.to));
        gl.uniform3fv(P.u.uKeyU, KEY);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    this.bind3(2, null); this.bind3(0, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (A.at < total) return false;
    if (A.segs) gl.deleteTexture(A.segs);
    if (A.light) gl.deleteTexture(A.light);
    gl.deleteFramebuffer(A.fbo);
    A.light = A.next; A.dist = A.to;
    A.segs = A.fbo = A.list = A.next = null;
    this.n = 0; this.layKey = '';
    return (A.done = true);
  }
  // whether there is a cloud to show; and whether its light is that of the surroundings as they are set (the quiet cloud's is the same always, and
  // one that is switched off needs none)
  ready(kind) { return !!this.atlas[kind]?.done; }
  lit(o) { return this.ready(o.kind) && (o.kind !== 'massive' || o.cloud === false || this.atlas.massive.dist === o.dist); }

  eye(P, cam, scale) {
    const gl = this.gl;
    gl.uniform3fv(P.u.uCam, cam.pos.map((x) => x * scale));
    gl.uniformMatrix3fv(P.u.uBasis, false, cam.basis);
    gl.uniform2f(P.u.uTan, cam.tanX, cam.tanY);
    gl.uniform2fv(P.u.uAt, cam.at);
  }

  // a frame of the cloud into the average: k its number, 1 the first
  march(cam, s, w, h, k, seed, vao, { live = false, rOut = 30, clock = 0, col = [0.52, 0.80, 0.86] } = {}) {
    const gl = this.gl, P = this.programs().march, tw = Math.max(1, Math.round(w)), th = Math.max(1, Math.round(h));
    if (!this.T || this.T.w !== tw || this.T.h !== th) { freeTarget(gl, this.T); this.T = target(gl, tw, th, [HALF(gl), HALF(gl)]); k = 1; }
    if (k === 1) this.n = 0;
    k = ++this.n;
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.T.fbo);
    gl.viewport(0, 0, tw, th);
    gl.useProgram(P.prog);
    this.bind3(0, this.atlas[s.kind].dens, P.u.uDens);
    this.bind3(1, this.noise, P.u.uNoise);
    this.bind3(3, this.atlas[s.kind].light, P.u.uLight);
    gl.uniform1f(P.u.uN, this.N);
    this.eye(P, cam, 1 / PC);
    const d = cam.d / PC;
    gl.uniform1f(P.u.uD, d);
    gl.uniform1f(P.u.uPix, 2 * cam.tanY / th);
    gl.uniform1i(P.u.uFine, live ? 2 : 5);
    gl.uniform2f(P.u.uSeed, seed, 0);
    gl.uniform1f(P.u.uShare, s.share);
    gl.uniform1f(P.u.uMassive, s.massive ? 1 : 0);
    gl.uniform1f(P.u.uCore, s.massive ? 0 : 1);
    gl.uniform1f(P.u.uCoreG, s.massive ? 0.12 + 0.38 * ss(3e3, 6e4, cam.d) + 1.5 * ss(3e4, 5e5, cam.d) + 9 * ss(4e5, 4e6, cam.d) : 0.14 + 0.14 * ss(3e3, 2.2e4, cam.d) - 0.2 * ss(4e4, 2e5, cam.d));
    gl.uniform1f(P.u.uGain, 2.6 * (0.25 + 0.75 * ss(8e3, 1.2e5, cam.d)) * (1 - 0.6 * ss(6e7, 3e8, cam.d)));
    gl.uniform1f(P.u.uDeep, 0.36);
    gl.uniform1f(P.u.uEm, ss(1.2e4, 1.5e5, cam.d) * (1 - 0.45 * ss(4e7, 2.5e8, cam.d)));
    gl.uniform1f(P.u.uEmR, Math.max(0.8, 46 * (3e6 / cam.d) ** 0.4 * (1 - 0.88 * ss(4e7, 2.5e8, cam.d))));
    gl.uniform3fv(P.u.uKeyU, KEY);
    const R = Math.min(1400, 6 + 8 * d);
    gl.uniform1f(P.u.uR, R);
    gl.uniform3fv(P.u.uHot, MASSIVE_U.map((x) => x * (s.dist || 0.1)));
    gl.uniform4f(P.u.uFlow, ...col, 0.056 * s.stream);
    if (s.stream > 0) {
      if (this.laneKey !== rOut) {
        this.laneKey = rOut;
        const L = laneTable(rOut);
        if (this.lanes) gl.deleteTexture(this.lanes.tex);
        this.lanes = texture(gl, { w: LANE_N, h: STREAMERS.length, internal: gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT, data: L.data });
        this.laneRows = L.rows;
      }
      gl.uniform4fv(P.u.uLane, this.laneRows.flat());
      gl.uniform1f(P.u.uFlowT, (0.30 * clock) % 8);
    }
    bindTex(gl, 2, s.stream > 0 ? this.lanes.tex : null, P.u.uLanes);
    // (the steps shared out before and beyond the point looked at as the logarithms of the ways are)
    const b = 0.075 * d * (1 + 0.35 * Math.min(d, 5)), c = Math.hypot(...cam.pos) / PC, kl = Math.log(1 + (d - Math.max(0, c - R)) / b), kr = Math.log(1 + R / b), all = live ? Math.round(0.7 * this.steps) : this.steps, nl = Math.max(6, Math.round(all * kl / (kl + kr)));
    gl.uniform2i(P.u.uSteps, nl, all - nl);
    if (k > 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / k); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    this.bind3(0, null); this.bind3(1, null); this.bind3(3, null);
  }

  buffer(key, data, attrs, stride) {
    const gl = this.gl, B = this[key] || (this[key] = { vao: gl.createVertexArray(), buf: gl.createBuffer() });
    gl.bindVertexArray(B.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    attrs.forEach(([size, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 4 * stride, 4 * off); gl.vertexAttribDivisor(i, 1); });
    gl.bindVertexArray(null);
    B.n = data.length / stride;
    return B;
  }

  // the stars and the fronts, for the canvas's size; drawn again when what it is drawn for changes
  layer(cam, s, w, h, { dpr = 1, seed = 0, key = '' }) {
    const gl = this.gl, k = [w, h, dpr, s.kind, s.share, s.hot, s.front, s.dist, s.loss, ...cam.pos, ...cam.basis, ...cam.at, key, this.ready(s.kind)].join();
    if (k === this.layKey && this.lay) return;
    this.layKey = k;
    const p = this.programs();
    if (!this.lay || this.lay.w !== w || this.lay.h !== h) { freeTarget(gl, this.lay); this.lay = target(gl, w, h, [HALF(gl)]); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lay.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const D = cam.d, begin = (P, scale) => { gl.useProgram(P.prog); this.eye(P, cam, scale); gl.uniform2f(P.u.uRes, w, h); if (P.u.uD) gl.uniform1f(P.u.uD, D * scale); if (P.u.uPx) gl.uniform1f(P.u.uPx, dpr); };
    const on = (s.massive ? s.hot : ss(7e3, 4.5e4, D) * s.share) * (1 - ss(5e6, 2.4e7, D));
    if (on > 0 && this.ready(s.kind)) {
      const kk = `${s.kind}${s.massive ? s.dist : ''}`;
      if (this.starKey !== kk) {
        this.starKey = kk;
        const at = MASSIVE_U.map((x) => x * (s.dist || 0.1)), hot = [[0, 0, 0, 7.0], [0.012, -0.022, 0.016, 0.8], [-0.024, 0.01, 0.02, 0.6], [0.018, 0.02, -0.022, 0.45]];
        const S = planOf(s.kind).stars.map((x) => [...(s.massive ? x.p.map((c, i) => c + at[i]) : x.p), x.L, x.c, 0]);
        if (s.massive) S.push(...hot.map(([x, y, z, L], i) => [at[0] + x, at[1] + y, at[2] + z, L, 2, i ? 1 : 2]));
        this.buffer('bStars', new Float32Array(S.flat()), [[4, 0], [2, 4]], 6);
      }
      const P = p.stars; begin(P, 1 / PC);
      this.bind3(0, this.atlas[s.kind].dens, P.u.uDens);
      gl.uniform1f(P.u.uN, this.N);
      gl.uniform1f(P.u.uOn, on);
      gl.uniform1f(P.u.uMassive, s.massive ? 1 : 0);
      gl.uniform1f(P.u.uDust, s.share > 0 ? 1 : 0);
      gl.bindVertexArray(this.bStars.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bStars.n);
      this.bind3(0, null);
    }
    if (s.massive && this.noise) {
      const kk = `${s.dist}${s.loss}`;
      if (this.frontKey !== kk) { this.frontKey = kk; this.buffer('bFront', this.fronts(s), [[4, 0], [4, 4], [4, 8]], 12); }
      const P = p.front; begin(P, 1);
      gl.uniform1f(P.u.uSeedF, seed);
      gl.uniform1f(P.u.uApart, s.front);
      this.bind3(0, this.noise, P.u.uNoise);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(this.bFront.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bFront.n);
      this.bind3(0, null);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // this disk's front, and those of others about the same star: each at its own distance and mass-loss rate, its radius by the same equation
  fronts(s) {
    const hot = MASSIVE_U.map((x) => x * s.dist * PC), out = [0, 0, 0, frontOf(s.dist, s.loss), ...MASSIVE_U, 0, 0, 0, 1, 0.5];
    let h = 13; const r = () => (h = (h * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) {
      const u = 2 * r() - 1, a = 6.2832 * r(), q = Math.sqrt(1 - u * u), way = [q * Math.cos(a), q * Math.sin(a), u], d = 0.025 + 0.2 * r() ** 1.3, R = frontOf(d, 1e-7 * 10 ** (1.1 * r())) , P = way.map((x, k) => hot[k] + x * d * PC);
      if (Math.hypot(...P) < 4 * (R + out[3])) continue;
      const n = [r() - 0.5, r() - 0.5, r() - 0.5], l = Math.hypot(...n) || 1;
      out.push(...P, R, ...way.map((x) => -x), 1, ...n.map((x) => x / l), 0.34 + 0.2 * r());
    }
    return new Float32Array(out);
  }

  // what the display pass reads (shaders.js AROUND); units: which texture unit each has (renderer.js UNIT)
  uniforms(P, s, units) {
    const gl = this.gl, cloud = (s.share > 0 || s.stream > 0) && this.T && this.n > 0;
    bindTex(gl, units.uBack, cloud ? this.T.tex[0].tex : null, P.u.uBack);
    bindTex(gl, units.uFront, cloud ? this.T.tex[1].tex : null, P.u.uFront);
    bindTex(gl, units.uOver, this.lay ? this.lay.tex[0].tex : null, P.u.uOver);
    gl.uniform4f(P.u.uAro, cloud ? 1 : 0, cloud ? 1 / this.T.w : 0, cloud ? 1 / this.T.h : 0, s.share);
  }
}
export { FIL_U };
