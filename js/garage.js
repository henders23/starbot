// The upgrade screen: inspect the robot in the repair yard, spend upgrade points, watch the part get welded on.
// game.garage.open(done) shows it from any menu; done() runs when the player leaves.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,smooth,angDiff} from './util.js';
import {U} from './gfx.js';
import {SKIN} from './skins.js';
import {pose,SCALE} from './robots.js';
import {P} from './fx.js';
import {Yard,DECK} from './yard.js';
import {service} from './service.js';
import {Gear,SEAM} from './gear.js';
import {Progress,SYSTEMS} from './upgrades.js';

const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
// how the robot turns and where the camera goes for each system: [robot turn, distance, height, camera height offset]
const VIEW={all:[.32,5.6,1.25,.45],head:[.5,2.5,2.33,.08],core:[2.6,3.3,1.85,.3],armour:[.5,3.3,1.72,.15],arms:[1.05,4,1.6,.3],pods:[.5,3.2,2.25,.15],legs:[2.4,3.3,.82,.3],chest:[.4,3,1.8,.15]};
const CSS=`#yard{position:fixed;inset:0;z-index:4;pointer-events:none;text-shadow:0 1px 4px #000a}
#yard button,#yard .side{pointer-events:auto}
#yard::before{content:'';position:absolute;left:0;top:0;width:min(620px,60vw);height:190px;background:radial-gradient(ellipse at 0 0,#07090ae0,#07090a80 45%,#0000 72%)}
#yard .top{position:absolute;left:28px;top:22px;width:min(330px,42vw)}#yard .top h2{text-align:left;font-size:44px}
#yard .rank{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:4px;font-size:14px}#yard .rank b{font:700 23px Rajdhani,"Arial Black",sans-serif}
#yard .xp{height:8px;background:#0009;margin-top:5px}#yard .xp i{display:block;height:100%;background:var(--ice);transform-origin:left;transition:transform .5s}
#yard .side{position:absolute;right:0;top:0;bottom:0;width:min(400px,38vw);padding:22px 28px 22px 26px;background:linear-gradient(90deg,#0b0e10d9,#0b0e10f2);display:flex;flex-direction:column;gap:14px;text-shadow:none}#yard .list{flex:1;min-height:0;overflow:auto}
#yard .pts{display:flex;align-items:center;gap:12px;font-size:14px;line-height:1.25}#yard .pts b{font:700 55px/0.81 Rajdhani,"Arial Black",sans-serif;color:var(--ice)}
#yard .tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#yard .tabs button{background:#232a2e;color:var(--bone);font-size:19px;padding:8px 8px;min-height:54px;clip-path:none;line-height:1.1}#yard .tabs button:hover{background:#30393e}#yard .tabs button[aria-pressed=true]{background:var(--bone);color:var(--ink)}
#yard .tabs span{display:flex;gap:4px;margin-top:6px}#yard .tabs i{width:16px;height:5px;background:#fff3}#yard .tabs [aria-pressed=true] i{background:#0003}#yard .tabs i.on{background:var(--ice)!important}#yard .tabs [aria-pressed=true] i.on{background:#0a7f9c!important}
#yard ol{list-style:none;padding:0;display:grid;gap:8px}#yard li{padding:12px 14px;background:#1a2023;display:grid;gap:3px}#yard li b{font:700 23px/1.03 Rajdhani,"Arial Black",sans-serif}#yard li p{font-size:14px;line-height:1.35;color:#d6d2c7}#yard li.done{background:#14323a}#yard li.done p{color:#cfe6ea}#yard li.lock b,#yard li.lock p{color:#9b9a93}
#yard li button{margin-top:8px;justify-self:start;font-size:20px;min-height:44px;padding:9px 20px}#yard li button:disabled{background:#3a4347;color:#b9b8b0;cursor:default}#yard li small{font-size:13px;color:var(--ice)}
#yard .undo{background:none;color:var(--bone);font:500 13px "IBM Plex Mono",monospace;text-decoration:underline;padding:6px 0;min-height:0;clip-path:none}#yard .undo:hover{color:#fff}
#yard .foot{margin-top:auto;display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}
#yard .pin{position:absolute;left:0;top:0;padding:7px 12px 7px 10px;min-height:40px;font-size:18px;background:#0e1315d0;color:var(--bone);clip-path:none;white-space:nowrap;display:flex;align-items:center;gap:8px}#yard .pin:hover{background:#2b353a}#yard .pin i{width:10px;height:10px;transform:rotate(45deg);background:#8d8c85}#yard .pin.some i{background:var(--ice)}#yard .pin.can i{background:var(--red)}
#yard svg{position:absolute;inset:0;width:100%;height:100%}#yard line{stroke:#efe9dc90;stroke-width:1.5}#yard circle{fill:#efe9dc}
#yard .tip{position:absolute;left:28px;bottom:22px;font-size:13px;color:#e6e2d7;background:rgba(10,13,15,.72);padding:5px 10px}
#yard .note{position:absolute;left:31%;bottom:13%;transform:translateX(-50%);font:700 clamp(26px,3.6vw,46px)/0.9 Rajdhani,"Arial Black",sans-serif;opacity:0;transition:opacity .25s;text-align:center}#yard .note.on{opacity:1}
body.yard #view{cursor:grab}body.yard #view.drag{cursor:grabbing}
#menu .upg small b,#over .upg small b{font-weight:600}#xpGain{text-align:center;max-width:46ch}#xpGain b{font:700 31px Rajdhani,"Arial Black",sans-serif;color:var(--ice);display:block}
@media(max-width:760px),(orientation:portrait){#yard .side{width:100%;top:auto;height:48%;padding:14px 16px;gap:10px;background:#0b0e10ee}#yard::before{content:'';position:absolute;left:0;top:0;width:min(620px,60vw);height:190px;background:radial-gradient(ellipse at 0 0,#07090ae0,#07090a80 45%,#0000 72%)}
#yard .top{left:16px;top:10px;width:76vw}#yard .rank{font-size:14px;white-space:nowrap}#yard .rank b{font-size:18px}#yard .top h2{font-size:30px}#yard .tip,#yard .pin,#yard svg{display:none}#yard .pts b{font-size:36px}#yard .note{left:50%;bottom:52%}#yard .tabs button{min-height:48px;font-size:17px;padding:6px 8px}}
@media(max-height:620px) and (min-width:761px){#yard .side{padding:12px 20px;gap:9px}#yard li{padding:8px 12px}#yard li p{font-size:15px}#yard .pts b{font-size:38px}#yard .tabs button{min-height:44px;font-size:15px;padding:5px 7px}#yard .top h2{font-size:32px}#yard .tip{display:none}}
@media(prefers-reduced-motion:reduce){#yard *{transition:none!important}}`;

