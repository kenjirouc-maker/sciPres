# surface world objects + ground use the V7.96 biome art (SFCE.drawWorldObject / SFCE.drawGroundDecor); unhandled types fall through to the legacy chain
edit('world-object-art',
     'if(ctx.strokeStyle="#000000",ctx.fillStyle="#ffffff",c.type==="sapling"||c.type==="small_tree"){',
     'if(ctx.strokeStyle="#000000",ctx.fillStyle="#ffffff",window.SFCE&&SFCE.drawWorldObject&&SFCE.drawWorldObject(ctx,c)){}else if(c.type==="sapling"||c.type==="small_tree"){')
edit('ground-decor',
     '!caveInterior&&!barnInterior&&(drawSurfaceBiome(),drawSurfacePonds())',
     '!caveInterior&&!barnInterior&&(drawSurfaceBiome(),window.SFCE&&SFCE.drawGroundDecor&&SFCE.drawGroundDecor(),drawSurfacePonds())')
