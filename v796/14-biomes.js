/* ==========================================================================
   V7.96 CAVE ENGINE — surface biomes: trees, greenery, rocks, cacti, oases,
   the outlaw camp, plus ground decals and ambient weather.
   Everything stays flat + outlined like the rest of the game, but every plant
   is a pre-rendered, hand-shaded top-down sprite (variants per biome), and the
   ground gets natural, biome-matched clutter that never touches gameplay.
   Hooks (see edits/50-biomes.py):
     SFCE.drawWorldObject(ctx, obj) -> true when the V7.96 art handled it
     SFCE.drawGroundDecor()         -> after the biome ground, before ponds/objects
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawWorldObject) return;
  const { rng } = CE;
  const TAU = Math.PI * 2, PI = Math.PI;
  const SP = 2;                                   // sprite pixels per world unit
  const bad = {};                                 // a type that throws once falls back to the legacy art for good

  /* ------------------------------------------------------------- helpers */
  function ell(g, x, y, rx, ry, fill, stroke, lw, rot) {
    g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }
  function poly(g, pts, fill, stroke, lw) {
    g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]);
    g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }
  function line(g, x0, y0, x1, y1, col, w) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w || 1; g.stroke(); }
  const mod = (a, n) => ((a % n) + n) % n;
  function oh(x, y, salt) { return (Math.imul(Math.round(x) * 73856093 ^ Math.round(y) * 19349663 ^ ((salt || 0) * 83492791), 2654435761) >>> 0); }
  const hf = (h, k) => ((Math.imul(h ^ (k * 0x9E3779B1), 2246822519) >>> 0) / 4294967296);
  const snowAt = (x, y) => { try { return typeof window.isSnowBiome === 'function' && window.isSnowBiome(x, y); } catch (_) { return false; } };
  const FW = () => { try { return FOREST_WIDTH; } catch (_) { return 15400; } };

  const cache = new Map();
  function sprite(key, wUnits, draw) {
    let s = cache.get(key); if (s) return s;
    const N = Math.ceil(wUnits * SP), cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'); g.translate(N / 2, N / 2); g.scale(SP, SP); g.lineJoin = 'round'; g.lineCap = 'round';
    draw(g); s = { cv, w: wUnits }; cache.set(key, s); return s;
  }
  function blit(g, s, x, y, k, rot) {
    const w = s.w * k;
    if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(s.cv, -w / 2, -w / 2, w, w); g.restore(); }
    else g.drawImage(s.cv, x - w / 2, y - w / 2, w, w);
  }

  /* ---------------------------------------------------------------- trees */
  function pineArt(g, v, snow) {
    const R = 30, r = rng(5000 + v * 131 + (snow ? 77 : 0));
    ell(g, 5, 7, R * 1.02, R * 0.95, 'rgba(15,28,24,.2)');
    const cols = snow ? ['#173f38', '#1f5246', '#296356', '#357666'] : ['#1c5834', '#27703f', '#318a4b', '#43a35c'];
    const out = snow ? '#0d2824' : '#0f3320', hi = snow ? '#6aab98' : '#86d196';
    for (let L = 0; L < 4; L++) {
      const rr = R * (1 - L * 0.2), n = 9 + L, rot = r() * TAU, pts = [];
      for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, rad = i % 2 === 0 ? rr * (0.97 + r() * 0.05) : rr * (0.72 + r() * 0.05); pts.push([Math.cos(a) * rad, Math.sin(a) * rad]); }
      poly(g, pts, cols[L], out, 1.1);
      g.globalAlpha = 0.75; g.beginPath(); g.arc(0, 0, rr * 0.84, PI * 1.1, PI * 1.55); g.strokeStyle = hi; g.lineWidth = 1.2; g.stroke();
      g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, rr * 0.84, PI * 0.05, PI * 0.55); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.2; g.stroke();
    }
    if (snow) {
      for (let L = 0; L < 3; L++) {
        const rr = R * (1 - L * 0.2);
        for (let k = 0; k < 6; k++) {
          const a = PI * (1.0 + k * 0.17) + r() * 0.12, d = rr * (0.6 + r() * 0.28);
          ell(g, Math.cos(a) * d, Math.sin(a) * d, R * (0.09 + r() * 0.07), R * (0.06 + r() * 0.05), '#f6fbfd', '#bcd1da', 0.6, a);
        }
      }
      ell(g, -R * 0.06, -R * 0.06, R * 0.27, R * 0.25, '#f6fbfd', '#bcd1da', 0.7);
      ell(g, -R * 0.1, -R * 0.12, R * 0.12, R * 0.09, '#ffffff');
    } else {
      ell(g, 0, 0, R * 0.1, R * 0.1, '#5b3a21', out, 0.9); ell(g, -1, -1, R * 0.035, R * 0.035, '#9a7248');
    }
  }
  const OAK = {
    G: { d: '#2f7a37', m: '#4fa24a', l: '#86cf63', o: '#173d20' },
    A: { d: '#a8481c', m: '#d6702a', l: '#f4a850', o: '#4a1f0d' },
    Y: { d: '#a8821a', m: '#d7b13a', l: '#f5df7a', o: '#4a3a0a' }
  };
  function oakArt(g, v, pal, R) {
    const P = OAK[pal], r = rng(9000 + v * 211 + pal.charCodeAt(0));
    const lobes = [], n = 7 + (v & 1);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.4, d = R * (0.5 + r() * 0.1), lr = R * (0.46 + r() * 0.1); lobes.push([Math.cos(a) * d, Math.sin(a) * d, lr]); }
    lobes.push([r() * 3 - 1.5, r() * 3 - 1.5, R * 0.62]);
    ell(g, R * 0.16, R * 0.22, R * 1.05, R * 0.98, 'rgba(15,28,20,.2)');
    g.fillStyle = P.o; for (const l of lobes) { g.beginPath(); g.arc(l[0], l[1], l[2] + 1.3, 0, TAU); g.fill(); }
    g.fillStyle = P.d; for (const l of lobes) { g.beginPath(); g.arc(l[0], l[1], l[2], 0, TAU); g.fill(); }
    g.fillStyle = P.m; for (const l of lobes) { g.beginPath(); g.arc(l[0] * 0.92 - R * 0.05, l[1] * 0.92 - R * 0.06, l[2] * 0.78, 0, TAU); g.fill(); }
    g.globalAlpha = 0.78; g.fillStyle = P.l;
    for (let i = 0; i < 6; i++) { const a = PI * (1.0 + r() * 0.6), d = R * (0.2 + r() * 0.42); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.09 + r() * 0.09), 0, TAU); g.fill(); }
    g.globalAlpha = 0.22; g.fillStyle = P.o;
    for (let i = 0; i < 18; i++) { const a = r() * TAU, d = R * 0.8 * Math.sqrt(r()); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 1.1, 0, TAU); g.fill(); }
    g.globalAlpha = 0.5; g.fillStyle = P.l;
    for (let i = 0; i < 8; i++) { const a = r() * TAU, d = R * 0.7 * Math.sqrt(r()); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 0.6 + r() * 0.8, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  function tree(g, c) {
    const h = oh(c.x, c.y), R = c.radius || 30, snow = !!c.snowBiome || snowAt(c.x, c.y), t = performance.now();
    let s;
    if (c.treeStyle === 'pine') { const v = h % 3; s = sprite('pine' + (snow ? 'S' : 'G') + v, 78, gg => pineArt(gg, v, snow)); }
    else { const q = (h >>> 3) % 100, pal = q < 12 ? 'A' : q < 22 ? 'Y' : 'G', v = h % 3; s = sprite('oak' + pal + v, 78, gg => oakArt(gg, v, pal, 30)); }
    blit(g, s, c.x, c.y, R / 30, Math.sin(t / 1100 + (h % 97)) * 0.02);
    return true;
  }

  /* --------------------------------------------------------------- bushes */
  function bushArt(g, v, snow, kind) {
    const R = 20, r = rng(3300 + v * 71 + kind * 13 + (snow ? 9 : 0));
    const P = snow ? { d: '#143f31', m: '#1d5642', l: '#3b8467', o: '#08241b' } : { d: '#4c8a3c', m: '#6fb356', l: '#9ad87a', o: '#1f4a22' };
    const lobes = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r() * 0.5; lobes.push([Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * (0.5 + r() * 0.1)]); }
    lobes.push([0, 0, R * 0.6]);
    ell(g, 3, 4, R * 1.0, R * 0.9, 'rgba(15,28,20,.2)');
    g.fillStyle = P.o; for (const l of lobes) { g.beginPath(); g.arc(l[0], l[1], l[2] + 1.2, 0, TAU); g.fill(); }
    g.fillStyle = P.d; for (const l of lobes) { g.beginPath(); g.arc(l[0], l[1], l[2], 0, TAU); g.fill(); }
    g.fillStyle = P.m; for (const l of lobes) { g.beginPath(); g.arc(l[0] - 1.2, l[1] - 1.5, l[2] * 0.74, 0, TAU); g.fill(); }
    g.globalAlpha = 0.7; g.fillStyle = P.l; for (let i = 0; i < 4; i++) { const a = PI * (1 + r() * 0.6), d = R * (0.2 + r() * 0.4); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * 0.12, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    if (snow) {
      for (let i = 0; i < 4; i++) { const a = PI * (1.0 + i * 0.22) + r() * 0.1, d = R * (0.4 + r() * 0.25); ell(g, Math.cos(a) * d, Math.sin(a) * d, R * 0.2, R * 0.13, '#f6fbfd', '#bcd1da', 0.6, a); }
      ell(g, -R * 0.1, -R * 0.1, R * 0.22, R * 0.18, '#ffffff');
    } else if (kind === 1) {
      for (let i = 0; i < 9; i++) { const a = r() * TAU, d = R * 0.75 * Math.sqrt(r()), x = Math.cos(a) * d, y = Math.sin(a) * d; ell(g, x, y, 1.7, 1.7, '#d23a3a', '#6a1414', 0.6); ell(g, x - 0.5, y - 0.6, 0.5, 0.5, 'rgba(255,255,255,.8)'); }
    } else if (kind === 2) {
      const cols = ['#ffffff', '#ffd7e6', '#fff1a8'];
      for (let i = 0; i < 7; i++) { const a = r() * TAU, d = R * 0.75 * Math.sqrt(r()), x = Math.cos(a) * d, y = Math.sin(a) * d; for (let p = 0; p < 5; p++) ell(g, x + Math.cos(p * TAU / 5) * 1.5, y + Math.sin(p * TAU / 5) * 1.5, 1, 1, cols[i % 3]); ell(g, x, y, 0.8, 0.8, '#e0a526'); }
    }
  }
  function bush(g, c) {
    const h = oh(c.x, c.y, 2), snow = !!c.snowBiome || !!c.snowBush || snowAt(c.x, c.y), kind = snow ? 0 : (h >>> 4) % 3, v = h % 3;
    blit(g, sprite('bush' + (snow ? 'S' : 'G') + v + kind, 52, gg => bushArt(gg, v, snow, kind)), c.x, c.y, (c.radius || 18) / 20, Math.sin(performance.now() / 1300 + h % 53) * 0.015);
    return true;
  }

  /* ---------------------------------------------------------------- rocks */
  function rockArt(g, v, snow, moss) {
    const R = 16, r = rng(7100 + v * 97 + (snow ? 3 : 0)), pts = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (r() - 0.5) * 0.35, rad = R * (0.8 + r() * 0.2); pts.push([Math.cos(a) * rad, Math.sin(a) * rad]); }
    const base = snow ? '#a9b2b8' : '#aaa79d', lit = snow ? '#d6dde1' : '#cfccc2', dark = snow ? '#7d878e' : '#85837a', out = snow ? '#2d3438' : '#34332f';
    ell(g, 3, 4, R * 1.0, R * 0.82, 'rgba(20,24,28,.22)');
    poly(g, pts, base, out, 1.5);
    const c0 = [R * 0.1, R * 0.05];
    g.globalAlpha = 0.9; poly(g, [pts[4], pts[5], pts[6], c0], lit); poly(g, [pts[0], pts[1], pts[2], c0], dark); g.globalAlpha = 1;
    line(g, c0[0], c0[1], pts[3][0], pts[3][1], 'rgba(0,0,0,.35)', 0.8); line(g, c0[0], c0[1], pts[7][0], pts[7][1], 'rgba(0,0,0,.3)', 0.8);
    poly(g, pts, null, out, 1.5);
    line(g, -R * 0.3, -R * 0.1, R * 0.05, R * 0.3, 'rgba(0,0,0,.25)', 0.7);
    if (moss) { g.globalAlpha = 0.85; for (let i = 0; i < 3; i++) ell(g, -R * (0.3 + r() * 0.3), -R * (0.15 + r() * 0.45), R * 0.24, R * 0.15, '#6c9c4f', '#3d6b2f', 0.5, r() * PI); g.globalAlpha = 1; }
    if (snow) poly(g, [[-R * 0.75, -R * 0.2], [-R * 0.4, -R * 0.78], [R * 0.2, -R * 0.82], [R * 0.6, -R * 0.35], [R * 0.1, -R * 0.15], [-R * 0.3, -R * 0.05]], '#f6fbfd', '#bcd1da', 0.8);
  }
  function rock(g, c) {
    const h = oh(c.x, c.y, 3), snow = snowAt(c.x, c.y), v = h % 4, moss = !snow && (h >>> 5) % 3 === 0;
    blit(g, sprite('rock' + (snow ? 'S' : 'G') + v + (moss ? 'm' : ''), 44, gg => rockArt(gg, v, snow, moss)), c.x, c.y, (c.radius || 16) / 16, ((h % 360) / 360) * 0.5 - 0.25);
    return true;
  }
  function desertRockArt(g, v) {
    const R = 10, r = rng(4400 + v * 61), n = v === 2 ? 9 : 7, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + (r() - 0.5) * 0.3, rad = R * (0.78 + r() * 0.22); pts.push([Math.cos(a) * rad * (v === 2 ? 1.25 : 1), Math.sin(a) * rad * (v === 2 ? 0.8 : 1)]); }
    ell(g, 2.5, 3.5, R * 1.1, R * 0.8, 'rgba(90,60,20,.22)');
    poly(g, pts, '#c4a572', '#4a3a22', 1.4);
    g.globalAlpha = 0.9; poly(g, pts.slice(Math.floor(n * 0.5), Math.floor(n * 0.5) + 3).concat([[R * 0.05, 0]]), '#e3c995'); poly(g, [pts[0], pts[1], pts[2], [R * 0.05, 0]], '#9d7f50'); g.globalAlpha = 1;
    g.strokeStyle = '#a98a5a'; g.lineWidth = 0.7; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-R * 0.7, i * R * 0.3); g.lineTo(R * 0.7, i * R * 0.3 + 1); g.stroke(); }
    poly(g, pts, null, '#4a3a22', 1.4);
  }
  function desertRock(g, c) {
    const h = oh(c.x, c.y, 4), v = h % 3;
    blit(g, sprite('drock' + v, 34, gg => desertRockArt(gg, v)), c.x, c.y, (c.radius || 9) / 10, ((h % 360) / 360) * 1.2 - 0.6);
    return true;
  }

  /* ---------------------------------------------------------------- stumps */
  function stumpArt(g, snow) {
    const R = 14; ell(g, 2.5, 3.5, R * 1.1, R * 0.95, 'rgba(25,18,10,.22)');
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; ell(g, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, R * 0.28, R * 0.14, '#5b3d22', '#2b1a0d', 0.8, a); }
    ell(g, 0, 0, R, R, '#6b4a2b', '#2b1a0d', 1.4);
    ell(g, 0, 0, R * 0.82, R * 0.82, '#cf9f68', '#8a5f31', 0.8);
    g.strokeStyle = '#a97b45'; g.lineWidth = 0.7; for (const k of [0.62, 0.4, 0.2]) { g.beginPath(); g.arc(0, 0, R * k, 0, TAU); g.stroke(); }
    line(g, 0, 0, R * 0.6, -R * 0.25, 'rgba(60,35,15,.55)', 0.8);
    ell(g, -R * 0.28, -R * 0.3, R * 0.2, R * 0.12, 'rgba(255,240,200,.3)', null, 0, -0.6);
    if (snow) { ell(g, -R * 0.2, -R * 0.2, R * 0.62, R * 0.5, '#f6fbfd', '#bcd1da', 0.7, -0.5); ell(g, -R * 0.3, -R * 0.35, R * 0.25, R * 0.15, '#ffffff'); }
  }
  function stump(g, c) {
    const snow = snowAt(c.x, c.y), h = oh(c.x, c.y, 5);
    blit(g, sprite('stump' + (snow ? 'S' : 'G'), 40, gg => stumpArt(gg, snow)), c.x, c.y, (c.radius || 14) / 14, ((h % 360) / 360) * TAU);
    return true;
  }

  /* ------------------------------------------------------ saplings, small trees */
  function saplingArt(g) {
    const R = 8; ell(g, 1.5, 2, R * 1.1, R * 0.9, 'rgba(15,28,20,.2)');
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; g.save(); g.rotate(a); ell(g, R * 0.7, 0, R * 0.62, R * 0.28, i % 2 ? '#6fc062' : '#86d36f', '#1f4a22', 0.9); line(g, R * 0.2, 0, R * 1.1, 0, 'rgba(255,255,255,.35)', 0.6); g.restore(); }
    ell(g, 0, 0, R * 0.2, R * 0.2, '#b6e58a', '#1f4a22', 0.7);
  }
  function sapling(g, c) { blit(g, sprite('sap', 26, saplingArt), c.x, c.y, 1, Math.sin(performance.now() / 700 + c.x) * 0.08); return true; }
  function smallTree(g, c) {
    const h = oh(c.x, c.y, 6), v = h % 2;
    blit(g, sprite('smt' + v, 34, gg => oakArt(gg, v, 'G', 13)), c.x, c.y, 1, Math.sin(performance.now() / 900 + h % 31) * 0.03); return true;
  }

  /* ----------------------------------------------------------------- cacti */
  function cactus(g, c) {
    const s = c.radius || 14, h = oh(c.x, c.y, 7), kind = h % 5, t = performance.now() / 1000;
    const body = '#5f9e5a', dark = '#3e7a44', light = '#9bd08a', out = '#1d3a22', spine = '#f4efd0';
    g.save(); g.translate(c.x, c.y); g.lineJoin = 'round'; g.lineCap = 'round';
    ell(g, s * 0.3, s * 0.4, s * 1.05, s * 0.8, 'rgba(80,55,20,.2)');
    function ribs(rad, n, col) { g.strokeStyle = col; g.lineWidth = 0.8; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.beginPath(); g.moveTo(Math.cos(a) * rad * 0.2, Math.sin(a) * rad * 0.2); g.lineTo(Math.cos(a) * rad * 0.96, Math.sin(a) * rad * 0.96); g.stroke(); } }
    function scallop(rad, n) { g.beginPath(); for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * TAU, k = 1 + 0.07 * Math.cos(a * n); i ? g.lineTo(Math.cos(a) * rad * k, Math.sin(a) * rad * k) : g.moveTo(Math.cos(a) * rad * k, Math.sin(a) * rad * k); } g.closePath(); }
    function spines(rad, n) { g.strokeStyle = spine; g.lineWidth = 0.9; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2; g.beginPath(); g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); g.lineTo(Math.cos(a) * (rad + 3), Math.sin(a) * (rad + 3)); g.stroke(); } }
    function flower(x, y, r, col) { for (let i = 0; i < 6; i++) ell(g, x + Math.cos(i * TAU / 6) * r * 0.7, y + Math.sin(i * TAU / 6) * r * 0.7, r * 0.55, r * 0.55, col, '#7a2f45', 0.5); ell(g, x, y, r * 0.45, r * 0.45, '#f6d14a'); }
    if (kind <= 1) {                                         // saguaro seen from above: ribbed crown + two capsule arms
      const a1 = -0.6 + hf(h, 1) * 0.5, a2 = PI + 0.5 - hf(h, 2) * 0.5;
      for (const [a, ln] of [[a1, s * 1.0], [a2, s * 0.85]]) {
        const ex = Math.cos(a) * ln, ey = Math.sin(a) * ln;
        g.lineWidth = s * 0.5; g.strokeStyle = out; g.beginPath(); g.moveTo(0, 0); g.lineTo(ex, ey); g.stroke();
        g.lineWidth = s * 0.5 - 2.4; g.strokeStyle = body; g.beginPath(); g.moveTo(0, 0); g.lineTo(ex, ey); g.stroke();
        g.lineWidth = s * 0.12; g.strokeStyle = light; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.3 - Math.sin(a) * s * 0.1, Math.sin(a) * s * 0.3 + Math.cos(a) * s * 0.1); g.lineTo(ex * 0.92 - Math.sin(a) * s * 0.1, ey * 0.92 + Math.cos(a) * s * 0.1); g.stroke();
        ell(g, ex, ey, s * 0.19, s * 0.19, light, null);
      }
      scallop(s * 0.58, 10); g.fillStyle = body; g.fill(); g.lineWidth = 1.6; g.strokeStyle = out; g.stroke();
      ribs(s * 0.58, 10, dark); ell(g, -s * 0.16, -s * 0.18, s * 0.2, s * 0.14, 'rgba(210,245,190,.5)', null, 0, -0.7); spines(s * 0.58, 12);
      if ((h >>> 3) & 1) flower(0, 0, s * 0.2, '#f6a6c1');
    } else if (kind === 2 || kind === 3) {                   // barrel cactus
      scallop(s * 0.8, 12); g.fillStyle = body; g.fill(); g.lineWidth = 1.7; g.strokeStyle = out; g.stroke();
      ribs(s * 0.8, 12, dark); ell(g, -s * 0.25, -s * 0.28, s * 0.28, s * 0.18, 'rgba(210,245,190,.5)', null, 0, -0.7); spines(s * 0.8, 16);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ell(g, Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5, 0.9, 0.9, spine); }
      flower(0, 0, s * 0.26, (h >>> 4) & 1 ? '#f2cf3c' : '#ee6f93');
    } else {                                                 // prickly pear: three flat pads + red fruit
      const pads = [[-s * 0.45, s * 0.1, 0.4, 1], [s * 0.3, -s * 0.2, -0.5, 1.05], [s * 0.05, s * 0.42, 0.1, 0.85]];
      for (const p of pads) { ell(g, p[0], p[1], s * 0.52 * p[3], s * 0.38 * p[3], '#6fae6a', out, 1.5, p[2]); ell(g, p[0] - 2, p[1] - 2, s * 0.3 * p[3], s * 0.16 * p[3], 'rgba(200,240,170,.35)', null, 0, p[2]); for (let i = 0; i < 6; i++) { const a = hf(h, 10 + i) * TAU, d = hf(h, 20 + i) * s * 0.3; ell(g, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, 0.8, 0.8, spine); } }
      for (const [x, y] of [[-s * 0.7, -s * 0.1], [s * 0.7, -s * 0.35], [s * 0.1, s * 0.75]]) ell(g, x, y, 2.4, 2.4, '#c93f5c', '#5a1426', 0.6);
    }
    g.restore();
    return true;
  }

  /* ----------------------------------------------------------------- oasis */
  function palm(g, x, y, t, sway, ph) {
    ell(g, x + 6, y + 8, 22, 12, 'rgba(60,45,15,.22)');
    const n = 9, len = 40;
    for (let k = 0; k < n; k++) {
      const a = k * TAU / n + Math.sin(t * 0.8 + ph + k) * 0.05 + sway, w = 0.24;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a - w) * len * 0.6, y + Math.sin(a - w) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.quadraticCurveTo(x + Math.cos(a + w) * len * 0.6, y + Math.sin(a + w) * len * 0.6, x, y); g.closePath();
      g.fillStyle = k % 2 ? '#3f9a46' : '#52b055'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#14391c'; g.stroke();
      line(g, x, y, x + Math.cos(a) * len * 0.86, y + Math.sin(a) * len * 0.86, 'rgba(210,245,170,.55)', 0.8);
    }
    ell(g, x, y, 4.4, 4.4, '#7a5230', '#2b1a0d', 1); ell(g, x - 1.5, y - 1.5, 1.5, 1.5, '#b88a58'); ell(g, x + 1.8, y + 1, 1.7, 1.7, '#5b3a21');
  }
  function oasis(g, c) {
    const s = c.rx || 220, d = c.ry || 140, t = performance.now() / 1000, seed = c.seed || 1, r = rng(seed >>> 0);
    ell(g, c.x, c.y, s + 56, d + 46, 'rgba(172,205,120,.35)');
    ell(g, c.x, c.y, s + 34, d + 28, '#a9d37f', '#4f7a3c', 2);
    for (let i = 0; i < 26; i++) { const a = r() * TAU, k = 1.0 + r() * 0.15; ell(g, c.x + Math.cos(a) * (s + 16) * k, c.y + Math.sin(a) * (d + 14) * k, 8 + r() * 14, 5 + r() * 9, r() < 0.5 ? '#8fc268' : '#bde08e', null, 0, a); }
    ell(g, c.x, c.y, s + 12, d + 9, '#e9d7a2', '#b39a5a', 1.6);
    ell(g, c.x, c.y, s, d, '#78c6e0', '#2f6f86', 2.6);
    const gr = g.createRadialGradient(c.x, c.y, 8, c.x, c.y, Math.max(s, d)); gr.addColorStop(0, 'rgba(40,120,170,.55)'); gr.addColorStop(0.7, 'rgba(60,150,190,.2)'); gr.addColorStop(1, 'rgba(60,150,190,0)');
    g.save(); g.beginPath(); g.ellipse(c.x, c.y, s, d, 0, 0, TAU); g.clip(); g.fillStyle = gr; g.fillRect(c.x - s, c.y - d, s * 2, d * 2);
    g.lineWidth = 1.4;
    for (let m = 0; m < 4; m++) { const p = mod(t * 0.12 + m * 0.25, 1); g.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - p)).toFixed(3) + ')'; g.beginPath(); g.ellipse(c.x, c.y, s * (0.15 + p * 0.8), d * (0.15 + p * 0.8), 0, 0, TAU); g.stroke(); }
    for (let i = 0; i < 16; i++) { const a = r() * TAU, rr = Math.sqrt(r()), x = c.x + Math.cos(a) * s * 0.85 * rr, y = c.y + Math.sin(a) * d * 0.85 * rr, tw = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7); g.strokeStyle = 'rgba(255,255,255,' + (0.15 + 0.5 * tw).toFixed(3) + ')'; g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 2, x + 6, y); g.stroke(); }
    for (let i = 0; i < 7; i++) { const a = r() * TAU, rr = 0.35 + 0.5 * r(), x = c.x + Math.cos(a) * s * rr, y = c.y + Math.sin(a) * d * rr, lr = 8 + r() * 6; g.fillStyle = '#4fa24a'; g.strokeStyle = '#1f4a22'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.arc(x, y, lr, a, a + TAU * 0.9); g.closePath(); g.fill(); g.stroke(); if (i % 3 === 0) ell(g, x + 1, y - 1, 2.6, 2.6, '#ffd1e0', '#b04a70', 0.6); }
    g.restore();
    for (let i = 0; i < 22; i++) { const a = r() * TAU, x = c.x + Math.cos(a) * (s + 6), y = c.y + Math.sin(a) * (d + 5); const sw = Math.sin(t * 1.3 + i) * 0.5; g.strokeStyle = '#3f7a35'; g.lineWidth = 1.5; for (let b = -1; b <= 1; b++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + b * 3 + sw, y - 10 - r() * 5); g.stroke(); } if (i % 4 === 0) { g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(x + sw, y - 14, 1.6, 4, 0, 0, TAU); g.fill(); } }
    const n = c.palms || 4;
    for (let m = 0; m < n; m++) { const p = m * TAU / n + 0.35; palm(g, c.x + Math.cos(p) * (s * 0.78), c.y + Math.sin(p) * (d * 0.72), t, 0, m * 1.7); }
    return true;
  }

  /* -------------------------------------------------------------- outlaw camp */
  function tent(g, x, y, w, h, base, shade) {
    g.save(); g.translate(x, y);
    ell(g, 5, 7, w * 0.58, h * 0.62, 'rgba(60,40,15,.25)');
    poly(g, [[-w / 2, -h / 2], [w / 2, -h / 2 + 3], [w / 2, h / 2 - 3], [-w / 2, h / 2]], base, '#2b2418', 2);
    poly(g, [[-w / 2, 0], [w / 2, 0], [w / 2, h / 2 - 3], [-w / 2, h / 2]], shade);
    line(g, -w / 2, 0, w / 2, 0, '#4d3b27', 2); line(g, -w * 0.5, -h * 0.5, w * 0.5, -h * 0.5 + 3, 'rgba(255,255,255,.35)', 1);
    g.strokeStyle = 'rgba(70,50,25,.45)'; g.lineWidth = 0.9; for (let i = 1; i < 6; i++) { const xx = -w / 2 + w * i / 6; g.beginPath(); g.moveTo(xx, -h / 2); g.lineTo(xx, 0); g.moveTo(xx, 0); g.lineTo(xx, h / 2); g.stroke(); }
    poly(g, [[w / 2, -h * 0.28], [w / 2 + 4, 0], [w / 2, h * 0.28]], '#3b2c1a', '#1a130b', 1.2);
    for (const [px, py] of [[-w / 2, -h / 2], [-w / 2, h / 2], [w / 2, -h / 2 + 3], [w / 2, h / 2 - 3]]) ell(g, px, py, 2, 2, '#5a4326', '#1a130b', 0.8);
    g.restore();
  }
  function camp(g, c) {
    const t = performance.now() / 1000;
    g.save(); g.translate(c.x, c.y); g.lineJoin = 'round'; g.lineCap = 'round';
    ell(g, -4, 14, 104, 58, 'rgba(120,90,50,.24)');
    for (const [x, y] of [[-78, -38], [74, -34], [-80, 52], [76, 56]]) ell(g, x, y, 3.5, 2.5, '#8d7a55', '#2b2418', 0.8);
    tent(g, -38, -2, 84, 58, '#dccb9f', '#c4ad78');
    tent(g, 47, 0, 56, 42, '#cdbb8c', '#b3a070');
    for (const [x, y, a, col] of [[10, -38, 0.2, '#6f7f5a'], [-18, -42, -0.1, '#7a5a3a']]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect ? g.roundRect(-13, -5, 26, 10, 4) : g.rect(-13, -5, 26, 10); g.fillStyle = col; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#1d170e'; g.stroke(); line(g, -8, -5, -8, 5, 'rgba(0,0,0,.3)', 1); g.restore(); }
    // crate
    g.fillStyle = '#a9814f'; g.strokeStyle = '#2b1d0e'; g.lineWidth = 2; g.fillRect(38, 24, 31, 25); g.strokeRect(38, 24, 31, 25);
    g.strokeStyle = '#6b4c27'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(38, 24); g.lineTo(69, 49); g.moveTo(69, 24); g.lineTo(38, 49); g.stroke();
    line(g, 40, 27, 66, 27, 'rgba(255,230,180,.4)', 1);
    // fire pit
    const fx = -2, fy = 42;
    g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(fx, fy, 2, fx, fy, 46 + Math.sin(t * 9) * 3); gl.addColorStop(0, 'rgba(255,170,60,.34)'); gl.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gl; g.beginPath(); g.arc(fx, fy, 50, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
    ell(g, fx, fy, 14, 12, '#3a3631', '#1b1814', 1.4);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ell(g, fx + Math.cos(a) * 14, fy + Math.sin(a) * 12, 3.4, 3, i % 2 ? '#8d8a82' : '#a29f95', '#34332f', 1); }
    line(g, fx - 9, fy + 5, fx + 8, fy - 5, '#5a3a20', 3.2); line(g, fx - 8, fy - 5, fx + 9, fy + 5, '#6b4526', 3.2);
    const fl = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3) * 0.08;
    for (const [rad, col] of [[8.5, '#e8541e'], [6.2, '#f6a62b'], [3.6, '#ffe58a']]) { g.beginPath(); g.moveTo(fx - rad * 0.8, fy + 2); g.quadraticCurveTo(fx - rad * 0.9, fy - rad * 1.4 * fl, fx + Math.sin(t * 11) * 1.5, fy - rad * 2.2 * fl); g.quadraticCurveTo(fx + rad * 0.9, fy - rad * 1.4 * fl, fx + rad * 0.8, fy + 2); g.closePath(); g.fillStyle = col; g.fill(); }
    // pennant
    const px = -84, py = -34; line(g, px, py + 12, px, py - 26, '#4d3b27', 2.4);
    const wv = Math.sin(t * 3.4) * 3, wv2 = Math.sin(t * 3.4 + 1.2) * 3;
    g.beginPath(); g.moveTo(px, py - 26); g.quadraticCurveTo(px + 11, py - 25 + wv, px + 22, py - 19 + wv2); g.quadraticCurveTo(px + 11, py - 14 + wv, px, py - 10); g.closePath(); g.fillStyle = '#a8322a'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#2b0d0a'; g.stroke();
    ell(g, px + 8, py - 18 + wv * 0.5, 2.2, 2.2, '#f1e9d0');
    g.restore();
    if (window.__sfPushParticle && Math.random() < 0.06) {
      try { __sfPushParticle({ x: c.x - 2 + (Math.random() - 0.5) * 8, y: c.y + 36, vx: (Math.random() - 0.5) * 14, vy: -26 - Math.random() * 22, life: 0.9, size: 1.6, color: Math.random() < 0.5 ? '#ffb347' : '#ff7a2a' }); } catch (_) { }
    }
    return true;
  }

  /* build every sprite variant in the background so no frame ever pays for it */
  function warm() {
    const jobs = [];
    for (let v = 0; v < 3; v++) { for (const sn of [false, true]) jobs.push(() => sprite('pine' + (sn ? 'S' : 'G') + v, 78, gg => pineArt(gg, v, sn))); for (const pal of ['G', 'A', 'Y']) jobs.push(() => sprite('oak' + pal + v, 78, gg => oakArt(gg, v, pal, 30))); }
    for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) { jobs.push(() => sprite('bushG' + v + k, 52, gg => bushArt(gg, v, false, k))); }
    for (let v = 0; v < 3; v++) jobs.push(() => sprite('bushS' + v + '0', 52, gg => bushArt(gg, v, true, 0)));
    for (let v = 0; v < 4; v++) { jobs.push(() => sprite('rockS' + v, 44, gg => rockArt(gg, v, true, false))); jobs.push(() => sprite('rockG' + v, 44, gg => rockArt(gg, v, false, false))); jobs.push(() => sprite('rockG' + v + 'm', 44, gg => rockArt(gg, v, false, true))); }
    for (let v = 0; v < 3; v++) jobs.push(() => sprite('drock' + v, 34, gg => desertRockArt(gg, v)));
    jobs.push(() => sprite('stumpG', 40, gg => stumpArt(gg, false)), () => sprite('stumpS', 40, gg => stumpArt(gg, true)), () => sprite('sap', 26, saplingArt), () => sprite('smt0', 34, gg => oakArt(gg, 0, 'G', 13)), () => sprite('smt1', 34, gg => oakArt(gg, 1, 'G', 13)), () => weed());
    let i = 0; (function step() { if (i >= jobs.length) return; try { jobs[i++](); } catch (_) { } setTimeout(step, 12); })();
  }
  setTimeout(warm, 600);

  /* ------------------------------------------------------------ dispatcher */
  const TYPES = { tree, bush, rock, stump, sapling, small_tree: smallTree, desert_rock: desertRock, cactus, oasis, outlaw_camp_marker: camp };
  CE.drawWorldObject = function (g, c) {
    const f = TYPES[c && c.type];
    if (!f || bad[c.type] || !window.SF || !SF.on) return false;
    try { g.imageSmoothingEnabled = true; return f(g, c); }
    catch (e) { bad[c.type] = 1; console.warn('V7.96 biome art disabled for', c.type, e); try { g.restore(); } catch (_) { } return false; }
  };

  /* ===================================================== ground decals ===== */
  const CELL = 120, PATCH = 320;
  function biomeAt(x, y) { if (x >= FW()) return 'desert'; if (snowAt(x, y)) return 'snow'; return 'forest'; }

  const D = {};   // decals: (g, x, y, r, t, h)
  D.tuft = (g, x, y, r) => { g.strokeStyle = '#4f9a45'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(x + i * 1.6, y); g.quadraticCurveTo(x + i * 2.8, y - 5, x + i * 3.6 + r() * 2 - 1, y - 8 - r() * 3); } g.stroke(); g.strokeStyle = '#6fb356'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y - 9); g.stroke(); };
  D.clover = (g, x, y, r) => { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * 7, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; for (let k = 0; k < 3; k++) ell(g, px + Math.cos(k * 2.1) * 1.6, py + Math.sin(k * 2.1) * 1.6, 1.7, 1.7, '#78b85a'); if (r() < 0.45) ell(g, px, py, 1.1, 1.1, '#ffffff'); } };
  D.flowers = (g, x, y, r) => { const cols = ['#ffffff', '#ffd23f', '#c78bff', '#ff6f91', '#7cc3ff'], n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 18, py = y + (r() - 0.5) * 14, col = cols[Math.floor(r() * cols.length)]; for (let p = 0; p < 5; p++) ell(g, px + Math.cos(p * TAU / 5) * 1.9, py + Math.sin(p * TAU / 5) * 1.9, 1.4, 1.4, col, 'rgba(40,60,30,.5)', 0.4); ell(g, px, py, 1.1, 1.1, '#f3b42a'); } };
  D.mushroom = (g, x, y, r) => { const n = 1 + Math.floor(r() * 3), cols = ['#c9403a', '#a9743f', '#e8e0cc']; for (let i = 0; i < n; i++) { const px = x + i * 6 + r() * 3, py = y + (r() - 0.5) * 5, rr = 2.6 + r() * 2, col = cols[Math.floor(r() * 3)]; ell(g, px + 1.2, py + 1.6, rr, rr * 0.8, 'rgba(20,30,20,.25)'); ell(g, px, py, rr, rr, col, '#3a1a14', 0.9); if (col === '#c9403a') { ell(g, px - rr * 0.3, py - rr * 0.3, 0.8, 0.8, '#fff'); ell(g, px + rr * 0.35, py + rr * 0.1, 0.6, 0.6, '#fff'); } else ell(g, px - rr * 0.3, py - rr * 0.3, rr * 0.35, rr * 0.25, 'rgba(255,255,255,.4)'); } };
  D.fern = (g, x, y, r) => { const n = 7, rot = r() * TAU; for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; g.save(); g.translate(x, y); g.rotate(a); ell(g, 6, 0, 6.4, 1.9, i % 2 ? '#3f8a47' : '#4f9d52', '#1f4a22', 0.6); line(g, 1, 0, 11, 0, 'rgba(200,240,170,.55)', 0.5); g.restore(); } ell(g, x, y, 1.2, 1.2, '#9fd486'); };
  D.leaves = (g, x, y, r) => { const cols = ['#c9792b', '#d9a13a', '#a4552a', '#8c6a30'], n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) ell(g, x + (r() - 0.5) * 20, y + (r() - 0.5) * 14, 2.6, 1.5, cols[Math.floor(r() * 4)], 'rgba(60,30,10,.5)', 0.5, r() * PI); };
  D.pebbles = (g, x, y, r) => { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 14, py = y + (r() - 0.5) * 10, rr = 1.8 + r() * 2.2; ell(g, px + 0.8, py + 1, rr, rr * 0.75, 'rgba(30,30,30,.2)'); ell(g, px, py, rr, rr * 0.78, '#b4b0a6', '#6d6a62', 0.8, r() * PI); ell(g, px - rr * 0.3, py - rr * 0.3, rr * 0.35, rr * 0.2, 'rgba(255,255,255,.5)'); } };
  D.dirt = (g, x, y, r) => { ell(g, x, y, 14 + r() * 8, 8 + r() * 5, 'rgba(160,120,70,.26)', null, 0, r() * PI); for (let i = 0; i < 3; i++) ell(g, x + (r() - 0.5) * 14, y + (r() - 0.5) * 8, 1.4, 1, 'rgba(110,80,45,.55)'); };
  D.twigs = (g, x, y, r) => { g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = r() * PI, l = 6 + r() * 7, px = x + (r() - 0.5) * 8, py = y + (r() - 0.5) * 6; line(g, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, '#6b4a2b', 1.4); line(g, px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5, px + Math.cos(a + 0.7) * l * 0.8, py + Math.sin(a + 0.7) * l * 0.8, '#6b4a2b', 1); } };
  D.log = (g, x, y, r) => { const l = 26 + r() * 14, w = 8 + r() * 3, a = r() * PI; g.save(); g.translate(x, y); g.rotate(a); ell(g, 2, 3.5, l / 2 + 2, w * 0.7, 'rgba(25,18,10,.22)'); g.beginPath(); g.roundRect ? g.roundRect(-l / 2, -w / 2, l, w, w / 2) : g.rect(-l / 2, -w / 2, l, w); g.fillStyle = '#7a5231'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2b1a0d'; g.stroke(); line(g, -l / 2 + 4, -w * 0.18, l / 2 - 4, -w * 0.18, 'rgba(255,220,170,.28)', 1); g.globalAlpha = 0.85; ell(g, -l * 0.1, -w * 0.15, l * 0.2, w * 0.2, '#6a9a4a'); g.globalAlpha = 1; ell(g, l / 2 - 1, 0, 2.6, w / 2 - 0.6, '#cf9f68', '#6b4a2b', 0.8); g.restore(); };
  D.drift = (g, x, y, r) => { const rx = 14 + r() * 22, ry = 6 + r() * 8, a = (r() - 0.5) * 0.4; ell(g, x + 3, y + 4, rx, ry, 'rgba(150,180,200,.42)', null, 0, a); ell(g, x, y, rx, ry, 'rgba(255,255,255,.9)', null, 0, a); ell(g, x - rx * 0.25, y - ry * 0.3, rx * 0.5, ry * 0.4, '#ffffff', null, 0, a); };
  D.ice = (g, x, y, r) => { const rx = 12 + r() * 14, ry = 7 + r() * 7, a = r() * PI; ell(g, x, y, rx, ry, 'rgba(196,232,246,.8)', '#9fc7d8', 1, a); g.save(); g.translate(x, y); g.rotate(a); line(g, -rx * 0.5, -ry * 0.3, rx * 0.1, -ry * 0.5, 'rgba(255,255,255,.9)', 1.2); line(g, -rx * 0.2, ry * 0.1, rx * 0.5, ry * 0.2, 'rgba(255,255,255,.7)', 0.9); g.strokeStyle = 'rgba(120,170,195,.8)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-rx * 0.1, -ry * 0.1); g.lineTo(rx * 0.3, ry * 0.4); g.moveTo(rx * 0.05, ry * 0.05); g.lineTo(-rx * 0.4, ry * 0.45); g.stroke(); g.restore(); };
  D.frozen = (g, x, y, r) => { g.lineCap = 'round'; g.strokeStyle = '#9a8a58'; g.lineWidth = 1.4; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(x + i * 1.6, y); g.lineTo(x + i * 3, y - 7 - r() * 3); } g.stroke(); for (let i = -2; i <= 2; i++) ell(g, x + i * 3, y - 8.5, 1.1, 0.9, '#ffffff'); ell(g, x, y + 1, 5, 2.2, 'rgba(255,255,255,.85)'); };
  D.snowpeb = (g, x, y, r) => { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 12, py = y + (r() - 0.5) * 8, rr = 2 + r() * 2.2; ell(g, px, py, rr, rr * 0.78, '#9aa4aa', '#4d565c', 0.8, r() * PI); ell(g, px - rr * 0.2, py - rr * 0.3, rr * 0.7, rr * 0.35, '#f6fbfd'); } };
  D.tracks = (g, x, y, r) => { const a = r() * TAU, n = 6; for (let i = 0; i < n; i++) { const d = i * 7, side = i % 2 ? 2.4 : -2.4, px = x + Math.cos(a) * d - Math.sin(a) * side, py = y + Math.sin(a) * d + Math.cos(a) * side; ell(g, px, py, 1.7, 1.2, 'rgba(150,175,190,' + (0.8 - i * 0.08).toFixed(2) + ')', null, 0, a); } };
  D.crystal = (g, x, y, r, t, h) => { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 12, py = y + (r() - 0.5) * 8, s = 2.4 + r() * 2.6, tw = 0.6 + 0.4 * Math.sin(t * 2 + h % 7 + i); poly(g, [[px, py - s * 1.5], [px + s * 0.7, py], [px, py + s * 1.1], [px - s * 0.7, py]], 'rgba(223,244,255,' + tw.toFixed(2) + ')', '#8fc0d6', 0.7); line(g, px, py - s * 1.3, px, py + s * 0.8, 'rgba(255,255,255,.7)', 0.5); } };
  D.snowtwig = (g, x, y, r) => { g.lineCap = 'round'; const a = r() * PI, l = 9 + r() * 8; line(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, '#5a4a38', 1.5); line(g, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.8) * l * 0.8, y + Math.sin(a + 0.8) * l * 0.8, '#5a4a38', 1.1); line(g, x + 1, y - 1.5, x + Math.cos(a) * l + 1, y + Math.sin(a) * l - 1.5, 'rgba(255,255,255,.9)', 1); };
  D.ripple = (g, x, y, r) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(200,170,110,.75)'; g.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const w = 12 + r() * 10 - i * 2; g.beginPath(); g.moveTo(x - w, y + i * 4); g.quadraticCurveTo(x, y + i * 4 - 3 - r() * 2, x + w, y + i * 4); g.stroke(); } };
  D.dpebbles = (g, x, y, r) => { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 14, py = y + (r() - 0.5) * 10, rr = 1.6 + r() * 2; ell(g, px + 0.8, py + 1, rr, rr * 0.75, 'rgba(90,60,20,.2)'); ell(g, px, py, rr, rr * 0.78, '#bda070', '#7a6238', 0.8, r() * PI); ell(g, px - rr * 0.3, py - rr * 0.3, rr * 0.35, rr * 0.2, 'rgba(255,255,255,.45)'); } };
  D.crack = (g, x, y, r) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(150,120,70,.8)'; g.lineWidth = 1; const n = 5; for (let i = 0; i < n; i++) { let a = i / n * TAU + r() * 0.5, px = x, py = y; for (let s = 0; s < 3; s++) { const l = 5 + r() * 7, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); if (r() < 0.5) { g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a + 0.9) * 4, ny + Math.sin(a + 0.9) * 4); g.stroke(); } px = nx; py = ny; a += (r() - 0.5) * 0.9; } } };
  D.bones = (g, x, y, r) => {
    if (r() < 0.38) { ell(g, x + 1, y + 1.5, 5.2, 4.4, 'rgba(60,40,10,.22)'); ell(g, x, y, 5, 4.2, '#efe6cf', '#7a6c48', 0.9); ell(g, x, y + 4, 3, 2, '#e5dbc0', '#7a6c48', 0.8); ell(g, x - 1.8, y - 0.4, 1.1, 1.3, '#3d3322'); ell(g, x + 1.8, y - 0.4, 1.1, 1.3, '#3d3322'); line(g, x, y + 1, x, y + 2.2, '#3d3322', 0.8); }
    else { const a = r() * PI, l = 8 + r() * 5; for (const k of [0, 1]) { const px = x + k * 3, py = y + k * 4; line(g, px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2, '#7a6c48', 3.6); line(g, px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2, '#efe6cf', 2); ell(g, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2, 1.8, 1.8, '#efe6cf', '#7a6c48', 0.7); ell(g, px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2, 1.8, 1.8, '#efe6cf', '#7a6c48', 0.7); } }
  };
  D.dryshrub = (g, x, y, r) => { g.lineCap = 'round'; ell(g, x + 2, y + 3, 9, 5, 'rgba(70,45,15,.2)'); const n = 8, rot = r() * TAU; for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, l = 7 + r() * 5, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; line(g, x, y, ex, ey, '#8a6a3a', 1.4); line(g, x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, x + Math.cos(a + 0.6) * l * 0.95, y + Math.sin(a + 0.6) * l * 0.95, '#8a6a3a', 1); if (i % 2) ell(g, ex, ey, 1.2, 1, '#a8a070'); } ell(g, x, y, 1.6, 1.6, '#5a4326'); };
  D.agave = (g, x, y, r) => { const n = 9, rot = r() * TAU; ell(g, x + 2, y + 3, 11, 8, 'rgba(70,45,15,.2)'); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; g.save(); g.translate(x, y); g.rotate(a); poly(g, [[1, -1.8], [11, 0], [1, 1.8]], i % 2 ? '#5f8f6f' : '#6aa07a', '#2a4a35', 0.8); line(g, 2, 0, 9, 0, 'rgba(220,245,210,.5)', 0.5); g.restore(); } ell(g, x, y, 1.8, 1.8, '#8fbf9a', '#2a4a35', 0.6); };
  D.mound = (g, x, y, r) => { const rx = 12 + r() * 14, ry = 5 + r() * 5; ell(g, x + 3, y + 3, rx, ry, 'rgba(170,135,75,.35)'); ell(g, x, y, rx, ry, 'rgba(244,229,184,.85)'); ell(g, x - rx * 0.2, y - ry * 0.3, rx * 0.55, ry * 0.45, 'rgba(255,248,220,.8)'); };

  const TABLE = {
    forest: [['tuft', 18], ['clover', 12], ['flowers', 15], ['mushroom', 8], ['fern', 9], ['leaves', 10], ['pebbles', 11], ['dirt', 8], ['twigs', 6], ['log', 3]],
    snow: [['drift', 22], ['ice', 8], ['frozen', 12], ['snowpeb', 11], ['tracks', 7], ['crystal', 10], ['snowtwig', 7]],
    desert: [['ripple', 24], ['dpebbles', 14], ['crack', 11], ['bones', 6], ['dryshrub', 14], ['agave', 9], ['mound', 14]]
  };
  const CUM = {}; for (const k in TABLE) { let a = 0; CUM[k] = TABLE[k].map(e => [e[0], a += e[1]]); CUM[k].total = a; }
  const DENS = { forest: 0.5, snow: 0.34, desert: 0.36 };

  let exclude = null;
  function buildExclude() {
    exclude = [];
    try { const tw = window.__sfTown; if (tw && Array.isArray(tw.structures)) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of tw.structures) { x0 = Math.min(x0, s.x - s.halfWidth); x1 = Math.max(x1, s.x + s.halfWidth); y0 = Math.min(y0, s.y - s.halfHeight); y1 = Math.max(y1, s.y + s.halfHeight + 60); } exclude.push([x0 - 30, y0 - 30, x1 + 30, y1 + 30]); } } catch (_) { }
    try { const b = window.__sfBarnExteriorLocation || (typeof barnLocation !== 'undefined' ? barnLocation : null); if (b && isFinite(b.x)) exclude.push([b.x - 200, b.y - 170, b.x + 200, b.y + 170]); } catch (_) { }
  }
  const blocked = (x, y) => { for (const e of exclude) if (x > e[0] && x < e[2] && y > e[1] && y < e[3]) return true; return false; };

  function patches(g, x0, y0, x1, y1) {
    for (let cx = Math.floor(x0 / PATCH); cx <= Math.floor(x1 / PATCH); cx++) for (let cy = Math.floor(y0 / PATCH); cy <= Math.floor(y1 / PATCH); cy++) {
      const h = oh(cx, cy, 91), r = rng(h), px = (cx + r()) * PATCH, py = (cy + r()) * PATCH, b = biomeAt(px, py), q = r();
      if (blocked(px, py)) continue;
      const rx = 60 + r() * 120, ry = 34 + r() * 70, a = r() * PI;
      if (b === 'forest') { g.fillStyle = q < 0.45 ? 'rgba(104,160,72,.17)' : q < 0.8 ? 'rgba(200,236,160,.2)' : 'rgba(176,146,92,.14)'; g.beginPath(); g.ellipse(px, py, rx, ry, a, 0, TAU); g.fill(); }
      else if (b === 'snow') { g.fillStyle = q < 0.55 ? 'rgba(255,255,255,.55)' : 'rgba(170,200,220,.22)'; g.beginPath(); g.ellipse(px, py, rx, ry, a, 0, TAU); g.fill(); if (q >= 0.55) { g.strokeStyle = 'rgba(150,185,205,.28)'; g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, rx * 0.8, PI * 0.1 + a, PI * 0.8 + a); g.stroke(); } }
      else { g.fillStyle = q < 0.5 ? 'rgba(246,232,190,.5)' : 'rgba(186,150,90,.15)'; g.beginPath(); g.ellipse(px, py, rx, ry, a, 0, TAU); g.fill(); if (q < 0.5) { g.strokeStyle = 'rgba(176,138,78,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(px, py, rx * 0.92, ry * 0.92, a, PI * 0.15, PI * 0.75); g.stroke(); } }
    }
  }

  /* the decals are baked once into 512px chunks (hundreds of tiny shapes per screen would
     otherwise be re-rasterised every frame); the chunks are blitted pixel-aligned, so no seams */
  const CH = 512, chunks = new Map();
  let bakeSig = '', bakeBudget = 0;
  function bakeChunk(cx, cy) {
    const cv = document.createElement('canvas'); cv.width = cv.height = CH;
    const g = cv.getContext('2d'); g.translate(-cx * CH, -cy * CH); g.lineJoin = 'round'; g.lineCap = 'round';
    const X0 = cx * CH, Y0 = cy * CH, X1 = X0 + CH, Y1 = Y0 + CH, water = window.__sfGetWaterDepthAt;
    patches(g, X0 - 200, Y0 - 200, X1 + 200, Y1 + 200);
    for (let gx = Math.floor((X0 - 30) / CELL); gx <= Math.floor((X1 + 30) / CELL); gx++) for (let gy = Math.floor((Y0 - 30) / CELL); gy <= Math.floor((Y1 + 30) / CELL); gy++) {
      const h = oh(gx, gy, 17), r = rng(h);
      for (let a = 0; a < 4; a++) {
        const x = (gx + r()) * CELL, y = (gy + r()) * CELL, roll = r(), pick = r();
        const b = biomeAt(x, y); if (roll > DENS[b]) continue;
        if (x < 30 || y < 30 || x > WORLD_WIDTH - 30 || y > WORLD_HEIGHT - 30) continue;
        if (Math.abs(x - FW()) < 26) continue;
        if (blocked(x, y)) continue;
        if (water && water(x, y) > 0) continue;
        const cum = CUM[b], target = pick * cum.total; let name = cum[0][0]; for (const e of cum) { if (target < e[1]) { name = e[0]; break; } }
        const dh = h + a * 977; D[name](g, x, y, rng(dh), 0.7, dh);
      }
    }
    return cv;
  }
  CE.drawGroundDecor = function () {
    if (!window.SF || !SF.on) return;
    if (typeof isTutorial !== 'undefined' && isTutorial) return;
    if (caveInterior || barnInterior || bad.decor) return;
    try {
      const g = ctx;
      buildExclude();
      const sig = String(window.activeWorldId) + '|' + exclude.map(e => e.join(',')).join(';') + '|' + (typeof worldObjects !== 'undefined' && worldObjects ? (worldObjects.__ceId || (worldObjects.__ceId = Math.random().toString(36).slice(2))) : '') + '|' + (typeof surfacePonds !== 'undefined' && Array.isArray(surfacePonds) ? surfacePonds.length : 0);
      if (sig !== bakeSig) { chunks.clear(); bakeSig = sig; }
      const x0 = camera.x - 20, y0 = camera.y - 20, x1 = camera.x + canvas.width + 20, y1 = camera.y + canvas.height + 20;
      const m = g.getTransform(); let budget = 3;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
      for (let cx = Math.floor(x0 / CH); cx <= Math.floor(x1 / CH); cx++) for (let cy = Math.floor(y0 / CH); cy <= Math.floor(y1 / CH); cy++) {
        const key = cx + ',' + cy; let cv = chunks.get(key);
        if (!cv) { if (budget <= 0) continue; budget--; cv = bakeChunk(cx, cy); chunks.set(key, cv); if (chunks.size > 48) chunks.delete(chunks.keys().next().value); }
        else { chunks.delete(key); chunks.set(key, cv); }          // LRU touch
        const dx0 = Math.round(m.e + cx * CH * m.a), dx1 = Math.round(m.e + (cx + 1) * CH * m.a), dy0 = Math.round(m.f + cy * CH * m.d), dy1 = Math.round(m.f + (cy + 1) * CH * m.d);
        g.drawImage(cv, dx0, dy0, dx1 - dx0, dy1 - dy0);
      }
      g.restore();
    } catch (e) { bad.decor = 1; console.warn('V7.96 ground decor disabled', e); try { ctx.restore(); } catch (_) { } }
  };

  /* ===================================================== ambient weather ==== */
  let tumble = null;
  function weed() {
    return sprite('tumble', 30, g => {
      const r = rng(77); g.strokeStyle = '#8a6a3a'; g.lineWidth = 1;
      ell(g, 1.5, 2.5, 11, 9, 'rgba(60,40,10,.18)');
      for (let i = 0; i < 26; i++) { const a = r() * TAU, b = a + 1.4 + r() * 1.6, rad = 6 + r() * 8; g.beginPath(); g.arc(0, 0, rad * 0.8, a, b); g.stroke(); }
      for (let i = 0; i < 8; i++) { const a = r() * TAU; line(g, 0, 0, Math.cos(a) * 9, Math.sin(a) * 9, '#a8864d', 1); }
    });
  }
  let _sl = 0;
  function snowLine() {            // y where the snow biome starts (legacy keeps the constant private)
    if (_sl) return _sl;
    let lo = 0, hi = typeof WORLD_HEIGHT !== 'undefined' ? WORLD_HEIGHT : 17600;
    if (!snowAt(100, hi - 10)) return hi;
    for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (snowAt(100, m)) hi = m; else lo = m; }
    return _sl = Math.round(hi);
  }
  function ambient() {
    if (!window.SF || !SF.on || (typeof isTutorial !== 'undefined' && isTutorial)) return;
    if (typeof gameState === 'undefined' || gameState !== 'GAME' || caveInterior || barnInterior) return;
    const g = ctx, W = canvas.width, H = canvas.height, t = performance.now() / 1000, q = Number(window.__sfAdaptiveRenderQuality) || 0;
    const cxw = camera.x + W / 2, cyw = camera.y + H / 2, F = FW();
    const ss = snowLine();
    const snowK = cxw < F ? Math.max(0, Math.min(1, (cyw - ss + 260) / 520)) : 0;
    const desK = Math.max(0, Math.min(1, (cxw - F + 300) / 600));
    const forK = Math.max(0, 1 - Math.max(snowK, desK));
    g.save();
    if (snowK > 0.02) {
      const n = Math.round((q >= 2 ? 36 : 78) * snowK), wind = 14 + Math.sin(t * 0.37) * 10;
      for (let i = 0; i < n; i++) {
        const sp = 0.6 + (i % 5) * 0.2, x = mod(i * 97.3 + t * (wind * sp) + Math.sin(t * 0.7 + i) * 14, W + 40) - 20, y = mod(i * 53.7 + t * (26 + (i % 7) * 8) * sp, H + 40) - 20, rr = 0.9 + (i % 4) * 0.5;
        g.globalAlpha = (0.5 + (i % 3) * 0.17) * Math.min(1, snowK * 1.4); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (desK > 0.02) {
      const n = Math.round((q >= 2 ? 14 : 34) * desK);
      for (let i = 0; i < n; i++) { const x = mod(i * 131.7 + t * (90 + (i % 5) * 26), W + 80) - 40, y = mod(i * 71.3 + Math.sin(t * 0.8 + i) * 20 + i * 11, H), l = 8 + (i % 4) * 5; g.strokeStyle = 'rgba(236,214,160,' + (0.14 + (i % 3) * 0.06).toFixed(2) + ')'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + 0.8); g.stroke(); }
      if (q < 2 && cxw > F + 200) {
        const s = weed(), sp = 70, lane = H * 0.62, x = mod(t * sp, W + 200) - 100, y = lane + Math.abs(Math.sin(t * 2.2)) * -16 + Math.sin(t * 0.3) * 40;
        g.globalAlpha = 0.9 * desK; g.save(); g.translate(x, y); g.rotate(t * sp / 11); g.drawImage(s.cv, -15, -15, 30, 30); g.restore(); g.globalAlpha = 1;
      }
    }
    if (forK > 0.02) {
      const n = Math.round((q >= 2 ? 8 : 18) * forK);
      for (let i = 0; i < n; i++) { const x = mod(i * 113.1 + Math.sin(t * 0.3 + i * 2) * 60 + t * 6, W + 20) - 10, y = mod(i * 67.9 + Math.cos(t * 0.35 + i) * 40 - t * 4, H + 20) - 10, tw = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 3); g.fillStyle = 'rgba(255,248,190,' + (0.18 + tw * 0.32).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 1.1 + (i % 3) * 0.4, 0, TAU); g.fill(); }
      if (q < 2) {
        const cols = ['#d9a13a', '#c9792b', '#8fbf56'];
        for (let i = 0; i < 6; i++) { const x = mod(i * 217.3 + t * (16 + i * 3) + Math.sin(t + i) * 22, W + 60) - 30, y = mod(i * 141.9 + t * (22 + (i % 3) * 6), H + 60) - 30; g.save(); g.translate(x, y); g.rotate(t * 1.3 + i * 2); g.globalAlpha = 0.8 * forK; ell(g, 0, 0, 3.4, 1.8, cols[i % 3], 'rgba(60,30,10,.5)', 0.5); g.restore(); }
      }
    }
    g.restore();
  }
  CE.wrapGlobal('draw', prev => function () {
    const out = prev.apply(this, arguments);
    try { ambient(); } catch (e) { if (!bad.amb) { bad.amb = 1; console.warn('V7.96 ambient', e); } }
    return out;
  });
})();
