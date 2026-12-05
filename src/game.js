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
 if(lw>0){path();g.strokeStyle=SHEET;g.lineWidth=lw+5;g.stroke()}
 path();g.fillStyle=fill;g.fill();if(lw>0&&!/^rgba/.test(fill)){path();g.fillStyle=grain();g.fill()}if(lw>0){path();g.strokeStyle=INK;g.lineWidth=lw;g.stroke()}g.restore()}
/* notebook-paper texture helpers: crosshatch grain, ruled lines + margin, desk doodles */
let GRN=null;function grain(){if(!GRN){const k=document.createElement('canvas');k.width=k.height=6;const q=k.getContext('2d');q.strokeStyle='rgba(42,37,30,.16)';q.lineWidth=.8;q.beginPath();q.moveTo(0,6);q.lineTo(6,0);q.moveTo(-1,1);q.lineTo(1,-1);q.moveTo(5,7);q.lineTo(7,5);q.stroke();q.strokeStyle='rgba(42,37,30,.08)';q.beginPath();q.moveTo(0,0);q.lineTo(6,6);q.stroke();GRN=q.createPattern(k,'repeat')}return GRN}
function ruled(g,W,H,mx,a=.2){g.save();g.strokeStyle='#6FA0D6';g.globalAlpha=a;g.lineWidth=1.6;for(let y=60;y<H;y+=56){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.strokeStyle='#D4503C';g.globalAlpha=a*1.8;g.lineWidth=2.4;g.beginPath();g.moveTo(mx,0);g.lineTo(mx,H);g.stroke();g.restore()}
function doodles(g,W,H,n,x0=0,x1=W,y0=0,y1=H){for(let i=0;i<n;i++){const x=x0+R(i*7.3+1)*(x1-x0),y=y0+R(i*3.9+2)*(y1-y0),k=i%5,a=(R(i*1.7)-.5)*.8;g.save();g.translate(x,y);g.rotate(a);g.lineJoin=g.lineCap='round';g.globalAlpha=.85;
  if(k===0){g.strokeStyle='rgba(130,84,52,.55)';g.lineWidth=4;g.beginPath();g.arc(0,0,15,.3,TAU-.5);g.stroke();g.lineWidth=1.6;g.beginPath();g.arc(0,0,11,0,TAU);g.stroke()}
  else if(k===1){cut(g,()=>{g.beginPath();rrp(g,-14,-8,28,16,4)},'#F2B7C0',1.8,0);g.fillStyle='#fff';g.fillRect(2,-8,12,16);g.strokeStyle=INK;g.lineWidth=1.6;g.strokeRect(2,-8,12,16)}
  else if(k===2){cut(g,()=>{g.beginPath();g.rect(-22,-4,36,8)},'#F2C230',1.8,0);cut(g,()=>{g.beginPath();g.moveTo(14,-4);g.lineTo(23,0);g.lineTo(14,4);g.closePath()},'#F0D7B0',1.6,0);g.fillStyle=INK;g.fillRect(21,-1,2.4,2.4)}
  else if(k===3){cut(g,()=>{g.beginPath();g.rect(-13,-13,26,26)},'#FFE98A',1.8,1);g.strokeStyle='rgba(42,37,30,.5)';g.lineWidth=1.4;for(let q=-5;q<=7;q+=6){g.beginPath();g.moveTo(-8,q);g.lineTo(8,q);g.stroke()}}
  else{g.fillStyle=i%2?'#B58CE8':'#F2C230';g.strokeStyle=INK;g.lineWidth=1.4;g.beginPath();for(let q=0;q<8;q++){const r=q%2?3:9;g.lineTo(Math.cos(q*PI/4-PI/2)*r,Math.sin(q*PI/4-PI/2)*r)}g.closePath();g.fill();g.stroke()}
  g.restore()}}
/* ===================== audio ===================== */
let AC=null,OUT=null,NB=null;const S={mute:false};try{S.mute=localStorage.getItem('pq_mute')==='1'}catch(e){}
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate;NB=AC.createBuffer(1,n,n);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;OUT=AC.createGain();OUT.gain.value=.45;OUT.connect(AC.destination)}catch(e){AC=null}}
addEventListener('pointerdown',audio,{capture:true});addEventListener('keydown',audio,{capture:true});
function tone(f,d,type='sine',v=.3,f2=0,dl=0){if(!AC||S.mute)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(OUT);o.start(t);o.stop(t+d+.02)}
function noise(d,f0,f1,v=.4,dl=0){if(!AC||S.mute)return;const t=AC.currentTime+dl,s=AC.createBufferSource();s.buffer=NB;const fl=AC.createBiquadFilter(),g=AC.createGain();fl.type='lowpass';fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(OUT);s.start(t);s.stop(t+d+.02)}
let MUS=null,mstep=0;const CH=[[261.6,329.6,392],[196,246.9,392],[220,261.6,329.6],[174.6,220,261.6]];
function music(on){clearInterval(MUS);MUS=null;if(!on)return;MUS=setInterval(()=>{if(!AC||S.mute||TRK.cur)return;const ch=CH[(mstep>>3)%4],n=ch[[0,1,2,1,2,1,0,1][mstep&7]];tone(n,.5,'triangle',.045);if((mstep&3)===0)tone(ch[0]/2,.9,'sine',.06);mstep++},300)}
const SL={};
function sfx(k,v=1){if(!AC||S.mute)return;const n=performance.now();if(n-(SL[k]||0)<40)return;SL[k]=n;
 switch(k){case'talk':tone(rnd(300,420),.06,'square',.06*v);break;case'step':noise(.06,700,200,.07*v);break;
 case'knock':tone(110,.12,'triangle',.5);tone(100,.12,'triangle',.5,0,.2);tone(110,.14,'triangle',.5,0,.45);noise(.1,500,100,.25);break;
 case'thunder':noise(1.6,900,60,.7);break;case'pop':tone(520,.12,'sine',.25,880);break;case'ding':tone(880,.3,'sine',.25);tone(1320,.35,'sine',.18,0,.08);break;
 case'whoosh':noise(.45,2400,300,.3);break;case'hurt':tone(200,.18,'sawtooth',.25,80);break;case'hi':tone(660,.09,'triangle',.22);tone(880,.12,'triangle',.22,0,.09);break;
 case'tada':[523,659,784,1046].forEach((f,i)=>tone(f,.28,'triangle',.22,0,i*.1));break;case'dash':noise(.3,3000,400,.5);tone(180,.25,'sawtooth',.2,400);break;
 case'door':tone(150,.3,'sawtooth',.2,70);noise(.2,600,150,.3);break}}
/* recorded music: the lobby theme (road / outside / Training Center) and the battle theme */
const TRK={cur:null,el:{},vol:{lobby:.62,battle:.8}};
function trackEl(k){if(k==='lobby')return null;if(!TRK.el[k]){const a=new Audio(AUD[k]);a.loop=true;a.preload='auto';a.muted=S.mute;TRK.el[k]=a}return TRK.el[k]}
function fadeTo(a,v,done){clearInterval(a._f);a._f=setInterval(()=>{const d=v-a.volume;if(Math.abs(d)<.04){a.volume=v;clearInterval(a._f);done&&done()}else a.volume=clamp(a.volume+Math.sign(d)*.04,0,1)},60)}
function track(k){if(TRK.cur===k)return;const old=TRK.cur;TRK.cur=k;if(old==='lobby'&&window.LM)LM.stop();if(k==='lobby'){window.LM&&LM.start();return}if(old&&TRK.el[old]){const a=TRK.el[old];fadeTo(a,0,()=>{if(TRK.cur!==old)a.pause()})}
 if(k){try{const a=trackEl(k);a.muted=S.mute;if(a.paused){a.currentTime=0;a.volume=0;const pr=a.play();pr&&pr.catch&&pr.catch(()=>{})}fadeTo(a,TRK.vol[k])}catch(e){}}}

