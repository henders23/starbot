// The in-game display, drawn as the robot's own view of itself: a body scan that loses its armour plates when the robot does,
// a tracker under its feet, a weapon panel, one aiming mark per gun, and a boss scanner. Mission orders (js/orders.js) keep the top left.
// It builds itself inside #hud and reads the game; nothing in here changes play.
import {GUNS,DIVE,SNAP} from './actors.js';
import {SKIN} from './skins.js';
import {scanBot,scanGun,tint} from './holo.js';
import {clamp,damp,rnd} from './util.js';
const $=i=>document.getElementById(i),TAU=Math.PI*2,ICE='#8fe9ff',BONE='#efe9dc',RED='#ff5226',AMB='#ffb04a',PLATES=7;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,F='Rajdhani,"Arial Black",sans-serif';
const CSS=`
#hud{--sx:0px;--sy:0px;--k:clamp(.8,calc(.55 + 100vh / 2200px),1.15)}
.sw{position:absolute;will-change:transform}
.sw::before{content:"";position:absolute;inset:-34px -46px;z-index:-1;background:radial-gradient(closest-side,#04080a8c,#04080a4a 55%,#0000)}
.lab{font:500 13px/1 "IBM Plex Mono",monospace;color:#c9d6d8}
.seg{position:relative;height:12px;background:#0a1114c0;--n:20;-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(100%/var(--n) - 2px),#0000 0 calc(100%/var(--n)));mask:repeating-linear-gradient(90deg,#000 0 calc(100%/var(--n) - 2px),#0000 0 calc(100%/var(--n)))}
.seg i{position:absolute;inset:0;transform-origin:left;background:${BONE}}
#vit{left:24px;bottom:20px;display:flex;align-items:flex-end;gap:14px;transform-origin:0 100%;transform:translate(var(--sx),var(--sy)) perspective(800px) rotateY(9deg)}
#stage{position:relative;width:176px;height:204px}#radar{position:absolute;left:0;bottom:0;width:176px;height:76px}#bod{position:absolute;left:26px;bottom:26px;width:124px;height:178px;filter:drop-shadow(0 0 5px #2fb6d880)}
#vr{width:214px;padding-bottom:10px}#hpR{display:flex;align-items:baseline;gap:9px}#hpN{font:700 60px/0.85 ${F};font-variant-numeric:tabular-nums}#hpG{background:${RED}!important;transition:transform .5s .25s}#hpB.low{background:${RED}}#hpS{height:15px;margin:5px 0 11px}
#fcS{height:8px;--n:10;margin-top:5px}#fcB{background:#5f8d9a!important}#fcS.near{filter:brightness(1.9)}#fcS.on #fcB{background:var(--ice)!important}#edL{margin-top:10px}#edS{height:5px;--n:14;margin-top:4px}#edB{background:#7d8a8c!important}#edS.on #edB{background:#ffd24a!important}#pl{margin-bottom:12px}#pl.bad{color:${AMB}}
#arm{right:24px;bottom:20px;text-align:right;transform-origin:100% 100%;transform:translate(var(--sx),var(--sy)) perspective(800px) rotateY(-9deg)}
#gunP{display:block;margin-left:auto;width:230px;height:92px}#gunN{font:700 24px/0.99 ${F}}#gunD{font-size:13px;line-height:1.2;color:#c9d6d8}
#amR{display:flex;justify-content:flex-end;align-items:baseline;gap:10px;margin-top:2px}#mag{font:700 70px/0.85 ${F};font-variant-numeric:tabular-nums}#res{font:700 26px ${F};color:#c9d6d8}#mag.low,#res.low{color:${RED}}
#rdS{height:13px;width:230px;margin:4px 0 0 auto}#rdS i{transform-origin:right;background:var(--gc,${BONE})}#rdS.low i{background:${RED}}
#nadR{display:flex;justify-content:flex-end;align-items:center;gap:5px;margin-top:9px}#nadR i{width:11px;height:14px;background:${BONE};clip-path:polygon(30% 0,70% 0,70% 20%,100% 38%,100% 78%,72% 100%,28% 100%,0 78%,0 38%,30% 20%)}#nadR i.no{opacity:.22}#nadR .lab{margin-right:4px}
#guns{display:flex;justify-content:flex-end;gap:3px;margin-top:10px;opacity:.62;transition:opacity .5s}#guns.up{opacity:1;transition:none}#guns b{position:relative;width:39px;height:36px;border-top:3px solid #ffffff2e;background:#070c0e80}#guns b canvas{position:absolute;left:3px;bottom:2px;width:33px;height:15px}#guns b u{position:absolute;left:4px;top:1px;font:700 13px/15px ${F};text-decoration:none;color:#c9d6d8}#guns .no{opacity:.3}#guns .sel{border-color:${RED};background:#ff522640}#guns .sel u{color:#fff}
#ret{position:absolute;left:50%;top:50%;width:300px;height:300px;margin:-150px}
#tr{right:24px;top:18px;text-align:right;transform-origin:100% 0;transform:translate(var(--sx),var(--sy)) perspective(800px) rotateY(-9deg)}#tr::before{inset:-20px -40px}
#dmg{position:static;font:500 13px/1.2 "IBM Plex Mono",monospace;color:#c9d6d8}#bill{font:700 29px/0.99 ${F};color:${BONE}}
#combo{position:static;width:auto;margin-top:8px}#comboN{display:inline-block;font:700 65px/0.9 ${F};color:${RED};transform-origin:100% 50%}#comboN.pop{animation:cpop .22s}@keyframes cpop{0%{transform:scale(1.5)}}#comboS{width:140px;height:7px;--n:14;margin:2px 0 0 auto}#comboT{background:${RED}!important;transform-origin:right!important}
#feed{margin-top:10px;display:grid;justify-items:end;gap:2px}#feed div{font:700 19px/1.12 ${F};animation:fd 2.6s forwards}#feed .nt{color:#ffd27a;font-size:23px}#feed span{color:#c9d6d8;font:500 13px/1.25 "IBM Plex Mono",monospace;margin-right:7px}@keyframes fd{0%{opacity:0;transform:translateX(26px)}7%,78%{opacity:1;transform:none}100%{opacity:0}}
#bossW{left:50%;top:14px;width:min(500px,42vw);margin-left:calc(min(500px,42vw)/-2);transform:translate(var(--sx),var(--sy));display:grid;grid-template-columns:auto 1fr;gap:0 14px;align-items:center;text-align:left;font:inherit}
#bossC{width:122px;height:110px;grid-row:1/3;filter:drop-shadow(0 0 5px #ff522680)}#bossN{align-self:end;font:700 28px/0.9 ${F}}#bossV{align-self:start}#bossS{height:14px;--n:30;margin:6px 0 8px}#bossB{background:${RED}!important}#bossG{background:${BONE}!important;transition:transform .4s .2s}
#pips{display:grid;grid-template-columns:repeat(3,max-content);justify-content:start;gap:3px 14px;margin:0}#pips span{display:block;min-width:0;white-space:nowrap;font:500 13px/1.15 "IBM Plex Mono",monospace;color:${BONE}}#pips span::after{content:"";display:block;height:4px;margin-top:1px;background:linear-gradient(90deg,var(--c,${ICE}) var(--k),#0009 var(--k))}#pips .off{color:#a09a90;text-decoration:line-through;text-decoration-color:${RED}}
#say{text-wrap:balance;letter-spacing:.02em;font-size:clamp(27px,4vw,48px);top:21%}
.crk{position:absolute;width:min(46vw,620px);height:min(56vh,420px);opacity:.8}.crk.in{animation:crk .16s}@keyframes crk{0%{opacity:1;filter:brightness(4)}}#ck0{left:0;top:0;transform:scaleY(-1)}#ck1{right:0;bottom:0;transform:scaleX(-1)}#ck2{right:0;top:0;transform:scale(-1,-1)}
#hud.gl .sw,#hud.gl #goal{animation:gl .15s steps(1) infinite;text-shadow:4px 0 #ff2a00b0,-4px 0 #00e5ffb0}@keyframes gl{0%{translate:-5px 0;clip-path:inset(0 -60px 62% -60px)}30%{translate:7px 2px;clip-path:inset(34% -60px 20% -60px)}60%{translate:-3px -2px;clip-path:inset(-40px -60px -40px -60px);opacity:.55}85%{translate:2px 0;clip-path:inset(60% -60px -40px -60px)}}
#hud.boot .sw{animation:bt .5s backwards}#hud.boot #arm{animation-delay:.18s}#hud.boot #tr{animation-delay:.3s}@keyframes bt{0%{opacity:0;clip-path:inset(48% 0 48% 0)}25%{opacity:1;clip-path:inset(47% -40px 47% -40px);filter:brightness(5)}45%{opacity:.3}60%{opacity:1;clip-path:inset(-40px)}72%{opacity:.5}}
@media(max-height:800px){#vit,#arm,#tr{zoom:.88}#bossW{zoom:.92}}@media(max-height:640px){#vit,#arm,#tr,#bossW{zoom:.76}}

`;
const HTML=`<canvas id="ck0" class="crk" hidden></canvas><canvas id="ck1" class="crk" hidden></canvas><canvas id="ck2" class="crk" hidden></canvas><canvas id="ret"></canvas>
<div id="bossW" class="sw" hidden><canvas id="bossC"></canvas><span id="bossN"></span><div id="bossV"><div id="bossS" class="seg"><i id="bossG"></i><i id="bossB"></i></div><div id="pips"></div></div></div>
<div id="tr" class="sw"><div id="dmg">Damage bill<div id="bill">0 cr</div></div><div id="combo" hidden><div id="comboN"></div><div id="comboS" class="seg"><i id="comboT"></i></div></div><div id="feed"></div></div>
<div id="vit" class="sw"><div id="stage"><canvas id="radar"></canvas><canvas id="bod"></canvas></div><div id="vr"><div id="hpR"><span id="hpN">100</span><span class="lab">Hull</span></div><div id="hpS" class="seg"><i id="hpG"></i><i id="hpB"></i></div><div id="pl" class="lab"></div><div id="fcL" class="lab">Focus</div><div id="fcS" class="seg"><i id="fcB"></i></div><div id="edL" class="lab">Spare core</div><div id="edS" class="seg"><i id="edB"></i></div></div></div>
<div id="arm" class="sw"><canvas id="gunP"></canvas><div id="gunN"></div><div id="gunD"></div><div id="amR"><span id="mag"></span><span id="res"></span></div><div id="rdS" class="seg"><i id="rdB"></i></div><div id="nadR"></div><div id="guns"></div></div>`;
export const NAME={trooper:'Trooper',hunter:'Hunter',reaper:'Reaper',heavy:'Heavy',crusher:'Crusher',wasp:'Wasp',grinder:'Grinder',raptor:'Raptor',fighter:'Fighter',gunship:'Gunship',corvette:'Corvette'},HOW={head:'head shot',ice:'shattered',space:'lost to space',well:'swallowed whole',spin:'shot down',disco:'danced to death',hack:'scrambled',melt:'melted',zap:'fried',down:'knocked down',burn:'burned out',crush:'crushed flat',wreck:'wrecked for good'};
const LIMB={armL:'arm off',armR:'arm off',legL:'leg off',legR:'leg off'},rgb=c=>`rgb(${c.map(v=>v*255|0)})`;

