/* ==========================================================================
   V7.96 CAVE ENGINE — day/night polish. The legacy game flips from full
   daylight to a near-black vignette at the cycle boundary. This adds a dusk
   ramp (last 70 s of the day), a dawn fade (first 35 s) and warm light pools
   around campfires and furnaces once it gets dark. Colour mode only.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.dayNightInstalled) return; CE.dayNightInstalled = true;
  const DUSK = 70, DAWN = 35; let bad = 0;

  function dark() {   /* 0 = day, 1 = full night */
    const el = Number(window.dayNightElapsed !== undefined ? dayNightElapsed : (typeof dayNightElapsed !== 'undefined' ? dayNightElapsed : 0));
    const D = typeof DAY_DURATION === 'number' ? DAY_DURATION : 600;
    if (el >= D) return { night: 1, dusk: 0, dawn: 0 };
    if (el > D - DUSK) return { night: 0, dusk: (el - (D - DUSK)) / DUSK, dawn: 0 };
    if (el < DAWN) return { night: 0, dusk: 0, dawn: 1 - el / DAWN };
    return { night: 0, dusk: 0, dawn: 0 };
  }
  function overlay() {
    if (gameState !== 'GAME' || barnInterior || caveInterior || !window.SF || !SF.on) return;
    const s = dark(); if (!s.night && !s.dusk && !s.dawn) return;
    const W = canvas.width, H = canvas.height;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (s.dusk) {
      const k = s.dusk * s.dusk * (3 - 2 * s.dusk);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(40,24,70,' + (0.7 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(230,110,40,' + (0.45 * k).toFixed(3) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (s.dawn) {
      const k = s.dawn * s.dawn;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(90,70,120,' + (0.30 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,170,110,' + (0.22 * k).toFixed(3) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    /* warm light pools */
    const power = s.night ? 1 : s.dusk ? s.dusk : s.dawn * 0.6;
    if (power > 0.05 && typeof interactables !== 'undefined') {
      const t = performance.now() / 1000; ctx.globalCompositeOperation = 'lighter';
      for (const o of interactables) {
        if (!o || (o.type !== 'campfire' && o.type !== 'furnace')) continue;
        const x = o.x - camera.x, y = o.y - camera.y; if (x < -260 || y < -260 || x > W + 260 || y > H + 260) continue;
        const lit = o.type === 'campfire' ? (o.lit !== false) : (o.lit !== false && !(o.burning === false));
        if (!lit) continue;
        const r = (o.type === 'campfire' ? 190 : 120) * (1 + Math.sin(t * 7 + o.x) * 0.03 + Math.sin(t * 13 + o.y) * 0.02);
        const g = ctx.createRadialGradient(x, y, 6, x, y, r);
        const a = 0.34 * power;
        g.addColorStop(0, 'rgba(255,170,70,' + a.toFixed(3) + ')'); g.addColorStop(.45, 'rgba(255,110,30,' + (a * 0.45).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }
  CE.wrapGlobal('draw', prev => function () {
    const out = prev.apply(this, arguments);
    try { overlay(); } catch (e) { if (!bad) { bad = 1; console.warn('V7.96 day/night', e); } }
    return out;
  });
})();
