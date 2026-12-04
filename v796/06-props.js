/* ==========================================================================
   V7.96 CAVE ENGINE — Part 6: dynamic props (ponds, ore stones, EXW walls,
   tunnel blockers, chests, exit), particle system, light map, ambient VFX.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.parts.props) return; CE.parts.props = true;
  const { TAU, num, clamp, lerp, smooth, hash32, rng } = CE;
  const WM = new WeakMap();
  const now = () => performance.now() / 1000;
  const ink = (g, lw, col) => { g.lineWidth = lw; g.strokeStyle = col || '#070707'; g.lineJoin = 'round'; g.lineCap = 'round'; };
  const kindOf = c => (c && c.__ce && c.__ce.spec && c.__ce.spec.kind) || 'forest';
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';

  /* ------------------------------------------------------------------ colours */
  const ROCK = {
    forest: { base: '#5d584d', hi: '#948c76', lo: '#3a362f' },
    snow: { base: '#6f819c', hi: '#b6c9e2', lo: '#445471' },
    desert: { base: '#a06c40', hi: '#dba66a', lo: '#6a4224' }
  };
  const BRICK = {
    forest: { f: ['#8b8373', '#7b7363', '#6e6758', '#867d6b'], hi: '#bdb49c', lo: '#4a453b' },
    snow: { f: ['#d3e3f4', '#c0d5ea', '#adc6e0', '#dfecf8'], hi: '#ffffff', lo: '#6f89ab' },
    desert: { f: ['#d29a5c', '#c58b4e', '#b98045', '#dba768'], hi: '#f4d49a', lo: '#7a4c26' }
  };
  const RUBBLE = {
    forest: { f: ['#5e594e', '#524d43', '#68635a', '#4a463d'], hi: '#938b76' },
    snow: { f: ['#8ea2bd', '#7d93b0', '#a1b4cc', '#6f84a2'], hi: '#d2e0f0' },
    desert: { f: ['#a8743f', '#966534', '#b8824c', '#895a2e'], hi: '#e2b57a' }
  };
  const ACCENT = { forest: [110, 255, 160], snow: [140, 222, 255], desert: [255, 192, 92] };
  const ORE = {
    copper_ore: { base: '#c2702c', hi: '#f4aa68', lo: '#7a3e14', fleck: '#52b898', glow: [255, 170, 90] },
    iron_ore: { base: '#8c6c5e', hi: '#cbb8aa', lo: '#4c3832', fleck: '#b45e3a', glow: [200, 150, 120] },
    silver_ore: { base: '#d2dbe6', hi: '#ffffff', lo: '#8497ae', fleck: '#bfe6ff', glow: [200, 235, 255] },
    lead_ore: { base: '#667690', hi: '#aebdd4', lo: '#353f4e', fleck: '#e2b24c', glow: [150, 175, 220] }
  };

  /* ------------------------------------------------------------- particles */
  const PT = [];
  const MAXP = 1100;
  function addP(p) { if (PT.length >= MAXP) PT.splice(0, 40); p.max = p.life; PT.push(p); }
  const FX = CE.fx = { shake: 0, flash: 0, lights: [], t: 0, last: 0, lx: 0, ly: 0, walked: 0, amb: 0, frame: 0 };
  CE.addParticle = addP;
  CE.clearParticles = () => { PT.length = 0; };

  function dust(x, y, n, col, spread, size, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (0.25 + Math.random()) * (spread || 40);
      addP({ k: 'dust', x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - (up || 0), life: 0.55 + Math.random() * 0.7, size: (size || 7) * (0.7 + Math.random() * 0.7), col, dr: 2.2, g: 0, a0: 0.5 });
    }
  }
  function chips(x, y, n, cols, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (0.35 + Math.random() * 0.9) * (speed || 220);
      addP({ k: 'chip', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.6 + Math.random() * 0.7, size: 2.2 + Math.random() * 4.2, col: cols[(Math.random() * cols.length) | 0], dr: 1.3, g: 380, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, a0: 1 });
    }
  }
  function sparks(x, y, n, col, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (0.3 + Math.random()) * (speed || 200);
      addP({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + Math.random() * 0.4, size: 1.4 + Math.random() * 1.6, col: col || '#ffd27a', dr: 2.6, g: 160, a0: 1 });
    }
  }
  function ring(x, y, r, col, life) { addP({ k: 'ring', x, y, vx: 0, vy: 0, life: life || 0.55, size: r, col, dr: 0, g: 0, a0: 0.9 }); }
  CE.fxDust = dust; CE.fxChips = chips; CE.fxSparks = sparks; CE.fxRing = ring;

  function updateParticles(dt) {
    for (let i = PT.length - 1; i >= 0; i--) {
      const p = PT[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.k === 'drip') ring(p.x, p.y, 14, 'rgba(160,210,230,', 0.7);
        PT[i] = PT[PT.length - 1]; PT.pop(); continue;
      }
      if (p.dr) { const f = Math.max(0, 1 - p.dr * dt); p.vx *= f; p.vy *= f; }
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
      if (p.sway) p.x += Math.sin(p.life * p.sway + p.ph) * 14 * dt;
    }
  }
  function drawParticles(g, vx0, vy0, vx1, vy1) {
    g.save();
    for (let i = 0; i < PT.length; i++) {
      const p = PT[i];
      if (p.x < vx0 - 40 || p.x > vx1 + 40 || p.y < vy0 - 40 || p.y > vy1 + 40) continue;
      const t = p.life / p.max;
      switch (p.k) {
        case 'dust': {
          g.globalAlpha = p.a0 * t * t * 1.2 > 1 ? 1 : p.a0 * t * t * 1.2;
          g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * (1 + (1 - t) * 1.5), 0, TAU); g.fill(); break;
        }
        case 'chip': {
          g.globalAlpha = t < 0.25 ? t * 4 : 1; g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          g.fillStyle = p.col; g.fillRect(-p.size, -p.size * 0.7, p.size * 2, p.size * 1.4); ink(g, 1, '#050505'); g.strokeRect(-p.size, -p.size * 0.7, p.size * 2, p.size * 1.4); g.restore(); break;
        }
        case 'spark': {
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = t; g.strokeStyle = p.col; g.lineWidth = p.size; g.lineCap = 'round';
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); g.globalCompositeOperation = 'source-over'; break;
        }
        case 'mote': {
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, Math.sin(t * Math.PI) * p.a0);
          g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill();
          g.globalAlpha *= 0.35; g.beginPath(); g.arc(p.x, p.y, p.size * 2.6, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; break;
        }
        case 'flake': {
          g.globalAlpha = Math.min(1, Math.sin(t * Math.PI) * 1.4) * p.a0; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); break;
        }
        case 'sand': {
          g.globalAlpha = Math.min(1, Math.sin(t * Math.PI) * 1.6) * p.a0; g.fillStyle = p.col; g.fillRect(p.x, p.y, p.size * 1.6, p.size * 0.8); break;
        }
        case 'drip': {
          g.globalAlpha = 0.85; g.strokeStyle = 'rgba(190,225,240,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y - 7); g.lineTo(p.x, p.y); g.stroke(); break;
        }
        case 'ring': {
          const r = p.size * (1 - t) + 2; g.globalAlpha = p.a0 * t; g.strokeStyle = p.col + '1)'; g.lineWidth = 2 * t + 0.6;
          g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.55, 0, 0, TAU); g.stroke(); break;
        }
        case 'shock': {
          const r = p.size * (1 - t * t) + 6; g.globalAlpha = p.a0 * t; g.strokeStyle = p.col + '1)'; g.lineWidth = 5 * t + 1;
          g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke(); break;
        }
      }
    }
    g.restore();
  }

  /* --------------------------------------------------------------- lighting */
  const spriteCache = new Map();
  function glowSprite(col) {
    const k = col[0] + ',' + col[1] + ',' + col[2];
    let s = spriteCache.get(k); if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 128;
    const g = s.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, rgba(col, 0.65)); gr.addColorStop(0.35, rgba(col, 0.28)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    spriteCache.set(k, s); return s;
  }
  let lightCv = null, lightG = null;
  function addLight(x, y, r, i, col, gm) { FX.lights.push({ x, y, r, i, col, gm: gm == null ? 1 : gm }); }
  CE.addLight = addLight;

  function lightPass(c, P) {
    const W = canvas.width, H = canvas.height, k = 4, lw = Math.ceil(W / k), lh = Math.ceil(H / k);
    if (!lightCv) { lightCv = document.createElement('canvas'); lightG = lightCv.getContext('2d'); }
    if (lightCv.width !== lw || lightCv.height !== lh) { lightCv.width = lw; lightCv.height = lh; }
    const g = lightG;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, lw, lh);
    const amb = Math.min(0.95, P.amb + (FX.flash > 0 ? 0 : 0));
    g.fillStyle = 'rgba(' + P.tint + ',' + amb + ')'; g.fillRect(0, 0, lw, lh);
    g.globalCompositeOperation = 'destination-out';
    const px = player.x - camera.x, py = player.y - camera.y;
    const lights = FX.lights;
    // the player always carries a lamp
    const all = [{ x: px, y: py, r: 640, i: 1, col: null, scr: true }].concat(lights);
    for (const L of all) {
      const sx = (L.scr ? L.x : L.x + c.x - camera.x) / k, sy = (L.scr ? L.y : L.y + c.y - camera.y) / k, r = L.r / k;
      if (sx + r < 0 || sy + r < 0 || sx - r > lw || sy - r > lh) continue;
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, 'rgba(0,0,0,' + L.i + ')'); gr.addColorStop(0.35, 'rgba(0,0,0,' + (L.i * 0.78) + ')'); gr.addColorStop(0.7, 'rgba(0,0,0,' + (L.i * 0.32) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    const oldS = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCv, 0, 0, lw, lh, 0, 0, W, H);
    // coloured glow on top (additive)
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.col) continue;
      const sx = L.x + c.x - camera.x, sy = L.y + c.y - camera.y, r = L.r * 0.8;
      if (sx + r < 0 || sy + r < 0 || sx - r > W || sy - r > H) continue;
      ctx.globalAlpha = Math.min(1, L.i * 0.55 * L.gm);
      ctx.drawImage(glowSprite(L.col), sx - r, sy - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 0.16; const lampCol = P === CE.PAL.snow ? [210, 235, 255] : [255, 214, 150];
    ctx.drawImage(glowSprite(lampCol), px - 300, py - 300, 600, 600);
    ctx.restore();
    ctx.imageSmoothingEnabled = oldS;
  }

  /* --------------------------------------------------------------- shapes */
  function octa(Rn, x0, y0, x1, y1, jit) {
    const w = x1 - x0, h = y1 - y0, c = Math.min(6, w * 0.22, h * 0.22);
    const J = () => (Rn() - 0.5) * jit;
    return [[x0 + c + J(), y0 + J()], [x1 - c + J(), y0 + J()], [x1 + J(), y0 + c + J()], [x1 + J(), y1 - c + J()], [x1 - c + J(), y1 + J()], [x0 + c + J(), y1 + J()], [x0 + J(), y1 - c + J()], [x0 + J(), y0 + c + J()]];
  }
  function polyPath(g, pts, map) {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) { const x = map ? pts[i][1] : pts[i][0], y = map ? pts[i][0] : pts[i][1]; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath();
  }

  /* ----------------------------------------------------------- wall blocks */
  function boulderPoly(Rn, cx, cy, r) {
    const n = 9, pts = [], sq = 0.82 + Rn() * 0.18;
    for (let i = 0; i < n; i++) { const a = (i + Rn() * 0.5) / n * TAU, rr = r * (0.78 + Rn() * 0.32); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * sq]); }
    return pts;
  }
  function buildBlocks(w, kind, big) {
    if (big === 'boulder') {
      const Rn = rng(hash32(String(w.key || w.x + ',' + w.y)));
      const L = Math.max(60, num(w.length, 300)), T = Math.max(30, num(w.thickness, 130));
      const blocks = [], rows = 2, rh = T / rows;
      for (let r = 0; r < rows; r++) {
        let u = -L / 2 + 24 + Rn() * 12;
        while (u < L / 2 - 10) {
          const rad = rh * (0.52 + Rn() * 0.20), cy = -T / 2 + rh * (r + 0.5) + (Rn() - 0.5) * 12;
          blocks.push({ pts: boulderPoly(Rn, u, cy, rad), uc: u, shade: (Rn() * 4) | 0, crack: Rn() < 0.4, ore: Rn(), r });
          u += rad * 1.35 + Rn() * 10;
        }
      }
      blocks.sort((a, b) => a.pts[0][1] - b.pts[0][1]);
      return { L, T, blocks, rubble: [] };
    }
    const Rn = rng(hash32(String(w.key || w.x + ',' + w.y)));
    const L = Math.max(60, num(w.length, 440)), T = Math.max(30, num(w.thickness, 64));
    const rows = big ? 3 : T > 84 ? 3 : 2, rh = T / rows;
    const blocks = [];
    const bw0 = big ? 62 : 46, bwv = big ? 44 : 36;
    for (let r = 0; r < rows; r++) {
      let u = -L / 2 - (r % 2 ? Rn() * (bw0 * 0.6) : 0);
      while (u < L / 2) {
        const bw = bw0 + Rn() * bwv;
        const u0 = Math.max(-L / 2, u), u1 = Math.min(L / 2, u + bw);
        if (u1 - u0 > 10) {
          const v0 = -T / 2 + r * rh, v1 = v0 + rh;
          blocks.push({ pts: octa(Rn, u0 + 1, v0 + 1, u1 - 1, v1 - 1, big ? 5 : 3), uc: (u0 + u1) / 2, shade: (Rn() * 4) | 0, crack: Rn() < 0.35, ore: Rn(), r });
        }
        u += bw;
      }
    }
    return { L, T, blocks, rubble: Array.from({ length: 10 }, () => ({ a: Rn(), b: Rn(), s: 2 + Rn() * 4, c: (Rn() * 4) | 0 })) };
  }
  function inHole(uc, holes, pad) {
    for (let i = 0; i < holes.length; i++) { const h = holes[i]; if (h && Math.abs(uc - num(h.u)) < Math.max(40, num(h.w, 110)) / 2 + (pad || 0)) return true; }
    return false;
  }

  /* what is left of a blasted wall: a low, scattered line of rubble */
  const wallGone = w => !!(w && (w.destroyed || w.broken || w.opened));
  function drawDebris(g, w, kind, brick) {
    const L = Math.max(120, num(w.length, 300)), T = Math.max(40, num(w.thickness, 90));
    const B = (brick ? BRICK : RUBBLE)[kind], Rn = rng(hash32('deb' + String(w.key)));
    const horiz = brick ? w.side === 'h' : true;
    g.save(); g.translate(num(w.x), num(w.y)); if (!brick) g.rotate(num(w.angle));
    const n = Math.round(L / 14);
    for (let i = 0; i < n; i++) {
      const u = (Rn() - 0.5) * L * 0.92, v = (Rn() - 0.5) * T * 0.7, s = 3 + Rn() * 6, a = Rn() * TAU;
      const x = horiz ? u : v, y = horiz ? v : u;
      g.beginPath();
      for (let k = 0; k < 5; k++) { const aa = a + k * TAU / 5, rr = s * (0.7 + Rn() * 0.5); const px = x + Math.cos(aa) * rr, py = y + Math.sin(aa) * rr * 0.8; k ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); g.fillStyle = B.f[(Rn() * 4) | 0]; g.fill(); ink(g, 1.5); g.stroke();
    }
    g.restore();
  }

  function drawBrickWall(g, w, kind, t) {
    if (wallGone(w)) { drawDebris(g, w, kind, true); return; }
    let st = WM.get(w);
    if (!st) { st = {}; WM.set(w, st); }
    if (!st.bk || st.bk.L !== num(w.length, 440) || st.bk.T !== num(w.thickness, 64)) st.bk = buildBlocks(w, kind, false);
    const bk = st.bk, B = BRICK[kind], holes = w.holes || [];
    const horiz = w.side === 'h';
    g.save(); g.translate(num(w.x), num(w.y));
    // soft ground shadow
    g.fillStyle = 'rgba(0,0,0,.30)';
    if (horiz) g.fillRect(-bk.L / 2 + 3, -bk.T / 2 + 6, bk.L, bk.T); else g.fillRect(-bk.T / 2 + 6, -bk.L / 2 + 3, bk.T, bk.L);
    for (const b of bk.blocks) {
      if (inHole(b.uc, holes, -4)) continue;
      polyPath(g, b.pts, !horiz);
      g.fillStyle = B.f[b.shade]; g.fill(); ink(g, 2.4); g.stroke();
      // lit top-left facet
      const p = b.pts; g.beginPath();
      const mp = i => horiz ? [p[i][0], p[i][1]] : [p[i][1], p[i][0]];
      const a0 = mp(7), a1 = mp(0), a2 = mp(1); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]);
      g.strokeStyle = B.hi; g.lineWidth = 1.7; g.stroke();
      if (w.cracked && b.crack) {
        const c0 = mp(0), c1 = mp(4); g.beginPath(); g.moveTo(c0[0] * 0.7 + c1[0] * 0.3, c0[1] * 0.7 + c1[1] * 0.3);
        g.lineTo((c0[0] + c1[0]) / 2 + 3, (c0[1] + c1[1]) / 2 - 2); g.lineTo(c0[0] * 0.25 + c1[0] * 0.75, c0[1] * 0.25 + c1[1] * 0.75 + 2);
        g.strokeStyle = '#17120f'; g.lineWidth = 1.8; g.stroke();
      }
    }
    // rubble where the wall has been blasted
    for (const h of holes) {
      if (!h) continue;
      const Rn = rng(hash32(String(w.key) + (h.u | 0)));
      for (let i = 0; i < 7; i++) {
        const u = num(h.u) + (Rn() - 0.5) * num(h.w, 110) * 0.85, v = (Rn() - 0.5) * bk.T * 0.8, s = 2.5 + Rn() * 4;
        const x = horiz ? u : v, y = horiz ? v : u;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 0.3, y - s); g.lineTo(x + s, y - s * 0.2); g.lineTo(x + s * 0.6, y + s * 0.8); g.closePath();
        g.fillStyle = B.f[(Rn() * 4) | 0]; g.fill(); ink(g, 1.3); g.stroke();
      }
    }
    g.restore();
    void t;
  }

  function drawOreBits(g, kind, type, cx, cy, size, seed, t, glint) {
    const O = ORE[type] || ORE.copper_ore, Rn = rng(seed);
    const n = 4 + ((Rn() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const a = Rn() * TAU, d = Rn() * size, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8, s = (size > 20 ? 6 : 4.2) + Rn() * (size > 20 ? 6.5 : 4);
      const pts = []; const m = 5 + ((Rn() * 2) | 0);
      for (let k = 0; k < m; k++) { const aa = (k + Rn() * 0.4) / m * TAU, rr = s * (0.72 + Rn() * 0.5); pts.push([x + Math.cos(aa) * rr, y + Math.sin(aa) * rr * 0.9]); }
      polyPath(g, pts); g.fillStyle = O.base; g.fill(); ink(g, 1.7); g.stroke();
      g.beginPath(); g.moveTo(pts[m - 1][0], pts[m - 1][1]); g.lineTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.strokeStyle = O.hi; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.moveTo(pts[2][0], pts[2][1]); g.lineTo(pts[3][0], pts[3][1]); g.lineTo(pts[4][0], pts[4][1]); g.strokeStyle = O.lo; g.lineWidth = 1.1; g.stroke();
      if (type === 'copper_ore' && Rn() < 0.5) { g.fillStyle = O.fleck; g.fillRect(x + s * 0.2, y + s * 0.1, 2.2, 2.2); }
      if (type === 'lead_ore' && Rn() < 0.35) { g.fillStyle = O.fleck; g.fillRect(x - s * 0.3, y - s * 0.2, 2, 2); }
    }
    if (glint && (type === 'silver_ore' || type === 'copper_ore')) {
      const ph = (t * 0.7 + (seed % 97) / 97) % 1;
      if (ph < 0.18) {
        const k = Math.sin(ph / 0.18 * Math.PI), x = cx + Math.cos(seed) * size * 0.5, y = cy + Math.sin(seed * 1.3) * size * 0.4;
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,' + k + ')'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 6 * k, y); g.lineTo(x + 6 * k, y); g.moveTo(x, y - 6 * k); g.lineTo(x, y + 6 * k); g.stroke(); g.restore();
      }
    }
  }

  /* ------------------------------------------------------------ ore stones */
  function oreModel(o, kind) {
    const Rn = rng((o.seed | 0) || hash32(String(o.key)));
    const r = num(o.radius, 50), pts = [], n = 10;
    for (let i = 0; i < n; i++) { const a = (i + Rn() * 0.45) / n * TAU, rr = r * (0.84 + Rn() * 0.2); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.88]); }
    return { pts, r, cracks: [Rn(), Rn(), Rn()], rub: Array.from({ length: 6 }, () => [Rn() - 0.5, Rn() - 0.5, Rn()]) };
  }
  function drawOreStone(g, o, kind, t) {
    let st = WM.get(o); if (!st) { st = {}; WM.set(o, st); }
    if (!st.m || st.m.r !== num(o.radius, 50)) st.m = oreModel(o, kind);
    const m = st.m, R0 = ROCK[kind], r = m.r;
    g.save(); g.translate(o.x, o.y);
    if (o.looted) {
      // blasted pit with a few chips left behind
      g.beginPath(); g.ellipse(0, 4, r * 0.8, r * 0.5, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.36)'; g.fill();
      for (const q of m.rub) { const x = q[0] * r * 1.3, y = q[1] * r, s = 3 + q[2] * 5; g.beginPath(); g.moveTo(x - s, y + s * 0.4); g.lineTo(x, y - s * 0.7); g.lineTo(x + s, y + s * 0.5); g.closePath(); g.fillStyle = R0.base; g.fill(); ink(g, 1.4); g.stroke(); }
      // regrowth glimmer in the last stretch before the stone returns
      const left = o.lootedAt ? (CE.ORE_RESPAWN_MS - (Date.now() - o.lootedAt)) / 1000 : null;
      if (left != null && left < 25 && left > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - left / 25) * (0.5 + 0.5 * Math.sin(t * 5)); const O = ORE[o.type] || ORE.copper_ore; g.fillStyle = rgba(O.glow, 0.5); g.beginPath(); g.arc(0, 0, r * 0.55, 0, TAU); g.fill(); }
      g.restore(); return;
    }
    g.beginPath(); g.ellipse(5, r * 0.5, r * 0.98, r * 0.5, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.34)'; g.fill();
    polyPath(g, m.pts); g.fillStyle = R0.base; g.fill(); ink(g, 3.2); g.stroke();
    // faceting
    g.save(); polyPath(g, m.pts); g.clip();
    g.fillStyle = 'rgba(0,0,0,.20)'; g.beginPath(); g.ellipse(r * 0.35, r * 0.4, r * 0.95, r * 0.7, 0.4, 0, TAU); g.fill();
    g.fillStyle = R0.hi; g.globalAlpha = 0.32; g.beginPath(); g.ellipse(-r * 0.38, -r * 0.42, r * 0.62, r * 0.42, 0.5, 0, TAU); g.fill(); g.globalAlpha = 1;
    if (kind === 'desert') { g.strokeStyle = 'rgba(70,40,18,.5)'; g.lineWidth = 1.4; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-r, k * r * 0.3); g.quadraticCurveTo(0, k * r * 0.3 + 5, r, k * r * 0.3 - 2); g.stroke(); } }
    if (kind === 'forest') { g.fillStyle = 'rgba(78,120,60,.65)'; g.beginPath(); g.ellipse(r * 0.1, r * 0.62, r * 0.55, r * 0.2, 0.2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-r * 0.5, r * 0.5, r * 0.25, r * 0.12, 0, 0, TAU); g.fill(); }
    if (kind === 'snow') { g.fillStyle = '#f7fbff'; g.beginPath(); g.ellipse(-r * 0.12, -r * 0.55, r * 0.78, r * 0.3, -0.15, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,60,96,.45)'; g.lineWidth = 1.3; g.stroke(); }
    g.restore();
    drawOreBits(g, kind, o.type, 0, kind === 'snow' ? r * 0.12 : 0, r * 0.62, (o.seed | 0) + 17, t, true);
    if (o.cracked) { g.strokeStyle = '#120d0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.4); g.lineTo(-r * 0.1, -r * 0.05); g.lineTo(-r * 0.3, r * 0.3); g.lineTo(r * 0.15, r * 0.6); g.moveTo(-r * 0.1, -r * 0.05); g.lineTo(r * 0.4, 0); g.stroke(); }
    ink(g, 3.2); polyPath(g, m.pts); g.stroke();
    g.restore();
  }

  /* ------------------------------------------------------ tunnel blockers */
  function drawRubbleBlocker(g, w, kind, t) {
    if (wallGone(w)) { drawDebris(g, w, kind, false); return; }
    let st = WM.get(w); if (!st) { st = {}; WM.set(w, st); }
    if (!st.bk || st.bk.L !== num(w.length, 300)) st.bk = buildBlocks(w, kind, 'boulder');
    const bk = st.bk, B = RUBBLE[kind], holes = w.holes || [];
    g.save(); g.translate(num(w.x), num(w.y)); g.rotate(num(w.angle));
    g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(-bk.L / 2 + 3, -bk.T / 2 + 7, bk.L, bk.T);
    for (const b of bk.blocks) {
      if (inHole(b.uc, holes, -6)) continue;
      polyPath(g, b.pts); g.fillStyle = B.f[b.shade]; g.fill(); ink(g, 2.8); g.stroke();
      g.beginPath(); g.moveTo(b.pts[7][0], b.pts[7][1]); g.lineTo(b.pts[0][0], b.pts[0][1]); g.lineTo(b.pts[1][0], b.pts[1][1]); g.strokeStyle = B.hi; g.lineWidth = 2; g.stroke();
      if (b.ore < 0.34 && !w.oreLooted && w.oreType && w.oreType !== 'none') {
        const cx = b.uc, cy = (b.pts[0][1] + b.pts[4][1]) / 2;
        drawOreBits(g, kind, w.oreType, cx, cy, 11, hash32(String(w.key) + b.uc), t, true);
      }
      if (w.cracked && b.crack) { g.beginPath(); g.moveTo(b.pts[0][0] + 6, b.pts[0][1] + 3); g.lineTo(b.uc, (b.pts[0][1] + b.pts[4][1]) / 2); g.lineTo(b.pts[4][0] - 6, b.pts[4][1] - 3); g.strokeStyle = '#120d0a'; g.lineWidth = 2; g.stroke(); }
    }
    for (const h of holes) {
      if (!h) continue; const Rn = rng(hash32(String(w.key) + (h.u | 0)));
      for (let i = 0; i < 9; i++) {
        const x = num(h.u) + (Rn() - 0.5) * num(h.w, 110) * 0.85, y = (Rn() - 0.5) * bk.T * 0.8, s = 3 + Rn() * 5;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 0.2, y - s); g.lineTo(x + s, y - s * 0.1); g.lineTo(x + s * 0.5, y + s * 0.8); g.closePath(); g.fillStyle = B.f[(Rn() * 4) | 0]; g.fill(); ink(g, 1.4); g.stroke();
      }
    }
    g.restore();
  }
  function drawPortalBlocker(g, w, kind, t) {
    if (wallGone(w)) { drawDebris(g, Object.assign({}, w, { key: w.key, length: Math.max(160, num(w.length, 340)), thickness: Math.max(50, num(w.thickness, 92)) }), kind, false); return; }
    let st = WM.get(w); if (!st) { st = {}; WM.set(w, st); }
    const L = Math.max(160, num(w.length, 340)), T = Math.max(50, num(w.thickness, 92)), holes = w.holes || [];
    if (!st.bk || st.bk.L !== L) st.bk = buildBlocks(Object.assign({}, w, { length: L, thickness: T }), kind, true);
    const bk = st.bk, A = ACCENT[kind];
    g.save(); g.translate(num(w.x), num(w.y)); g.rotate(num(w.angle));
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-L / 2 + 3, -T / 2 + 7, L, T);
    const pal = kind === 'snow' ? ['#7d90ac', '#6c809e', '#8da1bc', '#62768f'] : kind === 'desert' ? ['#8a5a30', '#7a4d28', '#97663a', '#6e4423'] : ['#4a4f4c', '#3f4442', '#555a56', '#383c3a'];
    for (const b of bk.blocks) {
      if (inHole(b.uc, holes, -6)) continue;
      polyPath(g, b.pts); g.fillStyle = pal[b.shade]; g.fill(); ink(g, 3); g.stroke();
      g.beginPath(); g.moveTo(b.pts[7][0], b.pts[7][1]); g.lineTo(b.pts[0][0], b.pts[0][1]); g.lineTo(b.pts[1][0], b.pts[1][1]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.8; g.stroke();
    }
    // glowing seal rune
    if (!holes.length) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.2);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba(A, 0.10 + 0.10 * pulse); g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = rgba(A, 0.55 + 0.4 * pulse); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 26); g.moveTo(-26, 0); g.lineTo(26, 0); g.lineWidth = 2.2; g.stroke();
      g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fillStyle = rgba(A, 0.9); g.fill();
    }
    for (const h of holes) {
      if (!h) continue; const Rn = rng(hash32(String(w.key) + (h.u | 0)));
      for (let i = 0; i < 10; i++) { const x = num(h.u) + (Rn() - 0.5) * num(h.w, 110) * 0.85, y = (Rn() - 0.5) * T * 0.8, s = 3 + Rn() * 5; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s * 0.8); g.closePath(); g.fillStyle = pal[(Rn() * 4) | 0]; g.fill(); ink(g, 1.4); g.stroke(); }
    }
    g.restore();
  }

  /* ----------------------------------------------------------------- chests */
  const CH = {
    forest: { wood: '#7a5130', wood2: '#5a3a20', hi: '#a77848', band: '#2f333a', bandHi: '#6a7280' },
    snow: { wood: '#5d7499', wood2: '#435877', hi: '#92b0d6', band: '#2c3646', bandHi: '#7e92b2' },
    desert: { wood: '#b88a3e', wood2: '#8b6428', hi: '#e8c176', band: '#5b3f1c', bandHi: '#e2b64e' }
  };
  function chestEmpty(k) { return k.opened && Array.isArray(k.slots) && k.slots.every(s => !s); }
  function drawChest(g, k, idx, kind, t, near) {
    const C = CH[kind], open = !!k.opened, st = WM.get(k) || {}; WM.set(k, st);
    g.save(); g.translate(k.x, k.y);
    // ground ring + shadow
    g.beginPath(); g.ellipse(2, 20, 46, 17, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.38)'; g.fill();
    const body = (y0, h) => { g.beginPath(); g.roundRect(-34, y0, 68, h, 5); };
    // body
    body(-12, 34); g.fillStyle = C.wood; g.fill(); ink(g, 3.4); g.stroke();
    g.strokeStyle = C.wood2; g.lineWidth = 1.6; for (const y of [-1, 9]) { g.beginPath(); g.moveTo(-32, y); g.lineTo(32, y); g.stroke(); }
    for (const x of [-22, 22]) { g.fillStyle = C.band; g.fillRect(x - 5, -12, 10, 34); g.strokeStyle = '#050505'; g.lineWidth = 1.6; g.strokeRect(x - 5, -12, 10, 34); g.fillStyle = C.bandHi; g.fillRect(x - 4, -11, 2, 32); }
    if (!open) {
      // closed lid
      g.beginPath(); g.moveTo(-34, -12); g.lineTo(-34, -20); g.quadraticCurveTo(0, -42, 34, -20); g.lineTo(34, -12); g.closePath();
      g.fillStyle = C.hi; g.fill(); ink(g, 3.4); g.stroke();
      g.strokeStyle = C.wood2; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-26, -19); g.quadraticCurveTo(0, -35, 26, -19); g.stroke();
      for (const x of [-22, 22]) { g.fillStyle = C.band; g.beginPath(); g.moveTo(x - 5, -13); g.lineTo(x - 5, -22); g.quadraticCurveTo(x, -26, x + 5, -22); g.lineTo(x + 5, -13); g.closePath(); g.fill(); g.strokeStyle = '#050505'; g.lineWidth = 1.5; g.stroke(); }
      g.fillStyle = '#e1bb4b'; g.beginPath(); g.roundRect(-6, -17, 12, 13, 2); g.fill(); ink(g, 2); g.stroke();
      g.fillStyle = '#2a1e08'; g.beginPath(); g.arc(0, -12, 1.8, 0, TAU); g.fill(); g.fillRect(-0.8, -12, 1.6, 4);
      // sparkle
      const ph = (t * 0.8 + idx * 0.37) % 1;
      if (ph < 0.2) { const kk = Math.sin(ph / 0.2 * Math.PI); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,240,170,' + kk + ')'; g.lineWidth = 1.8; const sx = -18 + idx * 7 % 30, sy = -26; g.beginPath(); g.moveTo(sx - 7 * kk, sy); g.lineTo(sx + 7 * kk, sy); g.moveTo(sx, sy - 7 * kk); g.lineTo(sx, sy + 7 * kk); g.stroke(); g.globalCompositeOperation = 'source-over'; }
    } else {
      // open: dark interior, lid tipped back
      g.beginPath(); g.roundRect(-30, -10, 60, 14, 4); g.fillStyle = '#0b0805'; g.fill();
      if (!chestEmpty(k)) { g.fillStyle = 'rgba(255,214,110,.5)'; g.beginPath(); g.ellipse(0, -3, 20, 4, 0, 0, TAU); g.fill(); }
      g.beginPath(); g.roundRect(-34, -34, 68, 16, 4); g.fillStyle = C.wood2; g.fill(); ink(g, 3); g.stroke();
      g.strokeStyle = C.hi; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-30, -31); g.lineTo(30, -31); g.stroke();
      g.fillStyle = C.band; g.fillRect(-27, -34, 10, 16); g.fillRect(17, -34, 10, 16);
    }
    g.restore();
    if (near > 0) {
      const bob = Math.sin(t * 4) * 3; g.save(); g.globalAlpha = near;
      g.translate(k.x, k.y - 58 + bob); g.fillStyle = '#f4f4f4'; ink(g, 2.6); g.beginPath(); g.moveTo(0, 9); g.lineTo(-9, -4); g.lineTo(9, -4); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
  }

  /* ------------------------------------------------------------------ exit */
  function drawExit(g, kind, t) {
    const A = ACCENT[kind], x = 0, y = 125;
    g.save(); g.translate(x, y);
    // shaft of daylight
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(0, 40, 0, -170); gr.addColorStop(0, rgba(A, 0.30)); gr.addColorStop(1, rgba(A, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(-50, 36); g.lineTo(50, 36); g.lineTo(122, -170); g.lineTo(-122, -170); g.closePath(); g.fill(); g.restore();
    // stone frame
    g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(0, 40, 80, 18, 0, 0, TAU); g.fill();
    g.beginPath(); g.roundRect(-60, -34, 120, 74, 8); g.fillStyle = kind === 'snow' ? '#6c809e' : kind === 'desert' ? '#8e5e34' : '#4f4b43'; g.fill(); ink(g, 4.5); g.stroke();
    g.beginPath(); g.roundRect(-46, -22, 92, 58, 6); g.fillStyle = '#0d0b09'; g.fill(); ink(g, 3); g.stroke();
    // bright stairway going up
    const sg = g.createLinearGradient(0, -22, 0, 36); sg.addColorStop(0, rgba(A, 0.95)); sg.addColorStop(1, rgba(A, 0.25));
    g.fillStyle = sg; g.beginPath(); g.roundRect(-44, -20, 88, 14, 4); g.fill();
    for (let i = 0; i < 4; i++) { const yy = -6 + i * 10, ww = 88 - i * 6; g.fillStyle = i % 2 ? 'rgba(34,30,26,.9)' : 'rgba(58,52,44,.9)'; g.fillRect(-ww / 2, yy, ww, 9); g.strokeStyle = '#050505'; g.lineWidth = 1.4; g.strokeRect(-ww / 2, yy, ww, 9); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-ww / 2 + 1, yy + 1, ww - 2, 2); }
    g.fillStyle = '#d8d8d8'; g.font = 'bold 11px monospace'; g.textAlign = 'center'; g.fillText('EXIT', 0, 56);
    // torches
    for (const sx of [-82, 82]) {
      g.fillStyle = '#4a3320'; g.fillRect(sx - 3, -4, 6, 30); g.strokeStyle = '#050505'; g.lineWidth = 1.8; g.strokeRect(sx - 3, -4, 6, 30);
      g.fillStyle = '#2b2b2f'; g.fillRect(sx - 6, -8, 12, 7); g.strokeRect(sx - 6, -8, 12, 7);
      const fl = 0.8 + 0.2 * Math.sin(t * 11 + sx), h = 16 * fl;
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,150,40,.9)'; g.beginPath(); g.moveTo(sx - 6, -8); g.quadraticCurveTo(sx - 8, -8 - h * 0.6, sx + Math.sin(t * 7 + sx) * 2, -8 - h); g.quadraticCurveTo(sx + 8, -8 - h * 0.6, sx + 6, -8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,230,140,.95)'; g.beginPath(); g.moveTo(sx - 3, -8); g.quadraticCurveTo(sx - 3, -8 - h * 0.4, sx, -8 - h * 0.62); g.quadraticCurveTo(sx + 3, -8 - h * 0.4, sx + 3, -8); g.closePath(); g.fill(); g.restore();
    }
    g.restore();
  }

  /* ----------------------------------------------------------------- ponds */
  function drawPond(g, p, kind, t) {
    let st = WM.get(p); if (!st) { st = {}; WM.set(p, st); }
    if (!st.pts) {
      const Rn = rng((p.seed | 0) || 77), n = 22; st.pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 0.86 + Rn() * 0.2 + Math.sin(a * 3 + (p.phase || 0)) * 0.06; st.pts.push([Math.cos(a) * p.rx * k, Math.sin(a) * p.ry * k]); }
    }
    g.save(); g.translate(p.x, p.y);
    g.save(); g.scale(1.14, 1.14); polyPath(g, st.pts); g.fillStyle = kind === 'snow' ? '#dfeaf6' : '#2a2f2c'; g.fill(); ink(g, 3); g.stroke(); g.restore();
    polyPath(g, st.pts); g.fillStyle = kind === 'snow' ? '#bde0f2' : '#25495a'; g.fill(); ink(g, 3); g.stroke();
    g.save(); polyPath(g, st.pts); g.clip();
    if (kind === 'snow') {
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.8; g.beginPath(); const Rn = rng((p.seed | 0) + 3);
      for (let i = 0; i < 6; i++) { let x = (Rn() - 0.5) * p.rx * 1.6, y = (Rn() - 0.5) * p.ry * 1.4; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Rn() - 0.5) * 36; y += (Rn() - 0.5) * 24; g.lineTo(x, y); } }
      g.stroke(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-p.rx * 0.25, -p.ry * 0.3, p.rx * 0.5, p.ry * 0.22, 0, 0, TAU); g.fill();
    } else {
      g.fillStyle = 'rgba(120,200,225,.20)'; g.beginPath(); g.ellipse(-p.rx * 0.2, -p.ry * 0.25, p.rx * 0.55, p.ry * 0.25, 0, 0, TAU); g.fill();
      for (let k = 0; k < 3; k++) { const ph = (t * 0.35 + k / 3 + (p.phase || 0)) % 1; g.strokeStyle = 'rgba(190,230,245,' + (0.5 * (1 - ph)) + ')'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(Math.sin(k * 2.1) * p.rx * 0.3, Math.cos(k * 1.7) * p.ry * 0.2, p.rx * (0.15 + ph * 0.7), p.ry * (0.15 + ph * 0.7), 0, 0, TAU); g.stroke(); }
    }
    g.restore(); g.restore();
  }

  /* ----------------------------------------------------------- world drawer */
  let warned = 0;
  CE.drawWorld = function (c) {
    const R = CE.getRaster(c); if (!R) return;
    const kind = kindOf(c), P = CE.palOf(R), t = now();
    R.pl_x = player.x - c.x; R.pl_y = player.y - c.y;
    CE.resetFrameBudget(FX.frame);
    CE.drawFloor(c, R);
    const v = CE.viewRectLocal(c, 130);
    const inV = (x, y, r) => x + r >= v.x0 && x - r <= v.x1 && y + r >= v.y0 && y - r <= v.y1;
    const g = ctx; g.save(); g.translate(c.x, c.y);
    const L = FX.lights; L.length = 0;
    try {
      for (const p of c.waterPonds || []) if (p && inV(p.x, p.y, Math.max(p.rx, p.ry) * 1.2)) drawPond(g, p, kind, t);
      // pocket "treasure room" floor ring
      for (const k of c.chests || []) if (k && inV(k.x, k.y, 90)) {
        g.beginPath(); g.ellipse(k.x, k.y + 6, 70, 40, 0, 0, TAU); g.fillStyle = kind === 'snow' ? 'rgba(120,150,190,.18)' : 'rgba(0,0,0,.16)'; g.fill();
      }
      for (const o of c.oreStones || []) if (o && inV(o.x, o.y, num(o.radius, 50) + 20)) {
        drawOreStone(g, o, kind, t);
        if (!o.looted && (o.type === 'silver_ore')) addLight(o.x, o.y, 120, 0.25, ORE.silver_ore.glow);
      }
      for (const w of c.explodableWalls || []) {
        if (!w || w.tunnelWall) continue;
        if (inV(num(w.x), num(w.y), num(w.length, 440) / 2 + 30)) drawBrickWall(g, w, kind, t);
      }
      for (const w of c.tunnelWalls || []) {
        if (!w || !inV(num(w.x), num(w.y), 200)) continue;
        if (w.blockerRole === 'cave_portal') { drawPortalBlocker(g, w, kind, t); if (!wallGone(w) && !(w.holes && w.holes.length)) addLight(w.x, w.y, 230, 0.55, ACCENT[kind]); }
        else drawRubbleBlocker(g, w, kind, t);
      }
      c.chests && c.chests.forEach((k, i) => {
        if (!k || !inV(k.x, k.y, 90)) return;
        const d = Math.hypot(R.pl_x - k.x, R.pl_y - k.y), near = clamp((190 - d) / 60, 0, 1);
        drawChest(g, k, i, kind, t, (!k.opened || !chestEmpty(k)) ? near : 0);
        if (!k.opened) addLight(k.x, k.y, 190, 0.5, [255, 214, 120]);
      });
      if (CE.drawGroundItems) CE.drawGroundItems(g, c, inV, t, addLight);
      if (inV(0, 125, 260)) drawExit(g, kind, t);
      addLight(0, 125, 480, 0.8, ACCENT[kind], 0.3);
      addLight(-82, 100, 260, 0.8, [255, 160, 70]); addLight(82, 100, 260, 0.8, [255, 160, 70]);
      // emissive decor (crystals, mushrooms, ice)
      const CELL = CE.CELL, cx0 = Math.floor((v.x0 - 120) / CELL), cx1 = Math.floor((v.x1 + 120) / CELL), cy0 = Math.floor((v.y0 - 120) / CELL), cy1 = Math.floor((v.y1 + 120) / CELL);
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) for (const e of CE.decorCell(R, cx, cy).emit) {
        const fl = 0.78 + 0.22 * Math.sin(t * 1.8 + e.ph);
        addLight(e.x, e.y - 6, e.r, 0.55 * fl, e.col);
        if (e.t === 'shroom' && Math.random() < 0.004) addP({ k: 'mote', x: c.x + e.x, y: c.y + e.y - 10, vx: (Math.random() - 0.5) * 8, vy: -10 - Math.random() * 12, life: 3 + Math.random() * 2, size: 1.6, col: rgba(e.col, 0.9), a0: 0.9, g: 0, dr: 0.2 });
      }
      for (const e of explosions || []) if (e && e.life > 0) addLight(e.x - c.x, e.y - c.y, 360 + 260 * (e.life / e.max), 1, [255, 190, 100]);
    } catch (err) { if (!warned++) console.warn('V7.96 world draw', err); }
    g.restore();
  };

  /* ------------------------------------------------------ frame post-pass */
  CE.postDraw = function (c, dt) {
    const R = CE.getRaster(c), P = CE.palOf(R), kind = kindOf(c), t = now();
    updateParticles(dt);
    ambient(c, R, kind, dt);
    ctx.save(); ctx.translate(-camera.x, -camera.y);
    drawParticles(ctx, camera.x, camera.y, camera.x + canvas.width, camera.y + canvas.height);
    ctx.restore();
    lightPass(c, P);
    // the player always reads clearly on top of the dark layer
    try { if (window.sfDP) { ctx.save(); ctx.translate(-camera.x, -camera.y); window.sfDP(); ctx.restore(); } } catch (_) { }
    void t;
  };

  function ambient(c, R, kind, dt) {
    FX.amb += dt * (kind === 'snow' ? 26 : kind === 'desert' ? 20 : 12);
    let guard = 0;
    while (FX.amb >= 1 && guard++ < 6) {
      FX.amb -= 1;
      const x = camera.x + Math.random() * canvas.width, y = camera.y + Math.random() * canvas.height;
      const lx = x - c.x, ly = y - c.y; if (CE.sdfAt(R, lx, ly) < 12) continue;
      if (kind === 'snow') addP({ k: 'flake', x, y: y - 40, vx: -6 + Math.random() * 12, vy: 14 + Math.random() * 20, life: 5 + Math.random() * 4, size: 1.1 + Math.random() * 1.7, col: '#ffffff', a0: 0.85, sway: 1.6, ph: Math.random() * 6, g: 0, dr: 0 });
      else if (kind === 'desert') addP({ k: 'sand', x, y, vx: 30 + Math.random() * 38, vy: -4 + Math.random() * 8, life: 3 + Math.random() * 3, size: 1.1 + Math.random() * 1.1, col: '#e6c07a', a0: 0.7, g: 0, dr: 0 });
      else addP({ k: 'mote', x, y, vx: -3 + Math.random() * 6, vy: -7 - Math.random() * 9, life: 4 + Math.random() * 4, size: 1 + Math.random() * 1.2, col: Math.random() < 0.5 ? 'rgba(150,255,170,1)' : 'rgba(255,240,150,1)', a0: 0.75, g: 0, dr: 0 });
    }
    // cave drips (forest + snow melt)
    if (kind !== 'desert' && Math.random() < dt * 0.7) {
      const x = camera.x + Math.random() * canvas.width, y = camera.y + Math.random() * canvas.height;
      if (CE.sdfAt(R, x - c.x, y - c.y) > 30) addP({ k: 'drip', x, y: y - 50, vx: 0, vy: 160, life: 0.3, size: 1, col: '#fff', g: 600, dr: 0, a0: 1 });
    }
    // footstep puffs
    const dx = player.x - FX.lx, dy = player.y - FX.ly;
    if (Math.abs(dx) < 80 && Math.abs(dy) < 80) FX.walked += Math.hypot(dx, dy);
    FX.lx = player.x; FX.ly = player.y;
    if (FX.walked > 44) {
      FX.walked = 0;
      const col = kind === 'snow' ? 'rgba(240,248,255,1)' : kind === 'desert' ? 'rgba(226,190,128,1)' : 'rgba(150,146,130,1)';
      dust(player.x - Math.sign(dx) * 8, player.y + 14, kind === 'snow' ? 3 : 2, col, 28, kind === 'snow' ? 4 : 5, 4);
    }
  }

  // destruction effects (dynamite)
  CE.blastFx = function (c, x, y) {
    const kind = kindOf(c), R = RUBBLE[kind];
    const dcol = kind === 'snow' ? 'rgba(232,242,252,1)' : kind === 'desert' ? 'rgba(214,170,104,1)' : 'rgba(128,122,108,1)';
    dust(x, y, 26, dcol, 150, 11, 22);
    dust(x, y, 14, 'rgba(40,36,32,1)', 90, 9, 10);
    chips(x, y, 34, R.f.concat([R.hi]), 330);
    sparks(x, y, 26, '#ffd27a', 340);
    addP({ k: 'shock', x, y, vx: 0, vy: 0, life: 0.5, size: 150, col: 'rgba(255,225,170,', a0: 0.85, dr: 0, g: 0 });
    ring(x, y, 70, 'rgba(255,255,255,', 0.5);
    FX.shake = Math.max(FX.shake, 15);
  };
})();
