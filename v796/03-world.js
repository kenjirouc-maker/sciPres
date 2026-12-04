/* ==========================================================================
   V7.96 CAVE ENGINE — Part 3: raster + signed-distance field, legacy-schema
   writer (ore / EXW pockets / chests / portal tunnels), reachability repair.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.parts.world) return; CE.parts.world = true;
  const { TAU, num, clamp, lerp, r1, hash32, rng, chaikin, resample, pathAt, edt2d } = CE;

  /* ------------------------------------------------------------------ polygons */
  function roomPoly(rm) {
    const R = rng(rm.seed >>> 0 || 1);
    const sx = rm.sx || 1, sy = rm.sy || 1;
    const circ = TAU * rm.r * Math.max(sx, sy);
    const N = Math.max(14, Math.round(circ / (rm.step || 46)));
    const co = Math.cos(rm.rot || 0), si = Math.sin(rm.rot || 0);
    const jag = rm.jag == null ? 0.06 : rm.jag;
    const pts = [];
    let th = R() * 0.3;
    for (let i = 0; i < N; i++) {
      th += (TAU / N) * (0.72 + R() * 0.56);
      const t = th;
      let k = 1;
      for (const l of rm.lobes) k += l[1] * Math.sin(l[0] * t + l[2]);
      let j = 1 + jag * ((i & 1 ? 1 : -1) * (0.3 + R() * 0.7));
      if (R() < 0.1) j -= jag * (0.9 + R() * 0.9);
      else if (R() < 0.06) j += jag * 0.9;
      const rr = rm.r * k * j;
      const x = Math.cos(t) * rr * sx, y = Math.sin(t) * rr * sy;
      pts.push([rm.x + x * co - y * si, rm.y + x * si + y * co]);
    }
    return pts;
  }
  function stripPoly(pts, w, seed) {
    const R = rng(seed >>> 0 || 1);
    const P = resample(pts, 34);
    if (P.length < 2) return [];
    const L = [], Rt = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      let hl = w / 2 * (0.80 + R() * 0.24), hr = w / 2 * (0.80 + R() * 0.24);
      if (R() < 0.10) hl *= 0.74; if (R() < 0.10) hr *= 0.74;
      if (R() < 0.06) hl *= 1.2; if (R() < 0.06) hr *= 1.2;
      L.push([P[i][0] + nx * hl, P[i][1] + ny * hl]);
      Rt.push([P[i][0] - nx * hr, P[i][1] - ny * hr]);
    }
    return L.concat(Rt.reverse());
  }
  function portalExtension(p) {
    const pts = p.pts, n = pts.length;
    const a = pts[n - 2], b = pts[n - 1];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const e1 = [b[0] + tx * 120, b[1] + ty * 120], e2 = [b[0] + tx * 250, b[1] + ty * 250];
    return { pts: pts.concat([e1, e2]), bulb: { x: e2[0] + tx * 70, y: e2[1] + ty * 70, r: 175, tx, ty } };
  }

  /* ------------------------------------------------------------------ raster */
  const RASTERS = new Map();
  function deviceCell() {
    try {
      const ua = String(navigator.userAgent || '');
      const phone = /Android|iPhone|iPod|Mobile/i.test(ua) || ((navigator.maxTouchPoints || 0) > 0 && Math.min(innerWidth, innerHeight) < 700);
      return phone ? 8 : 5;
    } catch (_) { return 5; }
  }
  function mkCanvas(w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv;
  }
  function paintPoly(g, poly, s, ox, oy) {
    if (poly.length < 3) return;
    g.beginPath();
    g.moveTo((poly[0][0] - ox) * s, (poly[0][1] - oy) * s);
    for (let i = 1; i < poly.length; i++) g.lineTo((poly[i][0] - ox) * s, (poly[i][1] - oy) * s);
    g.closePath(); g.fill();
  }
  function paintDisc(g, x, y, r, s, ox, oy) {
    g.beginPath(); g.arc((x - ox) * s, (y - oy) * s, r * s, 0, TAU); g.fill();
  }

  function keyPoints(c, spec) {
    // points that must be reachable (world-local coordinates + required clearance)
    const out = [{ x: CE.EXIT.x, y: CE.EXIT.y, why: 'exit', clear: 20 }];
    for (const p of spec.pockets) out.push({ x: p.x, y: p.y + (p.noExw ? 0 : 0), why: 'chest', clear: 40 });
    for (const p of spec.paths) if (p.t === 'portal') {
      const n = p.pts.length, a = p.pts[n - 2], b = p.pts[n - 1];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1;
      out.push({ x: b[0] - tx / tl * 118, y: b[1] - ty / tl * 118, why: 'portal', clear: 20 });
    }
    return out;
  }

  function buildRaster(c) {
    const spec = c.__ce.spec;
    const half = spec.half, cs = deviceCell();
    const n = Math.ceil(half * 2 / cs);
    const ox = -half, oy = -half, s = 1 / cs;
    const cv = mkCanvas(n, n), g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
    g.fillStyle = '#fff';
    const bulbs = [];
    for (const rm of spec.rooms) paintPoly(g, roomPoly(rm), s, ox, oy);
    for (const p of spec.paths) {
      if (p.t === 'portal') {
        const ext = portalExtension(p);
        paintPoly(g, stripPoly(ext.pts, p.w, p.seed), s, ox, oy);
        bulbs.push(ext.bulb);
        paintPoly(g, roomPoly({ x: ext.bulb.x, y: ext.bulb.y, r: ext.bulb.r, sx: 1, sy: 0.9, rot: Math.atan2(ext.bulb.ty, ext.bulb.tx), jag: 0.08, step: 34, lobes: [], seed: p.seed ^ 77 }), s, ox, oy);
      } else paintPoly(g, stripPoly(p.pts, p.w, p.seed), s, ox, oy);
    }
    for (const pk of spec.pockets) paintDisc(g, pk.x, pk.y, 262, s, ox, oy);
    g.fillStyle = '#000';
    for (const pl of spec.pillars) paintPoly(g, roomPoly({ x: pl.x, y: pl.y, r: pl.r, sx: pl.sx, sy: pl.sy, rot: pl.rot, jag: pl.jag, step: 30, lobes: [[2, 0.1, pl.seed % 7], [3, 0.08, pl.seed % 5]], seed: pl.seed }), s, ox, oy);
    g.fillStyle = '#fff';
    paintDisc(g, CE.EXIT.x, CE.EXIT.y, 150, s, ox, oy);

    const mask = new Uint8Array(n * n);
    let img = g.getImageData(0, 0, n, n).data;
    for (let i = 0, j = 0; i < mask.length; i++, j += 4) mask[i] = img[j] > 127 ? 1 : 0;

    const R = { id: c.id, n, cs, ox, oy, half, spec, mask, sdf: null, bulbs, repaired: 0, canvas: cv };
    computeSdf(R);
    // reachability audit: carve emergency passages to anything unreachable
    for (let round = 0; round < 3; round++) {
      const missing = auditReach(R, keyPoints(c, spec));
      if (!missing.length) break;
      g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 150 * s;
      for (const m of missing) {
        g.beginPath(); g.moveTo((m.x - ox) * s, (m.y - oy) * s); g.lineTo((m.tx - ox) * s, (m.ty - oy) * s); g.stroke();
        R.repaired++;
      }
      img = g.getImageData(0, 0, n, n).data;
      for (let i = 0, j = 0; i < mask.length; i++, j += 4) mask[i] = img[j] > 127 ? 1 : 0;
      computeSdf(R);
    }
    R.canvas = null;
    return R;
  }

  function computeSdf(R) {
    const { n, cs, mask } = R;
    const dRock = edt2d(mask, n, 0);      // distance (cells²) to nearest rock cell
    const dOpen = edt2d(mask, n, 1);      // distance (cells²) to nearest open cell
    const sdf = R.sdf && R.sdf.length === n * n ? R.sdf : new Float32Array(n * n);
    for (let i = 0; i < sdf.length; i++) {
      sdf[i] = mask[i] ? (Math.sqrt(dRock[i]) - 0.5) * cs : -(Math.sqrt(dOpen[i]) - 0.5) * cs;
    }
    R.sdf = sdf;
  }

  // Flood fill from the exit through cells with enough clearance for the player.
  function auditReach(R, pts) {
    const { n, cs, ox, oy, sdf } = R;
    const reach = new Uint8Array(n * n);
    const q = new Int32Array(n * n);
    let qh = 0, qt = 0;
    const cell = (x, y) => {
      const ix = clamp(Math.floor((x - ox) / cs), 0, n - 1), iy = clamp(Math.floor((y - oy) / cs), 0, n - 1);
      return iy * n + ix;
    };
    const minClear = 21;
    const start = cell(CE.EXIT.x, CE.EXIT.y);
    reach[start] = 1; q[qt++] = start;
    while (qh < qt) {
      const i = q[qh++], x = i % n, y = (i / n) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const j = ny * n + nx;
        if (reach[j] || sdf[j] < minClear) continue;
        reach[j] = 1; q[qt++] = j;
      }
    }
    R.reach = reach;
    const missing = [];
    for (const p of pts) {
      const i = cell(p.x, p.y);
      if (reach[i]) continue;
      // find nearest reached cell (spiral scan)
      let best = null, bd = Infinity;
      const cx = i % n, cy = (i / n) | 0;
      for (let rad = 2; rad < 400 && !best; rad += 2) {
        for (let a = 0; a < 64; a++) {
          const ax = Math.round(cx + Math.cos(a / 64 * TAU) * rad), ay = Math.round(cy + Math.sin(a / 64 * TAU) * rad);
          if (ax < 0 || ay < 0 || ax >= n || ay >= n) continue;
          if (reach[ay * n + ax]) { const d = rad; if (d < bd) { bd = d; best = [ax, ay]; } }
        }
      }
      if (best) missing.push({ x: p.x, y: p.y, tx: ox + (best[0] + 0.5) * cs, ty: oy + (best[1] + 0.5) * cs, why: p.why });
    }
    return missing;
  }

  function getRaster(c) {
    if (!c || !c.__ce) return null;
    const key = c.id + '|' + c.__ce.spec.seed + '|' + c.__ce.spec.kind;
    let R = RASTERS.get(key);
    if (R) { RASTERS.delete(key); RASTERS.set(key, R); return R; }
    const t0 = performance.now();
    R = buildRaster(c);
    R.ms = Math.round(performance.now() - t0);
    RASTERS.set(key, R);
    while (RASTERS.size > 3) {
      const k = RASTERS.keys().next().value; RASTERS.delete(k);
      try { CE.dropTiles && CE.dropTiles(k); } catch (_) { }
    }
    R.key = key;
    return R;
  }

  /* ----------------------------------------------------------- field sampling */
  function sdfAt(R, x, y) {
    const { n, cs, ox, oy, sdf } = R;
    const gx = (x - ox) / cs - 0.5, gy = (y - oy) / cs - 0.5;
    if (gx < -1 || gy < -1 || gx > n || gy > n) return -600;
    const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
    const x0 = clamp(ix, 0, n - 1), x1 = clamp(ix + 1, 0, n - 1), y0 = clamp(iy, 0, n - 1), y1 = clamp(iy + 1, 0, n - 1);
    const a = sdf[y0 * n + x0], b = sdf[y0 * n + x1], c = sdf[y1 * n + x0], d = sdf[y1 * n + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function gradAt(R, x, y, out) {
    const e = R.cs * 0.75;
    const gx = sdfAt(R, x + e, y) - sdfAt(R, x - e, y), gy = sdfAt(R, x, y + e) - sdfAt(R, x, y - e);
    const l = Math.hypot(gx, gy);
    if (l < 1e-4) { out.x = 0; out.y = 0; return 0; }
    out.x = gx / l; out.y = gy / l; return l;
  }
  const _g = { x: 0, y: 0 };
  // push a circle (local cave coords) out of rock; returns true if it moved
  function pushOut(R, p, rad) {
    let moved = false;
    for (let it = 0; it < 5; it++) {
      const d = sdfAt(R, p.x, p.y);
      if (d >= rad) break;
      if (d < -70) {                                   // buried deep in rock (bad teleport): snap to the nearest floor
        const q = floorPointNear(R, p.x, p.y, rad + 4, 1600);
        p.x = q.x; p.y = q.y; moved = true; continue;
      }
      const gl = gradAt(R, p.x, p.y, _g);
      if (gl < 1e-4) {
        // on the medial axis / fully in rock: head toward the exit
        const dx = CE.EXIT.x - p.x, dy = CE.EXIT.y - p.y, l = Math.hypot(dx, dy) || 1;
        p.x += dx / l * 6; p.y += dy / l * 6; moved = true; continue;
      }
      const push = rad - d + 0.4;
      p.x += _g.x * push; p.y += _g.y * push; moved = true;
    }
    return moved;
  }
  function floorPointNear(R, x, y, rad, maxR) {
    const p = { x, y };
    if (sdfAt(R, x, y) >= rad) return p;
    for (let r = 40; r <= (maxR || 900); r += 40) {
      for (let a = 0; a < 16; a++) {
        const px = x + Math.cos(a / 16 * TAU) * r, py = y + Math.sin(a / 16 * TAU) * r;
        if (sdfAt(R, px, py) >= rad) return { x: px, y: py };
      }
    }
    return { x: CE.EXIT.x, y: CE.EXIT.y };
  }
  function segmentBlocked(R, x0, y0, x1, y1, rad) {
    const L = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(L / 10));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (sdfAt(R, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) < (rad || 0)) return { t: (i - 1) / steps, x: x0 + (x1 - x0) * (i - 1) / steps, y: y0 + (y1 - y0) * (i - 1) / steps };
    }
    return null;
  }

  /* ------------------------------------------------------- legacy-schema writer */
  const ORE_NAMES = ['copper_ore', 'silver_ore', 'iron_ore', 'lead_ore'];
  function pick(R, arr) { return arr[Math.floor(R() * arr.length) % arr.length]; }
  const LOOT = [['dynamite', 2], ['dynamite', 3], ['silver_bar', 1], ['silver_bar', 2], ['gold_bar', 1], ['gold_bar', 2], ['dynamite', 3]];

  function orePlan(kind, count, R) {
    let plan;
    if (kind === 'forest') plan = { iron: 3, lead: 4, silver: 5 };
    else if (kind === 'snow') plan = { iron: 4, lead: 0, silver: 3 };
    else plan = { iron: 0, lead: 0, silver: 0 };
    plan.copper = Math.max(0, count - plan.iron - plan.lead - plan.silver);
    const list = [];
    for (let i = 0; i < plan.copper; i++) list.push('copper_ore');
    for (let i = 0; i < plan.iron; i++) list.push('iron_ore');
    for (let i = 0; i < plan.lead; i++) list.push('lead_ore');
    for (let i = 0; i < plan.silver; i++) list.push('silver_ore');
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }

  const blockerProps = ['cracked', 'holes', 'oreLooted', 'oreDropReleased', 'destroyed', 'broken', 'opened', 'looted', 'lootedAt', 'reformAt'];
  function keepState(newObj, oldObj, props) {
    if (!oldObj) return;
    for (const k of props) if (oldObj[k] !== undefined) newObj[k] = oldObj[k];
  }

  // order-independent: legacy passes reorder arrays, which must not look like data loss
  function sigStr(c) {
    const f = a => (Array.isArray(a) ? a.length : -1);
    const head = f(c.oreStones) + '|' + f(c.chests) + '|' + f(c.explodableWalls) + '|' + f(c.tunnelWalls) + '|' + f(c.tunnels) + '|' + f(c.copperVeins) + '|';
    const parts = [];
    for (const o of c.oreStones || []) if (o) parts.push('o' + (o.key || '') + ':' + Math.round(num(o.x)) + ',' + Math.round(num(o.y)) + ',' + o.type);
    for (const o of c.chests || []) if (o) parts.push('c' + Math.round(num(o.x)) + ',' + Math.round(num(o.y)));
    for (const o of c.explodableWalls || []) if (o) parts.push('w' + (o.key || '') + ':' + Math.round(num(o.x)) + ',' + Math.round(num(o.y)));
    for (const t of c.tunnels || []) if (t) parts.push('t' + (t.edgeId || '') + (t.edgeSide || '') + ':' + t.targetCaveIndex + ',' + (t.path ? t.path.length : 0));
    parts.sort();
    return head + parts.join(';');
  }
  function sigOf(c) { const s = sigStr(c); return String(hash32(s)) + ':' + s.length; }

  function fillLegacy(c, idx, spec, preserve) {
    const R = rng(spec.seed ^ 0xA11CE);
    const kind = spec.kind;
    const oldOre = new Map((c.oreStones || []).filter(Boolean).map(o => [String(o.key), o]));
    const oldExw = new Map((c.explodableWalls || []).filter(Boolean).map(o => [String(o.key), o]));
    const oldChests = (c.chests || []).slice();
    const oldCopper = new Map((c.copperVeins || []).filter(Boolean).map(v => [v.pocketIndex + ':' + v.side, v]));
    const oldVeins = new Map((c.tunnelOreVeins || []).filter(Boolean).map(v => [String(v.wallKey), v]));
    const oldTun = new Map((c.tunnels || []).filter(Boolean).map(t => [String(t.edgeId) + ':' + String(t.edgeSide), t]));
    const keep = !!preserve;

    // ---- tunnels / blockers
    const tunnels = [], tunnelWalls = [], tunnelOreVeins = [];
    const oreOrder = ['copper_ore', 'silver_ore', 'iron_ore'];
    for (const p of spec.paths) {
      if (p.t !== 'portal') continue;
      const e = p.edge;
      const pathLocal = p.pts.map(q => ({ x: q[0], y: q[1] }));
      const n = pathLocal.length;
      const end = pathLocal[n - 1];
      const tIdx = CE.resolveTarget(e);
      const tun = {
        id: 'tunnel_v796_' + e.id + '_' + e.side, edgeId: e.id, edgeSide: e.side,
        sourceCaveIndex: idx, targetCaveIndex: tIdx,
        start: { x: pathLocal[0].x, y: pathLocal[0].y }, end: { x: end.x, y: end.y }, arrival: { x: end.x, y: end.y },
        path: pathLocal, corridorWidth: p.w, sideWallThickness: 60, blockerKeys: [], blockers: [],
        mouthOnPerimeter: true, __v796: true
      };
      const oldT = oldTun.get(e.id + ':' + e.side);
      const seq = (hash32(e.id + e.side) % 3);
      [0.30, 0.52, 0.74].forEach((t, k) => {
        const a = pathAt(p.pts, t);
        const ang = Math.atan2(a.ty, a.tx) + Math.PI / 2;
        const key = 'tunnel:v796:' + e.id + ':' + e.side + ':' + k;
        const type = oreOrder[(seq + k) % 3];
        const b = {
          key, tunnelWall: true, connectionId: e.id + ':' + e.side, edgeId: e.id, edgeSide: e.side,
          x: r1(a.x), y: r1(a.y), side: Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)) ? 'h' : 'v', angle: ang,
          length: p.w + 20, thickness: 130, cracked: false, holes: [], oreType: type, oreCount: 2 + ((seq + k) % 3), oreLooted: false,
          pathT: t, __sfV606RouteWidth: p.w, __v796: true
        };
        if (keep) keepState(b, oldExw.get(key), blockerProps);
        tun.blockers.push(b); tun.blockerKeys.push(key); tunnelWalls.push(b);
        const ov = { wallKey: key, type, count: b.oreCount, x: b.x, y: b.y, looted: !!b.oreLooted, tunnelWall: true, ref: key };
        const oldV = oldVeins.get(key); if (keep && oldV) { ov.looted = !!oldV.looted || ov.looted; if (oldV.oreReleased) ov.oreReleased = true; }
        tunnelOreVeins.push(ov);
      });
      const pa = pathAt(p.pts, 1);
      const pang = Math.atan2(pa.ty, pa.tx) + Math.PI / 2;
      const pkey = 'sf-cave-portal:' + e.id + ':' + e.side;
      const portal = {
        key: pkey, tunnelWall: true, blockerRole: 'cave_portal', noOre: true, oreType: 'none', oreCount: 0,
        connectionId: e.id + ':' + e.side, edgeId: e.id, edgeSide: e.side, x: r1(end.x), y: r1(end.y), angle: pang,
        side: Math.abs(Math.cos(pang)) >= Math.abs(Math.sin(pang)) ? 'h' : 'v', length: 340, thickness: 92, pathT: 1,
        oreLooted: true, oreDropReleased: true, holes: [], cracked: false, destroyed: false, broken: false, opened: false,
        __sfV606RouteWidth: p.w, __v796: true
      };
      if (keep) keepState(portal, oldExw.get(pkey), blockerProps);
      portal.noOre = true; portal.oreLooted = true; portal.oreDropReleased = true; portal.oreType = 'none';
      tun.portalBlocker = portal; tun.blockers.push(portal); tun.blockerKeys.push(pkey); tunnelWalls.push(portal);
      void oldT;
      tunnels.push(tun);
    }

    // ---- EXW pockets + chests + copper veins
    const exw = [], chests = [], copperVeins = [];
    const PL = 440, PT = 64, PO = 188;
    spec.pockets.forEach((pk, i) => {
      const chest = { x: pk.x, y: pk.y, opened: false, loot: null, pocket: true };
      const lr = LOOT[Math.floor(R() * LOOT.length) % LOOT.length];
      chest.loot = { id: lr[0], count: lr[1] };
      const oc = oldChests[i];
      if (keep && oc) { if (oc.slots) chest.slots = oc.slots; chest.opened = !!oc.opened; if (oc.loot && oc.__v796) chest.loot = oc.loot; if (oc.emptiedAt) chest.emptiedAt = oc.emptiedAt; }
      chest.__v796 = true;
      if (!Array.isArray(chest.slots) || chest.slots.length !== 10) {
        try { if (typeof scatterCaveLoot === 'function' && !chest.opened) scatterCaveLoot(chest); else chest.slots = new Array(10).fill(null); } catch (_) { chest.slots = new Array(10).fill(null); }
      }
      chests.push(chest);
      if (pk.noExw) return;
      const sides = [['top', 'h', 0, -PO], ['bottom', 'h', 0, PO], ['left', 'v', -PO, 0], ['right', 'v', PO, 0]];
      for (const [sd, orient, dx, dy] of sides) {
        const key = 'p' + i + ':' + sd;
        const w = { key, pocketIndex: i, chestIndex: i, side: orient, x: r1(pk.x + dx), y: r1(pk.y + dy), length: PL, thickness: PT, cracked: false, holes: [], __v796: true };
        if (keep) keepState(w, oldExw.get(key), blockerProps);
        exw.push(w);
      }
      for (const sd of ['top', 'right']) {
        const horiz = sd === 'top';
        const u = r1((R() - 0.5) * 220);
        const v = { pocketIndex: i, side: sd, u, x: r1(horiz ? pk.x + u : pk.x + PO), y: r1(horiz ? pk.y - PO : pk.y + u), count: 3 + Math.floor(R() * 3), looted: false, __v796: true };
        const ov = oldCopper.get(i + ':' + sd); if (keep && ov) v.looted = !!ov.looted;
        copperVeins.push(v);
      }
    });

    // ---- ore stones
    const oreStones = [], resourceVeins = [];
    const types = orePlan(kind, spec.oreSpots.length, R);
    spec.oreSpots.forEach((sp, i) => {
      const key = 'ore' + i, type = types[i] || 'copper_ore';
      const o = { key, x: sp.x, y: sp.y, type, count: 2 + Math.floor(R() * 3), looted: false, radius: 48 + Math.floor(R() * 8), seed: Math.floor(R() * 900000) + 1000, cracked: false, __v796: true };
      if (keep) keepState(o, oldOre.get(key), ['looted', 'cracked', 'lootedAt']);
      oreStones.push(o);
      resourceVeins.push({ wallKey: key, type, count: o.count, x: o.x, y: o.y, looted: !!o.looted, oreStone: true });
    });

    c.tunnels = tunnels;
    c.tunnelWalls = tunnelWalls;
    c.tunnelOreVeins = tunnelOreVeins;
    c.explodableWalls = exw.concat(tunnelWalls);
    c.chests = chests;
    c.copperVeins = copperVeins;
    c.oreStones = oreStones;
    c.resourceVeins = resourceVeins;
    c.resourceWalls = [];
    c.wallSections = [];
    c.waterPonds = spec.ponds.map(p => ({ x: p.x, y: p.y, rx: p.rx, ry: p.ry, phase: p.phase, seed: p.seed }));
    c.caveDecor = [];
    c.oreVeins = []; c.ironVeins = []; c.silverVeins = [];
    c.__sfV649SideTunnels = []; c.__sfV649Pockets = [];
    c.__sfV795ForestCaveContent = 1; c.__sfV649ContentReady = true;
    c.tunnelLayoutVersion = 'v796'; c.tunnelLayoutSignature = 'v796:' + spec.seed;
    c.radius = c.radius || 55;
    if (c.__ce) c.__ce.sig = sigOf(c);
    return c;
  }

  Object.assign(CE, { roomPoly, stripPoly, getRaster, sdfAt, gradAt, pushOut, floorPointNear, segmentBlocked, fillLegacy, sigOf, sigStr, keyPoints, auditReach, RASTERS, portalExtension });
})();
