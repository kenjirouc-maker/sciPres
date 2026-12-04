'use strict';
/* ===================== helpers ===================== */
const PI=Math.PI,TAU=PI*2,$=s=>document.querySelector(s),
R=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)},
clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,
rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],
COARSE=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})(),
INK='#2A251E',SHEET='#FBF8F0',PAPER='#EFE8D9',LINE='#E4DAC6',ACC='#D4503C',
F="'IDK Hand','Bradley Hand','Segoe Print','Chalkboard SE','Marker Felt','Comic Sans MS',sans-serif",
FT="'IDK Title','Bradley Hand','Segoe Print','Chalkboard SE','Marker Felt','Comic Sans MS',sans-serif";
const app=$('#app'),cv=$('#cv'),c=cv.getContext('2d'),lcv=$('#loadcv'),lc=lcv.getContext('2d');
const rrp=(g,x,y,w,h,r)=>g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);
function sq(g,x,y,w,h,s,j=2.2,r=.16){const P=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map((q,i)=>[q[0]+(R(s+i)-.5)*2*j,q[1]+(R(s+i+9)-.5)*2*j]),
 L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];g.beginPath();g.moveTo(...L(P[3],P[0],1-r));
 for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];g.quadraticCurveTo(a[0],a[1],...L(a,b,r));g.lineTo(...L(a,b,1-r))}g.closePath()}
function smooth(p,pts){const n=pts.length,m=i=>[(pts[i%n][0]+pts[(i+1)%n][0])/2,(pts[i%n][1]+pts[(i+1)%n][1])/2];p.beginPath();p.moveTo(...m(n-1));for(let i=0;i<n;i++)p.quadraticCurveTo(pts[i][0],pts[i][1],...m(i));p.closePath()}
function blobPath(p,r,sd,n=14,j=.28,sy=1){const pts=[];for(let i=0;i<n;i++){const a=i/n*TAU,k=1-j/2+j*R(sd+i*1.7);pts.push([Math.cos(a)*r*k,Math.sin(a)*r*k*sy])}smooth(p,pts)}
/* pencil look: hatching + misregistered second outline (same as the original game) */
function sketch(x,W,H,u,gh){x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-atop';x.strokeStyle=INK;x.lineCap='round';x.lineWidth=.55*u;const g=2.8*u;
 x.globalAlpha=.1;x.beginPath();for(let d=-H;d<W;d+=g){x.moveTo(d,0);x.lineTo(d+H,H)}x.stroke();
 x.save();x.beginPath();x.rect(0,H*.5,W,H*.5);x.clip();x.globalAlpha=.1;x.beginPath();for(let d=0;d<W+H;d+=g){x.moveTo(d,0);x.lineTo(d-H,H)}x.stroke();x.restore();
 const t=document.createElement('canvas');t.width=W;t.height=H;t.getContext('2d').drawImage(x.canvas,0,0);
 x.globalCompositeOperation='destination-over';x.globalAlpha=.38;x.drawImage(t,gh*u,-gh*.75*u);x.restore()}
/* paper cut-out: soft drop shadow, flat fill, inked outline */
function cut(g,path,fill,lw=2.4,sh=1){g.save();g.lineJoin=g.lineCap='round';if(sh){g.save();g.translate(3,4);path();g.fillStyle='rgba(42,37,30,.17)';g.fill();g.restore()}
 path();g.fillStyle=fill;g.fill();if(lw>0){g.strokeStyle=INK;g.lineWidth=lw;g.stroke()}g.restore()}
/* ===================== audio ===================== */
let AC=null,OUT=null,NB=null;const S={mute:false};try{S.mute=localStorage.getItem('pq_mute')==='1'}catch(e){}
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate;NB=AC.createBuffer(1,n,n);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;OUT=AC.createGain();OUT.gain.value=.45;OUT.connect(AC.destination)}catch(e){AC=null}}
addEventListener('pointerdown',audio,{capture:true});addEventListener('keydown',audio,{capture:true});
function tone(f,d,type='sine',v=.3,f2=0,dl=0){if(!AC||S.mute)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(OUT);o.start(t);o.stop(t+d+.02)}
function noise(d,f0,f1,v=.4,dl=0){if(!AC||S.mute)return;const t=AC.currentTime+dl,s=AC.createBufferSource();s.buffer=NB;const fl=AC.createBiquadFilter(),g=AC.createGain();fl.type='lowpass';fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(OUT);s.start(t);s.stop(t+d+.02)}
let MUS=null,mstep=0;const CH=[[261.6,329.6,392],[196,246.9,392],[220,261.6,329.6],[174.6,220,261.6]];
function music(on){clearInterval(MUS);MUS=null;if(!on)return;MUS=setInterval(()=>{if(!AC||S.mute)return;const ch=CH[(mstep>>3)%4],n=ch[[0,1,2,1,2,1,0,1][mstep&7]];tone(n,.5,'triangle',.045);if((mstep&3)===0)tone(ch[0]/2,.9,'sine',.06);mstep++},300)}
const SL={};
function sfx(k,v=1){if(!AC||S.mute)return;const n=performance.now();if(n-(SL[k]||0)<40)return;SL[k]=n;
 switch(k){case'talk':tone(rnd(300,420),.06,'square',.06*v);break;case'step':noise(.06,700,200,.07*v);break;
 case'knock':tone(110,.12,'triangle',.5);tone(100,.12,'triangle',.5,0,.2);tone(110,.14,'triangle',.5,0,.45);noise(.1,500,100,.25);break;
 case'thunder':noise(1.6,900,60,.7);break;case'pop':tone(520,.12,'sine',.25,880);break;case'ding':tone(880,.3,'sine',.25);tone(1320,.35,'sine',.18,0,.08);break;
 case'whoosh':noise(.45,2400,300,.3);break;case'hurt':tone(200,.18,'sawtooth',.25,80);break;case'hi':tone(660,.09,'triangle',.22);tone(880,.12,'triangle',.22,0,.09);break;
 case'tada':[523,659,784,1046].forEach((f,i)=>tone(f,.28,'triangle',.22,0,i*.1));break;case'dash':noise(.3,3000,400,.5);tone(180,.25,'sawtooth',.2,400);break;
 case'door':tone(150,.3,'sawtooth',.2,70);noise(.2,600,150,.3);break}}
const snd=$('#snd');snd.classList.toggle('off',S.mute);
snd.onclick=()=>{S.mute=!S.mute;snd.classList.toggle('off',S.mute);try{localStorage.setItem('pq_mute',S.mute?'1':'0')}catch(e){}};
/* ===================== saves (per-browser) ===================== */
const SKEY='idk_paperquest_saves_v1';let MEM=[null,null,null];
const Saves={load(){try{const a=JSON.parse(localStorage.getItem(SKEY));if(Array.isArray(a)&&a.length===3)return a}catch(e){}return MEM.slice()},
 store(a){MEM=a.slice();try{localStorage.setItem(SKEY,JSON.stringify(a))}catch(e){}}};
let slotIdx=0;
function curSave(){return Saves.load()[slotIdx]}
function setSave(p){const a=Saves.load();a[slotIdx]=Object.assign({},a[slotIdx]||{},p,{t:Date.now()});Saves.store(a)}
/* ===================== viewport ===================== */
let vw=0,vh=0,dpr=1;
function resize(){dpr=Math.min(window.devicePixelRatio||1,COARSE?1.5:2);vw=app.clientWidth;vh=app.clientHeight;
 for(const k of[cv,lcv]){k.width=Math.round(vw*dpr);k.height=Math.round(vh*dpr)}}
addEventListener('resize',resize);resize();
/* ===================== characters (same body style as the class files) ===================== */
const SPR=new Map(),FW=124,FH=108,FOX=62,FOY=64,PR=2;
function glove(g,x,y,r,rot,fill){g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=fill||'#D4503C';g.strokeStyle=INK;g.lineWidth=2.4;g.lineJoin='round';
 g.beginPath();g.moveTo(-r*.9,-r*.2);g.bezierCurveTo(-r*.9,-r*1.15,r*.95,-r*1.15,r*1.05,-r*.1);g.bezierCurveTo(r*1.15,r*.8,r*.5,r*1.05,0,r*1);g.bezierCurveTo(-r*.7,r*.95,-r*.9,r*.5,-r*.9,-r*.2);g.closePath();g.fill();g.stroke();
 g.lineWidth=1.6;g.beginPath();g.arc(-r*.1,-r*.1,r*.45,.2,TAU*.42);g.stroke();g.fillStyle=SHEET;g.lineWidth=2;g.beginPath();rrp(g,-r*1.05,r*.72,r*1.95,r*.58,3);g.fill();g.stroke();g.restore()}
/* look: {col,hair:0-7,hc,expr:'n'|'h'|'a'|'o',kid,cat,gl,mus,stole,net,seed,beard} */
function bodyDraw(g,o){const st=()=>g.stroke(),line=(...p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()},
 rr=(x,y,w,h,r)=>{g.beginPath();rrp(g,x,y,w,h,r)};
 g.lineWidth=2.6;g.lineJoin=g.lineCap='round';g.strokeStyle=INK;
 const seed=o.seed||5,hc=o.hc||'#2A251E',hf=()=>{g.fillStyle=hc;g.fill();g.lineWidth=2.4;st()};
 if(o.net){line(-30,16,-41,-8);g.save();g.translate(-44,-18);g.rotate(.3);const hoop=()=>{g.beginPath();g.ellipse(0,0,8,11,0,0,TAU)};hoop();g.fillStyle=SHEET;g.fill();g.save();g.clip();g.lineWidth=1.1;for(let i=-10;i<=10;i+=5){line(i,-12,i,12);line(-9,i,9,i)}g.restore();g.lineWidth=2.4;hoop();g.stroke();g.restore()}
 if(o.val){/* ponytail */g.fillStyle=hc;g.beginPath();g.moveTo(12,-28);g.bezierCurveTo(24,-60,57,-58,56,-30);g.bezierCurveTo(56,-14,46,-4,38,2);g.bezierCurveTo(44,-14,40,-26,30,-30);g.closePath();g.fill();g.lineWidth=3;st()}
 if(o.hair===3||o.val){g.fillStyle=hc;g.lineWidth=2.6;rr(-29,-18,11,40,5);g.fill();st();rr(18,-18,11,40,5);g.fill();st()}
 g.fillStyle=o.col||'#F4A261';sq(g,-23,-23,46,46,seed,o.kid?1.6:2.2);g.fill();g.lineWidth=3.6;st();g.lineWidth=2.6;
 if(o.dots){g.save();sq(g,-23,-23,46,46,seed,o.kid?1.6:2.2);g.clip();g.fillStyle=o.dots;g.globalAlpha=.55;for(let y=-22,r=0;y<24;y+=6,r++)for(let x=-22+(r%2)*3;x<24;x+=6){g.beginPath();g.arc(x,y,1.7,0,TAU);g.fill()}g.restore()}
 if(o.stole){g.fillStyle='#F2C230';for(const sx of[-17,11]){rr(sx,-23,6,46,2);g.fill();g.lineWidth=1.8;st()}g.lineWidth=2.6}
 /* headwear */
 if(o.hh){g.fillStyle='#C9962E';g.beginPath();g.moveTo(-25,-7);g.bezierCurveTo(-28,-46,28,-46,25,-7);g.closePath();g.fill();g.lineWidth=3.4;st();
  g.lineWidth=2;g.beginPath();g.moveTo(-5,-37);g.quadraticCurveTo(-19,-24,-17,-9);g.moveTo(5,-37);g.quadraticCurveTo(19,-24,17,-9);g.stroke();
  g.lineWidth=3;g.fillStyle='#C9962E';g.beginPath();g.arc(0,-38,5.5,0,TAU);g.fill();st();
  g.fillStyle='#FBF8F0';g.font=`700 21px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText('H',0,-23);
  g.fillStyle='#F0E6CF';g.lineWidth=3;g.beginPath();g.moveTo(-30,-9);g.quadraticCurveTo(0,-18,30,-9);g.lineTo(28,0);g.quadraticCurveTo(0,-9,-28,0);g.closePath();g.fill();st()}
 else if(o.val){g.fillStyle=hc;g.beginPath();g.moveTo(-26,-4);g.bezierCurveTo(-31,-44,31,-44,26,-4);g.closePath();g.fill();g.lineWidth=3.4;st();
  g.fillStyle='#B8349A';g.beginPath();g.moveTo(-24,-9);g.bezierCurveTo(-24,-34,24,-34,24,-9);g.closePath();g.fill();g.lineWidth=2.6;st();
  g.fillStyle='#FBF8F0';g.font=`700 17px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText('V',0,-21);
  g.fillStyle='#C23FA0';rr(-28,-11,56,11,5);g.fill();g.lineWidth=3;st();
  g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(-31,-1);g.quadraticCurveTo(0,-8,31,-1);g.lineTo(33,5);g.quadraticCurveTo(0,-1,-33,5);g.closePath();g.fill();g.lineWidth=2.2;st();
  g.lineWidth=1.4;g.globalAlpha=.6;line(-20,0,-14,3);line(-9,-1,-4,2);g.globalAlpha=1}
 else if(o.rhelm){g.beginPath();g.moveTo(-25,-5);g.bezierCurveTo(-27,-42,27,-42,25,-5);g.closePath();g.fillStyle='#F7F3EA';g.fill();g.save();g.clip();g.fillStyle='#D4503C';g.fillRect(-9,-50,18,50);g.restore();g.lineWidth=3;st();line(-9,-32,-9,-5);line(9,-32,9,-5);line(-25,-5,25,-5);
  g.fillStyle='#D4503C';for(const ex of[-27,19]){rr(ex,-6,8,16,3);g.fill();g.lineWidth=2.6;st()}g.fillStyle='#F7F3EA';g.font=`700 15px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText('R',0,-18)}
 else{switch(o.hair|0){
  case 1:case 3:case 6:g.beginPath();g.moveTo(-24,-9);g.bezierCurveTo(-27,-36,27,-36,24,-9);g.quadraticCurveTo(10,-17,0,-14);g.quadraticCurveTo(-12,-17,-24,-9);g.closePath();hf();if(o.hair===6){g.beginPath();g.arc(0,-35,8,0,TAU);hf()}break;
  case 2:g.beginPath();g.moveTo(-24,-8);g.lineTo(-22,-27);g.lineTo(-14,-20);g.lineTo(-8,-35);g.lineTo(0,-22);g.lineTo(8,-36);g.lineTo(14,-21);g.lineTo(22,-29);g.lineTo(24,-8);g.quadraticCurveTo(10,-15,0,-12);g.quadraticCurveTo(-12,-15,-24,-8);g.closePath();hf();break;
  case 5:for(let i=-3;i<=3;i++){g.beginPath();g.arc(i*7,-24+Math.abs(i)*1.6,8.5,0,TAU);hf()}break;
  case 7:g.beginPath();g.moveTo(-6,-16);g.lineTo(-5,-36);g.lineTo(0,-30);g.lineTo(5,-36);g.lineTo(6,-16);g.closePath();hf();break;
  case 4:g.fillStyle=hc;g.beginPath();g.moveTo(-23,-6);g.quadraticCurveTo(-30,-10,-23,-16);g.lineTo(-23,-6);g.fill();g.beginPath();g.moveTo(23,-6);g.quadraticCurveTo(30,-10,23,-16);g.lineTo(23,-6);g.fill();break}
  if(o.cat){const gold='#FFF08A';g.fillStyle=gold;g.beginPath();g.moveTo(22,-12);g.quadraticCurveTo(30,-19,37,-10);g.lineTo(32,-7);g.quadraticCurveTo(28,-8,22,-12);g.fill();st();
   g.beginPath();g.moveTo(22,-12);g.quadraticCurveTo(32,-8,36,3);g.lineTo(30,3);g.quadraticCurveTo(27,-5,22,-12);g.fill();st();
   rr(-24,-18,48,12,4);g.fill();rr(-24,-18,48,12,4);st();
   g.fillStyle=INK;g.font=`700 14px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText('C',0,-11)}}
 /* face */
 const e=(o.expr||'n')==='n'?(o.pun?'p':o.val?'v':'n'):o.expr;g.strokeStyle=INK;g.lineWidth=3;
 if(o.kid){
  for(const ex of[-10,10]){g.fillStyle='#fff';g.beginPath();g.arc(ex,5,6.2,0,TAU);g.fill();g.lineWidth=2;st();g.fillStyle=INK;g.beginPath();g.arc(ex+(o.look||0)*1.5,6,3,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ex+1.5,4.5,1.2,0,TAU);g.fill()}
  g.globalAlpha=.55;g.fillStyle='#F28C8C';for(const bx of[-17,17]){g.beginPath();g.ellipse(bx,13,4.2,2.8,0,0,TAU);g.fill()}g.globalAlpha=1;g.lineWidth=2.4;
  if(e==='o'){g.fillStyle='#8A3A3A';g.beginPath();g.ellipse(0,18,4,5,0,0,TAU);g.fill();st()}
  else{g.beginPath();g.moveTo(-6,16);g.quadraticCurveTo(0,e==='a'?14:23,6,16);g.stroke()}
  g.lineWidth=2.2;if(e==='a'){line(-15,-3,-5,1);line(15,-3,5,1)}else{line(-14,-3,-6,-4.5);line(14,-3,6,-4.5)}
  g.fillStyle=hc;g.beginPath();g.moveTo(-3,-23);g.quadraticCurveTo(0,-37,10,-33);g.quadraticCurveTo(2,-31,5,-23);g.closePath();g.fill();g.lineWidth=2;st();return}
 const special=(o.hh&&e==='n')||e==='v';g.save();if((o.hh||o.val)&&!special)g.translate(0,3);
 if(o.hh&&e==='n'){g.lineWidth=4.6;g.beginPath();g.moveTo(-19,6);g.quadraticCurveTo(-12,2.5,-5,5);g.moveTo(19,6);g.quadraticCurveTo(12,2.5,5,5);g.stroke();g.lineWidth=4.2;line(-10,9.5,-10,14.5);line(10,9.5,10,14.5);g.lineWidth=3.4;line(-10,17.5,10,17.5);g.lineWidth=3;line(-4,21,4,21)}
 else if(e==='v'){g.lineWidth=3.6;line(-9,9,-9,16);line(9,9,9,16);g.lineWidth=3;g.beginPath();g.moveTo(-8,18.5);g.quadraticCurveTo(0,23.5,8,18.5);g.stroke()}
 else if(e==='n'){line(-15,-1,-4,-1.5);line(15,-1,4,-1.5);line(-9,6,-9,12);line(9,6,9,12);g.lineWidth=2.6;line(-6,17.5,6,17.5)}
 else if(e==='p'){g.lineWidth=3.8;line(-17,0,-5,4);line(17,0,5,4);g.lineWidth=3.6;line(-9,8,-9,14);line(9,8,9,14);g.lineWidth=3;line(-7,18.5,7,18.5)}
 else if(e==='h'){g.lineWidth=2.6;g.beginPath();g.moveTo(-15,-1);g.quadraticCurveTo(-9,-6,-4,-2);g.moveTo(15,-1);g.quadraticCurveTo(9,-6,4,-2);g.stroke();
  g.lineWidth=3.2;g.beginPath();g.arc(-9,10,4.5,PI*1.08,PI*1.92);g.stroke();g.beginPath();g.arc(9,10,4.5,PI*1.08,PI*1.92);g.stroke();
  g.lineWidth=3;g.beginPath();g.moveTo(-8,16);g.quadraticCurveTo(0,23,8,16);g.stroke()}
 else if(e==='a'){g.lineWidth=3.2;line(-16,-4,-4,2);line(16,-4,4,2);g.lineWidth=3;line(-9,7,-9,11.5);line(9,7,9,11.5);g.lineWidth=2.8;g.beginPath();g.moveTo(-8,21);g.quadraticCurveTo(0,13,8,21);g.stroke()}
 else{g.lineWidth=2.6;g.beginPath();g.moveTo(-15,-3);g.quadraticCurveTo(-9,-8,-4,-4);g.moveTo(15,-3);g.quadraticCurveTo(9,-8,4,-4);g.stroke();g.lineWidth=3;line(-9,5,-9,11);line(9,5,9,11);g.fillStyle='#8A3A3A';g.beginPath();g.ellipse(0,18,3.8,4.6,0,0,TAU);g.fill();g.lineWidth=2;st()}
 g.restore();
 if(o.gl){glove(g,-34,16,8.5,.25,o.gl);glove(g,34,16,8.5,-.25,o.gl)}}
