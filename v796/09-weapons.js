/* ==========================================================================
   V7.96 CAVE ENGINE — held weapon art for the base firearms.
   Same flat, outlined, minimal language as the rest of the game, but with
   proper silhouettes: wood / steel / rail parts, one lit edge, one shaded edge.
   Coordinates match the old sprites (stock at x=0, +x forward, grip hangs down),
   so aim, recoil and bullet origins are untouched.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawWeapon) return;
  const INK = '#111315';

  function P(g, pts, fill, lw) {
    g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw || 1.5; g.strokeStyle = INK; g.stroke();
  }
  const RC = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function HL(g, x1, y1, x2, y2, col, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = col; g.lineWidth = w || 1; g.stroke(); }
  function dot(g, x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
  function grip(g, fill, hi) {
    P(g, [[2.2, 3], [7.8, 3.2], [8.6, 10.4], [3.6, 11], [1.6, 10]], fill, 1.5);
    HL(g, 3.6, 4.6, 4.4, 9.4, hi, 0.9);
  }
  function guard(g) { g.beginPath(); g.moveTo(11, 3.8); g.quadraticCurveTo(11.5, 7.6, 15.5, 7.6); g.lineTo(19.5, 7.6); g.lineTo(19.5, 3.8); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(); }

  const ART = {
    /* ------------------------------------------------- default pump shotgun */
    gun(g) {
      P(g, [[0, -2.6], [9, -3.9], [14, -3.3], [14, 3.3], [8, 3.7], [6.4, 10], [2.2, 10], [3.6, 3.1], [0, 2.7]], '#7b4f2d');
      HL(g, 1.6, -1.4, 10, -2.6, '#bb8658', 1);
      P(g, [[12, -4.8], [23, -4.8], [24, 3.9], [12, 3.9]], '#525a61');
      HL(g, 13.4, -3.8, 22, -3.8, '#929ea7', 1); P(g, RC(16, -2.3, 5, 1.7), '#1a1e21', 0.6);
      P(g, RC(23, -2.7, 15, 3.1), '#2e3439'); HL(g, 24, -1.9, 37, -1.9, '#6f7a82', 0.9);
      P(g, RC(24, 0.8, 12, 2), '#3b4247', 1.2);
      P(g, RC(27, 0.5, 7.5, 4), '#7b4f2d', 1.3);
      for (let x = 29; x <= 33; x += 2) HL(g, x, 1.1, x, 3.9, '#3a2312', 0.8);
      P(g, RC(37.2, -3.2, 2.6, 4.2), '#15191b', 1.2); dot(g, 35.4, -3.7, 0.9, '#e6e6e6');
      grip(g, '#5b3a20', '#8d6440'); guard(g);
    },
    /* ------------------------------------------------------------ double */
    shotty(g) {
      P(g, [[0, -2.8], [9, -4], [14, -3.4], [14, 3.4], [8, 3.8], [6.4, 10], [2.2, 10], [3.6, 3.2], [0, 2.8]], '#7b4f2d');
      HL(g, 1.6, -1.6, 10, -2.7, '#bb8658', 1);
      P(g, [[12, -5], [21, -5], [22, 5], [12, 5]], '#555d64'); HL(g, 13.4, -4, 20, -4, '#9aa5ad', 1);
      P(g, RC(21, -4.8, 18, 3.5), '#252a2e'); P(g, RC(21, 1.3, 18, 3.5), '#252a2e');
      P(g, RC(21, -1.4, 18, 2.8), '#8b939a', 1.1); HL(g, 22, -0.4, 38, -0.4, '#d0d6da', 0.8);
      P(g, RC(22, -4.9, 9, 9.8), '#7b4f2d', 1.3); for (let x = 24; x <= 29; x += 2.5) HL(g, x, -4, x, 4, '#3a2312', 0.8);
      P(g, RC(38.2, -5, 1.8, 3.6), '#0e1113', 1); P(g, RC(38.2, 1.4, 1.8, 3.6), '#0e1113', 1);
      grip(g, '#5b3a20', '#8d6440'); guard(g);
    },
    /* ---------------------------------------------------------- slugger */
    slugger(g, t, pro) {
      const body = pro ? '#0e1114' : '#2c3236', barrel = pro ? '#07090b' : '#14181b', acc = pro ? '#1c86ff' : '#7b858c';
      P(g, [[0, -3], [9, -4], [14, -3.5], [14, 3.5], [8, 3.8], [6.4, 10], [2.2, 10], [3.6, 3.2], [0, 2.8]], pro ? '#191d21' : '#3b4247');
      HL(g, 1.6, -1.6, 10, -2.7, pro ? '#3b4650' : '#6d777e', 1);
      P(g, [[11, -4.6], [23, -4.6], [24, 4.2], [11, 4.2]], body); HL(g, 12.5, -3.6, 22, -3.6, pro ? '#334049' : '#79838a', 1);
      P(g, RC(22.5, -2.6, 17, 3.6), barrel); HL(g, 24, -1.7, 38, -1.7, pro ? '#27323b' : '#58626a', 0.9);
      // muzzle brake with slots
      P(g, RC(38.5, -3.5, 4.2, 5.4), pro ? '#05070a' : '#0c0f10', 1.3); HL(g, 40, -3.1, 40, 1.5, acc, 0.8); HL(g, 41.6, -3.1, 41.6, 1.5, acc, 0.8);
      // scope on a rail
      P(g, RC(17, -5.9, 3, 1.4), '#0a0c0e', 1); P(g, RC(26, -5.9, 3, 1.4), '#0a0c0e', 1);
      P(g, RC(15, -9.4, 17, 3.6), pro ? '#0b0e12' : '#1c2023', 1.4); HL(g, 16, -8.6, 31, -8.6, pro ? '#2a3c4d' : '#555e65', 0.9);
      P(g, RC(31, -9.8, 2.2, 4.4), '#0b0d0f', 1.1); dot(g, 32.1, -7.6, 1.1, pro ? '#59b4ff' : '#7fd0ea');
      P(g, RC(22, -9.9, 3.2, 1.6), '#0b0d0f', 1);
      if (pro) { HL(g, 15, -2.4, 21, -2.4, acc, 1.2); HL(g, 25, 0.4, 36, 0.4, acc, 1); P(g, RC(18, 4.2, 6, 4), '#0b0e12', 1.2); HL(g, 19.5, 6.2, 22.5, 6.2, '#59b4ff', 1); }
      else P(g, RC(18, 4.2, 6, 4), '#262b2f', 1.2);
      grip(g, pro ? '#14181c' : '#2a3034', pro ? '#34414b' : '#5b656c'); guard(g);
    },
    slugger_pro(g, t) { ART.slugger(g, t, true); },
    /* ------------------------------------------------------ quicksilver */
    quicksilver(g, t) {
      const c = (Math.sin(t * 0.009) + 1) / 2, gr = g.createLinearGradient(0, -5, 34, 5);
      gr.addColorStop(0, '#59636d'); gr.addColorStop(Math.max(0.05, c * 0.55), '#dfe5ea'); gr.addColorStop(Math.min(0.92, 0.55 + c * 0.35), '#ffffff'); gr.addColorStop(1, '#6a757f');
      P(g, [[0, -3.2], [10, -4.8], [16, -5.6], [33.5, -3.4], [34.5, 0], [33.5, 3.4], [16, 4.6], [10, 4.9], [0, 3.2]], gr, 1.6);
      P(g, [[10, -5.2], [17, -5.6], [18, 5], [10, 5.2]], '#aab4bd', 1.3);
      HL(g, 19, -3.4, 31, -2.4, 'rgba(255,255,255,.85)', 1.1);
      HL(g, 20, 0, 31, 0, 'rgba(90,205,255,' + (0.45 + 0.35 * c) + ')', 1.3);
      P(g, [[28, -4.8], [32, -4.2], [32, 4.2], [28, 4.8]], '#4d5760', 1.3);
      dot(g, 14, -0.4, 1.2, '#37424b');
      P(g, [[2.6, 4], [8.4, 4], [9.2, 12.6], [3.4, 13]], '#56616a', 1.5); HL(g, 4.2, 5.4, 4.8, 11.4, '#9ca9b3', 0.9);
    },
    /* -------------------------------------------------------- scrapshot */
    scrapshot(g) {
      P(g, [[0, -4], [10, -5.2], [17, -5.4], [33.5, -3.4], [33.5, 3.4], [17, 5.4], [10, 5.2], [0, 4]], '#8b4a22', 1.6);
      P(g, RC(5, -4.2, 9, 8.4), '#b66a33', 1.2); P(g, RC(19, -3.4, 10, 6.8), '#7a3f1c', 1.2);
      HL(g, 6, -3.2, 13, -3.2, '#e29a63', 0.9); HL(g, 20, -2.5, 28, -2.5, '#b66a33', 0.8);
      for (const [x, y] of [[6.6, -2.8], [12.4, -2.8], [6.6, 2.8], [12.4, 2.8], [20.6, -2], [27.6, 2]]) dot(g, x, y, 0.85, '#f0c096');
      P(g, RC(29, -3.4, 12, 6.8), '#54595c', 1.4); HL(g, 30, -2.4, 40, -2.4, '#98a1a5', 0.9);
      P(g, RC(33, -4.4, 3.2, 8.8), '#d3c79f', 1.1); HL(g, 33.6, -3.6, 35.6, 3.4, '#8f845f', 0.8);
      P(g, RC(40, -2.8, 2, 5.6), '#161819', 1.1);
      P(g, [[2.6, 4.4], [8.4, 4.4], [9.2, 12.6], [3.4, 13]], '#5c3118', 1.5);
    }
  };

  CE.drawWeapon = function (g, id, t) {
    const f = ART[id]; if (!f) return false;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    try { f(g, t == null ? performance.now() : t); } finally { g.restore(); }
    return true;
  };
  CE.weaponIds = Object.keys(ART);

  /* every consumer of the shared weapon shape (remote players, drops, previews) gets the same art */
  try {
    const prev = window.__sfDrawUnifiedWeaponShape;
    if (typeof prev === 'function' && !prev.__ce796) {
      const w = function (ctx, id) { if (ART[id]) return CE.drawWeapon(ctx, id); return prev.apply(this, arguments); };
      w.__ce796 = true; window.__sfDrawUnifiedWeaponShape = w;
    }
  } catch (_) { }
})();
