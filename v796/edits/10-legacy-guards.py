# Legacy passes that rewrite cave contents. V7.96 caves own their data, so these skip them.
edit('silver-purge', 'if(Array.isArray(caves))caves.forEach(m);', 'if(Array.isArray(caves))caves.forEach(a=>{a&&a.__ce||m(a)});')
edit('silver-purge-tick', 'Array.isArray(caves)&&caves.forEach(m)),!a||!a.desertCave', 'Array.isArray(caves)&&caves.forEach(a=>{a&&a.__ce||m(a)})),!a||!a.desertCave')
# the V6.x cave overlay (corridors, wall sections, ore stones, EXW walls, EXIT box, chest shading) is replaced by the V7.96 world renderer
edit('legacy-overlay', 'draw=function(){if(We(),Be(),caveInterior&&caves[activeCaveIndex]){const h=caves[activeCaveIndex];', 'draw=function(){if(We(),Be(),caveInterior&&caves[activeCaveIndex]&&!caves[activeCaveIndex].__ce){const h=caves[activeCaveIndex];')
