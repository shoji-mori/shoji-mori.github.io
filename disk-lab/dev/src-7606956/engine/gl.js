// Small WebGL2 helpers: programs, textures, render targets. No state is hidden here; the renderer owns the context.

export class GLError extends Error {}

// What the browser says of a shader it could not make: the lines the log names, with two lines of context, enough to find the mistake
// without the whole source.
function said(gl, { sh, src, kind }, name) {
  const log = gl.getShaderInfoLog(sh) || '(no log)', hit = new Set();
  for (const m of log.matchAll(/ERROR:\s*\d+:(\d+)/g)) for (let k = -2; k <= 2; k++) hit.add(+m[1] + k);
  const ctx = src.split('\n').map((l, i) => String(i + 1).padStart(4) + '  ' + l).filter((_, i) => hit.has(i + 1)).join('\n');
  return `shader ${name} (${kind}):\n${log}\n${ctx}`;
}

// A program: { prog, u, name }. The browser is given it to make, which it does beside the page where it can
// (KHR_parallel_shader_compile), and those begun one after another together. Nothing waits here: a program is waited for, its mistakes
// told and its uniform locations looked up, once, as p.u.<name>, when it is first used, or before in made().
export function program(gl, vsSrc, fsSrc, name = 'program') {
  const prog = gl.createProgram(), parts = [['VERTEX_SHADER', vsSrc, 'vertex'], ['FRAGMENT_SHADER', fsSrc, 'fragment']].map(([type, src, kind]) => {
    const sh = gl.createShader(gl[type]);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
    return { sh, src, kind };
  });
  gl.linkProgram(prog);
  let u = null;
  return { prog, name, get ready() { return !!u; }, get u() { return u || (u = uniforms(gl, prog, parts, name)); } };
}
function uniforms(gl, prog, parts, name) {
  const good = gl.getProgramParameter(prog, gl.LINK_STATUS), bad = good ? [] : parts.filter((p) => !gl.getShaderParameter(p.sh, gl.COMPILE_STATUS));
  const why = good ? '' : bad.map((p) => said(gl, p, name)).join('\n') || `link ${name}: ${gl.getProgramInfoLog(prog) || '(no log)'}`;
  for (const { sh } of parts) gl.deleteShader(sh);
  if (!good) { gl.deleteProgram(prog); throw new GLError(why); }
  const u = {}, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(prog, i);
    u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name);
  }
  return u;
}
// The programs waited for without holding the page up, where the browser can say that they are done (not asked again of those waited
// for before: it answers only when the GPU has done all that it was sent, a new model's tables among it)
export async function made(gl, list) {
  list = list.filter((p) => !p.ready);
  if (!list.length) return;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  while (par && !gl.isContextLost() && !list.every((p) => gl.getProgramParameter(p.prog, par.COMPLETION_STATUS_KHR))) await new Promise((ok) => setTimeout(ok, 8));
  for (const p of list) p.u;
}

// One triangle that covers the screen; the vertex shader makes it from gl_VertexID, so no buffer is needed.
export const FULLSCREEN_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export function texture(gl, { w, h, internal, format, type, data = null, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, wrapS, wrapT }) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS ?? wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT ?? wrap);
  return { tex: t, w, h, internal, format, type };
}

export function updateTexture(gl, t, data) {
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, t.w, t.h, t.format, t.type, data);
}

// A render target with one or more colour attachments of the same size. Whether the browser can draw into it is asked once for each
// set of formats (drawable: before the first pictures), and for a size over ASK pixels, which a saved picture alone may have and which
// may not fit into its memory: the answer comes when the GPU has done all it was sent before, up to 0.3 s in the first pictures, and
// some 10 to 25 ms where a target follows the size of a picture that moves.
const known = new WeakMap(), ASK = 5e6;
export function target(gl, w, h, specs) {
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  const tex = specs.map((s, i) => {
    const t = texture(gl, { w, h, ...s });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.tex, 0);
    return t;
  });
  gl.drawBuffers(specs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  const key = specs.map((s) => s.internal).join(), sets = known.get(gl) || new Set();
  known.set(gl, sets);
  const status = sets.has(key) && w * h <= ASK ? gl.FRAMEBUFFER_COMPLETE : gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    freeTarget(gl, { fbo, tex });
    throw new GLError('framebuffer incomplete: 0x' + status.toString(16));
  }
  sets.add(key);
  return { fbo, tex, w, h };
}
// whether sets of formats can be drawn into, asked of targets of one texel (an error where not)
export function drawable(gl, sets) { for (const specs of sets) freeTarget(gl, target(gl, 1, 1, specs)); }

export function freeTarget(gl, t) {
  if (!t) return;
  for (const x of t.tex) gl.deleteTexture(x.tex);
  gl.deleteFramebuffer(t.fbo);
}

export function bindTex(gl, unit, tex, loc) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (loc) gl.uniform1i(loc, unit);
}
