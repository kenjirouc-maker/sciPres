import os,base64
d=os.path.dirname(os.path.abspath(__file__))
t=open(d+'/template.html').read()
fonts=open(d+'/fonts.css').read()
js=open(d+'/game.js').read()
def b64(n):return 'data:audio/mpeg;base64,'+base64.b64encode(open(d+'/audio/'+n,'rb').read()).decode()
aud='const AUD={lobby:"%s",battle:"%s"};\n'%(b64('lobby.mp3'),b64('battle.mp3'))
open(d+'/../index.html','w').write(t.replace('/*FONTS*/',fonts).replace('/*GAME*/',aud+js))
