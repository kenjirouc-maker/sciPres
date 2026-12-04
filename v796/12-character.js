/* ==========================================================================
   V7.96 CAVE ENGINE — top-down character.
   The old sprite was a front-facing doll (hair "up", shirt "down") that spun
   with the aim, so it ended up upside-down when aiming left. This draws the
   character as seen from ABOVE in the aim frame (+x = facing): shoulders and
   clothes behind, head with hair on top, face toward the aim, arms and hands on
   the weapon, boots trailing behind. Armour/accessories sit where they
   physically belong, and the face reacts (attack, hurt, joy, worry, blink).
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.character) return;
  const TAU = Math.PI * 2, INK = '#111';
  const num = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
  const HAIR = ['#242424', '#493021', '#d1a044', '#873c2a', '#5e3a86', null];
  const HAIR_HI = ['#4a4a4a', '#75492f', '#f0c870', '#b45a40', '#8a60b8', null];
  const CLOTH = [{ c: '#56804b', a: '#d8e4ad' }, { c: '#b18a52', a: '#513a22' }, { c: '#3977a8', a: '#c1e8ff' }, { c: '#777f89', a: '#d6dde5' }, { c: '#a83a32', a: '#f1b45d' }, null];
  const SKIN = ['#ffe0c2', '#f2c49b', '#d99b6c', '#a96d48', '#70452f', '#ffffff'];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };

  /* ---- expression state ------------------------------------------------- */
  const X = CE.expr = { attack: 0, hurt: 0, happy: 0, lastHp: null, lastX: 0, lastY: 0, phase: 0, moving: 0, blinkAt: 0, blinkUntil: 0 };
  CE.setExpr = (k, ms) => { X[k] = Math.max(X[k], performance.now() + ms); };
  try {
    const st = window.showToast;
    if (typeof st === 'function' && !st.__ce796) {
      const w = function (m) { try { if (/picked|collected|looted|opened|found|crafted|smelted|bought|purchased|sold|ate|delicious|quest (complete|done)|reward|\+\$/i.test(String(m))) CE.setExpr('happy', 1100); } catch (_) { } return st.apply(this, arguments); };
      w.__ce796 = true; window.showToast = w;
    }
  } catch (_) { }

  function appearanceOf(over, pl) {
    let a = over && typeof over === 'object' ? over : null;
    if (!a) {
      try {
        const id = String(window.__sfActiveCharacterId || ''), ch = Array.isArray(window.__sfCharacters) ? window.__sfCharacters.find(c => c && String(c.id) === id) : null;
        a = ch || (typeof activeWorld !== 'undefined' && activeWorld && activeWorld.characterAppearance) || null;
        if (!a && Array.isArray(window.savedWorlds)) { const w = window.savedWorlds.find(w => w && String(w.id) === String(window.activeWorldId)); a = w && w.characterAppearance; }
      } catch (_) { }
    }
    const cl = (v, m) => Math.max(0, Math.min(m - 1, Math.floor(num(v, 0))));
    a = a || {};
    return { hair: cl(a.hairType, 6), clothes: cl(a.clothesType, 6), skin: cl(a.skinTone, 6) };
  }

  const P = (g, pts, fill, lw) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw || 1.2; g.strokeStyle = INK; g.stroke(); };
  const circ = (g, x, y, r, fill, lw) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 1.2; g.strokeStyle = INK; g.stroke(); } };
  const ell = (g, x, y, rx, ry, fill, lw, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 1.2; g.strokeStyle = INK; g.stroke(); } };

  function mood(pl, isLocal, now) {
    if (!isLocal) return 'neutral';
    if (now < X.hurt) return 'hurt';
    if (now < X.attack) return 'attack';
    if (now < X.happy) return 'happy';
    if (num(pl.hp, 100) < num(pl.maxHp, 100) * 0.28) return 'worried';
    return 'neutral';
  }

  function face(g, hx, hr, m, blink, s) {
    const ex = hx + hr * 0.52, ey = hr * 0.42, mx = hx + hr * 0.86;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
    for (const sd of [-1, 1]) {
      const y = sd * ey;
      // brow (further back than the eye); slant shows the emotion
      let inX = ex - 2.4, outX = ex - 2.4, ib = 2.4, ob = 5.8;
      if (m === 'attack') { inX = ex - 0.2; outX = ex - 3.2; } else if (m === 'hurt') { inX = ex - 3.4; outX = ex - 1.6; } else if (m === 'worried') { inX = ex - 3.6; outX = ex - 1.4; } else if (m === 'happy') { inX = ex - 3.4; outX = ex - 3.4; }
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(inX, sd * ib); g.lineTo(outX, sd * ob); g.stroke();
      if (blink || m === 'happy') { g.lineWidth = 1.3; g.beginPath(); if (m === 'happy') { g.moveTo(ex - 1.4, y - 1.8); g.quadraticCurveTo(ex + 1.6, y, ex - 1.4, y + 1.8); } else { g.moveTo(ex, y - 1.7); g.lineTo(ex, y + 1.7); } g.stroke(); }
      else if (m === 'hurt') { g.lineWidth = 1.2; g.beginPath(); g.moveTo(ex - 1.3, y - 1.5); g.lineTo(ex + 1.3, y + 1.5); g.moveTo(ex - 1.3, y + 1.5); g.lineTo(ex + 1.3, y - 1.5); g.stroke(); }
      else if (m === 'attack') { ell(g, ex, y, 1.0, 1.9, '#111', 0); g.fillStyle = '#fff'; g.fillRect(ex - 0.2, y - 0.9, 0.9, 0.9); }
      else { ell(g, ex, y, 1.45, 1.8, '#111', 0); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 0.55, y - 0.5, 0.5, 0, TAU); g.fill(); }
    }
    g.lineWidth = 1.3;
    if (m === 'attack') { ell(g, mx - 0.3, 0, 1.5, 2.6, '#3a0c0c', 1.1); }
    else if (m === 'hurt') { g.beginPath(); g.moveTo(mx - 0.8, -2.4); g.lineTo(mx + 0.8, -1.2); g.lineTo(mx - 0.8, 0); g.lineTo(mx + 0.8, 1.2); g.lineTo(mx - 0.8, 2.4); g.stroke(); }
    else if (m === 'happy') { g.beginPath(); g.moveTo(mx - 1.6, -3); g.quadraticCurveTo(mx + 2.6, 0, mx - 1.6, 3); g.stroke(); }
    else if (m === 'worried') { g.beginPath(); g.moveTo(mx + 0.6, -2.4); g.quadraticCurveTo(mx - 1, 0, mx + 0.6, 2.4); g.stroke(); }
    else { g.beginPath(); g.moveTo(mx, -1.9); g.lineTo(mx, 1.9); g.stroke(); }
  }

  function hairStyle(g, t, hx, hr, col, hi) {
    const cap = (a0) => { g.beginPath(); g.arc(hx, 0, hr + 0.4, a0, TAU - a0); g.quadraticCurveTo(hx + hr * 0.18, 0, hx + Math.cos(a0) * (hr + 0.4), Math.sin(a0) * (hr + 0.4)); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke(); };
    if (t === 0) { cap(0.95); g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.arc(hx, 0, hr * 0.62, 2.3, 3.9); g.stroke(); }
    else if (t === 1) { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.62 + i * 0.095) * (i % 2 ? -1 : 1) + (i % 2 ? 0 : 0); const aa = (i < 5 ? 1 : -1) * (1.2 + (i % 5) * 0.4); P(g, [[hx + Math.cos(aa - 0.22) * hr, Math.sin(aa - 0.22) * hr], [hx + Math.cos(aa) * (hr + 4.6), Math.sin(aa) * (hr + 4.6)], [hx + Math.cos(aa + 0.22) * hr, Math.sin(aa + 0.22) * hr]], col, 1); } cap(1.0); }
    else if (t === 2) { ell(g, hx - hr * 1.15, 0, hr * 1.05, hr * 0.95, col, 1.2); cap(0.9); g.strokeStyle = hi; g.lineWidth = 1; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(hx - hr * 0.2, sd * hr * 0.7); g.quadraticCurveTo(hx - hr * 1.2, sd * hr * 0.9, hx - hr * 2, sd * hr * 0.5); g.stroke(); } }
    else if (t === 3) { const pts = [[-1.55, 0.2], [-1.25, 0.58], [-0.8, 0.88], [-0.3, 1.02], [0.2, 1.0], [0.75, 0.9], [1.1, 0.7], [1.5, 0.35]]; for (const sd of [-1, 1]) for (const p of pts) circ(g, hx - hr * 0.1 + Math.cos(Math.PI + sd * (0.4 + p[1] * 1.0)) * hr * 0.95 * (p[0] < 0 ? 1 : 0.98), sd * Math.sin(0.4 + p[1] * 1.0) * hr * 0.95, 2.9, col, 1); circ(g, hx - hr * 0.55, 0, hr * 0.55, col, 1); circ(g, hx - hr * 0.1, 0, hr * 0.62, col, 0); cap(1.05); g.fillStyle = hi; for (const q of [[-0.4, -0.6], [-0.7, 0.4], [0.1, 0.65]]) { g.beginPath(); g.arc(hx + q[0] * hr, q[1] * hr, 1.2, 0, TAU); g.fill(); } }
    else if (t === 4) { ell(g, hx - hr * 0.05, 0, hr * 0.98, hr * 0.3, col, 1.2); for (let i = -3; i <= 3; i++) P(g, [[hx + i * 3.0 - 1.4, -1.4], [hx + i * 3.0, -5.2 + Math.abs(i) * 0.5 - 1], [hx + i * 3.0 + 1.4, -1.4]], col, 0.9), P(g, [[hx + i * 3.0 - 1.4, 1.4], [hx + i * 3.0, 5.2 - Math.abs(i) * 0.5 + 1], [hx + i * 3.0 + 1.4, 1.4]], col, 0.9); ell(g, hx - hr * 0.05, 0, hr * 0.98, hr * 0.28, col, 0); g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(hx - hr * 0.8, 0); g.lineTo(hx + hr * 0.6, 0); g.stroke(); }
  }

  function arm(g, x0, y0, x1, y1, col, skin) {
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = col; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }

  function drawChar(g, over, pl) {
    const n = num(pl.radius, 18), now = performance.now(), isLocal = pl === player || !over;
    const ap = appearanceOf(over, pl), skin = SKIN[ap.skin], H = HAIR[ap.hair], Hh = HAIR_HI[ap.hair], C = CLOTH[ap.clothes];
    if (isLocal) {
      if (X.lastHp != null && num(pl.hp) < X.lastHp - 0.4) CE.setExpr('hurt', 520);
      else if (X.lastHp != null && num(pl.hp) > X.lastHp + 2) CE.setExpr('happy', 700);
      X.lastHp = num(pl.hp);
      const dx = pl.x - X.lastX, dy = pl.y - X.lastY; X.lastX = pl.x; X.lastY = pl.y;
      const sp = Math.hypot(dx, dy); X.moving += ((sp > 0.3 && sp < 60 ? 1 : 0) - X.moving) * 0.25; X.phase += sp * 0.16;
      const ma = pl.__sfMeleeAnim; if (ma && ma.elapsed != null && num(ma.elapsed) < num(ma.duration, 0.4)) CE.setExpr('attack', 120);
      if (now > X.blinkAt) { X.blinkUntil = now + 130; X.blinkAt = now + 2200 + Math.random() * 3200; }
    }
    const m = mood(pl, isLocal, now), blink = isLocal && now < X.blinkUntil;
    const held = (typeof inventory !== 'undefined' && isLocal && Array.isArray(inventory)) ? inventory[(typeof activeSlot !== 'undefined' ? activeSlot : 1) - 1] : null;
    const gun = !!(held && /gun|slugger|scrap|quick|bull|web|side|thrust|power|tetanus|shotty/.test(String(held.id)));
    const cop = !!pl.copperChestplateEquipped, helm = !!pl.helmetEquipped, chelm = !!pl.copperHelmetEquipped;
    const runner = !!pl.runnerShoesEquipped, cboots = !!pl.copperBootsEquipped, tooth = !!pl.toothGlovesEquipped;
    const hx = n * 0.1, hr = n * 0.6, sway = Math.sin(X.phase) * X.moving;
    const sleeve = cop ? '#bd7138' : C ? C.c : skin;

    // boots trail behind the body, stepping as it moves (drawn only outside the body circle)
    g.save(); g.beginPath(); g.rect(-n * 2.5, -n * 2.5, n * 5, n * 5); g.arc(0, 0, n - 0.6, 0, TAU, true); g.clip('evenodd');
    const boot = runner ? '#39a84c' : cboots ? '#c8783d' : '#3b2a1c';
    for (const sd of [-1, 1]) { const st = sd * sway; ell(g, -n * 0.98 + st * 3.2, sd * n * 0.42, n * 0.34, n * 0.2, boot, 1.3); if (runner) { g.strokeStyle = '#d72304'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-n * 1.15 + st * 3.2, sd * n * 0.42); g.lineTo(-n * 0.85 + st * 3.2, sd * n * 0.42); g.stroke(); } }
    g.restore();

    g.save(); g.beginPath(); g.arc(0, 0, n - 1, 0, TAU); g.clip();
    circ(g, 0, 0, n, skin, 0);
    // shoulders / torso seen from above
    if (cop) {
      ell(g, -n * 0.1, 0, n * 0.66, n * 1.02, '#bd7138', 1.6);
      g.strokeStyle = '#f0b37c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-n * 0.7, 0); g.lineTo(n * 0.35, 0); g.moveTo(-n * 0.3, -n * 0.62); g.lineTo(-n * 0.3, n * 0.62); g.stroke();
      for (const sd of [-1, 1]) circ(g, -n * 0.1, sd * n * 0.78, 1.1, '#f6d6b6', 0.8);
    } else if (C) {
      ell(g, -n * 0.12, 0, n * 0.7, n * 1.04, C.c, 1.5);
      g.fillStyle = C.a; g.strokeStyle = C.a;
      if (ap.clothes === 0) { g.fillRect(-n * 0.62, -n * 0.34, n * 0.16, n * 0.68); g.fillRect(-n * 0.34, -n * 0.34, n * 0.1, n * 0.68); for (const sd of [-1, 1]) g.fillRect(-n * 0.2, sd * n * 0.82 - 1.4, n * 0.44, 2.8); }
      else if (ap.clothes === 1) { g.lineWidth = 2.2; g.beginPath(); g.moveTo(-n * 0.7, -n * 0.7); g.lineTo(n * 0.3, n * 0.55); g.stroke(); for (const sd of [-1, 1]) g.fillRect(-n * 0.3, sd * n * 0.8 - 2, n * 0.4, 4); }
      else if (ap.clothes === 2) { circ(g, -n * 0.55, 0, n * 0.46, shade(C.c, 0.86), 1.4); g.strokeStyle = C.a; g.lineWidth = 1.4; g.beginPath(); g.arc(-n * 0.55, 0, n * 0.3, 2.2, 4.1); g.stroke(); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(n * 0.2, sd * n * 0.18); g.lineTo(n * 0.36, sd * n * 0.3); g.stroke(); } }
      else if (ap.clothes === 3) { for (const sd of [-1, 1]) { ell(g, -n * 0.1, sd * n * 0.78, n * 0.38, n * 0.3, C.a, 1.4); circ(g, -n * 0.1, sd * n * 0.78, 1, '#555', 0.6); } g.strokeStyle = shade(C.c, 0.7); g.lineWidth = 1.3; g.beginPath(); g.moveTo(-n * 0.7, 0); g.lineTo(0, 0); g.stroke(); }
      else if (ap.clothes === 4) { g.lineWidth = 1.8; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(-n * 0.3, sd * n * 0.55); g.lineTo(n * 0.35, sd * n * 0.8); g.stroke(); } g.fillStyle = shade(C.c, 0.78); g.beginPath(); g.moveTo(-n * 0.82, -n * 0.34); g.lineTo(-n * 0.4, -n * 0.18); g.lineTo(-n * 0.4, n * 0.18); g.lineTo(-n * 0.82, n * 0.34); g.closePath(); g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); }
    }
    // head
    circ(g, hx, 0, hr, skin, 1.3);
    for (const sd of [-1, 1]) ell(g, hx - hr * 0.02, sd * hr * 1.0, 1.6, 2.4, skin, 1);   // ears
    const hairless = H == null;
    if (!helm && !chelm) { if (!hairless) hairStyle(g, ap.hair, hx, hr, H, Hh); else { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(hx - hr * 0.35, -hr * 0.35, hr * 0.28, hr * 0.14, -0.6, 0, TAU); g.fill(); } }
    if (helm) {  // leather cap
      circ(g, hx - 0.4, 0, hr * 1.04, '#9a6734', 1.7); g.strokeStyle = '#6f431e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx - hr, 0); g.lineTo(hx + hr * 0.5, 0); g.moveTo(hx - 1, -hr * 0.9); g.lineTo(hx - 1, hr * 0.9); g.stroke();
      g.strokeStyle = '#be8a4f'; g.lineWidth = 2.3; g.beginPath(); g.arc(hx - 0.4, 0, hr * 0.98, -0.95, 0.95); g.stroke();
    }
    if (chelm) {
      circ(g, hx - 0.4, 0, hr * 1.08, '#c8783d', 1.8); g.strokeStyle = '#8c4b23'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(hx - hr, 0); g.lineTo(hx + hr * 0.7, 0); g.stroke();
      g.strokeStyle = '#f0b37c'; g.lineWidth = 1.5; g.beginPath(); g.arc(hx - 0.4, 0, hr * 0.8, 2.4, 3.9); g.stroke();
      g.fillStyle = '#251208'; g.beginPath(); g.ellipse(hx + hr * 0.72, 0, 1.6, hr * 0.52, 0, 0, TAU); g.fill();   // visor slit
      m !== 'neutral' || true; g.strokeStyle = '#f0b37c'; g.lineWidth = 1; g.beginPath(); g.arc(hx - 0.4, 0, hr * 1.02, -0.9, 0.9); g.stroke();
    }
    if (!chelm) face(g, hx, hr, m, blink, 1);
    g.restore();
    // outline of the whole body
    g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, n - 1, 0, TAU); g.stroke();

    // arms + hands on the weapon
    const hand = (x, y, big) => { circ(g, x, y, big, tooth ? '#e8e8e4' : skin, 1.3); if (tooth) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 0.7; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + big - 0.3, y + k * 1.6 - 0.9); g.lineTo(x + big + 1.7, y + k * 1.6); g.lineTo(x + big - 0.3, y + k * 1.6 + 0.9); g.closePath(); g.fill(); g.stroke(); } } };
    const wob = sway * 1.2;
    if (gun) {
      arm(g, n * 0.1, n * 0.78, 15.5, 8.2, sleeve, skin); arm(g, n * 0.2, -n * 0.7, 26, 3.6, sleeve, skin);
      hand(15.8 , 8.4, 3.1); hand(26.5, 3.6, 3.1);
    } else if (held && held.id === 'dynamite') {
      arm(g, n * 0.1, n * 0.78, 17, 4, sleeve, skin); arm(g, n * 0.1, -n * 0.78, 17, -2, sleeve, skin); hand(17.5, 4, 3.1); hand(17.5, -2.4, 3.1);
    } else {
      arm(g, n * 0.1, n * 0.8, n * 0.62 + wob, n * 0.74, sleeve, skin); arm(g, n * 0.1, -n * 0.8, n * 0.62 - wob, -n * 0.74, sleeve, skin);
      hand(n * 0.74 + wob, n * 0.76, 3); hand(n * 0.74 - wob, -n * 0.76, 3);
    }
  }

  CE.character = { drawChar };
  try {
    const prev = window.__sfDrawCharacterDetails;
    const w = function (g, over, pl) {
      const p = pl || player;
      if (window.__sfStoryModeActive && typeof prev === 'function') return prev.apply(this, arguments);
      try { g.save(); drawChar(g, over, p); } catch (e) { if (!CE._warnChar) { CE._warnChar = 1; console.warn('V7.96 character', e); } } finally { g.restore(); }
    };
    w.__ce796 = true; window.__sfDrawCharacterDetails = w;
  } catch (_) { }
})();
