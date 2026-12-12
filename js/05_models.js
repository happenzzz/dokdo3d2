"use strict";
/* ===== 05 models: procedural mesh builder ===== */
const COL = {};
const col = h => COL[h] || (COL[h] = srgb(h));
function rotP(p, yaw, pitch, roll) {
  let [x, y, z] = p, c = Math.cos(roll), s = Math.sin(roll);
  [y, z] = [c * y - s * z, s * y + c * z];
  c = Math.cos(pitch); s = Math.sin(pitch); [x, y] = [c * x - s * y, s * x + c * y];
  c = Math.cos(yaw); s = Math.sin(yaw); [x, z] = [c * x + s * z, -s * x + c * z];
  return [x, y, z];
}
class MB {
  constructor() { this.P = []; this.N = []; this.C = []; this.E = []; this.I = []; this.at(); }
  at(o = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, s = 1) { this.T = { o, yaw, pitch, roll, s: Array.isArray(s) ? s : [s, s, s] }; return this; }
  vert(p, n, c, ao = 1, w = 0, t = 0, u = 0, v = 0) {
    const T = this.T, q = rotP([p[0] * T.s[0], p[1] * T.s[1], p[2] * T.s[2]], T.yaw, T.pitch, T.roll);
    const m = V3.norm(rotP([n[0] / T.s[0], n[1] / T.s[1], n[2] / T.s[2]], T.yaw, T.pitch, T.roll));
    this.P.push(q[0] + T.o[0], q[1] + T.o[1], q[2] + T.o[2]); this.N.push(m[0], m[1], m[2]); this.C.push(c[0], c[1], c[2], ao); this.E.push(w, t, u, v);
    return this.P.length / 3 - 1;
  }
  tri(a, b, c) { this.I.push(a, b, c); }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  /* rings along x: [{x, ry, rz, y}] ; colFn(t, ang) ; wFn(t) */
  lathe(rings, seg, colFn, wFn = () => 0, capEnds = true) {
    const base = this.P.length / 3, R = rings.length;
    for (let i = 0; i < R; i++) {
      const r = rings[i], t = i / (R - 1), pr = rings[Math.max(i - 1, 0)], nx = rings[Math.min(i + 1, R - 1)];
      const dr = ((nx.ry + nx.rz) - (pr.ry + pr.rz)) * 0.5, dx = (nx.x - pr.x) || 1e-3;
      for (let k = 0; k <= seg; k++) {
        const a = k / seg * TAU, cy = Math.cos(a), sz = Math.sin(a);
        const n = V3.norm([-dr / dx, cy / Math.max(r.ry, 1e-3) * Math.max(r.ry, r.rz), sz / Math.max(r.rz, 1e-3) * Math.max(r.ry, r.rz)]);
        this.vert([r.x, (r.y || 0) + cy * r.ry, sz * r.rz], n, colFn(t, a, cy, sz), 1, wFn(t));
      }
    }
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < seg; k++) {
      const a = base + i * (seg + 1) + k, b = a + seg + 1; this.quad(a, a + 1, b + 1, b);
    }
    if (capEnds) for (const [i, sgn] of [[0, -1], [R - 1, 1]]) {
      const r = rings[i]; if (r.ry < 1e-3 && r.rz < 1e-3) continue;
      const c = this.vert([r.x, r.y || 0, 0], [sgn, 0, 0], colFn(i / (R - 1), 0, 1, 0), 1, wFn(i / (R - 1)));
      for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k; if (sgn > 0) this.tri(c, a + 1, a); else this.tri(c, a, a + 1); }
    }
    return this;
  }
  ellipsoid(c, r, colr, seg = 10, w = 0, ao = 1) {
    const base = this.P.length / 3, rings = Math.max(4, seg >> 1);
    for (let i = 0; i <= rings; i++) {
      const th = i / rings * Math.PI, st = Math.sin(th), ct = Math.cos(th);
      for (let k = 0; k <= seg; k++) {
        const ph = k / seg * TAU, n = [st * Math.cos(ph), ct, st * Math.sin(ph)];
        const cc = typeof colr === 'function' ? colr(n) : colr;
        this.vert([c[0] + n[0] * r[0], c[1] + n[1] * r[1], c[2] + n[2] * r[2]], V3.norm([n[0] / r[0], n[1] / r[1], n[2] / r[2]]), cc, ao * (0.75 + 0.25 * (n[1] * 0.5 + 0.5)), typeof w === 'function' ? w(n) : w);
      }
    }
    for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + seg + 1; this.quad(a, a + 1, b + 1, b); }
    return this;
  }
  box(c, s, colr, w = 0, ao = 1) {
    const F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    for (const [n, u, v] of F) {
      const idx = [];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [0, 1, 2].map(k => c[k] + (n[k] + u[k] * a + v[k] * b) * s[k] / 2);
        idx.push(this.vert(p, n, typeof colr === 'function' ? colr(n) : colr, ao * (n[1] < 0 ? 0.6 : n[1] > 0 ? 1 : 0.85), w));
      }
      this.quad(idx[0], idx[1], idx[2], idx[3]);
    }
    return this;
  }
  cyl(a, b, r1, r2, colr, seg = 10, caps = true, wFn = () => 0) {
    const ax = V3.sub(b, a), L = V3.len(ax), d = V3.norm(ax);
    const t1 = Math.abs(d[1]) < 0.9 ? V3.norm(V3.cross(d, [0, 1, 0])) : V3.norm(V3.cross(d, [1, 0, 0])), t2 = V3.cross(d, t1);
    const base = this.P.length / 3, slope = (r1 - r2) / L;
    for (let e = 0; e < 2; e++) for (let k = 0; k <= seg; k++) {
      const an = k / seg * TAU, rr = e ? r2 : r1, dir = V3.add(V3.mul(t1, Math.cos(an)), V3.mul(t2, Math.sin(an)));
      const p = V3.add(e ? b : a, V3.mul(dir, rr));
      this.vert(p, V3.norm(V3.add(dir, V3.mul(d, slope))), typeof colr === 'function' ? colr(e, an) : colr, 1, wFn(e));
    }
    for (let k = 0; k < seg; k++) { const i = base + k; this.quad(i, i + 1, i + seg + 2, i + seg + 1); }
    if (caps) for (let e = 0; e < 2; e++) {
      const rr = e ? r2 : r1; if (rr < 1e-3) continue;
      const c = this.vert(e ? b : a, e ? d : V3.mul(d, -1), typeof colr === 'function' ? colr(e, 0) : colr, 1, wFn(e));
      for (let k = 0; k < seg; k++) { const i = base + e * (seg + 1) + k; if (e) this.tri(c, i, i + 1); else this.tri(c, i + 1, i); }
    }
    return this;
  }
  /* flat polygon (fan) visible from both sides */
  poly(pts, colr, wFn = () => 0, uvs) {
    const n = V3.norm(V3.cross(V3.sub(pts[1], pts[0]), V3.sub(pts[2], pts[0])));
    for (const sg of [1, -1]) {
      const b = this.P.length / 3;
      pts.forEach((p, i) => this.vert(p, V3.mul(n, sg), colr, 1, wFn(p), uvs ? 1 : 0, uvs ? uvs[i][0] : 0, uvs ? uvs[i][1] : 0));
      for (let i = 1; i < pts.length - 1; i++) { if (sg > 0) this.tri(b, b + i, b + i + 1); else this.tri(b, b + i + 1, b + i); }
    }
    return this;
  }
  /* textured quad grid (for flags/signs) in local xy plane, facing +z */
  panel(w, h, nx, ny, uv0, uv1, colr, wFn, both = true, z = 0) {
    for (const sg of both ? [1, -1] : [1]) {
      const b = this.P.length / 3;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny;
        this.vert([u * w, h - v * h, z * sg], [0, 0, sg], colr, 1, wFn ? wFn(u, v) : 0, 1, lerp(uv0[0], uv1[0], sg > 0 ? u : u), lerp(uv0[1], uv1[1], v));
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = b + j * (nx + 1) + i, c = a + nx + 1;
        if (sg > 0) this.quad(a, c, c + 1, a + 1); else this.quad(a, a + 1, c + 1, c);
      }
    }
    return this;
  }
  build() {
    return { pos: new Float32Array(this.P), nrm: new Float32Array(this.N), col: new Float32Array(this.C), ext: new Float32Array(this.E), idx: new Uint32Array(this.I) };
  }
}

/* upload a mesh + an instance buffer */
function meshGL(m) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  GLX.buffer(m.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  GLX.buffer(m.nrm); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  GLX.buffer(m.col); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, m.col instanceof Uint8Array ? gl.UNSIGNED_BYTE : gl.FLOAT, m.col instanceof Uint8Array, 0, 0);
  if (m.ext) { GLX.buffer(m.ext); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); }
  else { gl.disableVertexAttribArray(3); gl.vertexAttrib4f(3, 0, 0, 0, 0); }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
  for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(4 + k, 1); }
  const big = m.pos.length / 3 > 65535, idx = big ? m.idx : new Uint16Array(m.idx);
  GLX.buffer(idx, gl.ELEMENT_ARRAY_BUFFER);
  gl.bindVertexArray(null);
  return { vao, ib, cap: 0, count: m.idx.length, itype: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, inst: new Float32Array(0), n: 0 };
}

