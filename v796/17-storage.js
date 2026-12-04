/* ==========================================================================
   V7.96 CAVE ENGINE — one storage interface for every container.
   Barn barrels and cave chests already open a grid of slots with the backpack
   underneath; the desert cabinets and the bank vault used to show a plain
   "TAKE" box. They now open the very same kind of window: container slots on
   top, backpack below, tap or drag a stack across (or TAKE ALL).
   Legacy hook:  SFCE.openStorage(title, [{ id, count, take(), done() }])
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.openStorage) return;

  let root = null, overlay = null, state = null, ghost = null, drag = null;
  const $ = id => document.getElementById(id);
  const iconOf = id => { try { return typeof getIcon === 'function' ? getIcon(id) : (itemData[id] && itemData[id].icon) || ''; } catch (_) { return ''; } };
  const nameOf = id => { try { return (itemData[id] && (itemData[id].title || itemData[id].name)) || String(id).replace(/_/g, ' '); } catch (_) { return id; } };

  function build() {
    if (root) return;
    overlay = document.createElement('div'); overlay.className = 'modal-overlay'; overlay.id = 'sf796-storage-overlay'; overlay.style.zIndex = '259';
    root = document.createElement('div'); root.className = 'modal'; root.id = 'sf796-storage'; root.style.zIndex = '260'; root.style.maxWidth = '400px';
    root.innerHTML = '<h2 id="sf796-st-title">STORAGE</h2>' +
      '<p id="sf796-st-sub" style="font-size:.75rem;color:#555;margin-bottom:8px">Tap or drag a stack to your backpack</p>' +
      '<div id="sf796-st-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px"></div>' +
      '<div id="sf796-st-name" style="min-height:1.2em;font-size:.72rem;font-weight:800;margin:7px 0 2px;letter-spacing:.04em"></div>' +
      '<div style="border-top:2px dashed #888;margin:8px 0 6px;padding-top:6px;font-size:.68rem;font-weight:800;letter-spacing:.08em;text-align:left;color:#444">BACKPACK</div>' +
      '<div id="sf796-st-inv" style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-height:190px;overflow-y:auto;padding:2px"></div>' +
      '<div class="btn" id="sf796-st-all" style="width:100%;margin:10px 0 0">TAKE ALL</div>' +
      '<div class="btn" id="sf796-st-close" style="width:100%;margin:6px 0 0;background:#f0f0f0">CLOSE</div>';
    document.body.appendChild(overlay); document.body.appendChild(root);
    ghost = document.createElement('div');
    ghost.style.cssText = 'position:fixed;display:none;z-index:300;pointer-events:none;width:46px;height:46px;border:3px solid #111;background:#fffdf6;box-shadow:3px 3px 0 #111;align-items:center;justify-content:center;transform:translate(-50%,-50%) scale(1.08)';
    document.body.appendChild(ghost);
    $('sf796-st-close').onclick = close; overlay.onclick = close;
    $('sf796-st-all').onclick = () => { if (!state) return; for (const e of state.entries) take(e, true); finish(); };
    document.addEventListener('keydown', ev => { if (state && (ev.key === 'Escape')) close(); });
    document.addEventListener('pointermove', ev => { if (!drag) return; if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 6) drag.moved = true; if (drag.moved) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; ghost.style.display = 'flex'; } });
    document.addEventListener('pointerup', ev => {
      if (!drag) return; const d = drag; drag = null; ghost.style.display = 'none';
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const onContainer = el && el.closest && el.closest('#sf796-st-grid');
      if (!d.moved || (el && root.contains(el) && !onContainer)) { take(d.entry); finish(); }
      else render();
    });
  }

  function live() { return state ? state.entries.filter(e => e && !e.gone) : []; }
  function take(e, quiet) {
    if (!e || e.gone) return;
    try { e.take && e.take(); } catch (err) { console.warn('V7.96 storage take', err); }
    let gone = true; try { if (typeof e.done === 'function') gone = !!e.done(); } catch (_) { }
    e.gone = gone;
    if (!quiet) { try { if (typeof playChimeSound === 'function') playChimeSound(); } catch (_) { } }
  }
  function finish() {
    render();
    if (state && !live().length) setTimeout(() => { if (state && !live().length) close(); }, 520);
  }

  function render() {
    if (!state) return;
    const grid = $('sf796-st-grid'), inv = $('sf796-st-inv'); grid.innerHTML = ''; inv.innerHTML = '';
    const cols = state.cols, n = state.slots || Math.max(cols, Math.ceil(state.entries.length / cols) * cols);
    grid.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
    for (let i = 0; i < n; i++) {
      const e = state.entries[i], d = document.createElement('div');
      if (e && !e.gone) {
        d.className = 'barn-storage-slot'; d.innerHTML = iconOf(e.id) + '<div class="stack-badge">' + e.count + '</div>'; d.title = nameOf(e.id);
        d.addEventListener('pointerenter', () => { $('sf796-st-name').textContent = nameOf(e.id) + ' × ' + e.count; });
        d.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); drag = { entry: e, x0: ev.clientX, y0: ev.clientY, moved: false }; ghost.innerHTML = iconOf(e.id); d.style.opacity = '0.4'; });
      } else d.className = 'barn-storage-slot empty';
      grid.appendChild(d);
    }
    const nm = live()[0];
    $('sf796-st-name').textContent = nm ? nameOf(nm.id) + ' × ' + nm.count : 'Empty';
    $('sf796-st-all').style.display = live().length ? '' : 'none';
    try {
      for (let i = 0; i < inventory.length; i++) {
        const a = inventory[i], d = document.createElement('div'); d.className = 'barn-inventory-target';
        if (a) { d.innerHTML = iconOf(a.id) + (a.count > 1 ? '<div class="stack-badge">' + a.count + '</div>' : ''); d.title = nameOf(a.id); }
        inv.appendChild(d);
      }
    } catch (_) { }
  }

  function open(title, entries, opts) {
    build(); opts = opts || {};
    state = { entries: entries.map(e => e ? Object.assign({ gone: false }, e) : null), px: player.x, py: player.y, cols: opts.cols || 5, slots: opts.slots || 0 };
    $('sf796-st-title').textContent = String(title || 'STORAGE');
    render();
    overlay.style.display = 'block'; root.style.display = 'block';
    return true;
  }
  function close() {
    if (!root) return;
    state = null; drag = null; ghost.style.display = 'none';
    overlay.style.display = 'none'; root.style.display = 'none';
  }
  CE.openStorage = open; CE.closeStorage = close;

  /* six-slot house cabinets (V7.47 data model: cab.slots[6] of {item,count}) */
  CE.openCabinet = function (cab, ensure) {
    const slots = ensure(cab); if (!slots) return false;
    const entries = slots.map((sl, i) => sl ? {
      id: sl.item, count: sl.count,
      take() {
        const cur = cab.slots && cab.slots[i]; if (!cur) return;
        if (typeof giveCraftedItemOrDrop === 'function') giveCraftedItemOrDrop(cur.item, cur.count); else if (typeof addInventoryItem === 'function') addInventoryItem(cur.item, cur.count);
        cab.slots[i] = null; cab.taken = cab.slots.every(v => !v);
        try { if (typeof updateInventory === 'function') updateInventory(); if (typeof save === 'function') save(); } catch (_) { }
      },
      done: () => true
    } : null);
    return open('CABINET', entries, { cols: 3, slots: 6 });
  };

  /* walking away closes it */
  setInterval(() => { try { if (state && Math.hypot(player.x - state.px, player.y - state.py) > 170) close(); } catch (_) { } }, 400);
})();
