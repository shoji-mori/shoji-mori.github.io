// The opening's shaders (render.js), GLSL ES 3.00. The bakes, drawn once in bands before the picture moves: the Earth's maps (its
// colours, its clouds and the lights of its night side, from the hand-drawn coasts of coast.js), the Galaxy seen face-on (its disk,
// arms, dust and HII regions) and the sky as seen from the Sun (the Milky Way, marched through that map). The layers of a frame,
// each in its own frame of path.js and added into a floating-point picture: the Milky Way (the panorama, or marched from where the
// eye is, with the stars of its plane), the stars about the Sun (points), the Earth and the Moon, the Sun with the planets and their
// orbits, the Taurus clouds, the newborn star. Then the display pass (SHOW_FS): a filmic curve for the Earth, the engine's own
// stretch from the Solar System on, so that the last frames are shown as the live model shows its own.
//
// The prototypes of the Earth's maps and globe are numpy's (the scratch tools of this work); the arithmetic is theirs, with the
// noise read from a texture of random values (one fetch an octave) instead of hashed.

import { DESERT, RED, HIGH } from './coast.js';
import { MODEL_LOOK } from '../engine/looks/model.js';
import { TONED } from '../engine/shaders.js';

const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const v4s = (rows) => rows.map((r) => `vec4(${r.map(f).join(', ')})`).join(', ');

// The Galaxy's shape (kpc), shared by its map and its march. Four log-spiral arms of pitch 12 degrees, a quarter turn of phase
// apart, placed so that the Sagittarius arm crosses the line from the Sun to the centre at 6.8 kpc and the Perseus arm 9.5 kpc
// out (the Sun at 8.2 between them; Reid et al. 2019 put them near 6.6 and 10); the major arms (Perseus, Scutum-Centaurus) richer
// in old stars; the Local arm, a spur just outside the Sun. A long bar 27 degrees from the Sun's line, its near end at positive
// longitudes. The rotation is clockwise seen from the north pole, so the arms trail with the azimuth growing outward.
export const GAL = {
  MAP_R: 18, PITCH: 12, R_SGR: 6.8, BAR: 153,
  // (arms in order of phase: Perseus, Sagittarius-Carina, Scutum-Centaurus, Norma; their weights in young stars and in old)
  ARMS: [[1.0, 1.0], [0.7, 0.3], [1.0, 1.0], [0.6, 0.3]]
};
const TANP = Math.tan(GAL.PITCH * Math.PI / 180);
const PSI_SGR = Math.PI - Math.log(GAL.R_SGR) / TANP;
const ARM_PSI = [PSI_SGR - Math.PI / 2, PSI_SGR, PSI_SGR + Math.PI / 2, PSI_SGR + Math.PI];
const BAR_A = [Math.cos(GAL.BAR * Math.PI / 180), Math.sin(GAL.BAR * Math.PI / 180)];

