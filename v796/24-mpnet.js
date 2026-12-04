/* ==========================================================================
   V7.96 CAVE ENGINE — multiplayer networking layer.
   The original co-op code re-sent the WHOLE world (≈1.5 MB) to every guest every
   second or two, which clogged the single reliable data channel (mobs froze, other
   players rubber-banded, joining took ~25 s) and only ever flowed host -> guest, so
   a guest's changes were thrown away.  This layer replaces that with:

     * per-element DELTAS (only the keys that changed) in both directions
         host -> guests  'sf_wd'      guest -> host  'sf_gd'
       covering trees/rocks/objects, stations, ponds, barn storage and caves
       (chests, ore, blockers) - the host applies guest changes to its own world,
       re-broadcasts them to everyone else, and persists them to its save
     * ground items as a small whole-list message (guest-owned drops are kept while
       the host catches up)
     * a join journal: everything that changes while a guest is still loading the
       world is replayed to them when they finish (no missed changes)
     * back-pressure: if a link is busy deltas just merge and go out later
     * smooth mob movement (snapshots arrive ~9 Hz and are eased on the guest)
     * remote player expressions (hurt / attack / happy / blink) via the shared
       character renderer
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.mp) return;
  const NET = CE.mp = { on: true, stats: { wdTx: 0, wdRx: 0, gdTx: 0, gdRx: 0, bytesTx: 0, applied: 0, rejected: 0 } };
  const X = () => { try { return typeof window.__sfMPX === 'function' ? window.__sfMPX() : null; } catch (_) { return null; } };
  const NAMES = ['worldObjects', 'interactables', 'surfacePonds', 'barnBarrels', 'caves'];
  const POS = new Set(['x', 'y', 'vx', 'vy', 'timer', 'roamTimer', 'roamTargetX', 'roamTargetY', 'aimAngle', 'moveAngle', 'animCycle', 'walkCycle']);   // a guest never pushes motion back
  /* cave data that actually changes in play (everything else on a cave is generated layout / bookkeeping) */
  const CAVE_KEYS = ['chests', 'oreStones', 'explodableWalls', 'tunnels', 'tunnelWalls', 'tunnelOreVeins', 'copperVeins', 'resourceVeins', 'waterPonds', 'collapseActive', 'collapsedUntil', 'caveDynamiteCount', '__sfV546PortalStates', '__sfReleasedTunnelOreKeys'];
  const pick = (n, el) => { if (n !== 'caves' || !el || typeof el !== 'object') return el; const o = {}; for (const k of CAVE_KEYS) if (k in el) o[k] = el[k]; return o; };
  const BAD = new Set(['__proto__', 'constructor', 'prototype']);
  const SLICES = 5, TICK = 90;

  const getA = n => {
    try { switch (n) { case 'worldObjects': return worldObjects; case 'interactables': return interactables; case 'surfacePonds': return surfacePonds; case 'barnBarrels': return barnBarrels; case 'caves': return caves; case 'groundItems': return groundItems; } } catch (_) { }
    return null;
  };
  const str = v => { try { return JSON.stringify(v === undefined ? null : v); } catch (_) { return 'null'; } };
  const role = () => { const x = X(); return x && x.session ? x.session.role : ''; };

  let inQ = null, gotHello = false, helloAt = 0, loadedAt = 0, base = {}, baseValid = false, giStr = '', metaStr = '', sliceNo = 0, ready = false, gPend = null, gLastSend = 0, seq = 0, persistT = 0, gridT = 0;

  function rebase() {
    base = {};
    for (const n of NAMES) { const a = getA(n); if (Array.isArray(a)) base[n] = { s: a.map(e => str(pick(n, e))), n: a.length }; }
    giStr = str(getA('groundItems') || []);
    metaStr = metaNow();
    baseValid = true;
  }
  function metaNow() { try { return str({ mb: typeof megaBull !== 'undefined' ? megaBull : null, mbd: typeof megaBullDefeated !== 'undefined' ? !!megaBullDefeated : false }); } catch (_) { return ''; } }

  /* ---- diffing ---- */
  function keyDiff(oldS, newS, isGuest) {
    let o, c; try { o = JSON.parse(oldS); c = JSON.parse(newS); } catch (_) { return { $: newS ? JSON.parse(newS) : null }; }
    if (!o || !c || typeof o !== 'object' || typeof c !== 'object' || Array.isArray(o) !== Array.isArray(c) || Array.isArray(c)) return { $: c };
    const s = {}, d = []; let n = 0;
    for (const k in c) { if (BAD.has(k) || (isGuest && POS.has(k))) continue; if (str(c[k]) !== str(o[k])) { s[k] = c[k]; n++; } }
    for (const k in o) { if (BAD.has(k) || (isGuest && POS.has(k))) continue; if (!(k in c)) { d.push(k); n++; } }
    if (!n) return null;
    const out = {}; if (n && Object.keys(s).length) out.s = s; if (d.length) out.d = d; return out;
  }
  function scanRange(n, arr, b, from, to, D, isGuest) {
    for (let i = from; i < to && i < arr.length; i++) {
      const s = str(pick(n, arr[i])), old = b.s[i];
      if (s === old) continue;
      b.s[i] = s;
      if (isGuest && n === 'interactables' && arr[i] && (arr[i].type === 'huntmaster' || 'roamTimer' in arr[i])) continue;   // wandering NPCs belong to the host
      const ch = old === undefined ? { $: n === 'caves' ? JSON.parse(str(arr[i])) : JSON.parse(s) } : keyDiff(old, s, isGuest);
      if (ch) { (D.a[n] || (D.a[n] = {}))[i] = ch; if (NET.debug) { const L = window.__wdlog || (window.__wdlog = []); if (L.length < 400) L.push((isGuest ? 'G ' : 'H ') + n + '#' + i + ' len=' + str(ch).length + ' ' + str(ch).slice(0, 160)); } }
    }
  }
  function scan(isGuest) {
    const D = { a: {}, len: {} }; let cave = -1;
    try { if (caveInterior && typeof activeCaveIndex === 'number' && activeCaveIndex >= 0) cave = activeCaveIndex; } catch (_) { }
    for (const n of NAMES) {
      const arr = getA(n); if (!Array.isArray(arr)) continue;
      const b = base[n] || (base[n] = { s: arr.map(e => str(pick(n, e))), n: arr.length });
      if (arr.length !== b.n) {                                     // objects added / removed
        const lo = Math.min(b.n, arr.length); if (arr.length > b.n) scanRange(n, arr, b, lo, arr.length, D, isGuest);
        else b.s.length = arr.length;
        D.len[n] = arr.length; b.n = arr.length;
      }
      if (n === 'worldObjects') { const sz = Math.ceil(arr.length / SLICES) || 1, from = (sliceNo % SLICES) * sz; scanRange(n, arr, b, from, from + sz, D, isGuest); }
      else if (n === 'caves') { const from = arr.length ? sliceNo % arr.length : 0; scanRange(n, arr, b, from, from + 1, D, isGuest); if (cave >= 0 && cave !== from) scanRange(n, arr, b, cave, cave + 1, D, isGuest); }
      else scanRange(n, arr, b, 0, arr.length, D, isGuest);
    }
    sliceNo++;
    if (!isGuest) {
      const g = str(getA('groundItems') || []); if (g !== giStr) { giStr = g; D.gi = JSON.parse(g); }
      const m = metaNow(); if (m !== metaStr) { metaStr = m; D.meta = JSON.parse(m); }
    }
    return empty(D) ? null : D;
  }
  const empty = D => !Object.keys(D.a).length && !Object.keys(D.len).length && D.gi === undefined && D.meta === undefined && !D.hello;

  /* ---- merging deltas (journal / back-pressure) ---- */
  function mergeEl(ex, e) {
    if (!ex || e.$ !== undefined) return e;
    if (ex.$ !== undefined) { const m = Object.assign({}, ex.$); if (e.s) Object.assign(m, e.s); if (e.d) for (const k of e.d) delete m[k]; return { $: m }; }
    const s = Object.assign({}, ex.s, e.s); let d = (ex.d || []).filter(k => !(e.s && k in e.s));
    if (e.d) for (const k of e.d) { delete s[k]; if (!d.includes(k)) d.push(k); }
    const o = {}; if (Object.keys(s).length) o.s = s; if (d.length) o.d = d; return o;
  }
  function skipHit(skip, k) { const t = skip.get(k); if (t === undefined) return false; skip.delete(k); return performance.now() - t < 1500; }
  function mergeInto(P, D, skip) {
    P.a = P.a || {}; P.len = P.len || {};
    for (const n in D.a) {
      const dst = P.a[n] || (P.a[n] = {});
      for (const i in D.a[n]) {
        let e = D.a[n][i];
        if (skip && skip.size) {
          if (skipHit(skip, n + '|' + i + '|*')) continue;
          if (e.s) { let s2 = null; for (const k in e.s) { if (skipHit(skip, n + '|' + i + '|' + k)) continue; (s2 || (s2 = {}))[k] = e.s[k]; } e = Object.assign({}, e); if (s2) e.s = s2; else delete e.s; if (!e.s && !(e.d && e.d.length)) continue; }
        }
        dst[i] = mergeEl(dst[i], e);
      }
    }
    for (const n in D.len) P.len[n] = D.len[n];
    if (D.gi !== undefined) P.gi = D.gi;
    if (D.meta !== undefined) P.meta = D.meta;
    if (D.hello) P.hello = true;
  }

  /* PeerJS' JSON channel rejects messages over ~16 KB, so big payloads travel as numbered string parts */
  let partId = 0; const partsIn = new Map();
  function sendConn(conn, obj) {
    const s = JSON.stringify(obj);
    if (s.length <= 11000) { conn.send(obj); NET.stats.bytesTx += s.length; return; }
    const id = ++partId + '_' + Math.random().toString(36).slice(2, 6), n = Math.ceil(s.length / 10000);
    for (let i = 0; i < n; i++) conn.send({ type: 'sf_part', pid: id, i, n, s: s.slice(i * 10000, (i + 1) * 10000) });
    NET.stats.bytesTx += s.length;
  }
  function gotPart(key, m) {
    if (!m || typeof m.pid !== 'string' || !(m.n > 0 && m.n < 400) || !(m.i >= 0 && m.i < m.n) || typeof m.s !== 'string') return null;
    const k = key + '|' + m.pid; let e = partsIn.get(k);
    if (!e) { e = { a: new Array(m.n), got: 0, at: performance.now() }; partsIn.set(k, e); if (partsIn.size > 40) partsIn.delete(partsIn.keys().next().value); }
    if (e.a[m.i] === undefined) { e.a[m.i] = m.s; e.got++; }
    if (e.got < m.n) return null;
    partsIn.delete(k);
    try { return JSON.parse(e.a.join('')); } catch (_) { return null; }
  }

  /* split a delta into ~30 KB messages (each is then sent in <=10 KB parts) */
  function splitDelta(P) {
    const parts = []; let cur = null, size = 0;
    const open = () => { cur = { a: {}, len: {} }; size = 0; parts.push(cur); };
    open(); if (P.hello) cur.hello = true;
    for (const n in P.a || {}) for (const i in P.a[n]) {
      const e = P.a[n][i], l = str(e).length;
      if (l > 230000) { NET.stats.rejected++; continue; }
      if (size && size + l > 30000) open();
      (cur.a[n] || (cur.a[n] = {}))[i] = e; size += l;
    }
    const last = parts[parts.length - 1];
    for (const n in P.len || {}) last.len[n] = P.len[n];
    if (P.gi !== undefined) { if (str(P.gi).length < 200000) last.gi = P.gi; else NET.stats.rejected++; }
    if (P.meta !== undefined) last.meta = P.meta;
    return parts;
  }

  /* ---- applying deltas ---- */
  function applyDelta(D, o) {
    o = o || {}; let grid = false, n = 0;
    for (const name in (D.a || {})) {
      const arr = getA(name); if (!Array.isArray(arr)) continue;
      const b = o.rebase ? (base[name] || (base[name] = { s: arr.map(e => str(pick(name, e))), n: arr.length })) : null;
      for (const key in D.a[name]) {
        const i = +key, e = D.a[name][key];
        if (!(i >= 0 && i < arr.length + 5000) || !e || typeof e !== 'object') { NET.stats.rejected++; continue; }
        if (e.$ !== undefined) { if (e.$ && typeof e.$ === 'object' && !Array.isArray(e.$)) delete e.$.__proto__; arr[i] = e.$; if (o.rec) o.rec.wdSkip.set(name + '|' + i + '|*', performance.now()); }
        else {
          const el = arr[i]; if (!el || typeof el !== 'object') { NET.stats.rejected++; continue; }
          if (e.s) for (const k in e.s) { if (BAD.has(k)) continue; el[k] = e.s[k]; if (o.rec) o.rec.wdSkip.set(name + '|' + i + '|' + k, performance.now()); if (name === 'worldObjects' && (k === 'x' || k === 'y' || k === 'type')) grid = true; }
          if (e.d) for (const k of e.d) { if (!BAD.has(k)) delete el[k]; if (o.rec) o.rec.wdSkip.set(name + '|' + i + '|' + k, performance.now()); }
        }
        if (name === 'worldObjects' && e.$ !== undefined) grid = true;
        if (b) b.s[i] = str(pick(name, arr[i]));
        n++;
      }
      if (D.len && D.len[name] !== undefined && D.len[name] < arr.length && o.fromHost) { arr.length = D.len[name]; if (b) { b.s.length = arr.length; b.n = arr.length; } grid = grid || name === 'worldObjects'; }
      else if (b) b.n = arr.length;
    }
    if (D.gi !== undefined && o.fromHost) applyGround(D.gi);
    if (D.meta && o.fromHost) { try { const m = D.meta; if (typeof megaBull !== 'undefined') megaBull = m.mb; if (typeof megaBullDefeated !== 'undefined') megaBullDefeated = !!m.mbd; metaStr = metaNow(); } catch (_) { } }
    if (grid) { const now = performance.now(); if (now - gridT > 200) { gridT = now; try { if (typeof rebuildWorldRenderGrid === 'function') rebuildWorldRenderGrid(); } catch (_) { } } else setTimeout(() => { try { rebuildWorldRenderGrid(); } catch (_) { } }, 220); }
    NET.stats.applied += n;
    return n;
  }
  function applyGround(list) {
    const x = X(); if (!Array.isArray(list) || typeof groundItems === 'undefined') return;
    const now = performance.now(), prefix = x ? 'sfmp-' + String(x.localId || 'local').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) + '-' : 'sfmp-local-';
    const picked = x && x.guestPickedItemIds;
    const hostIds = new Set(list.map(it => it && it.__sfMPItemId).filter(Boolean));
    const out = list.filter(it => !(it && picked && picked.has && picked.has(it.__sfMPItemId)));
    for (const it of groundItems) {                                // keep my own fresh drops until the host has them
      if (!it || typeof it !== 'object') continue; const id = String(it.__sfMPItemId || '');
      if (!id.startsWith(prefix) || hostIds.has(id)) continue;
      if (it.__wdSeen === undefined) it.__wdSeen = now;
      if (now - it.__wdSeen < 2500) out.push(it);
    }
    groundItems.length = 0; for (const it of out) groundItems.push(it);
    giStr = str(out);
  }

  /* ---- host side ---- */
  function recs() { const x = X(); return x ? Array.from(x.hostConnections.values()).filter(r => r && r.approved) : []; }
  function hostTick() {
    const rs = recs();
    if (!rs.length) { baseValid = false; return; }
    if (!baseValid) rebase();
    const D = scan(false);
    for (const r of rs) {
      if (!r.wd) { r.wd = {}; r.wdSkip = r.wdSkip || new Map(); }
      if (D) mergeInto(r.wd, D, r.wdSkip);
      if (r.wdLive) sendRec(r);
    }
  }
  function sendRec(r, force) {
    const x = X(); if (!x || !r.conn || !r.conn.open || !r.wd) return;
    const P = r.wd; if (empty(P) && !force) return;
    const now = performance.now(); if (!force && now - (r.wdLast || 0) < 70) return;
    if (!force && x.channelBufferedBytes(r.conn) > 96 * 1024) return;
    r.wdLast = now; r.wd = {};
    try { for (const part of splitDelta(P)) { part.seq = ++seq; sendConn(r.conn, { type: 'sf_wd', id: 'host', d: part }); NET.stats.wdTx++; } } catch (e) { r.wd = P; }
  }
  NET.onJoinTransfer = function (rec) {
    if (!rec) return;
    const rs = recs(); if (!baseValid) rebase(); else { const D = scan(false); if (D) for (const r of rs) { if (!r.wd) r.wd = {}; r.wdSkip = r.wdSkip || new Map(); mergeInto(r.wd, D, r.wdSkip); } }
    rec.wd = {}; rec.wdSkip = new Map(); rec.wdLive = false;       // journal starts exactly at the snapshot
  };
  NET.onHostData = function (rec, m) {
    let t = m.type;
    if (t === 'state') { refill(rec.id, m.state); return false; }
    if (t === 'sf_part') { const full = gotPart('h' + rec.id, m); if (!full) return true; m = full; t = m.type; }
    if (t === 'sf_gd') {
      if (!m.d || typeof m.d !== 'object') return true;
      NET.stats.gdRx++; rec.wdSkip = rec.wdSkip || new Map();
      const n = applyDelta(m.d, { rec });
      if (n) { clearTimeout(persistT); persistT = setTimeout(() => { try { const x = X(); x && x.persistHostWorldCheckpoint(); } catch (_) { } }, 1500); }
      return true;
    }
    if (t === 'join_ack') {
      setTimeout(() => { if (!rec.joined) return; if (!rec.wd) rec.wd = {}; rec.wd.hello = true; rec.wdLive = true; sendRec(rec, true); }, 80);
      return false;
    }
    if (t === 'shot' || t === 'melee_strike' || t === 'dynamite_throw' || t === 'minion_action') CE.remoteAct && CE.remoteAct(rec.id, 'attack', 260);
    return false;
  };

  /* ---- guest side ---- */
  NET.onMessage = function (m) {
    let t = m.type;
    if (t === 'peer_state' || t === 'player_joined') { refill(t === 'peer_state' ? m.id : m.player && m.player.id, t === 'peer_state' ? m.state : m.player && m.player.state); return false; }
    if (t === 'sf_part') { const full = gotPart('g', m); if (!full) return true; m = full; t = m.type; }
    if (t === 'sf_wd') {
      if (role() !== 'client' || !m.d) return true;
      NET.stats.wdRx++;
      if (m.d.hello) { ready = false; inQ = {}; gotHello = true; gPend = null; helloAt = performance.now(); }
      if (!ready) { if (inQ) mergeInto(inQ, m.d, null); }
      else applyDelta(m.d, { fromHost: true, rebase: true });
      return true;
    }
    if (t === 'shot' || t === 'melee_strike' || t === 'dynamite_throw' || t === 'minion_action') { if (m.id) CE.remoteAct && CE.remoteAct(m.id, 'attack', 260); }
    return false;
  };
  function worldLoaded() {
    try { return gameState === 'GAME' && Array.isArray(worldObjects) && worldObjects.length > 50 && !window.__sfLoadingSavedWorldStartup && !window.__sfCharacterLaunchInProgress; } catch (_) { return false; }
  }
  function guestTick() {
    if (!ready) {
      if (gotHello && inQ && worldLoaded()) {
        loadedAt = loadedAt || performance.now();
        if (performance.now() - loadedAt > 600) { applyDelta(inQ, { fromHost: true }); rebase(); ready = true; inQ = null; gotHello = false; loadedAt = 0; }
      } else loadedAt = 0;
      return;
    }
    const D = scan(true);
    if (D) { if (!gPend) gPend = {}; mergeInto(gPend, D, null); }
    flushGuest(false);
  }
  function flushGuest(force) {
    const x = X(); if (!x || !gPend || empty(gPend)) return;
    const gc = x.guestConn; if (!gc || !gc.open) return;
    const now = performance.now(); if (!force && now - gLastSend < 80) return;
    if (!force && x.channelBufferedBytes(gc) > 96 * 1024) return;
    gLastSend = now; const P = gPend; gPend = null;
    try { for (const part of splitDelta(P)) { sendConn(gc, { type: 'sf_gd', d: part }); NET.stats.gdTx++; } } catch (e) { gPend = P; }
  }
  NET.onLeave = function (r) {
    if (r === 'client') { try { if (ready) { const D = scan(true); if (D) { gPend = gPend || {}; mergeInto(gPend, D, null); } flushGuest(true); } } catch (_) { } try { if (typeof saveCurrentWorld === 'function') saveCurrentWorld(); if (typeof saveWorldsToStorage === 'function') saveWorldsToStorage(); } catch (_) { } }
    ready = false; baseValid = false; gPend = null; inQ = null; gotHello = false;
  };

  /* ---- smooth mobs on the guest ---- */
  const ET = new WeakMap();
  NET.entPos = function (e, x, y) {
    const now = performance.now(), t = ET.get(e);
    if (!t || !isFinite(t.px) || Math.hypot(x - t.px, y - t.py) > 260) { e.x = x; e.y = y; ET.set(e, { x, y, at: now, px: x, py: y }); return; }
    t.x = x; t.y = y; t.at = now;
  };
  let lastEase = performance.now();
  function ease() {
    const now = performance.now(), dt = Math.min(0.1, (now - lastEase) / 1000); lastEase = now;
    if (role() !== 'client' || typeof entities === 'undefined' || !Array.isArray(entities)) return;
    const k = 1 - Math.exp(-dt * 14);
    for (const e of entities) {
      const t = e && ET.get(e); if (!t) continue;
      const age = Math.min(0.14, (now - t.at) / 1000), tx = t.x + (e.vx || 0) * age, ty = t.y + (e.vy || 0) * age;
      t.px += (tx - t.px) * k; t.py += (ty - t.py) * k;          // host owns mob positions: we ease a private track and pin the mob to it
      e.x = t.px; e.y = t.py;
    }
  }
  CE.wrapGlobal('draw', prev => function () { try { ease(); } catch (_) { } return prev.apply(this, arguments); });

  /* ---- player state shaping: idle players send a 3 Hz heartbeat, looks/gear only once a second ---- */
  const statics = new Map(); let lastSig = '', lastSendAt = 0, lastStatic = 0;
  NET.shapeState = function (st, force) {
    const now = performance.now();
    const r = v => Math.round(v * 2) / 2;
    const sig = [r(st.x), r(st.y), Math.round((st.aimAngle || 0) * 40), Math.round(st.hp), st.weapon, st.isMoving ? 1 : 0, st.scene, st.caveIndex, st.interiorId, (st.minions || []).length].join('|');
    if (!force && sig === lastSig && now - lastSendAt < 330) return false;
    lastSig = sig; lastSendAt = now;
    if (!force && now - lastStatic < 1500) { delete st.appearance; delete st.equipment; } else lastStatic = now;
    return true;
  };
  function refill(id, st) {
    if (!st || typeof st !== 'object') return;
    if (st.appearance) statics.set(String(id), { a: st.appearance, e: st.equipment });
    else { const c = statics.get(String(id)); if (c) { st.appearance = c.a; if (c.e) st.equipment = c.e; } }
    if (statics.size > 12) statics.delete(statics.keys().next().value);
  }

  /* ---- scheduler ---- */
  setInterval(() => {
    try {
      const r = role();
      if (r === 'host') hostTick();
      else if (r === 'client') guestTick();
      else { if (baseValid) baseValid = false; ready = false; }
    } catch (e) { if (!NET.warned) { NET.warned = 1; console.warn('V7.96 net tick', e); } }
  }, TICK);
})();
