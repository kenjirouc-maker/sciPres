# mobs / people use the V7.96 top-down art (SFCE.drawMob); unknown types fall through to the legacy chain
edit('mob-dispatch', 'ctx.fillStyle="#ffffff",o.type==="chicken")ctx.beginPath(),ctx.ellipse(-1,2,o.radius*1.05,o.radius*.72', 'ctx.fillStyle="#ffffff",window.SFCE&&SFCE.drawMob&&SFCE.drawMob(ctx,o))void 0;else if(o.type==="chicken")ctx.beginPath(),ctx.ellipse(-1,2,o.radius*1.05,o.radius*.72')
edit('sheriff-overlay-off', 'for(const e of entities){if(!e||!e.__sfSheriff||num(e.hp)<=0)continue;', 'for(const e of entities){if(true||!e||!e.__sfSheriff||num(e.hp)<=0)continue;')
edit('thug-art', 'function drawThug(t){', 'function drawThug(t){if(window.SFCE&&SFCE.drawThug)return SFCE.drawThug(ctx,t);')
edit('banker-art', 'function drawBanker(b){', 'function drawBanker(b){if(window.SFCE&&SFCE.drawBanker)return SFCE.drawBanker(ctx,b);')