/* lobby theme: synthesized live (92 BPM) */
(function(){
const MU = {
    step: 0,
    next: 0,
    mode: "",
    loop: 0,
    bv: null,
    bm: null,
    pv: null,
  },
  mf = (n) => 440 * Math.pow(2, (n - 69) / 12),
  rnd = (a, b) => a + Math.random() * (b - a),
  jit = (ms) => ((Math.random() - 0.5) * ms) / 1e3,
  vv = (v) => v * (0.84 + 0.3 * Math.random());
let MG = null,
  MB = null,
  BUS = null,
  LB = null,
  BB = null,
  IRB = null;
const CH = [
    [48, 51, 55, 58, 62],
    [53, 56, 60, 63, 67],
    [50, 53, 56, 60],
    [55, 59, 65, 63],
    [56, 60, 63, 67, 70],
    [58, 62, 67, 68],
    [51, 55, 58, 62, 65],
    [55, 59, 65, 68],
  ],
  ROOT = [36, 41, 38, 43, 44, 46, 39, 43],
  PROG = [
    [0, 0],
    [1, 1],
    [2, 3],
    [0, 0],
    [4, 4],
    [5, 5],
    [6, 2],
    [7, 7],
  ],
  LRIFF = [
    [
      [0, 0, 1],
      [2, 0, 0.4],
      [3, 12, 0.7],
      [6, 0, 0.9],
      [7, 7, 0.5],
      [10, 0, 0.9],
      [12, 5, 0.7],
      [14, 10, 0.5],
    ],
    [
      [0, 0, 1],
      [3, 0, 0.5],
      [5, 12, 0.6],
      [6, 10, 0.5],
      [8, 7, 0.8],
      [10, 0, 0.9],
      [13, 0, 0.4],
      [14, 12, 0.6],
    ],
    [
      [0, 0, 1],
      [2, 7, 0.4],
      [4, 0, 0.8],
      [7, 12, 0.6],
      [9, 10, 0.5],
      [10, 7, 0.8],
      [12, 0, 0.9],
      [15, 0, 0.4],
    ],
  ],
  RC = {
    0: [0.55, 0.9],
    3: [0.22, 0.6],
    6: [0.28, 0.7],
    10: [0.32, 0.7],
    13: [0.22, 0.55],
  },
  MEL = [
    [
      [3, 79, 2],
      [6, 77, 2],
      [8, 75, 3],
      [12, 74, 3],
    ],
    [
      [3, 80, 2],
      [6, 79, 2],
      [8, 77, 3],
      [12, 75, 4],
    ],
    [
      [0, 77, 3],
      [3, 75, 2],
      [6, 74, 2],
      [8, 71, 3],
      [12, 74, 2],
      [14, 77, 2],
    ],
    [
      [0, 75, 4],
      [6, 72, 2],
      [8, 74, 3],
      [12, 72, 4],
    ],
    [
      [3, 79, 2],
      [6, 82, 3],
      [10, 79, 2],
      [12, 75, 4],
    ],
    [
      [0, 77, 3],
      [4, 74, 2],
      [6, 77, 2],
      [8, 79, 3],
      [12, 77, 4],
    ],
    [
      [0, 82, 3],
      [3, 79, 3],
      [6, 77, 2],
      [8, 77, 3],
      [12, 74, 4],
    ],
    [
      [0, 80, 2],
      [2, 77, 2],
      [4, 75, 3],
      [8, 74, 2],
      [10, 71, 2],
      [12, 68, 4],
    ],
  ],
  DOR = [0, 2, 3, 5, 7, 9, 10];

function mkBus(wet, dly, dtime) {
  const bi = AC.createGain(),
    dry = AC.createGain(),
    fade = AC.createGain(),
    comp = AC.createDynamicsCompressor();
  ((fade.gain.value = 0),
    (comp.threshold.value = -22),
    (comp.knee.value = 14),
    (comp.ratio.value = 3.2),
    (comp.attack.value = 0.008),
    (comp.release.value = 0.22),
    fade.connect(comp),
    comp.connect(OUT),
    bi.connect(fade),
    dry.connect(fade));
  const cv = AC.createConvolver();
  cv.buffer = IRB;
  const rg = AC.createGain();
  ((rg.gain.value = wet), bi.connect(rg), rg.connect(cv), cv.connect(fade));
  const dl = AC.createDelay(1.5);
  dl.delayTime.value = dtime;
  const fb = AC.createGain();
  fb.gain.value = 0.33;
  const lp = AC.createBiquadFilter();
  ((lp.type = "lowpass"), (lp.frequency.value = 2400));
  const ds = AC.createGain();
  return (
    (ds.gain.value = dly),
    bi.connect(ds),
    ds.connect(dl),
    dl.connect(lp),
    lp.connect(fb),
    fb.connect(dl),
    lp.connect(fade),
    { in: bi, dry: dry, fade: fade }
  );
}
function pnr(node, pan, out) {
  if (pan && AC.createStereoPanner) {
    const p = AC.createStereoPanner();
    ((p.pan.value = pan), node.connect(p), p.connect(out));
  } else node.connect(out);
}
function tone(t, f, dur, v, type, att, o) {
  o = o || {};
  const os = AC.createOscillator(),
    g = AC.createGain();
  if (
    (o.wave ? os.setPeriodicWave(o.wave) : (os.type = type),
    os.frequency.setValueAtTime(o.from || f, t),
    o.from &&
      os.frequency.exponentialRampToValueAtTime(f, t + (o.slide || 0.05)),
    o.det && (os.detune.value = o.det),
    g.gain.setValueAtTime(0, t),
    g.gain.linearRampToValueAtTime(v, t + att),
    g.gain.exponentialRampToValueAtTime(8e-4, t + dur),
    o.vib)
  ) {
    const l = AC.createOscillator(),
      lg = AC.createGain();
    ((l.frequency.value = o.vibr || 5.3),
      lg.gain.setValueAtTime(0, t),
      lg.gain.setValueAtTime(0, t + (o.vd || 0.12)),
      lg.gain.linearRampToValueAtTime(f * o.vib, t + (o.vd || 0.12) + 0.3),
      l.connect(lg),
      lg.connect(os.frequency),
      l.start(t),
      l.stop(t + dur + 0.05));
  }
  let n = os;
  if (o.lp) {
    const fl = AC.createBiquadFilter();
    ((fl.type = "lowpass"),
      (fl.Q.value = o.q || 0.8),
      fl.frequency.setValueAtTime(o.lp[0], t),
      fl.frequency.exponentialRampToValueAtTime(
        o.lp[1],
        t + (o.lpt || 0.6 * dur),
      ),
      os.connect(fl),
      (n = fl));
  }
  (n.connect(g),
    pnr(g, o.pan, o.dry ? BUS.dry : BUS.in),
    os.start(t),
    os.stop(t + dur + 0.05));
}
function noise(t, dur, type, f, q, v, o) {
  o = o || {};
  const s = AC.createBufferSource(),
    fl = AC.createBiquadFilter(),
    g = AC.createGain();
  ((s.buffer = NB),
    (s.loop = !0),
    (fl.type = type),
    (fl.frequency.value = f),
    (fl.Q.value = q || 1),
    g.gain.setValueAtTime(v, t),
    g.gain.exponentialRampToValueAtTime(8e-4, t + dur),
    s.connect(fl),
    fl.connect(g),
    pnr(g, o.pan, o.dry ? BUS.dry : BUS.in),
    s.start(t, 0.6 * Math.random()),
    s.stop(t + dur + 0.03));
}
function kick(t, v) {
  const o = AC.createOscillator(),
    g = AC.createGain();
  (o.frequency.setValueAtTime(rnd(125, 145), t),
    o.frequency.exponentialRampToValueAtTime(rnd(42, 50), t + 0.11),
    g.gain.setValueAtTime(0.26 * v, t),
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24),
    o.connect(g),
    g.connect(BUS.dry),
    o.start(t),
    o.stop(t + 0.27),
    noise(t, 0.02, "highpass", 2500, 0.7, 0.04 * v, { dry: 1 }));
}
function snare(t, v, pan) {
  (noise(t, rnd(0.1, 0.14), "bandpass", rnd(1700, 2100), 0.8, 0.09 * v, {
    pan: pan,
  }),
    noise(t, 0.07, "highpass", 5200, 0.7, 0.035 * v, { pan: pan }),
    tone(t, rnd(175, 195), 0.09, 0.05 * v, "triangle", 0.002, { pan: pan }));
}
function pad(t, notes, dur, v) {
  const fl = AC.createBiquadFilter(),
    og = AC.createGain();
  ((fl.type = "lowpass"),
    (fl.Q.value = 0.7),
    fl.frequency.setValueAtTime(520, t),
    fl.frequency.linearRampToValueAtTime(1500, t + 0.6 * dur),
    fl.frequency.linearRampToValueAtTime(700, t + dur),
    og.gain.setValueAtTime(0, t),
    og.gain.linearRampToValueAtTime(v, t + 0.7),
    og.gain.setValueAtTime(v, t + Math.max(0.8, dur - 0.5)),
    og.gain.linearRampToValueAtTime(0, t + dur),
    fl.connect(og),
    og.connect(BUS.in),
    notes.forEach((n) => {
      for (const d of [-9, 0, 8]) {
        const o = AC.createOscillator(),
          pg = AC.createGain();
        ((o.type = "sawtooth"),
          (o.frequency.value = mf(n)),
          (o.detune.value = d + 5 * (Math.random() - 0.5)),
          (pg.gain.value = 0.33),
          o.connect(pg),
          pg.connect(fl),
          o.start(t),
          o.stop(t + dur + 0.05));
      }
    }));
}
function voiceLead(chord) {
  const prev = MU.pv,
    out = chord.map((n) => {
      if (!prev) return n;
      let best = n,
        bd = 1e9;
      const avg = prev.reduce((a, b) => a + b, 0) / prev.length;
      for (const c of [n - 12, n, n + 12]) {
        const d = Math.abs(c - avg);
        d < bd && c >= 46 && c <= 74 && ((bd = d), (best = c));
      }
      return best;
    });
  return ((MU.pv = out), out);
}
function mutMel(bar, pass, sc, quiet) {
  const base = MEL[bar],
    pm = [0, 0.22, 0.34, 0.16][pass % 4],
    out = [];
  let sd = 11.3 * pass + 5.7 * bar,
    i = 0;
  const r = () => R(sd + 2.9 * ++i);
  if (quiet && pass % 4 == 0 && bar < 4) return [];
  for (const m of base) {
    const x = r();
    if (x < 0.35 * pm) continue;
    let n = m[1];
    (x < pm && (n = snapN(n, r() < 0.5 ? 1 : -1, sc)),
      out.push([m[0], n, m[2]]),
      r() < 0.4 * pm && m[0] > 0 && out.push([m[0] - 1, snapN(n, -1, sc), 1]));
  }
  return out;
}
function uStep(step, t, spb) {
  const bar = (step >> 4) % 8,
    s = 15 & step,
    pass = MU.loop,
    UR = [41, 37, 44, 39, 41, 37, 43, 43][bar],
    UC = [
      [53, 56, 60, 65],
      [49, 53, 56, 61],
      [56, 60, 63, 68],
      [51, 55, 58, 63],
      [53, 56, 60, 65],
      [49, 53, 56, 61],
      [55, 59, 62, 67],
      [55, 59, 62, 67],
    ][bar],
    LD = [65, 67, 68, 70, 72, 73, 75, 77],
    fill = bar % 4 === 3 && s >= 12;
  (s % 4 === 0 && kick(t, 1.2),
    10 === s && bar % 2 && kick(t, 0.9),
    15 === s && bar % 2 == 0 && kick(t, 0.6));
  (4 === s || 12 === s) && !fill && snare(t, 1.35, 0);
  fill && snare(t, 0.8 + 0.18 * (s - 12), 0);
  (noise(t, 0.035, "highpass", 8e3, 0.8, s % 2 ? 0.022 : 0.04, {
    pan: s % 2 ? 0.25 : -0.25,
  }),
    2 === s % 4 && noise(t, 0.12, "highpass", 6500, 0.6, 0.05));
  0 === s &&
    bar % 4 == 0 &&
    (noise(t, 1.2, "highpass", 5200, 0.5, 0.07),
    noise(t, 0.6, "bandpass", 3e3, 0.4, 0.04));
  (s % 2 == 0 || s % 4 === 3) &&
    tone(
      t,
      mf(UR + (6 === s % 8 ? 12 : 3 === s % 8 ? 7 : 0)),
      0.85 * spb,
      0.16,
      "sawtooth",
      0.004,
      { lp: [1100, 260], lpt: 0.7 * spb, q: 2, dry: 1 },
    );
  s % 4 === 0 && tone(t, mf(UR), 3.2 * spb, 0.17, "sine", 0.005, { dry: 1 });
  if ([0, 3, 6, 10, 12].includes(s))
    UC.forEach((n, i) =>
      tone(t, mf(n + 12), 1.6 * spb, 0.028, "sawtooth", 0.004, {
        lp: [3200, 700],
        lpt: 1.2 * spb,
        det: (i - 1.5) * 7,
        pan: (i - 1.5) * 0.25,
      }),
    );
  tone(
    t,
    mf(UC[(s + bar) % UC.length] + 24),
    0.7 * spb,
    0.03,
    "square",
    0.002,
    { lp: [3800, 1200], lpt: 0.6 * spb, pan: s % 2 ? 0.35 : -0.35 },
  );
  if (bar >= 4 && [0, 6, 8, 14].includes(s)) {
    const n = LD[Math.floor(8 * R(bar * 3.1 + s * 1.7 + pass * 0.9))];
    tone(
      t,
      mf(n + 12),
      (s % 8 === 0 ? 3.2 : 1.6) * spb,
      0.05,
      "sawtooth",
      0.006,
      { lp: [4200, 1800], lpt: 2 * spb, vib: 0.012, vibr: 6, det: 6 },
    );
  }
  7 === bar &&
    0 === s &&
    tone(t, mf(96), 15 * spb, 0.035, "sawtooth", 0.4, {
      from: mf(60),
      slide: 14 * spb,
      lp: [1500, 7e3],
      lpt: 14 * spb,
    });
}
function lStep(step, t, spb) {
  const bar = (step >> 4) % 8,
    s = 15 & step,
    pass = MU.loop,
    pr = PROG[bar],
    half = s >= 8 ? 1 : 0,
    ci = pr[half],
    chord = CH[ci],
    root = ROOT[ci],
    inten = [0.6, 0.88, 1, 0.82][pass % 4];
  0 === s &&
    (MU.bv = {
      riff: Math.floor(3 * R(7.3 * pass + 1.9 * bar)),
      mel: mutMel(bar, pass, DOR, !0),
      vc: voiceLead(CH[pr[0]]),
    });
  const bv = MU.bv || { riff: 0, mel: [], vc: chord },
    vc = half && pr[1] !== pr[0] ? voiceLead(chord) : bv.vc;
  (0 === s || (8 === s && pr[1] !== pr[0])) &&
    pad(t, vc, (pr[0] === pr[1] && 0 === s ? 16 : 8) * spb, 0.017 * inten);
  const rc = RC[s];
  rc &&
    Math.random() < (pass % 4 == 0 ? 0.6 : 0.92) &&
    vc.forEach((n, i) =>
      (function (t, f, dur, v, pan) {
        const c = AC.createOscillator(),
          m = AC.createOscillator(),
          mg = AC.createGain(),
          g = AC.createGain(),
          tr = AC.createOscillator(),
          tg = AC.createGain();
        ((c.frequency.value = f),
          (m.frequency.value = f),
          mg.gain.setValueAtTime(1.7 * f, t),
          mg.gain.exponentialRampToValueAtTime(0.12 * f, t + 0.34),
          m.connect(mg),
          mg.connect(c.frequency),
          g.gain.setValueAtTime(0, t),
          g.gain.linearRampToValueAtTime(v, t + 0.004),
          g.gain.exponentialRampToValueAtTime(0.35 * v, t + 0.18),
          g.gain.exponentialRampToValueAtTime(8e-4, t + dur),
          (tr.frequency.value = 4.3),
          (tg.gain.value = 0.1 * v),
          tr.connect(tg),
          tg.connect(g.gain),
          c.connect(g),
          pnr(g, pan, BUS.in),
          c.start(t),
          m.start(t),
          tr.start(t),
          c.stop(t + dur + 0.05),
          m.stop(t + dur + 0.05),
          tr.stop(t + dur + 0.05));
      })(
        t + i * rnd(0.005, 0.013) + jit(12),
        mf(n),
        rc[0] * rnd(0.9, 1.12),
        vv(0.05 * rc[1] * inten),
        i % 2 ? -0.3 : 0.3,
      ),
    );
  for (const r of LRIFF[bv.riff])
    if (r[0] === s) {
      const f = mf(root + r[1]),
        v = vv(0.2 * r[2]),
        d = 0.18 + (r[2] > 0.8 ? 0.1 : 0),
        tt = t + jit(9);
      (tone(tt, f, d, v, "sawtooth", 0.006, {
        lp: [900, 220],
        lpt: 0.16,
        dry: 1,
      }),
        tone(tt, f, d, 0.55 * v, "sine", 0.006, { dry: 1 }));
    }
  if (15 === s && 7 !== bar && Math.random() < 0.4) {
    const nx = ROOT[PROG[(bar + 1) % 8][0]];
    tone(t + jit(6), mf(nx - 1), 0.1, vv(0.12), "sawtooth", 0.005, {
      lp: [800, 250],
      dry: 1,
    });
  }
  (0 === s
    ? kick(t + jit(6), vv(0.95 * inten))
    : 7 === s && Math.random() < 0.85
      ? kick(t + jit(7), vv(0.65 * inten))
      : 10 === s && kick(t + jit(7), vv(0.8 * inten)),
    4 === s || 12 === s
      ? snare(t + 0.012 + jit(8), vv(inten), -0.1)
      : (2 === s || 9 === s || 15 === s) &&
        Math.random() < 0.6 &&
        snare(t + jit(8), vv(0.22), 0.1),
    7 === bar &&
      s >= 12 &&
      pass % 2 == 1 &&
      snare(t + jit(5), 0.3 + 0.18 * (s - 12), 0),
    (function (t, v, open, pan) {
      noise(
        t,
        open ? rnd(0.15, 0.22) : rnd(0.028, 0.05),
        "highpass",
        rnd(7e3, 8500),
        0.7,
        v,
        { pan: pan },
      );
    })(
      t + jit(7),
      14 === s
        ? 0.034
        : (s % 4 == 0 ? 0.034 : s % 2 == 0 ? 0.024 : 0.013) * rnd(0.8, 1.15),
      14 === s,
      s % 2 ? 0.3 : -0.25,
    ),
    (2 !== bar && 6 !== bar) ||
      14 !== s ||
      pass % 2 != 0 ||
      (function (t, f) {
        const o = AC.createOscillator(),
          b = AC.createBiquadFilter(),
          g = AC.createGain();
        ((o.type = "sawtooth"),
          (o.frequency.value = f),
          (b.type = "bandpass"),
          (b.Q.value = 6),
          b.frequency.setValueAtTime(450, t),
          b.frequency.exponentialRampToValueAtTime(2400, t + 0.14),
          g.gain.setValueAtTime(0.001, t),
          g.gain.linearRampToValueAtTime(0.07, t + 0.02),
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.2),
          o.connect(b),
          b.connect(g),
          pnr(g, 0.3, BUS.in),
          o.start(t),
          o.stop(t + 0.22));
      })(t + jit(8), mf(chord[2] + 12)));
  for (const m of bv.mel)
    if (m[0] === s) {
      const f = mf(m[1]),
        d = Math.max(0.28, m[2] * spb * 1.5),
        tt = t + jit(14) - 0.006;
      (tone(tt, f, d, vv(0.065), "triangle", 0.02, {
        vib: 0.006,
        vd: 0.14,
        from: f * (Math.random() < 0.35 ? 0.975 : 1),
        slide: 0.07,
        pan: 0.12,
      }),
        tone(tt, 2 * f, 0.2, vv(0.012), "sine", 0.004, { pan: 0.12 }),
        noise(tt, 0.05, "bandpass", 2 * f, 2.2, 0.018, { pan: 0.12 }));
    }
}
function thump(t, v) {
  const o = AC.createOscillator(),
    g = AC.createGain();
  (o.frequency.setValueAtTime(95, t),
    o.frequency.exponentialRampToValueAtTime(34, t + 0.18),
    g.gain.setValueAtTime(0.34 * v, t),
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42),
    o.connect(g),
    g.connect(BUS.dry),
    o.start(t),
    o.stop(t + 0.45),
    noise(t, 0.03, "lowpass", 500, 0.7, 0.05 * v, { dry: 1 }));
}
function boom(t) {
  (tone(t, 30, 1.3, 0.34, "sine", 0.004, { from: 62, slide: 0.5, dry: 1 }),
    noise(t, 1.2, "lowpass", 380, 0.6, 0.1, {}),
    noise(t, 0.12, "highpass", 3e3, 0.7, 0.05, {}));
}
function air(t, dur, v, band) {
  const s = AC.createBufferSource(),
    f = AC.createBiquadFilter(),
    g = AC.createGain(),
    pn = AC.createStereoPanner ? AC.createStereoPanner() : null;
  ((s.buffer = NB),
    (s.loop = !0),
    (f.type = band ? "bandpass" : "highpass"),
    (f.frequency.value = band ? rnd(3e3, 4200) : rnd(6500, 8500)),
    (f.Q.value = band ? 0.5 : 0.6),
    g.gain.setValueAtTime(5e-4, t),
    g.gain.linearRampToValueAtTime(v, t + 0.4 * dur),
    g.gain.linearRampToValueAtTime(5e-4, t + dur),
    s.connect(f),
    f.connect(g),
    pn
      ? ((pn.pan.value = rnd(-0.5, 0.5)), g.connect(pn), pn.connect(BUS.in))
      : g.connect(BUS.in),
    s.start(t, 0.5 * Math.random()),
    s.stop(t + dur + 0.05));
}

function snapN(n,d,sc){let m=n+d;for(let i=0;i<12&&!sc.includes(((m%12)+12)%12);i++)m+=d;return m}
const spb=60/92/4;let tm=null,on=false,nextT=0,lastG=-1;
function ensure(){if(!AC||!OUT||!NB)return false;if(!IRB){const sr=AC.sampleRate,len=Math.floor(sr*2.2);IRB=AC.createBuffer(2,len,sr);for(let c=0;c<2;c++){const d=IRB.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)*.6}}
 if(!BUS)BUS=mkBus(.32,.2,spb*3);return true}
function gain(){if(!BUS)return;const g=on&&!S.mute?2.6:0;if(g!==lastG){lastG=g;BUS.fade.gain.setTargetAtTime(g,AC.currentTime,g?.35:.25)}}
function tick(){if(!ensure())return;gain();if(!on)return;if(AC.state==='suspended')return;if(nextT<AC.currentTime)nextT=AC.currentTime+.06;
 while(nextT<AC.currentTime+.3){if(!S.mute)try{lStep(MU.step,nextT,spb)}catch(e){}MU.step++;if(MU.step%128===0)MU.loop++;nextT+=spb}}