export const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
const float PI = 3.141592653589793;
const float RAD = 0.017453292519943295;
float sq(float x) { return x * x; }
`;

// Value noise from a 64^3 texture of random values (render.js), its fraction smoothstepped so that it is smooth: one fetch an
// octave; four independent fields in its channels. Octaves turned by a fixed rotation so that they do not line up.
const NOISE = `
uniform sampler3D uN3;
vec4 n4(vec3 p) { vec3 i = floor(p), g = p - i; g = g * g * (3.0 - 2.0 * g); return texture(uN3, (i + g + 0.5) * (1.0 / 64.0)); }
float n1(vec3 p) { return n4(p).r; }
const mat3 OCT = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
float fbm(vec3 p, int n, float gain) {
  float s = 0.0, a = 1.0, t = 0.0;
  for (int i = 0; i < 9; i++) {
    if (i >= n) break;
    s += a * n1(p); t += a; a *= gain;
    p = OCT * p * 2.03 + vec3(17.13, -9.31, 4.77);
  }
  return s / t;
}
// (a seed: another part of the noise)
float fbmS(vec3 p, int n, float gain, float seed) { return fbm(p + vec3(13.7, 7.1, 3.9) * seed, n, gain); }
`;

// a cell's random bits
const HASH = `
uint hash(uvec3 v) {
  uint h = v.x * 0x8da6b343u ^ v.y * 0xd8163841u ^ v.z * 0xcb1ab31fu;
  h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;
  return h;
}
`;

// ---- the Earth's maps: albedo (its square root, for the dark sea's precision) and open water; clouds ----
// The storms that wind the clouds: longitude, latitude, radius (degrees), turns (+ counterclockwise seen from outside), strength;
// where the opening wants to see the ground: longitude, latitude, radius, how much less cloud (the prototype's tables)
const STORMS = [[176, 49, 13, 1.1, 1.0], [-150, 52, 13, 1.0, 0.9], [150, 14, 5, 1.4, 0.9], [98, -52, 15, -1.1, 1.0], [152, -56, 13, -1.0, 0.9],
  [-168, -50, 14, -1.0, 0.9], [58, -48, 13, -1.0, 0.9], [-30, 53, 14, 1.0, 0.9], [-100, -56, 13, -1.0, 0.9], [-42, -46, 12, -1.0, 0.9],
  [88, 13, 5, 1.2, 0.5], [112, 64, 11, 0.8, 0.5], [70, 55, 11, 0.8, 0.5]];
const CLEAR = [[137, 36, 9, 0.16], [127, 30, 8, 0.08], [134, -25, 12, 0.10]];
// the cities of the side in the night at the start (longitude, latitude, how much light)
const CITIES = [[77.2, 28.6, 1.0], [72.9, 19.1, 0.9], [88.4, 22.6, 0.8], [90.4, 23.8, 0.7], [67.0, 24.9, 0.8], [74.3, 31.5, 0.7], [77.6, 13.0, 0.7],
  [80.3, 13.1, 0.6], [78.5, 17.4, 0.6], [72.6, 23.0, 0.6], [73.9, 18.5, 0.4], [80.9, 26.8, 0.4], [85.1, 25.6, 0.3], [79.9, 6.9, 0.3], [85.3, 27.7, 0.25],
  [73.1, 33.7, 0.4], [69.2, 34.5, 0.25], [69.2, 41.3, 0.5], [76.9, 43.2, 0.4], [71.4, 51.2, 0.3], [51.4, 35.7, 0.9], [55.3, 25.2, 0.8], [46.7, 24.7, 0.7],
  [44.4, 33.3, 0.5], [49.9, 40.4, 0.4], [58.4, 23.6, 0.3], [54.4, 24.5, 0.4], [59.6, 36.3, 0.4], [87.6, 43.8, 0.4], [82.9, 55.0, 0.5], [73.4, 55.0, 0.4],
  [60.6, 56.8, 0.5], [92.9, 56.0, 0.35], [96.2, 16.8, 0.4], [100.5, 13.8, 0.9], [101.7, 3.1, 0.7], [103.8, 1.3, 0.7], [104.1, 30.7, 0.7], [106.5, 29.6, 0.7],
  [102.7, 25.0, 0.4], [103.8, 36.1, 0.35], [108.9, 34.3, 0.5], [106.7, 10.8, 0.6], [105.8, 21.0, 0.5], [106.8, -6.2, 0.9], [98.7, 3.6, 0.35], [55.9, 54.7, 0.3], [61.4, 55.2, 0.3]];
const blobsGLSL = (name, rows) => `const vec4 ${name}[${rows.length}] = vec4[${rows.length}](${v4s(rows)});
float ${name.toLowerCase()}At(vec3 n) {
  float s = 0.0;
  for (int i = 0; i < ${rows.length}; i++) s += ${name}[i].w * exp(-sq(acos(clamp(dot(n, dirLL(${name}[i].x, ${name}[i].y)), -1.0, 1.0)) / (${name}[i].z * RAD)));
  return s;
}`;

export const EARTH_BAKE_FS = HEAD + NOISE + `
layout(location = 0) out vec4 oAlb;
layout(location = 1) out vec4 oCld;
uniform sampler2D uMask;     // the land, 1 on land: an equirectangular map of the maps' size, north at its first row, with mipmaps
uniform vec2 uSize;          // the maps' size, texels
uniform float uK0;           // log2(width / 1024): the mask's levels for the prototype's blurs (which it took at 1024 wide)
vec3 dirLL(float lon, float lat) { lon *= RAD; lat *= RAD; return vec3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)); }
${blobsGLSL('DESERT', DESERT)}
${blobsGLSL('RED', RED)}
${blobsGLSL('HIGH', HIGH)}
${blobsGLSL('CLEAR', CLEAR)}
const vec4 STORM[${STORMS.length}] = vec4[${STORMS.length}](${v4s(STORMS.map((s) => s.slice(0, 4)))});
const vec3 CITY[${CITIES.length}] = vec3[${CITIES.length}](${CITIES.map((c) => `vec3(${c.map(f).join(', ')})`).join(', ')});
const float STORM_K[${STORMS.length}] = float[${STORMS.length}](${STORMS.map((s) => f(s[4])).join(', ')});
vec3 turnAbout(vec3 p, vec3 ax, float th) {   // (Rodrigues)
  float c = cos(th), s = sin(th);
  return p * c + cross(ax, p) * s + ax * dot(ax, p) * (1.0 - c);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float lon = (uv.x * 2.0 - 1.0) * PI, lat = (0.5 - uv.y) * PI;
  vec3 n = vec3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat));
  float deg = lat / RAD, alat = abs(deg);

  // the coast: the mask a little blurred, moved by noise where it is neither land nor sea; more of both toward the poles, where the
  // map stretches the coasts' straight segments
  float hl = smoothstep(50.0, 65.0, alat);
  // (its line broken by noise, most in the far north, where the polygons are coarse)
  vec3 cw = vec3(fbmS(n * 22.0, 5, 0.6, 5.0), fbmS(n * 22.0, 5, 0.6, 9.0), fbmS(n * 22.0, 5, 0.6, 15.0)) - 0.5, cn3 = normalize(n + mix(0.006, 0.045, hl) * cw);
  vec2 cuv = vec2(atan(cn3.y, cn3.x) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(cn3.z, -1.0, 1.0)) / PI);
  float m0 = textureLod(uMask, cuv, 0.0).r;
  float mb = mix(0.5 * m0 + 0.5 * textureLod(uMask, cuv, 1.0).r, 0.5 * m0 + 0.5 * textureLod(uMask, cuv, 1.0 + uK0).r, hl);
  float near = textureLod(uMask, uv, 3.0 + uK0).r;     // (the land within about 1.4 degrees)
  float cont = textureLod(uMask, uv, 5.0 + uK0).r;     // (within about 6 degrees)
  float cn = fbmS(n * 14.0, 5, 0.5, 3.0) - 0.5;
  float land = smoothstep(0.44, 0.56, mb + (0.9 + 1.1 * hl) * cn * smoothstep(0.0, 0.25, near) * (1.0 - smoothstep(0.8, 1.0, near)));

  float e = fbmS(n * 5.0 + vec3(3.1, 1.7, 9.2), 6, 0.5, 11.0);             // the relief
  vec3 ne = normalize(n + 0.012 * vec3(-sin(lon), cos(lon), 0.0));       // (a step toward the east, for its shading)
  float e2 = fbmS(ne * 5.0 + vec3(3.1, 1.7, 9.2), 6, 0.5, 11.0);
  float fine = fbmS(n * 38.0, 4, 0.5, 23.0);                                // small mottling
  float blot = fbmS(n * 11.0 + vec3(2.0, 7.0, 0.0), 5, 0.5, 27.0);        // the land's patches ("patch" is a word GLSL keeps)
  float wet = fbmS(n * 3.3 + vec3(5.0, 0.0, 2.0), 4, 0.5, 31.0);

  float desert = clamp(desertAt(n), 0.0, 1.3), red = clamp(redAt(n), 0.0, 1.2), high = clamp(highAt(n), 0.0, 1.5);
  // dryness: the deserts drawn, and the interiors of the subtropics
  float dry = clamp(desert + red + 0.5 * exp(-sq((alat - 24.0) / 9.0)) * smoothstep(0.6, 0.95, cont) + 0.6 * (0.5 - wet), 0.0, 1.2);
  dry = clamp(dry + 0.5 * (blot - 0.5) + 0.25 * (e - 0.5), 0.0, 1.0);
  float cold = smoothstep(48.0, 64.0, alat + 14.0 * (e - 0.5));
  float trop = 1.0 - smoothstep(10.0, 26.0, alat + 10.0 * (wet - 0.5));

  vec3 forest = mix(vec3(0.034, 0.066, 0.022), vec3(0.016, 0.052, 0.012), trop);   // temperate to tropical
  forest = mix(forest, vec3(0.030, 0.050, 0.026), cold);                          // taiga
  vec3 farm = mix(vec3(0.10, 0.115, 0.045), vec3(0.165, 0.150, 0.075), smoothstep(0.3, 0.7, blot));
  vec3 steppe = vec3(0.26, 0.215, 0.12);
  vec3 sand = mix(vec3(0.52, 0.40, 0.25), vec3(0.33, 0.24, 0.15), smoothstep(0.3, 0.7, blot));
  sand = mix(sand, vec3(0.42, 0.19, 0.085), clamp(red, 0.0, 1.0));
  vec3 col = mix(forest, farm, smoothstep(0.12, 0.42, dry));
  col = mix(col, steppe, smoothstep(0.40, 0.62, dry));
  col = mix(col, sand, smoothstep(0.58, 0.88, dry));
  // the high ground: bare rock, and snow along its ridges only (the plateaus brown)
  vec3 rock = mix(vec3(0.27, 0.225, 0.175), vec3(0.19, 0.16, 0.13), smoothstep(0.3, 0.7, blot));
  float hi = smoothstep(0.3, 0.85, high * (0.55 + 0.9 * e));
  col = mix(col, rock, 0.85 * hi);
  col = mix(col, vec3(0.15, 0.14, 0.10), smoothstep(60.0, 70.0, alat + 10.0 * (e - 0.5)));   // tundra
  float ridge = 1.0 - abs(2.0 * fbmS(n * 26.0, 5, 0.5, 41.0) - 1.0);
  // (on the ridges alone, however high: the plateaus stay bare, the Himalaya white along its crests)
  float snow = smoothstep(0.75, 0.95, 0.35 * min(high, 1.2) + 0.75 * ridge * ridge) * smoothstep(0.5, 0.9, high);
  snow += smoothstep(72.0, 82.0, alat + 12.0 * (e - 0.5)) * (0.6 + 0.4 * fine);   // (the Arctic's islands; its shores tundra)
  snow = clamp(snow + 1.0 - smoothstep(-64.0, -60.0, deg), 0.0, 1.0);                       // (Antarctica)
  snow = clamp(snow + smoothstep(0.5, 0.9, 1.5 * exp(-sq(acos(clamp(dot(n, dirLL(-42.0, 73.0)), -1.0, 1.0)) / (11.0 * RAD)))), 0.0, 1.0);   // (Greenland's ice)
  // the relief's shading, lit from the east-south-east
  float relief = clamp(1.0 + 14.0 * (e - e2) * (0.5 + 1.2 * hi), 0.55, 1.5);
  col *= relief * (0.82 + 0.36 * fine);
  col = mix(col, vec3(0.84, 0.87, 0.92) * (0.9 + 0.1 * relief), snow);

  // the sea: deep, a little lighter over the shelves near the land; the ice of the polar seas
  float shelf = smoothstep(0.08, 0.6, near) * (1.0 - land) * smoothstep(0.35, 0.75, blot);
  vec3 sea = mix(vec3(0.008, 0.028, 0.085), vec3(0.012, 0.045, 0.105), smoothstep(0.3, 0.7, wet));
  sea = mix(sea, vec3(0.020, 0.105, 0.150), 0.7 * shelf);
  float iceN = smoothstep(75.0, 77.0, deg + 16.0 * (e - 0.5) + 9.0 * (blot - 0.5) + 5.0 * (fine - 0.5));
  float iceS = smoothstep(0.03, 0.3, textureLod(uMask, uv, 4.0 + uK0).r) * (1.0 - smoothstep(-64.0, -58.0, deg + 4.0 * (e - 0.5))) * (1.0 - land);
  float seaice = clamp(iceN + iceS, 0.0, 1.0);
  sea = mix(sea, vec3(0.66, 0.71, 0.76), seaice * (0.6 + 0.4 * fine));
  vec3 alb = mix(sea, col, land);
  float water = (1.0 - land) * (1.0 - seaice);

  // the clouds: noise wound by the storms and warped, in streaks; more of them in the storm tracks and along the equator
  vec3 p = n;
  float boost = 0.0, eyes = 0.0;
  for (int i = 0; i < ${STORMS.length}; i++) {
    vec3 ax = dirLL(STORM[i].x, STORM[i].y);
    float d = acos(clamp(dot(n, ax), -1.0, 1.0)) / (STORM[i].z * RAD);
    p = turnAbout(p, ax, STORM[i].w * 1.1 * exp(-pow(d, 1.3) * 1.1));
    boost += STORM_K[i] * 0.075 * exp(-d * d * 1.2);
    if (STORM[i].z < 8.0) eyes += exp(-sq(d / 0.07));
  }
  vec3 w = vec3(fbmS(p * 2.6 + vec3(7.0, 3.0, 0.0), 4, 0.5, 51.0), fbmS(p * 2.6 + vec3(0.0, 9.0, 4.0), 4, 0.5, 57.0), fbmS(p * 2.6 + vec3(2.0, 0.0, 8.0), 4, 0.5, 63.0)) - 0.5;
  vec3 q = vec3(p.xy, p.z * 1.3) + 0.35 * w;                               // (stretched along the parallels)
  float c1 = fbmS(q * 4.6, 7, 0.56, 71.0);
  float c2 = 1.0 - abs(2.0 * fbmS(q * 9.0 + vec3(4.0, 0.0, 1.0), 5, 0.55, 83.0) - 1.0);   // streaks
  // (the small scales hardly wound or stretched: cells and gaps rather than fibres)
  vec3 q2 = vec3(n.xy, n.z * 1.15) + 0.12 * w;
  float c3 = fbmS(q2 * 34.0, 4, 0.6, 97.0);
  float hole = fbmS(q2 * 13.0 + vec3(9.0, 2.0, 5.0), 4, 0.5, 89.0);
  float cover = 0.50 + 0.07 * exp(-sq((deg - 6.0) / 6.0)) + 0.10 * exp(-sq((alat - 52.0) / 14.0)) - 0.09 * exp(-sq((alat - 24.0) / 9.0));
  cover = cover - 0.13 * clamp(desert + red, 0.0, 1.0) * land + boost - clearAt(n);
  float dens = c1 + 0.15 * (c2 - 0.55) + 0.30 * (hole - 0.5) + 0.16 * (c3 - 0.5) - (1.03 - cover);
  float cl = smoothstep(0.0, 0.40, dens) * (1.0 - 0.9 * clamp(eyes, 0.0, 1.0));
  cl = clamp(cl * (0.62 + 0.75 * c3) * (0.85 + 0.3 * c2), 0.0, 1.0);
  oAlb = vec4(sqrt(max(alb, 0.0)), water);
  // the lights of the side that is in the night here (a part of Asia's): the cities, and the towns about them as specks
  float lights = 0.0, towns = 0.0;
  if (land > 0.3 && lon > 0.7 && lon < 2.0) {
    for (int i = 0; i < ${CITIES.length}; i++) {
      float d = length(vec2((lon / RAD - CITY[i].x) * cos(lat), deg - CITY[i].y));
      lights += CITY[i].z * exp(-d / (0.10 + 0.08 * CITY[i].z));
      towns += CITY[i].z * exp(-d / 2.4);
    }
    // (few on the high plateaus and in the deserts)
    towns = min(towns, 1.0) * (1.0 - smoothstep(0.15, 0.6, high)) * (1.0 - 0.85 * smoothstep(0.1, 0.6, desert + red));
    lights = lights * (0.4 + 1.2 * n1(n * 300.0)) + towns * (0.5 * pow(n1(n * 210.0 + 5.0), 9.0) + 0.9 * pow(n1(n * 90.0 + 9.0), 12.0));
  }
  oCld = vec4(cl, clamp(lights, 0.0, 1.0), 0.0, 1.0);
}`;

// ---- the Galaxy ----
const GALAXY_SHAPE = `
const float MAP_R = ${f(GAL.MAP_R)};
const float TANP = ${TANP.toFixed(6)}, SINP = ${Math.sin(GAL.PITCH * Math.PI / 180).toFixed(6)};
const float ARM_PSI[4] = float[4](${ARM_PSI.map((x) => x.toFixed(5)).join(', ')});
const vec2 ARM_W[4] = vec2[4](${GAL.ARMS.map((a) => `vec2(${a.map(f).join(', ')})`).join(', ')});
const vec2 BAR_A = vec2(${BAR_A.map((x) => x.toFixed(5)).join(', ')});
float wrapPi(float x) { return x - 2.0 * PI * floor(x / (2.0 * PI) + 0.5); }
`;

// The face-on map (x, y from -MAP_R to MAP_R kpc): r the old disk's light and the long bar, g the young stars of the arms, b the
// dust (lanes on the arms' inner sides, feathers across them, the bar's own two, and a thin diffuse part), a the HII regions (knots
// along the arms)
export const GALAXY_MAP_FS = HEAD + NOISE + HASH + GALAXY_SHAPE + `
out vec4 o;
uniform vec2 uSize;
float n2(vec2 p, float k) { return fbm(vec3(p, k), 5, 0.55); }
// noise drawn out along the log spirals of a pitch (tp, its tangent): on a cylinder about their phase, k.x its radius, k.y a unit of ln R
float nArm(float phi, float lnR, float tp, vec2 k, float seed) {
  float s = phi - lnR / tp;
  return fbm(vec3(k.x * vec2(cos(s), sin(s)), k.y * lnR) + seed, 6, 0.6);
}
float soft(float x) { return x / (1.0 + x); }
float ridge(float n, float e) { return pow(1.0 - abs(2.0 * n - 1.0), e); }
// knots, one at most in each cell of h kpc: their light from a steep law, their sigma s to 2 s
float knots(vec2 p, float h, float s, uint seed) {
  vec2 q = p / h, c = floor(q - 0.5);
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 cell = c + vec2(float(i & 1), float(i >> 1));
    uint a = hash(uvec3(ivec3(ivec2(cell) + 4096, 0)) + uvec3(0u, 0u, seed));
    vec2 v = (cell + 0.25 + 0.5 * vec2(float(a & 1023u), float((a >> 10) & 1023u)) / 1023.0 - q) * h;
    float u = float((a * 0x9e3779b9u) >> 8) / 16777216.0, w = s * (1.0 + float((a >> 20) & 1023u) / 1023.0);
    if (u < 0.4) sum += (pow(u + 0.01, -0.7) - 1.86) * exp(-0.5 * dot(v, v) / (w * w));
  }
  return sum;
}
void main() {
  vec2 p = (gl_FragCoord.xy / uSize * 2.0 - 1.0) * MAP_R;
  float R = length(p), phi = atan(p.y, p.x), lnR = log(max(R, 0.3));
  float psi = phi - lnR / TANP;     // (the spiral's phase: the same all along an arm)
  // (the arms wander some 0.2 kpc about their spirals)
  float wob = 1.8 * (n2(p * 0.42, 33.0) - 0.5);
  vec2 pk = p + 0.10 * (vec2(n2(p * 11.0, 51.0), n2(p * 11.0, 57.0)) - 0.5);   // (where the knots are looked up: their shapes uneven)
  // the gas drawn out along the arms, in patches of some 0.5 by 2 kpc at the Sun's distance and what they break into; dark threads
  // along them; feathers, threads that leave the lanes at a wider angle
  float flow = nArm(phi, lnR, TANP, vec2(3.4, 19.0), 3.0);
  float fil = ridge(nArm(phi, lnR, TANP, vec2(5.5, 24.0), 29.0), 4.0);
  float fea = ridge(nArm(phi, lnR, 0.75, vec2(9.0, 7.0), 47.0), 5.0), spr = ridge(nArm(phi, lnR, 0.5, vec2(6.0, 8.0), 71.0), 3.0);
  float young = 0.0, oldArm = 0.0, lane = 0.0, across = 0.0, hii = 0.0;
  for (int k = 0; k < 4; k++) {
    // (the distance across the arm, kpc, + toward its inner side; its width a little wider outward)
    float w = 1.0 + 0.04 * R, d = (wrapPi(psi - ARM_PSI[k]) * R * SINP + wob) / w;
    young += ARM_W[k].x * (exp(-sq(d / 0.34)) + 0.16 * exp(-sq((d + 0.35) / 0.8)));
    oldArm += ARM_W[k].y * exp(-sq(d / 0.75));
    lane += ARM_W[k].x * exp(-sq((d - 0.24 - 0.35 * (flow - 0.5)) / 0.12));
    across += ARM_W[k].x * smoothstep(0.5, 0.2, d) * smoothstep(-1.2, 0.0, d);
    hii += ARM_W[k].x * exp(-sq((d + 0.02) / 0.2));
  }
  // the Local arm: a spur of pitch 11 degrees through 8.45 kpc on the Sun's line, some 70 degrees of azimuth long
  float psiL = phi - lnR / 0.19438, dL = wrapPi(psiL - (PI - log(8.45) / 0.19438)) * R * 0.1908;
  float spur = exp(-sq(wrapPi(phi - PI) / 0.55));
  young += 0.55 * spur * exp(-sq(dL / 0.25));
  lane += 0.25 * spur * exp(-sq((dL - 0.18) / 0.16));
  hii += 0.4 * spur * exp(-sq(dL / 0.15));
  // where the arms are: from the bar's ends out to the disk's edge
  float rIn = smoothstep(2.8, 4.6, R), rOut = 1.0 - smoothstep(11.5, 16.5, R);
  float grain = n2(p * 3.1, 9.0), fl = smoothstep(0.36, 0.7, flow);
  young = (young * (0.15 + 1.7 * fl) + 0.30 * across * spr + 0.05) * rIn * rOut * exp(-R / 6.0) * (0.4 + 1.2 * grain)
    * (0.6 + 9.0 * soft(knots(pk, 0.16, 0.014, 5u) / 9.0) + 2.5 * soft(knots(pk, 0.55, 0.06, 7u) / 7.0));
  hii *= rIn * rOut * exp(-R / 6.0) * (0.2 + fl) * 14.0 * soft(knots(pk + 0.08 * (vec2(n2(p * 23.0, 91.0), n2(p * 23.0, 97.0)) - 0.5), 0.30, 0.021, 11u) / 14.0) * (0.25 + 2.6 * ridge(n2(p * 13.0, 101.0), 3.0));
  // the old disk (scale length 2.6 kpc), a little richer in the major arms, emptied inside where the bar takes over
  vec2 b = vec2(dot(p, BAR_A), dot(p, vec2(-BAR_A.y, BAR_A.x)));
  float bar = 2.2 * exp(-pow(sq(b.x / 3.4) + sq(b.y / 0.85), 0.75) * 2.2);
  float old = exp(-R / 2.6) * smoothstep(0.5, 3.0, R) * (1.0 - smoothstep(13.0, 17.5, R)) * (1.0 + 0.6 * oldArm * rIn) * (0.85 + 0.3 * grain) + bar;
  // (the bar's lanes, along the side it leads with: the Galaxy turns with the azimuth falling)
  float ax = abs(b.x), barLane = exp(-sq((b.y * sign(b.x) + 0.30 * smoothstep(0.0, 0.9, ax) + 0.7 * (n2(p * 1.6, 63.0) - 0.5)) / 0.12)) * smoothstep(0.15, 1.0, ax) * (1.0 - smoothstep(2.6, 3.6, ax));
  float dust = (9.0 * lane * (0.2 + 1.2 * fil + 0.5 * fl) + 6.0 * across * fea + 0.5 * (0.2 + 2.4 * fil) * (0.4 + 1.2 * grain)) * rIn * exp(-R / 7.0) * rOut
    + (3.5 * barLane * (0.3 + 1.6 * grain) + 0.5 * (0.15 + 2.4 * ridge(n2(p * 1.9, 81.0), 5.0))) * (1.0 - rIn);
  o = vec4(old, young, dust, hii);
}`;

// The march through the Galaxy (kpc): its light from o along d, dimmed by its dust (redder light gets through more). A step is a
// share kz of the height above the plane over the ray's slope (the thin layers crossed in a few steps) and at most a share kd of
// the distance from the eye (what is near resolved); jit shifts the steps (against banding). The bulge is a boxy ellipsoid along
// the bar; the vertical profiles: old stars sech^2 of 0.3 kpc, young ones, HII regions and dust exponential of 45, 35 and 80 pc
// (the lights' amounts a column the same as with the first version's 90 and 70 pc). detail: how much of the clouds finer than the
// map the eye, near the plane, is to see, in oct octaves.
const MARCH = `
uniform sampler2D uMap;
uniform float uRay;      // the angle of a pixel, radians
const vec3 C_OLD = vec3(1.0, 0.80, 0.58), C_BULGE = vec3(1.0, 0.74, 0.48), C_YOUNG = vec3(0.50, 0.68, 1.0), C_HII = vec3(1.0, 0.30, 0.50);
const vec3 KAPPA = vec3(1.5, 2.0, 2.6);     // (the dust's absorption per kpc per unit of the map, red to blue)
float bulgeAt(vec3 p) {
  vec2 b = vec2(dot(p.xy, BAR_A), dot(p.xy, vec2(-BAR_A.y, BAR_A.x)));
  float m = pow(pow(abs(b.x) / 1.3, 2.4) + pow(abs(b.y) / 0.55, 2.4) + pow(abs(p.z) / 0.42, 2.4), 1.0 / 2.4);
  return 9.0 * exp(-pow(m, 0.9) * 2.6) + 60.0 * exp(-length(p) / 0.06);
}
vec3 galaxy(vec3 o, vec3 d, int nmax, float kz, float kd, float jit, float detail, int oct) {
  const float H = 2.4;
  float t0 = 0.0, t1 = 1e5;
  if (abs(d.z) > 1e-7) { float ta = (-H - o.z) / d.z, tb = (H - o.z) / d.z; t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb)); }
  else if (abs(o.z) > H) return vec3(0.0);
  float a = dot(d.xy, d.xy), bb = dot(o.xy, d.xy), c = dot(o.xy, o.xy) - MAP_R * MAP_R;
  if (a > 1e-12) {
    float disc = bb * bb - a * c;
    if (disc < 0.0) return vec3(0.0);
    float s = sqrt(disc);
    t0 = max(t0, (-bb - s) / a); t1 = min(t1, (-bb + s) / a);
  } else if (c > 0.0) return vec3(0.0);
  if (t1 <= t0) return vec3(0.0);
  vec3 col = vec3(0.0), T = vec3(1.0);
  float t = t0;
  for (int i = 0; i < 640; i++) {
    if (i >= nmax || t >= t1 || T.b < 0.004) break;
    vec3 p = o + d * t;
    float dt = kz * (abs(p.z) + 0.05) / max(abs(d.z), 0.02);
    dt = clamp(min(dt, kd * max(t, 0.01)), 0.0015, 0.9);
    if (i == 0) dt *= jit;
    vec3 q = o + d * (t + 0.5 * dt);
    // (the map averaged over the step's length and the pixel's width; near the eye over some 0.4 kpc: the light there is smooth)
    float wide = max(t * uRay, detail * 0.4 * (1.0 - smoothstep(0.3, 1.5, t)));
    vec4 m = textureGrad(uMap, q.xy / (2.0 * MAP_R) + 0.5, d.xy * max(dt, wide) / (2.0 * MAP_R), vec2(-d.y, d.x) * wide / (2.0 * MAP_R));
    float az = abs(q.z), ch = cosh(min(q.z / 0.30, 15.0));
    float dust = m.b * exp(-az / 0.08);
    // (and, for a view from inside, the clouds the map is too coarse for: the dust in them, and the glowing gas)
    if (detail > 0.0) {
      float n = fbm(q * vec3(6.0, 6.0, 9.0), oct, 0.55);
      dust *= mix(1.0, 0.06 + 2.4 * smoothstep(0.50, 0.70, n), detail);
      m.ga *= mix(vec2(1.0), vec2(0.4 + 1.2 * n, 2.6 * smoothstep(0.42, 0.68, n)), detail);
    }
    vec3 e = C_OLD * m.r / (ch * ch) + C_YOUNG * 3.2 * m.g * exp(-az / 0.045) + C_HII * 6.0 * m.a * exp(-az / 0.035) + C_BULGE * bulgeAt(q);
    // (the light near the eye is the stars', drawn as points)
    col += T * e * dt * mix(1.0, smoothstep(0.05, 0.9, t), detail);
    T *= exp(-KAPPA * dust * dt);
    t += dt;
  }
  return col;
}
`;

// The sky as seen from the Sun, an equirectangular map in Galactic longitude (from 0 at its left edge, increasing to the right) and
// latitude (90 at its first row): the march from the Sun, finely
export const PANO_BAKE_FS = HEAD + NOISE + GALAXY_SHAPE + MARCH + `
out vec4 o;
uniform vec2 uSize;
uniform vec3 uSun;     // the Sun, kpc
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float l = uv.x * 2.0 * PI, b = (0.5 - uv.y) * PI;
  vec3 d = vec3(cos(b) * cos(l), cos(b) * sin(l), sin(b));
  float jit = 0.5 + fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(galaxy(uSun, d, 600, 0.12, 0.05, jit, 1.0, 6), 1.0);
}`;

// ---- a frame's layers: a ray from the eye through the pixel, in the layer's own frame ----
const RAY = `
in vec2 vUv;
uniform mat3 uBasis;     // the eye's right, up and forward, in the layer's axes
uniform vec2 uTan;       // tan of the half-angles across and up
uniform vec3 uEye;       // the eye, in the layer's unit
uniform float uW;        // the layer's share
vec3 ray() { return normalize(uBasis * vec3((vUv * 2.0 - 1.0) * uTan, 1.0)); }
`;

// The Milky Way as seen from the Sun (the panorama): the direction's Galactic longitude and latitude. Its light is shared between
// the smooth glow and a grain of faint stars, one at most in each cell of a grid on the sky of 0.07 degrees (a few pixels) and none
// in two cells of three, each with the band's light where it is, from a steep power law, and a little bluer or redder: the countless
// stars the points (STARS_VS) are too few to be.
export const PANO_FS = HEAD + HASH + RAY + `
out vec4 o;
uniform sampler2D uPano;
uniform float uGain;
uniform float uGrain;    // the grain's share (the glow's is uW)
uniform float uPix;      // the angle of a pixel
uniform float uLod0;     // log2 of the map's texels a radian
const float CELL = 0.07 * RAD;
void main() {
  vec3 d = ray();
  vec2 uv = vec2(atan(d.y, d.x) / (2.0 * PI), 0.5 - asin(clamp(d.z, -1.0, 1.0)) / PI);
  // (its level from the pixel's angle, not from the change of uv across the pixel, which jumps where the longitude wraps)
  vec3 c = textureLod(uPano, uv, max(uLod0 + log2(uPix), 0.0)).rgb;
  // (the eight cells about the ray's point on the grid: any star whose light reaches it is in one of them)
  vec3 q = d / CELL, b = floor(q - 0.5);
  float px = CELL / uPix, s = max(0.55, 0.07 * px);
  vec3 grain = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec3 cell = b + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1));
    uint h = hash(uvec3(ivec3(cell) + ivec3(1 << 20)));
    vec3 v = cell + 0.25 + 0.5 * vec3(float(h & 1023u), float((h >> 10) & 1023u), float((h >> 20) & 1023u)) / 1023.0 - q;
    float r2 = max(dot(v, v) - sq(dot(v, d)), 0.0) * px * px;         // (its distance from the ray, pixels squared)
    float u = float((h * 0x9e3779b9u) >> 8) / 16777216.0;
    if (u > 0.35) continue;
    // (its light: a cell's share of the band's, times (u + 3e-4)^-0.8 - 2.31 over its mean of 2.26, none above u = 0.35)
    grain += mix(vec3(0.76, 0.95, 1.30), vec3(1.24, 1.05, 0.70), float((h >> 5) & 255u) / 255.0) * (pow(u + 3e-4, -0.8) - 2.31) / 2.26 * exp(-0.5 * r2 / (s * s)) / (6.2832 * s * s);
  }
  o = vec4(c * (0.75 * uW + 0.35 * uGrain * px * px * grain) * uGain, 0.0);
}`;

// The Milky Way marched from where the eye is (kpc)
export const GALAXY_FS = HEAD + NOISE + GALAXY_SHAPE + MARCH + RAY + `
out vec4 o;
uniform float uGain, uDetail;
uniform int uSteps;
void main() {
  vec3 d = ray();
  float jit = 0.5 + fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(galaxy(uEye, d, uSteps, 0.3, 0.1, jit, uDetail, 3) * uGain * uW, 0.0);
}`;

// Its stars seen from off its plane, as points on it: where a pixel's ray meets the plane, the stars of cells of four sizes about it,
// each twice the last (the smallest some three pixels wide), one at most in a cell and fewer the brighter. The sizes are fixed in the
// Galaxy: as the eye draws back the faintest fade into the glow and the bright ones stay where they are.
export const GALAXY_STARS_FS = HEAD + HASH + GALAXY_SHAPE + RAY + `
out vec4 o;
uniform sampler2D uMap;
uniform float uGain, uRay;
void main() {
  vec3 d = ray();
  float t = -uEye.z / d.z, a = t * uRay, slope = abs(d.z);   // (a: a pixel's width there, kpc)
  vec2 p = uEye.xy + d.xy * t;
  o = vec4(0.0);
  if (!(t > 0.0 && dot(p, p) < MAP_R * MAP_R)) return;
  float lv = log2(3.0 * a / sqrt(slope)), l0 = floor(lv), f = lv - l0;
  vec4 m = textureGrad(uMap, p / (2.0 * MAP_R) + 0.5, d.xy * 3.0 * a / slope / (2.0 * MAP_R), vec2(-d.y, d.x) * 3.0 * a / (2.0 * MAP_R));
  vec3 young = vec3(0.50, 0.68, 1.0) * 0.29 * m.g, old = vec3(1.0, 0.72, 0.45) * 0.10 * m.r, sum = vec3(0.0);
  for (int j = 0; j < 4; j++) {
    float h = exp2(l0 + float(j)), w = (j == 0 ? 1.0 - f : j == 3 ? f : 1.0) * exp2(0.6 * (f - float(j))) * h * h / (a * a);
    vec2 q = p / h, c = floor(q - 0.5);
    for (int i = 0; i < 4; i++) {
      vec2 cell = c + vec2(float(i & 1), float(i >> 1));
      uint b = hash(uvec3(ivec3(ivec2(cell) + (1 << 20), int(l0) + j + 64)));
      vec2 v = (cell + 0.25 + 0.5 * vec2(float(b & 1023u), float((b >> 10) & 1023u)) / 1023.0) * h - p;
      float r2 = max(dot(v, v) - sq(dot(v, d.xy)), 0.0) / (a * a), u = float((b * 0x9e3779b9u) >> 8) / 16777216.0;
      if (u > 0.6) continue;
      sum += (float(b >> 30) > 0.5 ? young + 0.5 * old : old + 0.5 * young) * w * (pow(u + 0.03, -0.6) - 1.33) * exp(-0.5 * r2 / 0.36);
    }
  }
  o = vec4(sum * exp(-2.0 * 0.08 * m.b / slope) * smoothstep(0.04, 0.2, slope) * uGain * uW, 0.0);
}`;

// ---- the stars around the Sun (pc), points: their light falls off as the square of the distance from the eye ----
export const STARS_VS = `#version 300 es
precision highp float;
in vec3 aPos;            // pc, from the Sun, Galactic axes
in vec4 aCol;            // its colour (linear, of unit luminance) and its luminance (the Sun's)
uniform vec3 uEye;
uniform mat3 uBasis;
uniform vec2 uTan;
uniform float uK;        // the exposure: L / d^2 (Suns, pc) to the picture's light
uniform float uPx;       // device pixels a CSS pixel (the points' sizes)
uniform vec4 uCut;       // the cloud's plane (a unit normal and its offset): drawn only on the side uSide of it; uSide 0, all
uniform float uSide;
uniform float uSunW;     // the Sun's own share (the first star): it is the Solar System's layer's while that is shown
out vec3 vCol;
out float vSize;
void main() {
  vec3 v = aPos - uEye, c = v * uBasis;   // (right, up, forward)
  float side = dot(aPos, uCut.xyz) - uCut.w;
  if (c.z <= 1e-6 || uSide * side < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vCol = vec3(0.0); vSize = 1.0; return; }
  // (a star the eye passes within half a parsec of no brighter than at half a parsec: the flight in passes the Sun's neighbours)
  float F = aCol.a / max(dot(v, v), 0.25) * uK * (gl_VertexID == 0 ? uSunW : 1.0);
  // (the light spread over a Gaussian of 0.7 px and a faint halo; the brightest a wider one)
  float size = clamp((4.0 + 3.0 * log2(1.0 + F * 0.5)) * uPx, 3.0, 40.0);
  gl_PointSize = size;
  gl_Position = vec4(c.x / (c.z * uTan.x), c.y / (c.z * uTan.y), 0.0, 1.0);
  vCol = aCol.rgb * F;
  vSize = size;
}`;
export const STARS_FS = `#version 300 es
precision highp float;
in vec3 vCol;
in float vSize;
uniform float uPx;
out vec4 o;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * vSize;     // device pixels from the point's centre
  float r2 = dot(q, q), s = 0.7 * uPx;
  float core = exp(-0.5 * r2 / (s * s)) / (6.2832 * s * s);
  float halo = 0.012 * exp(-sqrt(r2) / (2.2 * uPx)) / (uPx * uPx) * (1.0 - smoothstep(0.3 * vSize, 0.5 * vSize, sqrt(r2)));
  o = vec4(vCol * (core + halo), 0.0);
}`;

// ---- the stars behind the live model (its sky, in its axes: the newborn star's) ----
// The engine's own (its shaders.js starOne and stars: fixed on the sky at a density per CSS pixel, a star in 19.8 % of cells 30 CSS px
// wide, brightness u^3 x 0.13 + 0.005, 0.55 CSS px wide, the brightest with a soft glow, their light as its display adds it, past its
// exposure), here in the picture's pixels (at least 0.6 of one, their light kept) where the engine has the canvas's: the same stars
// in the same places, so that the live model's sky is there before it fades in, rather than its stars coming up with it.
export const SKY_FS = HEAD + RAY + `
out vec4 o;
uniform float uPix;      // radians a pixel of the picture
uniform float uCss;      // radians a CSS pixel of the canvas (the engine's uDpr x uPix)
uniform float uStarsN;   // the background stars' density factor (1 by default)
const float STAR_C = 3.0;
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 starOne(vec3 c, vec3 rd, float cs) {
  float starP = min(0.022 * STAR_C * STAR_C * uStarsN, 1.0);
  float h = hash13(c);
  if (h < 1.0 - starP) return vec3(0.0);
  vec3 q = vec3(hash13(c + 1.3), hash13(c + 2.9), hash13(c + 4.1));
  vec3 sdir = normalize((c + 0.2 + 0.6 * q) * cs);
  if (floor(sdir / cs) != c) return vec3(0.0);
  float sig0 = 0.55 * uCss, sig = max(sig0, 0.6 * uPix), u = (h - 1.0 + starP) / max(starP, 1e-6), u3 = u * u * u;
  float d2 = dot(rd - sdir, rd - sdir) / (sig * sig);
  float dpx = sqrt(d2) * sig / uCss;   // (CSS px from its centre)
  if (dpx > 8.0) return vec3(0.0);
  float prof = sig0 * sig0 / (sig * sig) * exp(-0.5 * d2) + 0.22 * u3 * exp(-dpx / 2.5) * (1.0 - smoothstep(4.0, 8.0, dpx));
  return mix(vec3(0.76, 0.84, 1.0), vec3(1.0, 0.87, 0.72), q.x) * (0.13 * u3 + 0.005) * prof;
}
void main() {
  vec3 rd = ray();
  float cs = STAR_C * 10.0 * uCss, r = 0.8 / STAR_C;
  vec3 g = rd / cs, c0 = floor(g), f = g - c0, sum = vec3(0.0);
  ivec3 lo = ivec3(-step(f, vec3(r))), hi = ivec3(step(vec3(1.0 - r), f));
  for (int x = lo.x; x <= hi.x; x++) for (int y = lo.y; y <= hi.y; y++) for (int z = lo.z; z <= hi.z; z++)
    sum += starOne(c0 + vec3(x, y, z), rd, cs);
  o = vec4(sum * uW, 0.0);
}`;

// ---- the Earth and the Moon (Earth radii; ecliptic axes) ----
export const EARTH_FS = HEAD + NOISE + RAY + `
out vec4 o;
uniform sampler2D uAlb, uCld;
uniform mat3 uRot;        // the Earth's own axes (x to longitude 0, z to the north pole) in the ecliptic's
uniform vec3 uSun;        // the Sun's direction
uniform vec3 uMoon;       // the Moon's centre
uniform float uPix;       // the angle of a pixel at the picture's centre (radians)
uniform float uLod0;      // log2 of the maps' texels per Earth radius
uniform float uGain;
const float MOON_R = 0.2727;
const vec3 SUNC = vec3(1.0, 0.96, 0.90);
const vec3 RAYC = vec3(0.16, 0.36, 0.86);
// the sphere of radius r about c: the near hit's distance, or -1
float hitSphere(vec3 o, vec3 d, vec3 c, float r) {
  vec3 oc = o - c;
  float b = dot(oc, d), cc = dot(oc, oc) - r * r, disc = b * b - cc;
  return disc > 0.0 ? -b - sqrt(disc) : -1.0;
}
// the share of the pixel a sphere of radius r about the origin covers, the eye at o (its edge smooth over a pixel); b: how far along
// the ray its nearest point to the centre is
float coverOf(vec3 o, vec3 d, float r, out float b) {
  b = -dot(o, d);
  return b > 0.0 ? clamp(0.5 + (r - length(o + d * b)) / (b * uPix), 0.0, 1.0) : 0.0;
}
vec2 lonlat(vec3 n) { vec3 q = n * uRot; return vec2(atan(q.y, q.x), asin(clamp(q.z, -1.0, 1.0))); }
vec2 mapUV(vec2 ll) { return vec2(ll.x / (2.0 * PI) + 0.5, 0.5 - ll.y / PI); }
// The Earth's colour where the ray meets it (the prototype's picture): the ground, the sea's glint, the clouds and their shadows,
// the air's blue toward the limb and the warm twilight at the terminator
vec3 earthAt(vec3 N, vec3 d, float t) {
  float ndl = dot(N, uSun), ndv = max(-dot(N, d), 0.0);
  // (the maps' level for the pixel's footprint on the ground, its width foreshortened toward the limb)
  float lod = max(uLod0 + log2(t * uPix) - 0.5 * log2(max(ndv, 0.05)), 0.0);
  vec2 uv = mapUV(lonlat(N));
  vec4 A4 = textureLod(uAlb, uv, lod);
  vec3 A = A4.rgb * A4.rgb;
  vec2 cl = textureLod(uCld, uv, lod).rg;
  float W = A4.a, C = cl.r;
  float day = smoothstep(-0.12, 0.22, ndl), low = 0.5 * (ndl + sqrt(ndl * ndl + 0.0025));   // (low: ndl, going smoothly to nothing past the terminator)
  // (the sunlight, dimmer and redder where the Sun is low and its way through the air long)
  vec3 lit = pow(low, 0.85) * exp(-vec3(0.02, 0.05, 0.12) * (1.0 / (low + 0.06) - 0.94));
  // (the clouds' shadow: the clouds a little toward the Sun)
  vec3 Ns = normalize(N + 0.012 * (uSun - ndl * N));
  float C2 = textureLod(uCld, mapUV(lonlat(Ns)), lod).r;
  vec3 h = normalize(uSun - d);
  float ndh = clamp(dot(N, h), 0.0, 1.0);
  // (the sea's glint: the Sun's image spread by the slopes of the waves, some ten degrees of them, in patches of more and less wind)
  float spec = (0.26 * pow(ndh, 260.0) + 0.13 * pow(ndh, 60.0) + 0.05 * pow(ndh, 13.0)) * W * sq(1.0 - C);
  if (spec > 5e-4) spec *= 0.6 + 0.8 * fbm(N * uRot * vec3(9.0, 9.0, 20.0), 4, 0.55);
  vec3 surf = A * lit * (1.0 - 0.55 * C2) * 1.25 + spec * SUNC;
  float crel = clamp(0.80 + 1.6 * (C - C2), 0.45, 1.15);
  vec3 ccol = vec3(0.93, 0.94, 0.96) * lit * crel * 1.18;
  float ca = smoothstep(0.03, 0.75, C);
  vec3 col = mix(surf, ccol, ca) * SUNC;
  float mu = clamp(ndv, 0.02, 1.0), air = 1.0 - exp(-0.055 / mu);
  // (the air's blue on the day side alone; the warm light of the sunrise in a narrow band at the terminator; the night side all but
  // black)
  float twi = smoothstep(-0.10, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.16, ndl));
  col = col * (1.0 - 0.5 * air) + RAYC * 1.1 * air * day;
  col += vec3(0.9, 0.35, 0.10) * 0.025 * twi * (0.4 + 0.6 * ca);
  col += vec3(0.0010, 0.0016, 0.0032) * (1.0 - day);
  col += vec3(1.0, 0.66, 0.30) * 0.5 * cl.g * (1.0 - smoothstep(-0.16, 0.02, ndl)) * (1.0 - 0.85 * ca);   // (the cities' lights)
  return col;
}
// the air beyond the limb: a thin blue line, brighter on the day side, warm where the Sun sets
vec3 limbGlow(vec3 o, vec3 d) {
  float b = -dot(o, d);
  if (b < 0.0) return vec3(0.0);
  vec3 pc = o + d * b;
  float rmin = length(pc), h = max(rmin - 1.0, 0.0), dl = dot(pc / max(rmin, 1e-6), uSun);
  vec3 g = RAYC * 1.25 * (exp(-h / 0.012) * smoothstep(-0.25, 0.3, dl) + 0.35 * exp(-h / 0.05) * smoothstep(-0.1, 0.5, dl));
  g += vec3(1.0, 0.45, 0.15) * 0.5 * exp(-h / 0.01) * exp(-sq(dl / 0.18));
  return g;
}
// The Moon: grey, its maria darker (large soft patches of noise), lit by the Sun
vec3 moonAt(vec3 N) {
  vec3 q = N * uRot;
  float m = smoothstep(0.45, 0.62, texture(uN3, q * 0.35 + 0.5).g * 0.6 + texture(uN3, q * 0.9 + 0.2).b * 0.4);
  float alb = mix(0.16, 0.075, m) * (0.85 + 0.3 * texture(uN3, q * 3.0).r);
  return vec3(alb) * vec3(1.0, 0.98, 0.94) * max(dot(N, uSun), 0.0) * 2.2;
}
// a body too small to draw as a sphere: its light in a soft dot of a pixel or so, whatever its size (the pale blue dot)
vec3 dot2(vec3 d, vec3 c, float r, vec3 light) {
  vec3 v = c - uEye;
  float dist = length(v), ang = acos(clamp(dot(d, v / dist), -1.0, 1.0)) / uPix;   // (pixels from its centre)
  float rp = r / dist / uPix, s = max(0.75, 0.6 * rp);
  return light * max(rp * rp, 0.35) * exp(-0.5 * sq(ang / s)) / (2.0 * s * s);
}
void main() {
  vec3 d = ray();
  vec3 col = vec3(0.0);
  float cover = 0.0;
  float rE = 1.0 / length(uEye) / uPix;              // (the Earth's radius, pixels)
  float big = smoothstep(1.5, 3.0, rE);
  float tE = hitSphere(uEye, d, vec3(0.0), 1.0);
  if (big > 0.0) {
    float bE;
    cover = coverOf(uEye, d, 1.0, bE);
    if (cover < 1.0) col = limbGlow(uEye, d);
    if (cover > 0.0) { float t = tE > 0.0 ? tE : bE; col = mix(col, earthAt(normalize(uEye + d * t), d, t), cover); }
    col *= big; cover *= big;
  }
  // (its light as a dot: the lit share of a disk of mean albedo 0.3)
  float phE = 0.5 * (1.0 + dot(normalize(uSun), normalize(uEye)));
  if (big < 1.0) col += (1.0 - big) * dot2(d, vec3(0.0), 1.0, vec3(0.32, 0.52, 1.0) * 0.55 * (0.3 + 0.7 * phE));
  float rM = MOON_R / length(uMoon - uEye) / uPix, bigM = smoothstep(1.2, 2.5, rM);
  float tM = hitSphere(uEye, d, uMoon, MOON_R);
  float bM, cM = bigM * coverOf(uEye - uMoon, d, MOON_R, bM), tm = tM > 0.0 ? tM : bM;
  if (cM > 0.0 && (tE < 0.0 || tm < tE)) { col = mix(col, moonAt(normalize(uEye + d * tm - uMoon)), cM); cover = max(cover, cM); }
  float phM = 0.5 * (1.0 + dot(normalize(uSun), normalize(uEye - uMoon)));
  if (bigM < 1.0 && (tE < 0.0 || length(uMoon - uEye) < tE)) col += (1.0 - bigM) * dot2(d, uMoon, MOON_R, vec3(0.9, 0.88, 0.84) * 0.12 * phM);
  o = vec4(col * uGain * uW, cover * uW);
}`;

// ---- the Sun, the planets and their orbits (au; ecliptic axes) ----
export const SOLAR_FS = HEAD + RAY + `
out vec4 o;
uniform vec4 uPl[8];      // the planets: their places (au) and true radii (au)
uniform vec3 uPlC[8];     // their colours
uniform vec4 uMoonO;      // the Moon's orbit: the Earth's place and its radius (au)
uniform float uPix, uGain, uOrbits, uLine;   // (uLine: the lines' width, pixels: about one at 900 rows)
uniform vec2 uDots;       // the planets' dots: their light, and how far they are drawn larger than a point, so as to be seen
const float R_SUN = 0.00465;
void main() {
  vec3 d = ray();
  vec3 col = vec3(0.0);
  // the Sun: its limb-darkened disk once resolved, and a glow of a fixed size in the picture (the eye's or the camera's), in the
  // angle from the Sun, its long tail gone between 40 and 85 degrees from it (it was cut at 90, where it was still a few thousandths:
  // with the Sun out of the picture, the cut a straight edge across the sky, a grey wedge on the black)
  float b = length(cross(d, -uEye)), dist = length(uEye), c = dot(d, -uEye);
  float front = step(0.0, c);
  float th = atan(b, c), rPx = R_SUN / dist / uPix, bPx = th / uPix;
  if (front > 0.0) {
    float mu = sqrt(max(1.0 - sq(b / R_SUN), 0.0));
    float disk = (b < R_SUN) ? 60.0 * (0.4 + 0.6 * mu) : 0.0;
    float core = 40.0 * exp(-0.5 * sq(bPx / 0.9)) * (1.0 - smoothstep(0.8, 2.0, rPx));
    float halo = (0.5 / (1.0 + sq(max(bPx - rPx, 0.0) / 4.0)) + 0.06 / (1.0 + max(bPx - rPx, 0.0) / 60.0)) * (1.0 - smoothstep(0.7, 1.48, th));
    col += vec3(1.0, 0.93, 0.80) * (disk + core + halo);
  }
  // the planets: soft dots, their true disks where they are larger. While the picture holds the Solar System they are drawn by their
  // kinds, not to scale: Mercury 2 pixels in radius to Jupiter 4 (by the log of the true radius)
  for (int i = 0; i < 8; i++) {
    vec3 v = uPl[i].xyz - uEye;
    float dv = length(v);
    if (dot(d, v) <= 0.0) continue;
    float ang = acos(clamp(dot(d, v / dv), -1.0, 1.0)) / uPix, rp = uPl[i].w / dv / uPix, s = max(mix(0.8, uLine * (2.0 + 1.37 * log(uPl[i].w / 1.63e-5) / 2.3026), uDots.y), rp);
    col += uPlC[i] * uDots.x * (1.0 + 2.0 * uDots.y) * mix(exp(-0.5 * sq(ang / s)), 1.0 - smoothstep(0.75, 1.25, ang / s), uDots.y) * mix(1.0, 1.6, smoothstep(0.0, 1.0, rp));
  }
  // the orbits: circles in the ecliptic's plane, lines of about a pixel (their width from the change of the radius across a pixel)
  if (uOrbits > 0.0 && abs(d.z) > 1e-6) {
    float t = -uEye.z / d.z;
    if (t > 0.0) {
      vec2 h = uEye.xy + d.xy * t;
      float r = length(h), fw = max(fwidth(r), 1e-9) * uLine;
      vec3 line = vec3(0.0);   // (each a little in its planet's colour)
      for (int i = 0; i < 8; i++) line += mix(vec3(0.42, 0.52, 0.72), uPlC[i], 0.35) * (1.0 - smoothstep(0.35, 1.25, abs(r - length(uPl[i].xy)) / fw));
      float rm = length(h - uMoonO.xy);
      float fm = max(fwidth(rm), 1e-9);
      float moonLine = (1.0 - smoothstep(0.6, 1.6, abs(rm - uMoonO.w) / fm)) * uMoonO.z;
      col += 0.12 * line * uOrbits + vec3(0.42, 0.52, 0.72) * 0.05 * moonLine;
    }
  }
  o = vec4(col * uGain * uW, 0.0);
}`;

// ---- the Taurus clouds (pc, about the core): sheets of dust across the view, each its own map of filaments ----
// The filaments' tile, baked once: two maps (r, g) that repeat, eight octaves of ridges, each finer one strongest on the ridges of
// the last, on a plane bent by smooth noise so that they curve and fray. Their mean is 0.35, their spread 0.19.
export const CLOUD_BAKE_FS = HEAD + HASH + `
out vec4 o;
uniform vec2 uSize;
// gradient noise that repeats after per cells
float grad(vec2 p, int per, uint seed) {
  vec2 i = floor(p), q = p - i, s = q * q * q * (q * (q * 6.0 - 15.0) + 10.0);
  vec4 g;
  for (int k = 0; k < 4; k++) {
    ivec2 c = ivec2(k & 1, k >> 1), w = ((ivec2(i) + c) % per + per) % per;
    float th = float(hash(uvec3(w, seed)) & 65535u) * (PI / 32768.0);
    g[k] = dot(vec2(cos(th), sin(th)), q - vec2(c));
  }
  return mix(mix(g.x, g.y, s.x), mix(g.z, g.w, s.x), s.y);
}
float bend(vec2 p, int per, uint seed) {
  return (grad(p * float(per), per, seed) + 0.5 * grad(p * float(2 * per), 2 * per, seed + 1u) + 0.25 * grad(p * float(4 * per), 4 * per, seed + 2u)) / 1.75;
}
float web(vec2 p, uint seed) {
  p += 0.20 * vec2(bend(p, 2, seed + 100u), bend(p, 2, seed + 200u));
  p += 0.04 * vec2(bend(p, 9, seed + 300u), bend(p, 9, seed + 400u));
  float s = 0.0, a = 1.0, tot = 0.0, w = 1.0;
  for (int i = 0; i < 8; i++) {
    int per = 3 << i;
    float r = sq(clamp(1.0 - 2.2 * abs(grad(p * float(per), per, seed + 10u + uint(i))), 0.0, 1.0));
    s += a * r * w; tot += a;
    w = clamp(0.35 + 1.1 * r, 0.0, 1.0) * (i == 0 ? 1.0 : min(w + 0.25, 1.0));
    a *= 0.62;
  }
  return s / tot;
}
void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  o = vec4(web(p, 3u), web(p, 7u), 0.0, 1.0);
}`;

// A sheet k is the plane at uSheet[k] pc along the view's axis uN from the core; its density there is the clouds' envelope (some
// 16 by 7 pc) times the exponential of the tile's filaments, laid at three sizes a factor of four apart that come and go with the
// scale of the picture (so that the zoom finds structure at every scale), with the main filament and the core on the middle sheet.
// Drawn from the back: each sheet dims what is behind it and adds its own light (the starlight it scatters: brown, bluer near the
// young stars). The young stars themselves sit on their sheets. Blended over the picture: its light plus what was there times the
// sheets' transmission.
export const CLOUD_FS = HEAD + RAY + `
out vec4 o;
uniform vec3 uN, uE1, uE2;        // the sheets' normal (toward the back) and their axes
uniform float uSheet[8];          // the sheets' places along uN (pc), from the back
uniform float uPix;               // the angle of a pixel
uniform float uS;                 // the picture's half-height at the core (pc)
uniform float uDist;              // the eye's distance from the core (pc)
uniform vec4 uStar[10];           // the young stars: their places on their sheets (x, y), the sheet, their light
uniform float uGain, uAmb;
uniform sampler2D uFil;           // the filaments' tile, 1024 texels wide
// the filaments of sheet k at q (pc), about 0: the tile at 24 and 6 pc and, once the picture's half-height is less than 1.5 pc, at
// sizes that keep to between 1 and 64 half-heights, the largest going as the smallest comes
float filaments(vec2 q, int k, float fp) {
  float x = max(0.5 * log2(1.5 / uS), 0.0), n0 = floor(x), f = x - n0, size = 24.0 * exp2(-2.0 * n0), th = 1.9 * float(k) + 0.4, s = 0.0;
  vec2 r = mat2(cos(th), sin(th), -sin(th), cos(th)) * q;
  for (int j = 0; j < 3; j++) {
    float n = n0 + float(j), w = j == 0 ? 1.0 - f : j == 2 ? f : clamp(1.0 - 0.25 * log2(uS / 1.5), 0.25, 1.0);   // (from afar the large ones)
    vec4 v = textureLod(uFil, r / size + vec2(0.37, 0.71) * float(k) + vec2(0.13, 0.57) * n, max(log2(1024.0 * fp / size), 0.0));
    s += w * (v[(k + int(n)) & 1] - 0.35);
    size *= 0.25;
  }
  return s;
}
float sheetD(vec2 q, int k, float fp) {
  vec2 r = mat2(0.82, 0.57, -0.57, 0.82) * q;
  float env = exp(-(sq(r.x / 14.0) + sq(r.y / 6.0)));   // (the complex, some 30 by 12 pc)
  float web = exp(6.0 * filaments(q, k, fp)), D = env * 0.36 * web * (0.35 + 0.65 * exp(-sq(uSheet[k] / 1.6)));
  float mid = exp(-sq(uSheet[k] / 0.35));      // (the middle sheets' share of the main filament and the core)
  if (mid > 0.01) {
    // (both bent and frayed, by the tile at 6 pc and at half a pc)
    float b1 = textureLod(uFil, q / 6.0 + 0.2, max(log2(1024.0 * fp / 6.0), 0.0)).r - 0.35, b2 = textureLod(uFil, q / 0.5 + 0.6, max(log2(2048.0 * fp), 0.0)).g - 0.35;
    float x = q.x, y = q.y - 0.045 * x * x + 0.02 * x + (0.5 * b1 + 0.08 * b2) * smoothstep(0.0, 0.5, abs(x));
    float spine = exp(-sq(y / (0.07 + 0.02 * abs(x)))) * (1.0 - smoothstep(3.0, 8.0, abs(x))) * (0.4 + 0.6 * web);   // (the main filament)
    float core = pow(1.0 + dot(q, q) * sq((1.0 + 1.2 * b2) / 0.035), -1.1);
    D += mid * (1.6 * spine + 9.0 * core);
  }
  return D;
}
void main() {
  vec3 d = ray();
  vec3 col = vec3(0.0);
  float T = 1.0;
  float dn = dot(d, uN), en = dot(uEye, uN);
  for (int k = 0; k < 8; k++) {
    float t = (uSheet[k] - en) / dn;
    if (t <= 0.0) continue;
    vec3 h = uEye + d * t;
    vec2 q = vec2(dot(h, uE1), dot(h, uE2));
    float fp = t * uPix;
    // (a sheet the eye is about to pass through thins away first, rather than filling the picture as a fog)
    float D = sheetD(q, k, fp) * smoothstep(0.06, 0.55, t / uDist);
    float tau = 0.9 * D / max(abs(dn), 0.2), tr = exp(-tau);
    // its light: the faint starlight all around, and the young stars' near them (reflection, bluish)
    vec3 lit = vec3(0.60, 0.46, 0.34) * uAmb;   // (dust's brown, in the Galaxy's light)
    vec3 glow = vec3(0.0);
    for (int j = 0; j < 10; j++) {
      vec4 s = uStar[j];
      vec3 sp = s.x * uE1 + s.y * uE2 + uSheet[int(s.z)] * uN;
      float r2 = dot(h - sp, h - sp);
      lit += vec3(0.50, 0.66, 1.0) * s.w * 0.012 / (r2 + 0.004);
      if (int(s.z) == k) {
        vec3 v = sp - uEye;
        float dv = length(v), ang = acos(clamp(dot(d, v / dv), -1.0, 1.0)) / uPix;
        glow += vec3(1.0, 0.86, 0.72) * s.w * (exp(-0.5 * sq(ang / 0.9)) + 0.03 * exp(-ang / 5.0));
      }
    }
    // (the light the dust sends back comes from its outer layers: its densest parts darker than its thin ones)
    col = col * tr + lit * (1.0 - tr) * (0.15 + 0.85 * exp(-0.4 * tau)) + glow;
    T *= tr;
  }
  o = vec4(col * uGain * uW, mix(1.0, T, uW));
}`;

// ---- the newborn star seen from afar (au, its own axes: z its disk's axis): its envelope lit by the star, the disk, the wind, the
// star and the jet ----
// The envelope of the live model: Ulrich's infall (a point's streamline starts at mu0, from the cubic mu0^3 + (x - 1) mu0 - x mu = 0,
// x = r / r_c, by Newton's method from mu; r_c the disk's radius, 30 au, as the model has it), 560 au across, emptied where the wind
// holds it off: the engine's edge against the wind (its envelope's half share), mu = 0.8372 - 42.535 / (r + 37.69) and at least
// 0.0698 + 0.04284 ln(r / 2 au), at most 0.69293 (latitude 4 deg at 2 au, 10 at 25, 24 at 60, 32 at 100, 41 at 200, 43.9 beyond
// some 260; within a degree of it from 2 to 500 au), a bowl that opens outward. Its light as the engine lights it in the model look
// (looks/model.js, the envelope's lit light and its own glow; and the march, shaders.js): the star's, scattered by the small grains
// (phaseGas), falling as 1 / (1 + (r / 110 au)^2), shaded within 10 degrees of the disk's plane and dimmed by the envelope's own
// column toward the star (8 / r_c per au of it, in the model's density over its drawn ENV_RHO: here from the wall on, its density
// there, Ulrich's, as r^-1.5 behind it; mostly within a tenth of the engine's, a quarter at worst), so that the walls' inner skins
// glow. At the far view's exposure (8), 0.00675 was the lit coefficient for a gain of 60. Scale both parts of the envelope and
// the wind from that fit so the colours and brightness match the model as the live engine takes over.
// The wind's light, in the cavity near the star (the engine's falls as 1 / (1 + (r / 15 au)^1.5)); the disk's two lit faces about its
// dark edge (diskSeen); the star and the planets as the engine draws them from afar.
// The march's steps are even in the angle seen from the star (equiangular sampling), eased within 40 au of it, where the walls
// rather than the star's light want them; the walls' edge and the skin behind them, too sharp for a few dozen steps (they came out
// as rings), are taken as their means over two points in each step. (All set beside the engine's picture of the far view, row by
// row: a replay of the march here in numpy, its GPU picture within 0.35 levels of it; the engine's within a level on average.)
const envLit = MODEL_LOOK.env[0] * MODEL_LOOK.envGain, envSelf = MODEL_LOOK.env[2] * MODEL_LOOK.envGain;
export const PROTO_FS = HEAD + RAY + `
out vec4 o;
uniform float uPix, uGain;
uniform float uShort;  // the angle of the picture's shorter side (rad; the engine's star is sized by it)
uniform float uCss;    // radians a CSS pixel of the canvas (and its planets' points)
uniform float uJetT;   // the engine's clock (s, modulo 3600), at which its jet's knots are where they are
uniform vec4 uPlG[4];  // the engine's planets, where its clock puts them (au), and their light through the disk (0: none)
uniform float uRc;     // the disk's radius R_out (au; 30 by default)
uniform float uExp;    // the engine's exposure in its far view (8 by default)
uniform float uStarI;  // the star's point brightness reaching the eye (4.12 at 14 deg, 30 au)
uniform float uEnv;    // the envelope's share seen (1 by default)
uniform float uWindK;  // the wind's brightness times its share seen (1 by default)
uniform float uWindS;  // the wind's share seen for extinction (1 by default)
uniform float uDiskS;  // the disk's silhouette share (1 by default)
uniform float uSkinS;  // the lit surface's share (1 by default)
uniform vec2 uJet;     // x: the jet's strength (0.2 at exposure 8), y: lower lobe speed ratio (1, or 1/1.5 asymmetric)
uniform vec3 uEnvCol, uWindCol, uJetCol, uLitCol;   // (the last the lit faces', with the tint of the outer disk: render.js)
uniform sampler2D uEnvT;   // the live model's envelope and wind on (ln r, signed sqrt|mu|), x1000 per au
uniform sampler2D uFil;    // the clouds' filaments (CLOUD_BAKE_FS)
uniform float uHasEnv;     // 1 once uEnvT holds the live model's fields, 0 for the analytic fit
const float L_ENV0 = ${Math.log(1.5).toFixed(6)}, L_ENVS = ${Math.log(560 / 1.5).toFixed(6)};
const int N = 48;
float mu0Of(float x, float mu) {
  float m = clamp(mu, 0.05, 1.0);
  for (int i = 0; i < 6; i++) m -= (m * m * m + (x - 1.0) * m - x * mu) / max(3.0 * m * m + x - 1.0, 0.05);
  return clamp(m, max(abs(mu), 1e-4), 1.0);   // (not 0 on the plane: mu / mu0 there is 0)
}
// the small grains' phase (the engine's phaseGas: Henyey and Greenstein's, g 0.6, its forward peak softened)
float phaseGas(float c) { float p = 0.64 / pow(1.36 - 1.2 * c, 1.5) / 0.4096; return p / (1.0 + p / 3.0); }
// the live model's envelope and wind at p (per au): r lit envelope, g envelope soft extinction, b wind light, a wind extinction
vec4 envAt(vec3 p) {
  float r = clamp(length(p), 1.5, 560.0), mu = clamp(p.z / r, -1.0, 1.0);
  vec2 uv = vec2(clamp((log(r) - L_ENV0) / L_ENVS, 0.0, 1.0), 0.5 + 0.5 * sign(mu) * sqrt(abs(mu)));
  return texture(uEnvT, uv * (127.0 / 128.0) + (0.5 / 128.0)) * 1e-3;
}
// fallback analytic fit to the 30 au symmetric cavity before the live engine's fields are ready
vec2 cavLit(vec3 p, float kR) {
  float r = max(length(p) / max(kR, 0.1), 2.0), mu = abs(p.z) / max(length(p), 2.0);
  float me = min(max(0.8372 - 42.535 / (r + 37.69), 0.0698 + 0.04284 * log(r / 2.0)), 0.69293);
  float rw = mu < 0.69293 ? min(42.535 / max(0.8372 - mu, 1e-3) - 37.69, 2.0 * exp((mu - 0.0698) / 0.04284)) : 1e6;
  float qw = 100.0 / rw, rhow = qw * sqrt(qw) * 0.6223 / (1.0 + pow(33.8244 / rw, 1.8545)) * (1.0 + 3.0713 / (1.0 + sq(rw / 32.1712)));
  return vec2(smoothstep(-0.02, 0.02, mu - me), exp(-0.08764 * rhow * rw * max(1.0 - sqrt(rw / r), 0.0)));
}
// The flared disk as the eye sees it from the far view's elevation, along which it comes in: its upper face beyond the star and its
// lower one under the near side, lit, about the dark edge between them. q: au on the sky from the star, for a disk of 30 au. x its
// light, at the far view's exposure, per unit of uLitCol's; y its optical depth; z what its near side lets through of what stands in
// the upper face's bowl (a planet). Fitted to the engine's picture of the default model (within 0.03 of it in display values on
// average, and 0.013 in what it lets through). px: a pixel (au), which widens the thin bright crescent next to the star while the eye
// is far, so that it does not flicker between the picture's rows.
vec3 diskSeen(vec2 q, float px) {
  float x = abs(q.x), y = q.y, s = sqrt(sq(sq(x / 42.8)) + sq((y + 0.28) / 13.4)), t = sqrt(1.21 + 0.36 * px * px);
  float e = y - 1.27 - 0.0054 * x * x / (1.0 + x / 60.0), f = y + 12.8 - 0.0025 * x * x;
  float over = 1.0 / (1.0 + exp(min(-1.37 * e / t, 50.0)));
  float upper = over * (11.9 / t * exp(-pow(x / 17.9, 1.5) - max(e, 0.0) / t) + 0.386 / (1.0 + sq(sq(x / 30.1)) + pow(max(y, 0.0) / 11.4, 4.2)));
  float lower = 0.241 * exp(-sq(sq(x / 41.0))) / (1.0 + exp(min(f / 0.86, 50.0)) + sq(sq(max(-f, 0.0) / 10.5)));
  return vec3(upper + lower, exp(-5.79 * (s - 1.0)), over);
}
void main() {
  vec3 d = ray();
  vec3 col = vec3(0.0);
  float T = 1.0, kR = max(uRc, 1.0) / 30.0;
  // the ray's nearest point to the star, on the sky: along the axis as it is seen, and across it
  float b = dot(uEye, d);
  vec3 pc = uEye - d * b, ax = vec3(0.0, 0.0, 1.0) - d * d.z;
  ax /= max(length(ax), 1e-6);
  float pa = dot(pc, ax), pe = dot(pc, cross(d, ax));
  // the disk, met where the ray crosses its plane
  float tz = abs(d.z) > 1e-6 ? -uEye.z / d.z : -1.0;
  vec3 ds = diskSeen(vec2(pe, pa) / kR, uPix * length(uEye) / kR);
  float kd = exp(-uDiskS * ds.y);
  vec3 face = (uExp / 8.0) * uSkinS * ds.x * uLitCol;
  // the sphere of 560 au
  float e2 = dot(uEye, uEye), disc = b * b - e2 + 560.0 * 560.0;
  if (disc > 0.0) {
    float s = sqrt(disc), t0 = max(-b - s, 0.0), t1 = -b + s;
    float tc = -b, h = sqrt(max(e2 - b * b, 0.0) + 1600.0), f0 = atan((t0 - tc) / h), df = (atan((t1 - tc) / h) - f0) / float(N), ta = t0;
    for (int i = 0; i < N; i++) {
      float tb = tc + h * tan(f0 + float(i + 1) * df), dt = tb - ta;
      vec3 p = uEye + d * (tc + h * tan(f0 + (float(i) + 0.5) * df));
      float r = max(length(p), 2.0), ph = phaseGas(-dot(p, d) / r);
      if (tz >= ta && tz < tb) { col += T * face; T *= kd; }
      if (uHasEnv > 0.5) {
        vec4 em = 0.5 * (envAt(uEye + d * (ta + 0.25 * dt)) + envAt(uEye + d * (ta + 0.75 * dt)));
        float tauS = (em.a * uWindS + em.g * uEnv) * dt, tr = exp(-tauS), lv = tauS > 1e-3 ? (1.0 - tr) / tauS : 1.0 - 0.5 * tauS;
        col += T * dt * lv * uExp * ((em.r * ph + ${f(envSelf)} * em.g) * uEnv * uEnvCol + em.b * ph * uWindK * uWindCol);
        T *= tr;
      } else {
        float mu = abs(p.z) / r, x = r / max(uRc, 1.0), m0 = mu0Of(x, mu);
        float q = 100.0 / r, rq = sqrt(r / 15.0);
        float rho = sqrt(1.0 / kR) * q * sqrt(q) / sqrt(1.0 + mu / m0) / max(mu / m0 + 2.0 * m0 * m0 / x, 0.05) * (1.0 - smoothstep(364.0, 560.0, r));
        vec2 c1 = cavLit(uEye + d * (ta + 0.25 * dt), kR), c2 = cavLit(uEye + d * (ta + 0.75 * dt), kR);
        float cv = 0.5 * (c1.x + c2.x), env = 1.0 - cv, sk = 0.5 * ((1.0 - c1.x) * c1.y + (1.0 - c2.x) * c2.y);
        float zr = mu / sqrt(max(1.0 - mu * mu, 1e-6));
        float lit = smoothstep(0.13, 0.2, zr) * ph / (1.0 + sq(r / 110.0));
        float wind = ${f(0.2 * MODEL_LOOK.wind / 450)} * (1.0 + ${f(MODEL_LOOK.windSpread)} * (1.0 - mu * mu));
        col += T * dt * (uExp / 8.0) * (0.00675 / 60.0 * rho * (${f(envLit)} * sk * lit + ${f(envSelf)} * env) * uEnv * uEnvCol
                         + wind * cv * smoothstep(0.05, 0.15, zr) / (r * sqrt(r)) / (1.0 + r / 15.0 * rq) * uWindK * uWindCol);
        T *= exp(-1.4e-5 * rho * env * uEnv * dt);
      }
      ta = tb;
    }
  }
  // the planets, points of light from afar as the engine's march draws them, at its exposure in its far view
  float dPG = 26.0;
  vec3 cPG = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    if (uPlG[k].w <= 0.0) continue;
    vec3 v = uPlG[k].xyz - uEye;
    float dq = acos(clamp(dot(d, normalize(v)), -1.0, 1.0)) / uCss;
    if (dq > dPG) continue;
    dPG = dq;
    cPG = (2.2 * exp(-dq * dq / 1.4) + 0.16 * exp(-dq / 2.6)) * uPlG[k].w * vec3(1.0, 0.639, 0.0476);
  }
  col += uExp * cPG * mix(1.0, ds.z, uDiskS);
  // the core about it, 0.1 pc: a dark globule, a Plummer sphere's column along the ray (wider across the outflow than along it, and
  // not round), gone as the eye comes into it; and the star's light let out along the outflow's cavities, a faint fan either way
  float bb = length(pc), dist = length(uEye), phi = atan(pe, pa + 1e-3);
  float be = length(vec2(pa, pe / 1.4)) / (1.0 + 0.18 * sin(2.0 * phi + 1.0) + 0.12 * sin(3.0 * phi + 2.3) + 0.06 * sin(5.0 * phi + 0.4));
  be *= 1.0 + 1.1 * (textureLod(uFil, vec2(pe, pa) / 110000.0 + 0.3, max(log2(1024.0 * uPix * dist / 110000.0), 0.0) + 1.5).r - 0.35);
  float kc = exp(-3.0 * smoothstep(15000.0, 40000.0, dist) * 4000.0 / sqrt(4000.0 * 4000.0 + be * be) * (1.0 - smoothstep(10000.0, 20000.0, be)));
  float fan = smoothstep(cos(0.86), cos(0.36), abs(pa) / max(bb, 1e-3));
  col = col * kc + vec3(0.55, 0.47, 0.78) * 0.045 * smoothstep(6000.0, 30000.0, dist) * fan * pow(2000.0 / (bb + 300.0), 1.2) * exp(-bb / 12000.0);
  T *= kc;
  // the star, a point whatever the distance, as the engine's display adds it in the model look (shaders.js starArt, renderer.js
  // uStarArt; 40 times e^-tau of the starlight at the eye's latitude)
  float ang = atan(length(cross(d, uEye)), -dot(d, uEye));
  col += vec3(1.0, 0.87, 0.72) * uStarI * (0.0434 * exp(-0.5 * sq(ang / (0.0024 * uShort))) + 0.008 / pow(1.0 + sq(ang / (0.008 * uShort)), 1.5));
  // the jet, as the engine draws it in the model look (shaders.js jetEm and jetLight, integrated across): a cone about the axis
  // 520 au long, knots launched every 30 s and 7.2 s of the engine's clock
  vec3 w = cross(d, vec3(0.0, 0.0, 1.0));
  float wl = length(w);
  if (uJet.x > 0.0 && wl > 1e-5) {
    vec3 n2 = cross(d, w);
    float sd = dot(uEye, w / wl), zc = dot(uEye, n2) / n2.z, az = abs(zc);
    if (az > 0.05 && az < 520.0) {
      float low = zc < 0.0 ? uJet.y : 1.0, v = 4.39479 * low;
      float sp = uPix * length(uEye - vec3(0.0, 0.0, zc)), rj = min(0.07 + 0.15 * az, 0.25 + 0.034921 * az), s2 = 0.7225 * rj * rj;
      float tl = uJetT - az / v, u1 = fract(tl / 30.0) - 0.5, u2 = fract(tl / 7.2) - 0.5;
      float l1 = min(0.75 * rj / (v * 30.0), 0.0566), l2 = min(0.75 * rj / (v * 7.2), 0.0849);
      float kn = 2.4 * (3.0 * smoothstep(20.0, 80.0, az) * exp(-0.5 * u1 * u1 / (l1 * l1)) + 1.2 * smoothstep(3.0, 25.0, az) * exp(-0.5 * u2 * u2 / (l2 * l2)));
      float wh = s2 + sp * sp, wb = s2 / 10.0 + sp * sp, wc = s2 / 60.0 + sp * sp, wk = s2 / 24.0 + sp * sp, q = sd * sd;
      float cj = 2.5066283 * s2 / (wl * low) * (0.04 / sqrt(wh) * exp(-0.5 * q / wh) + 0.08 / sqrt(wb) * exp(-0.5 * q / wb) + 0.2 / sqrt(wc) * exp(-0.5 * q / wc) + kn / (12.0 * sqrt(wk)) * exp(-0.5 * q / wk));
      float jl = uJet.x * cj * pow(1.0 + sq(az / (0.3 * dist)), -1.5) / (rj * rj + 0.09) * smoothstep(0.05, 0.15, az) * (1.0 - smoothstep(442.0, 520.0, az));
      col += mix(uJetCol, vec3(1.0), 0.6 * smoothstep(0.03, 0.4, jl / uExp)) * jl * (zc * uEye.z < 0.0 ? kd : 1.0);
    }
  }
  o = vec4(col * uGain * uW, mix(1.0, T, uW));
}`;

// ---- the display: the floating-point picture to the screen ----
// From the Solar System on, the engine's own stretch (shaders.js showFS: the asinh of the luminance over 0.012, the hue kept,
// channels past white rolled off, gamma 2.2, the first of its tone curves, c - 0.5 c (1 - c)^2) and, with the newborn star, the
// whole of its finish's tone (TONED) and its deep gradient laid under, so that the last frames are shown as the live model shows
// its own; for the Earth, a filmic curve (Narkowicz's fit of ACES) that keeps its contrast.
export const SHOW_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uHdr;
uniform vec2 uDrawSize;
uniform float uCurve;        // 0 the filmic curve, 1 the engine's
uniform float uGrad;         // the engine's gradient's share, and its finish's tone's
uniform float uFade;         // the whole picture's share (a fade from black)
vec3 filmic(vec3 x) { return pow(clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2)); }
${TONED}
vec3 engineCurve(vec3 col) {
  float L = max(dot(col, LUM), 1e-7);
  col = pow(max(rollOff(col * (pow(asinh(L / 0.012) / 7.2, 2.2) / L)), 0.0), vec3(1.0 / 2.2));
  vec3 k = clamp(col, 0.0, 1.0);
  return mix(col - 0.5 * k * (1.0 - k) * (1.0 - k), toned(col, 0.5), uGrad);
}
void main() {
  // Sample only the current viewport, including the edge texel when upscaling.
  vec2 px = clamp(vUv * uDrawSize, vec2(0.5), uDrawSize - 0.5);
  vec3 c = texture(uHdr, px / vec2(textureSize(uHdr, 0))).rgb;
  c += uGrad * mix(vec3(0.0020, 0.0026, 0.0050), vec3(0.0040, 0.0056, 0.0130), smoothstep(-1.0, 1.0, vUv.y * 2.0 - 1.0));
  vec3 col = uCurve <= 0.0 ? filmic(c) : uCurve >= 1.0 ? engineCurve(c) : mix(filmic(c), engineCurve(c), uCurve);
  col *= uFade;
  col += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  o = vec4(col, 1.0);
}`;