function sprite(o){const key=JSON.stringify(o);
 let sp=SPR.get(key);if(sp){SPR.delete(key);SPR.set(key,sp);return sp}
 sp=document.createElement('canvas');sp.width=FW*PR;sp.height=FH*PR;const g=sp.getContext('2d');g.translate(FOX*PR,FOY*PR);g.scale(PR,PR);bodyDraw(g,o);sketch(g,sp.width,sp.height,PR,.9);
 SPR.set(key,sp);if(SPR.size>150)SPR.delete(SPR.keys().next().value);return sp}
/* draw a person standing at feet position (x,y). a: {look,s,face,walk,ph,sq,alpha} */
function person(g,a,sc=1){const s=(a.s||1)*sc,lk=a.look,ph=a.ph||0,w=a.walk?1:0,bob=w?Math.abs(Math.sin(ph*9))*4:Math.sin(ph*2.2)*.9,sqz=a.sq||0,hp=a.hop||0;
 g.save();if(a.alpha!=null&&a.alpha<1)g.globalAlpha=a.alpha;
 const al=g.globalAlpha;g.globalAlpha=al*.2*clamp(1-hp/220,.3,1);g.fillStyle=INK;g.beginPath();g.ellipse(a.x,a.y+1,27*s,7*s,0,0,TAU);g.fill();g.globalAlpha=al;
 g.translate(a.x,a.y);g.scale((a.face<0?-1:1)*s,s);g.translate(0,-23*(1-sqz)-bob-hp/s);g.rotate((a.rot||0)+(w?Math.sin(ph*9)*.07:0));g.scale(1+sqz,1-sqz);
 g.drawImage(sprite(lk),-FOX,-FOY,FW,FH);g.restore()}
/* ===================== particles ===================== */
function fxp(L,p){p.t=0;L.push(p)}
function stepFx(L,dt){for(let i=L.length-1;i>=0;i--){const p=L[i];p.t+=dt;if(p.t>=p.l){L.splice(i,1);continue}p.x+=(p.vx||0)*dt;p.y+=(p.vy||0)*dt;if(p.g)p.vy+=p.g*dt;if(p.vr)p.rot=(p.rot||0)+p.vr*dt;if(p.k==='conf')p.vx*=.992}}
function drawFx(g,L){for(const p of L){const u=p.t/p.l,a=1-u;g.save();g.translate(p.x,p.y);if(p.rot)g.rotate(p.rot);
 switch(p.k){case'dot':g.globalAlpha=a*.8;g.fillStyle=p.col;g.beginPath();g.arc(0,0,p.r*(1-u*.4),0,TAU);g.fill();break;
 case'conf':g.globalAlpha=Math.min(1,a*2);g.scale(1,Math.abs(Math.cos(p.t*7+p.r)));g.fillStyle=p.col;g.fillRect(-p.r,-p.r*.6,p.r*2,p.r*1.2);g.strokeStyle=INK;g.lineWidth=1.2;g.strokeRect(-p.r,-p.r*.6,p.r*2,p.r*1.2);break;
 case'star':g.globalAlpha=a;g.fillStyle=p.col;g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();for(let i=0;i<8;i++){const r=i%2?p.r*.45:p.r*(1+.3*Math.sin(p.t*10));g.lineTo(Math.cos(i*PI/4-PI/2)*r,Math.sin(i*PI/4-PI/2)*r)}g.closePath();g.fill();g.stroke();break;
 case'ring':g.globalAlpha=a*.7;g.strokeStyle=p.col||INK;g.lineWidth=3*a+1;g.beginPath();g.arc(0,0,p.r*(.2+u),0,TAU);g.stroke();break;
 case'rain':g.globalAlpha=.5*a+.2;g.strokeStyle='#5F7690';g.lineWidth=1.8;g.beginPath();g.moveTo(0,0);g.lineTo(-3,12);g.stroke();break;
 case'leaf':g.globalAlpha=Math.min(1,a*2);g.fillStyle=p.col;g.strokeStyle=INK;g.lineWidth=1.4;g.beginPath();g.moveTo(-p.r,0);g.quadraticCurveTo(0,-p.r*.9,p.r,0);g.quadraticCurveTo(0,p.r*.9,-p.r,0);g.fill();g.stroke();break;
 case'speed':g.globalAlpha=a*.8;g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(0,0);g.lineTo(-p.r,0);g.stroke();break;
 case'text':g.globalAlpha=Math.min(1,a*2.2);g.font=`700 ${p.sz||22}px ${FT}`;g.textAlign='center';g.lineWidth=5;g.strokeStyle=SHEET;g.lineJoin='round';g.strokeText(p.s,0,-u*28);g.fillStyle=p.col||INK;g.fillText(p.s,0,-u*28);break;
 case'bolt':g.globalAlpha=a;g.strokeStyle='#F2C230';g.lineWidth=7;g.lineJoin='round';g.beginPath();g.moveTo(0,0);let bx=0,by=0;for(let i=0;i<7;i++){bx+=(R(p.r+i)-.5)*60;by+=p.h/7;g.lineTo(bx,by)}g.stroke();g.strokeStyle='#fff';g.lineWidth=2.5;g.stroke();break}
 g.restore()}}
function burst(L,x,y,n,cols,sp=220,g=500){for(let i=0;i<n;i++){const a=rnd(-PI,0)-0,v=rnd(sp*.4,sp);fxp(L,{k:'conf',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g,l:rnd(1.6,2.6),r:rnd(4,7),col:pick(cols),rot:rnd(0,TAU),vr:rnd(-6,6)})}}
function sparkle(L,x,y,n=8,col='#F2C230'){for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(40,150);fxp(L,{k:'star',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.4,.8),r:rnd(5,10),col,rot:rnd(0,TAU),vr:rnd(-4,4)})}}
const CONF=['#D4503C','#F2C230','#6FB1D8','#9AD1A0','#E9A8C4','#B6A6E8'];
/* ===================== UI helpers ===================== */
const toastEl=$('#toast');let toastT=0;
function toast(s,ms=1800){toastEl.textContent=s;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),ms)}
function banner(s){const b=$('#banner');b.textContent=s;b.classList.remove('show');void b.offsetWidth;b.classList.add('show')}
const sleepMs=ms=>new Promise(r=>setTimeout(r,ms));
async function wipe(mid,text){const w=$('#wipe'),wr=$('#wiper');w.className='';void w.offsetWidth;w.classList.add('in');sfx('whoosh');await sleepMs(580);if(text){wr.textContent=text;wr.classList.add('on')}
 mid&&await mid();if(text)await sleepMs(1900);wr.classList.remove('on');w.classList.remove('in');w.classList.add('out');await sleepMs(620);w.className=''}
function screen(id,on){$(id).classList.toggle('on',on)}
/* ===================== joysticks (reused) ===================== */
const KN='<circle cx="80" cy="80" r="25" fill="var(--sheet)"/><path d="M66 91l20-25M72 99l22-27M63 80l13-16" opacity=".45"/>',
RING='<path d="M80 9c40-2 71 30 71 71s-31 72-72 71S9 121 9 80 38 11 80 9z"/><path d="M80 19c32 1 59 28 57 61" opacity=".35"/>',
PADS={mv:RING+'<path d="M72 36l8-9 8 9M72 124l8 9 8-9M36 72l-9 8 9 8M124 72l9 8-9 8"/>',aim:RING+'<circle cx="80" cy="80" r="40" opacity=".3"/><path d="M80 21v18M80 121v18M21 80h18M121 80h18"/>'};
class Stick{constructor(el,k,end){this.el=el;this.end=end;this.v={x:0,y:0};this.on=false;
 el.innerHTML=`<svg class="base" viewBox="0 0 160 160">${PADS[k]}</svg><svg class="knob" viewBox="0 0 160 160">${KN}</svg>`;this.k=el.lastChild;
 el.addEventListener('pointerdown',e=>{if(this.on)return;this.on=true;this.id=e.pointerId;el.setPointerCapture(e.pointerId);this.move(e)});
 el.addEventListener('pointermove',e=>{if(this.on&&e.pointerId===this.id)this.move(e)});
 el.addEventListener('pointerup',e=>{if(this.on&&e.pointerId===this.id){const v=this.v;this.reset();this.end&&this.end(v)}});
 el.addEventListener('pointercancel',e=>{if(this.on&&e.pointerId===this.id)this.reset()})}
 move(e){const r=this.el.getBoundingClientRect(),m=r.width*.34;let x=(e.clientX-r.left-r.width/2)/m,y=(e.clientY-r.top-r.height/2)/m;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}this.set(x,y,0)}
 set(x,y,a=1){this.v={x,y};this.k.style.transition=a?'transform .15s cubic-bezier(.3,1.6,.5,1)':'none';const m=this.el.offsetWidth*.34;this.k.style.transform=`translate(${x*m}px,${y*m}px)`}
 reset(){this.on=false;this.set(0,0)}}
const mvS=new Stick($('#mv'),'mv'),aimS=new Stick($('#aim'),'aim',v=>{if(G.mode==='play')interact(Math.hypot(v.x,v.y)>.3?Math.atan2(v.y,v.x):null)});
const keys=new Set();
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys.add(k);if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)&&G.mode!=='saves')e.preventDefault();
 if(G.mode==='play'&&(k==='e'||k===' '||k==='enter'||k==='f'))interact(null);
 if((k===' '||k==='enter')&&D.waitTap)D.waitTap();if(k==='escape'&&G.mode==='play')pauseGame()});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>keys.clear());
/* ===================== state ===================== */
const G={mode:'load',t:0,fx:[],level:0};
/* ===================== LOADING SCREEN: paper forest ===================== */
const LF={t:0,prog:0,leaves:[],trees:[],built:false};
function lfBuild(){const L=[
  {y:.62,col:'#DDE1CB',n:14,sc:.55,sw:.4,dark:0},
  {y:.72,col:'#C8D2B2',n:11,sc:.8,sw:.7,dark:0},
  {y:.84,col:'#A9BC95',n:8,sc:1.1,sw:1,dark:0},
  {y:1.02,col:'#87A276',n:6,sc:1.55,sw:1.4,dark:1}];LF.trees=[];
 L.forEach((l,li)=>{for(let i=0;i<l.n;i++)LF.trees.push({l:li,x:(i+R(li*13+i))/l.n,pine:R(li*7+i*3)>.45,s:l.sc*(.8+R(i+li*5)*.5),ph:R(i*3+li)*TAU,col:l.col,y:l.y,sw:l.sw,sd:li*31+i})});
 for(let i=0;i<22;i++)LF.leaves.push({x:Math.random(),y:Math.random(),v:rnd(.02,.06),r:rnd(5,9),ph:Math.random()*TAU,rot:Math.random()*TAU,col:pick(['#C8D2B2','#A9BC95','#E3C98A','#E0A58E'])});LF.built=true}
