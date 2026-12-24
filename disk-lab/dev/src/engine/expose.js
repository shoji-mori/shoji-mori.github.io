// The automatic exposure while the picture moves, kept on the GPU. The rule is the engine's own (engine.js exposeRead, exposeStep): the
// same blocks measured, the same goal found from them, the same easing. But the page's reading of the blocks held it up: whichever way
// a browser is asked for what the GPU made, it waits until the GPU has done all it was sent before, 11 to 40 ms each time (Chrome on an
// M1 Max), eleven times a second while the view was turned. So while the picture moves the goal is found in a shader and the exposure
// eased there, in a target of one texel that the display pass reads (shaders.js uExposed), and the page takes both over once the view
// is at rest (ask, take). The gas line's automatic range, which its maps have in place of an exposure, goes the same way (co).

import { program, FULLSCREEN_VS, target, bindTex } from './gl.js';

const AIM_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;                            // ln of the exposure, and of its goal
uniform sampler2D uBlocks, uWas;       // the meter's blocks (shaders.js METER_FS: x, the light's log2 in 256 steps; y, 0 where not measured); o before
uniform vec3 uFrom;                    // the exposure and its goal to go on from in place of uWas's (z 1)
uniform vec3 uRule;                    // x: 1 to find the goal anew; y: ln of its bias; z: 1 where it may rise above 1
uniform float uEase;                   // the share of the way to the goal gone in this frame
float had[256], blocks = 0.0;          // the blocks measured, by the step of their light, and their number
float light(int i) { return exp2(float(i) / 255.0 * 28.0 - 22.0); }
float level(float l) { return asinh(l / 0.012) / 7.2; }
// whether the picture is too bright at the exposure e^ln: its mean display level over 0.46, or more than 2 % of it blown out
bool bright(float ln) {
  float m = 0.0, blown = 0.0, e = exp(ln);
  for (int i = 0; i < 256; i++) {
    if (had[i] == 0.0) continue;
    float v = level(light(i) * e);
    m += had[i] * v;
    if (v >= 1.0) blown += had[i];
  }
  return m > 0.46 * blocks || blown > 0.02 * blocks;
}
// the highest exposure between lo and hi (ln) at which it is not
float highest(float lo, float hi) {
  for (int i = 0; i < 14; i++) { float m = 0.5 * (lo + hi); if (bright(m)) hi = m; else lo = m; }
  return lo;
}
void main() {
  vec2 s = uFrom.z > 0.0 ? uFrom.xy : texelFetch(uWas, ivec2(0), 0).xy;
  if (uRule.x > 0.0) {
    for (int i = 0; i < 256; i++) had[i] = 0.0;
    // (top: the light of the brightest part, the highest mean of cells of 2 x 2 blocks)
    ivec2 n = textureSize(uBlocks, 0);
    float top = 0.0, most = 0.0;
    for (int y = 0; y < n.y; y += 2) for (int x = 0; x < n.x; x += 2) {
      float sum = 0.0, in4 = 0.0;
      for (int k = 0; k < 4; k++) {
        ivec2 q = ivec2(x + (k & 1), y + (k >> 1));
        if (q.x >= n.x || q.y >= n.y) continue;
        vec2 b = texelFetch(uBlocks, q, 0).xy;
        if (b.y <= 0.0) continue;
        int i = int(b.x * 255.0 + 0.5);
        had[i] += 1.0; blocks += 1.0; sum += light(i); in4 += 1.0; most = max(most, light(i));
      }
      if (in4 >= 2.0 && x + 1 < n.x && y + 1 < n.y) top = max(top, sum / in4);
    }
    if (top == 0.0) top = most;
    if (blocks > 0.0) {
      float ln = 0.0;
      if (bright(0.0)) { ln = log(0.01); if (!bright(ln)) ln = highest(ln, 0.0); }
      else if (uRule.z > 0.0 && level(top) < 0.6) { ln = min(log(0.4514 / top), log(8.0)); if (bright(ln)) ln = highest(0.0, ln); }
      ln += uRule.y;
      if (abs(ln - s.y) > 0.05) s.y = ln;
    }
  }
  s.x = abs(s.y - s.x) < 0.004 ? s.y : s.x + (s.y - s.x) * uEase;
  o = vec4(s, 0.0, 1.0);
}`;

// (the gas line's: engine.js coRead's rule, the base's range unless more than 2 % of the samples pass 0.930 of its top, then the one
// that 1 % do, up to 250 times it)
const RANGE_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;                            // ln of the range over the base's, and of its goal
uniform sampler2D uBlocks, uWas;       // the map at the meter's samples, four a texel (shaders.js CO_METER_FS); o before
uniform vec3 uFrom, uRule;             // (as the exposure's; uRule: x alone)
uniform float uEase;
float had[256];
float value(int i) { return exp2(float(i) / 255.0 * 16.0 - 8.0); }
void main() {
  vec2 s = uFrom.z > 0.0 ? uFrom.xy : texelFetch(uWas, ivec2(0), 0).xy;
  if (uRule.x > 0.0) {
    for (int i = 0; i < 256; i++) had[i] = 0.0;
    ivec2 n = textureSize(uBlocks, 0);
    for (int y = 0; y < n.y; y++) for (int x = 0; x < n.x; x++) {
      ivec4 v = ivec4(texelFetch(uBlocks, ivec2(x, y), 0) * 255.0 + 0.5);
      had[v.x] += 1.0; had[v.y] += 1.0; had[v.z] += 1.0; had[v.w] += 1.0;
    }
    float all = 4.0 * float(n.x * n.y), over = 0.0, ln = 0.0;
    for (int i = 255; i > 0; i--) { if (value(i) <= 0.930) break; over += had[i]; }
    if (over > 0.02 * all) {
      float past = had[255]; int i = 255;
      for (int k = 254; k > 0; k--) { if (past >= all - floor(0.99 * all)) break; i = k; past += had[k]; }
      ln = clamp(log(value(i) / 0.930), 0.0, log(250.0));
    }
    if (abs(exp(ln - s.y) - 1.0) >= 0.02) s.y = ln;
  }
  s.x = abs(s.y - s.x) < 0.004 ? s.y : s.x + (s.y - s.x) * uEase;
  o = vec4(s, 0.0, 1.0);
}`;