// the reactor ring sits on the chest, the other reactor parts on the back
const view=(id,k)=>id==='core'&&(k==='core3'||!k&&Progress.up.core>1)?VIEW.chest:VIEW[id]||VIEW.all;
const v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),c3=new THREE.Vector3();
export class Garage{
  constructor(G){this.G=G;this.on=false;this.gear=new Gear(G.scene,G.bots.mat);this.gear.set(Progress.up);Progress.listeners.add(()=>this.label());
    document.head.append(el('style','',CSS));this.dom();
    for(const[nav,ref]of[['#menu nav','#bOpt'],['#over nav','#bHome']]){const b=el('button','upg thin','Repair yard'),s=el('small');b.append(s);document.querySelector(nav).insertBefore(b,document.querySelector(ref));b.onclick=()=>{const over=nav.startsWith('#over');G.snd.start();this.open(()=>{document.querySelector(over?'#over':'#menu').hidden=false;if(over){G.state='over';document.body.className='play';}else G.title();});};}
    const x=el('p');x.id='xpGain';document.querySelector('#tally').after(x);this.label();}
  label(){const n=Progress.points;for(const s of document.querySelectorAll('.upg small'))s.textContent=n>0?`Upgrade your robot: ${n} point${n>1?'s':''} to spend`:'Inspect and upgrade your robot';}
  // experience line on the results screen
  paid(r){const e=document.getElementById('xpGain');e.replaceChildren();e.hidden=!r.xp;if(!r.xp)return;const up=r.rankAfter-r.rankBefore;if(up>0)this.G.sound('rankUp');e.append(el('b','',`${r.xp.toLocaleString('en-US')} experience earned`),up>0?`Rank ${r.rankAfter}. ${up>1?up+' new upgrade points':'New upgrade point'} to spend in the repair yard.`:`Rank ${r.rankAfter}. ${(Progress.rankXp[1]-Progress.rankXp[0]).toLocaleString('en-US')} more for the next upgrade point.`);}
  dom(){const r=this.root=el('section');r.id='yard';r.hidden=true;r.setAttribute('aria-label','Repair yard');
    const svg=this.svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');r.append(svg);
    const top=el('div','top');top.append(el('h2','','Repair yard'));const rk=el('div','rank');this.rk=el('b');this.rx=el('span');rk.append(this.rk,this.rx);const xp=el('div','xp');this.xb=el('i');xp.append(this.xb);top.append(rk,xp);r.append(top);
    this.pins=SYSTEMS.map(s=>{const b=el('button','pin');b.append(el('i'),s.n);b.onclick=()=>this.pick(s.id);r.append(b);const g=document.createElementNS(svg.namespaceURI,'g');g.append(document.createElementNS(svg.namespaceURI,'line'),document.createElementNS(svg.namespaceURI,'circle'));g.lastChild.setAttribute('r','3.5');svg.append(g);return{s,b,g};});
    const sd=el('div','side'),pt=el('div','pts');this.pn=el('b');this.pt=el('span');pt.append(this.pn,this.pt);this.tabs=el('div','tabs');this.tab=SYSTEMS.map(s=>{const b=el('button','',s.n),q=el('span');for(let i=0;i<3;i++)q.append(el('i'));b.append(q);b.onclick=()=>this.pick(this.sel===s.id?'all':s.id);this.tabs.append(b);return b;});
    this.list=el('div','list');const ft=el('div','foot'),back=el('button','hot','Done');back.onclick=()=>this.close();this.rs=el('button','undo','Take everything off');this.rs.onclick=()=>{Progress.reset();this.job=null;this.G.sound('partUndo');this.ui();};const record=el('button','undo','Service record');record.id='service';record.onclick=()=>service(this);ft.append(back,record,this.rs);sd.append(pt,this.tabs,this.list,ft);r.append(sd);
    r.append(el('div','tip','Drag to turn your robot, scroll to zoom'));this.note=el('div','note');this.note.setAttribute('role','status');r.append(this.note);document.body.append(r);
    // turn and zoom
    const cv=document.getElementById('view');let d=null;cv.addEventListener('pointerdown',e=>{if(!this.on)return;d={x:e.clientX,y:e.clientY,id:e.pointerId};cv.setPointerCapture?.(e.pointerId);cv.classList.add('drag');});
    cv.addEventListener('pointermove',e=>{if(!this.on||!d||e.pointerId!==d.id)return;const dx=(e.clientX-d.x)*.009;this.dy+=dx;this.spin=dx*40;this.lift=clamp(this.lift+(e.clientY-d.y)*.004,-.5,1.1);d.x=e.clientX;d.y=e.clientY;this.idle=0;});
    const end=()=>{d=null;cv.classList.remove('drag');};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);this.held=()=>!!d;
    cv.addEventListener('wheel',e=>{if(this.on)this.zoom=clamp(this.zoom*(e.deltaY>0?1.09:.92),.6,1.45);},{passive:true});
    addEventListener('keydown',e=>{if(!this.on||document.querySelector('dialog[open]'))return;if(e.code==='Escape'){e.stopPropagation();this.sel==='all'?this.close():this.pick('all');}const i=SYSTEMS.findIndex(s=>s.id===this.sel);if(e.code==='ArrowRight'||e.code==='ArrowDown')this.pick(SYSTEMS[(i+1)%6].id);if(e.code==='ArrowLeft'||e.code==='ArrowUp')this.pick(SYSTEMS[(i+5+(i<0))%6].id);});}
  open(done){const G=this.G;if(this.on)return;G.movie?.close();G.start?.close();this.done=done;this.on=true;G.g.noProbe();G.state='garage';G.snd.bank.scene('garage');G.snd.slow(1,0);for(const i of['menu','over','pause','perks','hud'])document.getElementById(i).hidden=true;document.body.className='yard';this.root.hidden=false;document.exitPointerLock?.();
    const Y=this.yard&&this.q===G.g.qn?this.yard:null;if(!Y){this.yard?.dispose?.();this.yard=new Yard(G);this.q=G.g.qn;}const s=this.yard.scene;
    // the game's robots, particles, sun and sky move into the yard while it is open
    this.back=[...Object.values(G.bots.k).flatMap(k=>k.list),G.fx.mesh,G.fx.dec,...G.fx.lights,G.sun,G.sun.target,G.skyG];s.add(...this.back);this.gear.move(s);G.fx.clear();this.yard.w.grid.use();
    this.keep={tint:U.uTint.value.clone(),amb:U.uAmb.value.clone(),fog:U.uFog.value.clone()};U.uTint.value.set(1,1,1);U.uAmb.value.multiplyScalar(.8);U.uFog.value.set(.035,.03,.03,.014);if(SKIN.hero){this.keep.dmg=SKIN.hero.u.uDmg.value;this.keep.pl=Float32Array.from(SKIN.hero.u.uPl.value);SKIN.hero.u.uDmg.value=0;SKIN.hero.u.uPl.value.fill(0);}
    const r=this.r=this.r||G.bots.make('hero');for(const q in r.o)r.hide[q]=/^[a-z]\d/.test(q)&&!/^[a-z]0[LR]$/.test(q);this.st={x:0,y:DECK,z:0,yaw:0,vx:0,vz:0,aim:new THREE.Vector3(0,0,1),relaxed:true};
    this.t=0;this.dy=0;this.spin=0;this.lift=0;this.zoom=1;this.idle=9;this.yaw=-1.2;this.job=null;this.sel='';this.look=null;this.cheer=0;this.pick('all');G.hurtA=0;G.slowA=0;this.ui();}
  close(){const G=this.G;if(!this.on)return;this.on=false;G.snd.bank.reset();this.finish();this.root.hidden=true;document.body.className='';G.scene.add(...this.back);this.gear.move(G.scene);this.gear.set(Progress.up);G.fx.clear();G.world.grid.use();U.uTint.value.copy(this.keep.tint);U.uAmb.value.copy(this.keep.amb);U.uFog.value.copy(this.keep.fog);if(SKIN.hero&&this.keep.pl){SKIN.hero.u.uDmg.value=this.keep.dmg;SKIN.hero.u.uPl.value.set(this.keep.pl);}
    G.skyG.rotation.set(0,0,0);G.camP.set(0,0,0);this.label();this.done?.();}
  pick(id){if(this.sel===id)return;this.sel=id;this.dy=0;this.lift=0;this.zoom=1;this.idle=id==='all'?0:9;if(this.t>.1)this.G.sound('reload',null,.5);this.ui();}
  say(t){this.note.textContent=t;this.note.classList.add('on');clearTimeout(this.nt);this.nt=setTimeout(()=>this.note.classList.remove('on'),1900);}
  ui(){const n=Progress.points,[a,b]=Progress.rankXp;this.rk.textContent='Rank '+Progress.rank;this.rx.textContent=`${a.toLocaleString('en-US')} of ${b.toLocaleString('en-US')} experience`;this.xb.style.transform=`scaleX(${clamp(a/b,0,1)})`;
    this.pn.textContent=n;this.pt.textContent=(n===1?'upgrade point to spend.':'upgrade points to spend.')+' Every new rank gives one more.';this.rs.hidden=!Progress.spent;
    SYSTEMS.forEach((s,i)=>{const t=Progress.up[s.id],nx=Progress.next(s.id),B=this.tab[i];B.setAttribute('aria-pressed',s.id===this.sel);[...B.querySelectorAll('i')].forEach((e,k)=>{e.className=k<t?'on':'';});B.setAttribute('aria-label',`${s.n}, ${t} of 3 upgrades fitted`);this.pins[i].b.className='pin'+(nx&&nx.cost<=n?' can':t?' some':'');});
    const s=SYSTEMS.find(q=>q.id===this.sel);this.list.replaceChildren();
    if(!s){const fitted=SYSTEMS.flatMap(q=>q.ups.slice(0,Progress.up[q.id]));const p=el('p','',fitted.length?'Fitted to your robot:':'Pick a part of your robot to see its upgrades. They stay fitted on every mission, and you can take them off again for free.');this.list.append(p);if(fitted.length){const o=el('ol');o.style.marginTop='8px';for(const f of fitted){const l=el('li','done');l.append(el('b','',f.n),el('p','',f.d));o.append(l);}this.list.append(o);}}
    else{const have=Progress.up[s.id],o=el('ol');s.ups.forEach((x,k)=>{const l=el('li',k<have?'done':k>have?'lock':'');l.append(el('b','',x.n),el('p','',x.d));if(k<have)l.append(el('small','','Fitted'));else if(k>have)l.append(el('p','',`${k+1} points, after ${s.ups[k-1].n.toLowerCase()}`));else{const c=k+1,bt=el('button','hot',`Fit for ${c} point${c>1?'s':''}`);bt.disabled=c>n;if(c>n)bt.textContent=`Needs ${c} point${c>1?'s':''}`;bt.onclick=()=>this.fit(s.id);l.append(bt);}if(k===have-1){const z=el('button','undo','Take off and get the points back');z.onclick=()=>{this.finish();Progress.refund(s.id);this.G.sound('clank');this.ui();};l.append(z);}o.append(l);});this.list.append(o);}
    if(!s&&this.G.honours)this.list.append(this.G.honours.panel());
    if(!this.job)this.gear.set(Progress.up);}
  fit(id){this.finish();const x=Progress.next(id);if(!x||!Progress.buy(id))return;const k=id+x.tier;this.gear.set(Progress.up,k);this.job={k,id,x,t:0,seam:SEAM[k]};this.G.sound('partIn');this.G.sound('yardArm',null,.6);this.zoom=1;this.dy=0;this.lift=0;this.ui();}
  finish(){if(!this.job)return;this.job=null;this.gear.set(Progress.up);}
  // called every frame instead of the game's own update
  tick(rdt){const G=this.G,Y=this.yard,r=this.r,st=this.st,fx=G.fx,dt=rdt,V=view(this.sel,this.job?.k);this.t+=dt;this.idle+=dt;
    if(!this.held()){this.dy+=this.spin*dt*.3;this.spin*=Math.exp(-4*dt);if(this.sel==='all'&&this.idle>2.5)this.dy+=dt*.22;}
    this.turning=Math.abs(angDiff(V[0]+this.dy,this.yaw))>.023;this.welding=false;Y.torchOn=false;
    this.yaw+=angDiff(V[0]+this.dy,this.yaw)*(1-Math.exp(-6*dt));st.yaw=this.yaw;
    // the robot breathes, looks around, raises its guns when you look at its arms, and shows off a new part
    const J=this.job,flex=this.cheer=Math.max(0,this.cheer-dt),arms=this.sel==='arms';st.relaxed=!arms&&!(flex>.3&&flex<1.7);const la=Math.sin(this.t*.5)*.25;st.aim.set(Math.sin(st.yaw+la*.4),arms?-.08:flex>.3?.5:-.03+.04*Math.sin(this.t*.8),Math.cos(st.yaw+la*.4)).normalize();st.recoil=J&&J.t>1&&J.t<2.5?.3+.3*Math.sin(this.t*40):0;st.crouch=flex>0&&this.cheerLeg?.5*Math.sin(Math.min(1,(1.9-flex)/1.9*2)*Math.PI):0;
    Y.turn(this.yaw);G.bots.begin();pose(r,st,dt);r.o.head.rotation.y+=la+(J?(.5*(J.k.startsWith('arm')||J.id==='pods'?1:0)):0);r.root.updateMatrixWorld(true);G.bots.draw(r);
    // welding arms: idle sway, hover over the part being looked at, or fit a new one
    const A=[Y.a.L,Y.a.R];let off=null;
    if(J){J.t+=dt;const T=J.t,n=J.seam.length,sp=smooth(.75,1.35,T);off=w.set(.0,.55*(1-sp),0);v.set(r.o.torso.matrixWorld.elements[12],0,r.o.torso.matrixWorld.elements[14]);
      for(let i=0;i<2;i++){const a=A[i],q=J.seam.reduce((m,s)=>{u.set(s[1],s[2],s[3]).applyMatrix4(r.o[s[0]].matrixWorld);const d=Math.hypot(u.x-a.x,u.z-a.z)+(n>1&&m&&m.s===A[0].seamPick&&i?0:0);return!m||d<m.d?{d,s,p:u.clone()}:m;},null),p=q.p,o=c3.set(p.x-0,0,p.z-0);o.y=.12;if(o.lengthSq()<.02)o.set(i?1:-1,.2,-.6);o.normalize();const wob=T>1.35&&T<2.7?1:0,out=T<1.35?.16:.05;
        a.want.copy(p).addScaledVector(o,out);a.want.y+=(1-sp)*.55+Math.sin(T*9+i*2)*.05*wob;a.want.x+=Math.cos(T*7+i)*.05*wob;a.wd.copy(o).negate();a.wd.y-=.35;a.wd.normalize();a.k=T<2.7?9:5;if(T>2.8){a.want.copy(a.home);a.wd.set(0,-1,0);}
        if(T>1.35&&T<2.65&&Math.sin(T*23+i*1.7)>-.55){this.welding=true;Y.torch('J'+i,a.tip,dt,{force:true,n:110,light:14,s:.7,z:.5});if(Math.random()<dt*9)G.sound('zap',null,.25);}}
      if(T>1.3&&!J.hit){J.hit=true;G.sound('clank');G.sound('land',null,.5);G.shakeV=.25;}
      if(T>2.7&&!J.end){J.end=true;this.cheer=1.9;this.cheerLeg=J.id==='legs';this.say(J.x.n+' fitted');G.sound('partDone');for(const s of J.seam.slice(0,4)){u.set(s[1],s[2],s[3]).applyMatrix4(r.o[s[0]].matrixWorld);fx.add(P.GLOW,u.x,u.y,u.z,0,0,0,.45,.5,1.1,1.2,4,5);fx.sparks(u.x,u.y,u.z,0,.4,0,12,[.5,.9,1],4);}}
      if(T>3.3){this.job=null;this.gear.set(Progress.up);off=null;}}
    else for(let i=0;i<2;i++){const a=A[i],s=i?1:-1;a.k=3.5;a.want.copy(a.home);a.want.x=s*(1.55+Math.sin(this.t*.7+i*2)*.1);a.want.z=-.95+Math.sin(this.t*.5+i)*.12;a.want.y=1.75+Math.sin(this.t*.9+i*3)*.12;a.wd.set(-s*.55,-.75,.35).normalize();}
    this.gear.draw(r,true,J?.k,off);
    Y.update(dt,this.t);Y.arms.update(dt);G.bots.end();G.fx.update(dt,rdt,[]);this.camera(dt);this.place();
    const S=G.sun;S.position.set(3.2,16,5);S.target.position.set(0,0,-3);S.target.updateMatrixWorld();const c=G.cam;G.skyG.position.copy(c.position);G.skyG.rotation.y=1.62;
    const m=G.g.mOut.uniforms;m.slow.value=m.hurt.value=m.kick.value=0;m.time.value=this.t;U.uTime&&(U.uTime.value=this.t);G.snd.calm=false;G.snd.heat=damp(G.snd.heat,.15,1.5,rdt);G.snd.music(G);}
  draw(){const f=this.yard.w.rooms.map(r=>r.fm);this.G.g.render(this.yard.scene,f);}
  camera(dt){const G=this.G,c=G.cam,V=view(this.sel,this.job?.k),asp=innerWidth/innerHeight,tall=asp<1||innerWidth<=760,f=tall?48:34;
    const J=this.job?.t??9,d=(V[1]*(tall?1.5:1)+(J<2.7?.25:0))*this.zoom*(tall?1:Math.max(1,1.5/asp)),h=V[2],k=this.look?1-Math.exp(-4.2*dt):1,L=this.look||(this.look={d:d+2.2,h:h+.5,l:V[3]+.6,s:0,f});
    L.d=lerp(L.d,d,k===1?0:k);L.h=lerp(L.h,h,k===1?0:k);L.l=lerp(L.l,V[3]+this.lift,k===1?0:k);
    const halfW=Math.tan(f*Math.PI/360)*L.d*asp,halfH=Math.tan(f*Math.PI/360)*L.d,sx=tall?0:halfW*.36,sy=tall?-halfH*.37:0;G.shakeV=Math.max(0,G.shakeV-dt*1.5);const q=G.shakeV*G.shakeV*.08,t=this.t,dr=.05;
    c.position.set(sx+Math.sin(t*.23)*dr+Math.sin(t*61)*q,Math.max(.25,L.h+L.l+sy+Math.sin(t*.31)*dr*.6+Math.sin(t*73)*q),L.d);c.up.set(0,1,0);c.fov=f;c.lookAt(sx,L.h+sy,0);c.updateProjectionMatrix();}
  // labels that point at each system in the overview
  place(){const all=this.sel==='all'&&!this.job&&this.t>.8,W=innerWidth,H=innerHeight;this.svg.style.opacity=all?1:0;const c=this.G.cam;c.updateMatrixWorld();
    const L=this.pins.map((p,i)=>{p.b.hidden=!all;const[j,x,y,z]=p.s.at;u.set(x,y,z).applyMatrix4(this.r.o[j].matrixWorld).project(c);return{p,x:(u.x*.5+.5)*W,y:(-u.y*.5+.5)*H};});if(!all)return;
    u.set(0,1.2,0).project(c);const cx=(u.x*.5+.5)*W,gap=Math.min(W*.17,210);for(const[side,ids]of[[-1,['pods','armour','arms']],[1,['head','core','legs']]])ids.forEach((id,i)=>{const q=L.find(z=>z.p.s.id===id),ty=H*[.27,.47,.66][i],b=q.p.b,bw=b.offsetWidth,x=side<0?cx-gap-bw:cx+gap;b.style.transform=`translate(${x}px,${ty-20}px)`;const l=q.p.g.firstChild,d=q.p.g.lastChild;l.setAttribute('x1',side<0?x+bw:x);l.setAttribute('y1',ty);l.setAttribute('x2',q.x);l.setAttribute('y2',q.y);d.setAttribute('cx',q.x);d.setAttribute('cy',q.y);});}
}
