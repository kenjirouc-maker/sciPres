/* ==========================================================================
   V7.96 CAVE ENGINE — surface cave entrance. Same footprint as before
   (so nothing that collides or interacts with it moves), redrawn with real
   rock faces: lit upper-left, shaded lower-right, a lintel over a deep mouth,
   biome dressing (moss / snow caps + icicles / sandstone strata) and a slow
   breath of cool air out of the opening.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawEntrance) return;
  const TAU = Math.PI * 2, INK = '#101010';
  const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function rngFor(x, y) { let s = ((x * 73856093) ^ (y * 19349663)) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  const PAL = {
    forest: { rock: '#9a9a96', hi: '#c9c9c2', lo: '#6d6d6a', stone: '#888884', stoneHi: '#b8b8b2', ink: INK, mouth: ['#26262a', '#0c0c0e'], lip: '#6a6a66' },
    snow: { rock: '#c9dae4', hi: '#f2fafe', lo: '#8fa9b8', stone: '#b4cad6', stoneHi: '#eaf6fb', ink: '#3d5766', mouth: ['#1f2b36', '#080d12'], lip: '#7d97a6' },
    desert: { rock: '#d9b97a', hi: '#f2dca0', lo: '#a07c3f', stone: '#cba765', stoneHi: '#ecd08f', ink: '#5e4521', mouth: ['#2a2016', '#0e0a06'], lip: '#9c7a42' }
  };

  function blob(g, x, y, rx, ry, rn, fill, hi, lo, inkc, lw) {
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = (i + rn() * 0.4) / n * TAU, k = 0.82 + rn() * 0.3; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    g.fillStyle = fill; g.fill();
    g.save(); g.clip();
    g.fillStyle = lo; g.beginPath(); g.ellipse(x + rx * 0.35, y + ry * 0.55, rx * 0.95, ry * 0.7, 0, 0, TAU); g.fill();
    g.fillStyle = hi; g.beginPath(); g.ellipse(x - rx * 0.32, y - ry * 0.4, rx * 0.62, ry * 0.45, -0.3, 0, TAU); g.fill();
    g.restore();
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    g.strokeStyle = inkc; g.lineWidth = lw || 2; g.stroke();
  }

  CE.drawEntrance = function (o) {
    const g = ctx; if (!g || !o) return;
    const c = Array.isArray(caves) ? caves.find(v => v && (String(v.id) === String(o.caveId) || String(v.id) === String(o.id))) : null;
    const desert = !!(c && c.desertCave) || (typeof isDesertBiome === 'function' && isDesertBiome(o.x, o.y));
    const snow = !desert && typeof window.isSnowBiome === 'function' && window.isSnowBiome(o.x, o.y);
    const kind = desert ? 'desert' : snow ? 'snow' : 'forest', P = PAL[kind];
    const x = o.x, y = o.y, rn = rngFor(Math.round(x), Math.round(y)), t = performance.now() / 1000;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    // ground shadow
    g.fillStyle = 'rgba(0,0,0,.20)'; g.beginPath(); g.ellipse(x + 4, y + 33, 82, 24, 0, 0, TAU); g.fill();
    // soft ground ring so the mass sits in the terrain
    g.fillStyle = kind === 'forest' ? 'rgba(60,90,50,.22)' : kind === 'snow' ? 'rgba(170,200,220,.28)' : 'rgba(150,115,55,.2)';
    g.beginPath(); g.ellipse(x, y + 30, 92, 26, 0, 0, TAU); g.fill();

    // main mass
    const body = [[-64, 34], [-77, 2], [-63, -32], [-45, -58], [-18, -77], [14, -73], [44, -56], [67, -22], [76, 10], [62, 40]];
    g.beginPath(); body.forEach((p, i) => i ? g.lineTo(x + p[0], y + p[1]) : g.moveTo(x + p[0], y + p[1])); g.closePath();
    g.fillStyle = P.rock; g.fill();
    g.save(); g.clip();
    g.fillStyle = P.lo; g.beginPath(); g.moveTo(x + 10, y - 80); g.lineTo(x + 90, y - 30); g.lineTo(x + 90, y + 50); g.lineTo(x + 20, y + 50); g.lineTo(x + 38, y - 10); g.closePath(); g.fill();
    g.fillStyle = P.hi; g.beginPath(); g.moveTo(x - 80, y - 10); g.lineTo(x - 52, y - 62); g.lineTo(x - 14, y - 82); g.lineTo(x - 26, y - 46); g.lineTo(x - 56, y - 14); g.closePath(); g.fill();
    // strata / cracks
    g.strokeStyle = desert ? 'rgba(120,84,36,.55)' : kind === 'snow' ? 'rgba(80,115,135,.45)' : 'rgba(40,40,40,.35)'; g.lineWidth = 1.6;
    const lines = desert ? [-52, -36, -18, 0, 20] : [-48, -22, 6];
    for (const yy of lines) { g.beginPath(); g.moveTo(x - 80, y + yy + rn() * 4); g.quadraticCurveTo(x - 40, y + yy - 4 + rn() * 6, x - 24, y + yy + 2); g.moveTo(x + 28, y + yy + 3); g.quadraticCurveTo(x + 52, y + yy - 4, x + 80, y + yy + rn() * 5); g.stroke(); }
    if (!desert) { g.beginPath(); g.moveTo(x - 46, y - 56); g.lineTo(x - 38, y - 44); g.lineTo(x - 44, y - 34); g.moveTo(x + 44, y - 44); g.lineTo(x + 34, y - 32); g.lineTo(x + 40, y - 20); g.stroke(); }
    g.restore();
    g.beginPath(); body.forEach((p, i) => i ? g.lineTo(x + p[0], y + p[1]) : g.moveTo(x + p[0], y + p[1])); g.closePath();
    g.strokeStyle = P.ink; g.lineWidth = 4; g.stroke();

    // mouth
    const mg = g.createLinearGradient(0, y - 62, 0, y + 36); mg.addColorStop(0, P.mouth[0]); mg.addColorStop(1, P.mouth[1]);
    g.beginPath(); g.moveTo(x - 38, y + 36); g.quadraticCurveTo(x - 49, y - 5, x - 31, y - 35); g.quadraticCurveTo(x, y - 69, x + 31, y - 35); g.quadraticCurveTo(x + 49, y - 5, x + 38, y + 36); g.closePath();
    g.fillStyle = mg; g.fill();
    g.save(); g.clip();
    // rock face inside the mouth fades into black
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(x, y + 8, 30, 50, 0, 0, TAU); g.fill();
    // a slow breath of cool air
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.22 + i / 3) % 1;
      g.fillStyle = 'rgba(' + (kind === 'desert' ? '255,235,190' : '215,235,250') + ',' + (0.18 * Math.sin(ph * Math.PI)) + ')';
      g.beginPath(); g.ellipse(x + Math.sin(t * 0.7 + i * 2) * 5, y + 30 - ph * 26, 18 + ph * 10, 5 + ph * 3, 0, 0, TAU); g.fill();
    }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x - 38, y + 36); g.quadraticCurveTo(x - 49, y - 5, x - 31, y - 35); g.quadraticCurveTo(x, y - 69, x + 31, y - 35); g.quadraticCurveTo(x + 49, y - 5, x + 38, y + 36); g.stroke();
    // lit lintel stones around the arch
    g.strokeStyle = P.lip; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 42, y + 8); g.quadraticCurveTo(x - 52, y - 22, x - 32, y - 42); g.quadraticCurveTo(x, y - 74, x + 32, y - 42); g.stroke();
    // threshold slab
    g.fillStyle = P.stone; g.strokeStyle = P.ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 36, y + 34); g.lineTo(x + 36, y + 34); g.lineTo(x + 44, y + 42); g.lineTo(x - 44, y + 42); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = P.stoneHi; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 33, y + 36); g.lineTo(x + 30, y + 36); g.stroke();

    // boulders framing the opening
    const rocks = [[-56, -5, 18, 12], [-43, -45, 15, 10], [45, -12, 20, 13], [38, 18, 16, 9], [-18, -63, 12, 8], [20, -57, 14, 9]];
    for (const r of rocks) blob(g, x + r[0], y + r[1], r[2], r[3], rn, P.stone, P.stoneHi, P.lo, P.ink, 2.2);

    // biome dressing
    if (kind === 'forest') {
      g.fillStyle = '#4f8a43'; g.strokeStyle = '#223f1d'; g.lineWidth = 1.4;
      for (const m of [[-60, -14, 12, 5], [-40, -52, 12, 4.5], [40, -50, 11, 4], [52, 4, 13, 5], [-6, -72, 10, 4], [-50, 26, 11, 4]]) { g.beginPath(); g.ellipse(x + m[0], y + m[1], m[2], m[3], -0.2, 0, TAU); g.fill(); g.stroke(); }
      g.strokeStyle = '#2f6a2c'; g.lineWidth = 2;
      for (const tf of [[-70, 36], [66, 38], [-30, 44], [30, 46], [-82, 12], [82, 28]]) for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + tf[0], y + tf[1]); g.lineTo(x + tf[0] + k * 4, y + tf[1] - 9 - (k ? 0 : 3)); g.stroke(); }
      // hanging roots over the lintel
      g.strokeStyle = '#5b4026'; g.lineWidth = 1.6; for (const rx of [-18, 4, 20]) { g.beginPath(); g.moveTo(x + rx, y - 62 + Math.abs(rx) * 0.3); g.quadraticCurveTo(x + rx + 3, y - 52, x + rx - 1, y - 44); g.stroke(); }
    } else if (kind === 'snow') {
      g.fillStyle = '#ffffff'; g.strokeStyle = '#9fc0d0'; g.lineWidth = 1.5;
      for (const r of [[-45, -53, 20, 7], [-17, -71, 16, 6], [23, -62, 20, 7], [48, -29, 18, 6], [-62, -11, 13, 5], [60, 16, 12, 4]]) { g.beginPath(); g.ellipse(x + r[0], y + r[1], r[2], r[3], -0.1, 0, TAU); g.fill(); g.stroke(); }
      // icicles along the lintel
      g.fillStyle = '#e8f6ff'; g.strokeStyle = '#7ea8bd'; g.lineWidth = 1.1;
      for (const ic of [[-26, -45, 9], [-14, -53, 12], [-2, -58, 7], [12, -55, 11], [24, -47, 8], [32, -38, 6]]) { g.beginPath(); g.moveTo(x + ic[0] - 2.4, y + ic[1]); g.lineTo(x + ic[0] + 2.4, y + ic[1]); g.lineTo(x + ic[0], y + ic[1] + ic[2]); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x, y + 40, 62, 8, 0, 0, TAU); g.fill();
    } else {
      const cactus = (cx, cy, sc) => { g.save(); g.translate(cx, cy); g.scale(sc, sc); g.strokeStyle = '#1f4f35'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 16); g.lineTo(0, -17); g.moveTo(0, -2); g.lineTo(-8, -2); g.lineTo(-8, -10); g.moveTo(0, 5); g.lineTo(8, 5); g.lineTo(8, -4); g.stroke(); g.strokeStyle = '#3f8a5a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 16); g.lineTo(0, -17); g.moveTo(0, -2); g.lineTo(-8, -2); g.lineTo(-8, -10); g.moveTo(0, 5); g.lineTo(8, 5); g.lineTo(8, -4); g.stroke(); g.strokeStyle = '#a8d6a0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -14); g.lineTo(-1, 12); g.stroke(); g.restore(); };
      cactus(x - 80, y + 17, 0.92); cactus(x + 81, y + 20, 0.78);
      // sand drifted against the base
      g.fillStyle = 'rgba(236,206,140,.85)'; g.beginPath(); g.ellipse(x - 52, y + 40, 34, 7, 0, 0, TAU); g.ellipse(x + 54, y + 41, 30, 6, 0, 0, TAU); g.fill();
    }
    // loose pebbles
    for (let i = 0; i < 5; i++) { const px = x + (rn() - 0.5) * 150, py = y + 36 + rn() * 14, r = 1.6 + rn() * 2.2; g.beginPath(); g.ellipse(px, py, r * 1.3, r, 0, 0, TAU); g.fillStyle = P.stone; g.fill(); g.strokeStyle = P.ink; g.lineWidth = 1; g.stroke(); }
    g.restore();
  };

  try {
    if (typeof window.__sfDrawCaveEntranceModel === 'function' && !window.__sfDrawCaveEntranceModel.__ce796) {
      const w = function (o) { try { return CE.drawEntrance(o); } catch (e) { if (!CE._warnEnt) { CE._warnEnt = 1; console.warn('V7.96 entrance', e); } } };
      w.__ce796 = true; window.__sfDrawCaveEntranceModel = w;
    }
  } catch (_) { }
})();
