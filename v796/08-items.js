/* ==========================================================================
   V7.96 CAVE ENGINE — item art. One shared description of every ore / bar /
   stone shape feeds BOTH the inventory icons (SVG) and the in-world drop models
   (canvas), so a stack in the hotbar looks exactly like the lump on the floor.
   Minimal flat style: ink outline, one lit facet, one shaded facet, few flecks.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.itemArt) return;
  const INK = '#15110e';

  /* all shapes live in a 32 x 24 box */
  const ROCK = {
    body: [[4, 15], [6, 8], [12, 4], [20, 3], [27, 7], [29, 14], [24, 20], [14, 21]],
    hi: [[6, 8], [12, 4], [20, 3], [15, 9], [8, 12]],
    lo: [[29, 14], [24, 20], [14, 21], [18, 15], [26, 12]],
    crease: [[15, 9], [18, 15], [14, 21]]
  };
  const STONE = {
    body: [[3, 16], [6, 9], [13, 5], [22, 6], [28, 11], [28, 18], [17, 21], [7, 20]],
    hi: [[6, 9], [13, 5], [22, 6], [15, 10], [8, 13]],
    lo: [[28, 11], [28, 18], [17, 21], [19, 15], [25, 12]],
    crease: [[15, 10], [19, 15], [17, 21]]
  };
  const BAR = {
    top: [[6, 12], [10, 5], [24, 5], [28, 12]],
    front: [[6, 12], [28, 12], [26, 20], [8, 20]],
    shade: [[27, 12], [28, 12], [26, 20], [24.5, 20]]
  };

  /* palette per item: base / lit / shaded, plus flecks [x, y, r, colour, shape] */
  const ART = {
    stone: { shape: STONE, base: '#8a8e91', hi: '#c0c5c8', lo: '#575c60', flecks: [[11, 14, 1.4, '#6a6f73', 'dot'], [21, 15, 1.2, '#b0b5b8', 'dot']], crack: true },
    copper_ore: { shape: ROCK, base: '#b86a2e', hi: '#eba466', lo: '#6e3813', flecks: [[11, 15, 2, '#4fbf9a', 'gem'], [21, 11, 1.8, '#4fbf9a', 'gem'], [23, 16.5, 1.4, '#ffd09a', 'gem']] },
    iron_ore: { shape: ROCK, base: '#7e665b', hi: '#c4b2a6', lo: '#473530', flecks: [[10, 15, 1.8, '#b4592f', 'gem'], [20, 12, 2, '#cf6f3c', 'gem'], [24, 16, 1.3, '#7b3a20', 'gem']] },
    silver_ore: { shape: ROCK, base: '#a9b6c6', hi: '#f2f7fc', lo: '#6a7c94', flecks: [[10, 10, 2.2, '#ffffff', 'star'], [22, 12, 2.6, '#e6f6ff', 'star'], [16, 17, 1.5, '#ffffff', 'star']] },
    lead_ore: { shape: ROCK, base: '#5f6f88', hi: '#a6b6cf', lo: '#2f3847', flecks: [[11, 14, 1.7, '#d9ac48', 'dot'], [21, 12, 1.5, '#d9ac48', 'dot'], [18, 18, 1.2, '#cbd5e6', 'dot']] },
    copper_bar: { shape: BAR, base: '#c07236', hi: '#f2b078', lo: '#7a4118', shine: '#ffd9ae' },
    iron_bar: { shape: BAR, base: '#7f8890', hi: '#d5dbe0', lo: '#4a5158', shine: '#f2f5f7' },
    silver_bar: { shape: BAR, base: '#b7c3d1', hi: '#ffffff', lo: '#7587a0', shine: '#ffffff' },
    lead_bar: { shape: BAR, base: '#67737c', hi: '#adb9bf', lo: '#38424a', shine: '#dfe7ea' },
    gold_bar: { shape: BAR, base: '#d6a727', hi: '#ffe27a', lo: '#8f6a10', shine: '#fff3b0' }
  };
  const TYPES = new Set(Object.keys(ART));

  /* ---------------------------------------------------------------- SVG icons */
  const poly = (a, fill, extra) => '<polygon points="' + a.map(p => p.join(',')).join(' ') + '" fill="' + fill + '" ' + (extra || 'stroke="none"') + '/>';
  const star = (x, y, r, col) => '<path d="M' + x + ' ' + (y - r * 1.5) + 'L' + (x + r * 0.5) + ' ' + (y - r * 0.5) + 'L' + (x + r * 1.5) + ' ' + y + 'L' + (x + r * 0.5) + ' ' + (y + r * 0.5) + 'L' + x + ' ' + (y + r * 1.5) + 'L' + (x - r * 0.5) + ' ' + (y + r * 0.5) + 'L' + (x - r * 1.5) + ' ' + y + 'L' + (x - r * 0.5) + ' ' + (y - r * 0.5) + 'Z" fill="' + col + '"/>';
  function svgFor(id) {
    const A = ART[id], S = A.shape; let b = '';
    if (S === BAR) {
      b += poly(S.front, A.base, 'stroke="none"') + poly(S.shade, A.lo) + poly(S.top, A.hi);
      b += '<path d="M9 15.5H25" stroke="' + A.lo + '" stroke-width="1.4" fill="none"/><path d="M10 7.2L22 7.2" stroke="' + A.shine + '" stroke-width="1.6" fill="none"/>';
      b += '<path d="M6 12H28" stroke="' + INK + '" stroke-width="1.2" fill="none"/>';
      b += '<polygon points="' + [S.top[0], S.top[1], S.top[2], S.top[3], [26, 20], [8, 20]].map(p => p.join(',')).join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="2"/>';
    } else {
      b += poly(S.body, A.base) + poly(S.hi, A.hi) + poly(S.lo, A.lo);
      b += '<path d="M' + S.crease.map(p => p[0] + ' ' + p[1]).join('L') + '" stroke="' + INK + '" stroke-width="1" stroke-opacity=".55" fill="none"/>';
      for (const f of A.flecks || []) b += f[4] === 'star' ? star(f[0], f[1], f[2] * 0.7, f[3]) : f[4] === 'gem' ? '<polygon points="' + f[0] + ',' + (f[1] - f[2]) + ' ' + (f[0] + f[2]) + ',' + f[1] + ' ' + f[0] + ',' + (f[1] + f[2]) + ' ' + (f[0] - f[2]) + ',' + f[1] + '" fill="' + f[3] + '" stroke="' + INK + '" stroke-width=".8"/>' : '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="' + f[2] + '" fill="' + f[3] + '"/>';
      if (A.crack) b += '<path d="M12 9L14 13L12 17" stroke="' + INK + '" stroke-width="1.1" stroke-opacity=".6" fill="none"/>';
      b += '<polygon points="' + S.body.map(p => p.join(',')).join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="2"/>';
    }
    return '<svg class="item-svg" viewBox="0 0 32 24" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">' + b + '</svg>';
  }

  /* ------------------------------------------------------------ canvas model */
  const P2D = new Map();
  function path2(a) { const p = new Path2D(); a.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
  function paths(S) {
    let c = P2D.get(S); if (c) return c;
    c = {}; for (const k of Object.keys(S)) c[k] = path2(S[k]); P2D.set(S, c); return c;
  }
  /* draws item `id` centred on (0,0) at scale s (1 = 32 px wide icon) */
  function drawItemModel(g, id, s, t, seed) {
    const A = ART[id]; if (!A) return false;
    const S = A.shape, P = paths(S);
    g.save(); g.scale(s, s); g.translate(-16, -12);
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (S === BAR) {
      g.fillStyle = A.base; g.fill(P.front);
      g.fillStyle = A.lo; g.fill(P.shade);
      g.fillStyle = A.hi; g.fill(P.top);
      g.strokeStyle = A.lo; g.lineWidth = 1.2; g.beginPath(); g.moveTo(9, 15.5); g.lineTo(25, 15.5); g.stroke();
      g.strokeStyle = A.shine; g.lineWidth = 1.6; g.beginPath(); g.moveTo(10, 7.2); g.lineTo(22, 7.2); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.moveTo(6, 12); g.lineTo(28, 12); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.moveTo(6, 12); g.lineTo(10, 5); g.lineTo(24, 5); g.lineTo(28, 12); g.lineTo(26, 20); g.lineTo(8, 20); g.closePath(); g.stroke();
    } else {
      g.fillStyle = A.base; g.fill(P.body);
      g.fillStyle = A.hi; g.fill(P.hi);
      g.fillStyle = A.lo; g.fill(P.lo);
      g.strokeStyle = 'rgba(21,17,14,.5)'; g.lineWidth = 1; g.beginPath(); S.crease.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
      for (const f of A.flecks || []) {
        g.fillStyle = f[3];
        if (f[4] === 'gem') { g.beginPath(); g.moveTo(f[0], f[1] - f[2]); g.lineTo(f[0] + f[2], f[1]); g.lineTo(f[0], f[1] + f[2]); g.lineTo(f[0] - f[2], f[1]); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke(); }
        else if (f[4] === 'star') { const r = f[2] * 0.7; g.beginPath(); g.moveTo(f[0], f[1] - r * 1.5); g.lineTo(f[0] + r * 0.5, f[1] - r * 0.5); g.lineTo(f[0] + r * 1.5, f[1]); g.lineTo(f[0] + r * 0.5, f[1] + r * 0.5); g.lineTo(f[0], f[1] + r * 1.5); g.lineTo(f[0] - r * 0.5, f[1] + r * 0.5); g.lineTo(f[0] - r * 1.5, f[1]); g.lineTo(f[0] - r * 0.5, f[1] - r * 0.5); g.closePath(); g.fill(); }
        else { g.beginPath(); g.arc(f[0], f[1], f[2], 0, Math.PI * 2); g.fill(); }
      }
      g.strokeStyle = INK; g.lineWidth = 2; g.stroke(P.body);
    }
    // travelling glint on the shiny ones
    if (id === 'silver_ore' || id === 'copper_ore' || S === BAR) {
      const ph = (t * 0.6 + ((seed || 0) % 89) / 89) % 1;
      if (ph < 0.2) {
        const k = Math.sin(ph / 0.2 * Math.PI), x = 11 + (ph / 0.2) * 12, y = S === BAR ? 8 : 9;
        g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,' + (0.9 * k) + ')'; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(x - 3.5 * k, y); g.lineTo(x + 3.5 * k, y); g.moveTo(x, y - 3.5 * k); g.lineTo(x, y + 3.5 * k); g.stroke(); g.globalCompositeOperation = 'source-over';
      }
    }
    g.restore();
    return true;
  }

  /* ------------------------------------------------- ground drops inside caves */
  const GLOW = { copper_ore: [255, 170, 90], iron_ore: [210, 150, 120], silver_ore: [200, 235, 255], lead_ore: [150, 175, 220], gold_bar: [255, 215, 110], silver_bar: [200, 235, 255], copper_bar: [255, 170, 90] };
  CE.ownsItem = function (o) {
    if (!o || !TYPES.has(o.type)) return false;
    try { const c = caveInterior && !barnInterior && caves[activeCaveIndex]; return !!(c && c.__ce); } catch (_) { return false; }
  };
  CE.drawGroundItems = function (g, c, inV, t, addLight) {
    if (!Array.isArray(groundItems)) return;
    for (const o of groundItems) {
      if (!o || !TYPES.has(o.type) || !isFinite(o.x) || !isFinite(o.y)) continue;
      const x = o.x - c.x, y = o.y - c.y;
      if (!inV(x, y, 30)) continue;
      const sd = (o.id | 0) + ((x * 7 + y * 13) | 0), bob = Math.sin(t * 2.2 + sd) * 1.4, big = o.type.endsWith("_bar") ? 0.78 : 0.86;
      g.save(); g.translate(x, y);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0, 7, 11, 4.2, 0, 0, Math.PI * 2); g.fill();
      g.translate(0, -2 + bob); g.rotate(((sd % 13) - 6) * 0.025);
      drawItemModel(g, o.type, big, t, sd);
      g.restore();
      const gl = GLOW[o.type]; if (gl) addLight(x, y, 70, 0.28, gl);
    }
  };

  /* ------------------------------------------------------- icon installation */
  CE.installItemIcons = function () {
    let n = 0;
    try {
      for (const id of TYPES) {
        const svg = svgFor(id);
        if (typeof SVGS !== 'undefined' && SVGS[id] !== svg) { SVGS[id] = svg; n++; }
        if (typeof itemData !== 'undefined' && itemData[id] && itemData[id].icon !== svg) { itemData[id].icon = svg; n++; }
      }
      if (n && typeof updateInventoryUI === 'function') { try { updateInventoryUI(); } catch (_) { } }
    } catch (e) { console.warn('V7.96 item icons', e); }
    return n;
  };
  CE.itemArt = { ART, TYPES, svgFor, drawItemModel };
})();
