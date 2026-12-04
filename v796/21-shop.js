/* ==========================================================================
   V7.96 CAVE ENGINE — shop crate previews.
   Black & white line art (same language as the rest of the interface) but
   built from the same parts as the hotbar crate icons:
     tier 1 shotgun crate  – plank box, X brace, corner brackets, latch
     tier 2 shotgun crate  – domed iron-banded chest, diamond lock plate, sparks
     minion crate          – bolted box with a face, antenna and ear bolts
   Legacy drawCrateVector / drawTier2CrateArt delegate here (see edits/90-shop.py).
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.drawCrate) return;
  const INK = '#111', PAPER = '#fff';

  function prep(canvas) {
    /* draw at 2x so the lines stay crisp, keep the CSS size the legacy layout expects */
    if (!canvas.dataset.sf796lw) { canvas.dataset.sf796lw = canvas.width; canvas.dataset.sf796lh = canvas.height; }
    const lw = +canvas.dataset.sf796lw, lh = +canvas.dataset.sf796lh;
    if (canvas.width !== lw * 2) { canvas.width = lw * 2; canvas.height = lh * 2; }
    canvas.style.width = lw + 'px'; canvas.style.height = lh + 'px';
    const c = canvas.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, lw, lh);
    c.lineJoin = 'miter'; c.lineCap = 'square'; c.strokeStyle = INK; c.fillStyle = PAPER;
    return { c, w: lw, h: lh };
  }
  const poly = (c, pts, fill, stroke) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill) c.fill(); if (stroke !== false) c.stroke(); };
  const line = (c, x1, y1, x2, y2, lw) => { if (lw) c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  function hatch(c, pts, gap, lw) {   /* diagonal hatching clipped to a polygon */
    c.save(); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9; pts.forEach(p => { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
    c.lineWidth = lw || 1; c.beginPath();
    for (let x = minx - (maxy - miny); x < maxx; x += gap) { c.moveTo(x, maxy); c.lineTo(x + (maxy - miny), miny); }
    c.stroke(); c.restore();
  }
  function frame(c, w, h) {            /* display-case corner ticks */
    c.lineWidth = 2; c.beginPath();
    const m = 6, l = 11;
    c.moveTo(m, m + l); c.lineTo(m, m); c.lineTo(m + l, m);
    c.moveTo(w - m - l, m); c.lineTo(w - m, m); c.lineTo(w - m, m + l);
    c.moveTo(m, h - m - l); c.lineTo(m, h - m); c.lineTo(m + l, h - m);
    c.moveTo(w - m - l, h - m); c.lineTo(w - m, h - m); c.lineTo(w - m, h - m - l);
    c.stroke();
  }
  function shadow(c, cx, y, rw) {      /* hatched ground shadow */
    c.lineWidth = 1.4; c.beginPath();
    for (let i = 0; i < 4; i++) { const k = rw * (1 - i * 0.2); c.moveTo(cx - k, y + i * 3); c.lineTo(cx + k, y + i * 3); }
    c.stroke();
  }
  function spark(c, x, y, r, lw) {     /* four-point star */
    c.lineWidth = lw || 1.6; c.beginPath();
    c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    c.beginPath(); c.moveTo(x - r * .45, y - r * .45); c.lineTo(x + r * .45, y + r * .45); c.moveTo(x + r * .45, y - r * .45); c.lineTo(x - r * .45, y + r * .45); c.lineWidth = 1; c.stroke();
  }
  function bolt(c, x, y, r) { c.fillStyle = PAPER; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, r * .35, 0, 7); c.fill(); }

  /* ---- oblique box: returns the key coordinates ---- */
  function box(c, x0, y0, w, h, d, e) {
    const top = [[x0, y0], [x0 + d, y0 - e], [x0 + w + d, y0 - e], [x0 + w, y0]];
    const side = [[x0 + w, y0], [x0 + w + d, y0 - e], [x0 + w + d, y0 + h - e], [x0 + w, y0 + h]];
    c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2.6;
    poly(c, top, true); poly(c, side, true); c.fillStyle = PAPER; c.lineWidth = 2.6; c.fillRect(x0, y0, w, h); c.strokeRect(x0, y0, w, h);
    c.strokeStyle = INK; hatch(c, side, 3.2, 1);
    return { top, side };
  }

  /* ------------------------------------------------------------ tier 1 */
  function drawShotgun(c, w, h) {
    const x0 = 30, y0 = 40, bw = 64, bh = 42, d = 18, e = 14;
    shadow(c, x0 + (bw + d) / 2, y0 + bh + 4, 44);
    const b = box(c, x0, y0, bw, bh, d, e);
    /* planks */
    c.lineWidth = 1.5; line(c, x0, y0 + bh / 3, x0 + bw, y0 + bh / 3); line(c, x0, y0 + bh * 2 / 3, x0 + bw, y0 + bh * 2 / 3);
    line(c, x0 + bw, y0 + bh / 3, x0 + bw + d, y0 + bh / 3 - e); line(c, x0 + bw, y0 + bh * 2 / 3, x0 + bw + d, y0 + bh * 2 / 3 - e);
    /* top boards */
    line(c, x0 + d * .35, y0 - e * .35, x0 + bw + d * .35, y0 - e * .35, 1.3); line(c, x0 + d * .68, y0 - e * .68, x0 + bw + d * .68, y0 - e * .68, 1.3);
    /* X brace */
    c.lineWidth = 3.2; c.beginPath(); c.moveTo(x0 + 7, y0 + 6); c.lineTo(x0 + bw - 7, y0 + bh - 6); c.moveTo(x0 + bw - 7, y0 + 6); c.lineTo(x0 + 7, y0 + bh - 6); c.stroke();
    c.strokeStyle = PAPER; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + 7, y0 + 6); c.lineTo(x0 + bw - 7, y0 + bh - 6); c.moveTo(x0 + bw - 7, y0 + 6); c.lineTo(x0 + 7, y0 + bh - 6); c.stroke(); c.strokeStyle = INK;
    /* corner brackets */
    c.fillStyle = INK;
    [[x0, y0], [x0 + bw - 9, y0], [x0, y0 + bh - 9], [x0 + bw - 9, y0 + bh - 9]].forEach(p => c.fillRect(p[0], p[1], 9, 9));
    c.fillStyle = PAPER; [[x0 + 4.5, y0 + 4.5], [x0 + bw - 4.5, y0 + 4.5], [x0 + 4.5, y0 + bh - 4.5], [x0 + bw - 4.5, y0 + bh - 4.5]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 1.4, 0, 7); c.fill(); });
    /* latch */
    c.fillStyle = PAPER; c.lineWidth = 2.2; c.fillRect(x0 + bw / 2 - 7, y0 + bh / 2 - 6, 14, 12); c.strokeRect(x0 + bw / 2 - 7, y0 + bh / 2 - 6, 14, 12);
    c.fillStyle = INK; c.beginPath(); c.arc(x0 + bw / 2, y0 + bh / 2 - 1.5, 2.2, 0, 7); c.fill(); c.fillRect(x0 + bw / 2 - 1, y0 + bh / 2 - 1, 2, 5);
    spark(c, 22, 30, 3.2, 1.3); spark(c, 120, 46, 2.4, 1.2);
  }

  /* ------------------------------------------------------------ tier 2 */
  function drawTier2(c, w, h) {
    const x0 = 29, y0 = 42, bw = 62, bh = 40, d = 20, e = 15;
    shadow(c, x0 + (bw + d) / 2, y0 + bh + 4, 46);
    const b = box(c, x0, y0, bw, bh, d, e);
    c.fillStyle = INK;
    /* two iron straps wrap the front, the lid and run on over the top */
    [x0 + 11, x0 + bw - 19].forEach(sx => {
      c.fillRect(sx, y0, 8, bh);
      poly(c, [[sx, y0], [sx + 8, y0], [sx + 8 + d, y0 - e], [sx + d, y0 - e]], true, false);
    });
    /* band round the side + low band on the front */
    poly(c, [[x0 + bw, y0 + bh * .55], [x0 + bw + d, y0 + bh * .55 - e], [x0 + bw + d, y0 + bh * .55 - e + 7], [x0 + bw, y0 + bh * .55 + 7]], true, false);
    c.fillRect(x0, y0 + bh - 8, bw, 4);
    /* raised lid rim: double line across the front, white gap between */
    c.fillRect(x0, y0 + 9, bw, 3); c.fillStyle = PAPER; c.fillRect(x0 + 8, y0 + 9, 3, 3); c.fillRect(x0 + bw - 19, y0 + 9, 3, 3);
    c.strokeStyle = INK; c.lineWidth = 1.4; line(c, x0, y0 + 15, x0 + bw, y0 + 15); line(c, x0 + bw, y0 + 9, x0 + bw + d, y0 + 9 - e); line(c, x0 + bw, y0 + 12, x0 + bw + d, y0 + 12 - e);
    /* rivets on the straps */
    c.fillStyle = PAPER; [x0 + 15, x0 + bw - 15].forEach(x => [y0 + 22, y0 + 32].forEach(y => { c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); }));
    /* corner caps with bolts */
    c.fillStyle = INK; [[x0 - 1, y0 - 1], [x0 + bw - 9, y0 - 1], [x0 - 1, y0 + bh - 9], [x0 + bw - 9, y0 + bh - 9]].forEach(p => c.fillRect(p[0], p[1], 10, 10));
    c.fillStyle = PAPER; [[x0 + 4, y0 + 4], [x0 + bw - 4, y0 + 4], [x0 + 4, y0 + bh - 4], [x0 + bw - 4, y0 + bh - 4]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 1.5, 0, 7); c.fill(); });
    /* diamond lock plate with spark */
    const cx = x0 + bw / 2, cy = y0 + bh / 2 + 3;
    c.fillStyle = PAPER; c.lineWidth = 2.4; c.strokeStyle = INK; poly(c, [[cx, cy - 13], [cx + 12, cy], [cx, cy + 13], [cx - 12, cy]], true);
    c.fillStyle = INK; poly(c, [[cx, cy - 8], [cx + 7.5, cy], [cx, cy + 8], [cx - 7.5, cy]], true, false);
    c.strokeStyle = PAPER; spark(c, cx, cy, 5, 1.5); c.strokeStyle = INK;
    /* spark on the lid */
    spark(c, x0 + d + bw / 2 + 2, y0 - e / 2 - 1, 3.2, 1.3);
    spark(c, 18, 32, 4, 1.5); spark(c, 124, 40, 3, 1.3); spark(c, 114, 16, 2.3, 1.1); spark(c, 22, 66, 2.2, 1);
  }

  /* ------------------------------------------------------------ minion */
  function drawMinion(c, w, h) {
    const x0 = 31, y0 = 42, bw = 62, bh = 40, d = 17, e = 13;
    shadow(c, x0 + (bw + d) / 2, y0 + bh + 4, 42);
    /* antenna */
    const ax = x0 + d / 2 + bw / 2;
    line(c, ax, y0 - e / 2, ax, y0 - e / 2 - 15, 2.4); c.fillStyle = PAPER; c.lineWidth = 2.2; c.beginPath(); c.arc(ax, y0 - e / 2 - 18, 3.6, 0, 7); c.fill(); c.stroke();
    line(c, ax - 7, y0 - e / 2 - 24, ax - 10, y0 - e / 2 - 27, 1.4); line(c, ax + 7, y0 - e / 2 - 24, ax + 10, y0 - e / 2 - 27, 1.4);
    const b = box(c, x0, y0, bw, bh, d, e);
    /* top vents */
    c.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const t = .22 + i * .15; line(c, x0 + d * (1 - t) + 10, y0 - e * (1 - t) + 0, x0 + d * (1 - t) + 10 + bw * .5, y0 - e * (1 - t), 1.4); }
    /* panel frame + stripe */
    c.lineWidth = 1.6; c.strokeRect(x0 + 5, y0 + 5, bw - 10, bh - 10);
    c.fillStyle = INK; c.fillRect(x0, y0 + bh - 7, bw, 7); c.fillStyle = PAPER; for (let i = 0; i < 7; i++) c.fillRect(x0 + 4 + i * 9, y0 + bh - 5, 4, 3);
    /* eyes */
    const ey = y0 + 16;
    [x0 + bw * .32, x0 + bw * .68].forEach((x, i) => {
      c.fillStyle = PAPER; c.lineWidth = 2.2; c.beginPath(); c.arc(x, ey, 7.2, 0, 7); c.fill(); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(x + 1.4, ey + .6, 3, 0, 7); c.fill();
      c.fillStyle = PAPER; c.beginPath(); c.arc(x + .4, ey - .8, 1, 0, 7); c.fill();
    });
    /* smile */
    c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 + bw * .34, y0 + 28); c.quadraticCurveTo(x0 + bw / 2, y0 + 36, x0 + bw * .66, y0 + 28); c.stroke();
    /* corner bolts */
    [[x0 + 2.5, y0 + 2.5], [x0 + bw - 2.5, y0 + 2.5], [x0 + 2.5, y0 + bh - 11], [x0 + bw - 2.5, y0 + bh - 11]].forEach(p => bolt(c, p[0] + (p[0] < x0 + 10 ? 3 : -3), p[1] + 3, 2.6));
    /* ear bolts on the side */
    const sx = x0 + bw + d / 2, sy = y0 + bh / 2 - e / 2; c.fillStyle = PAPER; c.lineWidth = 1.6; c.beginPath(); c.arc(sx, sy, 3.6, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(sx, sy, 1.2, 0, 7); c.fill();
    spark(c, 20, 44, 3, 1.3); spark(c, 122, 58, 2.4, 1.2);
  }

  CE.drawCrate = function (canvasId, kind) {
    try {
      const canvas = typeof canvasId === 'string' ? document.getElementById(canvasId) : canvasId; if (!canvas) return false;
      const p = prep(canvas);
      p.c.save(); const k = kind === 'minion' ? 1.1 : kind === 'tier2' ? 1.2 : 1.25; p.c.translate(p.w / 2, p.h / 2 + 2); p.c.scale(k, k); p.c.translate(-p.w / 2, -p.h / 2 - 2);
      if (kind === 'minion') drawMinion(p.c, p.w, p.h); else if (kind === 'tier2') drawTier2(p.c, p.w, p.h); else drawShotgun(p.c, p.w, p.h);
      p.c.restore(); p.c.save(); p.c.strokeStyle = INK; frame(p.c, p.w, p.h); p.c.restore();
      return true;
    } catch (err) { console.warn('V7.96 crate preview', err); return false; }
  };
})();