function drawTree(g,t,x,y,u,time,w){const sway=Math.sin(time*.9+t.ph)*3*t.sw*u,s=t.s*u*1.4,sd=t.sd;
 g.save();g.translate(x,y);
 /* trunk */
 cut(g,()=>{g.beginPath();g.moveTo(-5*s,0);g.lineTo(-4*s,-55*s);g.lineTo(4*s,-55*s);g.lineTo(5*s,0);g.closePath()},'#D8C7A6',2*u,1);
 g.translate(sway,0);
 if(t.pine){for(let i=0;i<4;i++){const yy=-30*s-i*34*s,ww=(64-i*11)*s;cut(g,()=>{g.beginPath();g.moveTo(-ww+(R(sd+i)-.5)*5,yy);g.lineTo((R(sd+i+4)-.5)*5,yy-52*s);g.lineTo(ww+(R(sd+i+9)-.5)*5,yy);g.closePath()},t.col,2*u,1)}}
 else{for(const[ox,oy,r]of[[-26,-92,30],[24,-96,28],[0,-120,34],[0,-80,34]]){g.save();g.translate(ox*s,oy*s);cut(g,()=>blobPath(g,r*s,sd+ox,12,.22),t.col,2*u,1);g.restore()}}
 g.restore()}
function loadFrame(dt){const g=lc;g.setTransform(dpr,0,0,dpr,0,0);LF.t+=dt;if(!LF.built)lfBuild();const W=vw,H=vh,u=clamp(Math.min(W,H*1.3)/700,.55,1.4);
 g.fillStyle=PAPER;g.fillRect(0,0,W,H);
 /* paper sun */
 g.save();g.translate(W*.78,H*.2);g.rotate(LF.t*.05);cut(g,()=>{g.beginPath();for(let i=0;i<16;i++){const r=i%2?60*u:80*u;g.lineTo(Math.cos(i*PI/8)*r,Math.sin(i*PI/8)*r)}g.closePath()},'#F7E9B6',2*u,1);cut(g,()=>{g.beginPath();g.arc(0,0,44*u,0,TAU)},'#FBF1CD',2*u,0);g.restore();
 /* clouds */
 for(let i=0;i<3;i++){const cx=((LF.t*(8+i*4)+i*W*.4)%(W+300))-150,cy=H*(.12+i*.1);g.save();g.translate(cx,cy);cut(g,()=>{g.beginPath();g.arc(0,0,26*u,PI*.5,PI*1.5);g.arc(26*u,-14*u,32*u,PI*1.1,PI*1.9);g.arc(62*u,0,26*u,PI*1.5,PI*.5);g.closePath()},SHEET,2*u,1);g.restore()}
 /* tree layers back to front, with ground strips between */
 const layers=[0,1,2,3];
 for(const li of layers){const yb=[.64,.74,.86,1.04][li]*H;
  g.save();cut(g,()=>{g.beginPath();g.moveTo(-20,H+20);g.lineTo(-20,yb);for(let x=0;x<=W+40;x+=40)g.lineTo(x,yb+Math.sin(x*.012+li*2)*10*u+Math.sin(x*.05+li)*3);g.lineTo(W+20,H+20);g.closePath()},['#E4E3CC','#D5DBBC','#BFCFA8','#9DB88A'][li],2*u,1);g.restore();
  for(const t of LF.trees)if(t.l===li){const tx=t.x*(W+120)-60,ty=yb+Math.sin(tx*.012+li*2)*10*u+4*u;drawTree(g,t,tx,ty,u,LF.t,W)}}
 /* grass tufts */
 g.strokeStyle=INK;g.lineWidth=1.6*u;g.lineCap='round';g.globalAlpha=.5;for(let i=0;i<40;i++){const x=R(i*3.3)*W,y=H*(.9+R(i*1.7)*.12);g.beginPath();g.moveTo(x-5*u,y);g.lineTo(x-7*u,y-9*u);g.moveTo(x,y);g.lineTo(x,y-12*u);g.moveTo(x+5*u,y);g.lineTo(x+7*u,y-9*u);g.stroke()}g.globalAlpha=1;
 /* drifting leaves */
 for(const l of LF.leaves){l.y+=l.v*dt;l.x+=Math.sin(LF.t+l.ph)*.01*dt*10;l.rot+=dt;if(l.y>1.05){l.y=-.05;l.x=Math.random()}const x=l.x*W,y=l.y*H;g.save();g.translate(x,y);g.rotate(l.rot+Math.sin(LF.t*2+l.ph));g.scale(1,Math.abs(Math.cos(LF.t*1.6+l.ph))*.8+.2);g.fillStyle=l.col;g.strokeStyle=INK;g.lineWidth=1.3;g.beginPath();g.moveTo(-l.r,0);g.quadraticCurveTo(0,-l.r*.9,l.r,0);g.quadraticCurveTo(0,l.r*.9,-l.r,0);g.fill();g.stroke();g.restore()}
 /* tiny kid Catcher running along the loading bar */
 const bar=$('#lbar').getBoundingClientRect(),ap=app.getBoundingClientRect(),bx=bar.left-ap.left+bar.width*clamp(LF.prog,0,1),by=bar.top-ap.top;
 person(g,{x:bx,y:by-1,look:KID_LOOK,s:.62,face:1,walk:LF.prog<1,ph:LF.t*1.1,alpha:1},1);
 g.save();g.globalAlpha=.9;const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.45,W/2,H/2,Math.max(W,H)*.8);vg.addColorStop(0,'#EFE8D900');vg.addColorStop(1,'#2a251e2e');g.fillStyle=vg;g.fillRect(0,0,W,H);g.restore()}
/* ===================== look presets ===================== */
const KID_LOOK={col:'#F2C230',kid:1,hair:1,hc:'#6B4A2F',expr:'h',seed:5};
const CATCHER_LOOK={col:'#F2C230',cat:1,hair:0,expr:'n',net:1,seed:5,hc:'#6B4A2F'};
const HH_LOOK={col:'#D2A640',hh:1,dots:'#B58A22',expr:'n',gl:'#F2C230',seed:11};
const PUNCH_LOOK={col:'#E4604C',hair:1,hc:'#A81F1F',pun:1,expr:'n',gl:'#D4503C',seed:8};
const VAL_LOOK={col:'#C23FA0',val:1,dots:'#A52F88',hc:'#6E2563',expr:'n',gl:'#D63CB0',seed:14};
const RAM_POSTER={col:'#8E5BD0',rhelm:1,pun:1,expr:'p',seed:3};
const BODY=['#F4A261','#6FB1D8','#B6A6E8','#E9A8C4','#9AD1A0','#E7D26B','#C9B9A0','#7FC8C0','#E58B7B','#A9B6D4'],HAIRC=['#2A251E','#6B4A2F','#B0702E','#D8B86A','#9A9A9A','#B3261E','#3D6FB5'];
function randLook(){return{col:pick(BODY),hair:pick([0,1,1,2,3,4,5,6,7]),hc:pick(HAIRC),expr:'n',seed:(Math.random()*40|0)+20,mus:Math.random()<.12,beard:0}}
/* ===================== CUTSCENE DIRECTOR ===================== */
const D={emotes:[],follow:null,on:false,bg:null,actors:[],fx:[],t:0,cam:{x:0,y:0,z:1,tx:0,ty:0,tz:1,shake:0},flash:0,bars:0,skip:false,waits:[],waitTap:null,props:{},weather:{rain:0,dark:0,sun:1}};
function emote(a,sym,dur=1.5){D.emotes.push({a,s:sym,t:0,l:dur})}
function spin(a,l=.7){a.spinT=l;a.spinL=l}
function wait(s){return new Promise(r=>{if(D.skip)return r();D.waits.push({t:s,r})})}
function actor(id,look,x,y,s=1.5,face=1){const a={id,look:Object.assign({},look),x,y,s,face,walk:false,ph:Math.random()*6,sq:0,hop:0,hv:0,tx:x,ty:y,spd:0,res:null,alpha:1,talk:0,vis:true};D.actors.push(a);return a}
function go(a,x,y,spd=150){return new Promise(r=>{if(D.skip){a.x=x;a.y=y;return r()}D.follow=spd<400?a:null;a.tx=x;a.ty=y;a.spd=spd;a.res=r;a.walk=true;if(x!==a.x)a.face=x>a.x?1:-1})}
function hop(a,h=260){a.hv=h}
function express(a,e){a.look.expr=e}
function sceneStart(bg,props={}){D.camY=64;D.on=true;D.emotes=[];D.follow=null;D.bg=bg;D.actors=[];D.fx.length=0;D.t=0;D.waits=[];D.props=props;D.cam={x:0,y:0,z:1,tx:0,ty:0,tz:1,shake:0};D.flash=0;D.weather={rain:0,dark:0,sun:1}}
function focus(x,y,z=1.1){D.cam.tx=x;D.cam.ty=y;D.cam.tz=z}
function shake(m=14){D.cam.shake=m}
function flash(v=1){D.flash=v}
function stepScene(dt){D.t+=dt;const cm=D.cam;if(D.follow&&D.follow.walk&&!dlg.classList.contains('on'))focus(clamp(D.follow.x-480,-250,320)*.85,D.camY||64,1.06);
 for(let i=D.emotes.length-1;i>=0;i--){const e=D.emotes[i];e.t+=dt;if(e.t>e.l)D.emotes.splice(i,1)}
cm.x=lerp(cm.x,cm.tx,Math.min(1,dt*3));cm.y=lerp(cm.y,cm.ty,Math.min(1,dt*3));cm.z=lerp(cm.z,cm.tz,Math.min(1,dt*3));cm.shake*=Math.pow(.02,dt);D.flash=Math.max(0,D.flash-dt*2.2);
 D.bars=lerp(D.bars,D.on?1:0,Math.min(1,dt*4));
 for(let i=D.waits.length-1;i>=0;i--){const w=D.waits[i];w.t-=dt;if(w.t<=0||D.skip){D.waits.splice(i,1);w.r()}}
 for(const a of D.actors){a.ph+=dt;if(a.spinT>0){a.spinT-=dt;a.rot=a.spinT>0?(1-a.spinT/a.spinL)*TAU*2:0}a.sq*=Math.pow(.003,dt);if(a.talk>0){a.talk-=dt;a.sq=Math.sin(D.t*26)*.04}
  if(a.hv||a.hop>0){a.hop+=a.hv*dt;a.hv-=900*dt;if(a.hop<=0){a.hop=0;if(a.hv<0){a.hv=0;a.sq=.12}}}
  if(a.walk){const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy);if(d<4||D.skip){a.x=a.tx;a.y=a.ty;a.walk=false;const r=a.res;a.res=null;r&&r()}else{const m=Math.min(d,a.spd*dt);a.x+=dx/d*m;a.y+=dy/d*m;a.ph+=dt*a.spd/150*.2;if(Math.random()<dt*3&&a.spd<400)fxp(D.fx,{k:'dot',x:a.x-a.face*10,y:a.y,vx:rnd(-10,10),vy:-10,l:.5,r:4,col:'#B8AE97'});if(((a.ph*9)%PI)<.3)sfx('step',.5)}}}
 if(D.weather.rain>0&&Math.random()<D.weather.rain*dt*120)fxp(D.fx,{k:'rain',x:rnd(-300,1260),y:-20,vx:-60,vy:620,l:1,r:1});
 stepFx(D.fx,dt)}
/* ----- scene backgrounds (virtual 960x540) ----- */
function cloudShape(g,s){g.beginPath();g.arc(0,0,26*s,PI*.5,PI*1.5);g.arc(26*s,-16*s,34*s,PI*1.1,PI*1.9);g.arc(66*s,-2*s,28*s,PI*1.45,PI*.5);g.closePath()}
function skyBase(g,t,wx){const wthr=D.weather,cm=D.cam;g.fillStyle=PAPER;g.fillRect(-900,-500,2800,1500);
 if(wthr.dark>0){g.globalAlpha=wthr.dark*.45;g.fillStyle='#9AA3B2';g.fillRect(-900,-500,2800,900);g.globalAlpha=1}
 g.save();g.translate(cm.x*.8,cm.y*.6);
 const sunY=D.props.sunRise?lerp(340,95,clamp(t/7,0,1)):95;
 g.save();g.translate(150,sunY);g.globalAlpha=Math.max(0,wthr.sun);g.rotate(t*.08);cut(g,()=>{g.beginPath();for(let i=0;i<16;i++){const r=i%2?50:66;g.lineTo(Math.cos(i*PI/8)*r,Math.sin(i*PI/8)*r)}g.closePath()},'#F7E9B6',2.4,1);cut(g,()=>{g.beginPath();g.arc(0,0,36,0,TAU)},'#FBF1CD',2.2,0);g.restore();
 for(let i=0;i<4;i++){const cx=((t*(6+i*3)+i*300)%1500)-300,cy=70+i*42+Math.sin(t*.7+i)*5,sc=1+i*.12;g.save();g.translate(cx,cy);cut(g,()=>cloudShape(g,sc),wthr.dark>.3?'#C9CFDA':SHEET,2.4,1);
  if(D.props.cface){g.strokeStyle=INK;g.lineWidth=2.4;g.lineCap='round';const ang=wthr.dark>.5;g.beginPath();g.moveTo(24*sc,-10*sc);g.lineTo(24*sc,-2*sc);g.moveTo(42*sc,-10*sc);g.lineTo(42*sc,-2*sc);g.moveTo(26*sc,8*sc);g.quadraticCurveTo(33*sc,ang?4*sc:14*sc,40*sc,8*sc);if(ang){g.moveTo(18*sc,-16*sc);g.lineTo(28*sc,-12*sc);g.moveTo(48*sc,-16*sc);g.lineTo(38*sc,-12*sc)}g.stroke()}g.restore()}
 g.strokeStyle=INK;g.lineWidth=2.6;g.lineCap='round';for(let i=0;i<3;i++){const bx=((t*42+i*330)%1600)-300,by=150+i*38+Math.sin(t*1.6+i)*9,fl=Math.sin(t*9+i*2)*9;g.beginPath();g.moveTo(bx-15,by-fl);g.quadraticCurveTo(bx-6,by-9,bx,by);g.quadraticCurveTo(bx+6,by-9,bx+15,by-fl);g.stroke()}
 g.restore()}
function hills(g,cols,y0){cols.forEach((col,i)=>{const yb=y0+i*38;g.save();g.translate(D.cam.x*(.55-i*.2),D.cam.y*(.35-i*.1));cut(g,()=>{g.beginPath();g.moveTo(-500,700);g.lineTo(-500,yb);for(let x=-500;x<=1460;x+=40)g.lineTo(x,yb+Math.sin(x*.008+i*2.2)*22+Math.sin(x*.02+i)*6);g.lineTo(1460,700);g.closePath()},col,2.4,1);g.restore()})}
function tree2(g,x,y,s,col,sd=1){g.save();g.translate(x,y);cut(g,()=>{g.beginPath();g.moveTo(-6*s,0);g.lineTo(-5*s,-56*s);g.lineTo(5*s,-56*s);g.lineTo(6*s,0);g.closePath()},'#D8C7A6',2.2,1);
 for(const[ox,oy,r]of[[-24,-88,30],[24,-92,28],[0,-116,32],[0,-80,32]]){g.save();g.translate(ox*s,oy*s);cut(g,()=>blobPath(g,r*s,sd+ox,12,.22),col,2.2,1);g.restore()}g.restore()}
