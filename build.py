#!/usr/bin/env python3
"""Build Shotgun Fire V7.96 from the V7.95 base file.

Usage: python3 build.py [out.html]
Applies a small set of exact-string source edits to the V7.95 file (each must
match exactly once) and appends the V7.96 cave engine (v796/*.js) as the last
script, so it runs after every legacy patch layer.
"""
import sys, re, glob, os
HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(HERE, 'Shotgun_Fire_V7.95_LEAD_ORE_ANVIL_POWERHOUSE_TETANUS_CAVES.html')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'Shotgun_Fire_V7.96_CAVE_OVERHAUL.html')

s = open(BASE, encoding='utf-8').read()

def edit(label, old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('edit %r matched %d times (expected %d)' % (label, n, count))
    s = s.replace(old, new)

# ---- E1: legacy cave darkness overlay is replaced by the V7.96 light map
edit('legacy-lighting',
     'draw=function(){if(r.apply(this,arguments),caveInterior&&!barnInterior&&gameState==="GAME"){if(window.sfDP)',
     'draw=function(){if(r.apply(this,arguments),caveInterior&&!barnInterior&&gameState==="GAME"&&!(caves[activeCaveIndex]&&caves[activeCaveIndex].__ce)){if(window.sfDP)')
# ---- E2: legacy chest + EXIT box drawing is replaced by V7.96 props
edit('legacy-chests',
     'for(let c=0;c<(o.chests?.length||0);c++){const s=getCaveChestPosition(activeCaveIndex,c)',
     'for(let c=0;c<(o.__ce?0:(o.chests?.length||0));c++){const s=getCaveChestPosition(activeCaveIndex,c)')
edit('legacy-exit',
     'ctx.fillStyle="#161616",ctx.strokeStyle="#050505",ctx.lineWidth=4,ctx.fillRect(o.x-56,o.y+90,112,70),ctx.strokeRect(o.x-56,o.y+90,112,70),ctx.fillStyle="#777",ctx.font="bold 11px monospace",ctx.textAlign="center",ctx.fillText("EXIT",o.x,o.y+140)}else if(barnInterior)',
     'o.__ce||(ctx.fillStyle="#161616",ctx.strokeStyle="#050505",ctx.lineWidth=4,ctx.fillRect(o.x-56,o.y+90,112,70),ctx.strokeRect(o.x-56,o.y+90,112,70),ctx.fillStyle="#777",ctx.font="bold 11px monospace",ctx.textAlign="center",ctx.fillText("EXIT",o.x,o.y+140))}else if(barnInterior)')

# ---- version label
edit('version-label', 'SHOTGUN FIRE · V7.93</div>', 'SHOTGUN FIRE · V7.96</div>')

for extra in sorted(glob.glob(os.path.join(HERE, 'v796', 'edits', '*.py'))):
    exec(open(extra, encoding='utf-8').read())

parts = sorted(glob.glob(os.path.join(HERE, 'v796', '[0-9][0-9]-*.js')))
engine = '\n'.join('/* ---- %s ---- */\n%s' % (os.path.basename(p), open(p, encoding='utf-8').read()) for p in parts)
assert '</script>' not in engine, 'engine source must not contain a closing script tag'
tail = '\n<script id="sf-v796-cave-engine" data-sf-module="cave-engine-v796">\n' + engine + '\n</script>\n'
i = s.rfind('</body>')
s = s[:i] + tail + s[i:]
open(OUT, 'w', encoding='utf-8').write(s)
print('wrote', OUT, len(s))