window.LM={start(){if(on)return;on=true;MU.step=0;MU.loop=0;MU.pv=null;MU.bv=null;nextT=0;if(!tm)tm=setInterval(tick,45);tick()},
 stop(){on=false;tick();setTimeout(()=>{if(!on&&tm){clearInterval(tm);tm=null}},1500)}};
})();
const snd=$('#snd');snd.classList.toggle('off',S.mute);
snd.onclick=()=>{S.mute=!S.mute;snd.classList.toggle('off',S.mute);for(const k in TRK.el)TRK.el[k].muted=S.mute;try{localStorage.setItem('pq_mute',S.mute?'1':'0')}catch(e){}};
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
 const fx=o.helm?28:23,fw=fx*2,fy=o.helm?-8:-23,fh=o.helm?31:46;g.fillStyle=o.col||'#F4A261';sq(g,-fx,fy,fw,fh,seed,o.kid?1.6:2.2);g.fill();g.lineWidth=3.6;st();g.lineWidth=2.6;
 if(o.dots){g.save();sq(g,-fx,fy,fw,fh,seed,o.kid?1.6:2.2);g.clip();g.fillStyle=o.dots;g.globalAlpha=.55;for(let y=-22,r=0;y<24;y+=6,r++)for(let x=-22+(r%2)*3;x<24;x+=6){g.beginPath();g.arc(x,y,1.7,0,TAU);g.fill()}g.restore()}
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
 else if(o.helm){/* traced from the reference art: semicircle dome, white band, tall ear pads, wide face */
  const H=o.helm,dome=()=>{g.beginPath();g.moveTo(-31,-15);g.arc(0,-15,31,PI,TAU);g.closePath()};
  if(/^#[0-9a-f]{6}$/i.test(o.col||'')){g.fillStyle=dk(o.col,.82);rr(-28,-8,56,3.4,0);g.fill()}
  dome();g.fillStyle=H.a;g.fill();
  if(H.b){g.save();dome();g.clip();g.fillStyle=H.b;g.fillRect(0,-60,40,50);g.restore()}
  g.lineWidth=3.4;dome();st();
  g.fillStyle='#FBF8F0';g.font=`700 ${H.t.length>1?19:24}px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText(H.t,0,H.t.length>1?-29.5:-27.5);
  g.fillStyle='#E9E5DA';rr(-26.2,-14.6,52.4,6.4,.6);g.fill();g.lineWidth=2.8;st();
  for(const[sx,pc]of[[-38.7,H.p1||H.a],[26.5,H.p2||H.b||H.a]]){g.fillStyle=pc;rr(sx,-17.7,12.2,30.2,5);g.fill();g.lineWidth=3.2;st();g.fillStyle='rgba(255,255,255,.14)';rr(sx+2.6,-14,4,22,2);g.fill()}}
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
 const e=(o.expr||'n')==='n'?(o.pun?'p':o.val?'v':o.knu?'k':o.one?'u':'n'):o.expr;g.strokeStyle=INK;g.lineWidth=3;
 if(o.kid){
  for(const ex of[-10,10]){g.fillStyle='#fff';g.beginPath();g.arc(ex,5,6.2,0,TAU);g.fill();g.lineWidth=2;st();g.fillStyle=INK;g.beginPath();g.arc(ex+(o.look||0)*1.5,6,3,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ex+1.5,4.5,1.2,0,TAU);g.fill()}
  g.globalAlpha=.55;g.fillStyle='#F28C8C';for(const bx of[-17,17]){g.beginPath();g.ellipse(bx,13,4.2,2.8,0,0,TAU);g.fill()}g.globalAlpha=1;g.lineWidth=2.4;
  if(e==='o'){g.fillStyle='#8A3A3A';g.beginPath();g.ellipse(0,18,4,5,0,0,TAU);g.fill();st()}
  else{g.beginPath();g.moveTo(-6,16);g.quadraticCurveTo(0,e==='a'?14:23,6,16);g.stroke()}
  g.lineWidth=2.2;if(e==='a'){line(-15,-3,-5,1);line(15,-3,5,1)}else{line(-14,-3,-6,-4.5);line(14,-3,6,-4.5)}
  g.fillStyle=hc;g.beginPath();g.moveTo(-3,-23);g.quadraticCurveTo(0,-37,10,-33);g.quadraticCurveTo(2,-31,5,-23);g.closePath();g.fill();g.lineWidth=2;st();return}
 const special=(o.hh&&e==='n')||e==='v';g.save();if((o.hh||o.val||o.helm)&&!special)g.translate(0,o.helm?-.5:3);if(o.helm)g.scale(1.15,1);
 if(o.hh&&e==='n'){g.lineWidth=4.6;g.beginPath();g.moveTo(-19,6);g.quadraticCurveTo(-12,2.5,-5,5);g.moveTo(19,6);g.quadraticCurveTo(12,2.5,5,5);g.stroke();g.lineWidth=4.2;line(-10,9.5,-10,14.5);line(10,9.5,10,14.5);g.lineWidth=3.4;line(-10,17.5,10,17.5);g.lineWidth=3;line(-4,21,4,21)}
 else if(e==='v'){g.lineWidth=3.6;line(-9,9,-9,16);line(9,9,9,16);g.lineWidth=3;g.beginPath();g.moveTo(-8,18.5);g.quadraticCurveTo(0,23.5,8,18.5);g.stroke()}
 else if(e==='n'){line(-15,-1,-4,-1.5);line(15,-1,4,-1.5);line(-9,6,-9,12);line(9,6,9,12);g.lineWidth=2.6;line(-6,17.5,6,17.5)}
 else if(e==='k'){g.lineWidth=3;g.beginPath();g.moveTo(-17,-1);g.quadraticCurveTo(-11,-8,-3,-3);g.moveTo(3,-5);g.quadraticCurveTo(10,-10,17,-4);g.stroke();line(-9,5,-9,12);g.lineWidth=2.6;line(9,4,9,9);line(4,12,14,8);g.lineWidth=3.2;g.beginPath();g.moveTo(-9,17);g.quadraticCurveTo(3,22,13,14);g.stroke()}
 else if(e==='u'){line(-9,5,-9,12);line(9,5,9,12);g.lineWidth=3.2;g.beginPath();g.moveTo(-10,16);g.quadraticCurveTo(0,23,10,16);g.stroke()}
 else if(e==='s'){g.lineWidth=3.2;line(-16,-1,-5,-5);line(16,-1,5,-5);g.lineWidth=3.4;line(-9,6,-9,12);line(9,6,9,12);g.lineWidth=3;g.beginPath();g.moveTo(-8,21);g.quadraticCurveTo(0,15,8,21);g.stroke()}
 else if(e==='z'){g.lineWidth=3;g.beginPath();g.moveTo(-14,7);g.quadraticCurveTo(-9,11,-4,7);g.moveTo(4,7);g.quadraticCurveTo(9,11,14,7);g.stroke();line(-4,17,4,17)}
 else if(e==='p'){g.lineWidth=3.8;line(-17,0,-5,4);line(17,0,5,4);g.lineWidth=3.6;line(-9,8,-9,14);line(9,8,9,14);g.lineWidth=3;line(-7,18.5,7,18.5)}
 else if(e==='h'){g.lineWidth=2.6;g.beginPath();g.moveTo(-15,-1);g.quadraticCurveTo(-9,-6,-4,-2);g.moveTo(15,-1);g.quadraticCurveTo(9,-6,4,-2);g.stroke();
  g.lineWidth=3.2;g.beginPath();g.arc(-9,10,4.5,PI*1.08,PI*1.92);g.stroke();g.beginPath();g.arc(9,10,4.5,PI*1.08,PI*1.92);g.stroke();
  g.lineWidth=3;g.beginPath();g.moveTo(-8,16);g.quadraticCurveTo(0,23,8,16);g.stroke()}
 else if(e==='a'){g.lineWidth=3.2;line(-16,-4,-4,2);line(16,-4,4,2);g.lineWidth=3;line(-9,7,-9,11.5);line(9,7,9,11.5);g.lineWidth=2.8;g.beginPath();g.moveTo(-8,21);g.quadraticCurveTo(0,13,8,21);g.stroke()}
 else{g.lineWidth=2.6;g.beginPath();g.moveTo(-15,-3);g.quadraticCurveTo(-9,-8,-4,-4);g.moveTo(15,-3);g.quadraticCurveTo(9,-8,4,-4);g.stroke();g.lineWidth=3;line(-9,5,-9,11);line(9,5,9,11);g.fillStyle='#8A3A3A';g.beginPath();g.ellipse(0,18,3.8,4.6,0,0,TAU);g.fill();g.lineWidth=2;st()}
 g.restore();
 if(o.gl){const gx=o.helm?42:34,gy=o.helm?14:16,gr=o.helm?10.5:8.5,ga=o.helm?.36:.25;glove(g,-gx,gy,gr,ga,o.gl);glove(g,gx,gy,gr,-ga,o.gl2||o.gl)}}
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
 case'pow':{const r=p.r*(.5+Math.min(1,u*4)*.7),n=10;g.globalAlpha=a;g.fillStyle=p.col;g.strokeStyle=INK;g.lineWidth=3;g.lineJoin='round';g.beginPath();for(let i=0;i<n*2;i++){const rr=i%2?r*.55:r*(1+.18*Math.sin(i*2.7));g.lineTo(Math.cos(i*PI/n)*rr,Math.sin(i*PI/n)*rr)}g.closePath();g.fill();g.stroke();if(p.s){g.rotate(-(p.rot||0));g.font=`700 ${Math.round(r*.62)}px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.strokeStyle=SHEET;g.strokeText(p.s,0,2);g.fillStyle=INK;g.fillText(p.s,0,2)}break}
 case'streak':g.globalAlpha=a;g.strokeStyle=p.col;g.lineWidth=4.5*a+1;g.lineCap='round';g.beginPath();g.moveTo(-p.r*a,0);g.lineTo(p.r*a*.4,0);g.stroke();break;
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
const mvS=new Stick($('#mv'),'mv'),aimS=new Stick($('#aim'),'aim',v=>{if(G.mode==='play')interact(Math.hypot(v.x,v.y)>.3?Math.atan2(v.y,v.x):null);else if(G.mode==='fight'){FG.relAng=Math.hypot(v.x,v.y)>.25?Math.atan2(v.y,v.x):null;FG.atkReq=1}});
const keys=new Set();
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys.add(k);if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)&&G.mode!=='saves')e.preventDefault();
 if(G.mode==='play'&&(k==='e'||k===' '||k==='enter'||k==='f'))interact(null);
 if(G.mode==='fight'&&(k==='j'||k===' '||k==='enter'||k==='f'))FG.atkReq=1;
 if((k===' '||k==='enter')&&D.waitTap)D.waitTap();if(k==='escape'&&(G.mode==='play'||G.mode==='fight'))pauseGame()});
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
const KNU_LOOK={col:'#98E010',knu:1,helm:{a:'#126632',t:'K'},expr:'n',gl:'#146B35',seed:21};
const ONE_LOOK={col:'#EBBF86',one:1,helm:{a:'#2E78C8',b:'#EA6E1E',t:'1-2'},expr:'n',gl:'#2E78C8',gl2:'#58A545',seed:17};
const PHELM={a:'#B8342A',t:'P'};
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
function building(g,b){const{x,y,w,h}=b,th=40+(b.tall||0);
 g.save();g.globalAlpha=.14;g.fillStyle=INK;g.beginPath();g.ellipse(x+w/2+6,y+h+3,w/2+16,9,0,0,TAU);g.fill();g.restore();
 cut(g,()=>{g.beginPath();g.rect(x,y,w,h)},b.fill,2.6,1);
 cut(g,()=>{g.beginPath();g.moveTo(x-10,y+12);g.lineTo(x+w/2,y-th);g.lineTo(x+w+10,y+12);g.closePath()},b.roof,2.6,1);
 const cols=Math.max(2,Math.floor(w/80)),rows=Math.max(1,Math.floor((h-60)/76));
 for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){const ww=34,wx=x+14+(i+.5)*(w-28)/cols-ww/2,wy=y+26+r*72;cut(g,()=>{g.beginPath();rrp(g,wx,wy,ww,44,4)},R((b.sd||1)+r*7+i)>.55?'#FFF0B8':'#DCE8EE',2.2,0);g.strokeStyle=INK;g.lineWidth=1.6;g.beginPath();g.moveTo(wx+ww/2,wy);g.lineTo(wx+ww/2,wy+44);g.stroke()}
 const dx=x+w/2-18,dy=y+h-54;cut(g,()=>{g.beginPath();rrp(g,dx,dy,36,54,5)},'#8B5A3C',2.4,0);g.fillStyle='#F2C230';g.beginPath();g.arc(dx+29,dy+30,2.6,0,TAU);g.fill();
 if(b.sign){const sw=b.sign.length*14+22;cut(g,()=>{g.beginPath();rrp(g,x+w/2-sw/2,dy-34,sw,24,6)},SHEET,2.2,1);g.fillStyle=INK;g.font=`700 16px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(b.sign,x+w/2,dy-22)}}
function buildGround(){const s=COARSE?.7:1,k=document.createElement('canvas');k.width=Math.round(WW*s);k.height=Math.round(WH*s);const g=k.getContext('2d');g.scale(s,s);g.lineJoin=g.lineCap='round';
 g.fillStyle='#EDE6D4';g.fillRect(0,0,WW,WH);
 /* paper grass patches */
 const patch=(x,y,w,h,col,sd)=>cut(g,()=>blobPath(g,1,sd),col,0,0);
 g.fillStyle='#DDE3C8';g.beginPath();g.rect(0,0,1500,WH);g.fill();ruled(g,WW,WH,150,.2);doodles(g,WW,WH,70);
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
/* consistent 3/4 view furniture: lit top, darker front face, floor shadow */
function dk(c,k){const v=parseInt(c.slice(1),16),r=Math.round((v>>16)*k),g=Math.round(((v>>8)&255)*k),b=Math.round((v&255)*k);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
function furn(g,x,y,w,h,r,fill){const d=Math.min(26,h*.32);g.save();g.globalAlpha=.2;g.fillStyle=INK;g.beginPath();rrp(g,x+7,y+h-d+5,w,d+5,r);g.fill();g.restore();
 cut(g,()=>{g.beginPath();rrp(g,x,y+h-d-r*1.5,w,d+r*1.5,r)},dk(fill,.8),2.8,0);
 cut(g,()=>{g.beginPath();rrp(g,x,y,w,h-d,r)},fill,2.8,0);
 g.save();g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=2.4;g.beginPath();g.moveTo(x+r,y+4);g.lineTo(x+w-r,y+4);g.stroke();g.strokeStyle='rgba(42,37,30,.35)';g.lineWidth=1.4;g.beginPath();g.moveTo(x+4,y+h-d+1);g.lineTo(x+w-4,y+h-d+1);g.stroke();g.restore()}
function buildHouse(morning){const s=COARSE?.8:1,k=document.createElement('canvas');k.width=Math.round(WW*s);k.height=Math.round(WH*s);const g=k.getContext('2d');g.scale(s,s);g.lineJoin=g.lineCap='round';
 g.fillStyle='#C9A36E';g.fillRect(0,0,WW,WH);g.strokeStyle='#A9844E';g.lineWidth=2;for(let y=205,r=0;y<WH;y+=46,r++){g.beginPath();g.moveTo(0,y);g.lineTo(WW,y);g.stroke();for(let x=(r%2)*80;x<WW;x+=160){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+46);g.stroke()}}
 g.fillStyle='#EBDFC6';g.fillRect(0,0,WW,205);g.strokeStyle='#D9CBAA';g.lineWidth=14;for(let x=10;x<WW;x+=62){g.beginPath();g.moveTo(x,0);g.lineTo(x,196);g.stroke()}
 cut(g,()=>{g.beginPath();g.rect(-10,192,WW+20,16)},'#B8825A',2.6,1);
 /* dividing wall with a doorway */
 for(const[y0,y1]of[[205,440],[565,WH]])cut(g,()=>{g.beginPath();g.rect(1040,y0,40,y1-y0)},'#EBDFC6',2.8,1);
 g.strokeStyle=INK;g.lineWidth=2.4;g.setLineDash([8,7]);g.beginPath();g.moveTo(1060,444);g.lineTo(1060,562);g.stroke();g.setLineDash([]);
 /* living room: window, rug, couch, TV, table */
 g.save();g.translate(250,100);furn(g,-80,-70,160,130,6,'#8B96AA');g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(0,-70);g.lineTo(0,60);g.moveTo(-80,-5);g.lineTo(80,-5);g.stroke();g.restore();
 g.save();g.translate(520,520);g.scale(1,.38);cut(g,()=>{g.beginPath();g.arc(0,0,360,0,TAU)},'#E58B7B',2.6,0);g.strokeStyle=SHEET;g.lineWidth=8;g.beginPath();g.arc(0,0,300,0,TAU);g.stroke();g.restore();
 furn(g,120,170,360,130,18,'#9AB6A0');cut(g,()=>{g.beginPath();rrp(g,138,214,324,76,12)},'#B2CBB7',2.4,0);WLD.cols.push({x:110,y:205,w:380,h:100});
 g.save();g.translate(780,60);g.scale(.7,.7);furn(g,-122,-42,244,154,12,'#4A4F5C');cut(g,()=>{g.beginPath();rrp(g,-104,-26,208,122,8)},'#DDEBF4',2.4,0);g.drawImage(sprite(RAM_POSTER),-62,10,124,108);g.restore();
 furn(g,380,430,360,80,14,'#B8825A');WLD.cols.push({x:380,y:430,w:360,h:80});
 if(!morning)for(const bx of[430,520,610,700]){cut(g,()=>{g.beginPath();g.ellipse(bx,455,26,8,0,0,TAU)},SHEET,2,0);cut(g,()=>{g.beginPath();g.ellipse(bx,454,19,5,0,0,TAU)},'#F1E4BD',1.4,0)}
 /* Puncher's room */
 furn(g,1130,215,250,160,14,'#9AB6D4');cut(g,()=>{g.beginPath();rrp(g,1130,215,250,48,14)},SHEET,2.6,0);cut(g,()=>{g.beginPath();rrp(g,1146,225,70,30,10)},'#F7F3EA',2.2,0);WLD.cols.push({x:1130,y:205,w:250,h:175});
 furn(g,1780,205,190,90,8,'#B8825A');WLD.cols.push({x:1780,y:205,w:190,h:90});
 g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(1880,200);g.lineTo(1880,300);g.stroke();cut(g,()=>{g.beginPath();rrp(g,1858,300,44,100,16)},'#D4503C',2.8,1);WLD.cols.push({cx:1880,cy:360,r:32});
 for(const[gx,gc]of[[1450,'#D4503C'],[1500,'#3D6FB5']])glove(g,gx,80,13,.25,gc);
 cut(g,()=>{g.beginPath();rrp(g,1415,110,130,12,4)},'#B8825A',2.2,1);
 cut(g,()=>{g.beginPath();rrp(g,1300,540,200,30,10)},'#E4DAC6',2,0);
 /* the poster */
 g.save();g.translate(1600,0);cut(g,()=>{g.beginPath();g.rect(-95,12,190,182)},SHEET,3,1);g.fillStyle='#D9C7F2';g.fillRect(-85,22,170,162);g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(-85,22,170,162);
 g.drawImage(sprite(RAM_POSTER),-80,38,160,140);g.fillStyle=INK;g.font=`700 17px ${FT}`;g.textAlign='center';g.fillText('ULTRA LEAGUE',0,44);g.fillStyle=ACC;g.font=`700 20px ${FT}`;g.fillText('No.1 RAMMER',0,182);
 g.fillStyle='rgba(212,80,60,.45)';for(const tx of[-92,92]){g.save();g.translate(tx,16);g.rotate(tx<0?-.6:.6);g.fillRect(-14,-5,28,10);g.restore()}g.restore();
 if(morning){furn(g,250,736,100,64,6,'#8B5A3C');cut(g,()=>{g.beginPath();g.arc(332,774,5,0,TAU)},'#F2C230',1.4,0);cut(g,()=>{g.beginPath();rrp(g,236,698,128,26,8)},'#E58B7B',2.2,0)}
 g.strokeStyle=INK;g.lineWidth=6;g.strokeRect(0,0,WW,WH);
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=.05;g.beginPath();for(let d=-k.height;d<k.width;d+=7){g.moveTo(d,0);g.lineTo(d+k.height,k.height)}g.stroke();g.restore();
 WLD.cols.push({x:0,y:0,w:WW,h:205},{x:1040,y:205,w:40,h:235},{x:1040,y:565,w:40,h:WH-565});return k}
function initWorld(opt){WLD.cols=[];WLD.fx=[];WLD.npcs=[];WLD.greeted=0;WLD.map=opt.map;WLD.zoomT=1;WLD.camT=null;WLD.spots=opt.spots||[];WLD.noGoal=!!opt.noGoal;WLD.night=0;WLD.nightT=0;WLD.spotNear=null;
 if(opt.map==='house'){WW=2000;WH=800;WLD.ground=buildHouse(opt.morning);
  if(!opt.morning){WLD.npcs.push(staticNpc(HH_LOOK,230,330,1,1.3,'Heavyhitter'),staticNpc(CATCHER_LOOK,360,340,1,1.3,'Catcher'),staticNpc(VAL_LOOK,720,350,-1,1.25,'Valkyrie'));for(const n of WLD.npcs)n.look.expr='h'}}
 else if(opt.map==='farm'){WW=1700;WH=800;WLD.ground=buildFarm()}
 else if(opt.map==='road'){WW=3200;WH=900;WLD.ground=buildRoad();const lanes=[{kind:'h',y:332,x0:330,x1:2380},{kind:'h',y:652,x0:330,x1:2380},{kind:'h',y:430,x0:400,x1:2300},{kind:'h',y:556,x0:400,x1:2300}];for(let i=0;i<16;i++){const L=lanes[i%4],p=newNpc(0,0,L);p.x=rnd(L.x0,L.x1);p.y=L.y+rnd(-8,8);WLD.npcs.push(p)}}
 else if(opt.map==='center'){WW=2400;WH=1100;WLD.ground=buildCenter();initCenterCrowd()}
 else{WW=3700;WH=1500;WLD.ground=buildGround();
 const lanes=[{kind:'h',y:570,x0:1640,x1:3200},{kind:'h',y:870,x0:1640,x1:3200},{kind:'h',y:720,x0:1650,x1:3250},{kind:'v',x:2290,y0:600,y1:840},{kind:'v',x:2970,y0:600,y1:840},{kind:'h',y:740,x0:1180,x1:1600}];
 for(let i=0;i<20;i++){const L=lanes[i%lanes.length];const p=newNpc(0,0,L);if(L.kind==='h'){p.x=rnd(L.x0,L.x1);p.y=L.y+rnd(-6,6)}else{p.x=L.x+rnd(-8,8);p.y=rnd(L.y0,L.y1)}WLD.npcs.push(p)}
 for(const[fx,fy]of[[740,700],[560,760]]){const p=newNpc(fx,fy,{kind:'h',y:fy,x0:fx-90,x1:fx+90});WLD.npcs.push(p)}}
 const who=opt.look||(opt.who==='Puncher'?PUNCH_LOOK:CATCHER_LOOK),hpm=opt.who==='Puncher'?10990:8000;
 const p={x:1000,y:560,look:Object.assign({},who),s:1.3,face:1,walk:false,ph:0,hp:hpm,max:hpm,lag:hpm,r:24,vx:0,vy:0,sq:0,inv:0,fl:0,id:opt.who};p.look.expr='n';
 WLD.p=p}
function initCenterCrowd(){const add=(look,x,y,face,id)=>{const n=staticNpc(look,x,y,face,1.25,id||'npc');n.look.expr=pick(['n','n','h','h','a']);WLD.npcs.push(n);return n};
 WLD.npcs.push(staticNpc(KNU_LOOK,505,925,-1,1.3,'Knuckleshot'),staticNpc(ONE_LOOK,600,935,-1,1.3,'One-Two'));WLD.npcs[0].look.expr='k';WLD.npcs[1].look.expr='u';
 for(let i=0;i<14;i++)add(randLook(),1330+i*72+rnd(-14,14),rnd(850,1010),i%2?1:-1);
 for(let i=0;i<4;i++){add(randLook(),1310,420+i*80,1);add(randLook(),2330,420+i*80,-1)}
 for(const bx of[320,430,540,650])add(randLook(),bx,430+rnd(0,10),1);
 for(const[x,y]of[[300,600],[420,690],[860,640],[940,610],[1100,700]])add(randLook(),x,y,pick([-1,1]));
 const lanes=[{kind:'h',y:800,x0:520,x1:1280},{kind:'h',y:880,x0:640,x1:1260},{kind:'v',x:1200,y0:400,y1:760},{kind:'h',y:500,x0:260,x1:700}];
 for(let i=0;i<8;i++){const L=lanes[i%4],p=newNpc(0,0,L);if(L.kind==='h'){p.x=rnd(L.x0,L.x1);p.y=L.y+rnd(-6,6)}else{p.x=L.x;p.y=rnd(L.y0,L.y1)}p.base=p.mood=p.look.expr='h';WLD.npcs.push(p)}}
function setObj(t){WLD.obj=t;$('#info').innerHTML=t+'<small id="dist"></small>'}
function startWorld(x,y,opt={}){opt=Object.assign({map:'town',who:'Catcher',goal:{x:3420,y:600,w:140,h:80},obj:"Go to Heavyhitter's house",label:'Knock',onGoal:null,hint:COARSE?'Left stick to walk · right stick to wave':'WASD / arrows to walk · Space to wave'},opt);
 G.busy=false;G.mode='play';app.classList.add('playing');app.classList.remove('cut');screen('#load',false);MMBASE=null;GOAL=opt.goal;initWorld(opt);
 const p=WLD.p;p.x=x;p.y=y;WLD.cam.x=x;WLD.cam.y=y;WLD.hurtT=0;WLD.onGoal=opt.onGoal;WLD.label=opt.label;setObj(opt.obj);$('#mini').style.display=(opt.map==='house'||opt.map==='farm')?'none':'';app.classList.remove('fight');
 toast(opt.hint,3500)}
function colResolve(p){if(p.noCol)return;for(const k of WLD.cols){if(k.r!==undefined){const dx=p.x-k.cx,dy=p.y-k.cy,d=Math.hypot(dx,dy),m=p.r+k.r;if(d<m){const u=d||1;p.x=k.cx+dx/u*m;p.y=k.cy+dy/u*m}}
 else{const cx=clamp(p.x,k.x,k.x+k.w),cy=clamp(p.y,k.y,k.y+k.h),dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy);if(d<p.r){if(d>.001){p.x=cx+dx/d*p.r;p.y=cy+dy/d*p.r}else{const l=p.x-k.x,r=k.x+k.w-p.x,t=p.y-k.y,b=k.y+k.h-p.y,m=Math.min(l,r,t,b);if(m===l)p.x=k.x-p.r;else if(m===r)p.x=k.x+k.w+p.r;else if(m===t)p.y=k.y-p.r;else p.y=k.y+k.h+p.r}}}}
 p.x=clamp(p.x,30,WW-30);p.y=clamp(p.y,70,WH-30)}
function interact(ang){const p=WLD.p;if(!p||G.mode!=='play'||G.busy)return;const t=performance.now();if(t-WLD.lastAct<350)return;WLD.lastAct=t;
 if(WLD.spotNear){WLD.spotNear.fn&&WLD.spotNear.fn();return}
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
 let sn=null,sd=1e9;for(const s of WLD.spots){if(s.off)continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<s.r&&d<sd){sn=s;sd=d}}WLD.spotNear=G.busy?null:sn;
 const gx=GOAL.x,gy=GOAL.y,near=!WLD.noGoal&&Math.abs(p.x-gx)<GOAL.w/2+40&&p.y>gy-30&&p.y<gy+GOAL.h+40;WLD.doorNear=near&&!G.busy&&!sn;if(WLD.spotNear)$('#act').textContent=WLD.spotNear.label;else if(WLD.doorNear)$('#act').textContent=WLD.label;$('#act').classList.toggle('on',!!(WLD.doorNear||WLD.spotNear));
 WLD.night=lerp(WLD.night||0,WLD.nightT||0,Math.min(1,dt*2));
 const dist=Math.max(0,Math.round((Math.hypot(gx-p.x,gy-p.y))/10));const de=$('#dist');if(de)de.textContent=WLD.noGoal?'':`${dist} m away · greeted ${WLD.greeted}`;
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
 const t=G.t;g.save();g.translate(GOAL.x,GOAL.y+20);g.globalAlpha=WLD.noGoal?0:.55+.25*Math.sin(t*4);g.setLineDash([10,8]);g.lineDashOffset=-t*30;g.strokeStyle=ACC;g.lineWidth=4;g.beginPath();g.ellipse(0,20,GOAL.w/2,28,0,0,TAU);g.stroke();g.restore();
 for(const s of WLD.spots){if(s.draw)s.draw(g,G.t);if(!s.off&&!G.busy&&Math.hypot(WLD.p.x-s.x,WLD.p.y-s.y)<(s.mr||280)){const my=s.y-(s.mh||120)+Math.sin(G.t*4+s.x)*5;g.save();g.translate(s.x,my);cut(g,()=>{g.beginPath();g.arc(0,0,15,0,TAU)},SHEET,2.2,1);g.fillStyle=ACC;g.font=`700 22px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(s.mark||'?',0,1);g.restore()}}
 const list=[...WLD.npcs,WLD.p].sort((a,b)=>a.y-b.y),vl=cam.x-vw/2/z-80,vr=cam.x+vw/2/z+80,vt=cam.y-vh/2/z-120,vb=cam.y+vh/2/z+80;
 for(const a of list){if(a.x<vl||a.x>vr||a.y<vt||a.y>vb)continue;if(a===WLD.p&&a.fl>0){g.save();g.globalAlpha=.55}person(g,{x:a.x,y:a.y,look:a.look,s:a.s,face:a.face,walk:a.walk,ph:a.ph,sq:a.sq,hop:0,rot:a.rot||0},1);if(a===WLD.p&&a.fl>0)g.restore();if(a===WLD.p&&a.salad)saladDraw(g,{x:a.x-33*a.face,y:a.y+6,face:a.face},.62);
  if(a===WLD.p){hb(g,a.x,a.y-100,84,13,a.hp/a.max,a.hp/a.max>.3?'#5A9E6F':ACC,a.lag/a.max);g.font=`700 20px ${F}`;g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=4;g.strokeStyle=SHEET;g.fillStyle=INK;g.strokeText(String(Math.ceil(a.hp)),a.x,a.y-106);g.fillText(String(Math.ceil(a.hp)),a.x,a.y-106)}
  else if(a.base==='a'){g.font=`700 22px ${FT}`;g.textAlign='center';g.fillStyle=ACC;g.fillText('!',a.x,a.y-84)}}
 drawFx(g,WLD.fx);
 g.restore();
 /* off-screen goal arrow */
 const sx=(GOAL.x-cam.x)*z+vw/2,sy=(GOAL.y-cam.y)*z+vh/2,m=46;if(!WLD.noGoal&&(sx<m||sx>vw-m||sy<m||sy>vh-m)){const ang=Math.atan2(sy-vh/2,sx-vw/2),ex=clamp(vw/2+Math.cos(ang)*vw,m,vw-m),ey=clamp(vh/2+Math.sin(ang)*vh,m+50,vh-m-30);
  g.save();g.translate(ex,ey);g.rotate(Math.atan2(sy-ey,sx-ex));cut(g,()=>{g.beginPath();g.moveTo(22,0);g.lineTo(-10,-16);g.lineTo(-4,0);g.lineTo(-10,16);g.closePath()},ACC,2.4,1);g.restore()}
 if(WLD.night>.01){g.fillStyle=`rgba(18,22,52,${WLD.night})`;g.fillRect(0,0,vw,vh)}
 /* soft paper vignette */
 const vg=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.5,vw/2,vh/2,Math.max(vw,vh)*.8);vg.addColorStop(0,'#2a251e00');vg.addColorStop(1,'#2a251e26');g.fillStyle=vg;g.fillRect(0,0,vw,vh);
 drawMini()}
