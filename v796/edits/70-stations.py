edit('station-art',
     'o.type==="boss_npc"?(ctx.save(),ctx.translate(o.x,o.y),',
     '(window.SFCE&&SFCE.drawInteractable&&SFCE.drawInteractable(ctx,o))?0:o.type==="boss_npc"?(ctx.save(),ctx.translate(o.x,o.y),')
edit('ground-item-art',
     'ctx.ellipse(0,4,8,4,0,0,Math.PI*2),ctx.fill(),o.type==="corpse_meat")ctx.fillStyle="#d00000"',
     'ctx.ellipse(0,4,8,4,0,0,Math.PI*2),ctx.fill(),window.SFCE&&SFCE.drawGroundItem&&SFCE.drawGroundItem(ctx,o))void 0;else if(o.type==="corpse_meat")ctx.fillStyle="#d00000"')