export class Hud{
  constructor(G){this.G=G;const s=document.createElement('style');s.textContent=CSS;document.head.append(s);$('marks').insertAdjacentHTML('afterend',HTML);
    this.hurts=[];this.mk=null;this.T=0;this.slow=0;this.heat=0;this.sx=this.sy=0;this.gl=0;this.flash=[];this.lost=-1;this.dpr=Math.min(2,devicePixelRatio||1);this.scans={};
    this.body=scanBot(G,'hero',q=>/^[gxb]\d/.test(q)?0:1,248,356,Math.PI,true);this.guns=GUNS.map((g,i)=>scanGun(G,i,460,184));
    const cv=(i,w,h,k=this.dpr)=>{const e=$(i);e.width=w*k;e.height=h*k;const c=e.getContext('2d');c.scale(k,k);return c;};
    this.bod=cv('bod',124,178);this.rad=cv('radar',176,76);this.gp=cv('gunP',230,92);this.ret=cv('ret',300,300,Math.min(1.5,this.dpr));this.bc=cv('bossC',122,110);
    this.slots=this.guns.map((S,i)=>{const b=document.createElement('b'),c=document.createElement('canvas'),u=document.createElement('u');c.width=66;c.height=30;tint(c.getContext('2d'),S,0,1,66,27,()=>[BONE,1]);u.textContent=(i+1)%10;b.append(u,c);return b;});$('guns').append(...this.slots);
    $('nadR').innerHTML='<span class="lab">Grenades</span>';this.nad=[];this.bosses={};for(const n of['marauder','foreman','dread'])this.bossScan(n);}
  set(i,t){const e=$(i);if(e.textContent!==t)e.textContent=t;}
  sc(i,k){const e=$(i),s=`scaleX(${Math.round(clamp(k,0,1)*400)/400})`;if(e.sc!==s)e.style.transform=e.sc=s;}
  // a mission begins: the systems switch on
  start(){this.hurts=[];this.mk=null;this.feedN=0;$('feed').replaceChildren();this.key=this.gk=this.bossU='';this.heat=0;this.lost=-1;this.cracks(0);const h=$('hud');h.classList.remove('gl','boot');if(!calm){void h.offsetWidth;h.classList.add('boot');setTimeout(()=>h.classList.remove('boot'),1000);}}
  hit(kill,head,no){this.mk={t:0,kill,head,no};}
  hurt(d,x,z){this.hurts.push({x,z,d,t:1.3});if(this.hurts.length>6)this.hurts.shift();if(d>9)this.gl=Math.max(this.gl,.1+d*.005);this.zap=.25;}
  // a passing remark, in the list of scrapped robots
  note(t){const q=document.createElement('div');q.className='nt';q.textContent=t;q.onanimationend=()=>q.remove();const f=$('feed');f.prepend(q);while(f.children.length>4)f.lastChild.remove();}
  kill(e,how){const n=NAME[e.n];if(!n)return;const w=HOW[how]||LIMB[e.zone]||'scrapped',q=document.createElement('div'),s=document.createElement('span');s.textContent=w;q.append(s,n);q.onanimationend=()=>q.remove();const f=$('feed');f.prepend(q);while(f.children.length>4)f.lastChild.remove();}
  bossParts(P){return Object.values(P).filter(q=>q.max<1e6&&q.k!=='leg');}
  bossScan(n,parts){const k=n+(parts?'+':'');if(this.bosses[k])return this.bosses[k];if(!parts)return this.bosses[n]=null;const L=parts.map(p=>p.j);return this.bosses[k]=scanBot(this.G,n,q=>{const i=L.findIndex(j=>j.includes(q));return i<0?1:2+i;},244,220,this.G.bots.kind(n).d.turn??-.3);}
  cracks(n){for(let i=0;i<3;i++){const e=$('ck'+i),on=i<n;if(e.hidden!==on)continue;e.hidden=!on;if(!on)continue;e.width=620;e.height=420;const c=e.getContext('2d'),ox=rnd(20,90),oy=420-rnd(20,80),A=[];c.lineCap='round';
      const run=(x,y,a,l,w,dep)=>{while(l>0){const s=rnd(14,46),X=x+Math.cos(a)*s,Y=y+Math.sin(a)*s;c.lineWidth=w+1.4;c.strokeStyle='#0008';c.beginPath();c.moveTo(x+1,y+1.5);c.lineTo(X+1,Y+1.5);c.stroke();c.lineWidth=w;c.strokeStyle=`rgba(226,244,250,${.25+w*.28})`;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();x=X;y=Y;l-=s;a+=rnd(-.3,.3);w*=.9;if(dep&&Math.random()<.3)run(x,y,a+rnd(.5,1)*(Math.random()<.5?-1:1),l*.4,w*.7,dep-1);}};
      for(let k=0;k<11;k++){const a=-TAU*k/11+rnd(-.2,.2);run(ox,oy,a,rnd(90,380),rnd(1.1,2),2);}for(const r of[16,34,62]){c.beginPath();for(let k=0;k<=11;k++){const a=-TAU*k/11,q=r*rnd(.75,1.2);c.lineTo(ox+Math.cos(a)*q,oy+Math.sin(a)*q);}c.lineWidth=1;c.strokeStyle='#dff3fa70';c.stroke();}c.fillStyle='#e9f8ff30';c.beginPath();c.arc(ox,oy,11,0,TAU);c.fill();e.classList.add('in');}}
  // ---- every frame, in real time ----
  draw(dt){const G=this.G,p=G.player,g=GUNS[p.gun],a=p.ammo[p.gun],mag=p.magOf(p.gun),H=$('hud');this.T+=dt;this.slow+=dt;const tick=this.slow>.05;if(tick)this.slow=0;
    const k=clamp(p.hp/p.max,0,1);this.set('hpN',String(Math.ceil(p.hp)));this.sc('hpB',k);this.sc('hpG',k);$('hpB').classList.toggle('low',k<.36);this.sc('fcB',p.focus);const sh=p.focus>=.45;$('fcS').classList.toggle('on',sh);this.near=Math.max(0,(this.near||0)-dt);$('fcS').classList.toggle('near',this.near>0);this.set('fcL',G.slowOn?'Slowing time':sh?'Focus, shockwave ready':p.focus<DIVE?'No focus: dive at full speed':'Focus');
    const E=G.edge;this.set('edL',E.off()?'No spare core here':E.full?'Spare core ready':'Spare core charging');this.sc('edB',E.off()?0:E.level);$('edS').classList.toggle('on',E.full);
    // weapon
    const rel=p.rel>0;this.set('mag',rel?'--':String(a.m));this.set('res',rel?'Reloading':p.mod.inf?'∞':String(a.r));$('mag').classList.toggle('low',!rel&&a.m<mag*.2);$('res').classList.toggle('low',!rel&&a.r<mag&&!p.mod.inf);$('rdS').classList.toggle('low',!rel&&a.m<mag*.2);this.sc('rdB',rel?1-p.rel/g.rel:a.m/mag);
    const gk=p.gun+p.own.join()+mag;if(gk!==this.gk){this.gk=gk;this.set('gunN',g.n);this.set('gunD',g.d);$('rdS').style.setProperty('--n',Math.min(mag,24));$('rdS').style.setProperty('--gc',rgb(g.col.map(v=>.45+v*.55)));this.slots.forEach((b,i)=>b.className=p.own[i]?i===p.gun?'sel':'':'no');$('guns').classList.add('up');this.up=1.8;this.heat=0;this.hk=-1;}
    if(this.up>0&&(this.up-=dt)<=0)$('guns').classList.remove('up');if(a.m<this.am&&this.ag===p.gun)this.heat=Math.min(1,this.heat+.1*Math.sqrt(g.rate*8)*(1.1-this.heat)*(.6+g.kick));this.am=a.m;this.ag=p.gun;this.heat=Math.max(0,this.heat-dt*(this.heat>.02?.28:1));
    if(tick){const q=Math.round(this.heat*24)+rel*100;if(q!==this.hk){this.hk=q;this.gunPic(p.gun,this.heat,rel);}}
    const n=p.nades,m=Math.max(3,n);if(this.nn!==n){this.nn=n;const r=$('nadR');while(r.children.length-1<m)r.append(document.createElement('i'));while(r.children.length-1>m)r.lastChild.remove();[...r.children].slice(1).forEach((e,i)=>e.className=i<n?'':'no');}
    // damage and streak
    this.set('bill',G.world.damage.toLocaleString('en-US')+' cr');$('combo').hidden=G.combo<2;if(G.combo>1){const t='×'+G.combo;if($('comboN').textContent!==t){this.set('comboN',t);const e=$('comboN');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');}if(!G.od.on)this.sc('comboT',G.comboT/3.4);}
    this.boss(dt);if(tick){this.scanBody(k,.05);this.radar(k);}this.reticle(dt,p,g,a,mag);
    // sway behind the robot's turns
    if(!calm&&dt>0){const dy=Math.atan2(Math.sin(p.yaw-(this.py??p.yaw)),Math.cos(p.yaw-(this.py??p.yaw)))/dt,dp=(p.pitch-(this.pp??p.pitch))/dt;this.py=p.yaw;this.pp=p.pitch;this.sx=damp(this.sx,clamp(dy*3.5,-16,16)+G.kick*6,9,dt);this.sy=damp(this.sy,clamp(dp*4,-10,10)+clamp(-p.vy*.9,-9,9)+(G.shakeV||0)*rnd(-9,9),9,dt);const x=this.sx.toFixed(1),y=this.sy.toFixed(1);if(x!==this.ox||y!==this.oy){this.ox=x;this.oy=y;H.style.setProperty('--sx',x+'px');H.style.setProperty('--sy',y+'px');}}
    // the display breaks up as the hull gives out
    if(G.state==='play'&&k<.3&&Math.random()<dt*(.35-k)*5)this.gl=rnd(.07,.2);if(G.state==='dead')this.gl=.1;this.gl-=dt;const on=this.gl>0&&!calm&&G.opt.flashes;if(on!==this.gon){this.gon=on;H.classList.toggle('gl',on);}
    const c=k<.15?3:k<.32?2:k<.55?1:0;if(c>this.ck||c<this.ck&&k>[.62,.4,.22][c]||this.ck===undefined){this.ck=c;this.cracks(c);}}
  gunPic(i,h,rel){const c=this.gp,S=this.guns[i],C=GUNS[i].col;c.clearRect(0,0,230,92);tint(c,S,0,0,230,92,()=>[rel?'#7f9aa2':'#d5f3fb',rel?.55:.95]);if(h>.06){const g=c.createLinearGradient(0,0,150,0);g.addColorStop(0,`rgba(255,${190-h*60|0},${120-h*80|0},${h})`);g.addColorStop(.5,`rgba(255,70,20,${h*.75})`);g.addColorStop(1,'rgba(255,50,10,0)');c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(0,0,230,92);c.globalCompositeOperation='source-over';}}
  scanBody(k,dt){const A=SKIN.hero.u.uPl.value;let lost=0,key='';for(let i=1;i<=PLATES;i++){if(A[i]&&!this.was?.[i])this.flash[i]=1.2;if(A[i])lost++;this.flash[i]=Math.max(0,(this.flash[i]||0)-dt);key+=A[i]+(this.flash[i]>0?this.T*16&1:'');}this.was=[...A];
    if(lost!==this.lost){this.lost=lost;this.set('pl',lost?`${PLATES-lost} of ${PLATES} armour plates left`:'Armour complete');$('pl').classList.toggle('bad',lost>3);}
    this.zap=Math.max(0,(this.zap||0)-dt);const lv=k>.6?ICE:k>.3?AMB:'#ff6a42',z=this.zap>0,f=k<.3&&Math.random()<.18;key+=lv+z+f;if(key===this.key)return;this.key=key;const c=this.bod;c.clearRect(0,0,124,178);const dx=f&&!calm?rnd(-5,5):0;
    tint(c,this.body,dx,0,124,178,q=>{const i=q-40;if(i>0){const F=this.flash[i]>0&&(this.T*16&1);return A[i]?[F?'#fff':RED,F?1:.5]:[z?'#fff':lv===ICE?'#dff8ff':lv,1];}return[z?'#ff8a66':lv,lost?.85:.66];});}
  radar(k){const c=this.rad,G=this.G,p=G.player,X=88,Y=38,R=84,q=.42,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),far=26,col=k<.3?'255,106,66':'143,233,255';c.clearRect(0,0,176,76);c.lineWidth=1.2;
    c.fillStyle='rgba(4,12,16,.55)';c.beginPath();c.ellipse(X,Y,R,R*q,0,0,TAU);c.fill();for(const[r,a]of[[1,.8],[.62,.35],[.28,.35]]){c.strokeStyle=`rgba(${col},${a})`;c.beginPath();c.ellipse(X,Y,R*r,R*r*q,0,0,TAU);c.stroke();}
    const s=this.T*.7%1;c.strokeStyle=`rgba(${col},${.5*(1-s)})`;c.beginPath();c.ellipse(X,Y,R*s,R*s*q,0,0,TAU);c.stroke();c.fillStyle=`rgba(${col},.13)`;c.beginPath();c.moveTo(X,Y);c.ellipse(X,Y,R,R*q,0,-Math.PI/2-.6,-Math.PI/2+.6);c.fill();
    const at=(x,z)=>{const dx=x-p.x,dz=z-p.z,f=dx*sy+dz*cy,r=-(dx*cy-dz*sy),l=Math.hypot(f,r),m=Math.min(1,l/far)**.75/(l||1);return[X+r*m*R,Y-f*m*R*q,l];};
    for(const e of G.enemies){if(!e.alive||e.out)continue;const[x,y,l]=at(e.x,e.z);if(l>far*1.6)continue;const hot=e.wind>0||e.shots>0,r=e.boss?6:e.t.smash?4.4:3;c.fillStyle=e.hack>0?'#59ff8d':hot?'#fff':RED;c.globalAlpha=l>far?.45:1;c.beginPath();c.ellipse(x,y,r,r*.72,0,0,TAU);c.fill();if(hot){c.strokeStyle=RED;c.lineWidth=2;c.stroke();}c.globalAlpha=1;}
    if(this.T*6&1){c.fillStyle=AMB;for(const n of G.nades)if(n.foe){const[x,y]=at(n.x,n.z);c.fillRect(x-3,y-3,6,6);}}}
  boss(dt){const G=this.G,F=G.story.foe,B=F?.alive&&!G.boss?.alive?F:G.boss,w=$('bossW'),on=!!B?.alive;if(w.hidden===on){w.hidden=!on;if(on&&!calm){w.style.animation='bt .6s';setTimeout(()=>w.style.animation='',650);}}if(!on)return;const L=this.bossParts(B.parts);
    if(this.bossU!==B){this.bossU=B;this.bk='';this.set('bossN',B.title||B.t.boss);this.bs=this.bossScan(B.n,L);this.bf=[];$('pips').replaceChildren(...L.map(q=>{const e=document.createElement('span');e.textContent=q.nm;return e;}));}
    if(B.relayShield!==undefined)this.set('bossN',B.t.boss+(B.relayShield>0?' • Shield '+Math.ceil(B.relayShield/(B.max*.35)*100)+'%':''));
    this.sc('bossB',B.hp/B.max);this.sc('bossG',B.hp/B.max);const lit=B.r.flash>.2;let key=''+lit;L.forEach((q,i)=>{const k=clamp(q.hp/q.max,0,1),h=Math.ceil(k*20);const e=$('pips').children[i];if(e.k!==h){if(e.k!==undefined)this.bf[i]=k?.14:1;e.k=h;e.style.setProperty('--k',h*5+'%');e.style.setProperty('--c',k>.6?ICE:k>.3?AMB:RED);e.className=k?'':'off';}this.bf[i]=Math.max(0,(this.bf[i]||0)-dt);key+=h+(this.bf[i]>0?'f'+(this.T*14&1):'')+',';});
    if(key===this.bk)return;this.bk=key;const c=this.bc;c.clearRect(0,0,122,110);tint(c,this.bs,0,0,122,110,z=>{if(z===1)return[lit?'#ffd9cc':'#e8795a',lit?.95:.72];const q=L[z-2],k=q.hp/q.max,f=this.bf[z-2]>0&&(this.T*14&1);return k<=0?[f?'#fff':'#8d8a86',f?1:.2]:[f?'#fff':k>.6?ICE:k>.3?AMB:RED,1];});}
  // ---- aiming mark, hits, and where the hurt comes from ----
  reticle(dt,p,g,a,mag){const G=this.G,c=this.ret,T=this.T,on=G.aimOn?.alive?G.aimOn:null,px=innerHeight/2/Math.tan(G.cam.fov*Math.PI/360);c.clearRect(0,0,300,300);if(G.state!=='play'&&G.state!=='pause'&&G.state!=='perk'||G.finalT>.2){return;}
    c.save();c.translate(150,150);c.lineCap='butt';const L=(w,col)=>{c.lineWidth=w;c.strokeStyle=col;},col=on?'#ff6038':'#f6fbfc';
    const arc=(r,s,e)=>{c.beginPath();c.arc(0,0,r,s,e);c.stroke();},ln=(...P)=>{c.beginPath();c.moveTo(P[0],P[1]);for(let i=2;i<P.length;i+=2)c.lineTo(P[i],P[i+1]);c.stroke();};
    // drawn twice: a dark edge keeps it readable over bright scenery
    const sp=clamp((g.spread||.012)*(G.I.aim?.45:1)*(1+p.bloom*.7)*px,7,62);this.sp=damp(this.sp??sp,sp+p.bloom*2,18,dt);const r=this.sp+4,kick=p.bloom*3,cool=clamp(p.cd/(g.rate||1),0,1);
    const shape=()=>{const i=p.gun;c.save();
      if(i===0)for(const s of[1,-1]){c.save();c.scale(s,1);arc(r+8,-.62,.62);ln(r+8,0,r+15,0);c.restore();}
      else if(i===1){for(let k=0;k<4;k++)arc(r,k*TAU/4+.22,k*TAU/4+TAU/4-.22);for(const s of[1,-1]){ln(s*(r+2),0,s*(r+9),0);ln(0,s*(r+2),0,s*(r+9));}}
      else if(i===2){c.rotate((p.spinA||0)*.35);const w=.35+.4*p.spinG;for(let k=0;k<3;k++){arc(r+6,k*TAU/3-w,k*TAU/3+w);const b=k*TAU/3;ln(Math.cos(b)*(r+6),Math.sin(b)*(r+6),Math.cos(b)*(r+13),Math.sin(b)*(r+13));}}
      else if(i===3){const s=24+kick*2;for(const[x,y]of[[1,1],[1,-1],[-1,1],[-1,-1]])ln(x*s,y*(s-10),x*s,y*s,x*(s-10),y*s);for(let k=1;k<4;k++)ln(-9+k*2,s*.34*k+4,9-k*2,s*.34*k+4);}
      else if(i===4){const s=8+cool*16;for(const q of[1,-1]){ln(q*s,0,q*(s+38),0);ln(q*(s+38),-5,q*(s+38),5);ln(0,q*s,0,q*(s+14));}}
      else if(i===5){c.rotate(T*(1.5+cool*16));c.beginPath();for(let k=0;k<12;k++){const b=k*TAU/12;c.lineTo(Math.cos(b)*17,Math.sin(b)*17);c.lineTo(Math.cos(b+.34)*25,Math.sin(b+.34)*25);}c.closePath();c.stroke();}
      else if(i===6){const h=G.ars.held?1:0;this.grip=damp(this.grip||0,h,14,dt/2);for(let k=0;k<3;k++){c.save();c.rotate(k*TAU/3-TAU/4+this.grip*.5);const s=32-this.grip*13;ln(s+8,-9,s,-6,s-8,0,s,6,s+8,9);c.restore();}}
      else if(i===7){for(let k=0;k<3;k++){c.save();c.rotate(-T*1.6+k*TAU/3);c.beginPath();for(let j=0;j<=12;j++){const b=j/12*2.1,q=10+j*1.9;c.lineTo(Math.cos(b)*q,Math.sin(b)*q);}c.stroke();c.restore();}}
      else if(i===8){const s=17+kick;ln(0,-s,s,0,0,s,-s,0,0,-s);for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){ln(x*s,y*s,x*(s+10),y*(s+10));c.strokeRect(x*(s+13)-3,y*(s+13)-3,6,6);}}
      else{c.rotate(T*.8);for(let k=0;k<6;k++){const b=k*TAU/6;ln(Math.cos(b)*14,Math.sin(b)*14,Math.cos(b)*(24+4*Math.sin(T*9+k*2)),Math.sin(b)*(24+4*Math.sin(T*9+k*2)));}arc(13,0,TAU);}
      c.restore();};
    L(5,'#0007');shape();L(2.2,col);shape();c.fillStyle='#0009';c.beginPath();c.arc(0,0,3.4,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.arc(0,0,2,0,TAU);c.fill();
    // right: rounds left, or the reload. left: the target's strength
    const A=.62,R=64,bow=(s,k,C)=>{L(6,'#0007');arc(R,s>0?-A:Math.PI-A,s>0?A:Math.PI+A);L(3.5,C);if(k>0){if(s>0)arc(R,A-2*A*k,A);else arc(R,Math.PI-A,Math.PI-A+2*A*k);}},rel=p.rel>0,am=a.m/mag;
    if(rel){bow(1,1-p.rel/g.rel,AMB);if(!p.snapped){const k=1-p.rel/g.rel,ok=k>=SNAP[0]&&k<=SNAP[1];L(ok?13:9,ok?'#fff':'#ffd27a');arc(R,A-2*A*SNAP[1],A-2*A*SNAP[0]);}}else if(p.hotN>0&&p.hotGun===p.gun)bow(1,am,'#ffb52e');else if(!p.mod.inf){c.globalAlpha=am<.25&&(T*5&1)?1:.8;bow(1,am,am<.25?RED:BONE);c.globalAlpha=1;}if(on&&on.max)bow(-1,clamp(on.hp/on.max,0,1),'#ff6038');
    if(on&&G.weak&&G.I.aim){c.save();c.font='700 16px Rajdhani';c.textAlign='center';c.fillStyle='#ffda87';c.shadowColor='#000';c.shadowBlur=4;c.fillText(G.weak.toUpperCase(),0,Math.max(56,r+22));c.restore();}
    if(g.rocket){c.font='700 19px Rajdhani';c.textAlign='left';const d=Math.round(Math.hypot(p.aimPt.x-p.x,p.aimPt.z-p.z))+' m';c.fillStyle='#000a';c.fillText(d,35,41);c.fillStyle=col;c.fillText(d,34,40);}
    if(G.edge.on){const k=G.edge.left,w=T*9&1;L(13,'#0009');arc(86,0,TAU);L(8,w?'#fff':'#ff4a22');arc(86,-TAU/4,-TAU/4+TAU*k);}
    const M=this.mk;if(M){M.t+=dt;const D=M.kill?.34:.18,f=M.t/D;if(f>=1)this.mk=null;else{const s=(M.kill?13:9)+f*(M.kill?14:5),l=M.kill?13:8;for(const[w,C]of[[6,'#0008'],[M.kill?3.6:2.6,M.kill?'#ff3a14':M.no?'#4aa8ff':M.head?'#ffd24a':'#fff']]){L(w,C);c.globalAlpha=1-f*f;for(let k=0;k<4;k++){c.save();c.rotate(TAU/8+k*TAU/4);ln(s,0,s+l,0);c.restore();}}c.globalAlpha=1;}}
    const ang=(x,z)=>-Math.PI/2-(Math.atan2(x-p.x,z-p.z)-p.yaw);
    for(let i=this.hurts.length-1;i>=0;i--){const h=this.hurts[i];if((h.t-=dt)<=0){this.hurts.splice(i,1);continue;}const b=ang(h.x,h.z),w=.2+Math.min(.45,h.d*.018),f=Math.min(1,h.t),o=118+(h.t>1.15?(h.t-1.15)*90:0);c.globalAlpha=f;L(13,'#ff2e0c55');arc(o,b-w,b+w);L(5,'#ff4a22');arc(o,b-w,b+w);c.save();c.rotate(b);c.fillStyle='#ff4a22';c.beginPath();c.moveTo(o+14,0);c.lineTo(o+3,-8);c.lineTo(o+3,8);c.fill();c.restore();c.globalAlpha=1;}
    // a grenade close by, and robots about to fire from outside the view
    for(const n of G.nades)if(n.foe&&Math.hypot(n.x-p.x,n.z-p.z)<7){const b=ang(n.x,n.z);c.save();c.rotate(b);c.fillStyle=T*8&1?'#fff':AMB;c.beginPath();c.moveTo(108,0);c.lineTo(92,-10);c.lineTo(92,10);c.fill();c.rotate(0);c.translate(80,0);c.rotate(-b);c.beginPath();c.arc(0,1,7,0,TAU);c.fill();c.fillRect(-3,-10,6,5);c.restore();}
    let w=0;for(const e of G.enemies)if(w<3&&e.alive&&!e.out&&e.wind>0){const b=ang(e.x,e.z),q=Math.atan2(Math.sin(b+Math.PI/2),Math.cos(b+Math.PI/2));if(Math.abs(q)<.75)continue;w++;L(3,AMB);for(const o of[132,138])arc(o,b-.07,b+.07);}
    c.restore();}
}
