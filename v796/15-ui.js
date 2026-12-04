/* ==========================================================================
   V7.96 CAVE ENGINE — interface polish. Keeps the game's flat, thick-outlined
   look but fixes the rough edges: readable shop tabs, merchant cards, HP bar
   with segments + low-health pulse, hotbar key hints and lifted active slot,
   pop-in modals, toasts and a glowing interact button. Colour mode only
   (the black & white mode keeps its original plain look).
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.uiInstalled) return; CE.uiInstalled = true;

  const CSS = `
@keyframes sf796pop{0%{opacity:0;transform:translate(-50%,-47%) scale(.97)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes sf796fade{0%{opacity:0}100%{opacity:1}}
@keyframes sf796toast{0%{opacity:0;transform:translate(-50%,-10px)}100%{opacity:1;transform:translate(-50%,0)}}
@keyframes sf796pulse{to{filter:brightness(1.4)}}
@keyframes sf796shine{0%{background-position:-120% 0}100%{background-position:220% 0}}

/* ---------- modals ---------- */
.modal-overlay{backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:sf796fade .14s ease-out}
.modal{animation:sf796pop .16s ease-out;border-radius:2px}
.modal h2{letter-spacing:.07em}
.btn{transition:transform .08s ease,box-shadow .08s ease,background-color .15s ease,filter .15s}
.btn:hover{transform:translate(-1px,-1px);box-shadow:5px 5px 0 rgba(0,0,0,.72)}
.btn:active{transform:translate(2px,2px)!important;box-shadow:2px 2px 0 rgba(0,0,0,.72)!important}

/* ---------- merchant shop ---------- */
#shop-modal .shop-tab-btn{font-family:inherit;transition:transform .08s ease,background-color .15s}
#shop-modal .shop-tab-btn:hover:not(:disabled){transform:translateY(-1px)}
#shop-modal .shop-tab-btn.active,#shop-modal .shop-tab-btn.active *{color:#fff!important;-webkit-text-fill-color:#fff!important}
.merchant-greeting{position:relative;border:3px solid var(--fg)!important;border-style:solid!important;background:#fafafa;box-shadow:3px 3px 0 rgba(0,0,0,.72);margin:4px 2px 18px!important}
.merchant-greeting::after{content:"";position:absolute;left:30px;bottom:-12px;border:6px solid transparent;border-top:8px solid var(--fg)}
.merchant-greeting::before{content:"";position:absolute;left:32px;bottom:-7px;border:4px solid transparent;border-top:6px solid #fafafa;z-index:1}
.crate-preview-canvas{background:#fff!important;border:3px solid var(--fg)!important;box-shadow:3px 3px 0 rgba(0,0,0,.72)}
#crate-price-text{font-weight:800!important;font-size:.85rem!important;color:#333!important}
#merchant-items-list>div{border:3px solid var(--fg)!important;box-shadow:3px 3px 0 rgba(0,0,0,.72);margin-bottom:9px!important;transition:transform .08s ease}
#merchant-items-list>div:hover{transform:translate(-1px,-1px)}
#merchant-items-list>div>div:first-child{display:grid;place-items:center;border:2px solid var(--fg);background:#fff;padding:3px;border-radius:2px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}
#merchant-items-list .item-svg{width:30px;height:30px}
#merchant-items-list button.shop-tab-btn{background:#fff!important;box-shadow:2px 2px 0 var(--fg)!important;border:2px solid var(--fg)!important}
#merchant-items-list button.shop-tab-btn:disabled{background:repeating-linear-gradient(45deg,#fff 0 5px,#ddd 5px 6px)!important;box-shadow:none!important;opacity:.7}
#merchant-restock-text{font-weight:800}
#shop-modal input[type=number]{border-radius:2px;background:#fff!important}

/* ---------- HUD ---------- */
#hud{font-variant-numeric:tabular-nums;letter-spacing:.02em}
#health-bar-container{border-radius:2px;overflow:hidden;box-shadow:inset 0 2px 0 rgba(0,0,0,.18)}
#health-bar-fill{position:relative}
#health-bar-fill::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 9px,rgba(0,0,0,.35) 9px 10px);pointer-events:none}
#health-bar-fill.sf796-low{animation:sf796pulse .6s ease-in-out infinite alternate}
#health-text{letter-spacing:.04em;font-weight:800}
#minimap-container{border-radius:2px}
#quest-status{border-radius:2px}

/* ---------- hotbar / slots ---------- */
.slot,.icon-btn{border-radius:2px;transition:transform .09s ease,box-shadow .09s ease,background-color .15s}
#hotbar .slot.active{transform:translateY(-3px)}
#hotbar .slot:hover,.icon-btn:hover{transform:translateY(-1px)}
#hotbar .slot.active:hover{transform:translateY(-4px)}
#hotbar .slot svg:not(.shotgun-svg),#inventory-grid .slot svg:not(.shotgun-svg){width:28px!important;height:28px!important}
#hotbar{counter-reset:sf796slot}
#hotbar .slot::before{counter-increment:sf796slot;content:counter(sf796slot);position:absolute;left:2px;top:0;font-size:.5rem;line-height:1.2;font-weight:800;color:#777;pointer-events:none;z-index:2}
#hotbar .slot.active::before{color:var(--bg)}
.stack-badge{border-radius:2px;font-variant-numeric:tabular-nums;z-index:3}

/* ---------- feedback ---------- */
#toast-banner{animation:sf796toast .22s ease-out;border-radius:2px}
#action-btn{transition:transform .08s}
#action-btn:hover{transform:translate(-50%,-1px)}
#dialogue-box{border-radius:2px}
#tooltip-modal{border-radius:2px;animation:sf796fade .12s ease-out}
#tooltip-title{letter-spacing:.05em}

/* ---------- storage (barn barrels, crates, cabinets, desert safes) ---------- */
#barn-modal{border-radius:2px;animation:sf796pop .16s ease-out}
.barn-storage-slot{border-radius:2px;transition:transform .08s ease}
.barn-storage-slot:not(.empty):hover{transform:translateY(-2px)}
.barn-storage-slot svg:not(.shotgun-svg){width:28px!important;height:28px!important}
.barn-inventory-target{border-radius:2px}
#sf796-st-inv .barn-inventory-target{aspect-ratio:auto;height:50px;min-height:0}
#sf796-st-grid .barn-storage-slot{aspect-ratio:auto;height:62px}
#sf796-st-inv svg:not(.shotgun-svg),#sf796-st-grid svg:not(.shotgun-svg){width:30px!important;height:30px!important}
`;

  CE.installUI = function () {
    if (document.getElementById('sf-v796-ui')) return;
    const st = document.createElement('style'); st.id = 'sf-v796-ui'; st.textContent = CSS; document.head.appendChild(st);
  };

  /* mirror the colour switch onto <html> so the CSS above only applies in colour mode;
     tag the HP bar when health is low */
  CE.tickUI = function () {
    try {
      const on = !!(window.SF && SF.on); const c = document.documentElement.classList;
      if (c.contains('sf796c') !== on) c.toggle('sf796c', on);
      const f = document.getElementById('health-bar-fill');
      if (f) { const w = parseFloat(f.style.width); const low = w > 0 && w <= 30; if (f.classList.contains('sf796-low') !== low) f.classList.toggle('sf796-low', low); }
    } catch (_) { }
  };
  CE.installUI();
  CE.tickUI();
  setInterval(CE.tickUI, 400);
})();
