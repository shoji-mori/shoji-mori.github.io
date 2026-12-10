// Small WebGL2 helpers: programs, textures, render targets. No state is hidden here; the renderer owns the context.

export class GLError extends Error {}

function numbered(src) {
  return src.split('\n').map((l, i) => String(i + 1).padStart(4) + '  ' + l).join('\n');
}

function compile(gl, type, src, name) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) || '(no log)';
    gl.deleteShader(sh);
    // The lines the log names, with two lines of context: enough to find the mistake without the whole source.
    const hit = new Set();
    for (const m of log.matchAll(/ERROR:\s*\d+:(\d+)/g)) for (let k = -2; k <= 2; k++) hit.add(+m[1] + k);
    const ctx = numbered(src).split('\n').filter((_, i) => hit.has(i + 1)).join('\n');
    throw new GLError(`shader ${name} (${type === gl.VERTEX_SHADER ? 'vertex' : 'fragment'}):\n${log}\n${ctx}`);
  }
  return sh;
}

// A linked program with its uniform locations looked up once: p.u.<name>.
export function program(gl, vsSrc, fsSrc, name = 'program') {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSrc, name), fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc, name);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || '(no log)';
    gl.deleteProgram(prog);
    throw new GLError(`link ${name}: ${log}`);
  }
  const u = {};
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(prog, i);
    const base = info.name.replace(/\[0\]$/, '');
    u[base] = gl.getUniformLocation(prog, info.name);
  }
  return { prog, u, name };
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

// A render target with one or more colour attachments of the same size.
export function target(gl, w, h, specs) {
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  const tex = specs.map((s, i) => {
    const t = texture(gl, { w, h, ...s });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.tex, 0);
    return t;
  });
  gl.drawBuffers(specs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    freeTarget(gl, { fbo, tex });
    throw new GLError('framebuffer incomplete: 0x' + status.toString(16));
  }
  return { fbo, tex, w, h };
}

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