/* health bar (same look as the original game) */
function hb(g,x,y,w,h,f,col,lag){g.fillStyle=SHEET;g.strokeStyle=INK;g.lineWidth=2;g.beginPath();rrp(g,x-w/2,y,w,h,h/2);g.fill();g.stroke();
 if(lag>f){g.globalAlpha=.4;g.fillStyle=ACC;g.beginPath();rrp(g,x-w/2+2,y+2,Math.max(h-4,(w-4)*lag),h-4,(h-4)/2);g.fill();g.globalAlpha=1}
 if(f>0){g.fillStyle=col;g.beginPath();rrp(g,x-w/2+2,y+2,Math.max(h-4,(w-4)*f),h-4,(h-4)/2);g.fill();g.globalAlpha=.35;g.fillStyle='#fff';g.fillRect(x-w/2+5,y+3,Math.max(0,(w-10)*f),2);g.globalAlpha=1}}
let MMBASE=null;
function drawMini(){const g=mmc,W=264,H=198,sx=W/WW,sy=H/WH;if(!MMBASE){MMBASE=document.createElement('canvas');MMBASE.width=W;MMBASE.height=H;const b=MMBASE.getContext('2d');b.drawImage(WLD.ground,0,0,W,H);b.fillStyle='rgba(251,248,240,.5)';b.fillRect(0,0,W,H);b.strokeStyle=INK;b.lineWidth=2;b.strokeRect(0,0,W,H)}
 g.drawImage(MMBASE,0,0);const p=WLD.p;g.fillStyle=ACC;g.beginPath();g.arc(GOAL.x*sx,GOAL.y*sy,WLD.noGoal?0:6+Math.sin(G.t*5)*1.5,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=2;g.stroke();
 g.fillStyle='#2A251E55';for(const n of WLD.npcs){g.fillRect(n.x*sx-1.5,n.y*sy-1.5,3,3)}
 g.fillStyle='#F2C230';g.beginPath();g.arc(p.x*sx,p.y*sy,6,0,TAU);g.fill();g.stroke()}
/* ===================== LEVEL 2 : Heavyhitter's house ===================== */
function toCut(){app.classList.remove('playing');app.classList.add('cut');screen('#load',false);G.mode='cut';D.skip=false}
function prepL2(){toCut();sceneStart(bgStreet,{door:0});D.camY=100;D.weather.dark=.55;D.weather.sun=.3;D.weather.rain=.25}
function saladDraw(g,k,sc=1){g.save();g.translate(k.x+66*(k.face||1),k.y-46);g.scale(sc,sc);cut(g,()=>{g.beginPath();g.ellipse(0,0,30,11,0,0,TAU)},'#E4DAC6',2.4,1);for(const[lx,ly,lr,lc]of[[-14,-6,10,'#7C9A72'],[0,-12,12,'#9AD1A0'],[14,-6,10,'#7C9A72'],[-4,-4,8,'#B3D6A0']])cut(g,()=>{g.beginPath();g.arc(lx,ly,lr,0,TAU)},lc,1.8,0);cut(g,()=>{g.beginPath();g.arc(6,-10,4.5,0,TAU)},ACC,1.6,0);g.restore()}
async function houseWalk(){let res;const pr=new Promise(r=>res=r);await wipe(async()=>{D.on=false;D.props.after=null;startWorld(520,600,{map:'house',who:'Puncher',goal:{x:1600,y:235,w:240,h:60},obj:'Head to your room',label:'Look',hint:COARSE?'You are Puncher now · left stick to walk':'You are Puncher now · WASD to walk',onGoal:()=>{if(G.busy)return;G.busy=true;$('#act').classList.remove('on');res()}})});await pr}
async function stareAtPoster(){const P=WLD.p;WLD.zoomT=1.55;WLD.camT={x:1600,y:210};P.look.expr='p';await sleepMs(1100);
 await say(null,'Puncher\'s room: gloves on a shelf, a dented punching bag, and one enormous poster.');
 await say(P,'…Rammer. The best Ultra League player in the whole city.','p','Puncher');
 await say(P,'Every class, every fighter, and nobody has ever beaten him.','p','Puncher');
 P.look.expr='a';sfx('ding');sparkle(WLD.fx,1600,120,26);burst(WLD.fx,1600,180,40,CONF,300);
 await say(P,'Someday, I\'m going to knock you right off that poster.','a','Puncher');
 await sleepMs(900);WLD.zoomT=1;WLD.camT=null;P.look.expr='n';
 await say(P,'…Okay. Big day tomorrow. Time to get some sleep.','n','Puncher');
 setSave({level:3});banner('Level 2 cleared!');
 await new Promise(res=>{G.busy=false;WLD.noGoal=true;setObj('Go to bed');WLD.spots=[{x:1255,y:432,r:105,label:'Sleep',mh:150,mark:'Z',fn(){if(G.busy)return;this.off=true;G.busy=true;$('#act').classList.remove('on');res()}}]});
 await sleepNow();await level3()}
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
/* ===================== LEVEL 2/3 : new maps (farmhouse, morning, road, training center) ===================== */
function mkCanvas(){const s=COARSE?.75:1,k=document.createElement('canvas');k.width=Math.round(WW*s);k.height=Math.round(WH*s);const g=k.getContext('2d');g.scale(s,s);g.lineJoin=g.lineCap='round';return[k,g]}
function roomBase(g,W,H,o){g.fillStyle=o.floor;g.fillRect(0,0,W,H);
 if(o.tile){g.fillStyle=o.fl2;for(let y=205,r=0;y<H;y+=80,r++)for(let x=(r%2)*80;x<W;x+=160)g.fillRect(x,y,80,Math.min(80,H-y))}
 else{g.strokeStyle=o.fl2;g.lineWidth=2;for(let y=205,r=0;y<H;y+=46,r++){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=(r%2)*80;x<W;x+=160){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+46);g.stroke()}}}
 doodles(g,W,H,Math.round(W/240),0,W,240,H);g.fillStyle=o.wall;g.fillRect(0,0,W,205);ruled(g,W,205,40,.12);g.strokeStyle=o.wl2;g.lineWidth=14;for(let x=10;x<W;x+=62){g.beginPath();g.moveTo(x,0);g.lineTo(x,196);g.stroke()}
 g.fillStyle='rgba(42,37,30,.07)';g.fillRect(0,150,W,46);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(0,148,W,3);
 cut(g,()=>{g.beginPath();g.rect(-10,192,W+20,16)},'#B8825A',2.6,1);WLD.cols.push({x:0,y:0,w:W,h:205})}