function bgBackyard(g,t){skyBase(g,t);hills(g,['#DCE3C8','#C6D3AE','#A9BF96'],300);
 tree2(g,820,402,1.5,'#9DB88A',3);tree2(g,60,396,1.1,'#B3C79F',9);
 /* ground */
 cut(g,()=>{g.beginPath();g.rect(-500,404,1960,300)},'#93AE82',2.4,1);
 g.strokeStyle=INK;g.lineWidth=1.6;g.globalAlpha=.4;for(let i=0;i<50;i++){const x=-300+R(i*2.7)*1500,y=420+R(i*1.9)*110;g.beginPath();g.moveTo(x-4,y);g.lineTo(x-6,y-9);g.moveTo(x,y);g.lineTo(x,y-12);g.moveTo(x+4,y);g.lineTo(x+6,y-9);g.stroke()}g.globalAlpha=1;
 /* fence */
 for(let x=-60;x<1020;x+=54){cut(g,()=>{g.beginPath();g.moveTo(x,402);g.lineTo(x,350);g.lineTo(x+14,340);g.lineTo(x+28,350);g.lineTo(x+28,402);g.closePath()},SHEET,2.2,1)}
 cut(g,()=>{g.beginPath();g.rect(-60,366,1080,9)},'#E4DAC6',2,0)
 if(D.props.rainbow>0){g.save();g.globalAlpha=D.props.rainbow;g.lineWidth=11;g.lineCap='round';['#D4503C','#F2C230','#9AD1A0','#6FB1D8','#B6A6E8'].forEach((col,i)=>{g.strokeStyle=col;g.beginPath();g.arc(480,420,280-i*11,PI*1.05,PI*1.95);g.stroke()});g.strokeStyle=INK;g.lineWidth=2.2;g.beginPath();g.arc(480,420,286,PI*1.05,PI*1.95);g.stroke();g.beginPath();g.arc(480,420,226,PI*1.05,PI*1.95);g.stroke();g.restore()}}
function bgFarm(g,t){skyBase(g,t);hills(g,['#DCE3C8','#C6D3AE'],290);
 /* windmill */
 g.save();g.translate(780,312);cut(g,()=>{g.beginPath();g.moveTo(-24,100);g.lineTo(-14,-10);g.lineTo(14,-10);g.lineTo(24,100);g.closePath()},'#E4DAC6',2.4,1);g.translate(0,-14);g.rotate(t*.9);for(let i=0;i<4;i++){g.rotate(PI/2);cut(g,()=>{g.beginPath();g.rect(2,-7,70,14)},SHEET,2.2,1)}cut(g,()=>{g.beginPath();g.arc(0,0,8,0,TAU)},'#C9962E',2,0);g.restore();
 /* barn */
 g.save();g.translate(140,408);cut(g,()=>{g.beginPath();g.moveTo(-100,0);g.lineTo(-100,-90);g.lineTo(-70,-130);g.lineTo(70,-130);g.lineTo(100,-90);g.lineTo(100,0);g.closePath()},'#C8553D',2.6,1);
 g.strokeStyle=SHEET;g.lineWidth=5;g.beginPath();g.rect(-36,-70,72,70);g.moveTo(-36,-70);g.lineTo(36,0);g.moveTo(36,-70);g.lineTo(-36,0);g.stroke();g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.rect(-36,-70,72,70);g.stroke();g.restore();
 cut(g,()=>{g.beginPath();g.rect(-500,408,1960,300)},'#9DB88A',2.4,1);
 /* crop rows */
 for(let r=0;r<4;r++)for(let i=0;i<22;i++){const x=300+i*28+(r%2)*10,y=446+r*22;g.save();g.translate(x,y);cut(g,()=>{g.beginPath();g.moveTo(-6,0);g.quadraticCurveTo(0,-26,6,0);g.closePath()},'#7C9A72',1.8,0);g.restore()}
 g.fillStyle='#B8956A';for(let r=0;r<4;r++){g.globalAlpha=.4;g.fillRect(280,452+r*22,640,3)}g.globalAlpha=1;
 tree2(g,880,414,1.3,'#7C9A72',5)}
function bgStreet(g,t){skyBase(g,t);hills(g,['#DCE3C8','#C6D3AE'],320);
 cut(g,()=>{g.beginPath();g.rect(-500,420,1960,300)},'#D9D2BE',2.4,1);cut(g,()=>{g.beginPath();g.rect(-500,420,1960,14)},'#C9C1AA',0,0);
 for(let i=0;i<14;i++){g.fillStyle='#B8AE97';g.fillRect(-300+i*130,520,60,5)}
 tree2(g,80,430,1.3,'#9DB88A',1);tree2(g,900,432,1.2,'#B3C79F',7);
 /* Heavyhitter's house */
 const hx=480,open=D.props.door||0;g.save();g.translate(hx,430);
 cut(g,()=>{g.beginPath();g.rect(-210,-230,420,230)},'#F4E3C1',2.8,1);
 cut(g,()=>{g.beginPath();g.moveTo(-240,-228);g.lineTo(0,-330);g.lineTo(240,-228);g.closePath()},'#C8503C',2.8,1);
 for(const wx of[-150,110]){cut(g,()=>{g.beginPath();rrp(g,wx,-170,64,70,4)},'#FFF3C4',2.4,0);g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(wx+32,-170);g.lineTo(wx+32,-100);g.moveTo(wx,-135);g.lineTo(wx+64,-135);g.stroke()}
 cut(g,()=>{g.beginPath();rrp(g,-44,-150,88,150,8)},'#4A4F5C',2.6,0);
 g.save();g.beginPath();rrp(g,-44,-150,88,150,8);g.clip();g.fillStyle='#FFD98A';g.fillRect(-44,-150,88,150);g.restore();
 g.save();g.translate(-44,0);g.scale(1-open*.85,1);cut(g,()=>{g.beginPath();rrp(g,0,-150,88,150,8)},'#B8825A',2.6,0);g.beginPath();g.arc(70,-70,5,0,TAU);g.fillStyle='#F2C230';g.fill();g.stroke();g.restore();
 cut(g,()=>{g.beginPath();rrp(g,-84,-218,168,34,8)},SHEET,2.4,1);g.fillStyle=INK;g.font=`700 24px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('HEAVYHITTER',0,-201);
 g.restore()}
function drawTV(g,t){g.save();g.translate(480,150);
 cut(g,()=>{g.beginPath();rrp(g,-122,-42,244,154,12)},'#4A4F5C',3,1);cut(g,()=>{g.beginPath();rrp(g,-104,-26,208,122,8)},'#DDEBF4',2.4,0);
 g.save();g.beginPath();rrp(g,-104,-26,208,122,8);g.clip();g.fillStyle='#C9D8E6';g.fillRect(-104,-26,208,36);g.fillStyle='#EBD9B5';g.fillRect(-104,58,208,40);
 g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(-104,58);g.lineTo(104,58);g.stroke();
 const ko=D.props.tvKO!=null&&t-D.props.tvKO<3,sw=Math.sin(t*2.2),rx=ko?-30:-44+sw*34,ox=ko?60+Math.min(40,(t-D.props.tvKO)*60):52-sw*26,rot=ko?(t-D.props.tvKO)*6:0;
 g.drawImage(sprite(RAM_POSTER),rx-31,24,62,54);g.save();g.translate(ox,52);g.rotate(rot);g.drawImage(sprite({col:'#6FB1D8',hair:2,hc:'#2A251E',expr:'a',seed:30}),-31,-26,62,54);g.restore();
 g.fillStyle=INK;g.font=`700 13px ${FT}`;g.textAlign='center';g.fillText('ULTRA LEAGUE · LIVE',0,-10);
 if(ko){g.save();g.translate(0,30);g.rotate(-.12);g.fillStyle=ACC;g.strokeStyle=SHEET;g.lineWidth=5;g.font=`700 44px ${FT}`;g.strokeText('KO!',0,0);g.fillText('KO!',0,0);g.restore()}
 g.globalAlpha=.08;g.fillStyle=INK;for(let y=-26;y<96;y+=4)g.fillRect(-104,y,208,1.4);g.restore();
 cut(g,()=>{g.beginPath();g.rect(-70,112,140,16)},'#B8825A',2.4,1);g.restore()}
function bgInterior(g,t){const LV=D.props.living;g.fillStyle='#EBDFC6';g.fillRect(-500,-300,1960,1140);
 g.strokeStyle='#D9CBAA';g.lineWidth=14;for(let x=-480;x<1460;x+=62){g.beginPath();g.moveTo(x,-300);g.lineTo(x,380);g.stroke()}
 g.save();g.translate(250,120);cut(g,()=>{g.beginPath();rrp(g,-90,-70,180,150,6)},D.weather.dark>.5?'#8B96AA':'#CFE3F2',2.8,1);
 if(D.weather.dark>.5){g.strokeStyle='#5F7690';g.lineWidth=2;for(let i=0;i<14;i++){const x=-80+((i*37+t*260)%160),y=-60+((i*53+t*420)%130);g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y+11);g.stroke()}}
 g.strokeStyle=INK;g.lineWidth=2.6;g.beginPath();g.moveTo(0,-70);g.lineTo(0,80);g.moveTo(-90,5);g.lineTo(90,5);g.stroke();
 cut(g,()=>{g.beginPath();g.moveTo(-100,-80);g.lineTo(-62,-80);g.quadraticCurveTo(-48,0,-62,92);g.lineTo(-100,92);g.closePath()},'#E58B7B',2.4,1);cut(g,()=>{g.beginPath();g.moveTo(100,-80);g.lineTo(62,-80);g.quadraticCurveTo(48,0,62,92);g.lineTo(100,92);g.closePath()},'#E58B7B',2.4,1);g.restore();
 if(!LV){for(const[fx,fy]of[[520,110],[640,100],[760,120]]){cut(g,()=>{g.beginPath();rrp(g,fx-34,fy-34,68,68,4)},SHEET,2.4,1);glove(g,fx,fy+2,14,.3,fx<600?'#D4503C':fx<700?'#3D6FB5':'#F2C230')}
  cut(g,()=>{g.beginPath();rrp(g,380,150,60,28,4)},'#F2C230',2.4,1);g.fillStyle=INK;g.font=`700 18px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('No.1 Dad',410,164)}
 cut(g,()=>{g.beginPath();g.rect(-500,380,1960,400)},'#C9A36E',2.8,1);g.strokeStyle='#A9844E';g.lineWidth=2;for(let y=420;y<640;y+=44){g.beginPath();g.moveTo(-500,y);g.lineTo(1460,y);g.stroke()}for(let x=-480;x<1460;x+=150){for(let y=380;y<640;y+=88){g.beginPath();g.moveTo(x+((y/44)%2)*75,y);g.lineTo(x+((y/44)%2)*75,y+44);g.stroke()}}
 g.save();g.translate(480,490);g.scale(1,.28);cut(g,()=>{g.beginPath();g.arc(0,0,LV?380:260,0,TAU)},'#E58B7B',2.6,0);g.strokeStyle=SHEET;g.lineWidth=7;g.beginPath();g.arc(0,0,LV?330:210,0,TAU);g.stroke();g.restore();
 if(LV){drawTV(g,t)}else{
  cut(g,()=>{g.beginPath();rrp(g,-20,300,250,100,16)},'#9AB6A0',2.8,1);cut(g,()=>{g.beginPath();rrp(g,-4,330,218,66,10)},'#B2CBB7',2.4,0);
  cut(g,()=>{g.beginPath();rrp(g,660,360,200,26,6)},'#B8825A',2.6,1);for(const lx of[676,836]){g.fillStyle='#B8825A';g.fillRect(lx,380,12,52);g.strokeRect(lx,380,12,52)}
  cut(g,()=>{g.beginPath();g.ellipse(720,356,24,7,0,0,TAU)},SHEET,2,0);cut(g,()=>{g.beginPath();g.ellipse(800,356,24,7,0,0,TAU)},SHEET,2,0);
  const dop=D.props.door||0;g.save();g.translate(800,380);cut(g,()=>{g.beginPath();g.rect(-6,-190,120,190)},'#FFD98A',2.8,0);if(dop<1){g.save();g.scale(1-dop,1);cut(g,()=>{g.beginPath();g.rect(-6,-190,120,190)},'#B8825A',2.8,0);g.restore()}g.restore()}}
