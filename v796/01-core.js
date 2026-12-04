/* ==========================================================================
   SHOTGUN FIRE V7.96 — CAVE ENGINE
   Part 1: core helpers (seeded RNG, noise, polygon tools, Euclidean distance
   transform). Pure utilities; no game state is touched here.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__SF_V796_CAVE_ENGINE__) return;
  window.__SF_V796_CAVE_ENGINE__ = true;

  const CE = window.SFCE = { VER: 1, parts: {} };
  const TAU = Math.PI * 2;
  const num = (v, d = 0) => { v = Number(v); return Number.isFinite(v) ? v : d; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1), 0, 1); return t * t * (3 - 2 * t); };
  const r1 = v => Math.round(v * 10) / 10;

  function hash32(str) {
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- precomputed tileable value-noise texture (fast fbm for tile baking) ---- */
  const NT_N = 256;
  const NT = new Float32Array(NT_N * NT_N);
  (function () {
    const R = rng(0x5F796);
    const base = new Float32Array(NT_N * NT_N);
    for (let i = 0; i < base.length; i++) base[i] = R();
    // 3 octaves of smooth lattice noise, tileable
    const G = 32;
    const lat = new Float32Array(G * G);
    for (let o = 0; o < 3; o++) {
      const g = G >> o; // 32,16,8 lattice cells over the texture
      for (let i = 0; i < g * g; i++) lat[i] = R();
      const amp = o === 0 ? 0.5 : o === 1 ? 0.3 : 0.2;
      for (let y = 0; y < NT_N; y++) {
        const fy = y / NT_N * g, iy = Math.floor(fy), ty = fy - iy, vy = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < NT_N; x++) {
          const fx = x / NT_N * g, ix = Math.floor(fx), tx = fx - ix, vx = tx * tx * (3 - 2 * tx);
          const a = lat[(iy % g) * g + (ix % g)], b = lat[(iy % g) * g + ((ix + 1) % g)];
          const c = lat[((iy + 1) % g) * g + (ix % g)], d = lat[((iy + 1) % g) * g + ((ix + 1) % g)];
          NT[y * NT_N + x] += amp * (a + (b - a) * vx + (c - a) * vy + (a - b - c + d) * vx * vy);
        }
      }
    }
    void base;
  })();
  // bilinear sample of the tileable noise; coordinates in texture units (wrap)
  function ntex(x, y) {
    const fx = x - Math.floor(x), fy = y - Math.floor(y);
    const px = fx * NT_N, py = fy * NT_N;
    const ix = px | 0, iy = py | 0, tx = px - ix, ty = py - iy;
    const x1 = (ix + 1) & 255, y1 = (iy + 1) & 255;
    const a = NT[iy * NT_N + ix], b = NT[iy * NT_N + x1], c = NT[y1 * NT_N + ix], d = NT[y1 * NT_N + x1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  }

  /* ---- lattice noise (slow; used only by layout generation / decor) ---- */
  function lat2(ix, iy, s) {
    let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = lat2(ix, iy, s), b = lat2(ix + 1, iy, s), c = lat2(ix, iy + 1, s), d = lat2(ix + 1, iy + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* ---- geometry helpers ---- */
  function chaikin(pts, passes) {
    let p = pts;
    for (let k = 0; k < passes; k++) {
      if (p.length < 3) return p;
      const q = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1];
        q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
        q.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      q.push(p[p.length - 1]);
      p = q;
    }
    return p;
  }
  function resample(pts, step) {
    if (pts.length < 2) return pts.slice();
    const out = [pts[0]];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      let ax = pts[i - 1][0], ay = pts[i - 1][1];
      const bx = pts[i][0], by = pts[i][1];
      let seg = Math.hypot(bx - ax, by - ay);
      if (seg < 1e-6) continue;
      const ux = (bx - ax) / seg, uy = (by - ay) / seg;
      let d = step - carry;
      while (d <= seg) {
        out.push([ax + ux * d, ay + uy * d]);
        d += step;
      }
      carry = seg - (d - step);
    }
    const last = pts[pts.length - 1], lo = out[out.length - 1];
    if (Math.hypot(last[0] - lo[0], last[1] - lo[1]) > step * 0.3) out.push(last.slice());
    else out[out.length - 1] = last.slice();
    return out;
  }
  function pathLength(pts) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
  }
  // point + tangent at fraction t of a polyline
  function pathAt(pts, t) {
    const total = pathLength(pts);
    let want = clamp(t, 0, 1) * total, acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc + seg >= want || i === pts.length - 1) {
        const f = seg > 0 ? clamp((want - acc) / seg, 0, 1) : 0;
        const x = lerp(pts[i - 1][0], pts[i][0], f), y = lerp(pts[i - 1][1], pts[i][1], f);
        const tx = pts[i][0] - pts[i - 1][0], ty = pts[i][1] - pts[i - 1][1], tl = Math.hypot(tx, ty) || 1;
        return { x, y, tx: tx / tl, ty: ty / tl };
      }
      acc += seg;
    }
    const p = pts[pts.length - 1];
    return { x: p[0], y: p[1], tx: 1, ty: 0 };
  }
  function distToPath(x, y, pts) {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
      const dx = bx - ax, dy = by - ay, den = dx * dx + dy * dy;
      const t = den > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / den, 0, 1) : 0;
      const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
      if (d < best) best = d;
    }
    return best;
  }
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1e-12) + a[0]) inside = !inside;
    }
    return inside;
  }

  /* ---- Felzenszwalb exact Euclidean distance transform ---- */
  const INF = 1e12;
  function edt1d(f, d, n, v, z) {
    let k = 0;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      const dq = q - v[k];
      d[q] = dq * dq + f[v[k]];
    }
  }
  // grid: Uint8Array n*n, source cells are those where grid[i] === srcValue.
  // returns Float32Array of squared distances (in cell units) to nearest source.
  function edt2d(grid, n, srcValue) {
    const out = new Float32Array(n * n);
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    // columns
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) f[y] = grid[y * n + x] === srcValue ? 0 : INF;
      edt1d(f, d, n, v, z);
      for (let y = 0; y < n; y++) out[y * n + x] = d[y];
    }
    // rows
    for (let y = 0; y < n; y++) {
      const row = y * n;
      for (let x = 0; x < n; x++) f[x] = out[row + x];
      edt1d(f, d, n, v, z);
      for (let x = 0; x < n; x++) out[row + x] = d[x];
    }
    return out;
  }

  Object.assign(CE, { TAU, num, clamp, lerp, smooth, r1, hash32, rng, ntex, vnoise, lat2, chaikin, resample, pathLength, pathAt, distToPath, pointInPoly, edt2d });
})();