function roomEnd(g,k){g.strokeStyle=INK;g.lineWidth=6;g.strokeRect(0,0,WW,WH);sketchWorld(g,k)}
function helmetProp(g,x,y,sc=1,H=PHELM){g.save();g.translate(x,y);g.scale(sc,sc);for(const sx of[-34,22])cut(g,()=>{g.beginPath();rrp(g,sx,-14,12,36,5)},H.a,2.4,0);
 cut(g,()=>{g.beginPath();g.moveTo(-26,10);g.bezierCurveTo(-30,-42,30,-42,26,10);g.closePath()},H.a,2.8,1);g.fillStyle='#FBF8F0';g.font=`700 20px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText(H.t,0,-14);
 cut(g,()=>{g.beginPath();rrp(g,-28,-4,56,13,3)},'#EFE9DA',2.4,0);g.restore()}
/* ---- Catcher's farmhouse (enterable): the salad is hidden somewhere in here ---- */
const FARM_SPOTS=[
 {id:'cupboard',x:330,y:262,msg:'Only dusty plates and one lonely spoon.',mh:150},
 {id:'fridge',x:135,y:262,mh:190},
 {id:'table',x:630,y:552,msg:'A weather log and a cold cup of tea. No salad.',mh:130},
 {id:'shelf',x:900,y:262,msg:'Cloud atlases and almanacs… zero vegetables.',mh:190},
 {id:'sofa',x:935,y:578,msg:'Cushions, crumbs and one very old sock.',mh:150},
 {id:'wardrobe',x:1260,y:272,msg:'Raincoats. Eleven raincoats. A meteorologist\'s dream!',mh:200},
 {id:'bed',x:1510,y:632,msg:'A dusty telescope and a barometer. Still no salad.',mh:120}];
function buildFarm(){const[k,g]=mkCanvas();roomBase(g,WW,WH,{floor:'#D8B988',fl2:'#B8955E',wall:'#F1E6CB',wl2:'#E4D6B2'});
 for(const wx of[640,1130,1520]){g.save();g.translate(wx,100);furn(g,-56,-60,112,110,6,'#BFD7EA');g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(0,-60);g.lineTo(0,50);g.moveTo(-56,-5);g.lineTo(56,-5);g.stroke();g.restore()}
 /* the weather chart: he never forgot his dream */
 g.save();g.translate(1640,112);cut(g,()=>{g.beginPath();rrp(g,-44,-62,88,118,6)},SHEET,2.6,1);cut(g,()=>{g.beginPath();g.arc(-10,-30,13,0,TAU)},'#F2C230',2,0);cut(g,()=>{g.beginPath();g.arc(8,-20,14,PI*.5,PI*1.5);g.arc(22,-26,12,PI*1.1,PI*1.9);g.lineTo(22,-8);g.closePath()},'#DDE6EC',2,0);g.fillStyle=INK;g.font=`700 15px ${FT}`;g.textAlign='center';g.fillText('FORECAST',0,26);g.fillText('☀ ☁ ☂',0,46);g.restore();
 /* fridge */
 furn(g,90,66,92,156,10,'#DDE6EC');g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(92,128);g.lineTo(180,128);g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(166,84);g.lineTo(166,112);g.moveTo(166,142);g.lineTo(166,178);g.stroke();cut(g,()=>{g.beginPath();rrp(g,102,86,26,20,3)},'#F2C230',1.6,0);addRect(90,66,92,156);
 /* counter + stove */
 furn(g,200,120,270,100,8,'#B8825A');cut(g,()=>{g.beginPath();rrp(g,200,120,270,26,8)},'#E4DAC6',2.4,0);for(const bx of[250,330])cut(g,()=>{g.beginPath();g.ellipse(bx,134,20,6,0,0,TAU)},'#5A5A62',1.8,0);g.strokeStyle=INK;g.lineWidth=2;for(const dx of[200,288,376])g.strokeRect(dx+4,158,84,56);addRect(200,120,270,100);
 /* table + chairs */
 for(const cx of[540,720])cut(g,()=>{g.beginPath();rrp(g,cx-24,484,48,40,8)},'#9C6B43',2.4,1);furn(g,500,400,260,92,14,'#B8825A');cut(g,()=>{g.beginPath();g.ellipse(600,444,28,9,0,0,TAU)},SHEET,2,0);cut(g,()=>{g.beginPath();rrp(g,670,432,40,26,5)},'#E4DAC6',2,0);addRect(500,400,260,92);
 /* bookshelf */
 furn(g,800,50,200,172,8,'#9C6B43');for(let r=0;r<3;r++){const y=64+r*54;g.fillStyle='#7B5233';g.fillRect(808,y+40,184,6);for(let i=0;i<11;i++){g.fillStyle=['#D4503C','#3D6FB5','#F2C230','#7C9A72','#B6A6E8'][(i+r)%5];g.fillRect(814+i*16,y+8+((i*7)%9),12,32-((i*7)%9));g.strokeStyle=INK;g.lineWidth=1.4;g.strokeRect(814+i*16,y+8+((i*7)%9),12,32-((i*7)%9))}}addRect(800,50,200,172);
 /* rug + sofa */
 g.save();g.translate(940,520);g.scale(1,.4);cut(g,()=>{g.beginPath();g.arc(0,0,210,0,TAU)},'#E58B7B',2.6,0);g.strokeStyle=SHEET;g.lineWidth=7;g.beginPath();g.arc(0,0,168,0,TAU);g.stroke();g.restore();
 furn(g,820,420,230,100,18,'#9AB6A0');cut(g,()=>{g.beginPath();rrp(g,836,456,198,56,12)},'#B2CBB7',2.4,0);addRect(820,420,230,100);
 /* wardrobe */
 furn(g,1190,60,140,172,8,'#9C6B43');g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(1260,62);g.lineTo(1260,230);g.stroke();cut(g,()=>{g.beginPath();g.arc(1250,150,4,0,TAU)},'#F2C230',1.4,0);cut(g,()=>{g.beginPath();g.arc(1270,150,4,0,TAU)},'#F2C230',1.4,0);addRect(1190,60,140,172);
 /* bed */
 furn(g,1380,430,260,150,12,'#9C6B43');cut(g,()=>{g.beginPath();rrp(g,1392,444,236,126,10)},'#9AB6D4',2.4,0);cut(g,()=>{g.beginPath();rrp(g,1404,452,72,38,10)},'#F7F3EA',2.2,0);cut(g,()=>{g.beginPath();rrp(g,1380,430,260,28,12)},'#B8825A',2.4,0);addRect(1380,430,260,150);
 /* front door */
 furn(g,150,730,100,70,6,'#8B5A3C');cut(g,()=>{g.beginPath();g.arc(232,770,5,0,TAU)},'#F2C230',1.4,0);cut(g,()=>{g.beginPath();rrp(g,134,692,132,28,8)},'#E58B7B',2.2,0);
 roomEnd(g,k);return k}
/* ---- the road to the Ultra League Training Center ---- */
function buildRoad(){const[k,g]=mkCanvas();g.fillStyle='#DDE3C8';g.fillRect(0,0,WW,WH);ruled(g,WW,WH,120,.2);doodles(g,WW,WH,40);
 g.save();for(let i=0;i<300;i++){const x=R(i*3.7)*WW,y=R(i*5.1)*WH;g.globalAlpha=.4;g.strokeStyle='#7C9A72';g.lineWidth=1.8;g.beginPath();g.moveTo(x-4,y);g.lineTo(x-6,y-8);g.moveTo(x,y);g.lineTo(x,y-11);g.moveTo(x+4,y);g.lineTo(x+6,y-8);g.stroke()}g.restore();
 cut(g,()=>{g.beginPath();g.rect(-20,360,WW+40,260)},'#CFC8B5',2.8,1);cut(g,()=>{g.beginPath();g.rect(-20,300,WW+40,60)},'#E7E0CC',2.4,0);cut(g,()=>{g.beginPath();g.rect(-20,620,WW+40,60)},'#E7E0CC',2.4,0);
 g.strokeStyle='#E9E3D0';g.lineWidth=5;g.setLineDash([32,26]);g.beginPath();g.moveTo(0,490);g.lineTo(WW,490);g.stroke();g.setLineDash([]);
 for(const cx of[900,1750]){g.fillStyle='#FBF8F0';for(let i=0;i<7;i++)g.fillRect(cx+i*18,364,10,252)}
 const pal=['#F4E3C1','#E7D9C4','#DDE6DA','#E8D5D5','#D9E1EC'],rf=['#C8503C','#4A4F5C','#C9962E','#6E7F9A','#7C9A72'];
 /* Heavyhitter's house where the morning ends */
 building(g,{x:40,y:100,w:230,h:170,fill:'#F4E3C1',roof:'#C8503C',sd:99,sign:'',tall:20});addRect(30,70,250,215);
 let n=0;for(const x of[380,640,900,1160,1420,1680,1940]){n++;const b={x,y:112,w:170+(n*23)%50,h:158,fill:pal[n%5],roof:rf[(n*2)%5],sd:n*13,sign:['BAKERY','CAFE','BOOKS','TOYS','MARKET','DINER','FLORIST'][n%7],tall:(n%3)*12};building(g,b);addRect(b.x-8,b.y-30,b.w+16,b.h+30)}
 n=0;for(const x of[420,780,1130,1500,1880]){n++;const b={x,y:720,w:180,h:150,fill:pal[(n+2)%5],roof:rf[(n*3)%5],sd:n*17,sign:['GYM','JUICE','SHOES','PIZZA','SPORTS'][n%5],tall:(n%2)*16};building(g,b);addRect(b.x-8,b.y-30,b.w+16,b.h+30)}
 /* lamps */
 for(let lx=200;lx<2400;lx+=240){for(const ly of[330,650]){g.save();g.translate(lx,ly);g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(0,-52);g.stroke();cut(g,()=>{g.beginPath();g.arc(0,-60,10,0,TAU)},'#FFF3C4',2.2,0);g.restore();WLD.cols.push({cx:lx,cy:ly-6,r:7})}}
 /* trees */
 const tl=[];for(let t=0;t<60;t++){const x=R(t*9.1)*WW+10,y=R(t*6.3)*WH;if(y>290&&y<700)continue;if(x<300&&y<300)continue;if(x>2440&&x<3160&&y<340)continue;let bad=0;for(const b of WLD.cols)if(b.w&&x>b.x-30&&x<b.x+b.w+30&&y>b.y-30&&y<b.y+b.h+60)bad=1;if(!bad)tl.push({x,y,s:.8+R(t)*.7,col:pick(['#9DB88A','#7C9A72','#B3C79F']),sd:t,pine:t%3===0})}
 tl.sort((a,b)=>a.y-b.y);for(const t of tl){drawTree(g,{pine:t.pine,s:t.s*.8,ph:0,sw:0,col:t.col,sd:t.sd},t.x,t.y,1,0,0);WLD.cols.push({cx:t.x,cy:t.y-8,r:16*t.s})}
 /* ULTRA LEAGUE TRAINING CENTER */
 const X=2480;cut(g,()=>{g.beginPath();g.rect(X,40,640,262)},'#EDE5D2',3,1);cut(g,()=>{g.beginPath();g.rect(X-24,6,688,56)},'#2E78C8',3,1);
 for(let i=0;i<14;i++){g.fillStyle=i%2?SHEET:'#D4503C';g.beginPath();g.moveTo(X-20+i*49,62);g.lineTo(X+4+i*49,62);g.lineTo(X-8+i*49,84);g.closePath();g.fill();g.strokeStyle=INK;g.lineWidth=1.8;g.stroke()}
 cut(g,()=>{g.beginPath();rrp(g,X+90,98,460,86,10)},SHEET,3,1);g.fillStyle=INK;g.textAlign='center';g.textBaseline='middle';g.font=`700 56px ${FT}`;g.fillText('ULTRA LEAGUE',X+320,132);g.font=`700 26px ${FT}`;g.fillStyle=ACC;g.fillText('TRAINING CENTER',X+320,168);
 for(const wx of[X+30,X+540]){cut(g,()=>{g.beginPath();rrp(g,wx,200,70,56,6)},'#DFE8EE',2.4,0)}
 glove(g,X+66,134,30,-.3,'#D4503C');glove(g,X+574,134,30,.3,'#3D6FB5');
 cut(g,()=>{g.beginPath();rrp(g,X+270,196,100,106,6)},'#8B5A3C',2.8,1);g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(X+320,198);g.lineTo(X+320,302);g.stroke();
 for(let i=0;i<7;i++){g.fillStyle=i%2?SHEET:'#D4503C';g.fillRect(X+250+i*20,178,20,18)}g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(X+250,178,140,18);
 addRect(X-30,0,700,306);
 roomEnd(g,k);return k}
/* ---- inside the Ultra League Training Center ---- */
function buildCenter(){const[k,g]=mkCanvas();roomBase(g,WW,WH,{floor:'#EAE2D0',fl2:'#DFD5BD',wall:'#DCE3EC',wl2:'#CBD5E1',tile:1});
 cut(g,()=>{g.beginPath();rrp(g,WW/2-360,34,720,104,12)},'#2E78C8',3,1);g.fillStyle=SHEET;g.textAlign='center';g.textBaseline='middle';g.font=`700 54px ${FT}`;g.fillText('ULTRA LEAGUE',WW/2,70);g.font=`700 28px ${FT}`;g.fillText('TRAINING CENTER',WW/2,112);
 glove(g,WW/2-300,86,28,-.3,'#D4503C');glove(g,WW/2+300,86,28,.3,'#F2C230');
 for(let i=0;i<26;i++){g.fillStyle=i%2?SHEET:'#D4503C';g.beginPath();g.moveTo(40+i*90,150);g.lineTo(80+i*90,150);g.lineTo(60+i*90,184);g.closePath();g.fill();g.strokeStyle=INK;g.lineWidth=1.8;g.stroke()}
 g.save();g.translate(1010,92);g.scale(.62,.62);furn(g,-122,-42,244,154,12,'#4A4F5C');cut(g,()=>{g.beginPath();rrp(g,-104,-26,208,122,8)},'#DDEBF4',2.4,0);g.drawImage(sprite(RAM_POSTER),-62,10,124,108);g.restore();
 /* punching bags */
 for(const bx of[320,430,540,650]){g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(bx,205);g.lineTo(bx,262);g.stroke();cut(g,()=>{g.beginPath();rrp(g,bx-24,258,48,118,16)},bx%220<110?'#D4503C':'#3D6FB5',2.8,1);cut(g,()=>{g.beginPath();rrp(g,bx-24,300,48,14)},SHEET,2,0);WLD.cols.push({cx:bx,cy:362,r:28})}
 /* benches + weights */
 for(const wy of[560,650]){cut(g,()=>{g.beginPath();rrp(g,170,wy,210,24,8)},'#5A5A62',2.6,1);for(const wx of[160,380]){cut(g,()=>{g.beginPath();rrp(g,wx-6,wy-14,16,52,4)},'#2A251E',2,0)}WLD.cols.push({x:160,y:wy-6,w:236,h:40})}
 for(let i=0;i<4;i++){cut(g,()=>{g.beginPath();rrp(g,760+i*70,560,42,66,8)},['#D4503C','#3D6FB5','#F2C230','#7C9A72'][i],2.4,1)}WLD.cols.push({x:752,y:552,w:290,h:82});
 /* mats near the entrance + door */
 cut(g,()=>{g.beginPath();rrp(g,120,770,300,140,12)},'#7FB5D8',2.6,0);furn(g,170,1040,140,60,6,'#8B5A3C');
 /* boxing ring */
 furn(g,1350,720,920,60,6,'#3D6FB5');furn(g,1370,350,880,400,16,'#F2EBDA');cut(g,()=>{g.beginPath();rrp(g,1410,390,800,320,10)},'#E9DFC9',2.4,0);
 g.fillStyle='rgba(212,80,60,.22)';g.beginPath();g.ellipse(1810,550,150,95,0,0,TAU);g.fill();g.fillStyle=INK;g.globalAlpha=.55;g.font=`700 46px ${FT}`;g.fillText('UL',1810,552);g.globalAlpha=1;
 for(const[ry,rc]of[[366,'#D4503C'],[384,SHEET],[402,'#3D6FB5']]){g.strokeStyle=INK;g.lineWidth=8;g.beginPath();g.moveTo(1388,ry);g.lineTo(2232,ry);g.stroke();g.strokeStyle=rc;g.lineWidth=4.5;g.stroke()}
 for(const[px,py]of[[1378,356],[2242,356],[1378,720],[2242,720]]){cut(g,()=>{g.beginPath();g.arc(px,py,14,0,TAU)},'#5A5A62',2.6,1)}
 cut(g,()=>{g.beginPath();rrp(g,1790,752,130,30,6)},'#C9B28A',2.6,1);
 WLD.cols.push({x:1360,y:340,w:910,h:50},{x:1350,y:340,w:34,h:440},{x:2250,y:340,w:34,h:440},{x:1350,y:728,w:456,h:56},{x:1906,y:728,w:378,h:56});
 /* right wall bits */
 for(const[sx,sy,c]of[[2330,260,'#F2C230'],[2330,340,'#7C9A72']]){cut(g,()=>{g.beginPath();rrp(g,sx-10,sy,60,64,6)},c,2.4,1)}
 roomEnd(g,k);return k}
/* ===================== flows: farmhouse search, night, morning, road, training center ===================== */
const PUN_H=()=>Object.assign({},PUNCH_LOOK,{helm:PHELM});
function exitDoor(res,snd='door'){return()=>{if(G.busy)return;G.busy=true;$('#act').classList.remove('on');sfx(snd);setTimeout(res,snd==='knock'?900:350)}}
async function tweenP(P,x,y,d){const x0=P.x,y0=P.y,t0=performance.now();P.walk=true;P.face=x>=P.x?1:-1;await new Promise(r=>{const f=()=>{const u=Math.min(1,(performance.now()-t0)/(d*1000));P.x=lerp(x0,x,u);P.y=lerp(y0,y,u);P.vx=P.vy=0;u<1?requestAnimationFrame(f):r()};f()});P.walk=false}
async function farmSearch(){let res;const pr=new Promise(r=>res=r);let tries=0;
 const spots=FARM_SPOTS.map(s=>({x:s.x,y:s.y,r:78,label:'Search',mh:s.mh,fn(){if(G.busy)return;const P=WLD.p;this.off=true;tries++;sfx('pop');
  if(s.id==='fridge'){G.busy=true;$('#act').classList.remove('on');sfx('ding');sparkle(WLD.fx,s.x,s.y-100,18);burst(WLD.fx,s.x,s.y-120,24,['#7C9A72','#9AD1A0','#D4503C'],220);P.look.expr='h';P.salad=true;banner('Found the salad!');for(const o of WLD.spots)o.off=true;
   setTimeout(()=>{G.busy=false;P.look.expr='n';WLD.noGoal=false;GOAL={x:200,y:722,w:140,h:60};WLD.label='Leave';setObj("Take the salad to Heavyhitter's");WLD.onGoal=exitDoor(res)},1700)}
  else{toast(s.msg+(tries===3?' Something cold and green…':''),2800);fxp(WLD.fx,{k:'text',x:s.x,y:s.y-110,vy:-20,l:1.1,s:'Nope!',sz:24,col:'#D4503C'})}}}));
 await wipe(async()=>{startWorld(200,670,{map:'farm',who:'Catcher',noGoal:true,spots,obj:'Find the salad: search your farmhouse',hint:COARSE?'Walk up to furniture and tap Search':'Walk up to furniture and press Space to search'})});
 await pr}
/* the walk back to the farm, the search of the farmhouse, then back to Heavyhitter's door */
async function tripSalad(){let res,pr=new Promise(r=>res=r);
 await wipe(async()=>{startWorld(3420,700,{map:'town',who:'Catcher',goal:{x:380,y:1030,w:140,h:80},obj:'Walk back to your farm',label:'Go inside',hint:'Your farm is far to the left. The salad is somewhere inside!',onGoal:exitDoor(res)})});await pr;
 await farmSearch();
 pr=new Promise(r=>res=r);
 await wipe(async()=>{startWorld(380,1075,{map:'town',who:'Catcher',obj:"Bring the salad to Heavyhitter's",label:'Knock',hint:"Back to Heavyhitter's house!",onGoal:exitDoor(res,'knock')});WLD.p.salad=true});await pr}
async function sleepNow(){const P=WLD.p;G.busy=true;WLD.spots=[];$('#act').classList.remove('on');P.noCol=true;
 await tweenP(P,1255,322,.7);P.rot=-1.5;P.face=1;P.look.expr='z';WLD.nightT=.78;
 for(let i=0;i<3;i++){fxp(WLD.fx,{k:'text',x:P.x+36+i*16,y:P.y-60-i*30,vy:-26,l:1.9,s:'Z',sz:28+i*9,col:'#6E7F9A'});await sleepMs(640)}
 await sleepMs(700)}
function cerealDraw(g,eaten){g.save();g.translate(565,456);cut(g,()=>{g.beginPath();g.ellipse(0,0,30,9,0,0,TAU)},SHEET,2.2,1);if(!eaten){const cs=['#F2C230','#D4503C','#9AD1A0','#E58B7B'];for(let i=0;i<14;i++){g.fillStyle=cs[i%4];g.beginPath();g.arc(-18+(i*7)%36,-3+((i*5)%4)-2,3.4,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=1;g.stroke()}}
 g.restore();cut(g,()=>{g.beginPath();rrp(g,640,396,46,64,4)},'#F2C230',2.4,1);g.fillStyle=ACC;g.font=`700 12px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('CRUNCH',663,420);cut(g,()=>{g.beginPath();g.arc(663,438,9,0,TAU)},'#D4503C',1.8,0)}
