/* ==========================================================================
   V7.96 CAVE ENGINE — Part 4: conversion (ensure), legacy-generator guards,
   collision, entity containment, dynamite/ray clipping.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.parts.engine) return; CE.parts.engine = true;
  const { TAU, num, clamp, r1, getRaster, sdfAt, pushOut, fillLegacy, sigOf } = CE;

  const isTut = () => { try { return !!isTutorial; } catch (_) { return false; } };
  const isCE = c => !!(c && c.__ce && c.__ce.v === CE.VER && c.__ce.spec);
  CE.isCE = isCE;

  /* ------------------------------------------------------------ conversion */
  function ensure(c, idx) {
    if (!c || isTut() || typeof c !== 'object') return false;
    if (idx == null && typeof caves !== 'undefined') idx = caves.indexOf(c);
    if (isCE(c)) {
      // re-resolve portal targets that may not have existed on first build
      let changed = false;
      for (const t of c.tunnels || []) {
        if (!t || !t.edgeId) continue;
        const e = c.__ce.spec.paths.find(p => p.t === 'portal' && p.edge && p.edge.id === t.edgeId && p.edge.side === t.edgeSide);
        if (!e) continue;
        const ti = CE.resolveTarget(e.edge);
        if (ti >= 0 && t.targetCaveIndex !== ti) { t.targetCaveIndex = ti; changed = true; }
        t.sourceCaveIndex = idx;
      }
      if (sigOf(c) !== c.__ce.sig) { fillLegacy(c, idx, c.__ce.spec, true); changed = true; CE.stats.reasserts++; }
      return changed;
    }
    const spec = CE.buildSpec(c, idx);
    c.__ce = { v: CE.VER, spec, sig: '' };
    // fresh conversion: drop legacy layout-state that no longer applies
    c.collapseActive = !!(c.collapseActive && num(c.collapsedUntil) > Date.now());
    fillLegacy(c, idx, spec, false);
    c.__ce.convertedAt = Date.now();
    CE.stats.converted++;
    return true;
  }
  CE.stats = { converted: 0, reasserts: 0, blocked: 0 };
  CE.ensure = ensure;
  function ensureAll() { if (typeof caves === 'undefined' || !Array.isArray(caves)) return; caves.forEach((c, i) => { try { ensure(c, i); } catch (e) { console.warn('V7.96 ensure', e); } }); }
  CE.ensureAll = ensureAll;

  function activeCave() { try { return caveInterior && Array.isArray(caves) ? caves[activeCaveIndex] : null; } catch (_) { return null; } }
  CE.activeCave = () => { const c = activeCave(); return isCE(c) ? c : null; };

  /* ------------------------------------------------- global overrides (late) */
  function getG(name) {
    try { return new Function('return typeof ' + name + '==="function"?' + name + ':undefined')(); } catch (_) { return undefined; }
  }
  function setG(name, v) {
    try { new Function('v', name + '=v;')(v); } catch (_) { }
    try { window[name] = v; } catch (_) { }
  }
  function wrapGlobal(name, make) {
    let prev = getG(name);
    if (typeof prev !== 'function') prev = typeof window[name] === 'function' ? window[name] : undefined;
    if (typeof prev !== 'function') return false;
    const w = make(prev);
    w.__sfV796 = true;
    setG(name, w);
    return true;
  }
  CE.wrapGlobal = wrapGlobal;

  function installOverrides() {
    // geometry extent used by culling / bounds everywhere in the game
    wrapGlobal('getSfCaveHalfExtent', prev => function (c) { return isCE(c) ? c.__ce.spec.half : prev.apply(this, arguments); });
    // chest positions: exact local chest coordinates
    wrapGlobal('getCaveChestPosition', prev => function (ci, k) {
      const c = typeof caves !== 'undefined' ? caves[ci] : null;
      if (isCE(c) && c.chests && c.chests[k]) return { x: c.x + num(c.chests[k].x), y: c.y + num(c.chests[k].y) };
      return prev.apply(this, arguments);
    });
    // never let the legacy generators rebuild a V7.96 cave
    for (const name of ['__sfEnsureCaveTunnels', '__sfApplyCaveTunnelSeed', '__sfV649EnsureCaveContent', '__sfV588PrepareCave', '__sfV709EnsureExtraOreForCave',
      '__sfV769RepairOneCave', '__sfV656RepairOneCave', '__sfV655RepairOneForestCave', '__sfV755RepairCaveGeometry', '__sfV754RepairCaveGeometry', '__sfV709CaveRepairNow', '__sfV795EnsureForestCave',
      'ensureCavePondsAndDecor']) {
      wrapGlobal(name, prev => function (c) {
        if (isCE(c)) return false;
        return prev.apply(this, arguments);
      });
    }
    // "all caves" legacy passes: run them, then re-assert our data if anything moved
    for (const name of ['__sfEnsureAllCaveTunnels', '__sfV649EnsureAllCaveContent', '__sfV588PrepareAllCaves', '__sfV769RepairAllCaves', '__sfV757RepairAllCaveGeometry', '__sfV655RepairForestCaves',
      '__sfV712EnsureForestCaves', '__sfV762ScatterCavesNow', '__sfV700ApplyAllDesertCaves', '__sfV619RepairCaves', '__sfV658MigrateLegacyCaves', '__sfInitAllCavesV2', '__sfRebuildCaveDataV2']) {
      wrapGlobal(name, prev => function () {
        const out = prev.apply(this, arguments);
        try { ensureAll(); } catch (e) { console.warn('V7.96 post-legacy ensure', e); }
        return out;
      });
    }
    wrapGlobal('enterCave', prev => function (i) {
      // make sure lazily-created snow / desert caves exist and are complete before the legacy entry guards look at them
      try { if (typeof window.__sfEnsureExtraSnowCaves === 'function') window.__sfEnsureExtraSnowCaves(); } catch (_) { }
      try { if (typeof window.__sfV713EnsureDesertCaves === 'function') window.__sfV713EnsureDesertCaves(); } catch (_) { }
      try { ensureAll(); } catch (_) { }
      try { const c = caves[i]; if (c) { ensure(c, i); } } catch (e) { console.warn(e); }
      const out = prev.apply(this, arguments);
      try { const c = caves[i]; if (isCE(c) && caveInterior && activeCaveIndex === i) { onEnter(c, i); } } catch (e) { console.warn('V7.96 enter', e); }
      return out;
    });
    wrapGlobal('saveCurrentWorld', prev => function () {
      try { ensureAll(); } catch (_) { }
      return prev.apply(this, arguments);
    });
    if (typeof window.__sfV546EnterConnectedCave === 'function') {
      const p = window.__sfV546EnterConnectedCave;
      CE.legacyEnterTunnel = p;
      window.__sfV546EnterConnectedCave = function (e, t) {
        if (!isCE(e)) return p.apply(this, arguments);
        return CE.enterTunnel(e, t);
      };
    }
  }

  /* ---------------------------------------------------- tunnel travel (portals) */
  const gone = w => !!(w && ((w.holes && w.holes.length > 0) || w.destroyed || w.broken || w.opened));
  function tunnelOpen(c, t) {
    const walls = (c.tunnelWalls || []).filter(w => w && w.edgeId === t.edgeId && w.edgeSide === t.edgeSide);
    return walls.length >= 4 && walls.every(gone);
  }
  CE.tunnelOpen = tunnelOpen;
  CE.enterTunnel = function (c, t) {
    if (!caveInterior || !t || c !== caves[activeCaveIndex] || !t.end) return false;
    if (!tunnelOpen(c, t)) return false;
    if (Math.hypot(player.x - (c.x + num(t.end.x)), player.y - (c.y + num(t.end.y))) > 230) return false;
    const ti = t.targetCaveIndex, tc = caves[ti];
    if (!tc) return false;
    ensure(tc, ti);
    // the far side of an opened tunnel is open as well
    const r = (tc.tunnels || []).find(o => o && o.edgeId === t.edgeId && o.edgeSide === (t.edgeSide === 'a' ? 'b' : 'a'));
    if (!r) return false;
    for (const w of (tc.tunnelWalls || [])) if (w && w.edgeId === t.edgeId && w.edgeSide === r.edgeSide) { w.cracked = true; w.destroyed = true; w.broken = true; w.opened = true; w.oreLooted = true; w.oreDropReleased = true; w.holes = []; }
    for (const b of r.blockers || []) { b.cracked = true; b.destroyed = true; b.broken = true; b.opened = true; b.oreLooted = true; b.oreDropReleased = true; b.holes = []; }
    for (const v of (tc.tunnelOreVeins || [])) if (v && String(v.wallKey).indexOf(':' + t.edgeId + ':' + r.edgeSide + ':') >= 0) v.looted = true;
    const core = window.__sfV546EnterConnectedCaveCore;
    const ok = typeof core === 'function' ? !!core(c, t) : false;
    if (ok) {
      // the legacy mirror copies the source flags; the far end of an opened tunnel is always fully open
      const open = w => { if (!w) return; w.cracked = true; w.destroyed = true; w.broken = true; w.opened = true; w.oreLooted = true; w.oreDropReleased = true; if (w.blockerRole === 'cave_portal') w.holes = [{ u: 0, w: Math.max(160, num(w.length, 272)) + 40 }]; else w.holes = []; };
      for (const w of (tc.tunnelWalls || [])) if (w && w.edgeId === t.edgeId && w.edgeSide === r.edgeSide) open(w);
      for (const b of r.blockers || []) open(b);
      open(r.portalBlocker);
    }
    try { const nc = activeCave(); if (ok && isCE(nc)) onEnter(nc, activeCaveIndex); } catch (_) { }
    return ok;
  };
  // the "ENTER TUNNEL" action replaces the legacy one for V7.96 caves
  CE.tunnelAction = tunnelAction;
  function tunnelAction(c) {
    if (typeof actionBtn === 'undefined' || !actionBtn) return;
    const nearExit = Math.hypot(player.x - c.x, player.y - (c.y + 125)) < 125;
    let best = null, bd = Infinity;
    for (const t of c.tunnels || []) { if (!t || !t.end) continue; const d = Math.hypot(player.x - (c.x + num(t.end.x)), player.y - (c.y + num(t.end.y))); if (d < bd) { bd = d; best = t; } }
    if (!nearExit && best && bd <= 225 && tunnelOpen(c, best)) {
      actionBtn.style.display = 'block'; actionBtn.innerText = 'ENTER TUNNEL'; actionBtn.__sfV546TunnelAction = true;
      actionBtn.onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        try { initAudio(); } catch (_) { }
        if (!CE.enterTunnel(c, best)) { try { showToast('The tunnel is blocked or too far away. Clear the blockers and approach the open passage.', 1800); } catch (_) { } }
      };
    }
  }

  function onEnter(c, i) {
    const R = getRaster(c);
    if (!R) return;
    // make sure the entry spot is clear
    const px = player.x - c.x, py = player.y - c.y;
    const p = { x: px, y: py };
    if (sdfAt(R, px, py) < (player.radius || 18) + 2) { const q = CE.floorPointNear(R, px, py, 24, 1400); p.x = q.x; p.y = q.y; }
    player.x = c.x + p.x; player.y = c.y + p.y;
    if (CE.onEnterVisual) CE.onEnterVisual(c, i, R);
  }

  /* --------------------------------------------------------------- collision */
  const V = 112; // minimum blast opening used by the legacy blockers
  function collideRectHoles(w, p, rad) {
    // rotated rectangle (tunnel blockers) or axis rect (EXW), with blasted holes
    if (w.destroyed || w.broken || w.opened) return false;      // legacy "fully blasted" flags: nothing left to collide with
    const wx = num(w.x), wy = num(w.y);
    if (w.tunnelWall) {
      const L = Math.max(160, num(w.length, 300)), T = Math.max(60, num(w.thickness, 100));
      const a = num(w.angle, 0), co = Math.cos(a), si = Math.sin(a);
      const dx = p.x - wx, dy = p.y - wy;
      let u = dx * co + dy * si, v = -dx * si + dy * co;
      if (Math.abs(u) > L / 2 + rad + 8 || Math.abs(v) > T / 2 + rad + 8) return false;
      for (const h of w.holes || []) {
        const hw = Math.max(V, num(h && h.w, V));
        if (Math.abs(u - num(h && h.u)) <= hw / 2 - rad - 2 && Math.abs(v) <= T / 2 + rad + 10) return false;
      }
      const cu = clamp(u, -L / 2, L / 2), cv = clamp(v, -T / 2, T / 2);
      const du = u - cu, dv = v - cv, d2 = du * du + dv * dv;
      if (d2 >= rad * rad) return false;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = rad - d + 0.5; u += du / d * k; v += dv / d * k; }
      else { // inside: exit through nearest face
        const fx = L / 2 - Math.abs(u), fy = T / 2 - Math.abs(v);
        if (fy < fx) v = (v >= 0 ? 1 : -1) * (T / 2 + rad + 0.5); else u = (u >= 0 ? 1 : -1) * (L / 2 + rad + 0.5);
      }
      p.x = wx + u * co - v * si; p.y = wy + u * si + v * co;
      return true;
    }
    const L = Math.max(1, num(w.length, 440)), T = Math.max(1, num(w.thickness, 64)), horiz = w.side === 'h';
    const hx = horiz ? L / 2 : T / 2, hy = horiz ? T / 2 : L / 2;
    if (Math.abs(p.x - wx) > hx + rad + 6 || Math.abs(p.y - wy) > hy + rad + 6) return false;
    const along = horiz ? p.x - wx : p.y - wy, across = horiz ? p.y - wy : p.x - wx;
    for (const h of w.holes || []) {
      const hw = Math.max(0, num(h && h.w, 110));
      if (Math.abs(along - num(h && h.u)) <= hw / 2 - rad - 1 && Math.abs(across) <= T / 2 + rad + 2) return false;
    }
    const cx = clamp(p.x, wx - hx, wx + hx), cy = clamp(p.y, wy - hy, wy + hy);
    const dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= rad * rad) return false;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = rad - d + 0.5; p.x += dx / d * k; p.y += dy / d * k; }
    else {
      const left = p.x - (wx - hx), right = wx + hx - p.x, top = p.y - (wy - hy), bottom = wy + hy - p.y, m = Math.min(left, right, top, bottom);
      if (m === left) p.x = wx - hx - rad - 0.5; else if (m === right) p.x = wx + hx + rad + 0.5; else if (m === top) p.y = wy - hy - rad - 0.5; else p.y = wy + hy + rad + 0.5;
    }
    return true;
  }

  const _p = { x: 0, y: 0 };
  function collidePlayer(c) {
    const R = getRaster(c); if (!R) return;
    const rad = Math.max(8, num(player.radius, 18)) + 2;
    _p.x = player.x - c.x; _p.y = player.y - c.y;
    // swept check against thin blockers: sub-step large moves
    const px = num(player.__ce796X, _p.x), py = num(player.__ce796Y, _p.y);
    const mv = Math.hypot(_p.x - px, _p.y - py);
    if (mv > 40 && mv < 260 && player.__ce796Cave === c.id) {   // longer jumps are teleports (respawn, portals): never swept
      const steps = Math.ceil(mv / 24);
      const tx = _p.x, ty = _p.y;
      let cx = px, cy = py;
      for (let s = 1; s <= steps; s++) {
        const q = { x: px + (tx - px) * s / steps, y: py + (ty - py) * s / steps };
        resolveAt(c, R, q, rad);
        cx = q.x; cy = q.y;
        if (Math.hypot(q.x - (px + (tx - px) * s / steps), q.y - (py + (ty - py) * s / steps)) > 2) break;
      }
      _p.x = cx; _p.y = cy;
    } else resolveAt(c, R, _p, rad);
    player.x = c.x + _p.x; player.y = c.y + _p.y;
    player.__ce796X = _p.x; player.__ce796Y = _p.y; player.__ce796Cave = c.id;
  }
  function resolveAt(c, R, p, rad) {
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      const ex = c.explodableWalls;
      if (ex) for (let i = 0; i < ex.length; i++) { const w = ex[i]; if (w && collideRectHoles(w, p, rad)) hit = true; }
      const os = c.oreStones;
      if (os) for (let i = 0; i < os.length; i++) {
        const o = os[i]; if (!o || o.looted) continue;
        const dx = p.x - o.x, dy = p.y - o.y, rr = num(o.radius, 50) * 0.92 + rad, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1, k = rr - d + 0.5; if (d2 < 1e-6) p.x += k; else { p.x += dx / d * k; p.y += dy / d * k; } hit = true; }
      }
      const ch = c.chests;
      if (ch) for (let i = 0; i < ch.length; i++) {
        const k = ch[i]; if (!k) continue;
        const dx = p.x - k.x, dy = p.y - k.y, rr = (k.opened ? 34 : 44) + rad - 14, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1, kk = rr - d + 0.5; if (d2 < 1e-6) p.y += kk; else { p.x += dx / d * kk; p.y += dy / d * kk; } hit = true; }
      }
      if (pushOut(R, p, rad)) hit = true;
      if (!hit) break;
    }
  }
  CE.collideRectHoles = collideRectHoles;
  CE.resolveAt = resolveAt;

  function installCollision() {
    wrapGlobal('resolveCaveWallCollision', prev => function () {
      const c = activeCave();
      if (isCE(c)) { try { collidePlayer(c); } catch (e) { console.warn('V7.96 collision', e); } return; }
      return prev.apply(this, arguments);
    });
  }

  /* ------------------------------------------- mobs / dynamite / projectiles */
  function containEntities(c) {
    const R = getRaster(c); if (!R || !Array.isArray(entities)) return;
    const id = c.id;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e || !(e.hp > 0)) continue;
      const mine = e.type === 'antlion' ? !!c.desertCave : String(e.caveId == null ? '' : e.caveId) === String(id);
      if (!mine) continue;
      if (e.type === 'wriggleworm' && e.burrowState && e.burrowState !== 'idle' && e.burrowState !== 'seek') continue;
      _p.x = e.x - c.x; _p.y = e.y - c.y;
      if (pushOut(R, _p, Math.max(6, num(e.radius, 12)) + 3)) { e.x = c.x + _p.x; e.y = c.y + _p.y; }
    }
  }
  CE.containEntities = containEntities;

  function installUpdate() {
    wrapGlobal('update', prev => function (dt) {
      const out = prev.apply(this, arguments);
      try {
        const c = activeCave();
        if (isCE(c)) {
          containEntities(c);
          CE._t = (CE._t || 0) + num(dt, 0.016);
          if (CE._t > 1.25) { CE._t = 0; ensure(c, activeCaveIndex); }
          if (CE.tickRecycle) CE.tickRecycle(num(dt, 0.016));
          tunnelAction(c);
        }
      } catch (e) { if (!CE._warnU) { CE._warnU = 1; console.warn('V7.96 update', e); } }
      return out;
    });
    // dynamite never flies through solid rock
    wrapGlobal('throwDynamite', prev => function (tx, ty) {
      try {
        const c = activeCave();
        if (isCE(c)) {
          const R = getRaster(c);
          const hit = CE.segmentBlocked(R, player.x - c.x, player.y - c.y, tx - c.x, ty - c.y, 4);
          if (hit) { tx = c.x + hit.x; ty = c.y + hit.y; try { showToast('Solid rock blocks the throw.', 1200); } catch (_) { } }
        }
      } catch (e) { console.warn(e); }
      return prev.call(this, tx, ty);
    });
  }

  CE.install = function () {
    installOverrides(); installCollision(); installUpdate();
    if (CE.installRender) CE.installRender();
    CE.installed = true;
  };
})();
