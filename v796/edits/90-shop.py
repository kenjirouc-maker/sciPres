edit('shop-crate-vector',
     'function drawCrateVector(e,t="shotgun"){const n=document.getElementById(e);if(!n)return;',
     'function drawCrateVector(e,t="shotgun"){const n=document.getElementById(e);if(!n)return;if(window.SFCE&&SFCE.drawCrate&&SFCE.drawCrate(n,t==="minion"?"minion":"shotgun"))return;')
edit('shop-crate-tier2',
     'function drawTier2CrateArt(canvasId){\n    const canvas=$(canvasId);if(!canvas)return;',
     'function drawTier2CrateArt(canvasId){\n    if(window.SFCE&&SFCE.drawCrate&&SFCE.drawCrate(canvasId,"tier2"))return;const canvas=$(canvasId);if(!canvas)return;')