async function morningScene(){let res;const pr=new Promise(r=>res=r);let ate=false,got=false;
 const done=()=>{if(ate&&got){WLD.noGoal=false;GOAL={x:300,y:716,w:140,h:60};WLD.label='Head out';setObj('Head to the Ultra League Training Center');toast('Now head out the front door!',2800);WLD.onGoal=exitDoor(res)}else setObj(ate?'Grab your headgear':'Eat your cereal')};
 const spots=[
  {x:565,y:556,r:100,label:'Eat cereal',mh:150,mark:'!',draw(g){cerealDraw(g,ate)},fn(){if(G.busy)return;G.busy=true;this.off=true;$('#act').classList.remove('on');const P=WLD.p;(async()=>{P.face=1;for(let i=0;i<3;i++){sfx('pop');fxp(WLD.fx,{k:'text',x:P.x,y:P.y-110,vy:-26,l:.8,s:'Crunch!',sz:26,col:'#D4503C'});P.sq=.1;await sleepMs(520)}ate=true;P.look.expr='h';sparkle(WLD.fx,P.x,P.y-60,10);await sleepMs(450);P.look.expr='n';G.busy=false;done()})()}},
  {x:1480,y:184,r:100,label:'Grab headgear',mh:150,mark:'!',draw(g){if(!got)helmetProp(g,1480,98,.9)},fn(){if(G.busy)return;const P=WLD.p;got=true;this.off=true;P.look=Object.assign({},P.look,{helm:PHELM});sfx('tada');sparkle(WLD.fx,P.x,P.y-70,16);burst(WLD.fx,P.x,P.y-90,22,['#B8342A','#F2C230','#FBF8F0'],220);banner('Headgear on!');done()}}];
 await wipe(async()=>{D.on=false;startWorld(1255,432,{map:'house',morning:true,who:'Puncher',noGoal:true,spots,obj:'Eat cereal · grab your headgear',hint:COARSE?'Left stick to walk · tap the button near objects':'WASD to walk · Space to use things'});G.busy=true},'The next morning…');
 await say(WLD.p,'Mom and Dad left early. Cereal first, then my headgear!','n','Puncher');G.busy=false;await pr}
async function roadWalk(){let res;const pr=new Promise(r=>res=r);track('lobby');
 await wipe(async()=>{startWorld(150,338,{map:'road',who:'Puncher',look:PUN_H(),goal:{x:2800,y:350,w:200,h:60},obj:'Walk to the Ultra League Training Center',label:'Enter',hint:COARSE?'Left stick to walk · follow the arrow':'WASD / arrows to walk · follow the arrow',onGoal:exitDoor(res)});banner('Off to the Training Center')});await pr}
async function meetFriends(){const P=WLD.p,K=WLD.npcs.find(n=>n.id==='Knuckleshot'),O=WLD.npcs.find(n=>n.id==='One-Two');
 P.face=1;WLD.zoomT=1.45;WLD.camT={x:(P.x+O.x)/2,y:K.y-80};await sleepMs(800);
 await say(K,'There he is! Late again, Puncher.','k','Knuckleshot');
 await say(P,'Sorry! I ate my cereal, then I couldn\'t find my headgear.','h','Puncher');
 await say(O,'One… two… we waited exactly five minutes. A record for him.','u','One-Two');
 await say(P,'Whoa… the whole city came to train today.','o','Puncher');
 await say(K,'Yep. Season\'s close. Listen: Valkyrie is waiting for us in the boxing ring.','k','Knuckleshot');
 await say(P,'Coach Valkyrie is already in the ring?','o','Puncher');
 await say(K,'Hope you stretched. Come on!','k','Knuckleshot');
 P.look.expr='n';WLD.zoomT=1;WLD.camT=null}
async function centerWalk(){let res;const pr=new Promise(r=>res=r);
 await wipe(async()=>{startWorld(250,1000,{map:'center',who:'Puncher',look:PUN_H(),goal:{x:545,y:955,w:200,h:60},obj:'Find Knuckleshot and One-Two',label:'Talk',hint:COARSE?'Left stick to walk':'WASD / arrows to walk',
  onGoal:()=>{if(G.busy)return;G.busy=true;$('#act').classList.remove('on');meetFriends().then(()=>{GOAL={x:1855,y:815,w:160,h:60};WLD.label='Enter ring';setObj('Step into the boxing ring');WLD.onGoal=exitDoor(res);G.busy=false;toast('The ring is on the right: follow the arrow!',3000)})}});banner('Ultra League Training Center')});await pr}
/* ===================== the ring: cutscene + the Valkyrie fight ===================== */
function bgRing(g,t){g.fillStyle='#DCE3EC';g.fillRect(-500,-300,1960,1140);
 g.save();g.globalAlpha=.16;g.fillStyle='#FFF3C4';for(const sx of[140,480,820]){g.beginPath();g.moveTo(sx-20,-80);g.lineTo(sx+20,-80);g.lineTo(sx+150+Math.sin(t+sx)*20,380);g.lineTo(sx-150+Math.sin(t+sx)*20,380);g.closePath();g.fill()}g.restore();
 furn(g,170,-70,620,86,12,'#2E78C8');g.fillStyle=SHEET;g.font=`700 54px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('ULTRA LEAGUE',480,-26);
 for(let i=-9;i<28;i++){const x=i*56+((i*13)%9),b=Math.sin(t*3.2+i*1.7)*4,y=158+((i*7)%3)*10+b,col=['#F4A261','#6FB1D8','#B6A6E8','#E9A8C4','#9AD1A0','#E7D26B'][((i%6)+6)%6];cut(g,()=>{g.beginPath();rrp(g,x-24,y+16,48,70,10)},col,2.2,0);cut(g,()=>{g.beginPath();g.arc(x,y,20,0,TAU)},col,2.2,0);g.fillStyle=INK;g.beginPath();g.arc(x-7,y-2,2.4,0,TAU);g.arc(x+7,y-2,2.4,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(x,y+6,6,.2,PI-.2);g.stroke()}
 cut(g,()=>{g.beginPath();g.rect(-500,296,1960,520)},'#EFE6D0',2.8,1);
 for(const[ry,rc]of[[214,'#D4503C'],[250,SHEET],[286,'#3D6FB5']]){g.strokeStyle=INK;g.lineWidth=9;g.beginPath();g.moveTo(-500,ry);g.lineTo(1460,ry);g.stroke();g.strokeStyle=rc;g.lineWidth=5;g.stroke()}
 for(const px of[-30,990])cut(g,()=>{g.beginPath();rrp(g,px-9,190,18,130,6)},'#5A5A62',2.6,1);
 g.fillStyle='rgba(212,80,60,.16)';g.beginPath();g.ellipse(480,560,280,70,0,0,TAU);g.fill();g.fillStyle=INK;g.globalAlpha=.35;g.font=`700 70px ${FT}`;g.fillText('UL',480,558);g.globalAlpha=1;
 cut(g,()=>{g.beginPath();g.rect(-500,660,1960,200)},'#3D6FB5',2.8,1)}
async function ringScene(){
 await wipe(async()=>{G.busy=false;toCut();WLD.p=null;sceneStart(bgRing,{});D.camY=100;track('lobby')});
 const val=actor('Valkyrie',VAL_LOOK,780,480,1.9,-1),pun=actor('Puncher',PUN_H(),-120,480,1.9,1),kn=actor('Knuckleshot',KNU_LOOK,-230,480,1.9,1),on=actor('One-Two',ONE_LOOK,-340,480,1.9,1);
 val.look.expr='n';await wait(.5);await Promise.all([go(pun,390,480,200),go(kn,250,480,200),go(on,120,480,200)]);
 await say(val,'Welcome to the ring, boys. Right on time.','n','Valkyrie');
 await say(val,'Your lesson today is simple: you will fight me.','n','Valkyrie');
 express(val,'p');await say(val,'And I am going to use 100% of my power.','p','Valkyrie');
 express(pun,'o');shake(10);emote(pun,'!',1.4);hop(pun,140);sfx('hurt');await go(pun,330,480,260);
 await say(pun,'A-a hundred percent?! But I only just had cereal!','o','Puncher');
 express(kn,'k');await say(kn,'Relax, Puncher. Honestly? Even I could beat Valkyrie.','k','Knuckleshot');
 emote(on,'…',1.6);await wait(.8);
 express(val,'p');val.face=-1;await go(val,330,480,170);shake(8);express(kn,'o');emote(kn,'!!',1.6);hop(kn,120);
 await say(val,'…Say that again, Knuckleshot.','p','Valkyrie');
 await say(kn,'I-it was a joke! A joke! Ha… ha… Great joke, right?','o','Knuckleshot');
 await say(on,'He\'s joking. He\'s always joking. Please don\'t hit him.','u','One-Two');
 express(kn,'k');await go(val,720,480,150);val.face=-1;express(val,'n');
 await say(val,'Hmph. Rules: three rounds, twenty seconds each. My punches hit for 400, then 530, then 795.','n','Valkyrie');
 await say(val,'Block when you must, hit me when you can. I can\'t be knocked out, so all you have to do is survive.','n','Valkyrie');
 await say(val,'I\'m a little faster than you, but I\'m not so good at turning. Remember that.','v','Valkyrie');
 express(pun,'p');await say(pun,'…Okay. Let\'s do this.','p','Puncher');
 await startFight()}
/* ---- the fight itself ---- */
const FG={P:null,V:null,round:0,t:0,state:'',dealt:0,rs:0,fx:[],bg:null,atkReq:0,relAng:null,blk:false,cx:500,cy:430,shake:0,done:null,total:0,freeze:0,hype:0,combo:0,comboT:0,crowd:[],flash:0,kick:0};
/* Puncher's real kit: 2 ammo pills (0.4s each), a .24s double-jab (two 600 hits) inside a ±0.55 rad cone; Valkyrie takes 22% of it */
const FR={dmg:[400,530,795],sp:[245,255,266],om:[2.1,2.3,2.5],wt:[.2,.17,.14],cd:[.45,.38,.3]},AR={x0:150,x1:850,y0:270,y1:610},REACH=112,TAKE=.13,AMMO=2,RECH=.4,CONE=.55;
const angD=(a,b)=>{let d=a-b;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return d};
function buildArena(){const s=COARSE?.75:1,k=document.createElement('canvas');k.width=Math.round(1000*s);k.height=Math.round(760*s);const g=k.getContext('2d');g.scale(s,s);g.lineJoin=g.lineCap='round';
 g.fillStyle='#D9E0EA';g.fillRect(0,0,1000,760);g.fillStyle='#E6ECF3';for(let y=0;y<760;y+=80)for(let x=(y/80%2)*80;x<1000;x+=160)g.fillRect(x,y,80,80);
 /* back wall + banners + spotlights */
 g.fillStyle='#3B4A66';g.fillRect(0,0,1000,86);g.fillStyle='#4C5E80';for(let x=0;x<1000;x+=100)g.fillRect(x+6,10,88,64);
 for(const bx of[110,890]){cut(g,()=>{g.beginPath();g.moveTo(bx-46,0);g.lineTo(bx+46,0);g.lineTo(bx+46,120);g.lineTo(bx,100);g.lineTo(bx-46,120);g.closePath()},'#D4503C',2.8,1);glove(g,bx,50,22,bx<500?-.3:.3,SHEET);g.fillStyle=SHEET;g.font=`700 16px ${FT}`;g.textAlign='center';g.fillText('UL',bx,100)}
 cut(g,()=>{g.beginPath();rrp(g,330,14,340,56,10)},'#2E78C8',3,1);g.fillStyle=SHEET;g.font=`700 34px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('ULTRA LEAGUE',500,43);
 g.save();g.globalAlpha=.1;g.fillStyle='#FFF3C4';for(const sx of[240,500,760]){g.beginPath();g.moveTo(sx-14,80);g.lineTo(sx+14,80);g.lineTo(sx+190,700);g.lineTo(sx-190,700);g.closePath();g.fill()}g.restore();
 /* ring: apron, canvas, ropes, pads */
 g.save();g.globalAlpha=.2;g.fillStyle=INK;g.beginPath();g.ellipse(500,690,470,34,0,0,TAU);g.fill();g.restore();
 cut(g,()=>{g.beginPath();rrp(g,70,160,860,530,18)},'#3D6FB5',3,1);cut(g,()=>{g.beginPath();rrp(g,70,640,860,50,10)},'#2E5C9E',2.6,0);g.fillStyle=SHEET;g.font=`700 30px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('ULTRA LEAGUE · TRAINING CENTER',500,666);
 cut(g,()=>{g.beginPath();rrp(g,88,176,824,462,10)},'#F2EBDA',2.6,0);g.strokeStyle='rgba(42,37,30,.07)';g.lineWidth=2;for(let x=120;x<900;x+=44){g.beginPath();g.moveTo(x,180);g.lineTo(x,634);g.stroke()}
 g.fillStyle='rgba(212,80,60,.16)';g.beginPath();g.ellipse(500,430,230,130,0,0,TAU);g.fill();g.strokeStyle='rgba(212,80,60,.5)';g.lineWidth=5;g.beginPath();g.ellipse(500,430,230,130,0,0,TAU);g.stroke();g.fillStyle=INK;g.globalAlpha=.28;g.font=`700 96px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('UL',500,432);g.globalAlpha=1;
 for(const[o,rc]of[[0,'#D4503C'],[14,SHEET],[28,'#3D6FB5']]){const yy=192+o*.6,yb=628-o*.0;g.lineWidth=9;g.strokeStyle=INK;g.beginPath();g.moveTo(112,yy);g.lineTo(888,yy);g.moveTo(112,yy);g.lineTo(112,628);g.moveTo(888,yy);g.lineTo(888,628);g.stroke();g.lineWidth=4.6;g.strokeStyle=rc;g.stroke();g.lineWidth=1.6;g.strokeStyle='rgba(255,255,255,.6)';g.beginPath();g.moveTo(120,yy-1.5);g.lineTo(880,yy-1.5);g.stroke()}
 g.lineWidth=9;g.strokeStyle=INK;g.beginPath();g.moveTo(112,628);g.lineTo(888,628);g.stroke();g.lineWidth=4.6;g.strokeStyle='#D4503C';g.stroke();
 for(const[px,py,pc]of[[112,192,'#D4503C'],[888,192,'#3D6FB5'],[112,628,'#3D6FB5'],[888,628,'#D4503C']]){cut(g,()=>{g.beginPath();rrp(g,px-17,py-24,34,60,10)},pc,2.8,1);cut(g,()=>{g.beginPath();g.arc(px,py-2,9,0,TAU)},'#8A8D93',2,0);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.beginPath();g.moveTo(px-9,py-18);g.lineTo(px-9,py+24);g.stroke()}
 /* stools + water bottles in two corners */
 for(const[sx,sy]of[[30,300],[970,300]]){cut(g,()=>{g.beginPath();rrp(g,sx-20,sy,40,34,8)},'#B8825A',2.4,1);cut(g,()=>{g.beginPath();rrp(g,sx-6,sy-26,12,26,4)},'#9AD1F2',2,0)}
 g.strokeStyle=INK;g.lineWidth=6;g.strokeRect(0,0,1000,760);sketchWorld(g,k);return k}
function startFight(){return new Promise(res=>{
 wipe(async()=>{D.on=false;toCut();G.mode='fight';app.classList.remove('cut');app.classList.add('playing','fight');$('#mini').style.display='none';setObj('Survive 3 rounds');
  const hpm=10990;FG.bg=buildArena();
  FG.P={x:330,y:450,vx:0,vy:0,face:1,look:PUN_H(),s:1.3,ph:0,walk:false,sq:0,hp:hpm,max:hpm,lag:hpm,inv:0,hurt:0,blk:false,rot:0,ammo:AMMO,ammoT:0,jab:null,hand:0,aim:0,aimOn:false,pillShake:0};
  FG.V={x:670,y:450,face:-1,look:Object.assign({},VAL_LOOK,{expr:'p'}),s:1.3,ph:0,walk:false,sq:0,h:PI,st:'chase',t:0,cd:.8,orb:0,lw:0,lh:0,lx:0,ly:0,jab:null,hand:0,rot:0};
  FG.crowd=[];for(let i=0;i<30;i++){const top=i<14,side=i>=14&&i<22,l={col:pick(BODY),hair:0,expr:'n',seed:(Math.random()*40|0)+20};l.expr=pick(['h','h','n','o']);const p=top?{x:60+i*68+rnd(-10,10),y:rnd(96,128)}:side?{x:i%2?36:964,y:250+((i-14)>>1)*90+rnd(-8,8)}:{x:70+(i-22)*115+rnd(-14,14),y:rnd(724,748)};FG.crowd.push(Object.assign(p,{look:l,ph:rnd(0,6),front:!top&&!side,face:p.x<500?1:-1}))}
  FG.dealt=0;FG.fx=[];FG.cx=500;FG.cy=430;FG.done=res;FG.atkReq=0;FG.relAng=null;FG.blk=false;FG.shake=0;FG.total=0;FG.freeze=0;FG.hype=0;FG.combo=0;FG.flash=0;FG.items=[];FG.itT=4;track('battle');beginRound(1)},null)})}
function beginRound(n){const P=FG.P,V=FG.V;FG.round=n;FG.state='intro';FG.t=2.2;FG.rs=FG.dealt;P.x=330;P.y=450;P.vx=P.vy=0;P.rot=0;P.look.expr='p';P.jab=null;P.ammo=AMMO;P.ammoT=0;P.inv=0;P.hurt=0;P.rage=0;P.haste=0;FG.items=[];FG.itT=4;
 V.x=670;V.y=450;V.h=PI;V.st='chase';V.cd=.9;V.t=0;V.orb=0;V.jab=null;V.look.expr='p';banner('Round '+n);sfx('tada');setObj('Survive 3 rounds')}