/* ----- scene renderer ----- */
function drawScene(){const g=c;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=PAPER;g.fillRect(0,0,vw,vh);
 const sc=Math.min(vw/960,vh/540)*(vw<vh*.9?1.6:1),cm=D.cam,sx=(Math.random()-.5)*cm.shake,sy=(Math.random()-.5)*cm.shake;
 g.save();g.translate(vw/2,vh/2);g.scale(sc*cm.z,sc*cm.z);g.translate(-(480+cm.x)+sx,-(270+cm.y)+sy);
 D.bg&&D.bg(g,D.t);
 const list=D.actors.filter(a=>a.vis).sort((a,b)=>a.y-b.y);for(const a of list)person(g,a);
 for(const e of D.emotes){const a=e.a,k=Math.min(1,e.t*7),pop=k<1?1.25*k:1+.06*Math.sin(e.t*8),by=a.y-52*a.s-40-Math.sin(e.t*5)*3,al=e.t>e.l-.25?(e.l-e.t)*4:1;g.save();g.globalAlpha=al;g.translate(a.x+14*a.s*(a.face||1)*.3,by);g.scale(pop,pop);cut(g,()=>{g.beginPath();g.ellipse(0,0,24,20,0,0,TAU)},SHEET,2.6,1);cut(g,()=>{g.beginPath();g.moveTo(-6,16);g.lineTo(0,29);g.lineTo(7,17);g.closePath()},SHEET,2.4,0);g.fillStyle=e.s==='♥'||e.s==='!'?ACC:INK;g.font=`700 30px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(e.s,0,1);g.restore()}
 drawFx(g,D.fx);
 if(D.props.after)D.props.after(g,D.t);
 g.restore();
 if(D.flash>0){g.fillStyle=`rgba(255,255,255,${D.flash})`;g.fillRect(0,0,vw,vh)}
 /* letterbox bars (paper strips with inked edge) */
 const bh=Math.min(vh*.09,64)*D.bars;g.fillStyle=INK;g.fillRect(0,0,vw,bh);g.fillRect(0,vh-bh,vw,bh);
 const vg=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.4,vw/2,vh/2,Math.max(vw,vh)*.75);vg.addColorStop(0,'#2a251e00');vg.addColorStop(1,'#2a251e33');g.fillStyle=vg;g.fillRect(0,0,vw,vh)}
/* ----- dialogue ----- */
const dlg=$('#dlg'),dtxt=$('#dtxt'),dname=$('#dname'),dport=$('#dport'),dpc=dport.getContext('2d'),dnext=$('#dnext'),dch=$('#dch');
let typing=null;
function portrait(a){if(!a){dport.style.display='none';return}dport.style.display='block';dpc.setTransform(1,0,0,1,0,0);dpc.clearRect(0,0,156,156);dpc.translate(78,92);dpc.scale(1.15,1.15);const lk=a.look,sp=sprite(lk);dpc.drawImage(sp,-FOX*.8,-FOY*.8-6,FW*.8,FH*.8)}
function say(a,text,expr,who){return new Promise(res=>{if(D.skip)return res();
 if(a&&expr)express(a,expr);focus(a?clamp(a.x-480,-300,300)*.8:0,D.camY||64,1.06);
 dlg.classList.add('on');dch.innerHTML='';const nm=who||(a?a.id:'');dname.textContent=nm;dname.style.display=nm?'block':'none';dtxt.classList.toggle('nar',!a);portrait(a);
 dtxt.textContent='';dnext.style.display='none';let i=0,done=false;const tm=a?.1:.1;
 const fin=()=>{done=true;clearInterval(typing);dtxt.textContent=text;dnext.style.display='block';D.waitTap=()=>{D.waitTap=null;dlg.classList.remove('on');dlg.removeEventListener('pointerdown',tap);res()}};
 const tap=()=>{if(!done)fin();else D.waitTap&&D.waitTap()};
 dlg.addEventListener('pointerdown',tap);
 typing=setInterval(()=>{if(D.skip){clearInterval(typing);dlg.classList.remove('on');dlg.removeEventListener('pointerdown',tap);D.waitTap=null;return res()}
  i+=1;dtxt.textContent=text.slice(0,i);if(a&&i%2===0){sfx('talk');a.talk=.12}if(i>=text.length)fin()},28)})}
function choose(a,opts){return new Promise(res=>{if(D.skip)return res(0);dlg.classList.add('on');dname.textContent=a?a.id:'';dname.style.display=a?'block':'none';portrait(a);dtxt.classList.remove('nar');dtxt.textContent='…';dnext.style.display='none';dch.innerHTML='';
 opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o;b.onclick=e=>{e.stopPropagation();dch.innerHTML='';dlg.classList.remove('on');sfx('pop');res(i)};dch.appendChild(b)})})}
/* skip */
$('#skip').onclick=()=>{D.skip=true;D.waitTap&&D.waitTap();dlg.classList.remove('on')};
/* ===================== LEVEL 1 : cutscene then the walk to the city ===================== */
function prepL1(){app.classList.add('cut');app.classList.remove('playing');D.skip=false;G.mode='cut';screen('#load',false);sceneStart(bgBackyard,{rainbow:0})}
async function level1Cutscene(){
 banner('The Paper Quest');await wait(2.4);
 D.props.cface=1;
 const kid=actor('Little Catcher',KID_LOOK,-100,440,1.0,1);
 await wait(.5);
 sparkle(D.fx,150,95,10,'#F7E9B6');
 await say(null,'Long ago, in a quiet little village made of paper…');
 await go(kid,320,440,110);
 kid.face=1;await wait(.4);
 emote(kid,'!',1.2);await say(kid,'Wow… look at that sky! The clouds are moving so fast today.','h','Little Catcher');
 D.weather.dark=.9;D.weather.sun=0;sfx('thunder');flash(.9);
 for(let i=0;i<4;i++)fxp(D.fx,{k:'bolt',x:rnd(250,700),y:-10,r:i*5,h:330,l:.35});
 D.weather.rain=1;express(kid,'o');shake(14);hop(kid,320);emote(kid,'!',1.4);
 await say(kid,'Whoa! Did you see that?! A cumulonimbus! …Probably.','o','Little Catcher');
 await wait(.2);
 D.props.bt0=D.t;D.props.after=(g,t)=>{/* dream bubble: a tiny weather map */
  const k=D.actors[0],bs=Math.min(1,(t-D.props.bt0)*2.4),pulse=(bs<1?(1-Math.pow(1-bs,3))*1.12:1)+Math.sin(t*3)*.02;g.save();g.translate(k.x+80,k.y-250);g.scale(pulse,pulse);cut(g,()=>{g.beginPath();g.ellipse(70,-40,130,86,0,0,TAU)},SHEET,2.6,1);
  for(const[bx,by,br]of[[-10,40,10],[-30,66,6]])cut(g,()=>{g.beginPath();g.arc(bx,by,br,0,TAU)},SHEET,2,0);
  g.save();g.translate(70,-40);g.fillStyle='#F7E9B6';g.beginPath();g.arc(-50,-20,20,0,TAU);g.fill();g.stroke();g.save();g.translate(10+Math.sin(t*1.5)*8,-18);g.scale(.45,.45);cut(g,()=>cloudShape(g,1),'#E4E8EF',3,0);g.restore();
  g.strokeStyle=INK;g.lineWidth=2.6;g.beginPath();g.moveTo(-30,22);g.quadraticCurveTo(10,-6,50,22);g.stroke();if(Math.sin(t*7)>-.2){g.strokeStyle='#E0A800';g.lineWidth=3.4;g.beginPath();g.moveTo(10,10);g.lineTo(0,26);g.lineTo(12,26);g.lineTo(4,40);g.stroke()}
  g.fillStyle=ACC;g.font=`700 28px ${FT}`;g.textAlign='center';g.fillText('L',-70,40);g.fillStyle='#3D6FB5';g.fillText('H',72,-46);
  g.fillStyle=INK;g.font=`700 16px ${FT}`;g.fillText('rain by noon!',20,58);g.restore();g.restore()};
 sfx('ding');sparkle(D.fx,k0x(kid)+90,kid.y-290,12);
 await say(kid,'One day I\'ll read the weather like other people read books. I\'ll tell everyone what the sky is thinking!','h','Little Catcher');
 D.weather.rain=0;D.weather.dark=.1;D.weather.sun=1;D.props.rainbow=1;flash(.7);sfx('tada');hop(kid,320);spin(kid,.8);emote(kid,'♪',1.6);
 burst(D.fx,kid.x,kid.y-60,60,CONF,300);express(kid,'h');
 banner('A METEOROLOGIST!');
 await say(kid,'I\'m going to be a METEOROLOGIST!','h','Little Catcher');
 D.props.after=null;
 await wait(.5);
 flash(.8);sparkle(D.fx,kid.x,kid.y-60,24,'#F2C230');sfx('whoosh');await wait(.7);
 await wipe(async()=>{sceneStart(bgFarm,{sunRise:1});D.weather.dark=0},D.skip?null:'Twenty years later…');
 const cat=actor('Catcher',CATCHER_LOOK,-100,450,2.0,1);
 await go(cat,380,450,130);await wait(.3);emote(cat,'♪',1.3);
 await say(cat,'Another quiet morning on the farm. Cows fed, crops watered.','n','Catcher');
 D.weather.sun=1;focus(60,-60,1.1);cat.face=1;
 await say(cat,'But I never forgot the dream. Every day, I still check the sky.','h','Catcher');
 D.weather.dark=.55;D.props.bt0=D.t;D.props.after=(g,t)=>{const k=D.actors[0],bs=Math.min(1,(t-D.props.bt0)*2.5),sz=bs<1?(1-Math.pow(1-bs,3))*1.1:1;g.save();g.translate(k.x+120,k.y-230);g.scale(sz,sz);cut(g,()=>{g.beginPath();g.arc(0,0,46,0,TAU)},SHEET,3,1);g.strokeStyle=INK;g.lineWidth=2;for(let i=0;i<9;i++){const an=PI*(1+i/8);g.beginPath();g.moveTo(Math.cos(an)*34,Math.sin(an)*34);g.lineTo(Math.cos(an)*42,Math.sin(an)*42);g.stroke()}g.fillStyle='#D4503C';g.font=`700 14px ${FT}`;g.textAlign='center';g.fillText('RAIN',0,-8);g.fillText('FAIR',-24,22);g.fillStyle=INK;g.fillText('mb',22,22);const an=PI*(1.1+.8*(1-Math.min(1,D.weather.dark/.9)))+Math.sin(t*12)*.04;g.lineWidth=3.4;g.beginPath();g.moveTo(0,10);g.lineTo(Math.cos(an)*34,10+Math.sin(an)*34);g.stroke();g.beginPath();g.arc(0,10,4,0,TAU);g.fillStyle=INK;g.fill();g.restore()};
 await say(cat,'Pressure\'s dropping… clouds from the west. Rain by noon, I\'d bet my hat.','n','Catcher');
 D.weather.dark=.9;sparkle(D.fx,cat.x,cat.y-100,10);sfx('ding');emote(cat,'!',1.2);
 await say(cat,'And Heavyhitter invited me over today! Time to head down to the city.','h','Catcher');
 D.props.after=null;await go(cat,1200,450,230);
 app.classList.remove('cut')}
function k0x(a){return a.x}
/* ----- the world (farm -> city -> Heavyhitter's house) ----- */
let WW=3700,WH=1500,GOAL={x:3420,y:600,w:140,h:80};
const WLD={cols:[],trees:[],npcs:[],ground:null,p:null,cam:{x:0,y:0,z:1},hurtT:0,regen:0,greeted:0,lastAct:0,doorNear:false,fx:[],stepT:0,hint:true};
function addRect(x,y,w,h){WLD.cols.push({x,y,w,h})}
function building(g,b){const{x,y,w,h}=b;cut(g,()=>{g.beginPath();g.rect(x,y,w,h)},b.fill,2.6,1);
 cut(g,()=>{g.beginPath();g.moveTo(x-10,y+14);g.lineTo(x+w/2,y-46-(b.tall||0));g.lineTo(x+w+10,y+14);g.closePath()},b.roof,2.6,1);
 const cols=Math.max(2,Math.floor(w/70)),rows=Math.max(1,Math.floor((h-60)/70));
 for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){const wx=x+14+i*(w-28)/cols+6,wy=y+26+r*70,ww=(w-28)/cols-14;cut(g,()=>{g.beginPath();rrp(g,wx,wy,ww,48,4)},R(b.sd+r*7+i)>.55?'#FFF3C4':'#DFE8EE',2.2,0);g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(wx+ww/2,wy);g.lineTo(wx+ww/2,wy+48);g.stroke()}
 const dx=x+w/2-20;cut(g,()=>{g.beginPath();rrp(g,dx,y+h-56,40,56,5)},'#8B5A3C',2.4,0);
 /* awning */
 g.save();for(let i=0;i<5;i++){g.fillStyle=i%2?SHEET:b.roof;g.beginPath();g.rect(dx-24+i*18.4,y+h-70,18.4,16);g.fill()}g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(dx-24,y+h-70,92,16);g.restore();
 if(b.sign){cut(g,()=>{g.beginPath();rrp(g,x+w/2-b.sign.length*7-10,y+h-96,b.sign.length*14+20,24,6)},SHEET,2,1);g.fillStyle=INK;g.font=`700 17px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(b.sign,x+w/2,y+h-84)}}
