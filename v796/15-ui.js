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
:root{--sf-gold:#e0a526;--sf-gold-d:#a8760d;--sf-paper:#fbf8ef;--sf-ink:#16181b}
@keyframes sf796pop{0%{opacity:0;transform:translate(-50%,-47%) scale(.97)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes sf796fade{0%{opacity:0}100%{opacity:1}}
@keyframes sf796toast{0%{opacity:0;transform:translate(-50%,-10px)}100%{opacity:1;transform:translate(-50%,0)}}
@keyframes sf796pulse{to{filter:brightness(1.4)}}
@keyframes sf796act{50%{box-shadow:4px 4px 0 #111,0 0 16px rgba(224,165,38,.9)}}
@keyframes sf796shine{0%{background-position:-120% 0}100%{background-position:220% 0}}

/* ---------- modals ---------- */
.modal-overlay{backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:sf796fade .14s ease-out}
.modal{animation:sf796pop .16s ease-out;border-radius:2px}
.modal h2{letter-spacing:.07em}
.sf796c .modal-overlay{background:rgba(247,243,230,.86)!important}
.sf796c .modal{background:linear-gradient(180deg,#fffdf6,#f6f0de)}
.sf796c .modal h2{box-shadow:0 3px 0 var(--sf-gold)}
.btn{transition:transform .08s ease,box-shadow .08s ease,background-color .15s ease,filter .15s}
.btn:hover{transform:translate(-1px,-1px);box-shadow:5px 5px 0 rgba(0,0,0,.72)}
.btn:active{transform:translate(2px,2px)!important;box-shadow:2px 2px 0 rgba(0,0,0,.72)!important}
.sf796c .modal .btn{background:linear-gradient(180deg,#fff,#f1e9d2)}
.sf796c .modal .btn:hover{background:linear-gradient(180deg,#fffbe9,#f7e6a8)}

/* ---------- merchant shop ---------- */
#shop-modal .shop-tab-btn{font-family:inherit;transition:transform .08s ease,background-color .15s}
#shop-modal .shop-tab-btn:hover:not(:disabled){transform:translateY(-1px)}
#shop-modal .shop-tab-btn.active,#shop-modal .shop-tab-btn.active *{color:#fff!important;-webkit-text-fill-color:#fff!important}
.sf796c #shop-modal .shop-tab-btn.active{background:linear-gradient(180deg,#2c3036,#14161a)!important;box-shadow:2px 2px 0 var(--sf-gold)!important}
.sf796c #shop-modal .shop-tab-btn:not(.active){background:linear-gradient(180deg,#fffdf6,#e9e1c9)}
.merchant-greeting{position:relative;border:3px solid var(--fg)!important;background:#fafafa;box-shadow:3px 3px 0 rgba(0,0,0,.72);margin:4px 2px 18px!important}
.sf796c .merchant-greeting{background:linear-gradient(180deg,#fff8dc,#f8e9b4)}
.merchant-greeting::after{content:"";position:absolute;left:30px;bottom:-12px;border:6px solid transparent;border-top:8px solid var(--fg)}
.merchant-greeting::before{content:"";position:absolute;left:32px;bottom:-7px;border:4px solid transparent;border-top:6px solid #fafafa;z-index:1}
.sf796c .merchant-greeting::before{border-top-color:#f8e9b4}
.crate-preview-canvas{background:radial-gradient(circle at 50% 40%,#fff,#f0ecdc 70%,#ddd6bd)!important;border:3px solid var(--fg)!important;box-shadow:3px 3px 0 rgba(0,0,0,.72)}
#crate-price-text{font-weight:800!important;font-size:.85rem!important;color:#333!important}
.sf796c #buy-crate-btn,.sf796c #shop-modal [id^="sell-"],.sf796c #craft-scrapshot-shop-btn{background:linear-gradient(180deg,#ffe27a,#e0a526)!important}
.sf796c #buy-crate-btn:hover,.sf796c #shop-modal [id^="sell-"]:hover,.sf796c #craft-scrapshot-shop-btn:hover{filter:brightness(1.06)}
#merchant-items-list>div{border:3px solid var(--fg)!important;box-shadow:3px 3px 0 rgba(0,0,0,.72);margin-bottom:9px!important;transition:transform .08s ease}
.sf796c #merchant-items-list>div{background:linear-gradient(180deg,#fffdf6,#f4eddb)!important}
#merchant-items-list>div:hover{transform:translate(-1px,-1px)}
#merchant-items-list>div>div:first-child{display:grid;place-items:center;border:2px solid var(--fg);background:#efe6cf;padding:3px;border-radius:2px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}
#merchant-items-list .item-svg{width:30px;height:30px}
#merchant-items-list button.shop-tab-btn{background:linear-gradient(180deg,#ffe27a,#e0a526)!important;box-shadow:2px 2px 0 rgba(0,0,0,.72)!important;border:2px solid var(--fg)!important;color:#000}
#merchant-items-list button.shop-tab-btn:disabled{background:repeating-linear-gradient(45deg,#e4e0d4 0 6px,#d3cebf 6px 12px)!important;box-shadow:none!important;opacity:.7}
#merchant-restock-text{font-weight:800}
#shop-modal input[type=number]{border-radius:2px;background:#fff!important}

/* ---------- HUD ---------- */
#hud{font-variant-numeric:tabular-nums;letter-spacing:.02em}
.sf796c #hud{background:linear-gradient(180deg,#fffdf6,#f1ead6)!important;border-left-width:5px!important;border-left-color:var(--sf-gold)!important}
#health-bar-container{border-radius:2px;overflow:hidden;box-shadow:inset 0 2px 0 rgba(0,0,0,.18)}
.sf796c #health-bar-container{background:linear-gradient(180deg,#cfc8b6,#e6e0cf)!important}
.sf796c #health-bar-fill{background:linear-gradient(180deg,#ff6a5f 0,#d0382e 55%,#a82820 100%)!important;position:relative}
#health-bar-fill{position:relative}
#health-bar-fill::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 9px,rgba(0,0,0,.16) 9px 10px),linear-gradient(180deg,rgba(255,255,255,.35),transparent 45%);pointer-events:none}
#health-bar-fill.sf796-low{animation:sf796pulse .6s ease-in-out infinite alternate}
#health-text{letter-spacing:.04em;font-weight:800}
#minimap-container{border-radius:2px}
.sf796c #minimap-container{background:#fffdf6f0!important}
#quest-status{border-radius:2px}
.sf796c #quest-status{background:linear-gradient(180deg,#fffdf6,#f1ead6)!important;border-left-width:5px!important;border-left-color:var(--sf-gold)!important}

/* ---------- hotbar / slots ---------- */
.slot,.icon-btn{border-radius:2px;transition:transform .09s ease,box-shadow .09s ease,background-color .15s}
.sf796c .slot{background:linear-gradient(180deg,#fffdf6,#ece4cd)}
.sf796c .slot.active{background:linear-gradient(180deg,#2c3036,#121417)!important;box-shadow:0 0 0 2px var(--sf-gold),2px 2px 0 #111!important}
#hotbar .slot.active{transform:translateY(-3px)}
#hotbar .slot:hover,.icon-btn:hover{transform:translateY(-1px)}
#hotbar .slot.active:hover{transform:translateY(-4px)}
#hotbar .slot svg:not(.shotgun-svg),#inventory-grid .slot svg:not(.shotgun-svg){width:28px!important;height:28px!important}
#hotbar{counter-reset:sf796slot}
#hotbar .slot::before{counter-increment:sf796slot;content:counter(sf796slot);position:absolute;left:2px;top:0;font-size:.5rem;line-height:1.2;font-weight:800;color:#8a8470;pointer-events:none;z-index:2}
#hotbar .slot.active::before{color:var(--sf-gold)}
.stack-badge{border-radius:2px;font-variant-numeric:tabular-nums;z-index:3}
.sf796c .slot .item-svg{filter:drop-shadow(0 1px 0 rgba(0,0,0,.18))}
.cooldown-overlay{background:linear-gradient(0deg,rgba(255,80,60,.55),rgba(255,80,60,.25))!important}

/* ---------- feedback ---------- */
#toast-banner{animation:sf796toast .22s ease-out;border-radius:2px}
.sf796c #toast-banner{background:linear-gradient(180deg,#2c3036,#14161a)!important;border-left:6px solid var(--sf-gold)!important}
.sf796c #action-btn{background:linear-gradient(180deg,#ffe27a,#e8b32f)!important;animation:sf796act 1.3s ease-in-out infinite;border-radius:2px}
#action-btn{transition:transform .08s}
#action-btn:hover{transform:translate(-50%,-1px)}
#dialogue-box{border-radius:2px}
.sf796c #dialogue-box{background:linear-gradient(180deg,#fffdf6,#f6f0de)}
#tooltip-modal{border-radius:2px;animation:sf796fade .12s ease-out}
.sf796c #tooltip-modal{background:linear-gradient(180deg,#fffdf6,#f6f0de)}
#tooltip-title{letter-spacing:.05em}

/* ---------- storage (barn barrels, crates, cabinets, desert safes) ---------- */
#barn-modal{border-radius:2px;animation:sf796pop .16s ease-out}
.sf796c #barn-modal{background:linear-gradient(180deg,#fffdf6,#f6f0de)}
.sf796c #barn-modal h2{box-shadow:0 3px 0 var(--sf-gold)}
.barn-storage-slot{border-radius:2px;transition:transform .08s ease}
.sf796c .barn-storage-slot{background:linear-gradient(180deg,#fffdf6,#ece4cd)}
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