/* impact burst: comic star, rings, sparks, speed lines */
function impact(x,y,ang,big,col,txt){fxp(FG.fx,{k:'pow',x,y,l:big?.34:.24,r:big?40:27,col,rot:rnd(-.3,.3),s:txt});fxp(FG.fx,{k:'ring',x,y,l:.45,r:big?150:100,col});if(big)fxp(FG.fx,{k:'ring',x,y,l:.7,r:230,col:'#FBF8F0'});
 for(let i=0;i<(big?9:5);i++){const a=ang+rnd(-1.2,1.2),v=rnd(160,420);fxp(FG.fx,{k:'streak',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.3,r:rnd(14,30),rot:a,col:i%2?'#FBF8F0':col})}
 sparkle(FG.fx,x,y,big?10:5,col);FG.freeze=big?.075:.04;FG.shake=Math.max(FG.shake,big?12:6);FG.hype=Math.min(1.2,FG.hype+(big?.5:.25))}
/* Valkyrie hits Puncher (blockable) */
function fightHit(P,V,dmg,range){const dist=Math.hypot(P.x-V.x,P.y-V.y);V.jab={t:0,d:.2,a:Math.atan2(P.y-V.y,P.x-V.x),hand:V.hand^=1};
 if(dist>range){fxp(FG.fx,{k:'ring',x:V.x+Math.cos(V.h)*70,y:V.y-40,l:.35,r:60,col:'#B8AE97'});sfx('whoosh');return false}
 if(P.inv>0)return false;const bl=P.blk;let d=bl?Math.round(dmg*.12):dmg;d=Math.max(1,Math.round(d*(1-.15*clamp(1-P.hp/P.max,0,1))));
 P.hp=Math.max(0,P.hp-d);P.inv=bl?.25:.5;P.hurt=bl?.15:.4;const a=Math.atan2(P.y-V.y,P.x-V.x);P.vx=Math.cos(a)*(bl?280:480);P.vy=Math.sin(a)*(bl?280:480);P.sq=.16;
 fxp(FG.fx,{k:'text',x:P.x,y:P.y-125,vy:-30,l:1.1,s:bl?'BLOCKED -'+d:'-'+d,sz:bl?24:32,col:bl?'#3D6FB5':'#D4503C'});
 impact(P.x-Math.cos(a)*14,P.y-46,a,!bl,bl?'#9AB6D4':'#D63CB0',bl?'BLOCK':'WHAM');
 sfx(bl?'pop':'hurt');if(!bl){FG.flash=1;$('#vig').classList.remove('on');void $('#vig').offsetWidth;$('#vig').classList.add('on');P.look.expr='o';setTimeout(()=>{if(FG.P)FG.P.look.expr='p'},350)}return true}
/* Puncher's jab: ammo pill spent, two hits at 28% and 68% of .24s, cone around the aim */
function doPunch(ang){const P=FG.P;if(P.ammo<1||(P.jab&&P.jab.t<P.jab.d*.6)){P.pillShake=.25;return}P.ammo--;P.hand^=1;P.jab={t:0,d:.24,a:ang,p1:0,p2:0,crit:Math.random()<.05,hand:P.hand};P.face=Math.cos(ang)>=0?1:-1;sfx('dash')}
function jabPhase(P,V,j){const dx=V.x-P.x,dy=V.y-P.y,d=Math.hypot(dx,dy);if(d>REACH+26)return;const tol=CONE+Math.asin(Math.min(1,28/Math.max(d,28)));if(Math.abs(angD(Math.atan2(dy,dx),j.a))>tol)return;
 const counter=V.st==='recover'||V.st==='wind';let D=Math.round(600*TAKE*(j.crit?1.45:1)*(counter?1.9:1)*(P.rage>0?1.45:1));FG.dealt+=D;V.sq=.16;V.x+=Math.cos(j.a)*14;V.y+=Math.sin(j.a)*14;FG.combo++;FG.comboT=1.5;
 fxp(FG.fx,{k:'text',x:V.x+rnd(-20,20),y:V.y-130,vy:-34,l:1,s:(counter?'COUNTER! ':'')+D,sz:counter?26:21,col:counter?'#D4503C':INK});
 impact(V.x-Math.cos(j.a)*16,V.y-46,j.a,counter||j.crit,counter?'#F2C230':'#FBF8F0',j.crit?'CRIT!':counter?'POW!':pick(['BAM','POW','BIFF']));sfx('thunder');if(j.crit)fxp(FG.fx,{k:'text',x:P.x,y:P.y-150,vy:-20,l:1,s:'CRITICAL!',sz:30,col:'#F2C230'})}
function updateFight(dt){const P=FG.P,V=FG.V;stepFx(FG.fx,dt);FG.shake*=Math.pow(.01,dt);FG.flash=Math.max(0,FG.flash-dt*3);FG.hype=Math.max(0,FG.hype-dt*.5);FG.comboT-=dt;if(FG.comboT<=0)FG.combo=0;P.pillShake=Math.max(0,P.pillShake-dt);
 if(FG.freeze>0){FG.freeze-=dt;return}
 P.sq*=Math.pow(.004,dt);V.sq*=Math.pow(.004,dt);P.lag=lerp(P.lag,P.hp,Math.min(1,dt*2.5));
 let ix=mvS.v.x,iy=mvS.v.y;if(keys.has('a')||keys.has('arrowleft'))ix-=1;if(keys.has('d')||keys.has('arrowright'))ix+=1;if(keys.has('w')||keys.has('arrowup'))iy-=1;if(keys.has('s')||keys.has('arrowdown'))iy+=1;
 const l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l}if(l<.12){ix=0;iy=0}
 const act=FG.state==='fight';if(!act){ix=0;iy=0}
 P.blk=act&&(FG.blk||keys.has('k')||keys.has('shift')||keys.has('b'));
 P.rage-=dt;P.haste-=dt;const spd=210*1.07*(P.blk?.45:1)*(P.hurt>0?.65:1)*(P.haste>0?1.4:1);P.vx=lerp(P.vx,ix*spd,Math.min(1,dt*12));P.vy=lerp(P.vy,iy*spd,Math.min(1,dt*12));P.x+=P.vx*dt;P.y+=P.vy*dt;P.x=clamp(P.x,AR.x0,AR.x1);P.y=clamp(P.y,AR.y0,AR.y1);
 const sp=Math.hypot(P.vx,P.vy);P.walk=sp>25;P.ph+=dt+(P.walk?dt*sp/150*.35:0);if(P.walk&&Math.random()<dt*9)fxp(FG.fx,{k:'dot',x:P.x-Math.sign(P.vx||1)*8,y:P.y,vx:rnd(-12,12),vy:-14,l:.4,r:4,col:'#B8AE97'});
 /* aim: right stick if held, else lock-on to Valkyrie */
 P.aimOn=aimS.on&&Math.hypot(aimS.v.x,aimS.v.y)>.25;P.aim=P.aimOn?Math.atan2(aimS.v.y,aimS.v.x):Math.atan2(V.y-P.y,V.x-P.x);if(!P.jab)P.face=Math.cos(P.aim)>=0?1:-1;P.inv-=dt;P.hurt-=dt;
 if(P.ammo<AMMO){P.ammoT+=dt;if(P.ammoT>=RECH*(P.rage>0?.5:1)){P.ammo++;P.ammoT-=RECH;fxp(FG.fx,{k:'ring',x:P.x,y:P.y+14,l:.3,r:36,col:ACC});sfx('hi')}}else P.ammoT=0;
 if(FG.atkReq){FG.atkReq=0;const ang=FG.relAng!=null?FG.relAng:P.aim;FG.relAng=null;if(act&&!P.blk)doPunch(ang)}
 if(P.jab){const j=P.jab;j.t+=dt;const u=j.t/j.d;if(u>=.28&&!j.p1){j.p1=1;jabPhase(P,V,j)}if(u>=.68&&!j.p2){j.p2=1;jabPhase(P,V,j)}if(u>=1)P.jab=null}
 if(V.jab){V.jab.t+=dt;if(V.jab.t>=V.jab.d)V.jab=null}
 /* valkyrie: faster than you, bad at turning, much quicker punches */
 const rn=FG.round-1,om=FR.om[rn],dx=P.x-V.x,dy=P.y-V.y,dist=Math.hypot(dx,dy),want=Math.atan2(dy,dx);
 const dth=angD(want,V.lw);V.lw=want;V.orb=V.orb*Math.max(0,1-dt*.4)+(act?dth:0);V.walk=false;
 if(act){switch(V.st){
  case'chase':{const er=angD(want,V.h);V.h+=clamp(er,-om*dt,om*dt);const al=Math.cos(er),spv=FR.sp[rn]*(al>0?.3+.7*al:.2);
   if(dist>76){V.x+=Math.cos(V.h)*spv*dt;V.y+=Math.sin(V.h)*spv*dt;V.walk=true;V.ph+=dt*spv/150*.35}
   V.cd-=dt;if(V.cd<=0&&dist>120&&dist<340&&Math.random()<dt*(.5+rn*.25)){V.st='strafe';V.t=.35+Math.random()*.25;V.sd=Math.random()<.5?1:-1;V.cd=.05}
   else if(V.cd<=0&&dist<130&&Math.abs(er)<.6){const q=Math.random(),pc=[.3,.5,.6][rn],ps=[0,.18,.3][rn];V.vr=q<ps?'slam':q<ps+pc*.5?'combo':'jab';V.cmb=V.vr==='combo'?3:1;V.st='wind';V.t=V.vr==='slam'?.5:FR.wt[rn];V.look.expr='a';sfx('whoosh');fxp(FG.fx,{k:'text',x:V.x,y:V.y-130,vy:-10,l:.4,s:V.vr==='slam'?'!!!':'!',sz:V.vr==='slam'?48:40,col:'#D4503C'})}
   else if(Math.abs(V.orb)>5.2&&V.cd<=0&&dist<440){V.st='tell';V.t=.3;V.orb=0;V.look.expr='a';fxp(FG.fx,{k:'text',x:V.x,y:V.y-130,vy:-10,l:.5,s:'!!',sz:44,col:'#D4503C'});sfx('whoosh')}
   break}
  case'strafe':{V.t-=dt;const a=want+V.sd*PI/2;V.x+=Math.cos(a)*FR.sp[rn]*1.05*dt+Math.cos(want)*40*dt;V.y+=Math.sin(a)*FR.sp[rn]*1.05*dt+Math.sin(want)*40*dt;V.h+=clamp(angD(want,V.h),-om*dt,om*dt);V.walk=true;V.ph+=dt*4;if(V.t<=0){V.st='chase';V.cd=0}break}
  case'wind':V.t-=dt;V.h+=clamp(angD(want,V.h),-om*.4*dt,om*.4*dt);if(V.t<=0){
   if(V.vr==='slam'){fxp(FG.fx,{k:'ring',x:V.x,y:V.y,l:.5,r:330,col:'#D63CB0'});fxp(FG.fx,{k:'ring',x:V.x,y:V.y,l:.7,r:420,col:'#FBF8F0'});FG.shake=Math.max(FG.shake,16);sfx('thunder');fightHit(P,V,Math.round(FR.dmg[rn]*1.15),185);V.st='recover';V.t=.75}
   else if(V.vr==='combo'){fightHit(P,V,Math.round(FR.dmg[rn]*.6),150);V.cmb--;V.x+=Math.cos(V.h)*26;V.y+=Math.sin(V.h)*26;if(V.cmb>0){V.t=.17}else{V.st='recover';V.t=.5}}
   else{fightHit(P,V,FR.dmg[rn],155);V.st='recover';V.t=.42}}break;
  case'recover':V.t-=dt;V.look.expr='p';if(V.t<=0){V.st='chase';V.cd=FR.cd[rn]}break;
  case'tell':V.t-=dt;V.h=Math.atan2(P.y+P.vy*.3-V.y,P.x+P.vx*.3-V.x);if(V.t<=0){V.st='lunge';V.t=.28;V.lh=0;V.lx=Math.cos(V.h);V.ly=Math.sin(V.h);sfx('dash')}break;
  case'lunge':V.t-=dt;V.x+=V.lx*680*dt;V.y+=V.ly*680*dt;V.walk=true;V.ph+=dt*4;if(Math.random()<dt*40)fxp(FG.fx,{k:'dot',x:V.x,y:V.y,l:.35,r:7,col:'#D63CB0'});if(!V.lh&&Math.hypot(P.x-V.x,P.y-V.y)<96){V.lh=1;fightHit(P,V,FR.dmg[rn],110)}if(V.t<=0){V.st='recover';V.t=.55;V.look.expr='p'}break}}
 V.x=clamp(V.x,AR.x0,AR.x1);V.y=clamp(V.y,AR.y0,AR.y1);V.face=Math.cos(V.h)>=0?1:-1;V.ph+=dt;
 const pd=Math.hypot(P.x-V.x,P.y-V.y);if(pd<68&&pd>0){const nx=(V.x-P.x)/pd,ny=(V.y-P.y)/pd,ov=(68-pd)/2;P.x-=nx*ov;P.y-=ny*ov;V.x+=nx*ov;V.y+=ny*ov}
 /* power-ups: risk/reward detours */
 if(act){FG.itT-=dt;if(FG.itT<=0&&FG.items.length<1){FG.itT=rnd(5,8);const k=pick(['heal','rage','haste']);let ix=0,iy=0;for(let q=0;q<8;q++){ix=rnd(AR.x0+60,AR.x1-60);iy=rnd(AR.y0+40,AR.y1-30);if(Math.hypot(ix-P.x,iy-P.y)>160&&Math.hypot(ix-V.x,iy-V.y)>120)break}FG.items.push({k,x:ix,y:iy,t:0});fxp(FG.fx,{k:'ring',x:ix,y:iy,l:.6,r:90,col:'#F2C230'});sfx('pop')}
  for(let q=FG.items.length-1;q>=0;q--){const it=FG.items[q];it.t+=dt;if(it.t>9){FG.items.splice(q,1);continue}
   if(Math.hypot(P.x-it.x,P.y-it.y)<46){FG.items.splice(q,1);sfx('tada');const nm={heal:'HEALED!',rage:'RAGE! 5s',haste:'HASTE! 5s'}[it.k];if(it.k==='heal')P.hp=Math.min(P.max,P.hp+1800);else if(it.k==='rage')P.rage=5;else P.haste=5;
    fxp(FG.fx,{k:'text',x:P.x,y:P.y-150,vy:-30,l:1.1,s:nm,sz:28,col:it.k==='heal'?'#5A9E6F':it.k==='rage'?'#D4503C':'#2E78C8'});burst(FG.fx,it.x,it.y,14,CONF,300)}}}
 /* round flow */
 FG.t-=dt;
 if(FG.state==='intro'&&FG.t<=0){FG.state='fight';FG.t=20;banner('Fight!');sfx('ding')}
 else if(FG.state==='fight'){
  if(P.hp<=0){FG.state='down';FG.t=2.4;P.rot=-1.4;P.look.expr='o';V.look.expr='n';V.st='chase';P.jab=null;toast('Knocked down! The round restarts…',2200);sfx('hurt')}
  else if(FG.t<=0){FG.state='rest';FG.t=3.2;V.st='chase';V.look.expr='p';P.jab=null;sfx('tada');banner(FG.round<3?`Round ${FG.round} complete`:'Time!');P.hp=Math.min(P.max,P.hp+(FG.round<3?3200:0));burst(FG.fx,500,250,30,CONF,360);toast(['"Not bad. Now I\'m getting serious."','"Last round. Don\'t blink."',''][FG.round-1],2600)}}
 else if(FG.state==='down'&&FG.t<=0){P.hp=P.max;P.lag=P.max;FG.dealt=FG.rs;P.rot=0;beginRound(FG.round)}
 else if(FG.state==='rest'&&FG.t<=0){if(FG.round<3)beginRound(FG.round+1);else{FG.state='over';FG.total=FG.dealt;track(null);const d=FG.done;FG.done=null;d&&d()}}
 FG.cx=lerp(FG.cx,(P.x+V.x)/2,Math.min(1,dt*4));FG.cy=lerp(FG.cy,(P.y+V.y)/2-30,Math.min(1,dt*4))}
/* two gloves + arms like Puncher's own punchFx */
function jabFx(g,x,y,ang,u,hand,L,col,big){for(let i=0;i<2;i++){const v=clamp(2*u-i,0,1),e=Math.sin(v*PI);if(e<.01)continue;const side=((hand^i)===1?9:-9),ext=24+e*(L-30);g.save();g.translate(x,y);g.rotate(ang);g.scale(1.3,1.3);g.lineCap='round';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(14,.7*side);g.lineTo(ext-6,side);g.stroke();
  if(big){g.globalAlpha=.5*e;g.fillStyle='#FFD84A';g.beginPath();g.arc(ext+4,side,18+6*e,0,TAU);g.fill();g.globalAlpha=1}
  glove(g,22,-1.1*side,8,PI/2,col);glove(g,ext,side,10,PI/2,big?'#E8A200':col);
  if(e>.7){g.strokeStyle=INK;g.lineWidth=2.4;for(const k of[-1,0,1]){g.beginPath();g.moveTo(ext+18,side+9*k);g.lineTo(ext+32,side+13*k);g.stroke()}g.globalAlpha=.45*e;g.strokeStyle='#FBF8F0';g.lineWidth=7;g.beginPath();g.arc(0,0,ext+10,-.5,.5);g.stroke();g.globalAlpha=1}
  g.restore()}}
