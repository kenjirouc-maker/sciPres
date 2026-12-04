/* ==========================================================================
   V7.96 CAVE ENGINE — desert town building exteriors (house, saloon, bank).
   Same footprint and door position as the originals (collision / prompts stay),
   but with plank siding, shingle roofs, framed windows, porches and props.
   Hook (edits/80-buildings.py): SFCE.drawBuilding(ctx, structure)
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawBuilding) return;
  const TAU = Math.PI * 2, INK = '#17120d'; let bad = false;
  function R(g, x, y, w, h, fill, lw) { if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); } if (lw !== 0) { g.lineWidth = lw || 3; g.strokeStyle = INK; g.strokeRect(x, y, w, h); } }
  function E(g, x, y, rx, ry, fill, lw) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 2; g.strokeStyle = INK; g.stroke(); } }
  function L(g, a, b, c, d, col, w) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  function barrel(g, x, y) { E(g, x + 2, y + 6, 11, 6, 'rgba(0,0,0,.2)', 0); R(g, x - 9, y - 12, 18, 22, '#8a5a30', 2.2); L(g, x - 9, y - 5, x + 9, y - 5, '#3a2a1a', 2); L(g, x - 9, y + 3, x + 9, y + 3, '#3a2a1a', 2); L(g, x - 4, y - 12, x - 4, y + 10, 'rgba(255,220,170,.3)', 1.5); }
  function window_(g, x, y, w, h, lit, t) {
    R(g, x - 4, y - 4, w + 8, h + 8, '#6a4326', 2.5);
    R(g, x, y, w, h, lit ? '#e8d7a0' : '#a9c1c6', 2.5);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + 2, y + h - 2); g.lineTo(x + 2, y + 2); g.lineTo(x + w * 0.55, y + 2); g.closePath(); g.fill();
    L(g, x, y + h / 2, x + w, y + h / 2, INK, 2.2); L(g, x + w / 2, y, x + w / 2, y + h, INK, 2.2);
    R(g, x - 11, y - 3, 7, h + 6, '#4f6f8a', 2); R(g, x + w + 4, y - 3, 7, h + 6, '#4f6f8a', 2);      // shutters
    for (let i = 1; i < 4; i++) { L(g, x - 10, y - 3 + i * (h + 6) / 4, x - 5, y - 3 + i * (h + 6) / 4, 'rgba(0,0,0,.35)', 1); L(g, x + w + 5, y - 3 + i * (h + 6) / 4, x + w + 10, y - 3 + i * (h + 6) / 4, 'rgba(0,0,0,.35)', 1); }
  }
  function shingles(g, pal) {
    g.save(); g.beginPath(); g.moveTo(-124, -60); g.lineTo(0, -128); g.lineTo(124, -60); g.closePath(); g.fillStyle = pal[0]; g.fill(); g.clip();
    for (let r = 0; r < 6; r++) {
      const y = -120 + r * 11, off = r % 2 ? 7 : 0;
      for (let x = -130 + off; x < 130; x += 14) { g.beginPath(); g.rect(x, y, 14, 11); g.fillStyle = (Math.floor(x / 14) + r) % 3 ? pal[0] : pal[1]; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(); }
    }
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(0, -128); g.lineTo(124, -60); g.lineTo(0, -60); g.closePath(); g.fill();   // shaded slope
    g.restore();
    g.beginPath(); g.moveTo(-124, -60); g.lineTo(0, -128); g.lineTo(124, -60); g.closePath(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }

  CE.drawBuilding = function (g, s) {
    if (bad || !window.SF || !SF.on) return false;
    try {
      const t = performance.now() / 1000, kind = s.type;
      g.save(); g.translate(s.x, s.y); g.lineJoin = 'round'; g.lineCap = 'round';
      E(g, 10, 74, 124, 14, 'rgba(60,40,15,.28)', 0);                                  // ground shadow
      const wall = kind === 'bank' ? ['#c9b48a', '#b39c70'] : kind === 'saloon' ? ['#a8602f', '#8f4d24'] : ['#b57a46', '#9d6638'];
      const roof = kind === 'bank' ? ['#6a5646', '#574535'] : kind === 'saloon' ? ['#9a3326', '#832a1f'] : ['#8a3226', '#74281e'];
      // body
      R(g, -104, -62, 208, 132, wall[0], 5);
      if (kind === 'bank') { for (let y = -62; y < 70; y += 22) { L(g, -104, y, 104, y, 'rgba(60,40,20,.45)', 1.6); for (let x = -104 + ((y / 22 | 0) % 2 ? 26 : 0); x < 104; x += 52) L(g, x, y, x, y + 22, 'rgba(60,40,20,.4)', 1.6); } }
      else { for (let y = -62; y < 70; y += 14) { L(g, -104, y, 104, y, 'rgba(40,22,10,.55)', 1.8); if (y % 28 === 0) L(g, -30, y, -30, y + 14, 'rgba(40,22,10,.3)', 1.2); } R(g, -104, -62, 208, 8, 'rgba(0,0,0,.18)', 0); }
      R(g, -104, -62, 208, 132, null, 5);
      // corner posts
      R(g, -108, -64, 10, 136, '#6a4326', 2.5); R(g, 98, -64, 10, 136, '#6a4326', 2.5);
      shingles(g, roof);
      // eave shadow + chimney
      R(g, -104, -62, 208, 7, 'rgba(0,0,0,.28)', 0);
      if (kind === 'house') { R(g, 60, -118, 22, 40, '#8f8f92', 3); for (let y = -112; y < -80; y += 10) L(g, 60, y, 82, y, 'rgba(0,0,0,.3)', 1); R(g, 56, -122, 30, 8, '#707074', 2.5); if (Math.random() < 0.04) try { __sfPushParticle({ x: s.x + 71, y: s.y - 124, vx: 6 + Math.random() * 8, vy: -14 - Math.random() * 8, life: 1.8, size: 4, color: '#c9c9c9' }); } catch (_) { } }
      // windows
      window_(g, -78, -33, 31, 30, kind === 'saloon', t); window_(g, 47, -33, 31, 30, kind === 'saloon', t);
      if (kind === 'bank') { for (const x of [-78, 47]) for (let i = 1; i < 4; i++) L(g, x + i * 7.75, -33, x + i * 7.75, -3, INK, 2.4); }
      // door
      if (kind === 'saloon') {                                                           // swinging half-doors
        R(g, -24, 5, 48, 65, '#2a1a10', 3); const sw = Math.sin(t * 1.6) * 1.5;
        for (const sd of [-1, 1]) { g.save(); g.translate(sd * 24, 22); g.transform(1, 0, 0, 1, 0, 0); const w = 22; g.beginPath(); g.rect(sd < 0 ? 0 : -w, -8, w + sw * sd * -1, 36); g.fillStyle = '#7a4a28'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); for (let i = 1; i < 4; i++) L(g, sd < 0 ? 5 * i : -5 * i, -8, sd < 0 ? 5 * i : -5 * i, 28, 'rgba(0,0,0,.4)', 1.4); g.restore(); }
      } else { R(g, -22, 5, 44, 65, '#5b3020', 3); R(g, -16, 11, 32, 22, '#6e3b26', 2); R(g, -16, 38, 32, 26, '#6e3b26', 2); E(g, 12, 38, 2.6, 2.6, '#f5d27b', 1.4); if (kind === 'bank') R(g, -22, 5, 44, 65, null, 3); }
      // porch step + posts + awning
      R(g, -34, 68, 68, 8, '#8a6a42', 2.5); R(g, -40, 74, 80, 6, '#715532', 2.5);
      if (kind === 'saloon') { R(g, -118, 54, 236, 6, '#6a4326', 2.5); for (const x of [-112, 106]) R(g, x, -4, 8, 62, '#6a4326', 2.2); barrel(g, -130, 56); barrel(g, 130, 58); }
      if (kind === 'house') { barrel(g, -128, 50); R(g, 106, 40, 30, 20, '#6a4a2a', 2.2); L(g, 106, 48, 136, 48, 'rgba(0,0,0,.35)', 1.2); }
      if (kind === 'bank') { for (const x of [-96, 96]) { R(g, x - 5, -58, 10, 124, '#d9c9a6', 2.5); R(g, x - 8, -60, 16, 8, '#bba984', 2.2); } R(g, -122, 70, 244, 8, '#9a9a96', 2.5); }
      // sign
      const label = kind === 'bank' ? 'BANK' : kind === 'saloon' ? 'SALOON' : 'HOUSE';
      const sw = kind === 'house' ? 74 : 92, sg = Math.sin(t * 1.3) * 0.6;
      L(g, -sw / 2 + 4, -90, -sw / 2 + 4, -84 + sg, INK, 2); L(g, sw / 2 - 4, -90, sw / 2 - 4, -84 + sg, INK, 2);
      g.save(); g.translate(0, 0); R(g, -sw / 2, -88 + sg, sw, 22, kind === 'bank' ? '#2c2a26' : '#efe2c0', 3);
      g.fillStyle = kind === 'bank' ? '#f1d27a' : '#2a1a10'; g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, -77 + sg); g.textBaseline = 'alphabetic'; g.restore();
      g.restore();
      return true;
    } catch (e) { bad = true; console.warn('V7.96 building art disabled', e); try { g.restore(); } catch (_) { } return false; }
  };
})();
