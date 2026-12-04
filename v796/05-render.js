/* ==========================================================================
   V7.96 CAVE ENGINE — Part 5: floor/wall tile baker (per-pixel biome shader on
   the signed-distance field), vector rock outline, baked static decor.
   Everything static is painted once into 512-unit tiles; per frame the tiles
   are blitted, so rich texture costs nothing at runtime.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.parts.render) return; CE.parts.render = true;
  const { TAU, clamp, lerp, smooth, hash32, rng, ntex, sdfAt } = CE;

  /* ----------------------------------------------------------------- palettes */
  const PAL = {
    forest: {
      a: [76, 73, 63], b: [108, 102, 88], moss: [60, 88, 50], shade: [38, 38, 34],
      lip: [128, 120, 100], mid: [70, 66, 58], deep: [24, 23, 21], ink: '#070707',
      amb: 0.80, tint: '5,9,7', glow: [140, 255, 170], wallA: '#7c7566', wallB: '#5a5448', wallC: '#3d3931', cap: '#a39a84'
    },
    snow: {
      a: [214, 227, 242], b: [247, 251, 255], moss: [170, 214, 238], shade: [160, 184, 214],
      lip: [238, 245, 252], mid: [108, 128, 158], deep: [30, 40, 60], ink: '#0a0e16',
      amb: 0.46, tint: '8,16,34', glow: [150, 220, 255], wallA: '#e8f2fb', wallB: '#b6cde4', wallC: '#7d97b8', cap: '#ffffff'
    },
    desert: {
      a: [212, 172, 106], b: [238, 207, 144], moss: [186, 142, 84], shade: [140, 96, 56],
      lip: [240, 206, 146], mid: [158, 106, 62], deep: [56, 36, 22], ink: '#0d0805',
      amb: 0.58, tint: '26,12,4', glow: [255, 200, 110], wallA: '#d9a468', wallB: '#b27a46', wallC: '#85552d', cap: '#f0d092'
    }
  };
  CE.PAL = PAL;
  const palOf = R => PAL[R.spec.kind] || PAL.forest;

  const TS = 512;                 // tile size in world units
  const TILES = new Map();        // key -> { cv, t }
  const MAX_TILES = 72;
  let phoneScale = null;
  function tileScale() {
    if (phoneScale == null) {
      let ph = false;
      try { ph = /Android|iPhone|iPod|Mobile/i.test(navigator.userAgent || '') || ((navigator.maxTouchPoints || 0) > 0 && Math.min(innerWidth, innerHeight) < 700); } catch (_) { }
      phoneScale = ph ? 0.75 : 1;
    }
    return phoneScale;
  }

  /* -------------------------------------------------------------------- noise */
  const cst = v => clamp((v - 0.5) * 2.3 + 0.5, 0, 1);
  const N = (x, y, s, ox, oy) => ntex(x * s + (ox || 0.37), y * s + (oy || 0.11));

  // light comes from the upper-left: walls whose face looks that way are brighter
  const LX = -0.62, LY = -0.78;
  const _o = [0, 0, 0];

  function shade(kind, P, d, wx, wy, R) {
    const n1 = cst(N(wx, wy, 0.0021)), n2 = N(wx, wy, 0.0135, 0.61, 0.27), n3 = cst(N(wx + 913, wy - 407, 0.0011, 0.2, 0.7)), n4 = N(wx, wy, 0.0062, 0.9, 0.5);
    let r, g, b;
    if (d >= 0) {
      /* ------------------------------------------------------------- floor */
      const ao = 0.70 + 0.30 * smooth(0, 120, d);
      const grain = (n2 - 0.5) * 20;
      if (kind === 'snow') {
        const t = smooth(0.30, 0.72, n1);
        r = lerp(P.a[0], P.b[0], t); g = lerp(P.a[1], P.b[1], t); b = lerp(P.a[2], P.b[2], t);
        const hol = smooth(0.58, 0.82, n3) * 0.5;                 // wind-carved hollows (blue shade)
        r = lerp(r, P.shade[0], hol); g = lerp(g, P.shade[1], hol); b = lerp(b, P.shade[2], hol);
        const ice = smooth(0.70, 0.76, cst(N(wx - 300, wy + 700, 0.0016, 0.4, 0.8))) * (1 - smooth(60, 380, d)); // glazed ice patches
        if (ice > 0) {
          const streak = 0.5 + 0.5 * Math.sin((wx * 0.7 + wy * 0.45) * 0.05 + n4 * 11);
          r = lerp(r, 168 + streak * 38, ice * 0.8); g = lerp(g, 212 + streak * 28, ice * 0.8); b = lerp(b, 238 + streak * 14, ice * 0.8);
        }
        const wave = Math.sin(wx * 0.011 + n4 * 14) * Math.sin(wy * 0.009 + n1 * 9);   // soft drift undulation
        const w = wave * 7;
        r += w + grain * 0.4; g += w + grain * 0.4; b += w * 0.6 + grain * 0.3;
        const sh = 1 - smooth(0, 110, d);                         // blue contact shadow along walls
        r = lerp(r, P.shade[0], sh * 0.50); g = lerp(g, P.shade[1], sh * 0.50); b = lerp(b, P.shade[2] + 8, sh * 0.42);
        if (n2 > 0.80 && n1 > 0.5) { r += 18; g += 18; b += 14; }
      } else if (kind === 'desert') {
        const t = smooth(0.25, 0.75, n1);
        r = lerp(P.a[0], P.b[0], t); g = lerp(P.a[1], P.b[1], t); b = lerp(P.a[2], P.b[2], t);
        const packed = smooth(0.58, 0.80, n3) * 0.55;             // hard-packed sand
        r = lerp(r, P.moss[0], packed); g = lerp(g, P.moss[1], packed); b = lerp(b, P.moss[2], packed);
        const rip = 0.5 + 0.5 * Math.sin((wx * 0.60 + wy * 0.38) * 0.047 + n1 * 8.5 + n4 * 4);   // wind ripples
        const rb = 0.93 + 0.10 * rip * smooth(40, 200, d) + 0.04;
        r *= rb; g *= rb; b *= rb;
        r += grain; g += grain * 0.9; b += grain * 0.7;
        const sh = 1 - smooth(0, 100, d);
        r = lerp(r, P.shade[0], sh * 0.55); g = lerp(g, P.shade[1], sh * 0.55); b = lerp(b, P.shade[2], sh * 0.55);
      } else {
        const t = smooth(0.25, 0.75, n1);
        r = lerp(P.a[0], P.b[0], t); g = lerp(P.a[1], P.b[1], t); b = lerp(P.a[2], P.b[2], t);
        const ms = smooth(0.58, 0.76, n3) * (1 - smooth(300, 700, d)) * 0.55;                 // moss mats
        r = lerp(r, P.moss[0] + grain * 0.5, ms); g = lerp(g, P.moss[1] + grain * 0.5, ms); b = lerp(b, P.moss[2], ms);
        r += grain; g += grain; b += grain * 0.9;
        const cr = Math.abs(n4 - 0.5);                                                          // hairline cracks
        if (cr < 0.0105) { const k = 0.70 + cr * 28; r *= k; g *= k; b *= k; }
        const sh = 1 - smooth(0, 90, d);
        r = lerp(r, P.shade[0], sh * 0.45); g = lerp(g, P.shade[1], sh * 0.45); b = lerp(b, P.shade[2], sh * 0.45);
      }
      r *= ao; g *= ao; b *= ao;
      if (d < 9) { const k = 0.62 + d * 0.04; r *= k; g *= k; b *= k; }   // dark seam right at the wall base
    } else {
      /* -------------------------------------------------------------- rock */
      const depth = -d;
      let br = 1;
      if (depth < 52) {
        const e = 3.2;
        const gx = sdfAt(R, wx + e, wy) - sdfAt(R, wx - e, wy), gy = sdfAt(R, wx, wy + e) - sdfAt(R, wx, wy - e);
        const gl = Math.hypot(gx, gy) || 1;
        const lit = (gx * LX + gy * LY) / gl;                       // +1 = wall face looks toward the light
        br = 1 + 0.50 * lit * (1 - smooth(0, 52, depth));
      }
      const mixA = smooth(0, 64, depth), mixB = smooth(70, 300, depth);
      r = lerp(lerp(P.lip[0], P.mid[0], mixA), P.deep[0], mixB);
      g = lerp(lerp(P.lip[1], P.mid[1], mixA), P.deep[1], mixB);
      b = lerp(lerp(P.lip[2], P.mid[2], mixA), P.deep[2], mixB);
      const gr = (n2 - 0.5) * 34 * (1 - mixB * 0.6) + (n1 - 0.5) * 22;
      r += gr; g += gr; b += gr;
      if (kind === 'desert') {
        const band = 0.5 + 0.5 * Math.sin(wy * 0.052 + n4 * 8 + wx * 0.006);       // sandstone strata
        const bk = 0.86 + 0.26 * band; const f = 1 - mixB * 0.7;
        r = lerp(r, r * bk, f); g = lerp(g, g * bk, f); b = lerp(b, b * bk, f);
        if (depth < 11) { r = lerp(r, 244, 0.35 * (1 - depth / 11)); g = lerp(g, 214, 0.35 * (1 - depth / 11)); b = lerp(b, 156, 0.35 * (1 - depth / 11)); }
      } else if (kind === 'snow') {
        const cap = 16 + n2 * 22 + n1 * 14;                           // snow lying on the rim of the rock
        if (depth < cap) {
          const k = 1 - smooth(cap - 8, cap, depth);
          r = lerp(r, 240, k * 0.92); g = lerp(g, 246, k * 0.92); b = lerp(b, 252, k * 0.92);
        } else {                                                      // wind-blown frost on the rock face
          const fr = smooth(0.62, 0.8, n3) * (1 - mixB);
          r = lerp(r, 186, fr * 0.6); g = lerp(g, 210, fr * 0.6); b = lerp(b, 236, fr * 0.6);
        }
      } else {
        const mo = smooth(0.62, 0.80, n3) * (1 - smooth(10, 120, depth)) * 0.6;       // moss creeping up the wall
        r = lerp(r, P.moss[0] * 0.8, mo); g = lerp(g, P.moss[1] * 0.85, mo); b = lerp(b, P.moss[2] * 0.7, mo);
        const st = 0.5 + 0.5 * Math.sin((wx * 0.5 + wy * 0.86) * 0.035 + n4 * 7);     // stone grain streaks
        const sk = 0.90 + 0.18 * st; r *= sk; g *= sk; b *= sk;
      }
      r *= br; g *= br; b *= br;
    }
    _o[0] = r < 0 ? 0 : r > 255 ? 255 : r; _o[1] = g < 0 ? 0 : g > 255 ? 255 : g; _o[2] = b < 0 ? 0 : b > 255 ? 255 : b;
    return _o;
  }

  /* ---------------------------------------------------------------- outline */
  const SEG = {
    1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[3, 2]], 9: [[0, 2]],
    11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]]
  };
  function strokeOutline(g, R, x0, y0, x1, y1) {
    const { n, cs, ox, oy, sdf } = R;
    const i0 = clamp(Math.floor((x0 - ox) / cs) - 1, 0, n - 2), i1 = clamp(Math.ceil((x1 - ox) / cs) + 1, 0, n - 2);
    const j0 = clamp(Math.floor((y0 - oy) / cs) - 1, 0, n - 2), j1 = clamp(Math.ceil((y1 - oy) / cs) + 1, 0, n - 2);
    g.beginPath();
    const ex = [0, 0, 0, 0], ey = [0, 0, 0, 0];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const a = sdf[j * n + i], b = sdf[j * n + i + 1], c = sdf[(j + 1) * n + i + 1], d = sdf[(j + 1) * n + i];
      const idx = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      const px = ox + (i + 0.5) * cs, py = oy + (j + 0.5) * cs;
      let segs = SEG[idx];
      if (!segs) {
        const mid = (a + b + c + d) * 0.25 > 0;
        segs = idx === 5 ? (mid ? [[0, 1], [3, 2]] : [[3, 0], [1, 2]]) : (mid ? [[3, 0], [1, 2]] : [[0, 1], [3, 2]]);
      }
      ex[0] = px + cs * (a / (a - b || 1e-6)); ey[0] = py;
      ex[1] = px + cs; ey[1] = py + cs * (b / (b - c || 1e-6));
      ex[2] = px + cs * (d / (d - c || 1e-6)); ey[2] = py + cs;
      ex[3] = px; ey[3] = py + cs * (a / (a - d || 1e-6));
      for (const s of segs) { g.moveTo(ex[s[0]], ey[s[0]]); g.lineTo(ex[s[1]], ey[s[1]]); }
    }
    g.stroke();
  }

  /* ------------------------------------------------------------- decor (baked) */
  const CELL = 256;
  const ink = (g, lw, col) => { g.lineWidth = lw; g.strokeStyle = col || '#070707'; g.lineJoin = 'round'; g.lineCap = 'round'; };
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  function chunk(g, x, y, r, seed, fill, hl, lw, sq) {
    const Rn = rng(seed), n = 6 + (Rn() * 3 | 0), pts = [];
    for (let i = 0; i < n; i++) { const a = (i + Rn() * 0.5) / n * TAU, rr = r * (0.70 + Rn() * 0.5); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * (sq || 0.84)]); }
    poly(g, pts); g.fillStyle = fill; g.fill(); ink(g, lw || 2.2); g.stroke();
    if (hl) { g.beginPath(); g.moveTo(pts[n - 1][0], pts[n - 1][1]); for (let i = 0; i < 3; i++) g.lineTo(pts[i][0], pts[i][1]); g.strokeStyle = hl; g.lineWidth = 1.6; g.stroke(); }
    return pts;
  }
  function shard(g, x, y, len, wid, ang, fill, hl, seed) {
    const co = Math.cos(ang), si = Math.sin(ang), nx = -si, ny = co;
    const tip = [x + co * len, y + si * len], bl = [x + nx * wid, y + ny * wid], br = [x - nx * wid, y - ny * wid];
    const mid = [x + co * len * 0.55 + nx * wid * 0.3, y + si * len * 0.55 + ny * wid * 0.3];
    poly(g, [bl, mid, tip, br]); g.fillStyle = fill; g.fill(); ink(g, 1.8); g.stroke();
    g.beginPath(); g.moveTo(bl[0], bl[1]); g.lineTo(tip[0], tip[1]); g.strokeStyle = hl; g.lineWidth = 1.2; g.stroke();
    void seed;
  }

  const DRAW = {
    /* ------------------------------ forest */
    stal(g, it) {
      const Rn = rng(it.seed), n = 2 + (Rn() * 3 | 0);
      for (let i = 0; i < n; i++) {
        const x = it.x + (Rn() - 0.5) * it.s * 1.6, y = it.y + (Rn() - 0.5) * it.s, r = it.s * (0.42 + Rn() * 0.5);
        chunk(g, x, y, r, it.seed + i * 7, 'rgb(' + (88 + (Rn() * 14 | 0)) + ',' + (84 + (Rn() * 10 | 0)) + ',74)', '#b5ac94', 2.2, 0.8);
        g.beginPath(); g.arc(x - r * 0.22, y - r * 0.22, r * 0.28, 0, TAU); g.fillStyle = 'rgba(206,198,170,.45)'; g.fill();
      }
    },
    rock(g, it, P) {
      const Rn = rng(it.seed), n = 1 + (Rn() * 3 | 0);
      for (let i = 0; i < n; i++) chunk(g, it.x + (Rn() - 0.5) * it.s, it.y + (Rn() - 0.5) * it.s * 0.8, it.s * (0.2 + Rn() * 0.28), it.seed + i, P.wallB, P.wallA, 1.8);
    },
    moss(g, it) {
      const Rn = rng(it.seed);
      for (let i = 0; i < 7; i++) {
        const a = Rn() * TAU, d = Rn() * it.s * 0.9, r = it.s * (0.2 + Rn() * 0.28);
        g.beginPath(); g.arc(it.x + Math.cos(a) * d, it.y + Math.sin(a) * d * 0.7, r, 0, TAU);
        g.fillStyle = 'rgba(' + (52 + (Rn() * 30 | 0)) + ',' + (96 + (Rn() * 40 | 0)) + ',' + (48 + (Rn() * 22 | 0)) + ',.55)'; g.fill();
      }
      g.fillStyle = 'rgba(150,215,110,.55)';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(it.x + (Rn() - 0.5) * it.s * 1.5, it.y + (Rn() - 0.5) * it.s, 1.4 + Rn() * 1.4, 0, TAU); g.fill(); }
    },
    puddle(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
      g.beginPath(); g.ellipse(0, 0, it.s * 0.9, it.s * 0.5, 0, 0, TAU); g.fillStyle = 'rgba(24,40,52,.78)'; g.fill();
      ink(g, 1.8, 'rgba(5,8,10,.9)'); g.stroke();
      g.beginPath(); g.ellipse(-it.s * 0.2, -it.s * 0.12, it.s * 0.34, it.s * 0.13, 0, 0, TAU); g.fillStyle = 'rgba(150,200,225,.38)'; g.fill();
      g.restore();
    },
    bone(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
      ink(g, 4.4); g.beginPath(); g.moveTo(-it.s * 0.5, 0); g.lineTo(it.s * 0.5, 0); g.stroke();
      g.strokeStyle = '#d8d0b8'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-it.s * 0.5, 0); g.lineTo(it.s * 0.5, 0); g.stroke();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.arc(sx * it.s * 0.5, sy * 2.2, 2.4, 0, TAU); g.fillStyle = '#d8d0b8'; g.fill(); ink(g, 1.2); g.stroke(); }
      g.restore();
    },
    shroom(g, it) {
      const Rn = rng(it.seed), n = 1 + (Rn() * 3 | 0), hue = it.hue;
      const caps = hue === 0 ? ['#2fb7a3', '#bff6e8'] : hue === 1 ? ['#8a5fe0', '#e3d3ff'] : ['#e0a24a', '#fff0c0'];
      for (let i = 0; i < n; i++) {
        const x = it.x + (Rn() - 0.5) * 22, y = it.y + (Rn() - 0.5) * 14, r = 5 + Rn() * 6;
        g.beginPath(); g.ellipse(x + 1.5, y + r * 0.7, r * 0.95, r * 0.4, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
        g.fillStyle = '#d9d2bd'; g.fillRect(x - r * 0.18, y - r * 0.1, r * 0.36, r * 0.9);
        g.beginPath(); g.ellipse(x, y - r * 0.15, r, r * 0.72, 0, Math.PI, 0); g.closePath(); g.fillStyle = caps[0]; g.fill(); ink(g, 1.8); g.stroke();
        g.fillStyle = caps[1];
        for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + (k - 1) * r * 0.45, y - r * (0.35 + (k & 1) * 0.12), r * 0.13, 0, TAU); g.fill(); }
      }
    },
    crystal(g, it) {
      const Rn = rng(it.seed), n = 2 + (Rn() * 3 | 0), cols = it.hue === 0 ? ['#2a8fb0', '#8fe8ff'] : it.hue === 1 ? ['#7a4ec8', '#d1b0ff'] : ['#3fb178', '#a8ffd0'];
      g.beginPath(); g.ellipse(it.x, it.y + 4, it.s * 0.9, it.s * 0.38, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.30)'; g.fill();
      for (let i = 0; i < n; i++) shard(g, it.x + (Rn() - 0.5) * it.s * 0.9, it.y + (Rn() - 0.5) * it.s * 0.4, it.s * (0.7 + Rn() * 0.9), 3.2 + Rn() * 2.4, -Math.PI / 2 + (Rn() - 0.5) * 1.2, cols[0], cols[1], 0);
    },
    /* ------------------------------ snow */
    mound(g, it) {
      const Rn = rng(it.seed);
      g.save(); g.translate(it.x, it.y);
      g.beginPath(); g.ellipse(it.s * 0.12, it.s * 0.2, it.s * 1.02, it.s * 0.52, 0, 0, TAU); g.fillStyle = 'rgba(150,176,208,.55)'; g.fill();
      g.beginPath(); g.ellipse(0, 0, it.s, it.s * 0.52, 0, 0, TAU); g.fillStyle = '#f7fbff'; g.fill(); ink(g, 1.4, 'rgba(70,92,126,.35)'); g.stroke();
      g.beginPath(); g.ellipse(-it.s * 0.22, -it.s * 0.12, it.s * 0.4, it.s * 0.16, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
      g.fillStyle = 'rgba(150,185,225,.6)';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc((Rn() - 0.5) * it.s * 1.3, (Rn() - 0.5) * it.s * 0.5, 1.2 + Rn() * 1.4, 0, TAU); g.fill(); }
      g.restore();
    },
    drift(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
      g.beginPath(); g.ellipse(0, 4, it.s * 1.7, it.s * 0.42, 0, 0, TAU); g.fillStyle = 'rgba(146,172,206,.16)'; g.fill();
      g.beginPath(); g.ellipse(0, 0, it.s * 1.7, it.s * 0.40, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
      g.restore();
    },
    shard(g, it) {
      const Rn = rng(it.seed), n = 3 + (Rn() * 3 | 0);
      g.beginPath(); g.ellipse(it.x, it.y + 3, it.s * 0.9, it.s * 0.36, 0, 0, TAU); g.fillStyle = 'rgba(60,90,130,.30)'; g.fill();
      for (let i = 0; i < n; i++) shard(g, it.x + (Rn() - 0.5) * it.s * 0.8, it.y + (Rn() - 0.5) * it.s * 0.3, it.s * (0.55 + Rn() * 0.9), 2.4 + Rn() * 2.0, -Math.PI / 2 + (Rn() - 0.5) * 1.5, 'rgba(176,226,248,.96)', '#ffffff', 0);
    },
    rockS(g, it, P) {
      const pts = chunk(g, it.x, it.y, it.s * 0.5, it.seed, '#6b7f9d', '#a4b9d6', 2.2, 0.8);
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(it.x, it.y - it.s * 0.1); g.closePath();
      g.fillStyle = '#fbfdff'; g.fill(); g.strokeStyle = 'rgba(20,30,50,.5)'; g.lineWidth = 1.2; g.stroke(); void P;
    },
    frost(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * it.s * 0.7, Math.sin(a) * it.s * 0.7); g.lineTo(-Math.cos(a) * it.s * 0.7, -Math.sin(a) * it.s * 0.7); g.stroke();
        for (const sg of [-1, 1]) for (const t of [0.3, 0.6]) {
          const bx = Math.cos(a) * it.s * 0.7 * t * sg, by = Math.sin(a) * it.s * 0.7 * t * sg;
          g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + 0.9) * it.s * 0.18, by + Math.sin(a + 0.9) * it.s * 0.18); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - 0.9) * it.s * 0.18, by + Math.sin(a - 0.9) * it.s * 0.18); g.stroke();
        }
      }
      g.restore();
    },
    /* ------------------------------ desert */
    rockD(g, it, P) {
      const Rn = rng(it.seed), n = 1 + (Rn() * 2 | 0);
      for (let i = 0; i < n; i++) {
        const x = it.x + (Rn() - 0.5) * it.s, y = it.y + (Rn() - 0.5) * it.s * 0.7, r = it.s * (0.3 + Rn() * 0.3);
        const pts = chunk(g, x, y, r, it.seed + i * 3, '#b4804c', '#e9c58e', 2.4, 0.78);
        g.beginPath(); g.moveTo(pts[0][0] * 0.6 + x * 0.4, pts[0][1] * 0.6 + y * 0.4 + 2); g.lineTo(pts[3][0] * 0.7 + x * 0.3, pts[3][1] * 0.7 + y * 0.3 + 2);
        g.strokeStyle = 'rgba(92,56,28,.6)'; g.lineWidth = 1.4; g.stroke();
        g.beginPath(); g.ellipse(x + r * 0.2, y + r * 0.85, r * 0.9, r * 0.22, 0, 0, TAU); g.fillStyle = 'rgba(110,70,34,.28)'; g.fill();
      }
      void P;
    },
    sandpile(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot * 0.2);
      g.beginPath(); g.ellipse(it.s * 0.1, it.s * 0.15, it.s * 1.3, it.s * 0.55, 0, 0, TAU); g.fillStyle = 'rgba(150,100,56,.35)'; g.fill();
      g.beginPath(); g.ellipse(0, 0, it.s * 1.3, it.s * 0.52, 0, 0, TAU); g.fillStyle = '#f0d291'; g.fill(); ink(g, 1.6, 'rgba(120,76,36,.55)'); g.stroke();
      g.strokeStyle = 'rgba(176,126,70,.65)'; g.lineWidth = 1.2;
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(-it.s * 0.8, k * it.s * 0.17); g.quadraticCurveTo(0, k * it.s * 0.17 - it.s * 0.12, it.s * 0.8, k * it.s * 0.17); g.stroke(); }
      g.restore();
    },
    crackD(g, it) {
      const Rn = rng(it.seed); g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
      g.strokeStyle = 'rgba(88,54,26,.78)'; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); let x = -it.s * 0.9, y = 0; g.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x += it.s * 0.3; y += (Rn() - 0.5) * it.s * 0.4; g.lineTo(x, y); }
      g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-it.s * 0.1, 0); g.lineTo(0, it.s * 0.35); g.lineTo(it.s * 0.15, it.s * 0.5); g.stroke(); g.restore();
    },
    bonesD(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
      g.beginPath(); g.ellipse(0, 0, 7, 6, 0, 0, TAU); g.fillStyle = '#efe6cf'; g.fill(); ink(g, 1.8); g.stroke();
      g.fillStyle = '#2b2118'; g.beginPath(); g.arc(-2.4, -0.5, 1.7, 0, TAU); g.arc(2.4, -0.5, 1.7, 0, TAU); g.fill();
      g.fillStyle = '#efe6cf'; g.fillRect(-3, 5, 6, 3); ink(g, 1.2); g.strokeRect(-3, 5, 6, 3);
      for (const sy of [14, 21, 28]) { ink(g, 3.8); g.beginPath(); g.moveTo(-9, sy); g.lineTo(9, sy); g.stroke(); g.strokeStyle = '#efe6cf'; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, sy); g.lineTo(9, sy); g.stroke(); }
      g.restore();
    },
    jar(g, it) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot * 0.15);
      g.beginPath(); g.ellipse(2, 9, 10, 4, 0, 0, TAU); g.fillStyle = 'rgba(80,46,20,.3)'; g.fill();
      g.beginPath(); g.moveTo(-5, -9); g.quadraticCurveTo(-13, 0, -7, 9); g.lineTo(7, 9); g.quadraticCurveTo(13, 0, 5, -9); g.closePath();
      g.fillStyle = '#b8683a'; g.fill(); ink(g, 2.2); g.stroke();
      g.fillStyle = '#7e3f20'; g.fillRect(-6, -10, 12, 4); ink(g, 1.6); g.strokeRect(-6, -10, 12, 4);
      g.strokeStyle = '#f0b878'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-6, -2); g.quadraticCurveTo(-9, 2, -5, 6); g.stroke();
      g.strokeStyle = '#5a2a14'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, 1); g.lineTo(9, 1); g.stroke();
      g.restore();
    },
    cryD(g, it) {
      const Rn = rng(it.seed), n = 2 + (Rn() * 3 | 0);
      g.beginPath(); g.ellipse(it.x, it.y + 4, it.s * 0.9, it.s * 0.36, 0, 0, TAU); g.fillStyle = 'rgba(70,40,10,.32)'; g.fill();
      for (let i = 0; i < n; i++) shard(g, it.x + (Rn() - 0.5) * it.s * 0.9, it.y + (Rn() - 0.5) * it.s * 0.4, it.s * (0.7 + Rn() * 0.9), 3.2 + Rn() * 2.2, -Math.PI / 2 + (Rn() - 0.5) * 1.3, '#e8a43a', '#ffe9a8', 0);
    }
  };

  function nearAny(list, x, y, r) { for (const p of list) if (Math.hypot(p.x - x, p.y - y) < r) return true; return false; }
  function decorCell(R, cx, cy) {
    const key = cx + ',' + cy;
    const map = R.decor || (R.decor = new Map());
    let cell = map.get(key); if (cell) return cell;
    const kind = R.spec.kind, Rn = rng(hash32(R.spec.decorSeed + '|' + key));
    const items = [], emit = [];
    const x0 = cx * CELL, y0 = cy * CELL;
    const chests = R.spec.pockets, ores = R.spec.oreSpots;
    for (let i = 0; i < 11; i++) {
      const x = x0 + Rn() * CELL, y = y0 + Rn() * CELL, roll = Rn(), seed = (Rn() * 1e9) | 0, rot = Rn() * TAU, sz = 10 + Rn() * 17, hue = (Rn() * 3) | 0;
      const d = sdfAt(R, x, y);
      if (d < 18) continue;
      if (Math.abs(x) < 190 && y > 20 && y < 230) continue;                    // keep the exit clear
      if (nearAny(chests, x, y, 285) || nearAny(ores, x, y, 100)) continue;
      const near = d < 115;
      let t = null;
      if (kind === 'forest') {
        if (near) t = roll < 0.20 ? 'stal' : roll < 0.30 ? 'crystal' : roll < 0.42 ? 'shroom' : roll < 0.60 ? 'rock' : roll < 0.72 ? 'moss' : null;
        else t = roll < 0.18 ? 'moss' : roll < 0.30 ? 'rock' : roll < 0.36 ? 'puddle' : roll < 0.385 ? 'bone' : roll < 0.44 ? 'shroom' : null;
      } else if (kind === 'snow') {
        if (near) t = roll < 0.22 ? 'shard' : roll < 0.36 ? 'rockS' : roll < 0.50 ? 'mound' : roll < 0.56 ? 'crystal' : roll < 0.66 ? 'frost' : null;
        else t = roll < 0.12 ? 'mound' : roll < 0.34 ? 'frost' : roll < 0.42 ? 'drift' : roll < 0.48 ? 'rockS' : null;
      } else {
        if (near) t = roll < 0.30 ? 'rockD' : roll < 0.38 ? 'cryD' : roll < 0.50 ? 'sandpile' : roll < 0.64 ? 'crackD' : roll < 0.675 ? 'bonesD' : null;
        else t = roll < 0.14 ? 'sandpile' : roll < 0.30 ? 'rockD' : roll < 0.52 ? 'crackD' : roll < 0.535 ? 'bonesD' : roll < 0.56 ? 'jar' : null;
      }
      if (!t) continue;
      let ty = t;
      if (kind === 'snow' && t === 'crystal') ty = 'shard';   // snow crystals are ice shards
      const it = { t: ty, x, y, s: sz, rot, seed, hue };
      items.push(it);
      if (t === 'crystal' || t === 'shroom' || t === 'cryD' || (kind === 'snow' && t === 'shard' && roll < 0.2)) {
        const col = kind === 'desert' ? [255, 190, 90] : kind === 'snow' ? [150, 220, 255] : (hue === 0 ? (t === 'shroom' ? [90, 255, 220] : [90, 210, 255]) : hue === 1 ? [190, 140, 255] : [140, 255, 170]);
        emit.push({ x, y, col, r: t === 'shroom' ? 120 : 150, ph: Rn() * TAU, t });
      }
    }
    cell = { items, emit };
    map.set(key, cell);
    return cell;
  }

  /* ----------------------------------------------------------------- tiles */
  function bakeTile(R, tx, ty) {
    const sc = tileScale(), P = palOf(R), kind = R.spec.kind;
    const size = Math.ceil((TS + 2) * sc);
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const g = cv.getContext('2d');
    const x0 = R.ox + tx * TS, y0 = R.oy + ty * TS;
    const img = g.createImageData(size, size), u32 = new Uint32Array(img.data.buffer);
    const inv = 1 / sc;
    for (let py = 0; py < size; py++) {
      const wy = y0 + (py + 0.5) * inv;
      for (let px = 0; px < size; px++) {
        const wx = x0 + (px + 0.5) * inv;
        const d = sdfAt(R, wx, wy);
        const o = shade(kind, P, d, wx, wy, R);
        u32[py * size + px] = (255 << 24) | ((o[2] | 0) << 16) | ((o[1] | 0) << 8) | (o[0] | 0);
      }
    }
    g.putImageData(img, 0, 0);
    g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
    // static decor, drawn back-to-front so it reads as a layered scene
    const c0 = Math.floor((x0 - 90) / CELL), c1 = Math.floor((x0 + TS + 92 + 90) / CELL), r0 = Math.floor((y0 - 90) / CELL), r1 = Math.floor((y0 + TS + 92 + 90) / CELL);
    const all = [];
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) for (const it of decorCell(R, cx, cy).items) all.push(it);
    all.sort((a, b) => a.y - b.y);
    for (const it of all) { const f = DRAW[it.t]; if (f) { g.save(); try { f(g, it, P); } catch (e) { } g.restore(); } }
    // rock outline on top (ink)
    ink(g, 5.2, P.ink);
    strokeOutline(g, R, x0 - 8, y0 - 8, x0 + TS + 10, y0 + TS + 10);
    // bright rim just on the floor side of the line for a clean cut look
    return { cv, x0, y0, t: 0 };
  }

  let bakedThisFrame = 0, frameNo = -1;
  function getTile(R, tx, ty, force) {
    const key = R.key + '#' + tx + ',' + ty;
    let t = TILES.get(key);
    if (t) { t.t = performance.now(); return t; }
    const budget = force ? 99 : 1;
    if (bakedThisFrame >= budget) return null;
    bakedThisFrame++;
    t = bakeTile(R, tx, ty); t.t = performance.now(); t.key = key;
    TILES.set(key, t);
    if (TILES.size > MAX_TILES) {
      let oldK = null, oldT = Infinity;
      for (const [k, v] of TILES) if (v.t < oldT) { oldT = v.t; oldK = k; }
      if (oldK) TILES.delete(oldK);
    }
    return t;
  }
  CE.dropTiles = function (rasterKey) {
    for (const k of Array.from(TILES.keys())) if (k.startsWith(rasterKey + '#')) TILES.delete(k);
  };
  CE.resetFrameBudget = function (n) { if (n !== frameNo) { frameNo = n; bakedThisFrame = 0; } };

  function viewRectLocal(c, pad) {
    const x0 = camera.x - c.x - pad, y0 = camera.y - c.y - pad;
    return { x0, y0, x1: x0 + canvas.width + pad * 2, y1: y0 + canvas.height + pad * 2 };
  }
  CE.viewRectLocal = viewRectLocal;

  CE.drawFloor = function (c, R) {
    const v = viewRectLocal(c, 0), P = palOf(R);
    const nT = Math.ceil(R.half * 2 / TS);
    const tx0 = clamp(Math.floor((v.x0 - R.ox) / TS), 0, nT - 1), tx1 = clamp(Math.floor((v.x1 - R.ox) / TS), 0, nT - 1);
    const ty0 = clamp(Math.floor((v.y0 - R.oy) / TS), 0, nT - 1), ty1 = clamp(Math.floor((v.y1 - R.oy) / TS), 0, nT - 1);
    const sc = tileScale(), inv = 1 / sc;
    const deep = 'rgb(' + P.deep[0] + ',' + P.deep[1] + ',' + P.deep[2] + ')';
    // draw nearest tiles first so the baking budget goes where the player looks
    const order = [];
    const pcx = (R.pl_x - R.ox) / TS, pcy = (R.pl_y - R.oy) / TS;
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) order.push([tx, ty, Math.hypot(tx + 0.5 - pcx, ty + 0.5 - pcy)]);
    order.sort((a, b) => a[2] - b[2]);
    for (const [tx, ty] of order) {
      const t = getTile(R, tx, ty, false);
      const X = c.x + R.ox + tx * TS, Y = c.y + R.oy + ty * TS;
      if (t) ctx.drawImage(t.cv, 0, 0, t.cv.width, t.cv.height, X, Y, t.cv.width * inv, t.cv.height * inv);
      else { ctx.fillStyle = deep; ctx.fillRect(X, Y, TS + 2, TS + 2); }
    }
  };

  // synchronous bake of everything around a point (used on entry)
  CE.prebake = function (R, lx, ly, radius) {
    const nT = Math.ceil(R.half * 2 / TS);
    const tx0 = clamp(Math.floor((lx - radius - R.ox) / TS), 0, nT - 1), tx1 = clamp(Math.floor((lx + radius - R.ox) / TS), 0, nT - 1);
    const ty0 = clamp(Math.floor((ly - radius - R.oy) / TS), 0, nT - 1), ty1 = clamp(Math.floor((ly + radius - R.oy) / TS), 0, nT - 1);
    let n = 0; const t0 = performance.now();
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { getTile(R, tx, ty, true); n++; }
    return { n, ms: Math.round(performance.now() - t0) };
  };
  CE.decorCell = decorCell; CE.CELL = CELL; CE.TS = TS; CE.palOf = palOf; CE.tileCount = () => TILES.size;
})();