function drawCone(g,P){const Rr=(REACH+26),rdy=P.ammo>=1?1:P.ammoT/RECH,on=P.aimOn;g.save();g.translate(P.x,P.y-34);g.rotate(P.aim);
 g.fillStyle=P.ammo>=1?'#E4604C':'#8A8D93';g.strokeStyle=P.ammo>=1?'#E4604C':'#8A8D93';g.globalAlpha=on?.2:.1;g.beginPath();g.moveTo(0,0);g.arc(0,0,Rr,-CONE,CONE);g.closePath();g.fill();
 g.globalAlpha=on?.46:.3;g.beginPath();g.moveTo(0,0);g.arc(0,0,Rr*rdy,-CONE,CONE);g.closePath();g.fill();
 g.globalAlpha=on?1:.75;g.lineWidth=on?3.4:2.4;g.setLineDash([9,7]);g.lineDashOffset=-G.t*40;g.beginPath();g.arc(0,0,Rr,-CONE,CONE);g.stroke();g.setLineDash([]);
 g.lineWidth=2.4;g.beginPath();g.moveTo(Math.cos(-CONE)*34,Math.sin(-CONE)*34);g.lineTo(Math.cos(-CONE)*Rr,Math.sin(-CONE)*Rr);g.moveTo(Math.cos(CONE)*34,Math.sin(CONE)*34);g.lineTo(Math.cos(CONE)*Rr,Math.sin(CONE)*Rr);g.stroke();
 g.globalAlpha=on?1:.6;g.lineWidth=3.2;g.beginPath();for(let k=0;k<3;k++){const xx=Rr*.5+k*18+((G.t*60)%18);g.moveTo(xx-6,-9);g.lineTo(xx+4,0);g.lineTo(xx-6,9)}g.stroke();g.restore()}
/* ammo as pill bars, like the original (two bars, each refilling in .4s) */
function drawPills(g,P){const w=34,h=15,gap=7,tw=w*AMMO+gap*(AMMO-1),sh=P.pillShake>0?Math.sin(P.pillShake*80)*3:0;g.save();g.translate(P.x-tw/2+sh,P.y+18);g.lineWidth=2.4;g.strokeStyle=INK;
 for(let i=0;i<AMMO;i++){const ox=i*(w+gap),fr=i<P.ammo?1:i===P.ammo?clamp(P.ammoT/RECH,0,1):0;g.fillStyle=SHEET;g.beginPath();rrp(g,ox,0,w,h,h/2);g.fill();
  if(fr>0){g.save();g.beginPath();rrp(g,ox,0,w,h,h/2);g.clip();g.fillStyle=i<P.ammo?'#E4604C':'#F2B7AA';g.fillRect(ox,0,w*fr,h);g.globalAlpha=.45;g.fillStyle='#fff';g.fillRect(ox+5,2.2,Math.max(0,w*fr-10),3);g.restore()}
  g.beginPath();rrp(g,ox,0,w,h,h/2);g.stroke();if(i<P.ammo){g.save();g.globalAlpha=.35+.25*Math.sin(G.t*6+i);g.strokeStyle='#FFD84A';g.lineWidth=1.6;g.beginPath();rrp(g,ox-2,-2,w+4,h+4,(h+4)/2);g.stroke();g.restore()}}g.restore()}
function drawFight(){const g=c,P=FG.P,V=FG.V;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=PAPER;g.fillRect(0,0,vw,vh);
 const z=clamp(Math.min(vw,vh*1.3)/720,.6,1.25)*(1+FG.hype*.03),hw=vw/2/z,hh=vh/2/z;let cx=1000>2*hw?clamp(FG.cx,hw,1000-hw):500,cy=760>2*hh?clamp(FG.cy,hh,760-hh):380;
 g.save();g.translate(vw/2+rnd(-1,1)*FG.shake,vh/2+rnd(-1,1)*FG.shake);g.scale(z,z);g.translate(-cx,-cy);g.drawImage(FG.bg,0,0,1000,760);
 const T=G.t,cheer=(a)=>Math.abs(Math.sin(T*(5+FG.hype*5)+a.ph))*(4+FG.hype*14);
 for(const a of FG.crowd)if(!a.front){person(g,{x:a.x,y:a.y-cheer(a),look:Object.assign({},a.look,{expr:FG.hype>.4?'o':a.look.expr}),s:1.05,face:a.face,walk:false,ph:a.ph,sq:0,hop:0},1)}
 if(FG.state==='fight'||FG.state==='intro')drawCone(g,P);
 if(V.st==='wind'||V.st==='tell'){const u=V.st==='wind'?clamp(1-V.t/(V.vr==='slam'?.5:FR.wt[FG.round-1]),0,1):1-V.t/.3;g.save();g.globalAlpha=.22+.35*u;g.fillStyle='#D4503C';g.beginPath();g.ellipse(V.x,V.y+2,V.st==='wind'?(V.vr==='slam'?185:155):112,V.st==='wind'?(V.vr==='slam'?96:64):46,0,0,TAU);g.fill();g.globalAlpha=.8;g.strokeStyle=INK;g.lineWidth=2.4;g.setLineDash([8,6]);g.stroke();g.restore()}
 for(const it of FG.items){const pu=1+.12*Math.sin(T*8),col={heal:'#5A9E6F',rage:'#D4503C',haste:'#2E78C8'}[it.k],fade=it.t>7?(Math.floor(T*10)%2?.4:1):1;g.save();g.globalAlpha=fade;g.translate(it.x,it.y-10-3*Math.sin(T*4));g.scale(pu,pu);g.globalAlpha*=.25;g.fillStyle=col;g.beginPath();g.arc(0,0,34,0,TAU);g.fill();g.globalAlpha=fade;cut(g,()=>{g.beginPath();g.arc(0,0,20,0,TAU)},col,3,1);g.strokeStyle=SHEET;g.fillStyle=SHEET;g.lineWidth=4;g.lineCap='round';g.beginPath();if(it.k==='heal'){g.moveTo(0,-10);g.lineTo(0,10);g.moveTo(-10,0);g.lineTo(10,0);g.stroke()}else if(it.k==='rage'){g.moveTo(-9,8);g.lineTo(0,-10);g.lineTo(9,8);g.stroke()}else{g.moveTo(-9,-8);g.lineTo(2,-8);g.moveTo(-9,0);g.lineTo(9,0);g.moveTo(-9,8);g.lineTo(2,8);g.stroke()}g.restore()}
 for(const a of[V,P].sort((a,b)=>a.y-b.y)){g.save();if(a===P&&a.inv>0&&Math.floor(a.inv*18)%2)g.globalAlpha=.55;person(g,{x:a.x,y:a.y,look:a.look,s:a.s,face:a.face,walk:a.walk,ph:a.ph,sq:a.sq,hop:0,rot:a.rot},1);g.restore();
  const j=a.jab;if(j&&!a.rot){jabFx(g,a.x,a.y-34,j.a,clamp(j.t/j.d,0,1),j.hand,a===P?REACH:130,a===P?'#D4503C':'#D63CB0',a===P&&j.crit)}
  else if(a===V&&V.st==='wind'){const u=1-V.t/FR.wt[FG.round-1];glove(g,V.x-V.face*(30+u*14),V.y-38,14,-V.face*PI/2,'#D63CB0')}
  if(a===P){hb(g,a.x,a.y-108,84,13,a.hp/a.max,a.hp/a.max>.3?'#5A9E6F':ACC,a.lag/a.max);g.font=`700 20px ${F}`;g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=4;g.strokeStyle=SHEET;g.fillStyle=INK;g.strokeText(String(Math.ceil(a.hp)),a.x,a.y-114);g.fillText(String(Math.ceil(a.hp)),a.x,a.y-114);
   if(a.blk){g.save();g.translate(a.x+a.face*42,a.y-46);const pu=1+.06*Math.sin(T*14);g.scale(pu,pu);cut(g,()=>{g.beginPath();g.moveTo(0,-28);g.lineTo(22,-20);g.lineTo(22,2);g.quadraticCurveTo(20,20,0,30);g.quadraticCurveTo(-20,20,-22,2);g.lineTo(-22,-20);g.closePath()},'#9AB6D4',2.8,1);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.moveTo(-12,-14);g.lineTo(-12,4);g.stroke();g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.moveTo(0,-18);g.lineTo(0,18);g.moveTo(-12,-2);g.lineTo(12,-2);g.stroke();g.restore()}}}
 drawPills(g,P);drawFx(g,FG.fx);
 for(const a of FG.crowd)if(a.front){person(g,{x:a.x,y:a.y-cheer(a),look:Object.assign({},a.look,{expr:FG.hype>.4?'o':a.look.expr}),s:1.25,face:a.face,walk:false,ph:a.ph,sq:0,hop:0},1)}
 g.restore();
 if(FG.flash>0){g.fillStyle=`rgba(212,60,80,${FG.flash*.22})`;g.fillRect(0,0,vw,vh)}
 g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const ty=Math.max(vw<520?142:96,vh*.14);g.font=`700 ${Math.round(clamp(vw/9,34,56))}px ${FT}`;g.lineWidth=7;g.strokeStyle=SHEET;g.fillStyle=FG.state==='fight'&&FG.t<5?ACC:INK;
 if(FG.state==='fight'){g.strokeText(String(Math.ceil(FG.t)),vw/2,ty);g.fillText(String(Math.ceil(FG.t)),vw/2,ty)}
 g.font=`700 ${Math.round(clamp(vw/20,18,26))}px ${FT}`;g.lineWidth=5;g.strokeText(`ROUND ${FG.round} / 3`,vw/2,ty-(FG.state==='fight'?44:0));g.fillText(`ROUND ${FG.round} / 3`,vw/2,ty-(FG.state==='fight'?44:0));
 if(FG.combo>=2){g.textAlign='right';g.font=`700 ${Math.round(clamp(vw/18,22,34))}px ${FT}`;g.fillStyle=ACC;g.strokeText(`${FG.combo} HIT COMBO!`,vw-16,ty+(vw<520?60:10));g.fillText(`${FG.combo} HIT COMBO!`,vw-16,ty+(vw<520?60:10))}g.restore();
 const vg=g.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.5,vw/2,vh/2,Math.max(vw,vh)*.8);vg.addColorStop(0,'#2a251e00');vg.addColorStop(1,'#2a251e30');g.fillStyle=vg;g.fillRect(0,0,vw,vh)}
/* input: attack + block buttons */
const bAtk=$('#bAtk'),bBlk=$('#bBlk');
bAtk.addEventListener('pointerdown',e=>{e.preventDefault();FG.atkReq=1;bAtk.classList.add('on')});for(const ev of['pointerup','pointercancel','pointerleave'])bAtk.addEventListener(ev,()=>bAtk.classList.remove('on'));
bBlk.addEventListener('pointerdown',e=>{e.preventDefault();FG.blk=true;bBlk.classList.add('on');try{bBlk.setPointerCapture(e.pointerId)}catch(err){}});for(const ev of['pointerup','pointercancel'])bBlk.addEventListener(ev,()=>{FG.blk=false;bBlk.classList.remove('on')});
/* ---- after the fight ---- */
async function fightEnd(){const total=FG.total,fmt=n=>n.toLocaleString('en-US');
 await wipe(async()=>{app.classList.remove('fight');toCut();sceneStart(bgRing,{});D.camY=100;track('lobby')});
 const val=actor('Valkyrie',VAL_LOOK,700,480,1.9,-1),pun=actor('Puncher',PUN_H(),360,480,1.9,1),kn=actor('Knuckleshot',KNU_LOOK,230,480,1.9,1),on=actor('One-Two',ONE_LOOK,100,480,1.9,1);
 pun.look.expr='o';val.look.expr='n';await wait(.8);
 banner(`Total damage: ${fmt(total)}`);await say(null,`You survived all three rounds and dealt ${fmt(total)} total damage.`);
 if(total>=35000){express(val,'h');express(pun,'h');express(kn,'o');express(on,'h');sfx('tada');sparkle(D.fx,700,380,24);burst(D.fx,600,330,40,CONF,320);
  await say(val,`${fmt(total)}! That is real power, Puncher! I am so proud of you.`,'h','Valkyrie');
  await say(kn,'He hit her THAT hard?! I take it back. I take everything back.','o','Knuckleshot');
  await say(pun,'Thanks, Coach! …Mom!','h','Puncher');
  await say(on,'One… two… knockout energy. Nice.','u','One-Two')}
 else if(total<15000){express(val,'s');express(pun,'s');express(kn,'n');
  await say(val,`${fmt(total)}… That was disappointing, Puncher. I know you can hit harder.`,'s','Valkyrie');
  await say(pun,'I… I was too scared to attack.','s','Puncher');
  await say(val,'Then we train harder tomorrow. Fear does not win in the ring.','p','Valkyrie');
  await say(on,'Next time: more one, more two.','u','One-Two')}
 else{express(val,'n');express(pun,'h');
  await say(val,`${fmt(total)}. Not bad at all. There is real potential in you.`,'n','Valkyrie');
  await say(kn,'See? Even Valkyrie says nice job. I told you.','k','Knuckleshot');
  await say(val,'Get stronger and next time, I want 35,000. Now stretch!','v','Valkyrie')}
 banner('To be continued…');await wait(1.2);
 setSave({level:3,done:true});G.mode='end';app.classList.remove('playing');$('#endsub').textContent=`Level 3 cleared · ${fmt(total)} damage dealt. More of the Paper Quest is on its way…`;track(null);screen('#endcard',true)}
async function level3(){await morningScene();await roadWalk();await centerWalk();await ringScene();await fightEnd()}
/* ===================== menus / flow ===================== */
function renderSlots(){const box=$('#slots');box.innerHTML='';const a=Saves.load();
 a.forEach((s,i)=>{const d=document.createElement('div');d.className='slot';d.tabIndex=0;
  const cvv=document.createElement('canvas');cvv.width=168;cvv.height=140;
  d.appendChild(cvv);
  if(s){d.insertAdjacentHTML('beforeend',`<b>Slot ${i+1}</b><span class="lv">Level ${s.level}${s.done?' · cleared':''}</span><small>${new Date(s.t||Date.now()).toLocaleDateString()}</small><button class="del" aria-label="Delete save">✕</button>`);
   d.querySelector('.del').onclick=e=>{e.stopPropagation();if(confirm('Delete this save?')){const b=Saves.load();b[i]=null;Saves.store(b);renderSlots()}}}
  else d.insertAdjacentHTML('beforeend',`<b>Slot ${i+1}</b><span class="lv">Empty</span><small>Tap for a new game</small>`);
  d.onclick=()=>startSlot(i);d.onkeydown=e=>{if(e.key==='Enter')startSlot(i)};box.appendChild(d);
  const g=cvv.getContext('2d');g.translate(84,112);g.scale(1.1,1.1);const look=s?(s.level>=3?PUN_H():s.level>=2?CATCHER_LOOK:KID_LOOK):{col:'#E4DAC6',expr:'n',hair:0,seed:2};g.drawImage(sprite(Object.assign({},look,{expr:s?'h':'n'})),-FOX,-FOY,FW,FH)})}
function openSaves(){G.mode='saves';track(null);FG.done=null;FG.state='';app.classList.remove('playing','cut','fight');renderSlots();screen('#saves',true);screen('#pausemenu',false);screen('#endcard',false);screen('#load',false);D.on=false;WLD.p=null;MMBASE=null}
async function startSlot(i){slotIdx=i;audio();let s=Saves.load()[i];if(!s){setSave({level:1,created:Date.now()});s=curSave()}
 screen('#saves',false);
 if(s.level>=3){await level3()}
 else if(s.level>=2){await wipe(async()=>prepL2());await level2()}
 else{await wipe(async()=>prepL1());await level1Cutscene();await wipe(async()=>{D.on=false;screen('#load',false);startWorld(900,720,{onGoal:enterHouse});banner('Level 1 · Down to the City')},null)}}
$('#end-ok').onclick=()=>{screen('#endcard',false);openSaves()};
function pauseGame(){if((G.mode!=='play'&&G.mode!=='fight')||G.busy)return;G.pm=G.mode;G.mode='pause';screen('#pausemenu',true)}
$('#pause').onclick=pauseGame;$('#p-res').onclick=()=>{screen('#pausemenu',false);G.mode=G.pm||'play'};
$('#p-quit').onclick=()=>{screen('#pausemenu',false);setSave({});openSaves()};
$('#act').onclick=()=>{interact(null)};
/* ===================== main loop ===================== */
let last=0;
function frame(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;G.t+=dt;
 try{
  if(G.mode==='load')loadFrame(dt);
  else if(G.mode==='cut'){stepScene(dt);drawScene()}
  else if(G.mode==='play'){updateWorld(dt);drawWorld()}
  else if(G.mode==='fight'){updateFight(dt);drawFight()}
  else if(G.mode==='pause'){if(G.pm==='fight')drawFight();else if(WLD.p)drawWorld()}
  else if(G.mode==='saves'){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,vw,vh)}
 }catch(e){console.error(e)}
 requestAnimationFrame(frame)}
/* ===================== boot ===================== */
(async function boot(){requestAnimationFrame(ts=>{last=ts;frame(ts)});
 const steps=[async()=>{try{await document.fonts.ready}catch(e){}},async()=>{sprite(KID_LOOK);sprite(CATCHER_LOOK)},async()=>{sprite(HH_LOOK);sprite(PUNCH_LOOK);sprite(VAL_LOOK);sprite(KNU_LOOK);sprite(ONE_LOOK);sprite(PUN_H())},async()=>{for(let i=0;i<6;i++)sprite(randLook())}],hints=['Folding the forest…','Cutting out the trees…','Sharpening the pencils…','Gluing the clouds…'];
 for(let i=0;i<steps.length;i++){$('#lhint').textContent=hints[i];await steps[i]();const to=(i+1)/steps.length;const t0=performance.now(),from=LF.prog;await new Promise(r=>{const f=()=>{const u=Math.min(1,(performance.now()-t0)/450);LF.prog=lerp(from,to,u);$('#lfill').style.width=(LF.prog*100)+'%';u<1?requestAnimationFrame(f):r()};f()})}
 $('#lhint').textContent='All cut out!';$('#ltap').style.display='block';
 const go1=()=>{$('#ltap').onclick=null;removeEventListener('keydown',kd);audio();sfx('pop');music(true);openSaves()},kd=e=>{if(e.key==='Enter'||e.key===' ')go1()};
 $('#ltap').onclick=go1;addEventListener('keydown',kd);
 window.__pq={G,D,WLD,FG,startSlot,level1Cutscene,level2,level3,startWorld,openSaves,interact,morningScene,roadWalk,centerWalk,ringScene,startFight,stareAtPoster,houseWalk,fightEnd,beginRound,sleepNow,farmSearch,tripSalad}})();
