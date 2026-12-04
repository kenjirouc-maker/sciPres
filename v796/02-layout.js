/* ==========================================================================
   V7.96 CAVE ENGINE — Part 2: biome layout generators.
   A layout "spec" is a small JSON blob (rooms + corridors + pillars) that is
   fully determined by (world seed, cave id, biome, portal edges). The walkable
   mask, collision field and every gameplay object are derived from it, so
   saves stay tiny and every multiplayer peer builds the identical cave.

   forest : one huge jagged cavern, rock pillars, bays, many tunnels
            (portal tunnels to other caves, stubs to chest chambers, ring
            roads between chambers, ore nooks)
   desert : entry hall -> spokes -> ring of chambers -> outer chambers that
            interlink, dead-end treasure alcoves
   snow   : ice cavern + ice chambers, same tunnel language, snow/ice palette
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.parts.layout) return; CE.parts.layout = true;
  const { TAU, num, clamp, lerp, r1, hash32, rng, chaikin, resample, pathLength, pathAt } = CE;

  const EXIT = { x: 0, y: 125 };
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const norm = a => { a %= TAU; return a < 0 ? a + TAU : a; };

  function room(id, t, x, y, r, o) {
    o = o || {};
    return { id, t, x: r1(x), y: r1(y), r: r1(r), sx: o.sx || 1, sy: o.sy || 1, rot: o.rot || 0,
      seed: o.seed >>> 0, lobes: (o.lobes || []).map(l => [l[0], r1(l[1] * 1000) / 1000, r1(l[2] * 100) / 100]),
      jag: o.jag == null ? 0.06 : o.jag, step: o.step || 46 };
  }
  function lobesFor(R, n, base) {
    const L = [];
    for (let k = 0; k < n; k++) L.push([k + 2, (base / (1 + k * 0.55)) * (0.65 + R() * 0.7), R() * TAU]);
    return L;
  }
  function radialAt(rm, th) {
    let k = 1;
    for (const l of rm.lobes) k += l[1] * Math.sin(l[0] * th + l[2]);
    return rm.r * k;
  }
  function rimPoint(rm, th, inset) {
    const rr = radialAt(rm, th) - (inset || 0);
    return [rm.x + Math.cos(th) * rr, rm.y + Math.sin(th) * rr];
  }

  // Spread angles so that no two are closer than sepMin (circular relaxation).
  function spreadAngles(angs, sepMin) {
    const n = angs.length; if (n < 2) return angs.map(norm);
    const order = angs.map((a, i) => ({ a: norm(a), i })).sort((p, q) => p.a - q.a);
    for (let pass = 0; pass < 80; pass++) {
      let moved = false;
      for (let k = 0; k < n; k++) {
        const p = order[k], q = order[(k + 1) % n];
        let gap = q.a - p.a; if (k === n - 1) gap += TAU;
        if (gap < sepMin) { const push = (sepMin - gap) / 2 + 1e-3; p.a -= push; q.a += push; moved = true; }
      }
      if (!moved) break;
    }
    const out = new Array(n);
    for (const o of order) out[o.i] = norm(o.a);
    return out;
  }

  function portalPath(R, cavern, th, half, endR, kind) {
    const start = rimPoint(cavern, th, 150);
    const sr = Math.hypot(start[0] - cavern.x, start[1] - cavern.y);
    const N = 9, pts = [];
    const sway = (kind === 'snow' ? 0.11 : 0.15), lat = 150;
    let phase = R() * TAU;
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1);
      const rho = lerp(sr, endR, t);
      const th2 = th + Math.sin(phase + t * 5.2) * sway * Math.sin(t * Math.PI) + (R() - 0.5) * 0.04 * Math.sin(t * Math.PI);
      const off = (R() - 0.5) * 2 * lat * Math.sin(t * Math.PI);
      pts.push([cavern.x + Math.cos(th2) * rho - Math.sin(th2) * off, cavern.y + Math.sin(th2) * rho + Math.cos(th2) * off]);
    }
    void half;
    return resample(chaikin(pts, 2), 36);
  }

  // distance from point to the *outer* part of every portal tunnel
  function portalDist(spec, x, y) {
    let best = Infinity;
    for (const p of spec.paths) {
      if (p.t !== 'portal') continue;
      const pts = p.pts;
      for (let i = 4; i < pts.length; i++) {
        const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
        const dx = bx - ax, dy = by - ay, den = dx * dx + dy * dy;
        const t = den > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / den, 0, 1) : 0;
        const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
        if (d < best) best = d;
      }
    }
    return best;
  }
  // true when (x, y) is within r of any portal-tunnel blocker (t = .30 / .52 / .74 / 1.0)
  function blockerNear(spec, x, y, r) {
    for (const p of spec.paths) {
      if (p.t !== 'portal') continue;
      for (const t of [0.30, 0.52, 0.74, 1]) { const a = pathAt(p.pts, t); if (Math.hypot(a.x - x, a.y - y) < r) return true; }
    }
    return false;
  }
  function pathClear(spec, pts, margin) {
    for (let i = 0; i < pts.length; i++) if (portalDist(spec, pts[i][0], pts[i][1]) < margin) return false;
    return true;
  }

  function arcPath(cx, cy, rho, a0, a1, bulge) {
    const pts = [], n = 7;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const a = a0 + (a1 - a0) * t;
      const rr = rho + Math.sin(t * Math.PI) * (bulge || 0);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return resample(chaikin(pts, 1), 40);
  }

  /* ----------------------------------------------------------------------
     FOREST / SNOW  — cavern with radiating tunnels
     ---------------------------------------------------------------------- */
  function genCavernCave(c, idx, edges, kind, seed) {
    const R = rng(seed ^ 0x1F0E57);
    const snow = kind === 'snow';
    const half = snow ? 3000 : 3100;
    const spec = { v: 1, kind, seed, half, rooms: [], paths: [], pillars: [], ponds: [], pockets: [], oreSpots: [], portals: [], decorSeed: (seed ^ 0xDEC0) >>> 0 };
    const R0 = (snow ? 1130 : 1260) + R() * 120;
    const cavern = room('cavern', 'cavern', 0, -40, R0, { lobes: lobesFor(R, 4, snow ? 0.14 : 0.16), jag: snow ? 0.03 : 0.036, step: 52, seed: seed ^ 11 });
    spec.rooms.push(cavern);

    // ---- bays: irregular alcoves along the rim
    const bayN = 5;
    const bayBase = R() * TAU;
    for (let i = 0; i < bayN; i++) {
      const th = bayBase + i * (TAU / bayN) + (R() - 0.5) * 0.4;
      const p = rimPoint(cavern, th, -40);
      const rr = 250 + R() * 120;
      spec.rooms.push(room('bay' + i, 'bay', p[0], p[1], rr, { sx: 1.25 + R() * 0.3, sy: 0.85 + R() * 0.2, rot: th, jag: 0.075, step: 40, lobes: lobesFor(R, 2, 0.12), seed: seed ^ (200 + i) }));
    }

    // ---- portal tunnels (one per legacy edge) pointing toward the connected cave
    const nEdge = edges.length;
    const bearings = edges.map((e, i) => {
      const ti = resolveTarget(e);
      const tc = ti >= 0 && typeof caves !== 'undefined' ? caves[ti] : null;
      return tc ? Math.atan2(tc.y - c.y, tc.x - c.x) : (e.side === 'a' ? 1.0 : -2.1) + (R() - 0.5) * 0.3;
    });
    const sepMin = snow ? 0.62 : Math.min(1.0, TAU / (nEdge + 1.2));
    const angs = spreadAngles(bearings, sepMin);
    const endR = half - 300;
    edges.forEach((e, i) => {
      const th = angs[i];
      const path = portalPath(R, cavern, th, half, endR, kind);
      spec.paths.push({ id: 'portal' + i, t: 'portal', w: 252, seed: seed ^ (300 + i), pts: path.map(p => [r1(p[0]), r1(p[1])]), edge: e, ang: r1(th * 1000) / 1000 });
    });

    // ---- chest chambers (EXW pockets) spread between the portal tunnels
    const portalAngs = angs.slice();
    const nCh = 6;
    const chAngs = [];
    const chBase = R() * TAU;
    for (let i = 0; i < nCh; i++) {
      let th = chBase + i * (TAU / nCh) + (R() - 0.5) * 0.25;
      // avoid portal tunnels
      for (let tries = 0; tries < 12; tries++) {
        const bad = portalAngs.find(pa => Math.abs(angDiff(pa, th)) < 0.34);
        if (!bad) break;
        th += (angDiff(bad, th) >= 0 ? 1 : -1) * 0.12;
      }
      chAngs.push(norm(th));
    }
    const chambers = [];
    chAngs.forEach((th, i) => {
      const rr = (snow ? 360 : 400) + R() * 40;
      const rimR = radialAt(cavern, th);
      const dist = rimR + 520 + R() * 120 + rr * 0.35;
      let x = Math.cos(th) * dist, y = -40 + Math.sin(th) * dist;
      const lim = half - rr - 200;
      const crowded = (px, py) => portalDist(spec, px, py) < rr + 400 || chambers.some(ch => Math.hypot(ch.rm.x - clamp(px, -lim, lim), ch.rm.y - clamp(py, -lim, lim)) < ch.rm.r + rr + 360);
      for (let tries = 0; tries < 70 && crowded(x, y); tries++) {
        th += 0.06 * (i % 2 ? 1 : -1) * (1 + Math.floor(tries / 14)); chAngs[i] = norm(th);
        const d2 = radialAt(cavern, th) + 520 + R() * 40 + rr * 0.35;
        x = Math.cos(th) * d2; y = -40 + Math.sin(th) * d2;
      }
      const cx = clamp(x, -lim, lim), cy = clamp(y, -lim, lim);
      const rm = room('ch' + i, 'chamber', cx, cy, rr, { sx: 0.95 + R() * 0.22, sy: 0.95 + R() * 0.22, rot: R() * TAU, jag: 0.062, step: 42, lobes: lobesFor(R, 3, 0.1), seed: seed ^ (400 + i) });
      spec.rooms.push(rm);
      chambers.push({ rm, th: norm(th), i });
      // stub from rim to chamber
      const a = rimPoint(cavern, th, 130);
      const mid = [(a[0] + cx) / 2 + Math.cos(th + Math.PI / 2) * (R() - 0.5) * 160, (a[1] + cy) / 2 + Math.sin(th + Math.PI / 2) * (R() - 0.5) * 160];
      const pts = resample(chaikin([a, mid, [cx, cy]], 2), 38);
      spec.paths.push({ id: 'stub' + i, t: 'stub', w: 214, seed: seed ^ (500 + i), pts: pts.map(p => [r1(p[0]), r1(p[1])]), from: 'cavern', to: rm.id, th: r1(th * 1000) / 1000 });
    });

    // ---- ring roads between neighbouring chambers (not crossing portal tunnels)
    const sorted = chambers.slice().sort((p, q) => p.th - q.th);
    for (let k = 0; k < sorted.length; k++) {
      const a = sorted[k], b = sorted[(k + 1) % sorted.length];
      const gap = norm(b.th - a.th);
      if (gap > 1.55 || gap < 0.2) continue;
      const crosses = portalAngs.some(pa => { const d = norm(pa - a.th); return d > -0.28 && d < gap + 0.28; });
      if (crosses) continue;
      const rho = (Math.hypot(a.rm.x, a.rm.y + 40) + Math.hypot(b.rm.x, b.rm.y + 40)) / 2;
      const a0 = Math.atan2(a.rm.y + 40, a.rm.x), a1 = a0 + angDiff(a0, Math.atan2(b.rm.y + 40, b.rm.x));
      const pts = arcPath(0, -40, rho, a0, a1, -40 + R() * 120);
      spec.paths.push({ id: 'ring' + k, t: 'ring', w: 196, seed: seed ^ (600 + k), pts: pts.map(p => [r1(p[0]), r1(p[1])]), from: a.rm.id, to: b.rm.id });
    }

    // ---- ore nooks (small dead-end rooms)
    const nookAngs = [];
    const nNook = snow ? 4 : 5;
    for (let i = 0; i < nNook; i++) {
      let th = chBase + (i + 0.5) * (TAU / nNook) + 0.5 + (R() - 0.5) * 0.4;
      for (let tries = 0; tries < 18; tries++) {
        const bad = portalAngs.concat(chAngs).find(pa => Math.abs(angDiff(pa, th)) < 0.30);
        if (!bad) break;
        th += (angDiff(bad, th) >= 0 ? 1 : -1) * 0.1;
      }
      nookAngs.push(norm(th));
    }
    nookAngs.forEach((th, i) => {
      const rr = 235 + R() * 40;
      const dist = radialAt(cavern, th) + 340 + R() * 90;
      let x = Math.cos(th) * dist, y = -40 + Math.sin(th) * dist;
      for (let tries = 0; tries < 30 && (portalDist(spec, x, y) < rr + 330 || chambers.some(ch => Math.hypot(ch.rm.x - x, ch.rm.y - y) < ch.rm.r + rr + 260)); tries++) {
        th += 0.09; x = Math.cos(th) * (radialAt(cavern, th) + 340 + R() * 40); y = -40 + Math.sin(th) * (radialAt(cavern, th) + 340);
      }
      const rm = room('nook' + i, 'nook', x, y, rr, { sx: 1.1, sy: 0.9, rot: th, jag: 0.075, step: 38, lobes: lobesFor(R, 2, 0.1), seed: seed ^ (700 + i) });
      spec.rooms.push(rm);
      const a = rimPoint(cavern, th, 120);
      spec.paths.push({ id: 'nstub' + i, t: 'stub', w: 190, seed: seed ^ (720 + i), pts: resample(chaikin([a, [(a[0] + x) / 2, (a[1] + y) / 2], [x, y]], 1), 36).map(p => [r1(p[0]), r1(p[1])]), from: 'cavern', to: rm.id });
    });

    // ---- extra connecting tunnels: every nook and chamber also links to its nearest neighbour when the way is clear
    const linkPairs = new Set(spec.paths.filter(p => p.t === 'ring').map(p => p.from + '>' + p.to));
    const nodes = spec.rooms.filter(r => r.t === 'chamber' || r.t === 'nook');
    nodes.forEach((A, ai) => {
      const cand = nodes.filter(B => B !== A).map(B => ({ B, d: Math.hypot(A.x - B.x, A.y - B.y) })).sort((p, q) => p.d - q.d);
      let made = 0;
      for (const { B, d } of cand.slice(0, 3)) {
        if (made >= 2) break;
        if (d > 1900) continue;
        if (linkPairs.has(A.id + '>' + B.id) || linkPairs.has(B.id + '>' + A.id)) continue;
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
        const bo = (R() - 0.5) * 220;
        const pts = resample(chaikin([[A.x, A.y], [mx - dy / L * bo, my + dx / L * bo], [B.x, B.y]], 2), 38);
        if (!pathClear(spec, pts, 300)) continue;
        // keep links out of the cavern core (they are outer passages)
        if (pts.some(q => Math.hypot(q[0], q[1] + 40) < radialAt(cavern, Math.atan2(q[1] + 40, q[0])) * 0.92 && Math.hypot(q[0] - A.x, q[1] - A.y) > A.r * 1.2 && Math.hypot(q[0] - B.x, q[1] - B.y) > B.r * 1.2)) continue;
        linkPairs.add(A.id + '>' + B.id);
        spec.paths.push({ id: 'lnk' + ai + '_' + B.id, t: 'link', w: 188, seed: seed ^ hash32('lnk' + ai + B.id), pts: pts.map(q => [r1(q[0]), r1(q[1])]), from: A.id, to: B.id });
        made++;
      }
    });

    // ---- loop stubs: a second way into every chamber from the cavern rim, so the cave reads as a web of tunnels
    chambers.forEach((ch, i) => {
      for (const off of [0.7, -0.7, 1.05, -1.05]) {
        const th2 = norm(ch.th + off);
        if (portalAngs.some(pa => Math.abs(angDiff(pa, th2)) < 0.32)) continue;
        const a = rimPoint(cavern, th2, 130), tx = ch.rm.x - Math.cos(th2) * ch.rm.r * 0.2, ty = ch.rm.y - Math.sin(th2) * ch.rm.r * 0.2;
        const bo = (R() - 0.5) * 240, mx = (a[0] + tx) / 2, my = (a[1] + ty) / 2, dx = tx - a[0], dy = ty - a[1], L = Math.hypot(dx, dy) || 1;
        if (L > 1500) continue;
        const pts = resample(chaikin([a, [mx - dy / L * bo, my + dx / L * bo], [tx, ty]], 2), 38);
        if (!pathClear(spec, pts, 260)) continue;
        spec.paths.push({ id: 'loop' + i, t: 'link', w: 176, seed: seed ^ (900 + i), pts: pts.map(q => [r1(q[0]), r1(q[1])]), from: 'cavern', to: ch.rm.id });
        break;
      }
    });

    // ---- pillars inside the cavern
    const pillars = [];
    const want = snow ? 6 : 8;
    for (let tries = 0; tries < 400 && pillars.length < want; tries++) {
      const th = R() * TAU, rho = (0.2 + R() * 0.52) * R0;
      const x = Math.cos(th) * rho, y = -40 + Math.sin(th) * rho, pr = 85 + R() * 105;
      if (Math.hypot(x - EXIT.x, y - EXIT.y) < pr + 330) continue;
      if (rho + pr > radialAt(cavern, th) - 300) continue;
      if (pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + pr + 330)) continue;
      pillars.push({ x: r1(x), y: r1(y), r: r1(pr), sx: 0.8 + R() * 0.45, sy: 0.8 + R() * 0.45, rot: R() * TAU, seed: (seed ^ (800 + pillars.length)) >>> 0, jag: 0.14 });
    }
    spec.pillars = pillars;

    // ---- ponds
    for (let tries = 0; tries < 200 && spec.ponds.length < 3; tries++) {
      const th = R() * TAU, rho = (0.3 + R() * 0.45) * R0;
      const x = Math.cos(th) * rho, y = -40 + Math.sin(th) * rho, rx = 95 + R() * 55, ry = 62 + R() * 30;
      if (Math.hypot(x - EXIT.x, y - EXIT.y) < 420) continue;
      if (pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + rx + 120)) continue;
      if (spec.ponds.some(p => Math.hypot(p.x - x, p.y - y) < 420)) continue;
      if (rho + rx > radialAt(cavern, th) - 260) continue;
      spec.ponds.push({ x: r1(x), y: r1(y), rx: r1(rx), ry: r1(ry), phase: r1(R() * TAU * 100) / 100, seed: (R() * 1e6) | 0 });
    }

    // ---- exit antechamber guarantee
    spec.rooms.push(room('entry', 'entry', EXIT.x, EXIT.y, 175, { jag: 0.05, step: 36, seed: seed ^ 9 }));

    // ---- pockets (chest + EXW ring) inside the chambers
    chambers.forEach((ch, i) => {
      const rm = ch.rm;
      // pocket sits on the far side of the chamber from its entrance (back wall)
      const away = Math.atan2(rm.y + 40, rm.x);
      const off = rm.r * 0.18;
      spec.pockets.push({ i, x: r1(rm.x + Math.cos(away) * off), y: r1(rm.y + Math.sin(away) * off), rotFree: away });
    });
    // ---- ore spots: cavern rim, nooks, chamber sides
    const spots = [];
    const rimN = 9, rimBase = R() * TAU;
    for (let i = 0; i < rimN; i++) {
      let th = rimBase + i * (TAU / rimN) + (R() - 0.5) * 0.18;
      for (let tries = 0; tries < 16; tries++) {
        const bad = portalAngs.concat(chAngs, nookAngs).find(pa => Math.abs(angDiff(pa, th)) < 0.22);
        if (!bad) break;
        th += (angDiff(bad, th) >= 0 ? 1 : -1) * 0.07;
      }
      const rr = radialAt(cavern, th) - 215;
      const x = Math.cos(th) * rr, y = -40 + Math.sin(th) * rr;
      if (Math.hypot(x - EXIT.x, y - EXIT.y) < 380) continue;
      if (pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 150)) continue;
      if (blockerNear(spec, x, y, 260)) continue;
      spots.push({ x: r1(x), y: r1(y), where: 'rim' });
    }
    spec.rooms.filter(r => r.t === 'nook').forEach(nk => {
      for (let k = 0; k < 2; k++) {
        const a = nk.rot + Math.PI + (k ? 1 : -1) * 0.7 + (R() - 0.5) * 0.3;
        spots.push({ x: r1(nk.x + Math.cos(a) * nk.r * 0.46), y: r1(nk.y + Math.sin(a) * nk.r * 0.46), where: 'nook' });
      }
    });
    chambers.forEach(ch => {
      if (R() < 0.7) {
        const pk = spec.pockets[ch.i];
        const a = Math.atan2(pk.y - ch.rm.y, pk.x - ch.rm.x) + Math.PI + (R() - 0.5) * 0.9;
        const rr = ch.rm.r * 0.74;
        spots.push({ x: r1(ch.rm.x + Math.cos(a) * rr), y: r1(ch.rm.y + Math.sin(a) * rr), where: 'chamber' });
      }
    });
    spec.oreSpots = spots;
    return spec;
  }

  /* ----------------------------------------------------------------------
     DESERT — interlinked chambers
     ---------------------------------------------------------------------- */
  function genDesert(c, idx, seed) {
    const R = rng(seed ^ 0x5A4D1);
    const half = 2700;
    const spec = { v: 1, kind: 'desert', seed, half, rooms: [], paths: [], pillars: [], ponds: [], pockets: [], oreSpots: [], portals: [], decorSeed: (seed ^ 0xDEC0) >>> 0 };
    const hub = room('hub', 'cavern', 0, 20, 460, { sx: 1.22, sy: 0.95, lobes: lobesFor(R, 3, 0.1), jag: 0.04, step: 44, seed: seed ^ 21 });
    spec.rooms.push(hub);

    const ring1 = [], ring2 = [], dead = [];
    const a1 = R() * TAU;
    for (let i = 0; i < 4; i++) {
      const th = a1 + i * (TAU / 4) + (R() - 0.5) * 0.35;
      const rho = 1060 + R() * 120;
      const rr = 300 + R() * 60;
      const rm = room('r1_' + i, 'chamber', Math.cos(th) * rho, 20 + Math.sin(th) * rho, rr, { sx: 1.0 + R() * 0.35, sy: 0.85 + R() * 0.25, rot: R() * TAU, jag: 0.065, step: 40, lobes: lobesFor(R, 3, 0.1), seed: seed ^ (30 + i) });
      spec.rooms.push(rm); ring1.push({ rm, th });
    }
    const a2 = a1 + 0.5 + R() * 0.4;
    for (let i = 0; i < 3; i++) {
      const th = a2 + i * (TAU / 3) + (R() - 0.5) * 0.3;
      const rho = 1860 + R() * 140;
      const rr = 340 + R() * 70;
      const lim = half - rr - 150;
      const rm = room('r2_' + i, 'chamber', clamp(Math.cos(th) * rho, -lim, lim), clamp(20 + Math.sin(th) * rho, -lim, lim), rr, { sx: 1.0 + R() * 0.3, sy: 0.9 + R() * 0.25, rot: R() * TAU, jag: 0.06, step: 42, lobes: lobesFor(R, 3, 0.1), seed: seed ^ (50 + i) });
      spec.rooms.push(rm); ring2.push({ rm, th });
    }
    for (let i = 0; i < 2; i++) {
      const th = a1 + (i ? 3.7 : 0.9) + (R() - 0.5) * 0.5 + TAU / 8;
      const rho = 1420 + R() * 80;
      const rr = 235 + R() * 30;
      const rm = room('dead' + i, 'nook', Math.cos(th) * rho, 20 + Math.sin(th) * rho, rr, { sx: 1.15, sy: 0.9, rot: th, jag: 0.07, step: 38, lobes: lobesFor(R, 2, 0.1), seed: seed ^ (70 + i) });
      spec.rooms.push(rm); dead.push({ rm, th });
    }
    const link = (id, A, B, w, bend, type) => {
      const ax = A.x, ay = A.y, bx = B.x, by = B.y;
      const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L, bo = (R() - 0.5) * 2 * bend;
      const pts = resample(chaikin([[ax, ay], [mx + nx * bo, my + ny * bo], [bx, by]], 2), 38);
      spec.paths.push({ id, t: type || 'link', w, seed: seed ^ hash32(id), pts: pts.map(p => [r1(p[0]), r1(p[1])]), from: A.id, to: B.id });
    };
    ring1.forEach((r, i) => link('spoke' + i, hub, r.rm, 222, 120, 'spoke'));
    for (let i = 0; i < ring1.length; i++) if (i !== 2) link('rr' + i, ring1[i].rm, ring1[(i + 1) % ring1.length].rm, 196, 90, 'ring');
    const nearest1 = rm => ring1.slice().sort((p, q) => Math.hypot(p.rm.x - rm.x, p.rm.y - rm.y) - Math.hypot(q.rm.x - rm.x, q.rm.y - rm.y));
    ring2.forEach((r, i) => {
      const n = nearest1(r.rm);
      link('out' + i, n[0].rm, r.rm, 208, 140, 'link');
      if (i < ring2.length - 1) link('rb' + i, r.rm, ring2[i + 1].rm, 190, 160, 'ring');
    });
    link('rb_close', ring2[ring2.length - 1].rm, ring2[0].rm, 186, 150, 'ring');
    dead.forEach((d, i) => link('dead' + i, nearest1(d.rm)[0].rm, d.rm, 190, 90, 'stub'));

    // pillars in hub and big chambers
    spec.pillars.push({ x: -150, y: 150, r: 74, sx: 1, sy: 1, rot: 0.4, seed: (seed ^ 900) >>> 0, jag: 0.12 });
    spec.pillars.push({ x: 170, y: -130, r: 66, sx: 1, sy: 1, rot: 1.2, seed: (seed ^ 901) >>> 0, jag: 0.12 });
    ring2.forEach((r, i) => spec.pillars.push({ x: r1(r.rm.x + Math.cos(r.rm.rot + 1) * r.rm.r * 0.15), y: r1(r.rm.y + Math.sin(r.rm.rot + 1) * r.rm.r * 0.15), r: 52 + R() * 20, sx: 1, sy: 1, rot: R() * 3, seed: (seed ^ (910 + i)) >>> 0, jag: 0.13 }));

    spec.rooms.push(room('entry', 'entry', EXIT.x, EXIT.y, 175, { jag: 0.05, step: 36, seed: seed ^ 9 }));

    // chests: 3 outer chambers, 2 dead ends, 1 ring chamber (open desert chests on a dais)
    const cs = [ring2[0].rm, ring2[1].rm, ring2[2].rm, dead[0].rm, dead[1].rm, ring1[2].rm];
    cs.forEach((rm, i) => {
      const away = Math.atan2(rm.y - 20, rm.x);
      const off = rm.r * (rm.t === 'nook' ? 0.28 : 0.42);
      spec.pockets.push({ i, x: r1(rm.x + Math.cos(away) * off), y: r1(rm.y + Math.sin(away) * off), noExw: true });
    });
    spec.ponds = [];
    return spec;
  }

  function biomeOf(c) { return c.desertCave ? 'desert' : (c.snowBiomeCave ? 'snow' : 'forest'); }
  function seedOf(c) {
    const ws = (c && (c.worldSeed != null ? c.worldSeed : c.__sfSeededCaveLayoutSeed)) != null ? String(c.worldSeed != null ? c.worldSeed : c.__sfSeededCaveLayoutSeed) : String(window.activeWorldId || '0');
    return hash32(String(c.id) + '|' + ws + '|v796');
  }

  // Portal topology is defined here (not read back from legacy data) so every
  // cave knows both ends of every tunnel no matter which cave was built first.
  const FOREST_EDGES = [['e0', 0, 1], ['e1', 1, 2], ['e2', 2, 3], ['e3', 3, 4], ['e4', 4, 0], ['e5', 0, 2], ['e6', 0, 3], ['e8', 1, 4], ['e13', 0, 5], ['e14', 1, 5]];
  const SNOW_EDGES = ['snow-parallel-north', 'snow-parallel-center', 'snow-parallel-south'];
  function forestNumber(c, idx) {
    const m = /^cave_(\d+)_/.exec(String(c.id || ''));
    return m ? Number(m[1]) : idx;
  }
  function edgesOf(c, idx) {
    const out = [];
    const kind = biomeOf(c);
    if (kind === 'forest') {
      const me = forestNumber(c, idx);
      for (const [id, a, b] of FOREST_EDGES) {
        if (a === me) out.push({ id, side: 'a', targetIdx: b, targetId: null });
        else if (b === me) out.push({ id, side: 'b', targetIdx: a, targetId: null });
      }
    } else if (kind === 'snow') {
      const north = String(c.id) === 'cave_snow_north' || (!c.__sfSecondarySnowCave && String(c.id) !== 'cave_snow_east');
      for (const id of SNOW_EDGES) out.push({ id, side: north ? 'a' : 'b', targetIdx: null, targetId: north ? 'cave_snow_east' : 'cave_snow_north' });
    }
    return out;
  }
  function resolveTarget(e) {
    if (e.targetIdx != null && typeof caves !== 'undefined' && caves[e.targetIdx]) return e.targetIdx;
    if (e.targetId && typeof caves !== 'undefined') { const i = caves.findIndex(q => q && q.id === e.targetId); if (i >= 0) return i; }
    return e.targetIdx != null ? e.targetIdx : -1;
  }

  function buildSpec(c, idx, edgesIn) {
    const kind = biomeOf(c);
    const seed = seedOf(c);
    if (kind === 'desert') return genDesert(c, idx, seed);
    return genCavernCave(c, idx, edgesIn || edgesOf(c, idx), kind, seed);
  }

  Object.assign(CE, { EXIT, biomeOf, seedOf, edgesOf, resolveTarget, buildSpec, radialAt, angDiff, norm });
})();
