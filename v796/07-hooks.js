/* ==========================================================================
   V7.96 CAVE ENGINE — Part 7: render hooks (draw wrapper, camera shake, blast
   VFX), ore + EXW-chest recycling, entry visuals.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.parts.hooks) return; CE.parts.hooks = true;
  const { num, clamp, rng, hash32 } = CE;
  const FX = CE.fx;
  const isCE = c => CE.isCE(c);
  CE.ORE_RESPAWN_MS = 150 * 1000;      // a mined ore stone grows back after 2.5 minutes
  CE.CHEST_RESPAWN_MS = 240 * 1000;    // an emptied EXW chamber re-seals and refills after 4 minutes

  let warnedDraw = 0;
  CE.installRender = function () {
    CE.wrapGlobal('getSfCaveStaticLayer', prev => function (e) { return isCE(e) ? null : prev.apply(this, arguments); });
    CE.wrapGlobal('drawCaveWaterAndDecor', prev => function (e) {
      if (isCE(e)) { try { CE.drawWorld(e); } catch (err) { if (!warnedDraw++) console.warn('V7.96 drawWorld', err); } return; }
      return prev.apply(this, arguments);
    });
    for (const n of ['__sfDrawCaveTunnelOre', '__sfDrawSpecialCaveChests', '__sfDrawCaveTunnelCorridors', '__sfDrawCaveOreStones', '__sfDrawCaveWallSections']) {
      CE.wrapGlobal(n, prev => function (e) { if (isCE(e)) return; return prev.apply(this, arguments); });
    }
    CE.wrapGlobal('draw', prev => function () {
      let c = null;
      try { if (gameState === 'GAME' && caveInterior && !barnInterior) { const cc = caves[activeCaveIndex]; if (isCE(cc)) c = cc; } } catch (_) { }
      if (!c) return prev.apply(this, arguments);
      const tn = performance.now();
      let dt = (tn - FX.last) / 1000; if (!(dt > 0) || dt > 0.1) dt = 0.016;
      FX.last = tn; FX.frame++;
      let sx = 0, sy = 0;
      if (FX.shake > 0.25) { sx = (Math.random() - 0.5) * FX.shake; sy = (Math.random() - 0.5) * FX.shake; FX.shake *= Math.exp(-dt * 7); } else FX.shake = 0;
      camera.x += sx; camera.y += sy;
      let out;
      try { out = prev.apply(this, arguments); }
      finally {
        try { if (CE.tunnelAction) CE.tunnelAction(c); } catch (_) { }
        try { CE.postDraw(c, dt); } catch (e) { if (!warnedDraw++) console.warn('V7.96 postDraw', e); }
        camera.x -= sx; camera.y -= sy;
      }
      return out;
    });
    CE.wrapGlobal('explodeDynamite', prev => function (x, y) {
      try { const c = CE.activeCave(); if (c && isFinite(x) && isFinite(y)) CE.blastFx(c, x, y); } catch (e) { console.warn(e); }
      return prev.apply(this, arguments);
    });
  };

  CE.onEnterVisual = function (c, i, R) {
    FX.lx = player.x; FX.ly = player.y; FX.walked = 0; FX.last = performance.now(); FX.shake = 0;
    CE.clearParticles();
    try { CE.stats.prebake = CE.prebake(R, player.x - c.x, player.y - c.y, 780); } catch (e) { console.warn('V7.96 prebake', e); }
    try { CE.fxDust(player.x, player.y + 10, 10, CE.kindOf(c) === 'snow' ? 'rgba(240,248,255,1)' : 'rgba(170,150,120,1)', 60, 6, 6); } catch (_) { }
    try { CE.tickRecycle(5); } catch (_) { }
  };
  CE.kindOf = c => (c && c.__ce && c.__ce.spec && c.__ce.spec.kind) || 'forest';

  /* ------------------------------------------------------------- recycling */
  let acc = 0;
  function rollLoot() {
    try { if (typeof rollPocketCaveLoot === 'function') { const l = rollPocketCaveLoot(); if (l && l.id) return l; } } catch (_) { }
    const T = [['dynamite', 2], ['dynamite', 3], ['silver_bar', 1], ['silver_bar', 2], ['gold_bar', 1]];
    const t = T[(Math.random() * T.length) | 0]; return { id: t[0], count: t[1] };
  }
  function chestEmpty(k) { return !!(k && k.opened && Array.isArray(k.slots) && k.slots.every(s => !s)); }
  CE.tickRecycle = function (dt) {
    acc += dt; if (acc < 0.5) return; acc = 0;
    const c = CE.activeCave(); if (!c) return;
    const t = Date.now(), px = player.x - c.x, py = player.y - c.y, kind = CE.kindOf(c);
    // ---- ore stones grow back
    for (const o of c.oreStones || []) {
      if (!o) continue;
      if (o.looted) {
        if (!o.lootedAt) o.lootedAt = t;
        if (t - o.lootedAt >= CE.ORE_RESPAWN_MS && Math.hypot(px - o.x, py - o.y) > num(o.radius, 50) + 40) {
          o.looted = false; o.cracked = false; delete o.lootedAt;
          o.count = 2 + Math.floor(Math.random() * 3);
          for (const k of ['hits', 'damage', 'progress', 'hp', 'mined']) if (k in o) o[k] = k === 'hp' ? num(o.maxHp, 3) : 0;
          for (const v of c.resourceVeins || []) if (v && v.oreStone && v.wallKey === o.key) { v.looted = false; v.count = o.count; }
          try { CE.fxSparks(c.x + o.x, c.y + o.y, 14, '#fff3c0', 140); CE.fxDust(c.x + o.x, c.y + o.y, 6, kind === 'snow' ? 'rgba(235,245,255,1)' : 'rgba(150,140,120,1)', 40, 6, 4); } catch (_) { }
        }
      } else if (o.lootedAt) delete o.lootedAt;
    }
    // ---- emptied EXW chambers re-seal and refill
    const chests = c.chests || [];
    for (let i = 0; i < chests.length; i++) {
      const k = chests[i]; if (!k || !k.pocket) continue;
      if (!chestEmpty(k)) { if (k.emptiedAt && !k.opened) delete k.emptiedAt; continue; }
      if (!k.emptiedAt) k.emptiedAt = t;
      if (t - k.emptiedAt < CE.CHEST_RESPAWN_MS) continue;
      const pk = c.__ce.spec.pockets[i];
      if (Math.hypot(px - k.x, py - k.y) < 340) continue;           // never seal the player in
      // any mob standing inside the pocket would be trapped: only reseal when it is empty
      let blocked = false;
      for (const e of (typeof entities !== 'undefined' ? entities : [])) if (e && e.hp > 0 && Math.hypot(e.x - c.x - k.x, e.y - c.y - k.y) < 300) { blocked = true; break; }
      if (blocked) continue;
      for (const w of c.explodableWalls || []) if (w && !w.tunnelWall && w.pocketIndex === i) { w.holes = []; w.cracked = false; w.destroyed = false; w.broken = false; w.opened = false; w.reformAt = t; }
      for (const v of c.copperVeins || []) if (v && v.pocketIndex === i) v.looted = false;
      k.opened = false; delete k.emptiedAt; k.loot = rollLoot();
      try { scatterCaveLoot(k); } catch (_) { k.slots = new Array(10).fill(null); }
      void pk;
      try {
        const cx = c.x + k.x, cy = c.y + k.y;
        CE.fxDust(cx, cy, 30, kind === 'snow' ? 'rgba(235,245,255,1)' : 'rgba(150,140,120,1)', 140, 10, 10);
        CE.fxChips(cx, cy, 16, ['#7b7365', '#988f7c'], 200);
        if (Math.hypot(player.x - cx, player.y - cy) < 1200) showToast('A sealed chamber has re-formed somewhere in the cave.', 2200);
      } catch (_) { }
    }
  };
})();
