/* ==========================================================================
   V7.96 CAVE ENGINE — survival loop layer. Gives every day a reason to go out:
     - three DAILY GOALS (hunt / mine / gather / cook / explore) that re-roll each
       day, pay cash, and a sweep bonus (full heal) for finishing all three
     - SURVIVE THE NIGHT payout at dawn, growing with the number of nights lived
     - KILL STREAKS: chained kills inside 5 s pay a small cash bonus
     - CAMPFIRE REST: standing by a fire slowly heals you
   Black & white card matching the rest of the interface. Hidden in the tutorial.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.loopInstalled) return; CE.loopInstalled = true;
  const KEY = 'sf796loop';
  const $ = id => document.getElementById(id);
  const POOL = [
    { id: 'hunt', label: 'Hunt creatures', need: 6, pay: 6 },
    { id: 'ore', label: 'Mine ore', need: 5, pay: 8 },
    { id: 'wood', label: 'Gather wood', need: 10, pay: 4 },
    { id: 'cook', label: 'Cook meals', need: 3, pay: 5 },
    { id: 'cave', label: 'Explore a cave', need: 1, pay: 6 },
    { id: 'bars', label: 'Smelt bars', need: 2, pay: 9 }
  ];
  let S = null, prevInv = null, wasNight = false, lastKillT = 0, streak = 0, collapsed = false, lastCycle = null;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { } };
  const cycleNo = () => { try { return Number(dayNightCycleCount) || 0; } catch (_) { return 0; } };
  const active = () => { try { return gameState === 'GAME' && !isTutorial; } catch (_) { return false; } };
  const money = v => { try { cash += v; scoreVal.innerText = cash.toFixed(2); } catch (_) { } };
  const toast = (m, t) => { try { showToast(m, t || 2400); } catch (_) { } };
  const chime = () => { try { playChimeSound(); } catch (_) { } };

  function roll() {
    const c = cycleNo(), r = CE.rng((c + 1) * 7919 + 13), pool = POOL.slice(), goals = [];
    const mult = 1 + Math.min(c, 10) * 0.12;
    while (goals.length < 3) { const g = pool.splice(Math.floor(r() * pool.length), 1)[0]; goals.push({ id: g.id, label: g.label, need: g.need, have: 0, pay: Math.round(g.pay * mult), done: false }); }
    S = { cycle: c, goals, nights: S && S.nights || 0, sweep: false };
    save(); render();
  }
  function progress(id, n) {
    if (!S || !active()) return;
    let hit = false;
    for (const g of S.goals) {
      if (g.id !== id || g.done) continue;
      g.have = Math.min(g.need, g.have + (n || 1)); hit = true;
      if (g.have >= g.need) { g.done = true; money(g.pay); chime(); toast('GOAL DONE — ' + g.label + '  +$' + g.pay.toFixed(2), 2600); }
    }
    if (hit) {
      if (!S.sweep && S.goals.every(g => g.done)) {
        S.sweep = true; money(10); chime();
        try { player.hp = player.maxHp; } catch (_) { }
        toast('DAILY SWEEP! +$10.00 and fully healed', 3200);
      }
      save(); render();
    }
  }
  CE.loopProgress = progress;
  CE.onKill = function (e) {
    if (!active()) return;
    progress('hunt', 1);
    const now = performance.now();
    streak = now - lastKillT < 5000 ? streak + 1 : 1; lastKillT = now;
    if (streak >= 3) { const b = Math.min(2, 0.25 * (streak - 2)); money(b); combo(streak, b); }
  };
  function combo(n, b) {
    let el = $('sf796-combo');
    if (!el) { el = document.createElement('div'); el.id = 'sf796-combo'; document.body.appendChild(el); }
    el.textContent = 'KILL STREAK x' + n + '  +$' + b.toFixed(2); el.style.display = 'block';
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = 'sf796combo 1.6s ease-out forwards';
    clearTimeout(el._t); el._t = setTimeout(() => { el.style.display = 'none'; }, 1650);
  }

  /* ---- inventory deltas -> gather / mine / cook / smelt goals ---- */
  function scanInv() {
    if (!active() || !Array.isArray(inventory)) { prevInv = null; return; }
    const cur = {}; for (const s of inventory) if (s && s.id) cur[s.id] = (cur[s.id] || 0) + (s.count || 1);
    if (prevInv) for (const id in cur) {
      const d = cur[id] - (prevInv[id] || 0); if (d <= 0 || d > 40) continue;
      if (id === 'wood') progress('wood', d);
      else if (/_ore$|^ore_|_ore_/.test(id) || id === 'coal') progress('ore', d);
      else if (/_bar$/.test(id)) progress('bars', d);
      else if (/^(cooked|heated)_/.test(id) || id === 'fried_egg') progress('cook', d);
    }
    prevInv = cur;
  }

  /* ---- day rollover, night payout, caves, campfire rest ---- */
  function tick() {
    if (!active()) return;
    const c = cycleNo();
    if (!S || S.cycle !== c) { const night0 = S && S.cycle !== undefined && c > S.cycle; roll(); if (night0 && lastCycle !== null) { } }
    let night = false; try { night = isNightTime(); } catch (_) { }
    if (wasNight && !night && player.hp > 0) {
      S.nights = (S.nights || 0) + 1; const pay = 5 + 2 * Math.min(S.nights, 15);
      money(pay); chime(); toast('YOU SURVIVED THE NIGHT  —  night ' + S.nights + '  +$' + pay.toFixed(2), 3600); save(); render();
    }
    wasNight = night;
    try { if (caveInterior && !tick.inCave) progress('cave', 1); tick.inCave = !!caveInterior; } catch (_) { }
  }
  let restT = 0;
  function rest(dt) {
    if (!active() || !Array.isArray(interactables) || !(player.hp > 0) || player.hp >= player.maxHp) return;
    for (const o of interactables) {
      if (!o || o.type !== 'campfire') continue;
      if (Math.hypot(o.x - player.x, o.y - player.y) > 175) continue;
      player.hp = Math.min(player.maxHp, player.hp + 1.8 * dt); restT += dt;
      if (restT > 0.5) { restT = 0; try { __sfPushParticle({ x: player.x + (Math.random() - 0.5) * 14, y: player.y - 6, vx: 0, vy: -26, life: 0.9, size: 2, color: '#ffe58a' }); } catch (_) { } }
      return;
    }
  }

  /* ---- card ---- */
  const CSS = `
#sf796-goals{position:fixed;left:12px;z-index:9;width:196px;background:var(--bg);border:3px solid var(--fg);box-shadow:3px 3px 0 var(--fg);font-family:inherit;font-size:.68rem;color:var(--fg);user-select:none}
#sf796-goals .gh{display:flex;justify-content:space-between;align-items:center;padding:4px 8px;background:var(--fg);color:var(--bg);font-weight:800;letter-spacing:.12em;cursor:pointer}
#sf796-goals .gr{padding:5px 8px 4px;border-top:2px dashed #999}
#sf796-goals .gr:first-of-type{border-top:0}
#sf796-goals .gl{display:flex;justify-content:space-between;font-weight:800}
#sf796-goals .gb{height:7px;border:2px solid var(--fg);margin-top:3px;background:repeating-linear-gradient(45deg,#fff 0 4px,#e4e4e4 4px 5px)}
#sf796-goals .gb i{display:block;height:100%;background:var(--fg)}
#sf796-goals .done .gl span:first-child{text-decoration:line-through}
#sf796-goals .gf{padding:3px 8px;border-top:3px double var(--fg);font-weight:800;letter-spacing:.05em;text-align:center}
#sf796-combo{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:30;display:none;background:var(--fg);color:var(--bg);font-weight:800;letter-spacing:.14em;padding:6px 16px;border:3px solid var(--bg);outline:3px solid var(--fg);pointer-events:none;font-size:.85rem}
@keyframes sf796combo{0%{opacity:0;transform:translateX(-50%) scale(.7)}12%{opacity:1;transform:translateX(-50%) scale(1.08)}22%{transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-18px)}}
@media(max-width:700px){#sf796-goals{width:150px;font-size:.6rem}}`;
  function build() {
    if ($('sf796-goals')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'sf796-goals'; d.style.display = 'none'; document.body.appendChild(d);
    d.addEventListener('click', ev => { if (ev.target.closest('.gh')) { collapsed = !collapsed; render(); } });
  }
  function render() {
    build(); const d = $('sf796-goals'); if (!d) return;
    if (!S || !active()) { d.style.display = 'none'; return; }
    const done = S.goals.filter(g => g.done).length;
    let h = '<div class="gh"><span>DAILY GOALS</span><span>' + done + '/3 ' + (collapsed ? '+' : '–') + '</span></div>';
    if (!collapsed) {
      for (const g of S.goals) h += '<div class="gr' + (g.done ? ' done' : '') + '"><div class="gl"><span>' + g.label + '</span><span>' + (g.done ? 'DONE' : g.have + '/' + g.need) + '</span></div><div class="gb"><i style="width:' + Math.round(100 * g.have / g.need) + '%"></i></div><div style="font-size:.58rem;opacity:.75;margin-top:1px">reward $' + g.pay.toFixed(2) + '</div></div>';
      h += '<div class="gf">' + (S.sweep ? 'SWEEP BONUS CLAIMED' : 'ALL 3 = +$10 & FULL HEAL') + '</div>';
    }
    d.innerHTML = h; d.style.display = 'block'; place();
  }
  function place() {
    const d = $('sf796-goals'), hud = $('hud'); if (!d || !hud) return;
    const r = hud.getBoundingClientRect(); d.style.top = Math.round(r.bottom + 10) + 'px';
  }

  let last = performance.now();
  setInterval(() => { try { const now = performance.now(), dt = Math.min(0.5, (now - last) / 1000); last = now; tick(); scanInv(); rest(dt); const d = $('sf796-goals'); if (d && S) { const on = active(); if ((d.style.display !== 'none') !== on) render(); else if (on) place(); } } catch (e) { if (!tick.bad) { tick.bad = 1; console.warn('V7.96 loop', e); } } }, 200);
})();
