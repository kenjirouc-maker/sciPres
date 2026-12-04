import os
d=os.path.dirname(os.path.abspath(__file__))
t=open(d+'/template.html').read()
fonts=open(d+'/fonts.css').read()
js=open(d+'/game.js').read()
open(d+'/../index.html','w').write(t.replace('/*FONTS*/',fonts).replace('/*GAME*/',js))