function buildGround(){const s=COARSE?.7:1,k=document.createElement('canvas');k.width=Math.round(WW*s);k.height=Math.round(WH*s);const g=k.getContext('2d');g.scale(s,s);g.lineJoin=g.lineCap='round';
 g.fillStyle='#EDE6D4';g.fillRect(0,0,WW,WH);
 /* paper grass patches */
 const patch=(x,y,w,h,col,sd)=>cut(g,()=>blobPath(g,1,sd),col,0,0);
 g.fillStyle='#DDE3C8';g.beginPath();g.rect(0,0,1500,WH);g.fill();
 g.save();for(let i=0;i<260;i++){const x=R(i*3.7)*WW,y=R(i*5.1)*WH;g.globalAlpha=x<1500?.5:.22;g.strokeStyle='#7C9A72';g.lineWidth=1.8;g.beginPath();g.moveTo(x-4,y);g.lineTo(x-6,y-8);g.moveTo(x,y);g.lineTo(x,y-11);g.moveTo(x+4,y);g.lineTo(x+6,y-8);g.stroke()}g.restore();
 /* farm field */
 cut(g,()=>{g.beginPath();rrp(g,120,180,520,440,14)},'#C9B28A',2.8,1);
 for(let r=0;r<9;r++){const y=214+r*46;g.strokeStyle='#A58C62';g.lineWidth=3;g.beginPath();g.moveTo(144,y+22);g.lineTo(616,y+22);g.stroke();for(let i=0;i<14;i++){const x=150+i*34,yy=y+22;g.save();g.translate(x,yy);cut(g,()=>{g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(-2,-16,0,-26);g.quadraticCurveTo(2,-16,8,0);g.closePath()},'#7C9A72',1.8,0);g.restore()}}

 /* fences */
 const fence=(x1,y1,x2,y2)=>{const n=Math.round(Math.hypot(x2-x1,y2-y1)/34);for(let i=0;i<=n;i++){const x=lerp(x1,x2,i/n),y=lerp(y1,y2,i/n);cut(g,()=>{g.beginPath();g.rect(x-5,y-26,10,30)},SHEET,2,1)}g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(x1,y1-16);g.lineTo(x2,y2-16);g.stroke();g.strokeStyle='#E4DAC6';g.lineWidth=2.6;g.stroke()};
 fence(90,150,680,150);fence(90,640,680,640);fence(90,150,90,640);addRect(80,140,610,20);addRect(80,630,610,20);addRect(80,140,20,510);
 /* barn + farmhouse */
 const barn=(x,y)=>{cut(g,()=>{g.beginPath();g.moveTo(x,y+150);g.lineTo(x,y+50);g.lineTo(x+40,y);g.lineTo(x+200,y);g.lineTo(x+240,y+50);g.lineTo(x+240,y+150);g.closePath()},'#C8553D',2.8,1);g.strokeStyle=SHEET;g.lineWidth=6;g.beginPath();g.rect(x+80,y+60,80,90);g.moveTo(x+80,y+60);g.lineTo(x+160,y+150);g.moveTo(x+160,y+60);g.lineTo(x+80,y+150);g.stroke();g.strokeStyle=INK;g.lineWidth=2.6;g.beginPath();g.rect(x+80,y+60,80,90);g.stroke()};
 barn(790,220);addRect(790,220,240,150);
 building(g,{x:260,y:820,w:240,h:180,fill:'#F4E3C1',roof:'#C8503C',sd:3,sign:''});addRect(250,800,260,215);
 /* windmill base (static) */
 cut(g,()=>{g.beginPath();g.moveTo(1160,560);g.lineTo(1190,300);g.lineTo(1250,300);g.lineTo(1280,560);g.closePath()},'#E4DAC6',2.8,1);g.save();g.translate(1220,300);for(let i=0;i<4;i++){g.rotate(PI/2);cut(g,()=>{g.beginPath();g.rect(4,-9,100,18)},SHEET,2.4,1)}cut(g,()=>{g.beginPath();g.arc(0,0,11,0,TAU)},'#C9962E',2.2,0);g.restore();addRect(1160,480,120,80);
 /* hay bales */
 for(const[hx,hy]of[[900,520],[960,560],[420,730]]){cut(g,()=>{g.beginPath();g.ellipse(hx,hy,30,22,0,0,TAU)},'#E7D26B',2.4,1);g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(hx-22,hy-8);g.lineTo(hx+22,hy+8);g.stroke();WLD.cols.push({cx:hx,cy:hy,r:26})}
 /* road */
 const road=[[1180,660,420,120,'#DCD2B8'],[1600,600,2000,240,'#CFC8B5']];
 cut(g,()=>{g.beginPath();g.moveTo(1180,680);g.quadraticCurveTo(1500,700,1600,660);g.lineTo(1600,780);g.quadraticCurveTo(1500,800,1180,780);g.closePath()},'#DCD2B8',2.6,0);
 cut(g,()=>{g.beginPath();g.rect(1596,600,2010,240)},'#CFC8B5',2.8,1);
 /* sidewalks */
 cut(g,()=>{g.beginPath();g.rect(1596,540,2010,60)},'#E7E0CC',2.4,0);cut(g,()=>{g.beginPath();g.rect(1596,840,2010,60)},'#E7E0CC',2.4,0);
 g.strokeStyle='#E9E3D0';g.lineWidth=5;g.setLineDash([32,26]);g.beginPath();g.moveTo(1600,720);g.lineTo(3600,720);g.stroke();g.setLineDash([]);g.strokeStyle=INK;g.lineWidth=1.4;g.globalAlpha=.35;g.beginPath();g.moveTo(1600,720);g.lineTo(3600,720);g.stroke();g.globalAlpha=1;
 for(const cx of[2260,2940]){g.fillStyle='#FBF8F0';for(let i=0;i<7;i++){g.fillRect(cx+i*18,606,10,228)}g.strokeStyle=INK;g.lineWidth=1.4;g.globalAlpha=.4;g.strokeRect(cx-2,606,128,228);g.globalAlpha=1}
 /* city buildings north + south */
 const pal=['#F4E3C1','#E7D9C4','#DDE6DA','#E8D5D5','#D9E1EC'],rf=['#C8503C','#4A4F5C','#C9962E','#6E7F9A','#7C9A72'],signs=['BAKERY','CAFE','BOOKS','HARDWARE','MARKET','FLORIST','BARBER','TOYS','DINER'];
 let x=1680,i=0;const north=[];while(x<3000){const w=150+((i*37)%70);north.push({x,y:300,w,h:200,fill:pal[i%5],roof:rf[(i*2)%5],sd:i*11,sign:signs[i%9],tall:(i%3)*14});x+=w+30;i++}
 let sx=1700;i=3;const south=[];while(sx<3300){const w=150+((i*29)%60);south.push({x:sx,y:960,w,h:210,fill:pal[(i+2)%5],roof:rf[(i*3)%5],sd:i*17,sign:signs[(i+4)%9],tall:(i%2)*16});sx+=w+34;i++}
 for(const b of north){building(g,b);addRect(b.x-8,b.y-30,b.w+16,b.h+30)}for(const b of south){building(g,b);addRect(b.x-8,b.y-30,b.w+16,b.h+30)}
 /* plaza fountain */
 g.save();g.translate(2600,430);cut(g,()=>{g.beginPath();g.ellipse(0,0,64,40,0,0,TAU)},'#CFE3F2',2.6,1);cut(g,()=>{g.beginPath();g.ellipse(0,-8,22,14,0,0,TAU)},SHEET,2.2,0);g.strokeStyle='#6FB1D8';g.lineWidth=3;g.beginPath();g.moveTo(0,-14);g.quadraticCurveTo(-14,-46,-26,-12);g.moveTo(0,-14);g.quadraticCurveTo(14,-46,26,-12);g.stroke();g.restore();WLD.cols.push({cx:2600,cy:430,r:56});
 /* lamp posts + benches */
 for(let lx=1700;lx<3560;lx+=240){for(const ly of[560,880]){g.save();g.translate(lx,ly);g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(0,-52);g.stroke();cut(g,()=>{g.beginPath();g.arc(0,-60,10,0,TAU)},'#FFF3C4',2.2,0);g.restore();WLD.cols.push({cx:lx,cy:ly-6,r:7})}}
 /* trees */
 WLD.trees=[];for(let t=0;t<64;t++){const x=R(t*9.1)*3600+50,y=R(t*6.3)*1350+60;if(x>1500&&y>260&&y<1250&&x<3350)continue;if(x>100&&x<700&&y>120&&y<660)continue;if(y>600&&y<820&&x>1100)continue;if(x>230&&x<540&&y>780&&y<1030)continue;if(x>770&&x<1050&&y>200&&y<400)continue;if(x>1140&&x<1300&&y>280&&y<600)continue;WLD.trees.push({x,y,s:.8+R(t)*.7,col:pick(['#9DB88A','#7C9A72','#B3C79F']),sd:t,pine:t%3===0})}
 WLD.trees.sort((a,b)=>a.y-b.y);for(const t of WLD.trees){const u=1;drawTree(g,{pine:t.pine,s:t.s*.8,ph:0,sw:0,col:t.col,sd:t.sd},t.x,t.y,u,0,0);WLD.cols.push({cx:t.x,cy:t.y-8,r:16*t.s})}
 /* Heavyhitter's house */
 const hh={x:3260,y:300,w:300,h:240,fill:'#F4E3C1',roof:'#C8503C',sd:99,sign:'',tall:20};building(g,hh);
 cut(g,()=>{g.beginPath();rrp(g,3360-60,GOAL.y-130,120,28,8)},SHEET,2.4,1);g.fillStyle=INK;g.font=`700 22px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('HEAVYHITTER',3360,GOAL.y-116);
 addRect(3240,250,340,350-5);
 /* world edge border (paper tear) */
 g.strokeStyle=INK;g.lineWidth=6;g.strokeRect(0,0,WW,WH);
 /* path of dirt footprints / arrows hint along road */
 g.fillStyle=INK;g.globalAlpha=.25;for(let a=0;a<14;a++){const x=1250+a*150,y=720;g.beginPath();g.moveTo(x,y-10);g.lineTo(x+22,y);g.lineTo(x,y+10);g.closePath();g.fill()}g.globalAlpha=1;
 sketchWorld(g,k);return k}
function sketchWorld(g,k){/* faint diagonal hatching over the whole sheet so it reads as pencil on paper */
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=.05;g.strokeStyle=INK;g.lineWidth=1;const W=k.width,H=k.height;g.beginPath();for(let d=-H;d<W;d+=7){g.moveTo(d,0);g.lineTo(d+H,H)}g.stroke();g.restore()}
const wmm=$('#mini'),mmc=wmm.getContext('2d');
function newNpc(x,y,lane){const lk=randLook(),r=Math.random(),mood=r<.2?'a':r<.5?'h':'n';lk.expr=mood;
 return{x,y,look:lk,s:1.25,face:1,walk:true,ph:Math.random()*6,mood,base:mood,spd:rnd(34,66),lane,dir:Math.random()<.5?1:-1,pause:0,r:22,sq:0,hit:0,say:0,happyT:0,id:'npc'}}
function staticNpc(look,x,y,face,s=1.3,id='npc'){const n={x,y,look:Object.assign({},look),s,face,walk:false,ph:Math.random()*6,mood:'n',base:'n',spd:0,lane:null,static:true,r:26,sq:0,hit:0,say:0,happyT:0,id};WLD.cols.push({cx:x,cy:y,r:30});return n}
function buildHouse(){const s=COARSE?.8:1,k=document.createElement('canvas');k.width=Math.round(WW*s);k.height=Math.round(WH*s);const g=k.getContext('2d');g.scale(s,s);g.lineJoin=g.lineCap='round';
 g.fillStyle='#C9A36E';g.fillRect(0,0,WW,WH);g.strokeStyle='#A9844E';g.lineWidth=2;for(let y=205,r=0;y<WH;y+=46,r++){g.beginPath();g.moveTo(0,y);g.lineTo(WW,y);g.stroke();for(let x=(r%2)*80;x<WW;x+=160){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+46);g.stroke()}}
 g.fillStyle='#EBDFC6';g.fillRect(0,0,WW,205);g.strokeStyle='#D9CBAA';g.lineWidth=14;for(let x=10;x<WW;x+=62){g.beginPath();g.moveTo(x,0);g.lineTo(x,196);g.stroke()}
 cut(g,()=>{g.beginPath();g.rect(-10,192,WW+20,16)},'#B8825A',2.6,1);
 /* dividing wall with a doorway */
 for(const[y0,y1]of[[205,440],[565,WH]])cut(g,()=>{g.beginPath();g.rect(1040,y0,40,y1-y0)},'#EBDFC6',2.8,1);
 g.strokeStyle=INK;g.lineWidth=2.4;g.setLineDash([8,7]);g.beginPath();g.moveTo(1060,444);g.lineTo(1060,562);g.stroke();g.setLineDash([]);
 /* living room: window, rug, couch, TV, table */
 g.save();g.translate(250,100);cut(g,()=>{g.beginPath();rrp(g,-80,-70,160,130,6)},'#8B96AA',2.8,1);g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(0,-70);g.lineTo(0,60);g.moveTo(-80,-5);g.lineTo(80,-5);g.stroke();g.restore();
 g.save();g.translate(520,520);g.scale(1,.38);cut(g,()=>{g.beginPath();g.arc(0,0,360,0,TAU)},'#E58B7B',2.6,0);g.strokeStyle=SHEET;g.lineWidth=8;g.beginPath();g.arc(0,0,300,0,TAU);g.stroke();g.restore();
 cut(g,()=>{g.beginPath();rrp(g,120,170,360,130,18)},'#9AB6A0',2.8,1);cut(g,()=>{g.beginPath();rrp(g,138,214,324,76,12)},'#B2CBB7',2.4,0);WLD.cols.push({x:110,y:205,w:380,h:100});
 g.save();g.translate(780,60);g.scale(.7,.7);cut(g,()=>{g.beginPath();rrp(g,-122,-42,244,154,12)},'#4A4F5C',3,1);cut(g,()=>{g.beginPath();rrp(g,-104,-26,208,122,8)},'#DDEBF4',2.4,0);g.drawImage(sprite(RAM_POSTER),-62,10,124,108);g.restore();
 cut(g,()=>{g.beginPath();rrp(g,380,430,360,80,14)},'#B8825A',2.8,1);WLD.cols.push({x:380,y:430,w:360,h:80});
 for(const bx of[430,520,610,700]){cut(g,()=>{g.beginPath();g.ellipse(bx,455,26,8,0,0,TAU)},SHEET,2,0);cut(g,()=>{g.beginPath();g.ellipse(bx,454,19,5,0,0,TAU)},'#F1E4BD',1.4,0)}
 /* Puncher's room */
 cut(g,()=>{g.beginPath();rrp(g,1130,215,250,160,14)},'#9AB6D4',2.8,1);cut(g,()=>{g.beginPath();rrp(g,1130,215,250,48,14)},SHEET,2.6,0);cut(g,()=>{g.beginPath();rrp(g,1146,225,70,30,10)},'#F7F3EA',2.2,0);WLD.cols.push({x:1130,y:205,w:250,h:175});
 cut(g,()=>{g.beginPath();rrp(g,1780,205,190,90,8)},'#B8825A',2.8,1);WLD.cols.push({x:1780,y:205,w:190,h:90});
 g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(1880,200);g.lineTo(1880,300);g.stroke();cut(g,()=>{g.beginPath();rrp(g,1858,300,44,100,16)},'#D4503C',2.8,1);WLD.cols.push({cx:1880,cy:360,r:32});
 for(const[gx,gc]of[[1450,'#D4503C'],[1500,'#3D6FB5']])glove(g,gx,80,13,.25,gc);
 cut(g,()=>{g.beginPath();rrp(g,1415,110,130,12,4)},'#B8825A',2.2,1);
 cut(g,()=>{g.beginPath();rrp(g,1300,540,200,30,10)},'#E4DAC6',2,0);
 /* the poster */
 g.save();g.translate(1600,0);cut(g,()=>{g.beginPath();g.rect(-95,12,190,182)},SHEET,3,1);g.fillStyle='#D9C7F2';g.fillRect(-85,22,170,162);g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(-85,22,170,162);
 g.drawImage(sprite(RAM_POSTER),-80,38,160,140);g.fillStyle=INK;g.font=`700 17px ${FT}`;g.textAlign='center';g.fillText('ULTRA LEAGUE',0,44);g.fillStyle=ACC;g.font=`700 20px ${FT}`;g.fillText('No.1 RAMMER',0,182);
 g.fillStyle='rgba(212,80,60,.45)';for(const tx of[-92,92]){g.save();g.translate(tx,16);g.rotate(tx<0?-.6:.6);g.fillRect(-14,-5,28,10);g.restore()}g.restore();
 g.strokeStyle=INK;g.lineWidth=6;g.strokeRect(0,0,WW,WH);
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=.05;g.beginPath();for(let d=-k.height;d<k.width;d+=7){g.moveTo(d,0);g.lineTo(d+k.height,k.height)}g.stroke();g.restore();
 WLD.cols.push({x:0,y:0,w:WW,h:205},{x:1040,y:205,w:40,h:235},{x:1040,y:565,w:40,h:WH-565});return k}
function initWorld(opt){WLD.cols=[];WLD.fx=[];WLD.npcs=[];WLD.greeted=0;WLD.map=opt.map;WLD.zoomT=1;WLD.camT=null;
 if(opt.map==='house'){WW=2000;WH=800;WLD.ground=buildHouse();
  WLD.npcs.push(staticNpc(HH_LOOK,230,330,1,1.3,'Heavyhitter'),staticNpc(CATCHER_LOOK,360,340,1,1.3,'Catcher'),staticNpc(VAL_LOOK,720,350,-1,1.25,'Valkyrie'));for(const n of WLD.npcs)n.look.expr='h'}
 else{WW=3700;WH=1500;WLD.ground=buildGround();
 const lanes=[{kind:'h',y:570,x0:1640,x1:3200},{kind:'h',y:870,x0:1640,x1:3200},{kind:'h',y:720,x0:1650,x1:3250},{kind:'v',x:2290,y0:600,y1:840},{kind:'v',x:2970,y0:600,y1:840},{kind:'h',y:740,x0:1180,x1:1600}];
 for(let i=0;i<20;i++){const L=lanes[i%lanes.length];const p=newNpc(0,0,L);if(L.kind==='h'){p.x=rnd(L.x0,L.x1);p.y=L.y+rnd(-6,6)}else{p.x=L.x+rnd(-8,8);p.y=rnd(L.y0,L.y1)}WLD.npcs.push(p)}
 for(const[fx,fy]of[[740,700],[560,760]]){const p=newNpc(fx,fy,{kind:'h',y:fy,x0:fx-90,x1:fx+90});WLD.npcs.push(p)}}
 const who=opt.who==='Puncher'?PUNCH_LOOK:CATCHER_LOOK,hpm=opt.who==='Puncher'?10990:8000;
 const p={x:1000,y:560,look:Object.assign({},who),s:1.3,face:1,walk:false,ph:0,hp:hpm,max:hpm,lag:hpm,r:24,vx:0,vy:0,sq:0,inv:0,fl:0,id:opt.who};p.look.expr='n';
 WLD.p=p}
function setObj(t){WLD.obj=t;$('#info').innerHTML=t+'<small id="dist"></small>'}
function startWorld(x,y,opt={}){opt=Object.assign({map:'town',who:'Catcher',goal:{x:3420,y:600,w:140,h:80},obj:"Go to Heavyhitter's house",label:'Knock',onGoal:null,hint:COARSE?'Left stick to walk · right stick to wave':'WASD / arrows to walk · Space to wave'},opt);
 G.busy=false;G.mode='play';app.classList.add('playing');app.classList.remove('cut');screen('#load',false);MMBASE=null;GOAL=opt.goal;initWorld(opt);
 const p=WLD.p;p.x=x;p.y=y;WLD.cam.x=x;WLD.cam.y=y;WLD.hurtT=0;WLD.onGoal=opt.onGoal;WLD.label=opt.label;setObj(opt.obj);$('#mini').style.display=opt.map==='house'?'none':'';
 toast(opt.hint,3500)}
function colResolve(p){for(const k of WLD.cols){if(k.r!==undefined){const dx=p.x-k.cx,dy=p.y-k.cy,d=Math.hypot(dx,dy),m=p.r+k.r;if(d<m){const u=d||1;p.x=k.cx+dx/u*m;p.y=k.cy+dy/u*m}}
 else{const cx=clamp(p.x,k.x,k.x+k.w),cy=clamp(p.y,k.y,k.y+k.h),dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy);if(d<p.r){if(d>.001){p.x=cx+dx/d*p.r;p.y=cy+dy/d*p.r}else{const l=p.x-k.x,r=k.x+k.w-p.x,t=p.y-k.y,b=k.y+k.h-p.y,m=Math.min(l,r,t,b);if(m===l)p.x=k.x-p.r;else if(m===r)p.x=k.x+k.w+p.r;else if(m===t)p.y=k.y-p.r;else p.y=k.y+k.h+p.r}}}}
 p.x=clamp(p.x,30,WW-30);p.y=clamp(p.y,70,WH-30)}
function interact(ang){const p=WLD.p;if(!p||G.mode!=='play'||G.busy)return;const t=performance.now();if(t-WLD.lastAct<350)return;WLD.lastAct=t;
 if(WLD.doorNear){WLD.onGoal&&WLD.onGoal();return}
 /* wave: friendly people nearby turn happy */
 p.look.expr='h';p.wave=.7;sfx('hi');fxp(WLD.fx,{k:'ring',x:p.x,y:p.y-30,l:.5,r:120,col:'#F2C230'});let any=0;
 for(const n of WLD.npcs){if(Math.hypot(n.x-p.x,n.y-p.y)<130&&!n.greeted){any++;n.greeted=true;n.say=1;if(n.base==='a'){fxp(WLD.fx,{k:'text',x:n.x,y:n.y-100,vy:-20,l:1.1,s:'Hmph.',sz:20});n.happyT=0}else{n.look.expr='h';n.happyT=4;WLD.greeted++;fxp(WLD.fx,{k:'text',x:n.x,y:n.y-100,vy:-20,l:1.2,s:pick(['Hi there!','Morning!','Hello!','Nice day!']),sz:22,col:'#D4503C'});sparkle(WLD.fx,n.x,n.y-50,6)}n.sq=.1}}
 if(!any)fxp(WLD.fx,{k:'text',x:p.x,y:p.y-100,vy:-20,l:1,s:'Hello!',sz:22,col:'#D4503C'});setTimeout(()=>{if(WLD.p&&!G.busy)WLD.p.look.expr='n'},700)}
async function enterHouse(){if(G.busy)return;G.busy=true;sfx('knock');shake0=8;$('#act').classList.remove('on');await sleepMs(900);
 setSave({level:2});app.classList.remove('playing');await wipe(async()=>prepL2());G.busy=false;await level2()}
let shake0=0;
function updateWorld(dt){const p=WLD.p,cam=WLD.cam;if(!p)return;
 p.ph+=dt;p.fl-=dt;p.inv-=dt;p.lag=lerp(p.lag,p.hp,Math.min(1,dt*2.5));
 let ix=mvS.v.x,iy=mvS.v.y;if(keys.has('a')||keys.has('arrowleft'))ix-=1;if(keys.has('d')||keys.has('arrowright'))ix+=1;if(keys.has('w')||keys.has('arrowup'))iy-=1;if(keys.has('s')||keys.has('arrowdown'))iy+=1;
 const l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l}if(l<.12){ix=0;iy=0}if(G.busy){ix=0;iy=0}
 const spd=215*(WLD.hurtT>0?.55:1);p.vx=lerp(p.vx,ix*spd,Math.min(1,dt*10));p.vy=lerp(p.vy,iy*spd,Math.min(1,dt*10));p.x+=p.vx*dt;p.y+=p.vy*dt;
 p.walk=Math.hypot(p.vx,p.vy)>25;if(p.walk){p.ph+=dt*Math.hypot(p.vx,p.vy)/150*.35;if(Math.abs(p.vx)>20)p.face=p.vx>0?1:-1;WLD.stepT-=dt;if(WLD.stepT<=0){WLD.stepT=.28;sfx('step',.6);fxp(WLD.fx,{k:'dot',x:p.x-p.face*8,y:p.y,vx:rnd(-8,8),vy:-12,l:.45,r:4,col:'#B8AE97'})}}
 if(p.wave>0)p.wave-=dt;
 colResolve(p);WLD.hurtT=Math.max(0,WLD.hurtT-dt);
 /* npcs */
 for(const n of WLD.npcs){n.ph+=dt;n.sq*=Math.pow(.003,dt);if(n.static){if(n.happyT>0){n.happyT-=dt;if(n.happyT<=0)n.look.expr='h'}continue}if(n.happyT>0){n.happyT-=dt;if(n.happyT<=0)n.look.expr=n.base}
  if(n.pause>0){n.pause-=dt;n.walk=false;continue}n.walk=true;const L=n.lane;
  if(L.kind==='h'){n.x+=n.dir*n.spd*dt;if(n.x<L.x0){n.x=L.x0;n.dir=1}if(n.x>L.x1){n.x=L.x1;n.dir=-1}n.face=n.dir}
  else{n.y+=n.dir*n.spd*dt;if(n.y<L.y0){n.y=L.y0;n.dir=1}if(n.y>L.y1){n.y=L.y1;n.dir=-1}}
  if(Math.random()<dt*.15){n.pause=rnd(.8,2.6)}
  /* push the player / shove */
  const dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy);if(d<p.r+n.r){const u=d||1;p.x+=dx/u*(p.r+n.r-d)*.6;p.y+=dy/u*(p.r+n.r-d)*.6;
   if(n.base==='a'&&p.inv<=0&&G.mode==='play'&&!G.busy){p.inv=1.1;p.hp=Math.max(1,p.hp-300);p.fl=.12;WLD.hurtT=.8;sfx('hurt');$('#vig').classList.remove('on');void $('#vig').offsetWidth;$('#vig').classList.add('on');
    fxp(WLD.fx,{k:'text',x:p.x,y:p.y-100,vy:-20,l:1,s:'-300',sz:26,col:'#D4503C'});fxp(WLD.fx,{k:'text',x:n.x,y:n.y-100,vy:-20,l:1,s:'Watch it!',sz:22});p.vx=dx/(d||1)*260;p.vy=dy/(d||1)*260;n.sq=.12;burst(WLD.fx,p.x,p.y-40,6,['#D4503C','#F2C230'],160)}}}
 /* heal slowly when not hit */
 if(WLD.hurtT<=0&&p.hp<p.max)p.hp=Math.min(p.max,p.hp+160*dt);
 colResolve(p);
 /* goal */
 const gx=GOAL.x,gy=GOAL.y,near=Math.abs(p.x-gx)<GOAL.w/2+40&&p.y>gy-30&&p.y<gy+GOAL.h+40;WLD.doorNear=near&&!G.busy;if(WLD.doorNear)$('#act').textContent=WLD.label;$('#act').classList.toggle('on',WLD.doorNear);
 const dist=Math.max(0,Math.round((Math.hypot(gx-p.x,gy-p.y))/10));const de=$('#dist');if(de)de.textContent=`${dist} m away · greeted ${WLD.greeted}`;
 /* camera */
 const z=clamp(Math.min(vw,vh)/640,.7,1.3)*(WLD.zoomT||1);WLD.cam.z=lerp(WLD.cam.z||z,z,.1);const tx=WLD.camT?WLD.camT.x:p.x+p.vx*.25,ty=WLD.camT?WLD.camT.y:p.y+p.vy*.25-20;cam.x=lerp(cam.x,tx,Math.min(1,dt*5));cam.y=lerp(cam.y,ty,Math.min(1,dt*5));
 const hw=vw/2/WLD.cam.z,hh2=vh/2/WLD.cam.z;cam.x=WW>2*hw?clamp(cam.x,hw,WW-hw):WW/2;cam.y=WH>2*hh2?clamp(cam.y,hh2,WH-hh2):WH/2;
 stepFx(WLD.fx,dt);
 /* ambient leaves */
 if(Math.random()<dt*2)fxp(WLD.fx,{k:'leaf',x:cam.x+rnd(-vw/2,vw/2)/cam.z,y:cam.y-vh/2/cam.z-20,vx:rnd(-30,10),vy:rnd(30,60),l:7,r:6,col:pick(['#C8D2B2','#A9BC95','#E3C98A']),rot:rnd(0,TAU),vr:rnd(-2,2)})}
function drawWorld(){const g=c,cam=WLD.cam,z=cam.z||1;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=PAPER;g.fillRect(0,0,vw,vh);
 g.save();g.translate(vw/2,vh/2);g.scale(z,z);g.translate(-cam.x,-cam.y);
 g.imageSmoothingEnabled=true;g.drawImage(WLD.ground,0,0,WW,WH);
 /* goal marker */
 const t=G.t;g.save();g.translate(GOAL.x,GOAL.y+20);g.globalAlpha=.55+.25*Math.sin(t*4);g.setLineDash([10,8]);g.lineDashOffset=-t*30;g.strokeStyle=ACC;g.lineWidth=4;g.beginPath();g.ellipse(0,20,GOAL.w/2,28,0,0,TAU);g.stroke();g.restore();
 const list=[...WLD.npcs,WLD.p].sort((a,b)=>a.y-b.y),vl=cam.x-vw/2/z-80,vr=cam.x+vw/2/z+80,vt=cam.y-vh/2/z-120,vb=cam.y+vh/2/z+80;
 for(const a of list){if(a.x<vl||a.x>vr||a.y<vt||a.y>vb)continue;if(a===WLD.p&&a.fl>0){g.save();g.globalAlpha=.55}person(g,{x:a.x,y:a.y,look:a.look,s:a.s,face:a.face,walk:a.walk,ph:a.ph,sq:a.sq,hop:0},1);if(a===WLD.p&&a.fl>0)g.restore();
  if(a===WLD.p){hb(g,a.x,a.y-100,84,13,a.hp/a.max,a.hp/a.max>.3?'#5A9E6F':ACC,a.lag/a.max);g.font=`700 20px ${F}`;g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=4;g.strokeStyle=SHEET;g.fillStyle=INK;g.strokeText(String(Math.ceil(a.hp)),a.x,a.y-106);g.fillText(String(Math.ceil(a.hp)),a.x,a.y-106)}
  else if(a.base==='a'){g.font=`700 22px ${FT}`;g.textAlign='center';g.fillStyle=ACC;g.fillText('!',a.x,a.y-84)}}
 drawFx(g,WLD.fx);
 g.restore();
 /* off-screen goal arrow */
 const sx=(GOAL.x-cam.x)*z+vw/2,sy=(GOAL.y-cam.y)*z+vh/2,m=46;if(sx<m||sx>vw-m||sy<m||sy>vh-m){const ang=Math.atan2(sy-vh/2,sx-vw/2),ex=clamp(vw/2+Math.cos(ang)*vw,m,vw-m),ey=clamp(vh/2+Math.sin(ang)*vh,m+50,vh-m-30);
  g.save();g.translate(ex,ey);g.rotate(Math.atan2(sy-ey,sx-ex));cut(g,()=>{g.beginPath();g.moveTo(22,0);g.lineTo(-10,-16);g.lineTo(-4,0);g.lineTo(-10,16);g.closePath()},ACC,2.4,1);g.restore()}
 /* soft paper vignette */
 const vg=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.5,vw/2,vh/2,Math.max(vw,vh)*.8);vg.addColorStop(0,'#2a251e00');vg.addColorStop(1,'#2a251e26');g.fillStyle=vg;g.fillRect(0,0,vw,vh);
 drawMini()}
/* health bar (same look as the original game) */
function hb(g,x,y,w,h,f,col,lag){g.fillStyle=SHEET;g.strokeStyle=INK;g.lineWidth=2;g.beginPath();rrp(g,x-w/2,y,w,h,h/2);g.fill();g.stroke();
 if(lag>f){g.globalAlpha=.4;g.fillStyle=ACC;g.beginPath();rrp(g,x-w/2+2,y+2,Math.max(h-4,(w-4)*lag),h-4,(h-4)/2);g.fill();g.globalAlpha=1}
 if(f>0){g.fillStyle=col;g.beginPath();rrp(g,x-w/2+2,y+2,Math.max(h-4,(w-4)*f),h-4,(h-4)/2);g.fill();g.globalAlpha=.35;g.fillStyle='#fff';g.fillRect(x-w/2+5,y+3,Math.max(0,(w-10)*f),2);g.globalAlpha=1}}
let MMBASE=null;
function drawMini(){const g=mmc,W=264,H=198,sx=W/WW,sy=H/WH;if(!MMBASE){MMBASE=document.createElement('canvas');MMBASE.width=W;MMBASE.height=H;const b=MMBASE.getContext('2d');b.drawImage(WLD.ground,0,0,W,H);b.fillStyle='rgba(251,248,240,.5)';b.fillRect(0,0,W,H);b.strokeStyle=INK;b.lineWidth=2;b.strokeRect(0,0,W,H)}
 g.drawImage(MMBASE,0,0);const p=WLD.p;g.fillStyle=ACC;g.beginPath();g.arc(GOAL.x*sx,GOAL.y*sy,6+Math.sin(G.t*5)*1.5,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=2;g.stroke();
 g.fillStyle='#2A251E55';for(const n of WLD.npcs){g.fillRect(n.x*sx-1.5,n.y*sy-1.5,3,3)}
 g.fillStyle='#F2C230';g.beginPath();g.arc(p.x*sx,p.y*sy,6,0,TAU);g.fill();g.stroke()}
/* ===================== LEVEL 2 : Heavyhitter's house ===================== */
function toCut(){app.classList.remove('playing');app.classList.add('cut');screen('#load',false);G.mode='cut';D.skip=false}
function prepL2(){toCut();sceneStart(bgStreet,{door:0});D.camY=100;D.weather.dark=.55;D.weather.sun=.3;D.weather.rain=.25}
function saladDraw(g,k,sc=1){g.save();g.translate(k.x+66*(k.face||1),k.y-46);g.scale(sc,sc);cut(g,()=>{g.beginPath();g.ellipse(0,0,30,11,0,0,TAU)},'#E4DAC6',2.4,1);for(const[lx,ly,lr,lc]of[[-14,-6,10,'#7C9A72'],[0,-12,12,'#9AD1A0'],[14,-6,10,'#7C9A72'],[-4,-4,8,'#B3D6A0']])cut(g,()=>{g.beginPath();g.arc(lx,ly,lr,0,TAU)},lc,1.8,0);cut(g,()=>{g.beginPath();g.arc(6,-10,4.5,0,TAU)},ACC,1.6,0);g.restore()}
/* the walk back to the farm for the salad, then back to Heavyhitter's door */
async function tripSalad(){let res;const pr=new Promise(r=>res=r);await wipe(async()=>{
 startWorld(3420,700,{map:'town',who:'Catcher',goal:{x:380,y:1030,w:140,h:80},obj:'Fetch the salad from your farm',label:'Grab salad',hint:'The salad is on your kitchen table, back at the farm!',
  onGoal:()=>{if(G.busy)return;G.busy=true;sfx('ding');$('#act').classList.remove('on');sparkle(WLD.fx,WLD.p.x,WLD.p.y-60,18);burst(WLD.fx,WLD.p.x,WLD.p.y-80,24,['#7C9A72','#9AD1A0','#D4503C'],220);WLD.p.look.expr='h';banner('Got the salad!');
   setTimeout(()=>{G.busy=false;WLD.p.look.expr='n';GOAL={x:3420,y:600,w:140,h:80};WLD.label='Knock';setObj('Bring the salad back to Heavyhitter\'s');WLD.salad=1;
    WLD.onGoal=()=>{if(G.busy)return;G.busy=true;sfx('knock');$('#act').classList.remove('on');setTimeout(res,900)}},1600)}});});await pr}
async function houseWalk(){let res;const pr=new Promise(r=>res=r);await wipe(async()=>{D.on=false;D.props.after=null;startWorld(520,600,{map:'house',who:'Puncher',goal:{x:1600,y:235,w:240,h:60},obj:'Head to your room',label:'Look',hint:COARSE?'You are Puncher now · left stick to walk':'You are Puncher now · WASD to walk',onGoal:()=>{if(G.busy)return;G.busy=true;$('#act').classList.remove('on');res()}})});await pr}
async function stareAtPoster(){const P=WLD.p;WLD.zoomT=1.55;WLD.camT={x:1600,y:210};P.look.expr='p';await sleepMs(1100);
 await say(null,'Puncher\'s room: gloves on a shelf, a dented punching bag, and one enormous poster.');
 await say(P,'…Rammer. The best Ultra League player in the whole city.','p','Puncher');
 await say(P,'Every class, every fighter, and nobody has ever beaten him.','p','Puncher');
 P.look.expr='a';sfx('ding');sparkle(WLD.fx,1600,120,26);burst(WLD.fx,1600,180,40,CONF,300);
 await say(P,'Someday, I\'m going to knock you right off that poster.','a','Puncher');
 banner('To be continued…');await sleepMs(2600);
 setSave({level:2,done:true});G.mode='end';app.classList.remove('playing');$('#endsub').textContent='Level 2 cleared. More of the Paper Quest is on its way…';screen('#endcard',true)}
function dinnerTable(g,t){const e=D.props.eaten||0,bx=D.props.bowlX||[];
 cut(g,()=>{g.beginPath();rrp(g,70,450,830,24,8)},'#B8825A',2.8,1);cut(g,()=>{g.beginPath();g.rect(70,474,830,14)},'#9C6B43',2.4,0);
 for(const x of bx){cut(g,()=>{g.beginPath();g.ellipse(x,461,36,10,0,0,TAU)},SHEET,2.2,0);const r=30*(1-.92*e);if(r>3){g.fillStyle='#F1E4BD';g.beginPath();g.ellipse(x,459,r,Math.max(2,r*.28),0,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=1.4;g.stroke()}
  if(e<.85){g.save();g.globalAlpha=.45*(1-e);g.strokeStyle=INK;g.lineWidth=2;for(let i=-1;i<=1;i++){g.beginPath();const sx=x+i*12;g.moveTo(sx,448);g.bezierCurveTo(sx-7,438+Math.sin(t*3+i)*3,sx+7,430,sx,420+Math.sin(t*2+i)*3);g.stroke()}g.restore()}}
 const sx=D.props.saladX||500;cut(g,()=>{g.beginPath();g.ellipse(sx,463,46,12,0,0,TAU)},'#E4DAC6',2.4,1);if(e<.9)for(const[lx,ly,lr,lc]of[[-22,-8,13,'#7C9A72'],[0,-14,15,'#9AD1A0'],[22,-8,13,'#7C9A72'],[-8,-6,11,'#B3D6A0'],[10,-6,10,'#7C9A72']])cut(g,()=>{g.beginPath();g.arc(sx+lx*(1-e*.6),458+ly*(1-e),lr*(1-e*.7),0,TAU)},lc,1.8,0)}
async function level2(){
 const cat=actor('Catcher',CATCHER_LOOK,-90,458,2.0,1);cat.look.expr='n';
 await wait(.4);await go(cat,230,458,170);
 await say(null,'The house of Heavyhitter, just as he described it: loud sign, louder doorbell.');
 cat.face=1;await go(cat,300,458,120);
 await say(cat,'Here goes… knock knock.','n','Catcher');
 sfx('knock');shake(8);fxp(D.fx,{k:'text',x:500,y:230,vy:-10,l:1.4,s:'KNOCK KNOCK',sz:38});hop(cat,120);emote(cat,'?',1.2);
 await wait(1.3);
 const hh=actor('Heavyhitter',HH_LOOK,520,438,2.4,-1);hh.vis=false;
 sfx('door');hh.vis=true;hh.look.expr='h';
 for(let i=0;i<=10;i++){D.props.door=i/10;await wait(.04)}
 hop(hh,200);emote(hh,'♥',1.5);sparkle(D.fx,hh.x,hh.y-130,12);
 await say(hh,'CATCHER! You old weather-watcher! Get in here!','h','Heavyhitter');
 await wipe(async()=>{sceneStart(bgInterior,{door:0});D.camY=100;D.weather.dark=.75;D.weather.rain=0});
 const H2=actor('Heavyhitter',HH_LOOK,230,452,2.4,1);H2.look.expr='h';
 const C2=actor('Catcher',CATCHER_LOOK,860,458,2.0,-1);C2.look.expr='n';
 await go(C2,520,458,200);C2.face=-1;
 const c1=await choose(C2,['Heavyhitter! It\'s been way too long.','Nice place. Loudest sign on the street.','(Wave silently and smile)']);
 express(C2,'h');
 if(c1===0)await say(C2,'Heavyhitter! It\'s been way too long!','h','Catcher');
 else if(c1===1)await say(C2,'Nice place! Still the loudest sign on the street.','h','Catcher');
 else{hop(C2,200);sfx('hi');sparkle(D.fx,C2.x,C2.y-120,8)}
 sparkle(D.fx,H2.x,H2.y-170,12);sfx('ding');
 await say(H2,c1===1?'Ha! Somebody has to!':'Too long! Sit, sit! Tea? Thunder? Whatever it is you drink.','h','Heavyhitter');
 await say(H2,'Listen, I\'ve got big news. My boy Puncher is coming over soon.','n','Heavyhitter');
 const c2=await choose(C2,['Little Puncher? Already?','How is he doing?']);
 express(C2,'o');
 await say(C2,c2===0?'Little Puncher? He was a toddler yesterday!':'How is he doing these days?','o','Catcher');
 await say(H2,'He recently graduated! Top of the class… well, top of the boxing class.','h','Heavyhitter');hop(H2,200);burst(D.fx,H2.x,H2.y-120,22,CONF,200);sfx('tada');
 express(C2,'h');await say(C2,'Graduated! Heavyhitter, that\'s wonderful. You must be bursting with pride.','h','Catcher');
 await say(H2,'Bursting? I\'ve been sobbing into the curtains since Tuesday.','h','Heavyhitter');
 await wait(.3);
 D.weather.dark=.95;sfx('thunder');flash(.9);for(let i=0;i<2;i++)fxp(D.fx,{k:'bolt',x:rnd(180,320),y:-80,r:i*9,h:220,l:.3});
 await wait(.9);
 await say(H2,'Speak of the thunder… that must be him.','n','Heavyhitter');
 sfx('knock');emote(H2,'?',1);await wait(.8);
 sfx('door');shake(24);D.props.door=1;flash(.35);
 const pun=actor('Puncher',PUNCH_LOOK,1040,456,2.0,-1);pun.look.expr='h';
 sfx('dash');for(let i=0;i<10;i++)fxp(D.fx,{k:'speed',x:950+i*20,y:380+rnd(-40,50),vx:-900,l:.45,r:rnd(40,90)});
 emote(pun,'!',1.2);go(pun,745,456,800);await wait(.7);pun.sq=.2;dustPuff(pun.x,pun.y);shake(10);
 focus(60,-10,1.12);burst(D.fx,720,300,36,CONF,320);sfx('tada');
 await say(pun,'Dad! I\'m home! Sorry I\'m late, the bus was… loud.','h','Puncher');
 C2.face=1;express(C2,'h');hop(C2,180);
 await say(C2,'Puncher! Look at you.','h','Catcher');
 pun.face=-1;sparkle(D.fx,pun.x,pun.y-120,14);pun.sq=.15;hop(pun,160);
 await say(pun,'Uncle Catcher! It\'s an honor to see you again, sir.','h','Puncher');
 await say(H2,'Tonight we eat porridge by the TV, like a proper family. Catcher, you\'re staying.','h','Heavyhitter');
 await say(C2,'Then let me cover the food! A fresh farm salad, my treat.','h','Catcher');
 express(C2,'o');emote(C2,'!',1.4);hop(C2,200);
 await say(C2,'…Oh no. The salad is still on my kitchen table, back at the farm.','o','Catcher');
 await say(H2,'HA! Then it\'s a walk for you, old friend. Valkyrie will be home by the time you\'re back.','h','Heavyhitter');
 await say(pun,'I\'ll keep the porridge warm, Uncle!','h','Puncher');
 banner('Fetch the salad');await wait(1.6);
 /* ---- gameplay: fetch the salad ---- */
 await tripSalad();
 /* ---- Valkyrie at the door ---- */
 await wipe(async()=>{toCut();sceneStart(bgStreet,{door:0});D.camY=100;D.weather.dark=.6;D.weather.sun=.2;D.weather.rain=.2});
 const c3=actor('Catcher',CATCHER_LOOK,-90,458,2.0,1);c3.look.expr='n';
 D.props.after=(g)=>saladDraw(g,c3);
 await wait(.3);await go(c3,300,458,190);
 await say(c3,'Phew… got the salad. Here goes.','h','Catcher');
 sfx('knock');shake(6);fxp(D.fx,{k:'text',x:500,y:230,vy:-10,l:1.3,s:'KNOCK KNOCK',sz:36});await wait(1.2);
 const val=actor('Valkyrie',VAL_LOOK,520,438,2.0,-1);val.vis=false;sfx('door');val.vis=true;val.look.expr='h';
 for(let i=0;i<=10;i++){D.props.door=i/10;await wait(.04)}
 hop(val,180);sparkle(D.fx,val.x,val.y-120,12);
 await say(val,'Oh! You must be Catcher! Heavyhitter never stops talking about you.','h','Valkyrie');
 const g1=await choose(c3,['Hello, Valkyrie! It\'s a pleasure to meet you.','Evening! I brought a salad. I hope that\'s okay.','(Bow politely)']);
 express(c3,'h');
 await say(c3,['Hello, Valkyrie! It\'s a pleasure to finally meet you.','Evening! I brought a farm salad. I hope that\'s okay.','Good evening, Valkyrie. Thank you for having me.'][g1],'h','Catcher');
 await say(val,['The pleasure is mine! Come in, come in.','A salad? From the farm? Oh, I like you already!','Such manners! Puncher could learn a thing or two.'][g1],'h','Valkyrie');
 const g2=await choose(c3,['So… how is the Ultra League going?','Heavyhitter says you coach. Tell me everything!']);
 await say(c3,g2===0?'So… how is the Ultra League going?':'Heavyhitter says you coach. Tell me everything!','h','Catcher');
 await say(val,'Ha! It\'s the biggest sport in the entire city. Every class competes, from Tanks to Barragers, and the stadium sells out every week.','h','Valkyrie');
 await say(val,'I train a squad of rookies. We\'re in the finals next month! And Rammer is on top of the leaderboard again. That boy is unstoppable.','n','Valkyrie');
 express(c3,'o');emote(c3,'!',1.2);
 await say(c3,'Rammer? Even I have heard of him! No wonder Puncher is such a fan.','o','Catcher');
 await say(val,'Oh, you have no idea. Come in, the porridge is getting cold!','h','Valkyrie');
 D.props.after=null;
 /* ---- dinner by the TV ---- */
 await wipe(async()=>{toCut();sceneStart(bgInterior,{living:1,eaten:0,door:0,bowlX:[215,430,630,810],saladX:500});D.camY=100;D.weather.dark=.7;D.weather.rain=0;D.props.after=dinnerTable});
 const dH=actor('Heavyhitter',HH_LOOK,215,455,2.4,1),dP=actor('Puncher',PUNCH_LOOK,430,455,2.0,1),dC=actor('Catcher',CATCHER_LOOK,630,455,2.0,-1),dV=actor('Valkyrie',VAL_LOOK,810,455,2.0,-1);
 dH.look.expr='h';dP.look.expr='h';dC.look.expr='h';dV.look.expr='h';
 await wait(.5);
 await say(null,'Dinner by the TV: warm porridge, a crunchy farm salad, and the Ultra League highlights.');
 sfx('ding');
 await say(dH,'Salad AND porridge? Catcher, you\'ve outdone yourself!','h','Heavyhitter');
 D.props.tvKO=D.t;sfx('tada');shake(8);flash(.25);
 await say(dH,'Look! Rammer again! He just knocked out three challengers in a row!','h','Heavyhitter');
 express(dP,'o');emote(dP,'!',1.4);
 await say(dP,'…Number one. Again.','o','Puncher');
 await say(dV,'Eat first, Puncher. The TV isn\'t going anywhere.','n','Valkyrie');
 express(dP,'p');
 await say(dC,'Fresh from the farm, and still crunchy. Perfect salad weather today.','h','Catcher');
 await say(dH,'Ha! Perfect porridge weather too!','h','Heavyhitter');
 const eaters=[dH,dP,dC,dV];
 for(let i=1;i<=10;i++){D.props.eaten=i/10;const a=eaters[i%4];a.sq=.09;sfx('pop');await wait(.42)}
 emote(dH,'♪',1.4);
 await say(dV,'Clean bowls all around! Now… bed, young man.','h','Valkyrie');
 express(dP,'p');
 await say(dP,'Yes, Mum. Thanks for dinner, Uncle Catcher.','p','Puncher');
 express(dC,'h');await say(dC,'Sleep well, champ.','h','Catcher');
 banner('Now playing: Puncher');await wait(1.8);
 /* ---- gameplay: Puncher goes to his room ---- */
 await houseWalk();
 await stareAtPoster()}
function dustPuff(x,y){for(let i=0;i<10;i++)fxp(D.fx,{k:'dot',x:x+rnd(-20,20),y,vx:rnd(-90,90),vy:rnd(-60,-10),l:.6,r:rnd(6,12),col:'#B8AE97'})}
/* ===================== menus / flow ===================== */
function renderSlots(){const box=$('#slots');box.innerHTML='';const a=Saves.load();
 a.forEach((s,i)=>{const d=document.createElement('div');d.className='slot';d.tabIndex=0;
  const cvv=document.createElement('canvas');cvv.width=168;cvv.height=140;
  d.appendChild(cvv);
  if(s){d.insertAdjacentHTML('beforeend',`<b>Slot ${i+1}</b><span class="lv">Level ${s.level}${s.done?' · cleared':''}</span><small>${new Date(s.t||Date.now()).toLocaleDateString()}</small><button class="del" aria-label="Delete save">✕</button>`);
   d.querySelector('.del').onclick=e=>{e.stopPropagation();if(confirm('Delete this save?')){const b=Saves.load();b[i]=null;Saves.store(b);renderSlots()}}}
  else d.insertAdjacentHTML('beforeend',`<b>Slot ${i+1}</b><span class="lv">Empty</span><small>Tap for a new game</small>`);
  d.onclick=()=>startSlot(i);d.onkeydown=e=>{if(e.key==='Enter')startSlot(i)};box.appendChild(d);
  const g=cvv.getContext('2d');g.translate(84,112);g.scale(1.1,1.1);const look=s?(s.level>=2?CATCHER_LOOK:KID_LOOK):{col:'#E4DAC6',expr:'n',hair:0,seed:2};g.drawImage(sprite(Object.assign({},look,{expr:s?'h':'n'})),-FOX,-FOY,FW,FH)})}
function openSaves(){G.mode='saves';app.classList.remove('playing','cut');renderSlots();screen('#saves',true);screen('#pausemenu',false);screen('#endcard',false);screen('#load',false);D.on=false;WLD.p=null;MMBASE=null}
async function startSlot(i){slotIdx=i;audio();let s=Saves.load()[i];if(!s){setSave({level:1,created:Date.now()});s=curSave()}
 screen('#saves',false);
 if(s.level>=2){await wipe(async()=>prepL2());await level2()}
 else{await wipe(async()=>prepL1());await level1Cutscene();await wipe(async()=>{D.on=false;screen('#load',false);startWorld(900,720,{onGoal:enterHouse});banner('Level 1 · Down to the City')},null)}}
$('#end-ok').onclick=()=>{screen('#endcard',false);openSaves()};
function pauseGame(){if(G.mode!=='play'||G.busy)return;G.mode='pause';screen('#pausemenu',true)}
$('#pause').onclick=pauseGame;$('#p-res').onclick=()=>{screen('#pausemenu',false);G.mode='play'};
$('#p-quit').onclick=()=>{screen('#pausemenu',false);setSave({});openSaves()};
$('#act').onclick=()=>{interact(null)};
/* ===================== main loop ===================== */
let last=0;
function frame(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;G.t+=dt;
 try{
  if(G.mode==='load')loadFrame(dt);
  else if(G.mode==='cut'){stepScene(dt);drawScene()}
  else if(G.mode==='play'){updateWorld(dt);drawWorld()}
  else if(G.mode==='pause'&&WLD.p){drawWorld()}
  else if(G.mode==='saves'){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,vw,vh)}
 }catch(e){console.error(e)}
 requestAnimationFrame(frame)}
/* ===================== boot ===================== */
(async function boot(){requestAnimationFrame(ts=>{last=ts;frame(ts)});
 const steps=[async()=>{try{await document.fonts.ready}catch(e){}},async()=>{sprite(KID_LOOK);sprite(CATCHER_LOOK)},async()=>{sprite(HH_LOOK);sprite(PUNCH_LOOK);sprite(VAL_LOOK)},async()=>{for(let i=0;i<6;i++)sprite(randLook())}],hints=['Folding the forest…','Cutting out the trees…','Sharpening the pencils…','Gluing the clouds…'];
 for(let i=0;i<steps.length;i++){$('#lhint').textContent=hints[i];await steps[i]();const to=(i+1)/steps.length;const t0=performance.now(),from=LF.prog;await new Promise(r=>{const f=()=>{const u=Math.min(1,(performance.now()-t0)/450);LF.prog=lerp(from,to,u);$('#lfill').style.width=(LF.prog*100)+'%';u<1?requestAnimationFrame(f):r()};f()})}
 $('#lhint').textContent='All cut out!';$('#ltap').style.display='block';
 const go1=()=>{$('#ltap').onclick=null;removeEventListener('keydown',kd);audio();sfx('pop');music(true);openSaves()},kd=e=>{if(e.key==='Enter'||e.key===' ')go1()};
 $('#ltap').onclick=go1;addEventListener('keydown',kd);
 window.__pq={G,D,WLD,startSlot,level1Cutscene,level2,startWorld,openSaves,interact}})();