/* ---------------- creatures ---------------- */
const up = [0, 1, 0];
function fishMesh(o) {
  const mb = new MB(), L = o.len, Hh = o.h, Wd = o.w, rings = [], R = 14;
  for (let i = 0; i < R; i++) {
    const t = i / (R - 1), s = Math.pow(Math.sin(Math.PI * (0.1 + 0.86 * t)), 0.8);
    const hump = o.hump ? Math.exp(-Math.pow((t - 0.8) / 0.09, 2)) * o.hump : 0;
    rings.push({ x: -L / 2 + t * L, ry: Hh / 2 * s + hump * 0.5, rz: Wd / 2 * s, y: hump * 0.5 });
  }
  const wf = t => Math.pow(1 - t, 1.6);
  mb.lathe(rings, 12, (t, a, cy) => o.color(t, cy, a), wf);
  const tx = -L / 2, tc = o.fin || o.color(0.05, 0.3, 0);
  mb.poly([[tx + L * 0.02, 0, 0], [tx - L * 0.2, Hh * 0.46, 0], [tx - L * 0.13, 0, 0], [tx - L * 0.2, -Hh * 0.46, 0]], tc, () => 1.15);
  mb.poly([[-L * 0.25, Hh * 0.38, 0], [L * 0.02, Hh * 0.62 + (o.hump || 0) * 0.3, 0], [L * 0.2, Hh * 0.42, 0]], o.dorsal || tc, p => wf((p[0] + L / 2) / L));
  mb.poly([[-L * 0.15, -Hh * 0.36, 0], [-L * 0.02, -Hh * 0.55, 0], [L * 0.05, -Hh * 0.35, 0]], tc, p => wf((p[0] + L / 2) / L));
  for (const s of [1, -1]) {
    mb.poly([[L * 0.2, -Hh * 0.05, s * Wd * 0.4], [L * 0.05, -Hh * 0.18, s * Wd * 0.95], [L * 0.1, -Hh * 0.25, s * Wd * 0.45]], tc, () => 0.3);
    mb.ellipsoid([L * 0.36, Hh * 0.07, s * Wd * 0.33], [Hh * 0.075, Hh * 0.075, Hh * 0.04], col('#101010'), 8, 0.1);
    mb.ellipsoid([L * 0.37, Hh * 0.075, s * Wd * 0.36], [Hh * 0.03, Hh * 0.03, Hh * 0.02], col('#e8e8d8'), 6, 0.1);
  }
  return mb.build();
}
const FISH = {
  damsel: () => fishMesh({ len: 0.34, h: 0.15, w: 0.06, color: (t, cy) => { let c = V3.lerp(col('#3d4a4c'), col('#1e2426'), cy * 0.5 + 0.5); if (t < 0.15) c = V3.lerp(c, col('#d8dcd0'), smooth(0.15, 0.05, t)); return c; } }),
  blue: () => fishMesh({ len: 0.26, h: 0.12, w: 0.05, color: (t, cy) => V3.lerp(col('#f0c020'), col('#1f5fe0'), smooth(-0.6, 0.2, cy) * (t < 0.12 ? 0.3 : 1)), fin: col('#e8b818') }),
  hump: () => fishMesh({ len: 1.0, h: 0.38, w: 0.16, hump: 0.2, color: (t, cy) => { let c = V3.lerp(col('#e2a58f'), col('#8a3a4a'), smooth(-0.5, 0.6, cy)); if (t > 0.75) c = V3.lerp(c, col('#b85a60'), 0.5); return c; }, fin: col('#6a2a3a') }),
  stone: () => fishMesh({ len: 0.6, h: 0.3, w: 0.1, color: (t, cy) => { const band = Math.sin(t * 7 * Math.PI) > 0.2 && t > 0.12 && t < 0.92; return V3.mul(band ? col('#1c1c1e') : col('#c9c6b4'), 0.85 + 0.15 * cy); }, fin: col('#222226') })
};
function squidMesh() {
  const mb = new MB(), rings = [];
  for (let i = 0; i < 12; i++) { const t = i / 11, r = 0.075 * Math.pow(Math.sin(Math.PI * (0.02 + 0.6 * t)), 0.9); rings.push({ x: -0.3 + t * 0.4, ry: r, rz: r }); }
  mb.lathe(rings, 12, (t, a, cy) => V3.lerp(col('#f2d8cc'), col('#b8563f'), smooth(-0.3, 0.8, cy) * (0.7 + 0.3 * Math.sin(t * 30))), () => 0);
  for (const s of [1, -1]) mb.poly([[-0.3, 0, 0], [-0.22, 0, s * 0.12], [-0.12, 0, 0]], col('#e0b0a0'));
  mb.ellipsoid([0.12, 0, 0], [0.05, 0.05, 0.055], col('#e8c8bc'), 10);
  for (const s of [1, -1]) mb.ellipsoid([0.13, 0.01, s * 0.045], [0.018, 0.02, 0.01], col('#101218'), 6);
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * TAU, dy = Math.cos(a) * 0.028, dz = Math.sin(a) * 0.028, len = k < 2 ? 0.32 : 0.2;
    mb.cyl([0.15, dy, dz], [0.15 + len, dy * 1.6, dz * 1.6], 0.011, 0.003, col('#e6b8a8'), 5, false, e => e ? 1 : 0.1);
  }
  return mb.build();
}
function shrimpMesh() {
  const mb = new MB(), segs = 9;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1), a = -0.2 + t * 1.9, R = 0.1, x = Math.cos(a) * R * 1.4 - 0.05, y = Math.sin(a) * R * 0.6 + 0.06, r = 0.028 * (1 - t * 0.55);
    mb.ellipsoid([x, y, 0], [0.026, r, r * 0.9], n => V3.lerp(col('#d93a2a'), col('#f4e6dc'), (i % 2) * 0.35 + smooth(0.5, 1, n[1]) * 0.25), 8);
  }
  mb.ellipsoid([0.12, 0.05, 0], [0.05, 0.035, 0.03], col('#cc3322'), 8);
  mb.poly([[-0.14, 0.02, 0], [-0.2, 0.0, 0.05], [-0.2, 0.0, -0.05]], col('#e05a44'));
  for (const s of [1, -1]) {
    mb.cyl([0.16, 0.06, s * 0.01], [0.42, 0.14, s * 0.08], 0.003, 0.0015, col('#e8a090'), 4, false, e => e ? 1 : 0);
    mb.ellipsoid([0.155, 0.075, s * 0.02], [0.008, 0.008, 0.008], col('#111'), 5);
    for (let k = 0; k < 4; k++) mb.cyl([0.06 - k * 0.04, 0.03, s * 0.015], [0.08 - k * 0.04, -0.02, s * 0.05], 0.004, 0.002, col('#e07060'), 4, false);
  }
  return mb.build();
}
function urchinMesh() {
  const mb = new MB(); mb.ellipsoid([0, 0.05, 0], [0.07, 0.055, 0.07], col('#2a1426'), 10);
  const r = makeRand(5);
  for (let k = 0; k < 70; k++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); const d = [s * Math.cos(a), Math.abs(u) * 0.9 + 0.1, s * Math.sin(a)]; const n = V3.norm(d); mb.cyl(V3.add([0, 0.05, 0], V3.mul(n, 0.05)), V3.add([0, 0.05, 0], V3.mul(n, 0.17 + r() * 0.05)), 0.006, 0.0008, col('#3a1a34'), 3, false); }
  return mb.build();
}
function starMesh() {
  const mb = new MB(); mb.ellipsoid([0, 0.015, 0], [0.04, 0.02, 0.04], col('#e2582c'), 10);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; mb.cyl([Math.cos(a) * 0.02, 0.015, Math.sin(a) * 0.02], [Math.cos(a) * 0.15, 0.01, Math.sin(a) * 0.15], 0.03, 0.008, (e) => e ? col('#f07a3a') : col('#d9462a'), 6, true); }
  return mb.build();
}
function abaloneMesh() {
  const mb = new MB(); mb.ellipsoid([0, 0.02, 0], [0.11, 0.035, 0.075], n => V3.lerp(col('#5a4a36'), col('#7a8a5a'), smooth(0, 1, n[1]) * 0.5), 12);
  for (let k = 0; k < 5; k++) mb.ellipsoid([0.06 - k * 0.025, 0.045, 0.045], [0.008, 0.006, 0.008], col('#2a2418'), 5);
  mb.ellipsoid([0, 0.0, 0], [0.1, 0.015, 0.065], col('#c8b070'), 10);
  return mb.build();
}
function conchMesh() {
  const mb = new MB();
  for (let k = 0; k < 6; k++) { const y = k * 0.03, r = 0.07 * (1 - k / 6) + 0.01; mb.ellipsoid([0, y + 0.03, 0], [r, 0.03, r], n => V3.lerp(col('#6a5a44'), col('#a08a64'), k / 6 + n[1] * 0.1), 10); if (k < 4) for (let s = 0; s < 6; s++) { const a = s / 6 * TAU + k; mb.cyl([Math.cos(a) * r * 0.8, y + 0.04, Math.sin(a) * r * 0.8], [Math.cos(a) * (r + 0.03), y + 0.06, Math.sin(a) * (r + 0.03)], 0.008, 0.001, col('#8a7050'), 3, false); } }
  return mb.build();
}
function cucumberMesh() {
  const mb = new MB(), rings = [];
  for (let i = 0; i < 12; i++) { const t = i / 11, r = 0.045 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * t)), 0.6); rings.push({ x: -0.15 + t * 0.3, ry: r * 0.8, rz: r, y: r * 0.8 }); }
  mb.lathe(rings, 10, (t, a, cy) => V3.mul(col('#3a2a20'), 0.7 + 0.3 * cy), () => 0);
  const r = makeRand(8); for (let k = 0; k < 16; k++) { const x = -0.12 + r() * 0.24, a = r() * Math.PI; mb.cyl([x, 0.036 + Math.sin(a) * 0.03, Math.cos(a) * 0.035], [x, 0.036 + Math.sin(a) * 0.055, Math.cos(a) * 0.05], 0.009, 0.002, col('#4a3424'), 4, false); }
  return mb.build();
}
function musselMesh() {
  const mb = new MB();
  for (const s of [1, -1]) mb.at([0, 0, 0], 0, 0, s * 0.35).ellipsoid([0, 0.02, s * 0.012], [0.06, 0.02, 0.022], n => V3.lerp(col('#101626'), col('#2a3448'), n[1] * 0.5 + 0.5), 8);
  return mb.build();
}
function kelpMesh(tall) {
  const mb = new MB(), r = makeRand(tall ? 3 : 11), H = tall ? 4.2 : 2.6;
  mb.cyl([0, 0, 0], [0, H * 0.35, 0], 0.035, 0.02, col('#4a3a16'), 6, false, e => e ? 0.35 : 0);
  for (let k = 0; k < (tall ? 9 : 7); k++) {
    const a = r() * TAU, len = H * (0.55 + r() * 0.45), w = tall ? 0.16 : 0.22, y0 = H * 0.3 + r() * 0.1, dx = Math.cos(a), dz = Math.sin(a);
    const pts = [], segs = 6;
    for (let s = 0; s <= segs; s++) { const t = s / segs, y = y0 + t * len, off = t * 0.35, ww = w * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08)); pts.push([[dx * off - dz * ww, y, dz * off + dx * ww], [dx * off + dz * ww, y, dz * off - dx * ww]]); }
    for (let s = 0; s < segs; s++) {
      const c = V3.lerp(col(tall ? '#5a4a14' : '#6b5a1e'), col('#8a7a2a'), s / segs);
      mb.poly([pts[s][0], pts[s][1], pts[s + 1][1], pts[s + 1][0]], c, p => clamp(p[1] / (H * 1.1), 0, 1));
    }
  }
  return mb.build();
}
function tunicateMesh() {
  const mb = new MB();
  mb.cyl([0, 0, 0], [0.02, 0.22, 0], 0.045, 0.035, col('#e6eef0'), 12, false);
  mb.ellipsoid([0.02, 0.22, 0], [0.036, 0.02, 0.036], col('#f4f8f8'), 10);
  mb.cyl([0.02, 0.2, 0], [0.05, 0.3, 0.01], 0.014, 0.012, col('#fff4c0'), 8, false);
  mb.cyl([0.01, 0.12, 0], [-0.04, 0.2, 0.0], 0.012, 0.01, col('#fff4c0'), 8, false);
  return mb.build();
}
function hydrateMesh() {
  const mb = new MB(), r = makeRand(21);
  for (let k = 0; k < 9; k++) { const a = r() * TAU, d = r() * 1.2; mb.ellipsoid([Math.cos(a) * d, 0.2 + r() * 0.3, Math.sin(a) * d], [0.35 + r() * 0.35, 0.25 + r() * 0.3, 0.3 + r() * 0.3], n => V3.lerp(col('#cfe6ee'), col('#ffffff'), n[1] * 0.5 + 0.5), 6); }
  return mb.build();
}
function gullMesh(sit) {
  const mb = new MB(), white = col('#f4f4f0'), grey = col('#8e98a2'), black = col('#16181c'), yellow = col('#e8c030');
  mb.ellipsoid([0, 0, 0], [0.26, 0.09, 0.085], n => V3.lerp(white, V3.mul(white, 0.8), n[1] < 0 ? 0 : 0), 10);
  mb.ellipsoid([0.23, 0.07, 0], [0.075, 0.065, 0.058], white, 10);
  mb.cyl([0.29, 0.065, 0], [0.37, 0.055, 0], 0.017, 0.006, c => yellow, 6, true);
  mb.ellipsoid([0.355, 0.055, 0], [0.012, 0.012, 0.011], col('#c02020'), 5);
  for (const s of [1, -1]) mb.ellipsoid([0.255, 0.09, s * 0.042], [0.011, 0.011, 0.008], black, 5);
  mb.poly([[-0.2, 0.01, 0.045], [-0.34, 0.015, 0.07], [-0.34, 0.015, -0.07], [-0.2, 0.01, -0.045]], white);
  mb.poly([[-0.31, 0.015, 0.065], [-0.37, 0.016, 0.07], [-0.37, 0.016, -0.07], [-0.31, 0.015, -0.065]], black);
  if (!sit) {
    for (const s of [1, -1]) {
      mb.poly([[0.1, 0.03, s * 0.06], [0.04, 0.04, s * 0.42], [-0.08, 0.035, s * 0.4], [-0.1, 0.03, s * 0.06]], grey, p => Math.abs(p[2]) / 0.8 * Math.sign(p[2]));
      mb.poly([[0.04, 0.04, s * 0.42], [-0.02, 0.045, s * 0.78], [-0.08, 0.035, s * 0.4]], black, p => Math.abs(p[2]) / 0.8 * Math.sign(p[2]));
    }
  } else {
    for (const s of [1, -1]) mb.at([0, 0, 0], 0, 0, 0).ellipsoid([-0.04, 0.035, s * 0.07], [0.25, 0.05, 0.03], n => n[0] < -0.6 ? black : grey, 8);
    for (const s of [1, -1]) mb.cyl([0.02, -0.07, s * 0.035], [0.02, -0.2, s * 0.035], 0.012, 0.01, yellow, 5, false);
  }
  return mb.build();
}
function petrelMesh() {
  const mb = new MB(), dark = col('#2e2620'), wing = col('#3a302a');
  mb.ellipsoid([0, 0, 0], [0.12, 0.045, 0.045], dark, 8); mb.ellipsoid([0.1, 0.03, 0], [0.04, 0.036, 0.032], dark, 8);
  mb.cyl([0.13, 0.03, 0], [0.17, 0.025, 0], 0.01, 0.004, col('#111'), 5);
  mb.poly([[-0.1, 0.005, 0.02], [-0.2, 0.01, 0.06], [-0.16, 0.01, 0], [-0.2, 0.01, -0.06], [-0.1, 0.005, -0.02]], dark);
  for (const s of [1, -1]) mb.poly([[0.05, 0.02, s * 0.03], [0.0, 0.03, s * 0.25], [-0.06, 0.03, s * 0.32], [-0.05, 0.02, s * 0.03]], wing, p => Math.abs(p[2]) / 0.34 * Math.sign(p[2]));
  return mb.build();
}
function egretMesh() {
  const mb = new MB(), white = col('#f6f6f2'), buff = col('#e0a050');
  mb.ellipsoid([0, 0.5, 0], [0.19, 0.11, 0.1], n => n[1] > 0.5 ? V3.lerp(white, buff, 0.4) : white, 10);
  mb.cyl([0.13, 0.55, 0], [0.18, 0.72, 0], 0.045, 0.035, buff, 8);
  mb.ellipsoid([0.2, 0.75, 0], [0.06, 0.05, 0.045], buff, 8);
  mb.cyl([0.25, 0.75, 0], [0.35, 0.735, 0], 0.016, 0.004, col('#f0c030'), 5);
  for (const s of [1, -1]) { mb.ellipsoid([0.235, 0.77, s * 0.035], [0.009, 0.009, 0.006], col('#111'), 5); mb.cyl([0, 0.42, s * 0.04], [0.01, 0.0, s * 0.05], 0.012, 0.01, col('#3a3020'), 5, false); }
  mb.poly([[-0.15, 0.5, 0.05], [-0.28, 0.46, 0], [-0.15, 0.5, -0.05]], white);
  return mb.build();
}
function sealionMesh(beret) {
  const mb = new MB(), rings = [], c1 = col('#5a4a3e'), c2 = col('#8a7462');
  const prof = [[0, 0.04], [0.1, 0.18], [0.3, 0.3], [0.5, 0.33], [0.68, 0.27], [0.8, 0.17], [0.88, 0.15], [0.95, 0.12], [1, 0.03]];
  for (const [t, r] of prof) rings.push({ x: -1.1 + t * 2.2, ry: r * 0.9, rz: r, y: t > 0.8 ? (t - 0.8) * 0.8 : 0 });
  mb.lathe(rings, 12, (t, a, cy) => V3.lerp(c2, c1, smooth(-0.4, 0.5, cy)), t => Math.pow(1 - t, 1.3));
  for (const s of [1, -1]) {
    mb.poly([[0.35, -0.15, s * 0.22], [0.15, -0.32, s * 0.55], [0.05, -0.3, s * 0.4], [0.15, -0.15, s * 0.2]], c1, () => 0.2);
    mb.poly([[-0.95, 0, s * 0.03], [-1.35, 0, s * 0.28], [-1.25, 0, s * 0.02]], c1, () => 1);
    mb.ellipsoid([1.0, 0.2, s * 0.07], [0.022, 0.022, 0.014], col('#080808'), 6);
  }
  mb.ellipsoid([1.08, 0.13, 0], [0.04, 0.03, 0.035], col('#1a1210'), 6);
  if (beret === true) {
    mb.ellipsoid([0.97, 0.3, 0], [0.2, 0.075, 0.21], col('#23408e'), 12);
    mb.ellipsoid([0.97, 0.38, 0], [0.035, 0.03, 0.035], col('#23408e'), 6);
    mb.ellipsoid([1.02, 0.33, 0.14], [0.05, 0.035, 0.02], col('#f2e7cf'), 6);
    mb.poly([[0.86, 0.13, -0.16], [0.86, 0.13, 0.16], [0.78, 0.0, 0]], col('#2c55b8'));
  }
  return mb.build();
}
/* ---------------- plants ---------------- */
function flowerMesh(petal, center, leaf, n, petals, petalLen) {
  const mb = new MB(), r = makeRand(petals * 7 + n);
  for (let k = 0; k < 14; k++) { const a = r() * TAU, d = r() * 0.25; mb.poly([[Math.cos(a) * d, 0.02, Math.sin(a) * d], [Math.cos(a + 0.25) * (d + 0.18), 0.14 + r() * 0.1, Math.sin(a + 0.25) * (d + 0.18)], [Math.cos(a - 0.25) * (d + 0.18), 0.12, Math.sin(a - 0.25) * (d + 0.18)]], V3.mul(leaf, 0.8 + r() * 0.4), p => p[1] * 2); }
  for (let k = 0; k < n; k++) {
    const a = r() * TAU, d = r() * 0.25, h = 0.22 + r() * 0.16, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    mb.cyl([cx * 0.5, 0, cz * 0.5], [cx, h, cz], 0.006, 0.005, leaf, 4, false, e => e);
    for (let p = 0; p < petals; p++) { const b = p / petals * TAU + r(); mb.poly([[cx, h + 0.005, cz], [cx + Math.cos(b - 0.2) * petalLen, h + 0.02, cz + Math.sin(b - 0.2) * petalLen], [cx + Math.cos(b + 0.2) * petalLen, h + 0.02, cz + Math.sin(b + 0.2) * petalLen]], petal, () => 1); }
    mb.ellipsoid([cx, h + 0.012, cz], [0.016, 0.01, 0.016], center, 6, 1);
  }
  return mb.build();
}
function shrubMesh() {
  const mb = new MB(), r = makeRand(33);
  mb.cyl([0, 0, 0], [0.1, 0.9, 0], 0.09, 0.05, col('#4a3a2a'), 6, false);
  for (let k = 0; k < 9; k++) { const a = r() * TAU, d = 0.3 + r() * 0.6; mb.ellipsoid([Math.cos(a) * d, 0.8 + r() * 0.8, Math.sin(a) * d], [0.55 + r() * 0.3, 0.45 + r() * 0.2, 0.55 + r() * 0.3], n => V3.lerp(col('#1e3a14'), col('#3f6a22'), n[1] * 0.5 + 0.5 + r() * 0.1), 7, n => clamp(n[1] * 0.3 + 0.5, 0, 1), 0.85); }
  return mb.build();
}
function grassMesh() {
  const mb = new MB(), r = makeRand(44);
  for (let k = 0; k < 26; k++) { const a = r() * TAU, d = r() * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.25 + r() * 0.3, b = r() * TAU; mb.poly([[x - Math.cos(b) * 0.04, 0, z - Math.sin(b) * 0.04], [x + Math.cos(b) * 0.04, 0, z + Math.sin(b) * 0.04], [x + Math.cos(b + 1) * 0.06, h, z + Math.sin(b + 1) * 0.06]], V3.lerp(col('#3a5a1a'), col('#8a8a3a'), r()), p => p[1] * 3); }
  return mb.build();
}

