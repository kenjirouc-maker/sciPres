/* ==========================================================================
   V7.96 CAVE ENGINE — surface stations (merchant stall, campfire, workbench,
   furnace, anvil) and dropped items on the ground. Top-down, flat colours with
   dark outlines; fires flicker, smoke and embers rise, anvils spark.
   Hooks (edits/70-stations.py): SFCE.drawInteractable(ctx,o), SFCE.drawGroundItem(ctx,o)
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawInteractable) return;
  const TAU = Math.PI * 2, INK = '#17120d';
  const bad = {};
  function E(g, x, y, rx, ry, fill, lw, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 2; g.strokeStyle = INK; g.stroke(); } }
  function R(g, x, y, w, h, fill, lw, r) { g.beginPath(); if (r && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 2; g.strokeStyle = INK; g.stroke(); } }
  function L(g, x0, y0, x1, y1, col, w) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  function label(g, t, x, y) { g.textAlign = 'center'; g.font = 'bold 11px monospace'; g.fillStyle = '#000'; g.fillText(t, x, y); }
  const emit = (x, y, vx, vy, life, size, color) => { try { if (window.__sfPushParticle) __sfPushParticle({ x, y, vx, vy, life, size, color }); } catch (_) { } };

  function flame(g, x, y, s, t, seed) {
    const fl = 1 + Math.sin(t * 13 + seed) * 0.12 + Math.sin(t * 7.3 + seed * 2) * 0.08;
    for (const [k, col] of [[1, '#e8541e'], [0.72, '#f6a62b'], [0.42, '#ffe58a']]) {
      const r = s * k; g.beginPath(); g.moveTo(x - r * 0.8, y + 2);
      g.quadraticCurveTo(x - r * 0.95, y - r * 1.5 * fl, x + Math.sin(t * 11 + seed) * s * 0.18, y - r * 2.3 * fl);
      g.quadraticCurveTo(x + r * 0.95, y - r * 1.5 * fl, x + r * 0.8, y + 2); g.closePath(); g.fillStyle = col; g.fill();
    }
  }
  function glow(g, x, y, r, a, t) {
    g.save(); g.globalCompositeOperation = 'lighter'; const rr = r + Math.sin(t * 9) * 3, gr = g.createRadialGradient(x, y, 2, x, y, rr);
    gr.addColorStop(0, 'rgba(255,170,60,' + a + ')'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.restore();
  }

  function merchant(g, o) {
    const t = performance.now() / 1000; g.save(); g.translate(o.x, o.y); g.lineJoin = 'round'; g.lineCap = 'round';
    E(g, 4, 8, 44, 30, 'rgba(0,0,0,.2)', 0);
    R(g, -30, -22, 60, 46, '#b98a4e', 2.5, 2);                 // counter
    for (let i = 1; i < 4; i++) L(g, -30, -22 + i * 11.5, 30, -22 + i * 11.5, 'rgba(70,45,15,.45)', 1);
    R(g, -30, -22, 60, 10, '#7a5426', 0); R(g, -30, -22, 60, 46, null, 2.5, 2);
    // striped awning
    const aw = Math.sin(t * 1.4) * 0.8;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.rect(-30 + i * 10, -34 + aw * 0.3, 10, 18); g.fillStyle = i % 2 ? '#f4f0e2' : '#2f6fd0'; g.fill(); }
    g.lineWidth = 2.5; g.strokeStyle = INK; g.strokeRect(-30, -34 + aw * 0.3, 60, 18);
    g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(-30 + i * 10, -16 + aw * 0.3); g.arc(-25 + i * 10, -16 + aw * 0.3, 5, PI0, 0, true); } g.lineWidth = 2; g.stroke();
    g.restore(); label(g, 'SHOP', o.x, o.y - 42);
  }
  const PI0 = Math.PI;

  function campfire(g, o) {
    const t = performance.now() / 1000, r = o.radius || 22; g.save(); g.translate(o.x, o.y); g.lineJoin = 'round'; g.lineCap = 'round';
    E(g, 3, 5, r * 1.15, r * 0.9, 'rgba(0,0,0,.18)', 0); E(g, 0, 0, r * 0.98, r * 0.98, '#3a3631', 2);
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2; E(g, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * 0.2, r * 0.17, i % 2 ? '#8d8a82' : '#a8a59b', 1.8, a); }
    glow(g, 0, 0, r * 2.1, 0.34, t);
    for (const a of [0.5, 2.1, 3.8]) { g.save(); g.rotate(a); R(g, -r * 0.62, -r * 0.1, r * 1.24, r * 0.2, '#6b4526', 1.8, 3); g.restore(); }
    flame(g, 0, r * 0.12, r * 0.42, t, 0); flame(g, -r * 0.25, r * 0.2, r * 0.26, t, 2); flame(g, r * 0.25, r * 0.2, r * 0.26, t, 4);
    g.restore();
    if (Math.random() < 0.09) emit(o.x + (Math.random() - 0.5) * r * 0.6, o.y, (Math.random() - 0.5) * 16, -30 - Math.random() * 26, 0.9, 1.6, Math.random() < 0.5 ? '#ffb347' : '#ff7a2a');
    if (Math.random() < 0.03) emit(o.x + (Math.random() - 0.5) * 8, o.y - r * 0.5, 6 + Math.random() * 8, -16 - Math.random() * 10, 1.8, 4, '#9a9a9a');
    label(g, 'CAMPFIRE', o.x, o.y - r - 6);
  }

  function workbench(g, o) {
    g.save(); g.translate(o.x, o.y); g.lineJoin = 'round'; g.lineCap = 'round';
    E(g, 4, 6, 40, 24, 'rgba(0,0,0,.2)', 0);
    R(g, -32, -20, 64, 40, '#b98a4e', 2.5, 2);
    for (let i = 1; i < 5; i++) L(g, -32, -20 + i * 8, 32, -20 + i * 8, 'rgba(70,45,15,.5)', 1);
    L(g, -20, -20, -20, -12, 'rgba(70,45,15,.5)', 1); L(g, 14, 4, 14, 12, 'rgba(70,45,15,.5)', 1);
    R(g, -32, -20, 64, 40, null, 2.5, 2);
    // vise on the left edge
    R(g, -36, -8, 10, 16, '#5a6168', 2, 1); R(g, -30, -4, 5, 8, '#8a929a', 1.4, 1);
    // saw
    g.save(); g.translate(-6, -8); g.rotate(-0.15); R(g, -16, -4, 32, 8, '#cfd6db', 1.8, 1); for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-15 + i * 3.6, 4); g.lineTo(-13.2 + i * 3.6, 7); g.lineTo(-11.4 + i * 3.6, 4); g.fillStyle = '#9aa3aa'; g.fill(); } R(g, 14, -5, 10, 10, '#7a4f26', 1.8, 3); g.restore();
    // hammer
    g.save(); g.translate(14, 8); g.rotate(0.5); R(g, -12, -2, 24, 4, '#8a5a30', 1.6, 1); R(g, 6, -6, 8, 12, '#5a6168', 1.8, 1); g.restore();
    // nails + plank
    for (const [x, y] of [[-24, 12], [-20, 14], [-16, 11]]) { E(g, x, y, 1.6, 1.6, '#8a929a', 1.2); }
    R(g, 20, -14, 8, 18, '#d4a468', 1.6, 1);
    g.restore(); label(g, 'WORKBENCH', o.x, o.y - 28);
  }

  function furnace(g, o) {
    const t = performance.now() / 1000; g.save(); g.translate(o.x, o.y); g.lineJoin = 'round';
    E(g, 4, 6, 34, 28, 'rgba(0,0,0,.2)', 0);
    R(g, -25, -22, 50, 44, '#8f959a', 3, 2);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = -25 + c * 12.5 + (r % 2 ? 6 : 0); L(g, x, -22 + r * 11, x, -22 + (r + 1) * 11, 'rgba(40,45,50,.45)', 1); L(g, -25, -22 + r * 11, 25, -22 + r * 11, 'rgba(40,45,50,.45)', 1); }
    R(g, -25, -22, 50, 44, null, 3, 2);
    R(g, -18, -27, 36, 8, '#7a8085', 2.2, 1);                      // chimney cap
    g.beginPath(); g.moveTo(-14, 20); g.lineTo(-14, 2); g.quadraticCurveTo(0, -14, 14, 2); g.lineTo(14, 20); g.closePath(); g.fillStyle = '#1d1714'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    glow(g, 0, 8, 36, 0.3, t); flame(g, 0, 17, 8, t, 1); flame(g, -6, 18, 5, t, 3); flame(g, 6, 18, 5, t, 5);
    g.restore();
    if (Math.random() < 0.05) emit(o.x + (Math.random() - 0.5) * 10, o.y - 28, 4 + Math.random() * 6, -20 - Math.random() * 14, 1.8, 4, '#9a9a9a');
    label(g, 'FURNACE', o.x, o.y - 36);
  }

  function anvil(g, o) {
    g.save(); g.translate(o.x, o.y); g.lineJoin = 'round'; g.lineCap = 'round';
    E(g, 4, 6, 34, 20, 'rgba(0,0,0,.22)', 0);
    R(g, -10, -2, 20, 24, '#4a4f55', 2.5, 2);                       // base
    g.beginPath(); g.moveTo(-30, -10); g.lineTo(18, -16); g.lineTo(24, -8); g.lineTo(14, 2); g.lineTo(-6, 4); g.lineTo(-30, -2); g.closePath();
    g.fillStyle = '#717b84'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-26, -9); g.lineTo(16, -14); g.lineTo(18, -11); g.lineTo(-26, -6); g.closePath(); g.fillStyle = '#b2bcc5'; g.fill();
    L(g, -4, -8, 12, -9, '#3a424a', 1.2);
    g.restore();
    if (Math.random() < 0.012) for (let i = 0; i < 4; i++) emit(o.x + 4, o.y - 12, (Math.random() - 0.3) * 70, -30 - Math.random() * 40, 0.5, 1.4, '#ffd23a');
    label(g, 'ANVIL', o.x, o.y - 26);
  }

  function grinder(g, o) {
    const t = performance.now() / 1000, r = o.radius || 34, run = (typeof o.__ceRun === 'number' && o.__ceRun > performance.now()) ? 1 : 0;
    g.save(); g.translate(o.x, o.y); g.lineJoin = 'round'; g.lineCap = 'round';
    E(g, 5, 8, 40, 30, 'rgba(0,0,0,.22)', 0);
    R(g, -26, 6, 52, 22, '#6a737b', 3, 2);                               // base plate
    for (const x of [-20, 20]) E(g, x, 17, 2.4, 2.4, '#b2bcc5', 1.4);
    // hopper (funnel seen from above)
    g.beginPath(); g.moveTo(-22, -4); g.lineTo(22, -4); g.lineTo(14, -26); g.lineTo(-14, -26); g.closePath(); g.fillStyle = '#8a929a'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-12, -24); g.lineTo(12, -24); g.lineTo(16, -6); g.lineTo(-16, -6); g.closePath(); g.fillStyle = '#2a2f34'; g.fill();
    g.save(); g.beginPath(); g.rect(-12, -24, 24, 20); g.clip();
    for (let i = 0; i < 4; i++) { const a = t * (run ? 7 : 1.2) + i * 1.57; E(g, Math.cos(a) * 6, -14 + Math.sin(a) * 4, 4, 2.4, i % 2 ? '#aab4bc' : '#717b84', 1.2, a); }
    g.restore();
    L(g, -20, -5, -14, -25, 'rgba(255,255,255,.45)', 1.6);
    // body + gauge
    R(g, -22, -4, 44, 12, '#717b84', 2.5, 2); R(g, -22, -4, 44, 4, '#aab4bc', 0);
    R(g, -22, -4, 44, 12, null, 2.5, 2);
    E(g, -10, 2, 3.4, 3.4, '#f4f4f4', 1.6); L(g, -10, 2, -10 + Math.cos(t * (run ? 9 : 0.8)) * 2.6, 2 + Math.sin(t * (run ? 9 : 0.8)) * 2.6, '#c93f3a', 1.2);
    // spout + crank handle
    R(g, 20, 8, 12, 8, '#4a4f55', 2.2, 1); E(g, 30, 18, 4, 3, '#7a1f1f', 1.4);
    const ca = t * (run ? 8 : 0.6);
    E(g, 26, -10, 5, 5, '#4a4f55', 2); L(g, 26, -10, 26 + Math.cos(ca) * 13, -10 + Math.sin(ca) * 13, INK, 4.4); L(g, 26, -10, 26 + Math.cos(ca) * 13, -10 + Math.sin(ca) * 13, '#aab4bc', 2); E(g, 26 + Math.cos(ca) * 13, -10 + Math.sin(ca) * 13, 3.6, 3.6, '#c93f3a', 1.8);
    g.restore(); label(g, 'GRINDER', o.x, o.y - r - 6);
  }

  const T = { grinder, base: grinder, merchant, campfire, workbench, furnace, anvil };
  CE.drawInteractable = function (g, o) {
    const f = T[o && o.type]; if (!f || bad[o.type] || !window.SF || !SF.on) return false;
    try { f(g, o); return true; } catch (e) { bad[o.type] = 1; console.warn('V7.96 station art disabled', o.type, e); try { g.restore(); } catch (_) { } return false; }
  };

  /* dropped items: the same hand-drawn icon, bobbing slightly, with a soft shadow */
  CE.drawGroundItem = function (g, o) {
    if (bad.gi || !window.SF || !SF.on || !CE.itemImage) return false;
    try {
      const im = CE.itemImage(o.type); if (!im) return false;
      const t = performance.now() / 1000, sd = ((o.id | 0) + (o.x * 7 + o.y * 13)) | 0, bob = Math.sin(t * 2.2 + sd) * 1.2;
      g.save(); g.translate(0, -3 + bob); g.rotate(((sd % 13) - 6) * 0.03); g.imageSmoothingEnabled = true; g.drawImage(im, -9, -9, 18, 18); g.restore();
      return true;
    } catch (e) { bad.gi = 1; console.warn('V7.96 ground items disabled', e); return false; }
  };
})();
