/* ==========================================================================
   V7.96 CAVE ENGINE — world-wide combat effects: shotgun muzzle flash, smoke,
   spark spray and ejected shells; dynamite fireball, shockwave, debris and
   camera shake on the surface. (Caves keep their own richer blast FX.)
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.fx11) return; CE.fx11 = true;
  const TAU = Math.PI * 2, fl = [], seen = new WeakSet();
  let shake = 0, lastT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function push(p) { try { if (typeof window.__sfPushParticle === 'function') window.__sfPushParticle(p); else if (Array.isArray(particles)) particles.push(p); } catch (_) { } }
  const inCE = () => { try { const c = caveInterior && caves[activeCaveIndex]; return !!(c && c.__ce); } catch (_) { return false; } };

  function muzzle(x, y, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    fl.push({ k: 'flash', x, y, a: ang, life: 0.09, max: 0.09, len: rnd(26, 36) });
    for (let i = 0; i < 7; i++) { const a = ang + rnd(-0.28, 0.28), v = rnd(180, 420); push({ x: x + c * 6, y: y + s * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.12, 0.28), size: rnd(1.2, 2.4), color: Math.random() < 0.5 ? '#ffd45a' : '#ff9a2e' }); }
    for (let i = 0; i < 4; i++) { const a = ang + rnd(-0.5, 0.5), v = rnd(25, 70); push({ x: x + c * 10, y: y + s * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, life: rnd(0.5, 0.9), size: rnd(3, 6), color: 'rgba(200,200,200,.55)' }); }
    const side = ang + Math.PI / 2; push({ x: x - c * 4, y: y - s * 4, vx: Math.cos(side) * rnd(60, 110) + c * 20, vy: Math.sin(side) * rnd(60, 110) + s * 20, life: 0.5, size: 1.8, color: '#d9a441' });
  }
  function blast(x, y) {
    fl.push({ k: 'ring', x, y, life: 0.5, max: 0.5, r: 150 });
    fl.push({ k: 'glow', x, y, life: 0.35, max: 0.35, r: 190 });
    for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(60, 330); push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.3, 0.8), size: rnd(3, 8), color: ['#ffdf70', '#ff9d2a', '#ff5a1e', '#c4380f'][(Math.random() * 4) | 0] }); }
    for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), v = rnd(20, 120); push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 15, life: rnd(1, 2), size: rnd(8, 16), color: 'rgba(70,66,62,.45)' }); }
    for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = rnd(120, 380); push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.6, 1.2), size: rnd(1.5, 3), color: '#2a2622' }); }
    try { const d = Math.hypot(player.x - x, player.y - y); shake = Math.max(shake, Math.max(0, 14 * (1 - d / 700))); } catch (_) { }
  }

  function drawFlashes(g, dt, local) {
    for (let i = fl.length - 1; i >= 0; i--) {
      const f = fl[i]; f.life -= dt; if (f.life <= 0) { fl.splice(i, 1); continue; }
      const k = f.life / f.max; g.save();
      if (f.k === 'flash') {
        g.translate(f.x, f.y); g.rotate(f.a); g.globalCompositeOperation = 'lighter';
        const L = f.len * (0.7 + 0.3 * k);
        g.fillStyle = 'rgba(255,170,60,' + 0.55 * k + ')'; g.beginPath(); g.moveTo(0, -6 * k); g.lineTo(L, 0); g.lineTo(0, 6 * k); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,245,200,' + k + ')'; g.beginPath(); g.moveTo(0, -3.5); g.lineTo(L * 0.62, 0); g.lineTo(0, 3.5); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(4, 0); g.lineTo(L * 0.4, -9 * k); g.lineTo(L * 0.3, 0); g.lineTo(L * 0.4, 9 * k); g.closePath(); g.fillStyle = 'rgba(255,200,90,' + 0.6 * k + ')'; g.fill();
      } else if (f.k === 'ring') {
        const r = f.r * (1 - k * k); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(255,200,120,' + 0.75 * k + ')'; g.lineWidth = 3 + 7 * k; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.stroke();
      } else {
        g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        gr.addColorStop(0, 'rgba(255,230,160,' + 0.9 * k + ')'); gr.addColorStop(0.4, 'rgba(255,140,40,' + 0.45 * k + ')'); gr.addColorStop(1, 'rgba(255,90,20,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fill();
      }
      g.restore();
    }
  }

  CE.wrapGlobal('draw', prev => function () {
    let sx = 0, sy = 0;
    const tn = performance.now(); let dt = (tn - lastT) / 1000; if (!(dt > 0) || dt > 0.1) dt = 0.016; lastT = tn;
    try {
      if (typeof gameState !== 'undefined' && gameState === 'GAME' && Array.isArray(bullets)) {
        for (const b of bullets) {
          if (!b || seen.has(b)) continue; seen.add(b);
          if (b.__sfMPRemote || !isFinite(b.x) || Math.hypot(b.x - player.x, b.y - player.y) > 80) continue;
          const ang = Math.atan2(b.vy, b.vx);
          try { CE.setExpr && CE.setExpr('attack', 380); } catch (_) { }
          if (!fl.some(f => f.k === 'flash' && f.life > f.max - 0.03)) muzzle(player.x + Math.cos(ang) * 38, player.y + Math.sin(ang) * 38 + 2, ang);
        }
      }
      if (shake > 0.3 && !inCE()) { sx = (Math.random() - 0.5) * shake; sy = (Math.random() - 0.5) * shake; shake *= Math.exp(-dt * 8); camera.x += sx; camera.y += sy; } else if (shake > 0.3) shake *= Math.exp(-dt * 8); else shake = 0;
    } catch (_) { }
    let out;
    try { out = prev.apply(this, arguments); }
    finally {
      try {
        camera.x -= sx; camera.y -= sy;
        if (fl.length && gameState === 'GAME') { ctx.save(); ctx.translate(-camera.x, -camera.y); drawFlashes(ctx, dt); ctx.restore(); }
      } catch (_) { }
    }
    return out;
  });
  CE.wrapGlobal('explodeDynamite', prev => function (x, y) {
    try { if (isFinite(x) && isFinite(y) && !inCE()) blast(x, y); } catch (_) { }
    return prev.apply(this, arguments);
  });
})();