export class Exposure {
  constructor(gl) {
    this.gl = gl;
    this.p = program(gl, FULLSCREEN_VS, AIM_FS, 'exposure');
    this.range = program(gl, FULLSCREEN_VS, RANGE_FS, 'range');
    const spec = [{ internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT, filter: gl.NEAREST }];
    this.now = target(gl, 1, 1, spec); this.next = target(gl, 1, 1, spec);
    this.on = false;             // the exposure is this one, not the page's (renderer.js shadeUniforms)
    this.asked = null;           // { fence, buf }: on its way back to the page
  }
  get tex() { return this.now.tex[0].tex; }

  // One frame's step, drawn with the caller's vertex array bound: `from` { ln, goal }, the page's, as the picture begins to move (then
  // null); `blocks`, the meter's target where the goal is to be found anew, else null; ease, the share of the way to it gone now; co,
  // the gas line's range in place of the exposure
  step({ from, blocks, bias = 1, up = false, ease, co = false }) {
    const gl = this.gl, p = co ? this.range : this.p;
    this.drop();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.next.fbo);
    gl.viewport(0, 0, 1, 1);
    gl.useProgram(p.prog);
    bindTex(gl, 0, (blocks || this.now).tex[0].tex, p.u.uBlocks);
    bindTex(gl, 1, this.tex, p.u.uWas);
    gl.uniform3f(p.u.uFrom, from ? from.ln : 0, from ? from.goal : 0, from ? 1 : 0);
    gl.uniform3f(p.u.uRule, blocks ? 1 : 0, Math.log(bias), up ? 1 : 0);
    gl.uniform1f(p.u.uEase, ease);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    bindTex(gl, 0, null); bindTex(gl, 1, null);
    [this.now, this.next] = [this.next, this.now];
    this.on = true;
  }

  // the exposure and its goal asked back for the page, and taken once the GPU has done with them: { ln, goal }, or null before
  ask() {
    if (this.asked) return;
    const gl = this.gl, buf = gl.createBuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.now.fbo);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, 16, gl.STREAM_READ);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.asked = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), buf };
    gl.flush();
  }
  take() {
    const gl = this.gl, a = this.asked;
    if (!a || gl.getSyncParameter(a.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return null;
    const v = new Float32Array(4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, a.buf);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, v);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.drop();
    this.on = false;
    return { ln: v[0], goal: v[1] };
  }
  drop() {
    if (!this.asked) return;
    this.gl.deleteSync(this.asked.fence);
    this.gl.deleteBuffer(this.asked.buf);
    this.asked = null;
  }
}