/* ---------------- facilities ---------------- */
const ATLAS = { W: 1024, H: 1024 };
const auv = (x, y, w, h) => [[x / ATLAS.W, y / ATLAS.H], [(x + w) / ATLAS.W, (y + h) / ATLAS.H]];
async function buildAtlas() {
  const cv = document.createElement('canvas'); cv.width = ATLAS.W; cv.height = ATLAS.H; const c = cv.getContext('2d');
  c.fillStyle = '#888'; c.fillRect(0, 0, ATLAS.W, ATLAS.H);
  try { const img = new Image(); img.src = DATA_FLAG; await img.decode(); c.drawImage(img, 0, 0, 300, 200); } catch (e) { c.fillStyle = '#fff'; c.fillRect(0, 0, 300, 200); }
  const font = (w, s) => `${w} ${s}px "Gowun Dodum","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif`;
  for (const [x, t, e] of [[0, '독도이사부길', 'Dokdoisabu-gil'], [512, '독도안용복길', 'Dokdoanyongbok-gil']]) {
    c.fillStyle = '#1f4fa8'; c.fillRect(x, 256, 512, 140); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(x + 10, 266, 492, 120);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font('bold', 64); c.fillText(t, x + 256, 312); c.font = font('bold', 30); c.fillText(e, x + 256, 362);
  }
  const stone = (x, y, w, h, base) => { c.fillStyle = base; c.fillRect(x, y, w, h); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.08})`; c.fillRect(x + Math.random() * w, y + Math.random() * h, 3, 3); } };
  stone(0, 420, 256, 560, '#7d7a72'); stone(256, 420, 256, 560, '#8f8b82');
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#2a2824'; c.font = `bold 150px "Noto Serif CJK KR","Batang","Songti SC",serif`;
  ['韓', '國', '領'].forEach((ch, i) => c.fillText(ch, 128, 530 + i * 160));
  c.fillStyle = '#1e1c1a'; c.font = font('bold', 92);
  ['대한민국', '독 도'].forEach((s, i) => { c.save(); c.translate(384, 620 + i * 190); c.fillText(s, 0, 0); c.restore(); });
  c.fillStyle = '#b82020'; c.fillRect(512, 420, 256, 256); c.fillStyle = '#fff'; c.font = font('bold', 50); c.fillText('우체통', 640, 520); c.font = font('bold', 26); c.fillText('POST 40240', 640, 590);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  ATLAS.tex = t;
}
const white = () => col('#e9e6de');
function windows(mb, x0, x1, y0, y1, z, nx, ny, face = 1, c = col('#233a4a')) {
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = lerp(x0, x1, (i + 0.5) / nx), y = lerp(y0, y1, (j + 0.5) / ny);
    mb.box([x, y, z + face * 0.03], [(x1 - x0) / nx * 0.55, (y1 - y0) / ny * 0.5, 0.1], c);
  }
}
const FAC = {
  /* 접안시설: 길이 방향 = local x, 바다 쪽 = local +z, 땅 쪽 마당(물양장) = local -z */
  quay: () => {
    const mb = new MB(), con = col('#7a776f'), top = col('#9a968b');
    mb.box([0, 1.2, 4], [40, 2.6, 20], n => n[1] > 0.5 ? top : V3.mul(con, 0.85));
    mb.box([0, -2.7, 8.5], [39.4, 5.4, 11], col('#55564f'));
    mb.box([0, 2.52, 13.55], [40, 0.04, 0.55], col('#e8c23a'));
    for (let i = 0; i < 20; i++) mb.box([-19.5 + i * 2.05, 2.53, 13.84], [1.0, 0.045, 0.12], col('#222222'));
    for (let i = 0; i < 6; i++) {
      const x = -16.25 + i * 6.5;
      mb.cyl([x, 2.5, 12.7], [x, 2.95, 12.7], 0.16, 0.13, col('#3a3a38'), 8); mb.ellipsoid([x, 2.97, 12.7], [0.22, 0.08, 0.22], col('#3a3a38'), 8);
      mb.cyl([x + 3.25, 0.9, 14.25], [x + 3.25, 2.35, 14.25], 0.36, 0.36, col('#26282a'), 10);
    }
    // 바다로 내려가는 계단 (북쪽 끝)
    for (let k = 0; k < 6; k++) mb.box([-18.2, 2.2 - k * 0.42, 15.2 + k * 0.5], [3.2, 0.42, 0.5], col('#8a867c'));
    // 마당 쪽 화단 턱과 안내판
    mb.box([10, 2.75, -4.4], [12, 0.5, 0.6], col('#a8a398'));
    mb.box([-12, 2.75, -4.4], [8, 0.5, 0.6], col('#a8a398'));
    for (const x of [16.2, 17.8]) mb.cyl([x, 2.5, -2.5], [x, 4.2, -2.5], 0.05, 0.05, col('#8a8a8a'), 5, false);
    mb.box([17, 4.25, -2.5], [2.2, 1.0, 0.08], col('#24508f')); mb.box([17, 4.25, -2.45], [2.0, 0.8, 0.02], col('#e8eef6'));
    return mb.build();
  },
  /* 독도경비대 숙소: 3층 건물, 앞(local +z)은 계단길이 올라오는 쪽 */
  guard: () => {
    const mb = new MB(), wall = col('#e4ded0'), roof = col('#2f5f8a'), band = col('#a9a397');
    mb.box([0, 5.25, 0], [18, 10.5, 10], wall);
    for (const y of [3.5, 7]) mb.box([0, y, 0], [18.2, 0.22, 10.2], band);
    mb.box([0, 10.75, 0], [18.6, 0.5, 10.6], roof);
    mb.box([5, 12.5, 0], [7, 3.5, 7], wall); mb.box([5, 14.45, 0], [7.5, 0.4, 7.5], roof);
    windows(mb, -8, 8, 0.9, 10.2, 5, 7, 3); windows(mb, -8, 8, 0.9, 10.2, -5, 7, 3, -1);
    mb.box([-5.5, 1.2, 5.06], [1.8, 2.4, 0.12], col('#40566a')); mb.box([-5.5, 2.75, 5.8], [3.2, 0.18, 1.6], roof);
    for (let k = 0; k < 3; k++) mb.box([-5.5, -0.1 - k * 0.2, 5.4 + k * 0.4], [2.6, 0.4, 0.4], col('#b4aea2'));
    mb.cyl([-6, 11, -2], [-6, 24, -2], 0.35, 0.12, col('#c8c8c8'), 6); for (let k = 0; k < 4; k++) mb.box([-6, 13 + k * 2.6, -2], [1.6, 0.1, 0.1], col('#bbbbbb'));
    mb.ellipsoid([6.5, 15.6, 1.5], [1.2, 1.2, 1.2], col('#f2f2f2'), 10);
    for (let k = 0; k < 3; k++) { mb.at([-2 + k * 2.6, 11.4, -2.5], 0, 0, -0.45); mb.box([0, 0, 0], [2.3, 0.08, 1.6], col('#1f3550')); } mb.at();
    return mb.build();
  },
  light: () => {
    const mb = new MB(), w = col('#f2f0ea');
    mb.box([0, 2, 0], [8, 4, 6], w); mb.box([0, 4.15, 0], [8.4, 0.3, 6.4], col('#9a3a2a'));
    mb.cyl([2, 0, 0], [2, 12, 0], 1.5, 1.2, w, 14); mb.box([2, 12.1, 0], [3.4, 0.25, 3.4], col('#333'));
    mb.cyl([2, 12.2, 0], [2, 13.8, 0], 0.9, 0.9, col('#ffe9a0'), 10, false);
    mb.cyl([2, 13.8, 0], [2, 14.8, 0], 1.05, 0.2, col('#b02a20'), 10);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; mb.cyl([2 + Math.cos(a) * 1.6, 12.2, Math.sin(a) * 1.6], [2 + Math.cos(a) * 1.6, 13.1, Math.sin(a) * 1.6], 0.04, 0.04, col('#333'), 3, false); }
    windows(mb, -3.5, 0, 1, 3.2, 3, 2, 1);
    return mb.build();
  },
  heli: () => {
    const mb = new MB(); mb.box([0, 0.3, 0], [22, 0.6, 22], col('#6a6e6c'));
    for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; mb.box([Math.cos(a) * 8, 0.62, Math.sin(a) * 8], [1.35, 0.05, 0.4], col('#f0f0f0')); mb.at([0, 0, 0], -a, 0, 0); mb.at(); }
    mb.box([-2.4, 0.62, 0], [0.8, 0.05, 6], col('#f0f0f0')); mb.box([2.4, 0.62, 0], [0.8, 0.05, 6], col('#f0f0f0')); mb.box([0, 0.62, 0], [4, 0.05, 0.8], col('#f0f0f0'));
    return mb.build();
  },
  /* 서도 주민숙소: 절벽에 붙은 4층 벽돌 건물 + 계단실 탑, 앞마당(서도 선착장), 크레인, 방파 옹벽.
     앞(local +z)은 동도 선착장 쪽 바다를 바라봐요. */
  house: () => {
    const mb = new MB(), brick = col('#6e4339'), dark = col('#3b3837'), slab = col('#d9d5cc'), glass = col('#9fc4cf'), rail = col('#cfcfcf');
    const bw = (n) => n[1] > 0.5 ? slab : brick;
    // main brick block, floors get a little deeper toward the top like the real building
    mb.box([1, 6.6, -0.6], [11, 13.2, 8.8], bw);
    for (let f = 0; f < 4; f++) {
      const y = 3.3 * f;
      mb.box([1.2, y + 3.25, 4.4], [11.2, 0.3, 1.8], slab);                      // balcony slab
      if (f) { mb.box([1.2, y + 0.55, 5.25], [11.2, 0.12, 0.12], rail); for (let i = 0; i < 9; i++) mb.box([-4.2 + i * 1.35, y + 0.28, 5.25], [0.06, 0.55, 0.06], rail); }
      mb.box([1.2, y + 1.6, 3.82], [10.6, 2.5, 0.1], brick);
      for (let i = 0; i < 3; i++) mb.box([-2.4 + i * 3.6, y + 1.9, 3.9], [1.7, 1.25, 0.08], glass);
    }
    // dark stair tower at the front-left with a narrow window column
    mb.box([-5.9, 7.7, 1.6], [3.4, 15.4, 3.6], dark);
    for (let f = 0; f < 4; f++) mb.box([-5.9, 1.9 + f * 3.4, 3.43], [1.25, 1.0, 0.08], glass);
    mb.box([-6.0, 15.7, 1.4], [4.8, 0.3, 5.0], col('#f1efe9'));
    mb.box([1.4, 13.45, -0.4], [12.6, 0.3, 10.2], col('#f1efe9'));
    mb.box([1.4, 13.7, -0.6], [11, 0.2, 8.6], col('#3d6fa0'));
    // roof: flags, antenna
    for (const [x, h] of [[-0.5, 3.4], [1.0, 3.0]]) mb.cyl([x, 13.8, -3.6], [x, 13.8 + h, -3.6], 0.05, 0.04, col('#d8d8d8'), 5);
    mb.at([-0.48, 15.7, -3.6]).panel(1.2, 0.8, 4, 2, ...auv(2, 2, 296, 196), [1, 1, 1], null, true, 0.004); mb.at();
    mb.box([1.6, 16.2, -3.6], [1.0, 0.6, 0.03], col('#2a6fd0'));
    mb.ellipsoid([4.6, 14.5, -2.6], [0.65, 0.65, 0.2], col('#efefef'), 10);
    // ground floor entrance with steps and plastic stools
    mb.box([-1.2, 1.1, 3.92], [1.6, 2.2, 0.12], col('#40362e'));
    for (let k = 0; k < 3; k++) mb.box([-1.2, -0.05 - k * 0.0, 4.4 + k * 0.45], [2.4, 0.3 - k * 0.08, 0.45], col('#a9a59b'));
    for (const x of [2.2, 2.9]) mb.cyl([x, 0, 6.2], [x, 0.75, 6.2], 0.24, 0.2, col('#e8d9b0'), 8);
    // concrete yard = 서도 선착장, thick enough to read as a sea wall
    mb.box([0.5, -3.2, 7.4], [17, 6.4, 7.4], n => n[1] > 0.5 ? col('#b8b3a8') : col('#8d897f'));
    mb.box([-1, -3.7, 12.2], [8, 6.4, 2.8], n => n[1] > 0.5 ? col('#a7a296') : col('#7e7a72'));
    // white jersey barriers with rust streaks
    for (const [x, z, yw] of [[-1.5, 9.6, 0], [3.8, 9.8, 0.08]]) {
      mb.at([x, 0, z], yw); mb.box([0, 0.55, 0], [4.6, 1.1, 0.8], n => n[1] > 0.5 ? col('#e9e5dc') : col('#d6cfc2')); mb.box([0, 0.12, 0], [4.6, 0.24, 1.1], col('#cfc8ba'));
      for (let i = 0; i < 5; i++) mb.box([-1.9 + i * 0.95, 0.6, 0.41], [0.07, 0.6, 0.02], col('#8a4a2a'));
      mb.at();
    }
    // tall wave-impact wall on the right with a fence on top (파도충격완화시설)
    mb.box([7.6, 1.8, 4.6], [1.0, 3.6, 10], n => n[1] > 0.5 ? col('#ece8df') : col('#ddd6c8'));
    for (let i = 0; i < 5; i++) { mb.cyl([7.6, 3.6, 0.4 + i * 2.1], [7.4, 6.6, 0.4 + i * 2.1], 0.12, 0.1, col('#d6d2c8'), 5); }
    mb.box([7.5, 6.0, 4.6], [0.04, 2.0, 9], col('#7b8b88'));
    // small loading crane at the yard corner
    mb.cyl([-6.2, 0, 8.2], [-6.2, 1.8, 8.2], 0.45, 0.4, col('#e6e6e6'), 10);
    mb.cyl([-6.2, 1.6, 8.2], [-4.0, 4.0, 10.6], 0.22, 0.14, col('#f2f2f2'), 8);
    mb.cyl([-4.0, 4.0, 10.6], [-4.0, 1.6, 10.6], 0.02, 0.02, col('#333'), 3, false);
    mb.box([-6.2, 1.1, 7.2], [0.8, 0.8, 0.6], col('#2f3a40'));
    return mb.build();
  },
  flag: () => {
    const mb = new MB(); mb.cyl([0, 0, 0], [0, 8.5, 0], 0.09, 0.06, col('#d8d8d8'), 8); mb.ellipsoid([0, 8.55, 0], [0.13, 0.13, 0.13], col('#d4b030'), 8);
    mb.at([0.08, 5.9, 0]).panel(3.0, 2.0, 16, 8, ...auv(2, 2, 296, 196), [1, 1, 1], (u) => u);
    return mb.build();
  },
  post: () => { const mb = new MB(); mb.box([0, 0.55, 0], [0.6, 1.1, 0.5], col('#c02424')); mb.cyl([-0.3, 1.1, 0], [0.3, 1.1, 0], 0.25, 0.25, col('#c02424'), 10); mb.box([0, 0.9, 0.24], [0.4, 0.06, 0.02], col('#222')); mb.at([-0.25, 0.25, 0.26]).panel(0.5, 0.5, 1, 1, ...auv(512, 420, 256, 256), [1, 1, 1], null, false); return mb.build(); },
  inscription: () => { const mb = new MB(); mb.box([0, 1.5, 0], [2.2, 3, 0.9], col('#6f6c64')); mb.at([-0.55, 0.3, 0.46]).panel(1.1, 2.4, 1, 1, ...auv(0, 420, 256, 560), [1, 1, 1], null, false); return mb.build(); },
  territory: () => { const mb = new MB(); mb.box([0, 0.3, 0], [1.6, 0.6, 1.2], col('#77736a')); mb.box([0, 1.7, 0], [1.0, 2.4, 0.6], col('#8a867c')); mb.at([-0.45, 0.6, 0.31]).panel(0.9, 2.1, 1, 1, ...auv(256, 420, 256, 560), [1, 1, 1], null, false); return mb.build(); },
  sign: (k) => () => { const mb = new MB(); for (const x of [-0.8, 0.8]) mb.cyl([x, 0, 0], [x, 2.4, 0], 0.05, 0.05, col('#9a9a9a'), 6); mb.box([0, 2.05, -0.03], [2.1, 0.62, 0.04], col('#1f4fa8')); mb.at([-1.0, 1.77, 0.0]).panel(2.0, 0.56, 1, 1, ...auv(k * 512, 256, 512, 140), [1, 1, 1], null, false); return mb.build(); },
  benchmark: () => { const mb = new MB(); mb.box([0, 0.15, 0], [0.7, 0.3, 0.7], col('#b8b4aa')); mb.cyl([0, 0.3, 0], [0, 0.34, 0], 0.12, 0.12, col('#c8a040'), 10); return mb.build(); },
  camera: () => { const mb = new MB(); mb.cyl([0, 0, 0], [0, 4, 0], 0.1, 0.08, col('#aaaaaa'), 6); mb.box([0.2, 4.2, 0], [0.9, 0.45, 0.45], col('#e8e8e8')); mb.cyl([0.65, 4.2, 0], [0.8, 4.2, 0], 0.16, 0.18, col('#222'), 8); mb.box([0.2, 4.47, 0], [1.0, 0.06, 0.55], col('#cccccc')); return mb.build(); },
  stone: () => { const mb = new MB(); mb.ellipsoid([0, 0.5, 0], [0.55, 0.7, 0.4], col('#7a766c'), 8); return mb.build(); },
  spring: () => { const mb = new MB(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; mb.box([Math.cos(a) * 2.2, 0.4, Math.sin(a) * 2.2], [1.1, 0.8, 0.6], col('#8a857a')); } mb.cyl([0, 0.2, 0], [0, 0.5, 0], 2, 2, col('#2d6f7a'), 16); mb.box([-3.2, 1, 0], [0.6, 2, 3], col('#9a958a')); return mb.build(); }
};
FAC.sign1 = FAC.sign(0); FAC.sign2 = FAC.sign(1);

/* ---------------- 계단길 (terrain-following stairs with handrails) ----------------
   Built in world space around an anchor at the middle of the route, so the element sits at the anchor. */
function routeAt(rt, s) {
  const S = rt.prof; s = clamp(s, 0, rt.len);
  let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m].s <= s) lo = m; else hi = m; }
  const a = S[lo], b = S[hi], t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t), dx: dx / l, dz: dz / l };
}
function routeAnchor(name) {
  const rt = ROUTES[name]; if (!rt.anchor) { const m = routeAt(rt, rt.len * 0.5); rt.anchor = [m.x, TER.heightAt(m.x, m.z), m.z]; }
  return rt.anchor;
}
function routeMesh(name) {
  const rt = ROUTES[name], A = routeAnchor(name), mb = new MB(), hw = rt.w * 0.5;
  const wood = col('#8a6845'), con = col('#8c877d'), post = col('#5b605d'), rail = col('#6d4a2c');
  const treads = [];
  let s = 0;
  while (s < rt.len - 0.05) {
    const p = routeAt(rt, s), q = routeAt(rt, s + 1), g = Math.abs(q.y - p.y);
    const len = Math.min(g < 0.06 ? 1.8 : clamp(0.19 / g, 0.3, 1.5), rt.len - s);
    const m = routeAt(rt, s + len * 0.5); let top = m.y;
    for (const u of [0, 0.5, 1]) { const c = routeAt(rt, s + len * u); for (const l of [-hw, 0, hw]) top = Math.max(top, TER.heightAt(c.x - c.dz * l, c.z + c.dx * l) + 0.06); }
    treads.push({ s0: s, s1: s + len, top });
    mb.at([m.x - A[0], top - A[1], m.z - A[2]], Math.atan2(-m.dz, m.dx));
    mb.box([0, -0.7, 0], [len + 0.04, 1.4, rt.w], n => n[1] > 0.5 ? V3.mul(wood, 0.92 + 0.16 * ((treads.length * 7) % 5) / 5) : con);
    s += len;
  }
  mb.at();
  // handrails on both sides
  const topAt = (s) => { for (const t of treads) if (s <= t.s1 + 1e-6) return t.top; return treads[treads.length - 1].top; };
  for (const side of [-1, 1]) {
    let prev = null;
    for (let s = 0.3; s <= rt.len - 0.2; s += 2.2) {
      const c = routeAt(rt, s), l = side * (hw + 0.06), x = c.x - c.dz * l - A[0], z = c.z + c.dx * l - A[2], y = topAt(s) - A[1];
      mb.box([x, y + 0.5, z], [0.08, 1.0, 0.08], post);
      const P = [x, y + 1.0, z];
      if (prev) {
        const d = V3.sub(P, prev), hl = Math.hypot(d[0], d[2]), L = V3.len(d);
        if (L < 4) {
          const mid = V3.lerp(prev, P, 0.5), yaw = Math.atan2(-d[2], d[0]), pitch = Math.atan2(d[1], hl);
          mb.at(mid, yaw, pitch); mb.box([0, 0, 0], [L + 0.06, 0.07, 0.09], rail); mb.box([0, -0.5, 0], [L, 0.04, 0.04], post); mb.at();
        }
      }
      prev = P;
    }
  }
  return mb.build();
}

/* ---------------- 물자 운반 케이블(삭도) ----------------
   the cable hangs on the upper convex hull of the ground profile (+clearance), so it never cuts the slope */
function cableGeo() {
  if (CABLE.geo) return CABLE.geo;
  const [ax, az] = CABLE.a, [bx, bz] = CABLE.b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const ga = TER.heightAt(ax, az), gb = TER.heightAt(bx, bz), H0 = 5.2;
  const pts = [[0, ga + H0]];
  for (let s = 3; s < L - 3; s += 2) pts.push([s, TER.heightAt(ax + ux * s, az + uz * s) + 7]);
  pts.push([L, gb + H0]);
  const hull = [];
  for (const p of pts) { while (hull.length >= 2) { const a = hull[hull.length - 2], b = hull[hull.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hull.pop(); else break; } hull.push(p); }
  // drop hull points that are too close together (one tower is enough)
  const sup = [hull[0]]; for (let i = 1; i < hull.length - 1; i++) if (hull[i][0] - sup[sup.length - 1][0] > 22 && L - hull[i][0] > 22) sup.push(hull[i]); sup.push(hull[hull.length - 1]);
  const yAt = (s) => {
    for (let i = 0; i < sup.length - 1; i++) { const a = sup[i], b = sup[i + 1]; if (s <= b[0] || i === sup.length - 2) { const t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1), span = b[0] - a[0]; return lerp(a[1], b[1], t) - span * 0.012 * 4 * t * (1 - t); } }
    return sup[0][1];
  };
  CABLE.geo = { ax, az, ga, gb, L, ux, uz, sup, yAt, yaw: Math.atan2(-uz, ux), anchor: [ax, ga, az] };
  return CABLE.geo;
}
/* centre of the cable at fraction u (0 = 선착장, 1 = 경비대), in the cable element's local frame */
function cableLocal(u) { const G = cableGeo(), s = clamp(u, 0, 1) * G.L; return [G.ux * s, G.yAt(s) - G.ga, G.uz * s]; }
function cableMesh() {
  const G = cableGeo(), mb = new MB(), steel = col('#8e959a'), dark = col('#41474c'), wire = col('#2a2c2e'), conc = col('#9a958b');
  const nx = -G.uz, nz = G.ux, Lp = (s, l, y) => [G.ux * s + nx * l, y, G.uz * s + nz * l];
  // two track ropes
  for (const l of [-0.55, 0.55]) {
    let prev = null;
    for (let s = 0; s <= G.L + 0.01; s += Math.min(4, G.L - s || 4)) { const p = Lp(s, l, G.yAt(s) - G.ga); if (prev) mb.cyl(prev, p, 0.065, 0.065, wire, 4, false); prev = p; if (s >= G.L) break; }
  }
  // stations
  for (const end of [0, 1]) {
    const s = end ? G.L : 0, g = (end ? G.gb : G.ga) - G.ga, top = G.yAt(s) - G.ga, back = end ? 1 : -1;
    const c = Lp(s, 0, 0), yaw = G.yaw;
    mb.at([c[0], g, c[2]], yaw);
    mb.box([back * 1.5, -0.6, 0], [6.5, 1.6, 4.2], conc);
    for (const l of [-1.25, 1.25]) { mb.cyl([-0.9, 0.2, l], [0, top - g + 0.2, l * 0.5], 0.14, 0.11, steel, 6); mb.cyl([0.9, 0.2, l], [0, top - g + 0.2, l * 0.5], 0.14, 0.11, steel, 6); }
    mb.cyl([0, top - g + 0.25, -0.9], [0, top - g + 0.25, 0.9], 0.75, 0.75, dark, 14);
    mb.box([back * 3.2, 1.25, 0], [3.0, 2.5, 3.2], col('#eeeae2')); mb.box([back * 3.2, 2.6, 0], [3.4, 0.25, 3.6], col('#2f5f8a'));
    mb.box([back * 1.7, 1.2, 1.62], [0.9, 1.6, 0.06], col('#3e5568'));
    mb.at();
  }
  // lattice towers on the intermediate supports
  for (let i = 1; i < G.sup.length - 1; i++) {
    const s = G.sup[i][0], gx = G.ux * s, gz = G.uz * s, g = TER.heightAt(G.ax + gx, G.az + gz) - G.ga - 0.3, top = G.yAt(s) - G.ga + 0.25;
    mb.at([gx, 0, gz], G.yaw);
    const h = top - g, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of legs) mb.cyl([a * 1.1, g, b * 1.1], [a * 0.35, top - 0.3, b * 0.45], 0.08, 0.06, steel, 4);
    const nb = Math.max(2, Math.round(h / 2.2));
    for (let k = 1; k < nb; k++) { const t = k / nb, y = g + h * t - 0.3 * t, w = lerp(1.1, 0.35, t), wz = lerp(1.1, 0.45, t); mb.box([0, y, -wz], [w * 2, 0.06, 0.06], steel); mb.box([0, y, wz], [w * 2, 0.06, 0.06], steel); mb.box([-w, y, 0], [0.06, 0.06, wz * 2], steel); mb.box([w, y, 0], [0.06, 0.06, wz * 2], steel); }
    mb.box([0, top - 0.2, 0], [0.5, 0.2, 2.2], dark);
    for (const l of [-0.55, 0.55]) mb.cyl([-0.35, top - 0.05, l], [0.35, top - 0.05, l], 0.16, 0.16, dark, 8);
    mb.at();
  }
  return mb.build();
}
function cablecarMesh() {
  const mb = new MB(), frame = col('#e0742c'), steel = col('#5d6468');
  mb.box([0, -0.1, 0], [1.6, 0.35, 1.5], steel);
  for (const x of [-0.55, 0.55]) for (const z of [-0.55, 0.55]) mb.cyl([x, 0.1, z], [x, 0.1, z * 1.01], 0.16, 0.16, col('#222'), 8);
  for (const x of [-0.5, 0.5]) mb.cyl([x, -0.25, 0], [x * 0.9, -1.55, 0], 0.05, 0.05, steel, 5);
  mb.box([0, -1.6, 0], [2.2, 0.12, 1.5], frame);
  mb.box([0, -3.05, 0], [2.2, 0.16, 1.5], col('#6e6e6a'));
  for (const x of [-1.05, 1.05]) for (const z of [-0.7, 0.7]) mb.box([x, -2.32, z], [0.1, 1.45, 0.1], frame);
  for (const z of [-0.7, 0.7]) mb.box([0, -2.32, z], [2.1, 0.06, 0.06], frame);
  mb.box([-0.45, -2.6, 0], [0.9, 0.75, 0.9], col('#a77a4a')); mb.box([0.55, -2.65, -0.2], [0.7, 0.65, 0.7], col('#c9a46c'));
  mb.cyl([0.55, -2.97, 0.45], [0.55, -2.25, 0.45], 0.28, 0.28, col('#3b78c0'), 10);
  return mb.build();
}

/* ---------------- exploration boat ---------------- */
function boatMesh() {
  const mb = new MB();
  const face = (pts, colr, ao = 1) => {
    const n = V3.norm(V3.cross(V3.sub(pts[1], pts[0]), V3.sub(pts[2], pts[0])));
    const b = pts.map(p => mb.vert(p, n, colr, ao));
    for (let i = 1; i < b.length - 1; i++) mb.tri(b[0], b[i], b[i + 1]);
  };
  const N = 12, S = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = -3.6 + t * 7.5;
    const w = t < 0.62 ? 1.3 - Math.pow(1 - t / 0.62, 3) * 0.12 : 1.3 * Math.pow(Math.max(0, 1 - (t - 0.62) / 0.38), 0.75);
    const top = 0.95 + Math.pow(t, 3) * 0.42, bot = -0.42 + t * t * 0.3;
    S.push({ x, w: Math.max(w, 0.02), top, mid: top - 0.32, chine: bot + 0.3, bot });
  }
  const navy = col('#23408e'), white = col('#f3f1ec'), red = col('#a8322a'), wood = col('#b98d5c'), grey = col('#5d646b');
  for (let i = 0; i < N; i++) {
    const a = S[i], b = S[i + 1];
    for (const sg of [1, -1]) {
      const P = (s, y, k) => [s.x, y, sg * s.w * k];
      const q = (p) => sg > 0 ? p : [p[0], p[3], p[2], p[1]];
      face(q([P(a, a.top, 1), P(a, a.mid, 1), P(b, b.mid, 1), P(b, b.top, 1)]).reverse(), navy);
      face(q([P(a, a.mid, 1), P(a, a.chine, 0.86), P(b, b.chine, 0.86), P(b, b.mid, 1)]).reverse(), white);
      face(q([P(a, a.chine, 0.86), [a.x, a.bot, 0], [b.x, b.bot, 0], P(b, b.chine, 0.86)]).reverse(), red, 0.8);
      face(q([P(a, a.top, 1), P(b, b.top, 1), P(b, b.top, 0.9), P(a, a.top, 0.9)]).reverse(), white);
    }
    const dy = 0.5;
    face([[a.x, dy, -a.w * 0.9], [a.x, dy, a.w * 0.9], [b.x, dy, b.w * 0.9], [b.x, dy, -b.w * 0.9]], wood, 0.9);
    for (const sg of [1, -1]) face(sg > 0 ? [[a.x, dy, a.w * 0.9], [a.x, a.top, a.w * 0.9], [b.x, b.top, b.w * 0.9], [b.x, dy, b.w * 0.9]] : [[b.x, dy, -b.w * 0.9], [b.x, b.top, -b.w * 0.9], [a.x, a.top, -a.w * 0.9], [a.x, dy, -a.w * 0.9]], col('#dcd8cf'), 0.75);
  }
  const s0 = S[0];
  face([[s0.x, s0.top, s0.w], [s0.x, s0.top, -s0.w], [s0.x, s0.chine, -s0.w * 0.86], [s0.x, s0.bot, 0], [s0.x, s0.chine, s0.w * 0.86]], white);
  // cabin
  mb.box([0.35, 1.25, 0], [2.1, 1.5, 1.9], white);
  mb.box([0.35, 2.05, 0], [2.4, 0.14, 2.1], navy);
  mb.box([1.42, 1.45, 0], [0.06, 0.62, 1.55], col('#1d3b55'));
  for (const sg of [1, -1]) mb.box([0.35, 1.45, sg * 0.955], [1.6, 0.52, 0.04], col('#1d3b55'));
  mb.box([-0.72, 1.45, 0], [0.04, 0.52, 1.2], col('#1d3b55'));
  mb.cyl([0.35, 2.12, 0], [0.35, 2.9, 0], 0.04, 0.03, col('#d8d8d8'), 5);
  mb.ellipsoid([0.35, 2.95, 0], [0.12, 0.08, 0.12], col('#ffcf3a'), 6);
  // seats, engine, rails, life ring
  mb.box([-1.9, 0.72, 0.62], [0.9, 0.36, 0.5], col('#e9e4d8')); mb.box([-1.9, 0.72, -0.62], [0.9, 0.36, 0.5], col('#e9e4d8'));
  mb.box([-3.85, 0.55, 0], [0.5, 1.1, 0.55], col('#26292d')); mb.box([-3.85, 1.18, 0], [0.62, 0.36, 0.62], grey);
  for (const sg of [1, -1]) {
    for (let k = 0; k < 4; k++) { const s = S[8 + k]; mb.cyl([s.x, s.top, sg * s.w * 0.9], [s.x, s.top + 0.42, sg * s.w * 0.9], 0.025, 0.025, col('#d0d0d0'), 4, false); }
    mb.cyl([S[8].x, S[8].top + 0.42, sg * S[8].w * 0.9], [S[11].x, S[11].top + 0.42, sg * S[11].w * 0.9], 0.03, 0.03, col('#d0d0d0'), 4, false);
  }
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; mb.box([-0.2 + Math.cos(a) * 0.32, 1.35 + Math.sin(a) * 0.32, 0.99], [0.16, 0.16, 0.1], k % 3 ? col('#f06a2a') : white); }
  // flag at the stern
  mb.cyl([-3.2, 0.95, -0.9], [-3.2, 2.9, -0.9], 0.03, 0.025, col('#d8d8d8'), 5);
  mb.at([-3.18, 2.2, -0.9]).panel(0.95, 0.63, 4, 2, ...auv(2, 2, 296, 196), [1, 1, 1], null, true, 0.004);
  mb.at();
  return mb.build();
}

/* ---------------- game props ---------------- */
function jellyMesh() {
  const mb = new MB(), rings = [];
  for (let i = 0; i < 9; i++) { const t = i / 8, r = 0.32 * Math.sin(Math.PI * 0.5 * (0.15 + t * 0.85)); rings.push({ x: 0.3 - t * 0.3, ry: r, rz: r }); }
  mb.at([0, 0, 0], 0, Math.PI / 2, 0).lathe(rings, 14, (t) => V3.lerp(col('#f7d7ef'), col('#c77fc8'), t * 0.6), () => 0); mb.at();
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; mb.ellipsoid([Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1], [0.06, 0.03, 0.06], col('#b45ab8'), 6); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = 0.24; mb.cyl([Math.cos(a) * r, 0.02, Math.sin(a) * r], [Math.cos(a) * r * 1.2, -0.75 - (k % 3) * 0.12, Math.sin(a) * r * 1.2], 0.012, 0.004, col('#f2c6e6'), 4, false, e => e ? 1 : 0.1); }
  return mb.build();
}
function trashMesh() {
  const mb = new MB();
  mb.cyl([-0.3, 0, 0], [0.25, 0, 0], 0.11, 0.11, col('#7fc4e8'), 10); mb.cyl([0.25, 0, 0], [0.38, 0, 0], 0.11, 0.045, col('#7fc4e8'), 10); mb.cyl([0.38, 0, 0], [0.44, 0, 0], 0.05, 0.05, col('#e23b3b'), 8);
  mb.box([0.2, 0.02, 0.45], [0.55, 0.28, 0.4], col('#f2f2ee')); mb.box([-0.35, 0.0, -0.4], [0.5, 0.05, 0.5], col('#ff9a3c'));
  return mb.build();
}
function netMesh() {
  const mb = new MB(), c = col('#3d7a6a');
  for (let i = 0; i <= 8; i++) { mb.cyl([-1.6 + i * 0.4, -1.2, 0], [-1.6 + i * 0.4 + Math.sin(i) * 0.1, 1.2, 0], 0.02, 0.02, c, 3, false); mb.cyl([-1.6, -1.2 + i * 0.3, 0], [1.6, -1.2 + i * 0.3 + Math.cos(i) * 0.08, 0], 0.02, 0.02, c, 3, false); }
  for (const x of [-1.6, 1.6]) for (const y of [-1.2, 1.2]) mb.ellipsoid([x, y, 0], [0.12, 0.12, 0.12], col('#f0b429'), 6);
  return mb.build();
}

/* Near-field natural history models. Distances are in the original local metres.
   E.y below zero selects a local-space material. E.zw carries intrinsic UVs. */
const LIFE = (() => {
  const {sin,cos,PI,abs,pow,sqrt,exp,min,max}=Math;
  const mix=V3.lerp, mul=V3.mul, plus=V3.add, diff=V3.sub, norm=V3.norm, cross=V3.cross;
  const gold=col('#d5ac68'), dark=col('#110f17'), pearl=col('#f2f5f3');
  const bell=x=>exp(-x*x);
  const arc=t=>sin(PI*clamp(t,0,1));
  // A curved parametric sheet with normals from its two tangent vectors.
  function skin(m,U,V,point,paint,opt={}) {
    const b=m.P.length/3, rows=[];
    for(let i=0;i<=U;i++){
      const row=[]; rows.push(row);
      for(let j=0;j<=V;j++) row.push(point(i/U,j/V));
    }
    for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){
      const u=i/U,v=j/V,p=rows[i][j];
      const du=diff(rows[min(i+1,U)][j],rows[max(0,i-1)][j]);
      const dv=diff(rows[i][j===V&&opt.loop?1:min(j+1,V)],rows[i][j===0&&opt.loop?V-1:max(0,j-1)]);
      const n=norm(opt.flip?cross(dv,du):cross(du,dv));
      const uv=opt.uv?opt.uv(u,v,p):[u,v];
      m.vert(p,n,typeof paint==='function'?paint(u,v,p):paint,opt.ao?opt.ao(u,v,p):1,opt.w?opt.w(u,v,p):0,opt.id||0,...uv);
    }
    for(let i=0;i<U;i++)for(let j=0;j<V;j++){
      const a=b+i*(V+1)+j,c=a+V+1;
      if(opt.flip)m.quad(a,a+1,c+1,c);else m.quad(a,c,c+1,a+1);
    }
    if(opt.both) {
      const size=(U+1)*(V+1),end=m.I.length;
      for(let i=b;i<b+size;i++) {
        m.P.push(...m.P.slice(i*3,i*3+3));m.N.push(...m.N.slice(i*3,i*3+3).map(v=>-v));
        m.C.push(...m.C.slice(i*4,i*4+4));m.E.push(...m.E.slice(i*4,i*4+4));
      }
      for(let i=end-U*V*6;i<end;i+=3)m.tri(m.I[i]+size,m.I[i+2]+size,m.I[i+1]+size);
    }
  }
  // Smooth taper with a transported transverse frame, including steep bends.
  function tube(m,fn,r,color,N=10,S=6,w=null,id=0){
    const axes=[];let right;
    for(let k=0;k<=N;k++){
      const t=k/N,d=norm(diff(fn(min(1,t+.002)),fn(max(0,t-.002))));
      if(!right)right=abs(d[1])<.9?[0,1,0]:[0,0,1];
      const up=norm(cross(d,right));right=cross(up,d);axes.push([right,up,fn(t)]);
    }
    skin(m,N,S,(t,v)=>{
      const [a,b,o]=axes[Math.round(t*N)],rad=typeof r==='function'?r(t):r;
      return plus(o,plus(mul(a,cos(TAU*v)*rad),mul(b,sin(TAU*v)*rad)));
    },color,{loop:true,flip:true,w,id});
  }
  const bez=(a,b,c)=>t=>mix(mix(a,b,t),mix(b,c,t),t);
  function profile(points,t){
    let i=0;while(i<points.length-2&&points[i+1][0]<t)i++;
    const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(points.length-1,i+2)];
    const h=c[0]-b[0],f=clamp((t-b[0])/h,0,1);
    return b.slice(1).map((x,k)=>{
      const j=k+1;
      return lerp(x,c[j],f*f*(3-2*f))+h*f*(1-f)*((1-f)*(c[j]-a[j])/(c[0]-a[0])-f*(d[j]-x)/(d[0]-b[0]));
    });
  }
  function eye(m,p,r,s,iris,w=0) {
    const pt=(x,y,z)=>plus(p,[x*r,y*r,s*z*r]);
    m.ellipsoid(p,[r*1.1,r*1.07,r*.51],dark,16,w);
    m.ellipsoid(pt(0,0,.22),[r*.95,r*.93,r*.43],n=>mix(mul(iris,.42),iris,.55+.45*n[1]),16,w);
    m.ellipsoid(pt(.06,.01,.52),[r*.59,r*.62,r*.3],col('#060f19'),16,w);
    m.ellipsoid(pt(.23,.29,.79),[r*.17,r*.15,r*.07],[1.4,1.55,1.6],8,w);
  }
  // x from caudal peduncle to mouth, upper/lower outline and half thickness.
  const outlines={
    damsel:[[0,.075,-.075,.09],[.09,.11,-.10,.17],[.26,.29,-.31,.31],[.50,.48,-.48,.47],[.64,.50,-.47,.50],[.81,.39,-.35,.40],[.95,.15,-.16,.21],[1,.012,-.018,.025]],
    blue:[[0,.083,-.083,.09],[.13,.16,-.15,.18],[.34,.38,-.36,.38],[.58,.49,-.49,.50],[.70,.48,-.47,.49],[.85,.34,-.32,.36],[.96,.135,-.14,.19],[1,.012,-.025,.02]],
    stone:[[0,.085,-.085,.10],[.1,.12,-.13,.18],[.28,.34,-.30,.33],[.50,.48,-.45,.48],[.64,.51,-.46,.50],[.79,.416,-.38,.46],[.92,.18,-.24,.32],[.98,.04,-.145,.19],[1,-.035,-.075,.04]],
    hump:[[0,.13,-.13,.12],[.12,.23,-.20,.22],[.34,.39,-.33,.41],[.58,.46,-.44,.50],[.68,.49,-.44,.51],[.765,.75,-.44,.48],[.83,.79,-.43,.52],[.90,.66,-.37,.47],[.918,.37,-.34,.39],[.955,.21,-.30,.36],[.99,.045,-.245,.235],[1,-.075,-.14,.12]]
  };
  function fish(kind) {
    const m=new MB(),wr=kind==='hump',st=kind==='stone',blue=kind==='blue',small=!wr&&!st;
    const [L,H,W]=wr?[1,.38,.19]:st?[.60,.30,.115]:blue?[.26,.12,.053]:[.34,.15,.073];
    const shape=t=>profile(outlines[kind],t);
    const wave=t=>.012+.98*pow(max(0,1-t),2.14);
    const scaleAt=(u,v,p)=>wave(p[0]/L+.5);
    const flank=(t,f,s,lift=0)=>{
      const [a,b,h]=shape(t);
      return [(t-.5)*L,lerp(b,a,(1+f)*.5)*H,s*W*(h*sqrt(max(0,1-f*f))+lift)];
    };
    const pigment=(u,v,p)=>{
      const c=cos(v*TAU),y=p[1]/H;
      let a;
      if(st){
        a=mix(col('#f4ead2'),col('#758989'),smooth(-.85,1,c));
        const x=u+.024*sin(5*y)-.028*c*c;
        const k=max(...[.055,.19,.328,.474,.612,.748,.871].map((q,i)=>bell((x-q)/(i===6?.037:.045))));
        a=mix(a,col('#151e27'),smooth(.21,.73,k)*(.99-.27*smooth(.45,1,-c)));
        a=mix(a,col('#3e4544'),smooth(.946,.995,u));
      } else if(wr){
        a=mix(col('#f3b29a'),col('#913f4e'),smooth(-.81,.78,c));
        a=mix(a,col('#633241'),.9*bell((u-.62-.033*c)/.068)*smooth(-.95,.1,c));
        a=mix(a,col('#c85248'),.66*smooth(.65,.9,u));
        a=mix(a,col('#eb9b75'),.48*smooth(.34,.76,y));
      } else if(blue){
        a=mix(col('#ffbd14'),mix(col('#0566e7'),col('#1238a6'),smooth(.22,1,c)),smooth(-.64,-.23,c+.06*sin(11*u))*smooth(.053,.19,u));
        a=mix(a,col('#68eafe'),.72*bell((c-.55)/.15)*smooth(.38,.06,abs(u-.56)));
      } else {
        a=mix(col('#b1b5a4'),mix(col('#485763'),col('#252c3b'),smooth(.05,1,c)),smooth(-1,.06,c));
        a=mix(a,col('#161e2c'),.6*bell((u-.14)/.075));
        a=mix(a,pearl,.99*smooth(1.35,.48,Math.hypot((u-.133)/.057,(y-.064)/.051)));
        a=mix(a,col('#88786a'),.24*bell((c-.18)/.35));
      }
      return mul(a,(.94+.085*cos(c*18+u*7)*arc(u))*(kind==="damsel"?.69:1));
    };
    const pos=(u,v)=>flank(u,cos(v*TAU),v>.5?-1:1);
    skin(m,wr?64:48,32,pos,pigment,{flip:true,loop:true,w:scaleAt,id:-1,uv:(u,v,p)=>[u,p[1]/H]});
    const fin=col(wr?'#8c413c':st?'#353e40':blue?'#eaa615':'#3a484e');
    const edge=col(wr?'#c28161':st?'#7d8379':blue?'#e4bb5f':'#8e9289');
    function fan(fn,count,base=fin,tip=edge,tag=-2){
      skin(m,count*2,5,(u,v)=>{
        const p=fn(u,v);p[2]+=cos(u*count*TAU)*.007*H*v;return p;
      },(u,v)=>mul(mix(base,tip,pow(v,2)*.78),(.79+.19*pow(v,.5))*(1+.15*cos(u*count*TAU))),
      {both:true,w:scaleAt,id:tag,uv:(u,v)=>[u*count,v]});
    }
    // Rounded wrasse tail and forked damsel tails emerge from a narrow peduncle.
    fan((u,v)=>{
      const a=2*u-1, span=wr?.365:st?.402:.505;
      const len=wr?.22-.055*a*a:st?.164+.042*a*a:.106+.134*pow(abs(a),1.46);
      return [(-.472-(len+.028)*v)*L,a*H*lerp(wr?.101:.068,span,v)*(1-.065*v*abs(a)),.055*H*sin(PI*v)*cos(3*a)];
    },18);
    // Dorsal rays, a separate anal fin and paired pectoral and pelvic fins.
    for(const top of [true,false]){
      const dorsal=top&&blue?col('#194de0'):fin;
      fan((u,v)=>{
        const t=lerp(.145,top?(wr?.68:.735):.48,u);
        const a=shape(t)[top?0:1],h=(top?.151:.127)+(top?.066:0)*bell((u-.83)/.115);
        const spike=top&&u>.32&&st?1+.23*cos(u*TAU*18):1;
        const height=(h*pow(arc(u),.49)+.056*bell((u-.16)/.15))*spike;
        return [(t-.5-v*(.043+.029*(1-u))*(.14+.86*smooth(.0,.16,u)))*L,H*(a+(top?1:-1)*(v*height-.059*(1-v))),0];
      },top?18:10,dorsal,top&&blue?col('#57cdff'):edge);
    }
    for(const s of [-1,1]){
      fan((u,v)=>{
        const root=flank(.68-.025*u,-.32+.33*u,s,-.035);
        const end=[L*(-.046+.098*u),H*(-.32+.37*u),s*W*(.72+.25*arc(u))];
        return plus(mix(root,end,v),[0,.028*H*arc(v),s*.10*W*arc(v)]);
      },10,blue?col('#6699bb'):fin,edge,-3);
      fan((u,v)=>mix(flank(.61+.086*u,-.83,s,-.02),[L*(-.052+.086*u),-.58*H,s*.43*W],v),6);
      const gill=t=>flank(.688+.095*(t-.48)**2*3.8,-.79+1.40*t,s,.007);
      tube(m,gill,t=>H*(.0025+.006*arc(t)),mul(fin,.36),16,5,scaleAt);
      tube(m,t=>plus(gill(t),[L*.009,0,s*.002*W]),t=>H*(.001+.005*arc(t)),mix(edge,pearl,.33),15,4,scaleAt);
      tube(m,t=>flank(.072+t*.61,.05+.32*arc(t*.81),s,.011),t=>H*(.0014+.0026*arc(t)),mix(fin,pearl,.26),32,4,scaleAt);
      const te=wr?.842:.842,fy=wr?-.053:.265;
      const p=flank(te,fy,s,.005),r=H*(wr?.065:st?.073:.096);
      eye(m,p,r,s,blue?col('#4dccfb'):wr?col('#fdcc8e'):gold,wave(te));
      m.ellipsoid(flank(.935,wr?.09:.26,s,.01),[r*.2,r*.115,r*.145],dark,8,wave(.935));
      const lip=wr?col('#d98674'):st?col('#687173'):mix(fin,edge,.4);
      const mouth=t=>flank(.90+.1*t,-.39+.39*t,s,.008);
      tube(m,t=>plus(mouth(t),[.003*L,-.014*H,0]),t=>H*(.004+(wr?.038:.016)*t),lip,10,7,scaleAt);
      tube(m,t=>plus(mouth(t),[.006*L,.008*H,s*.01*W]),t=>H*(.003+.009*t),dark,10,6,scaleAt);
    }
    const chin=flank(1,0,1);
    m.ellipsoid([chin[0],chin[1],0],[L*.008,H*.018,W*(wr?.16:.067)],mul(fin,.23),12,wave(1));
    return m.build();
  }
  function squid(){
    const m=new MB(),iv=col('#f7dfbf'),red=col('#a83d2a'),tip=col('#d08464');
    const coat=(t,v)=>mix(iv,red,.12+.81*smooth(-.68,.9,cos(v*TAU))*(.87+.13*sin(21*t)));
    const r=t=>.078*pow(sin(PI*(.004+.61*t)),.92)*(.94+.09*bell((t-.96)/.04));
    skin(m,28,28,(t,v)=>[-.32+.403*t,.88*r(t)*cos(v*TAU),r(t)*sin(v*TAU)],coat,{flip:true,loop:true,id:-4});
    m.ellipsoid([.115,0,0],[.079,.054,.06],n=>mix(iv,tip,.6+.33*n[1]),20);
    for(const s of [-1,1]){
      skin(m,22,6,(u,v)=>[-.313+.21*u-.036*v*arc(u),.014*sin(u*TAU-1)*v,s*(r(u*.52)*.68+.106*pow(arc(u),.83)*v)],
        (u,v)=>mix(red,iv,.25+.63*v),{both:true,w:(u,v)=>v*.45,id:-4});
      eye(m,[.135,.004,.053*s],.023,s,col('#b4d8bd'));
    }
    for(let k=0;k<10;k++){
      const a=k*TAU/10, long=k===2||k===8;
      const dir=t=>{const h=.027+.041*sin(t*PI*.8)+.01*sin(6*t+a);
        return [.16+t*(long?.348:.178+.021*sin(3*a)),h*cos(a)-t*t*.044,h*sin(a)+.011*sin(t*7+a)*t]};
      const arm=t=>.011*pow(1-.995*t,.63)*(long?.67:1)+(long?.009*bell((t-.91)/.075):0);
      tube(m,dir,arm,(u,v)=>mix(tip,iv,.5+.4*cos(v*TAU)),18,7,t=>t*t);
      for(let j=0;j<7;j++){
        const t=long?.835+.022*j:.15+.102*j,h=arm(t);
        m.ellipsoid(plus(dir(t),[0,-h*cos(a),-h*sin(a)]),[h*.43,h*.25,h*.32],iv,6,t*t);
      }
    }
    return m.build();
  }
  function shrimp(){
    const m=new MB(),red=col('#c73218'),coral=col('#f56b42'),iv=col('#fff0d2');
    const curve=t=>[-.151+.301*t,.043+.065*sin(PI*pow(t,.82)),0];
    for(let k=0;k<7;k++){
      const a=k*.094,b=k===6?1:a+.114;
      skin(m,k===6?18:7,20,(t,v)=>{
        const f=lerp(a,b,t),p=curve(f),r=k<6?.013+f*.042:.041*sqrt(1-.97*t*t);
        const q=TAU*v;
        return [p[0]-.003*cos(q),p[1]+cos(q)*r*(.99+.08*sin(t*PI)),sin(q)*r*.83];
      },(t,v)=>{
        const band=k<6?smooth(.64,.96,t):smooth(.48,.88,cos(31*t+6*cos(v*TAU)));
        return mix(mix(red,coral,.5+.4*cos(TAU*v)),iv,.8*band*(.74+.23*cos(TAU*v)));
      },{flip:true,loop:true,id:-4});
    }
    for(let i=-2;i<=2;i++){
      m.at([-.137,.052,0],i*.43,.46,0).ellipsoid([-.034,0,0],[.045,.004,.014],n=>mix(red,iv,smooth(-.58,-1,n[0])*.86),12);
    }
    m.at();tube(m,bez([.107,.082,0],[.158,.082,0],[.208,.101,0]),t=>.008*(1-t)+.0002,coral);
    for(let j=0;j<7;j++)m.cyl([.135+j*.008,.085+j*.0011,0],[.13+j*.008,.098+j*.0008,0],.003,.0001,red,5,false);
    for(const s of [-1,1]){
      m.cyl([.109,.071,s*.013],[.142,.083,s*.025],.008,.005,coral,8);
      eye(m,[.14,.08,s*.025],.009,s,col('#663226'));
      for(let i=0;i<2;i++){
        const len=i?.24:.32;
        tube(m,t=>[.129+len*t,.063+t*(i?.036:.017)+arc(t)*(i?.029:.072),s*(.013+t*(i?.097:.057))],t=>.0019-.00156*t,(t)=>mix(coral,iv,.5+.35*cos(t*60)),22,5,t=>t*t,-6);
      }
      for(let j=0;j<5;j++){
        const x=.103-j*.022,y=curve((x+.15)/.301)[1]-.019;
        const a=[x,y,s*.014],b=[x+.033-.012*j,y-.026,s*.048],c=[b[0]+.022,.009,s*.073];
        m.cyl(a,b,.004,.003,coral,6);m.cyl(b,c,.003,.0014,iv,6);m.cyl(c,plus(c,[.012,-.009,s*.008]),.0019,.0002,coral,5);
        m.ellipsoid(b,[.0045,.004,.004],red,7);
        const f=.126+.083*j;
        tube(m,bez(plus(curve(f),[0,-.012,s*.009]),[x-.12,.044,s*.025],[-.139+.024*j,.032,s*.017]),t=>.0046*(1-.975*t),mix(iv,coral,.52),6,5);
      }
    }
    return m.build();
  }
  function jelly(){
    const m=new MB(),c=col('#ceb9eb'),edge=col('#e9ccfc'),pink=col('#cf74ba');
    // Scalloped bell and radial canals. Bell and tentacle bases share the same pulse.
    const dome=(u,v)=>{
      const a=v*TAU,t=.002+1.71*u,r=.326*sin(t)*(1+.024*cos(16*a)*u*u*u);
      return [r*cos(a),.24*cos(t)+.014*u*u*u*cos(16*a),r*sin(a)];
    };
    skin(m,18,80,dome,(u,v)=>mix(c,edge,.3+.65*pow(u,5)),{flip:true,loop:true,id:-5});
    tube(m,t=>dome(1,t),.0047,edge,96,5);
    for(let j=0;j<16;j++)tube(m,t=>dome(.26+.74*t,j/16),t=>.0022-.001*t,edge,12,4);
    for(let k=0;k<4;k++){
      const a=k*PI*.5;
      tube(m,t=>{const q=lerp(-2.38,2.38,t)+a;return [.089*cos(a)+.052*cos(q),.172-.026*cos(q-a),.089*sin(a)+.052*sin(q)]},.012,pink,18,7);
      skin(m,32,5,(t,v)=>{
        const r=.042+.064*t+.027*sin(15*t+a)+(.018+.029*arc(t))*(2*v-1);
        return [r*cos(a)+.015*cos(48*t+v*6),.125-.65*t+.035*sin(a)*t,r*sin(a)+.017*sin(t*42+v*6)];
      },(u,v)=>mix(pink,edge,.42+.46*abs(2*v-1)),{id:-5,w:t=>t*.76});
    }
    for(let i=0;i<32;i++){
      const a=i/32*TAU,b=dome(1,i/32);
      tube(m,t=>plus(b,[t*.044*sin(9*t+a),-t*(.175+.07*sin(a*5)+.1*(i%3===0)),t*.053*cos(8*t+2*a)]),t=>.0028*(1-.93*t),edge,10,4,t=>t);
    }
    return m.build();
  }
  function kelp(){
    const m=new MB(),rnd=makeRand(91),olive=col('#777725'),brown=col('#59441b');
    for(let k=0;k<7;k++){
      const a=k*2.4;
      tube(m,t=>[cos(a)*.21*t,.18*(1-t),sin(a)*.21*t],t=>.021*(1-.94*t),brown,5,5);
    }
    tube(m,t=>[.05*sin(3*t),t*1.28,.056*t],t=>.036-.017*t,brown,10,7,t=>t*.27);
    for(let k=0;k<9;k++){
      const a=k*2.4,len=1.74+1.79*rnd(),y0=.83+.43*rnd(),wd=.115+.091*rnd(),spread=.46+.5*rnd();
      skin(m,27,6,(t,v)=>{
        const b=2*v-1,r=(.03+spread*t+.085*sin(t*5+a)*t)+.045*b*b*sin(t*19+a),q=a+.45*sin(t*6);
        const w=wd*b*pow(arc(t)+.0006,.52)*(.86+.18*cos(t*38+a)+.04*sin(t*69));
        return [.02+cos(a)*r-sin(q)*w,y0+t*len+.037*b*b*sin(t*43+a),.05+sin(a)*r+cos(q)*w];
      },(u,v)=>mul(mix(brown,olive,.3+.62*u),.8+.32*abs(2*v-1)+.215*bell((v-.5)*15)),
      {w:(u,v,p)=>p[1]/4.7,id:-7});
    }
    return m.build();
  }
  function bottom(kind){
    const m=new MB(),rnd=makeRand(719);
    if(kind==='urchin'){
      m.ellipsoid([0,.059,0],[.085,.067,.085],n=>mix(col('#190f23'),col('#694262'),.35+.3*n[1]),20);
      for(let i=0;i<245;i++){
        const a=i*2.39996,u=.995-i/244*1.34,v=sqrt(1-u*u),d=[v*cos(a),u,v*sin(a)],p=[0,.059,0];
        const l=.142+.058*rnd(),r=.003+.003*rnd();
        const c=mix(col('#28152d'),col('#62234a'),rnd());
        m.cyl(plus(p,mul(d,.063)),plus(p,mul(d,l)),r,.00035,t=>mix(c,col('#95728a'),t*.34),5,false);
      }
    }else if(kind==='star'){
      for(let k=0;k<5;k++){
        const a=k*TAU/5;
        m.at([0,.019,0],a);
        const ridge=t=>.034*pow(1-.999*t,.55);
        const limb=(t,v)=>[.148*t,.69*ridge(t)*cos(TAU*v)-.011*t+.004*arc(t),ridge(t)*sin(TAU*v)+.019*t*t*sin(a*7)];
        skin(m,18,18,limb,(t,v)=>mix(col('#c52e13'),col('#ff9941'),.37+.21*cos(7*TAU*v)+.26*t),{flip:true,loop:true,id:-8});
        for(let j=0;j<11;j++)for(let l=-1;l<=1;l++){
          const f=.21+j*.069,r=.0036*(1-f*.74);
          m.ellipsoid(limb(f,(1+l*.113)%1),[r,r*.68,r],col('#ffbf71'),6);
        }
      }
      m.at();m.ellipsoid([0,.03,0],[.039,.016,.039],col('#ea531b'),16);
    }else if(kind==='abalone'){
      const shell=(u,v)=>{
        const a=TAU*v, r=.001+.999*u, q=1+.016*sin(37*a+r*4)*r+.012*sin(r*51);
        return [.116*r*cos(a)-.035*(1-r),.021+.045*sqrt(1-.997*r*r)*q+.001*sin(28*a+2*r)*r,.078*r*sin(a)*q];
      };
      m.ellipsoid([0,.014,0],[.113,.022,.074],col('#b49958'),18);
      skin(m,28,74,shell,(u,v)=>mix(col('#4d4333'),col('#929a67'),.42+.14*sin(u*61)+.25*cos(v*57+u*7)),{flip:true,loop:true,id:-8});
      for(let j=0;j<6;j++){
        const p=shell(.783,.123+j*.042),r=.008-.00049*j;
        m.ellipsoid(p,[r,.006,r],col('#bca673'),10);m.ellipsoid(plus(p,[0,.005,0]),[r*.73,.003,r*.72],dark,9);
      }
    }else if(kind==='conch'){
      const whorl=(t,v)=>{
        const a=TAU*t*3.35,b=TAU*v,r=.053*pow(1-.993*t,1.45),l=r*(1.06+.061*cos(11*b+2*t)+.055*sin(185*t));
        return [(r+l*cos(b))*cos(a),.053+.134*t+l*sin(b),(r+l*cos(b))*sin(a)];
      };
      skin(m,150,24,whorl,(u,v)=>mix(col('#605445'),col('#d2b188'),.47+.24*sin(u*144+2*sin(v*TAU))+.16*cos(v*51)),{loop:true,flip:true,id:-8});
      for(let k=0;k<20;k++){
        const t=.01+k*.031,s=1-t,p=whorl(t,.085),a=t*3.35*TAU;
        m.cyl(p,plus(p,mul([cos(a),.62,sin(a)],.038*s)),.009*s,.0008,col('#bb9866'),7);
      }
      m.ellipsoid([.051,.053,0],[.053,.053,.009],col('#eacf9e'),18);
      m.ellipsoid([.048,.051,-.004],[.043,.042,.01],col('#54382a'),16);
    }else if(kind==='cucumber'){
      const pos=(t,v)=>{
        const r=.048*pow(.001+arc(t),.38)*(1+.06*cos(v*TAU*6)+.032*sin(t*69));
        return [.313*(t-.5),.037+.81*r*cos(v*TAU),r*sin(v*TAU)+.021*arc(t)];
      };
      skin(m,38,22,pos,(u,v)=>mix(col('#35271e'),col('#807044'),.35+.15*cos(39*v)+.12*cos(21*u)),{flip:true,loop:true,id:-8});
      for(let i=0;i<62;i++){
        const t=.05+.9*rnd(),v=rnd()*.55-.275,p=pos(t,v),r=.004+.004*rnd();
        m.cyl(p,plus(p,[.005,r*2.1*cos(v*TAU),r*2.1*sin(v*TAU)]),r,.001,(t)=>mix(col('#53412b'),gold,t*.68),7);
      }
    }else if(kind==='mussel'){
      skin(m,31,18,(u,v)=>{
        const r=.029*pow(.0001+arc(u),.49)*(.51+.91*u)*(1+.034*sin(90*u));
        return [.137*(u-.5),.017+.013*u+cos(v*TAU)*r,sin(v*TAU)*r*.75];
      },(u,v)=>mix(col('#10121f'),col('#657288'),.14+.16*sin(u*68)+.41*abs(sin(v*TAU))),{flip:true,loop:true,id:-8});
    }else{
      skin(m,17,24,(t,v)=>{
        const r=.014+.035*pow(arc(t)+.001,.45)*(1+.05*cos(12*v*TAU));
        return [.034*t+r*cos(v*TAU),.224*t,r*sin(v*TAU)];
      },(t,v)=>mix(col('#97b1b9'),pearl,.58+.25*cos(12*v*TAU)),{loop:true});
      for(let j=0;j<2;j++){
        const p=j?[.034,.221,0]:[-.018,.143,0],q=j?[.048,.273,.001]:[-.049,.21,0];
        m.cyl(p,q,.016,.013,pearl,14,false);
        tube(m,t=>plus(q,[.013*cos(TAU*t),0,.013*sin(TAU*t)]),.0027,col('#f0ba67'),20,5);
      }
    }
    return m.build();
  }
  // Anatomical profiles in an X-forward frame. Both levels share landmarks,
  // animation axes and the contact plane at the bottom of each toe.
  function bird(kind,coarse=false){
    const m=new MB(),sit=kind==='gullsit',pet=kind==='petrel',eg=kind==='egret',flight=!sit&&!eg;
    const scale=pet?.45:1,cy=eg?.407:sit?.204:0;
    m.at([0,cy,0],0,0,0,scale);
    const snow=col('#f9f8ef'),shadow=col('#d6d9d9'),ink=col('#1b1c21'),soot=col('#302a29');
    const mantle=pet?col('#493e39'):eg?col('#ecece8'):col('#727d87'),buff=col('#e49a49');
    const flanks=pet?col('#473d37'):snow, wingtip=pet?col('#261f21'):eg?shadow:ink;
    const plumage={loop:true,flip:true,id:-10};
    // Transverse sections from the rump through the breast to the forehead.
    // Each row supplies x, upper and lower contours and half breadth.
    const side=eg?[
      [-.254,.009,.003,.004],[-.188,.052,-.024,.046],[-.078,.092,-.088,.09],
      [.006,.105,-.104,.1],[.089,.098,-.094,.09],[.151,.073,-.059,.06],[.194,.027,.008,.008]
    ]:sit?[
      [-.27,.006,-.002,.005],[-.18,.053,-.036,.062],[-.077,.089,-.083,.095],
      [.03,.094,-.104,.1],[.105,.102,-.089,.085],[.143,.149,-.064,.073],
      [.175,.177,-.026,.067],[.197,.184,.017,.062],[.211,.185,.043,.059],[.239,.178,.077,.053],
      [.264,.164,.088,.041],[.283,.141,.105,.022],[.29,.131,.12,.005]
    ]:pet?[
      [-.26,.007,-.006,.006],[-.18,.043,-.035,.05],[-.049,.08,-.084,.079],
      [.046,.079,-.082,.076],[.126,.078,-.062,.059],[.178,.098,-.031,.055],
      [.215,.104,-.018,.054],[.248,.095,-.009,.045],[.275,.07,.008,.025],[.28,.044,.03,.006]
    ]:[
      [-.263,.018,.006,.005],[-.178,.056,-.028,.055],[-.061,.084,-.073,.087],
      [.018,.085,-.086,.094],[.1,.075,-.074,.081],[.159,.094,-.039,.061],
      [.214,.113,-.01,.056],[.246,.109,-.001,.05],[.274,.096,.009,.038],
      [.29,.071,.027,.022],[.296,.052,.043,.006]
    ];
    const loft=(rows,nu,nv,paint)=>{
      const a=rows[0][0],b=rows[rows.length-1][0],shape=rows.map(r=>[(r[0]-a)/(b-a),...r.slice(1)]);
      skin(m,nu,nv,(u,v)=>{
        const [hi,lo,w]=profile(shape,u),y=(lo+hi+(hi-lo)*cos(TAU*v))*.5;
        return [lerp(a,b,u),y,w*sin(TAU*v)];
      },paint,plumage);
    };
    loft(side,coarse?14:52,coarse?8:28,(u,v,p)=>{
      const back=smooth(.22,.84,cos(v*TAU))*smooth(.156,.034,p[0]);
      let color=mix(flanks,mantle,back);
      if(pet)color=mix(color,soot,.77*smooth(.104,.184,p[0]));
      if(eg)color=mix(color,col('#f3c487'),smooth(.09,.17,p[0])*.81);
      return mul(color,.85+.15*smooth(-.09,.045,p[1]));
    });
    // A swept, tapering neck with a continuous S profile and long nape plumes.
    if(eg){
      const neck=[[0,.093,.084,.08],[.17,.117,.08,.068],[.4,.087,.058,.049],
        [.59,.067,.046,.039],[.75,.085,.043,.035],[.92,.14,.05,.039],[1,.169,.038,.029]];
      skin(m,coarse?11:32,coarse?8:24,(u,v)=>{
        const [x,w,r]=profile(neck,u);
        return [x+w*cos(v*TAU),.025+.326*u,r*sin(v*TAU)];
      },(u,v)=>mix(col('#fdf4df'),buff,.14+.84*smooth(.02,.76,u-.12*cos(v*TAU))),{loop:true,id:-10});
      loft([[.085,.349,.321,.01],[.11,.382,.309,.032],[.166,.404,.3,.05],
        [.207,.402,.301,.048],[.241,.386,.317,.033],[.261,.365,.332,.015],[.265,.354,.346,.003]],
        coarse?10:25,coarse?8:22,(u,v)=>mix(col('#f9d193'),col('#e4892e'),smooth(-.77,.65,cos(v*TAU))));
    }
    // Hinged mandibles, tapered lore, nostrils and a dark line along the gape.
    const hx=eg?.204:pet?.229:sit?.235:.244,hy=eg?.357:pet?.052:sit?.137:.061;
    const bx=hx+(eg?.015:pet?.024:.021),by=hy-(eg?.009:pet?.014:.018);
    const len=eg?.174:pet?.087:.12;
    const bill=eg?[[0,.015,.019,.016],[.22,.018,.015,.015],[.72,.007,.007,.006],[1,.0006,.0008,.0006]]:
      pet?[[0,.016,.012,.016],[.32,.011,.009,.012],[.7,.012,.008,.009],[.9,.009,.007,.007],[1,.001,.001,.001]]:
      [[0,.021,.015,.017],[.26,.017,.014,.015],[.56,.014,.013,.011],[.76,.015,.017,.011],[.9,.012,.012,.009],[1,.001,.001,.001]];
    const gape=t=>by-(eg?.013*t:pet?.004*t+.014*t**8:.004*t+.015*t**9);
    const billPaint=(t,v)=>{
      if(pet)return mix(ink,soot,.31);
      let base=mix(col('#d97711'),col('#ffd345'),.6+.38*cos(v*TAU));
      if(eg)return mix(base,col('#ab641c'),.55*smooth(.86,1,t));
      base=mix(base,ink,smooth(.57,.608,t));
      return mix(base,col('#ed4326'),smooth(.783,.814,t));
    };
    skin(m,coarse?9:36,coarse?6:14,(t,v)=>{
      const [up,down,w]=profile(bill,t),h=cos(v*TAU);
      return [bx+t*len,gape(t)+(h>0?up:down)*h,w*sin(v*TAU)];
    },billPaint,{loop:true,flip:true,id:-12});
    if(pet&&!coarse)tube(m,t=>[bx+len*(.04+.42*t),by+.013-.005*t,0],.006,ink,7,8,null,-12);
    for(const s of [-1,1]){
      if(!coarse){
        const z=eg?.047:pet?.051:.051;
        const rad=eg?.0097:pet?.011:.0093;
        const base=[hx,hy,s*z];
        if(eg){
          m.ellipsoid([hx+.022,hy-.004,s*.032],[.032,.014,.009],col('#e6a32d'),14);
        }
        m.ellipsoid(base,[rad*1.37,rad*1.28,.004],eg?col('#e28d26'):pet?soot:col('#b83e23'),14);
        const b=m.E.length;
        eye(m,plus(base,[0,0,.0028*s]),rad,s,eg?col('#ffe46a'):pet?col('#362722'):col('#efdc83'));
        for(let j=b;j<m.E.length;j+=4)m.E[j+1]=-13;
        tube(m,t=>{
          const f=.1+.84*t;
          return [bx+len*f,gape(f),s*profile(bill,f)[2]];
        },t=>.00047+.00062*arc(t),pet?dark:col('#763814'),15,4,null,-12);
        m.ellipsoid([bx+.315*len,by+(pet?.011:.006),s*profile(bill,.31)[2]*.92],
          [pet?.003:.007,.0019,.0016],pet?dark:col('#985325'),10);
      }
    }
    // A feather is a narrow curved vane. The centre ridge, shaft direction,
    // overlapping edges and tapered tip stay attached when the wing flexes.
    function feather(a,b,c,wide,lift,paint,blade=false,point=.5){
      const path=bez(a,b,c);
      skin(m,coarse?3:7,coarse?2:4,(u,v)=>{
        let w=pow(.02+.98*sin(PI*(.19+.81*u)),point);
        const crest=1-abs(2*v-1);
        return plus(path(u),plus(mul(wide,w*(2*v-1)),mul(lift,w*crest)));
      },(u,v)=>mul(typeof paint==='function'?paint(u,v):paint,
        (.933+.067*(1-abs(2*v-1)))*(.94+.06*smooth(.15,.76,u))),{id:-11,w:blade?()=>1:null});
    }
    // The white terminal margin follows the dark band on every rectrix.
    const count=coarse?6:12;
    for(let j=0;j<count;j++){
      const f=2*j/(count-1)-1,edge=abs(f);
      const end=eg?-.301+.028*edge:pet?-.335-.047*edge**2:-.387+.029*edge**2;
      const y=sit?.016:eg?-.033:.009;
      feather([-.142,.014,.043*f],[-.261,.006,.066*f],[end,y+.015*edge**2,(eg?.058:sit?.074:.113)*f],
        [0,0,(coarse?.058:.027)*(eg?.75:1)],[0,.003,0],
        pet?soot:eg?shadow:(u=>mix(snow,ink,smooth(.5,.58,u)*smooth(1,.86,u))),false,.34);
    }
    for(const s of [-1,1]){
      if(flight){
        // Front edge, dihedral and chord at the shoulder, elbow and carpus.
        const plan=pet?
          [[0,.099,.032,.204],[.31,.073,.068,.214],[.54,.139,.081,.172],[.77,.064,.072,.147],[1,-.121,.039,.004]]:
          [[0,.107,.03,.207],[.25,.048,.088,.239],[.54,.123,.114,.195],[.75,.036,.081,.158],[1,-.132,.04,.003]];
        const wing=(f,h)=>{
          const [x,y,d]=profile(plan,f);
          return [x-h*d,y+d*(.118*arc(h)-.089*h),s*(.037+f*(pet?.693:.716))];
        };
        // Aerodynamic section with a rounded leading edge and thin trailing edge.
        skin(m,coarse?14:36,coarse?6:18,(u,v)=>{
          const chord=.5-.5*cos(TAU*v),p=wing(u,chord);
          p[1]+=sin(TAU*v)*(.023-.017*u)*(1-.39*chord)*smooth(1.05,.86,u);
          return p;
        },(u,v)=>{
          const top=smooth(-.18,.2,sin(TAU*v));
          let c=mix(pet?col('#3c3331'):shadow,mantle,top);
          if(pet)c=mix(c,col('#917d6b'),.68*top*bell((v-.33+.123*u)/.08)*arc(u));
          return mix(c,wingtip,smooth(.61,.89,u));
        },{loop:true,flip:s>0,id:-10,w:()=>1});
        // Primaries fan from the wrist. The shafts sweep outwards while the
        // secondaries extend aft, overlapping the trailing edge of the arm.
        const nf=coarse?9:21;
        for(let j=0;j<nf;j++){
          const f=j/(nf-1),hand=smooth(.41,1,f);
          const start=wing(.055+f*.764,.55),p=wing(.055+f*.92,1);
          const end=[p[0]-(.07+.046*arc(f))*(1-.66*hand),p[1]-.019-.019*hand,
            p[2]+s*(.008+.072*hand+.017*arc(f))];
          const width=(coarse?.089:.044)*(1-.22*hand);
          const pen=pet?mix(col('#423836'),wingtip,.47+.53*hand):mix(col('#75808b'),ink,smooth(.46,.78,f));
          const mirror=!pet&&(j===nf-2||j===nf-1);
          feather(start,plus(mix(start,end,.58),[.008,.016,s*.011]),end,
            [width*hand,0,s*width*(1-.35*hand)],[0,.002,0],
            (u,v)=>pet?pen:mix(pen,snow,mirror?bell((u-.81)/.108):smooth(f<.55?.84:.96,1,u)),true,.35+.39*hand);
        }
        if(!coarse){
          for(let j=0;j<19;j++){
            const f=.073+j*.0423;
            const a=wing(f,.242),b=wing(f+.033,.574),c=wing(f+.041,.94);
            a[1]+=.019;b[1]+=.022;c[1]+=.003;
            const pen=pet?mix(col('#453c39'),col('#847465'),.22+.5*arc(f)):mix(mantle,wingtip,smooth(.59,.86,f));
            feather(a,b,c,[.006,0,s*.028],[0,.0018,0],u=>mix(mantle,pen,smooth(0,.67,u)),true);
          }
        }
      }else{
        // Closed wing. Broad scapulars cover a tier of secondaries, with the
        // longest primaries crossing over the folded tail.
        const fold=[[0,.001,.005,.017,.005],[.18,.014,.042,.052,.022],
          [.44,.029,.065,.077,.031],[.72,.031,.072,.088,.025],
          [.91,.04,.05,.071,.017],[1,.035,.003,.046,.003]];
        const span=eg?.407:.458;
        const shell=(u,v)=>{
          const [mid,h,z,d]=profile(fold,u);
          return [.139-span*(1-u),mid+h*cos(TAU*v),s*(z+d*sin(TAU*v))];
        };
        skin(m,coarse?12:27,coarse?8:18,shell,(u,v)=>mix(wingtip,mantle,smooth(.14,.46,u)),
          {loop:true,flip:s>0,id:-10});
        const n=coarse?4:8;
        for(let j=0;j<n;j++){
          const f=j/(n-1),tip=eg?-.266-.026*f:-.274-.088*f;
          const a=[-.026,.043-.046*f,s*.069],b=[-.186,.091-.113*f,s*(.101-.012*f)];
          const c=[tip,.056-.051*f+(eg?-.027:0),s*(.053-.009*f)];
          feather(a,b,c,[0,coarse?.026:.014,s*.001],[0,0,s*.002],
            u=>eg?mix(shadow,snow,u):mix(mix(mantle,ink,smooth(.25,.57,u)),snow,smooth(.872,.987,u)),false,.43);
        }
        if(!coarse){
          for(let layer=0;layer<3;layer++){
            const n=9+layer*2;
            for(let j=0;j<n;j++){
              const f=j/(n-1),h=.415-.108*layer-.042*f+.014*sin(j*13+layer*6);
              const root=.953-.507*f,tip=.747-.47*f+layer*.059+.026*cos(j*9.2);
              const a=shell(root,h-.057),b=shell((root+tip)/2,h-.042),c=shell(tip,h+.012);
              a[2]-=s*.006;b[2]+=s*(.01+.001*layer);c[2]+=s*(.004+.002*sin(16*f));
              b[1]+=.007;c[1]-=.003+.003*sin(j*1.64);
              const angle=h*TAU,pen=mix(mantle,snow,(eg?.36:.016)+.042*layer+.026*cos(28*f));
              feather(a,b,c,[-.012,.024*sin(angle),-s*.014*cos(angle)],[0,.0006,s*.0012],
                u=>mix(pen,snow,(layer===0?.19:.045)*smooth(.69,1,u)),false,.56);
            }
          }
          if(eg){
            // Breeding plumage: wispy plumes swept back over the nape and back.
            for(let j=0;j<11;j++){
              const f=j/10;
              feather([.176,.394-.029*f,s*.031*f],[.083,.415-.061*f,s*(.019+.027*f)],
                [.014+.042*f,.327-.053*f+.009*sin(j*2),s*(.014+.029*f)],
                [0,.006,s*.003],[0,.001,s*.001],mix(buff,col('#fdd490'),f),false,.92);
              feather([.098,.082,s*.049*f],[-.073,.143-.04*f,s*(.016+.084*f)],
                [-.235+.034*sin(j),.055-.032*f,s*(.011+.057*f)],
                [0,.004,s*.008],[0,.002,s*.001],mix(col('#f6cd99'),snow,f),false,1);
              feather([.137,.115,s*.035*f],[.216,.02,s*.053*f],[.145+.022*cos(j),-.108+.062*f,s*.069*f],
                [.005,0,s*.007],[.002,0,s*.001],mix(col('#efbe83'),snow,f),false,.84);
            }
          }
        }
      }
      const leg=eg?col('#49443a'):pet?ink:col('#deb139'),web=pet?ink:col('#d69a2c');
      const seg=coarse?5:9;
      if(flight){
        if(coarse)continue;
        m.cyl([-.054,-.045,s*.029],[-.172,-.036,s*.047],.012,.006,leg,7);
        m.poly([[-.157,-.037,s*.047],[-.212,-.022,s*.031],[-.23,-.019,s*.051],[-.206,-.025,s*.068]],web);
        continue;
      }
      const hip=[.013,-.048,s*.042],joint=[eg?-.044:-.027,-cy*.63,s*.048];
      const ankle=[eg?.004+.02*s:.003,.011-cy,s*.052];
      if(eg)m.ellipsoid([-.005,-.099,s*.042],[.03,.064,.026],snow,coarse?6:13);
      m.cyl(hip,joint,eg?.012:.014,.008,leg,seg);
      m.cyl(joint,ankle,.008,.006,leg,seg);
      if(!coarse){
        m.ellipsoid(joint,[.011,.013,.0095],leg,12);
        m.ellipsoid(ankle,[.01,.009,.008],leg,10);
        if(eg)m.cyl(ankle,plus(ankle,[-.041,-.008,s*.008]),.005,.0017,leg,7);
      }
      const toes=[];
      for(let j=-1;j<=1;j++){
        const tip=plus(ankle,[(eg?.096:.079)-.022*abs(j),-.008,.037*j+.008*s]);
        toes.push(tip);
        if(coarse)m.cyl(ankle,tip,.005,.0017,leg,4);
        else{
          const knuckle=mix(ankle,tip,.56);knuckle[1]=.006-cy;
          m.cyl(ankle,knuckle,.005,.0039,leg,6);
          m.cyl(knuckle,tip,.0039,.0025,leg,6);
          m.cyl(tip,plus(tip,[.007,-.002,.002*j]),.0026,.0005,ink,5);
        }
      }
      if(sit)for(let j=0;j<2;j++){
        const a=toes[j],b=toes[j+1];
        skin(m,3,4,(u,v)=>mix(ankle,mix(a,b,v),u*(.935-.169*arc(v))),web,{id:-12});
      }
    }
    return m.build();
  }
  function seal(beret){
    const m=new MB(),coffee=col('#4b3930'),tan=col('#a38063'),nose=col('#241d1b');
    const outline=[[0,.024,.015],[.13,.124,.006],[.32,.238,0],[.58,.322,.03],[.72,.28,.078],[.83,.162,.147],[.92,.144,.229],[.98,.091,.212],[1,.038,.189]];
    const weight=t=>pow(1-t,1.6);
    skin(m,48,28,(t,v)=>{
      const [r,y]=profile(outline,t),d=r*(1+.023*sin(t*91)*bell((t-.8)*8));
      return [(t-.5)*2.2,y+.94*d*cos(TAU*v),d*sin(TAU*v)];
    },(t,v)=>mix(tan,coffee,smooth(-.7,.44,cos(v*TAU))),{id:-9,loop:true,flip:true,w:weight});
    for(const s of [-1,1]){
      for(const rear of [false,true]){
        skin(m,15,8,(t,v)=>{
          const x=rear?-1.002-.286*t:.34-.366*t;
          const w=(rear?.082:.117)*(.03+pow(arc(t*.86+.14),.52));
          return [x+(2*v-1)*w,rear?.012+.02*arc(v)-.04*t:-.056-.18*t-.055*arc(t)+.039*arc(v),s*((rear?.023:.202)+(rear?.215:.375)*t+(v-.5)*.061)];
        },(u,v)=>mix(coffee,nose,.2+.26*u+.08*cos(v*31)),{both:true,w:t=>rear?.82+t*.16:.1*t,id:-9});
      }
      m.ellipsoid([.817,.257,s*.137],[.035,.018,.026],coffee,12);
      eye(m,[.986,.258,s*.103],.026,s,col('#6d4523'));
      m.ellipsoid([1.059,.179,s*.044],[.076,.061,.065],tan,18);
      for(let j=0;j<9;j++){
        const p=[1.087-.018*(j%3),.168+.011*(j%4),s*.094];
        tube(m,bez(p,[1.14,.174,s*.151],[1.11+.064*cos(j*2),.124+.012*j,s*(.212+.048*sin(j*7))]),t=>.0018-.0016*t,col('#e6d8bb'),9,4);
      }
    }
    m.ellipsoid([1.122,.208,0],[.032,.031,.061],nose,14);
    if(beret){
      m.ellipsoid([.936,.361,0],[.203,.079,.208],col('#23408e'),18);
      m.ellipsoid([.936,.443,0],[.035,.028,.035],col('#23408e'),9);
      m.ellipsoid([1.018,.386,.167],[.048,.035,.022],col('#f2e7cf'),10);
      m.poly([[.86,.13,-.16],[.86,.13,.16],[.78,0,0]],col('#2c55b8'));
    }
    return m.build();
  }
  function flowers(star){
    const m=new MB(),rand=makeRand(117),stem=col('#54662b'),petal=col(star?'#f5bf29':'#ac8de4');
    for(let k=0;k<32;k++){
      const yaw=k*2.4,d=rand()*.18,tilt=.16+rand()*.98;
      m.at([Math.cos(yaw)*d,.021,-Math.sin(yaw)*d],yaw,tilt);
      skin(m,6,4,(t,v)=>[t*.182,.023*arc(t)+.012*(2*v-1)**2*arc(t),.044*(2*v-1)*arc(t)],
        (t,v)=>mix(col('#243b14'),col('#879847'),.14+.42*t+.27*bell((v-.5)*11)),{w:t=>.32*t,id:-7});
    }
    m.at();
    for(let j=0;j<(star?9:7);j++){
      const a=j*2.4,h=.235+rand()*.16,d=.07+rand()*.18,p=[cos(a)*d,h,sin(a)*d];
      tube(m,bez([p[0]*.3,0,p[2]*.3],[p[0]*.6,h*.8,p[2]*.55],p),t=>.005-.002*t,stem,7,5,t=>t);
      const n=star?5:18,len=star?.042:.053;
      for(let i=0;i<n;i++){
        m.at(p,a+TAU*i/n,.08+.24*rand());
        skin(m,6,4,(u,v)=>[.009+len*u,.007*u*u+.003*abs(2*v-1), (2*v-1)*(star?.014:.0095)*pow(arc(u)+.0001,star?.79:.43)],
        (u,v)=>mix(mul(petal,.64),mix(pearl,petal,star?.85:.56),u*.92+.06*arc(v)),{w:()=>1});
      }
      m.at().ellipsoid(p,[.016,.011,.016],col('#f6af24'),11,1);
      for(let l=0;l<11;l++){
        const a=l*2.4,r=.014*sqrt(l/11);
        m.ellipsoid(plus(p,[r*cos(a),.012-.004*l/11,r*sin(a)]),[.003,.004,.003],col('#ffdd4c'),5,1);
      }
    }
    return m.build();
  }
  function evergreen(){
    const m=new MB(),rnd=makeRand(9382),wood=col('#493928');
    tube(m,bez([0,-.12,0],[-.18,.67,-.04],[.12,1.06,.05]),t=>.123-.068*t,wood);
    for(let j=0;j<17;j++){
      const az=j*2.4,rad=.21+.85*rnd(),p=[rad*cos(az),.75+.83*rnd(),rad*sin(az)];
      tube(m,bez([0,.47+.42*rnd(),0],[p[0]*.91,p[1]*.56,p[2]*.88],p),t=>.041-.027*t,wood,6,6);
      m.ellipsoid(p,[.38,.311,.38],n=>mix(col('#132812'),col('#426427'),.38+.3*n[1]+.24*rnd()),10);
      for(let k=0;k<47;k++){
        const a=2.4*k,cy=rnd()*1.6-.63,r=.34*sqrt(max(0,1-cy*cy));
        const base=plus(p,[cos(a)*r,cy*.31,sin(a)*r]);
        m.at(base,-a,cy*.89+.21,rnd()-.5);
        const leaf=mix(col('#284421'),col('#749037'),rnd());
        skin(m,4,2,(t,v)=>[t*.194,.021*arc(t)-.023*abs(2*v-1)*arc(t),.053*arc(t)*(2*v-1)],(t,v)=>mul(leaf,.59+.37*t+.19*arc(v)),{both:true,w:t=>.51+t*.31,id:-7});
        m.at();
      }
    }
    return m.build();
  }
  // Three-dimensional close views share the same local units, ids and instance transforms.
  const build={euonymus:evergreen,aster:()=>flowers(false),sedum:()=>flowers(true),damsel:()=>fish('damsel'),bluedam:()=>fish('blue'),stone:()=>fish('stone'),hump:()=>fish('hump'),
    squid,shrimp,kelp,jelly,sealion:()=>seal(false),racer:()=>seal(true)};
  for(const k of ['gull','gullsit','petrel','egret'])build[k]=(coarse=false)=>bird(k,coarse);
  for(const k of ['urchin','star','abalone','conch','cucumber','mussel','tunicate'])build[k]=()=>bottom(k);
  return build;
})();
