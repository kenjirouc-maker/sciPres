/* ==========================================================================
   V7.96 CAVE ENGINE — hit feedback and pickups. Watches entity health between
   frames: every hit throws a spray of particles (blood for flesh, dust for
   stone) and a floating damage number; a kill bursts bigger. Picking something
   up sparkles around the player.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.hitFx) return; CE.hitFx = true;
  const TAU = Math.PI * 2, last = new WeakMap(), pops = [];
  let invSum = null, lastT = performance.now(), bad = false;
  const push = p => { try { if (window.__sfPushParticle) __sfPushParticle(p); } catch (_) { } };
  const FLESH = new Set(['chicken', 'mother_chicken', 'wolf', 'snake', 'scorpion', 'deer', 'cow', 'bull', 'outlaw', 'drunk_thug', 'antlion', 'banker', 'bull_boss']);

  function burst(x, y, ang, n, col, spd, life, size) {
    for (let i = 0; i < n; i++) { const a = ang + (Math.random() - 0.5) * 1.6, v = spd * (0.4 + Math.random() * 0.8); push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), size: size * (0.7 + Math.random() * 0.8), color: Array.isArray(col) ? col[Math.floor(Math.random() * col.length)] : col }); }
  }
  function scan(dt) {
    if (!Array.isArray(entities)) return;
    for (const e of entities) {
      if (!e || !isFinite(e.x) || !isFinite(e.hp)) continue;
      const prev = last.get(e); last.set(e, e.hp);
      if (prev == null || e.hp >= prev) continue;
      const dmg = prev - e.hp; if (dmg < 0.5) continue;
      const ang = Math.atan2(e.y - player.y, e.x - player.x), flesh = FLESH.has(e.type) || e.type == null, dead = e.hp <= 0, r = e.radius || 14;
      burst(e.x, e.y, ang, dead ? 16 : 7, flesh ? ['#b3242a', '#d93a3a', '#7a1218'] : ['#c9c2b0', '#8a8474'], dead ? 150 : 100, dead ? 0.7 : 0.45, flesh ? 2.4 : 2);
      if (dead) burst(e.x, e.y, ang + Math.PI, 8, '#ffffff', 60, 0.35, 1.6);
      if (dead) { try { CE.onKill && CE.onKill(e); } catch (_) { } }
      pops.push({ x: e.x + (Math.random() - 0.5) * 8, y: e.y - r - 4, t: 0, v: Math.round(dmg), big: dead });
    }
  }
  function pickups() {
    if (!Array.isArray(inventory)) return;
    let sum = 0; for (const s of inventory) if (s) sum += s.count || 1;
    if (invSum != null && sum > invSum) { burst(player.x, player.y - 4, -Math.PI / 2, 9, ['#ffe58a', '#ffffff', '#ffd23a'], 70, 0.6, 1.8); }
    invSum = sum;
  }
  function drawPops(g, dt) {
    if (!pops.length) return;
    g.save(); g.translate(-camera.x, -camera.y); g.textAlign = 'center'; g.lineJoin = 'round';
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.t += dt; if (p.t > 0.8) { pops.splice(i, 1); continue; }
      const k = p.t / 0.8, y = p.y - k * 26 - Math.sin(k * 3) * 3; g.globalAlpha = 1 - k * k;
      g.font = 'bold ' + (p.big ? 17 : 13) + 'px monospace'; g.lineWidth = 3.5; g.strokeStyle = '#111'; g.strokeText(String(p.v), p.x, y); g.fillStyle = p.big ? '#ffd23a' : '#ffffff'; g.fillText(String(p.v), p.x, y);
    }
    g.restore();
  }
  CE.wrapGlobal('draw', prev => function () {
    const out = prev.apply(this, arguments);
    try {
      if (bad || gameState !== 'GAME') return out;
      const tn = performance.now(); let dt = (tn - lastT) / 1000; lastT = tn; if (!(dt > 0) || dt > 0.1) dt = 0.016;
      scan(dt); pickups(); drawPops(ctx, dt);
    } catch (e) { bad = true; console.warn('V7.96 hit fx disabled', e); }
    return out;
  });
})();
