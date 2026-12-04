/* ==========================================================================
   V7.96 CAVE ENGINE — mobs and people.
   Everything is drawn top-down in the heading frame (+x = forward), in the same
   flat, outlined, minimal style as the player. People (outlaws, sheriffs, saloon
   thugs, the banker) are circle bodies like the player: hat and clothes seen from
   above, face at the front. Animals walk (alternating legs), breathe, and react
   when they attack or are hit.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawMob) return;
  const TAU = Math.PI * 2, INK = '#111';
  const num = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
  const now = () => performance.now() / 1000;
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  function P(g, pts, fill, lw) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw || 1.6; g.strokeStyle = INK; g.stroke(); }
  function E(g, x, y, rx, ry, fill, lw, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 1.6; g.strokeStyle = INK; g.stroke(); } }
  function C(g, x, y, r, fill, lw) { E(g, x, y, r, r, fill, lw); }
  function L(g, x0, y0, x1, y1, col, w) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; }

  /* heading: smooth, remembered, derived from movement (or an explicit facing) */
  function heading(o, want) {
    const sp = Math.hypot(num(o.vx), num(o.vy));
    let h = o.__ceH;
    const target = want != null ? want : (sp > 4 ? Math.atan2(o.vy, o.vx) : (h == null ? 0 : h));
    if (h == null) h = target; else h += angDiff(h, target) * 0.22;
    o.__ceH = h; return { h, sp };
  }
  const phaseOf = (o, sp) => { o.__cePh = (o.__cePh || (o.x * 0.37 % 6)) + sp * 0.0045 + 0.01; return o.__cePh; };
  const hurt = o => num(o.hitFlash) > 0 || num(o.hurtTimer) > 0 || num(o.damageFlash) > 0 || num(o.flash) > 0;

  /* --------------------------------------------------------------- animals */
  function legs(g, r, ph, moving, col, pairs, span) {
    for (const [lx, side] of pairs) { const a = Math.sin(ph * 6 + lx + (side > 0 ? 0 : Math.PI)) * moving * span; E(g, lx + a, side * r * 0.62, r * 0.22, r * 0.13, col, 1.3); }
  }
  const ANIMAL = {
    chicken(g, o, r, ph, mv, big) {
      const cr = big ? 4 : 3;
      for (const sd of [-1, 1]) { const a = Math.sin(ph * 9 + (sd > 0 ? 0 : Math.PI)) * mv * 2; L(g, a, sd * r * 0.45, a + 3, sd * r * 0.62, '#d98a25', 1.6); }
      for (let i = -1; i <= 1; i++) P(g, [[-r * 0.8, i * r * 0.24], [-r * 1.45, i * r * 0.5], [-r * 0.9, i * r * 0.55]], i ? '#e9e4d6' : '#cfc9b8', 1.2);
      E(g, -1, 0, r * 1.02, r * 0.78, o.isEnraged ? '#ffe3e0' : '#fffdf6');
      E(g, -r * 0.1, -r * 0.46, r * 0.55, r * 0.26, '#e3dccb', 1.2, -0.3); E(g, -r * 0.1, r * 0.46, r * 0.55, r * 0.26, '#e3dccb', 1.2, 0.3);
      C(g, r * 0.78, 0, r * 0.42, o.isEnraged ? '#ffe3e0' : '#fffdf6');
      P(g, [[r * 1.1, -r * 0.14], [r * 1.55, 0], [r * 1.1, r * 0.14]], '#f0a22b', 1.2);
      E(g, r * 0.7, 0, r * 0.24, r * 0.12 * (big ? 1.6 : 1), '#d22', 1.1);
      for (const sd of [-1, 1]) C(g, r * 0.92, sd * r * 0.22, 1.5, '#111', 0);
      if (o.isEnraged) { L(g, r * 0.95, -r * 0.34, r * 0.8, -r * 0.2, '#111', 1.3); L(g, r * 0.95, r * 0.34, r * 0.8, r * 0.2, '#111', 1.3); }
    },
    wolf(g, o, r, ph, mv) {
      const w = o.isWhiteWolf, body = w ? '#f1f5f9' : '#6a6e73', dk = w ? '#cdd6df' : '#3e4146', lt = w ? '#ffffff' : '#8d9298';
      const t = Math.sin(ph * 4) * 0.35 * (0.4 + mv);
      g.save(); g.translate(-r * 1.1, 0); g.rotate(t); P(g, [[0, -r * 0.18], [-r * 0.95, -r * 0.06 + 2], [-r * 1.15, r * 0.08], [0, r * 0.2]], dk, 1.5); g.restore();
      legs(g, r, ph, mv, dk, [[-r * 0.7, 1], [-r * 0.7, -1], [r * 0.5, 1], [r * 0.5, -1]], r * 0.28);
      E(g, 0, 0, r * 1.2, r * 0.62, body); E(g, -r * 0.1, 0, r * 0.85, r * 0.22, dk, 0);
      g.beginPath(); g.ellipse(0, 0, r * 1.2, r * 0.62, 0, 0, TAU); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke();
      E(g, r * 0.5, 0, r * 0.5, r * 0.44, lt, 1.2);
      P(g, [[r * 0.75, -r * 0.22], [r * 0.48, -r * 0.62], [r * 1.0, -r * 0.4]], dk, 1.3); P(g, [[r * 0.75, r * 0.22], [r * 0.48, r * 0.62], [r * 1.0, r * 0.4]], dk, 1.3);
      E(g, r * 0.98, 0, r * 0.52, r * 0.34, lt); P(g, [[r * 1.3, -r * 0.16], [r * 1.7, 0], [r * 1.3, r * 0.16]], lt, 1.4); C(g, r * 1.72, 0, 1.7, '#111', 0);
      for (const sd of [-1, 1]) C(g, r * 1.08, sd * r * 0.2, 2, w ? '#5ac' : '#ffcf3a', 1);
      if (num(o.attackFlash) > 0) { P(g, [[r * 1.45, -r * 0.12], [r * 1.6, -r * 0.02], [r * 1.5, r * 0.02]], '#fff', 0.8); P(g, [[r * 1.45, r * 0.12], [r * 1.6, r * 0.02], [r * 1.5, -r * 0.02]], '#fff', 0.8); }
    },
    snake(g, o, r, ph, mv) {
      const lunge = num(o.attackFlash) > 0 ? 1 : 0, n = 11, len = r * (2.6 + lunge * 0.7), pts = [];
      for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -len * (1 - u) + r * 0.2, y = Math.sin(ph * 5 - u * 7) * r * 0.32 * (1 - u * 0.5) * (lunge ? 0.35 : 1); pts.push([x, y]); }
      for (let i = 0; i < n; i++) { const u = i / (n - 1), rad = r * (0.2 + 0.42 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62 + 0.2)); C(g, pts[i][0], pts[i][1], rad + 1.3, INK, 0); }
      for (let i = 0; i < n; i++) { const u = i / (n - 1), rad = r * (0.2 + 0.42 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62 + 0.2)); C(g, pts[i][0], pts[i][1], rad, i % 2 ? '#3f8a47' : '#56a65a', 0); if (i % 3 === 1) C(g, pts[i][0], pts[i][1], rad * 0.42, '#d7e8a6', 0); }
      const hp = pts[n - 1];
      g.save(); g.translate(hp[0] + r * 0.2, hp[1]); P(g, [[-r * 0.2, -r * 0.55], [r * 0.8, -r * 0.28], [r * 0.95, 0], [r * 0.8, r * 0.28], [-r * 0.2, r * 0.55]], '#6bbf6e', 1.7);
      for (const sd of [-1, 1]) { C(g, r * 0.35, sd * r * 0.3, 2.2, '#ffe36a', 1); L(g, r * 0.37, sd * r * 0.3 - 1.6, r * 0.37, sd * r * 0.3 + 1.6, '#111', 1.2); }
      const tg = (Math.sin(ph * 12) > 0.2 || lunge) ? r * 0.55 : 0; if (tg) { g.strokeStyle = '#d22'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(r * 0.95, 0); g.lineTo(r * 0.95 + tg, 0); g.lineTo(r * 0.95 + tg + 2, -2); g.moveTo(r * 0.95 + tg, 0); g.lineTo(r * 0.95 + tg + 2, 2); g.stroke(); }
      if (lunge) { g.strokeStyle = '#d00'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r * 1.2, -0.5, 0.5); g.stroke(); }
      g.restore();
    },
    scorpion(g, o, r, ph, mv) {
      const body = '#8a5524', dk = '#4d2c10', lt = '#b57a3a';
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const a = Math.sin(ph * 8 + i * 1.3 + (sd > 0 ? 0 : Math.PI)) * mv * 0.28; L(g, r * (0.4 - i * 0.28), sd * r * 0.4, r * (0.5 - i * 0.28) + a * r, sd * r * 1.05, dk, 2.2); }
      // tail curling over the back, stinger twitching
      const tw = Math.sin(ph * 3) * 0.15;
      g.save(); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6.2; g.beginPath(); g.moveTo(-r * 0.7, 0); g.bezierCurveTo(-r * 1.9, -r * 0.8, -r * 1.7, r * 0.9, -r * 0.55 + tw * r, r * 0.9); g.stroke();
      g.strokeStyle = lt; g.lineWidth = 3.8; g.stroke(); g.restore();
      P(g, [[-r * 0.55 + tw * r, r * 0.65], [-r * 0.1 + tw * r, r * 1.0], [-r * 0.55 + tw * r, r * 1.15]], '#e8c451', 1.3);
      E(g, 0, 0, r * 1.15, r * 0.72, body); for (let i = -1; i <= 1; i++) L(g, i * r * 0.4, -r * 0.62, i * r * 0.4, r * 0.62, shade(body, 0.7), 1.4);
      E(g, -r * 0.2, -r * 0.2, r * 0.5, r * 0.18, lt, 0, -0.2);
      for (const sd of [-1, 1]) { const op = Math.sin(ph * 4 + (sd > 0 ? 0 : 1.5)) * 0.25 + (num(o.attackFlash) > 0 ? 0.5 : 0); g.save(); g.translate(r * 0.8, sd * r * 0.5); L(g, 0, 0, r * 0.7, sd * r * 0.35, dk, 3.2); g.translate(r * 0.7, sd * r * 0.35); g.rotate(sd * (0.4 + op)); P(g, [[0, 0], [r * 0.7, -r * 0.28], [r * 0.95, 0], [r * 0.7, r * 0.18]], lt, 1.5); P(g, [[0, 0], [r * 0.6, r * 0.34], [r * 0.9, r * 0.1], [r * 0.7, 0]], body, 1.3); g.restore(); }
      for (const sd of [-1, 1]) C(g, r * 0.95, sd * r * 0.2, 1.6, '#111', 0);
    },
    deer(g, o, r, ph, mv) {
      const body = '#b4803f', dk = '#7e5324', lt = '#e5c590';
      g.save(); g.translate(-r * 1.3, 0); E(g, 0, 0, r * 0.22, r * 0.3, '#fff', 1.2); g.restore();
      legs(g, r, ph, mv, dk, [[-r * 0.8, 1], [-r * 0.8, -1], [r * 0.6, 1], [r * 0.6, -1]], r * 0.3);
      E(g, 0, 0, r * 1.3, r * 0.7, body);
      for (const [x, y] of [[-0.5, -0.25], [0.05, 0.28], [-0.9, 0.2], [0.45, -0.3]]) C(g, x * r, y * r, r * 0.09, lt, 0);
      E(g, r * 0.2, 0, r * 0.7, r * 0.2, shade(body, 0.8), 0);
      g.beginPath(); g.ellipse(0, 0, r * 1.3, r * 0.7, 0, 0, TAU); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke();
      P(g, [[r * 0.9, -r * 0.25], [r * 1.5, -r * 0.2], [r * 1.5, r * 0.2], [r * 0.9, r * 0.25]], body, 1.8);
      E(g, r * 1.55, 0, r * 0.5, r * 0.34, body); C(g, r * 2.0, 0, 2, '#111', 0);
      for (const sd of [-1, 1]) { E(g, r * 1.38, sd * r * 0.45, r * 0.28, r * 0.12, body, 1.3, sd * 0.5); C(g, r * 1.7, sd * r * 0.2, 1.5, '#111', 0); g.strokeStyle = '#5a3a18'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * 1.35, sd * r * 0.2); g.lineTo(r * 1.15, sd * r * 0.75); g.lineTo(r * 0.8, sd * r * 1.15); g.moveTo(r * 1.15, sd * r * 0.75); g.lineTo(r * 1.4, sd * r * 1.05); g.moveTo(r * 1.0, sd * r * 0.95); g.lineTo(r * 0.7, sd * r * 0.8); g.stroke(); }
    },
    cow(g, o, r, ph, mv, bull) {
      const body = bull ? '#6e4326' : '#f6f2e8', dk = bull ? '#432611' : '#222', lt = bull ? '#a0693c' : '#ffffff';
      legs(g, r, ph, mv, bull ? '#432611' : '#d7d1c2', [[-r * 0.8, 1], [-r * 0.8, -1], [r * 0.55, 1], [r * 0.55, -1]], r * 0.25);
      P(g, [[-r * 1.3, -r * 0.1], [-r * 1.75, -r * 0.35 + Math.sin(ph * 3) * 3], [-r * 1.55, r * 0.05]], dk, 1.3);
      E(g, 0, 0, r * 1.4, r * 0.8, body);
      if (!bull) { E(g, -r * 0.55, -r * 0.2, r * 0.38, r * 0.3, dk, 0, 0.3); E(g, r * 0.1, r * 0.3, r * 0.3, r * 0.22, dk, 0, -0.2); } else { E(g, r * 0.4, 0, r * 0.7, r * 0.5, dk, 0); }
      g.beginPath(); g.ellipse(0, 0, r * 1.4, r * 0.8, 0, 0, TAU); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke();
      E(g, r * 1.35, 0, r * 0.55, r * 0.46, lt, 1.8); E(g, r * 1.78, 0, r * 0.28, r * 0.22, bull ? '#c9a78a' : '#f0b8b0', 1.3);
      for (const sd of [-1, 1]) { E(g, r * 1.12, sd * r * 0.52, r * 0.26, r * 0.12, body, 1.3, sd * 0.6); C(g, r * 1.55, sd * r * 0.22, 1.5, '#111', 0); C(g, r * 1.86, sd * r * 0.08, 1, '#111', 0); g.strokeStyle = bull ? '#eee6cf' : '#d8d0b8'; g.lineWidth = bull ? 3 : 2.4; g.beginPath(); g.moveTo(r * 1.1, sd * r * 0.4); g.quadraticCurveTo(r * (bull ? 1.7 : 1.35), sd * r * (bull ? 1.2 : 0.95), r * (bull ? 1.95 : 1.5), sd * r * (bull ? 0.75 : 0.7)); g.stroke(); }
      if (bull) { g.strokeStyle = '#d6b33a'; g.lineWidth = 1.6; g.beginPath(); g.arc(r * 1.9, 0, r * 0.14, 0, TAU); g.stroke(); }
    }
  };

  /* ---------------------------------------------------------------- people */
  /* spec: r, skin, hat {c, band, kind}, coat {c, a}, mask, mustache, badge, gun, sway, aim, angry */
  function person(g, spec) {
    const r = spec.r || 15;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (!spec.noShadow) { g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(0, r * 0.7 + 3, r, r * 0.42, 0, 0, TAU); g.fill(); }
    // revolver in the leading hand
    if (spec.gun) { const ex = spec.aim ? 1.55 : 1.25; L(g, r * 0.4, r * 0.3, r * 0.95, r * 0.32, spec.coat.c, 4.2); P(g, [[r * 0.9, r * 0.2], [r * ex + 3, r * 0.2], [r * ex + 3, r * 0.4], [r * 1.05, r * 0.42], [r * 0.95, r * 0.7], [r * 0.78, r * 0.62]], '#5b5f63', 1.3); C(g, r * 0.92, r * 0.34, 2.8, spec.skin, 1.2); if (spec.flash > 0) { P(g, [[r * ex + 3, r * 0.3 - 3], [r * ex + 14, r * 0.3], [r * ex + 3, r * 0.3 + 3]], '#ffd45a', 1); } }
    C(g, 0, 0, r, spec.skin, 2.6);
    g.save(); g.beginPath(); g.arc(0, 0, r - 1, 0, TAU); g.clip();
    if (spec.coat) {
      E(g, -r * 0.3, 0, r * 0.66, r * 1.08, spec.coat.c, 1.5);
      g.strokeStyle = spec.coat.a; g.fillStyle = spec.coat.a; g.lineWidth = 1.6;
      if (spec.coat.k === 'poncho') { for (let i = -2; i <= 2; i++) L(g, -r * 0.85, i * r * 0.3, -r * 0.1, i * r * 0.3, spec.coat.a, 1.6); P(g, [[-r * 0.1, -r * 0.2], [r * 0.18, 0], [-r * 0.1, r * 0.2]], spec.coat.a, 1); }
      else if (spec.coat.k === 'vest') { L(g, -r * 0.62, -r * 0.72, -r * 0.05, -r * 0.1, spec.coat.a, 2); L(g, -r * 0.62, r * 0.72, -r * 0.05, r * 0.1, spec.coat.a, 2); for (const y of [-0.4, 0, 0.4]) C(g, -r * 0.55, y * r, 1.1, '#d9b24a', 0); }
      else if (spec.coat.k === 'suit') { L(g, -r * 0.7, 0, r * 0.05, 0, '#111', 1.2); for (const sd of [-1, 1]) P(g, [[-r * 0.05, sd * r * 0.1], [-r * 0.45, sd * r * 0.6], [-r * 0.15, sd * r * 0.75]], spec.coat.a, 1); }
      else { L(g, -r * 0.9, 0, -r * 0.1, 0, spec.coat.a, 1.4); for (const sd of [-1, 1]) L(g, -r * 0.55, sd * r * 0.7, -r * 0.15, sd * r * 0.9, spec.coat.a, 2); }
    }
    // face (front)
    const ex = r * 0.58, ey = r * 0.3;
    if (spec.mask) { P(g, [[r * 0.2, -r * 0.55], [r * 0.95, -r * 0.5], [r * 0.95, r * 0.5], [r * 0.2, r * 0.55]], spec.mask, 1.2); }
    for (const sd of [-1, 1]) { if (spec.angry) { E(g, ex, sd * ey, 1.0, 1.8, '#111', 0); L(g, ex - 3, sd * (ey + 2.4), ex - 0.2, sd * (ey - 0.4), '#111', 1.6); } else { E(g, ex, sd * ey, 1.2, 1.7, '#111', 0); g.fillStyle = '#fff'; g.fillRect(ex + 0.2, sd * ey - 1, 0.8, 0.8); } }
    if (spec.mustache) { P(g, [[r * 0.78, -r * 0.38], [r * 0.9, 0], [r * 0.78, r * 0.38], [r * 0.7, 0]], spec.mustache, 1); }
    else if (!spec.mask) { L(g, r * 0.84, -r * 0.2, r * 0.84, r * 0.2, '#111', 1.3); }
    g.restore();
    // hat from above: brim ring, crown, band
    if (spec.hat) {
      const H = spec.hat, hx = -r * 0.26;
      if (H.kind === 'cap') { E(g, hx, 0, r * 0.62, r * 0.66, H.c, 1.8); P(g, [[hx + r * 0.38, -r * 0.42], [hx + r * 0.82, 0], [hx + r * 0.38, r * 0.42]], shade(H.c, 0.78), 1.5); L(g, hx - r * 0.5, 0, hx + r * 0.4, 0, shade(H.c, 0.7), 1.2); }
      else if (H.kind === 'bowler' || H.kind === 'top') { C(g, hx, 0, r * 0.62, H.c, 2); C(g, hx, 0, r * 0.4, shade(H.c, 1.35), 1.4); g.strokeStyle = H.band; g.lineWidth = 1.6; g.beginPath(); g.arc(hx, 0, r * 0.5, 0, TAU); g.stroke(); }
      else { C(g, hx, 0, r * 0.74, H.c, 2.2); g.strokeStyle = shade(H.c, 0.7); g.lineWidth = 1; g.beginPath(); g.arc(hx, 0, r * 0.64, 0, TAU); g.stroke(); C(g, hx, 0, r * 0.4, shade(H.c, 0.84), 1.8); g.strokeStyle = H.band; g.lineWidth = 2; g.beginPath(); g.arc(hx, 0, r * 0.4 + 0.6, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(hx - r * 0.15, -r * 0.18, r * 0.16, r * 0.08, -0.5, 0, TAU); g.fill(); }
    }
    if (spec.badge) { g.save(); g.translate(-r * 0.2, -r * 0.82); g.fillStyle = '#e6c34a'; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 2.6 : 5.4; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
    g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r - 0.5, 0, TAU); g.stroke();
  }
  const SPEC = {
    outlaw: o => ({ r: o.radius || 15, skin: '#d6a276', hat: { c: '#493522', band: '#d8b46e' }, coat: { c: '#d9c39c', a: '#62462e', k: 'poncho' }, mask: '#a33c32', gun: true, angry: true }),
    sheriff: o => ({ r: o.radius || 15, skin: '#e0b088', hat: { c: '#f1ede2', band: '#c99a2e' }, coat: { c: '#315b83', a: '#e6c34a' }, mustache: '#3a281d', badge: true, gun: true }),
    thug: o => ({ r: 14, skin: '#d4a276', hat: { c: '#4b2a1c', kind: 'cap' }, coat: { c: '#5e422d', a: '#c7a15a', k: 'vest' }, mustache: o.__sfHoldingBottle ? null : '#2a1a10', angry: !o.__sfHoldingBottle }),
    banker: o => ({ r: 14, skin: '#d6aa7b', hat: { c: '#24201c', kind: 'bowler', band: '#8a6d2a' }, coat: { c: '#463f38', a: '#e8e0cf', k: 'suit' }, mustache: '#2a2622' })
  };
  CE.drawPerson = person;

  CE.drawMob = function (g, o) {
    try {
      const t = o.type, r = num(o.radius, 12);
      if (t === 'outlaw') {
        const sheriff = !!o.__sfSheriff, spec = (sheriff ? SPEC.sheriff : SPEC.outlaw)(o);
        const aim = num(o.aimingTimer) > 0; spec.noShadow = true; spec.aim = aim; spec.flash = num(o.attackFlash);
        const hd = heading(o, Number.isFinite(Number(o.facingAngle)) ? Number(o.facingAngle) : null);
        g.save(); g.rotate(hd.h); person(g, spec); g.restore(); return true;
      }
      if (!ANIMAL[t] && t !== 'mother_chicken' && t !== 'bull' && t !== 'cow') return false;
      const aggroFace = (t === 'wolf' || t === 'snake' || t === 'scorpion') ? Math.atan2(player.y - o.y, player.x - o.x) : null;
      const hd = heading(o, aggroFace), ph = phaseOf(o, hd.sp), mv = Math.min(1, hd.sp / 60);
      g.save(); g.rotate(hd.h);
      if (t === 'chicken' || t === 'mother_chicken') ANIMAL.chicken(g, o, r, ph, mv, t === 'mother_chicken');
      else if (t === 'cow' || t === 'bull') ANIMAL.cow(g, o, r, ph, mv, t === 'bull');
      else ANIMAL[t](g, o, r, ph, mv);
      if (hurt(o)) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(0, 0, r * 1.4, r * 0.9, 0, 0, TAU); g.fill(); }
      g.restore(); return true;
    } catch (e) { if (!CE._warnMob) { CE._warnMob = 1; console.warn('V7.96 mob', e); } try { g.restore(); } catch (_) { } return false; }
  };
  CE.drawThug = (g, t) => { g.save(); g.translate(t.x, t.y); const sw = Math.sin(now() * 1.6 + (t.__sfDrinkPhase || 0)) * 0.12; g.rotate((Number.isFinite(Number(t.facingAngle)) ? t.facingAngle : Math.PI / 2) + sw); person(g, SPEC.thug(t)); g.restore(); };
  CE.drawBanker = (g, b) => { g.save(); g.translate(b.x, b.y); g.rotate(Number.isFinite(Number(b.facingAngle)) ? b.facingAngle : Math.PI / 2); person(g, SPEC.banker(b)); g.restore(); };
})();
