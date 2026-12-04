/* ==========================================================================
   V7.96 CAVE ENGINE — boot. Runs last; installs overrides and converts any
   caves that already exist (the rest convert when first entered).
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.booted) return; CE.booted = true;
  try { CE.install(); } catch (e) { console.error('V7.96 install failed', e); }
  const tryAll = () => { try { CE.ensureAll(); } catch (e) { console.warn('V7.96 ensureAll', e); } try { CE.installItemIcons && CE.installItemIcons(); } catch (_) { } };
  tryAll();
  // worlds are created/loaded after page load: keep converting until a cave array exists, then once per second is plenty
  let tries = 0;
  const iv = setInterval(() => { tryAll(); if (++tries > 40) clearInterval(iv); }, 750);
  window.addEventListener('load', () => setTimeout(tryAll, 400));
})();
