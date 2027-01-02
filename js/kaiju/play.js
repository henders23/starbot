// Kaiju rampage: for one mission you are the giant, and the place is a shipyard city the size of a carpet.
// Wade ashore and knock the cranes down, swat the fleet, flatten the three yards, then fight the dry dock, which turns out to be your size.
//   city.js    buildings that are cut, topple and bring their neighbours down       units.js  warships, fighters, tanks, mechs, shells
//   titan.js   the giant: moves, blows, grabs, core beam, camera                     rival.js  the Harbourmaster
// Nothing outside js/kaiju/ knows about it. titan.js takes over the player object for the mission and gives it back in dispose().
import * as THREE from '../../vendor/three.module.min.js';
import {U} from '../gfx.js';
import {rnd,pick,clamp,damp,lerp,smooth} from '../util.js';
import {outdoor,far,fbm,horizon} from '../places/land.js';
import {P} from '../fx.js';
import {City,QUAY,CITY,SEA,floorAt,PV} from './city.js';
import {Titan} from './titan.js';
import {Units} from './units.js';
import {Rival,dock} from './rival.js';
const V=new THREE.Vector3(),W=new THREE.Vector3(),C=new THREE.Vector3(),DK=[0,27.5];

export function kaijuMap(w){
  const{hgt,mesh,B}=outdoor(w,'harbour',{name:'Big Day',size:[64,64],hill:(x,z,e)=>{if(z<QUAY+1)return -e*.3-1.2;const k=clamp((e-3)/40,0,1),m=clamp((z+12)/14,0,1);return m*(k*k*(2+16*Math.pow(1-Math.abs(fbm(x*.016+3,z*.016+7,5)*2-1),2.2))+Math.pow(clamp((e-60)/220,0,1),1.2)*70*Math.pow(1-Math.abs(fbm(x*.007+1,z*.007+5,5)*2-1),2));}});
  w.hgt=(x,z)=>Math.max(0,hgt(x,z));w.land=mesh;w.solid(-32,0,QUAY,32,CITY,33);w.start={x:0,z:-29,yaw:0};w.drops=[];w.city=new City(w);
  const d=w.dock=new THREE.Mesh(dock(),w.city.mp);d.position.set(DK[0],CITY,DK[1]);d.castShadow=d.receiveShadow=true;w.scene.add(d);horizon(w,18,330,0xffb070);}

const CSS=`.kai #arm,.kai #ret{display:none!important}#kai{position:absolute;right:24px;bottom:20px;width:250px;text-align:right;color:#efe9dc;transform-origin:100% 100%;transform:translate(var(--sx),var(--sy)) perspective(800px) rotateY(-9deg)}#kai b{display:block;font:700 21px/1.1 Rajdhani,"Arial Narrow",sans-serif}#kai .n{font:900 46px/.95 Rajdhani,"Arial Narrow",sans-serif;font-variant-numeric:tabular-nums}
#kai .seg{height:14px;margin:5px 0 12px;--n:22}#kai .seg i{background:#5f8d9a;transform-origin:right}#kai .seg.on i{background:#6fe3ff;box-shadow:0 0 14px #37c8ff}#kai .lab{display:block}#kai dl{display:grid;grid-template-columns:1fr auto;gap:3px 9px;margin:12px 0 0;justify-items:end;align-items:center}#kai dt{font:500 15px/1.2 "IBM Plex Mono",monospace;color:#c9d6d8}#kai dd{margin:0;min-width:58px;text-align:center;font:700 13px/19px Rajdhani,sans-serif;background:#070c0ec0;border-top:2px solid #ffffff40;padding:0 6px}#kai .off{opacity:.38}#kai .now{color:#fff}#kai .now+dd{border-color:#ff5226;background:#ff522650}
#kaiR{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;border:2px solid #efe9dca0;box-shadow:0 0 0 1px #0006,inset 0 0 0 1px #0006}#kaiR::after{content:"";position:absolute;left:13px;top:13px;width:4px;height:4px;border-radius:2px;background:#fff}#kaiR.on{border-color:#ff5226;border-radius:4px;transform:rotate(45deg)}#kaiR.beam{border-color:#6fe3ff}
@media(max-height:800px){#kai{zoom:.88}}@media(max-height:640px){#kai{zoom:.74}}.cin #kai,.cin #kaiR{opacity:0}`;

export function kaiju(G,op={}){
  const w=G.world,city=w.city,low=G.g.qn==='low',fx=G.fx,S={st:'',ph:0,pct:0,tT:0,tJ:0,tM:0,mk:3};let cin=null,sx=0,mus=null,T,N;const AIR=U.uFog.value.clone();
  const K={city,S,rival:null,
    foes(x,z,r){const L=N.foes(x,z,r);if(R()){for(const s of K.rival.spots()){const d=Math.hypot(s.x-x,s.z-z);if(d<r+s.r)L.push({x:s.x,y:s.y,z:s.z,r:s.r,big:(s.k==='core'?1.3:s.k==='body'?-.2:.5)});}}return L;},
    strike(x,y,z,r,dmg,f,hm){return N.strike(x,y,z,r,dmg,f,hm)+(R()?K.rival.strike(x,y,z,r,dmg,f,hm):0);},
    wave(x,z,r,dmg){N.wave(x,z,r,dmg);if(R()){const b=K.rival,d=Math.hypot(b.x-x,b.z-z);if(d<r*.75&&dmg>60){b.blow('body',dmg*1.4,b.x,.6,b.z,b.x-x,b.z-z,1);}}},
    tread(x,z,r){N.tread(x,z,r);},
    beamHit(o,d,Tm,dmg){const a=R()?K.rival.ray(o,d,Tm):null,b=N.burnAt(o,d,a?a.t:Tm,dmg);if(b!==null)return b;if(a){V.copy(o).addScaledVector(d,a.t);K.bt=(K.bt||0)+dmg;if(K.bt>26){K.rival.blow(a.k,K.bt,V.x,V.y,V.z,d.x,d.z);K.bt=0;}return a.t;}return null;},
    aimRay(o,d,Tm){const a=N.ray(o,d,Tm),b=R()?K.rival.ray(o,d,a?a.t:Tm):null;return b?{t:b.t,e:K.rival}:a;},
    // ---- lifting and throwing ----
    reach(t,f){const p=t.p,g=N.grabbable(p.x,p.z,f,p.y);if(g){if(g.k==='mech')g.q=new THREE.Quaternion();g.st='held';g.fl=0;if(g.cut)g.cut[3]=0;t.hold(g);S.grab=1;return;}
      let b=null,bd=1.5;for(const q of city.things){if(!q.alive||q===city.hq||q===city.foundry||q===city.fusion||q.kind==='pier')continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||.01;if(d-(q.w+q.d)/4<bd&&(dx*f.x+dz*f.z)/d>.35&&(q.h>.55||q.kind==='fuel')){bd=d-(q.w+q.d)/4;b=q;}}
      if(b){if(!b.hit){b.hit=true;city.down+=b.vol;w.damage+=b.pts||1e5;city.on(b);}const fuel=b.kind==='fuel';b.boom=0;const F=city.cut(b,b.kind==='crane'||fuel?0:clamp(b.h*.3,.12,b.h-1.7>.12?b.h-1.7:9),f.x,f.z);F.fuel=fuel;t.hold(F);G.sound('towerCrush',b,.6);S.grab=1;}},
    carry(b,h,yaw,k){if(b.core){b.x=h.x;b.y=h.y+.18;b.z=h.z;return;}b.x=h.x;b.z=h.z;b.y=h.y+(b.k==='ship'?b.L*.06:.1);b.q.setFromEuler(E.set(b.k==='mech'?-1.4:Math.sin(G.time*1.3)*.05,yaw+(b.k==='mech'?0:Math.PI),b.k==='ship'||b.k==='mech'?0:Math.PI/2,'YXZ'));N.place(b);if(b.k==='ship'&&Math.random()<.3)fx.add(P.FIRE,b.x+rnd(-.8,.8),b.y+.1,b.z+rnd(-.5,.5),0,.5,0,.5,.1,.35,3,3,3,1,0,1);if(b.k==='mech'){const m=b;Object.assign(m.ps,{air:true,flail:true});}},
    hurl(b,o,d){if(b.core)return;let L=null,bs=.3;const see=(e,y)=>{V.set(e.x-o.x,y-o.y,e.z-o.z);const l=V.length();if(l>22||l<.4)return;const a=Math.acos(clamp(V.dot(d)/l,-1,1));if(a<bs){bs=a;L=e;}};if(R())see(K.rival,K.rival.cy);for(const e of N.all())if(e.k==='ship'||e.k==='mech')see(e,e.y+(e.h||0)*.4);if(T.lock?.alive&&T.lock!==b&&T.lock.k!=='jet'&&T.lock.k!=='tank')L=T.lock;b.lock=L;if(L&&L===K.rival)b.lock={get alive(){return K.rival.alive;},get x(){return K.rival.x;},get cy(){return K.rival.cy;},get z(){return K.rival.z;}};N.hurl(b,o,d);S.thrown=(S.thrown||0)+1;},
    foeThrow(b,d){b.foe=1;b.lock=null;N.hurl(b,V.set(b.x,b.y,b.z).clone(),d);b.vy+=.5;},
    drop(b){if(b.core)return;T.hands(W);N.hurl(b,W,V.set(0,-.4,0));},
    // ---- what it was all for ----
    score(t,cash,n){if(!(G.state==='play'))return;const p=T.p,s=G.stats;s.kills++;w.damage+=cash;streak(n>2?3:1);p.focus=Math.min(1,p.focus+.02*n);p.hp=Math.min(p.max,p.hp+(n>4?12:n>2?6:.7));T.feed(.014*n);if(n>2)G.ui.hit(true);},
    boom(x,y,z,r,dmg,quiet){if(r>=1.2)fx.blast(x,y,z,r);else{fx.add(P.GLOW,x,y,z,0,0,0,.14,r*1.6,.2,8,4,1.4);for(let i=0;i<(low?2:4);i++)fx.add(P.FIRE,x+rnd(-.3,.3)*r,y+rnd(.2)*r,z+rnd(-.3,.3)*r,rnd(-.5,.5)*r,rnd(.3,1.2)*r,rnd(-.5,.5)*r,rnd(.35,.7),r*.35,r*.95,3,3,3,1,0,1.5);fx.sparks(x,y,z,0,.7,0,low?4:8,undefined,2+r*3);fx.light(x,y+.2,z,0xff9040,30*r,.25,4*r+1);}
      city.dust(x,CITY+.05,z,r*.6,r>1?8:3,1);if(y<1.5&&z>QUAY){fx.decal(x,CITY+.008,z,0,1,0,r*1.7,1);city.quake(x,z,r,dmg,{score:1});}if(!quiet||r>.9){G.sound(r>1?'boomBig':'boom',{x,z},clamp(r*.45,.2,1));G.shake(r*.2,{x,z});}N.tread(x,z,r*.7);},
    mort:[],mortar(x,y,z,X,Z,t){K.mort.push({x,y,z,sx:x,sy:y,sz:z,X,Z,t:0,T:t});},
    partGone(){},finish(){finale();}};
  const E=new THREE.Euler(),R=()=>K.rival?.awake&&K.rival.alive&&K.rival.rise<=0;
  const streak=n=>{const a=G.combo;G.combo+=n;G.comboT=3.4;G.stats.bestCombo=Math.max(G.stats.bestCombo,G.combo);for(const[k,t]of[[12,'Rampage'],[30,'Scrapyard'],[60,'Total carnage'],[110,'City killer'],[180,'Unstoppable']])if(a<k&&G.combo>=k){G.say(t);G.sound('comboUp',null,1,k<30?1:k<60?2:3);}};
  N=K.units=new Units(G,K);T=K.titan=new Titan(G,K);G.orders.metres=150;
  // built now, while the loading screen is up, so nothing stutters when it gets to its feet
  const spare=new Rival(G,K,DK[0],DK[1]-.4);G.ui.bossScan('harbour',G.ui.bossParts(spare.parts));for(const k of['heavy','crusher'])G.bots.kind(k);
  // ---------- the city answers ----------
  city.on=t=>{if(S.quiet||G.state!=='play')return;streak(1);T.feed(.003+t.vol*.004);T.p.hp=Math.min(T.p.max,T.p.hp+clamp(t.vol*.5,.15,1.4));if(t.smoke)T.feed(.02);};
  city.boom=(x,y,z,r,t)=>{if(t===city.fusion){fx.blast(x,1,z,4.2,[.45,.85,1]);fx.add(P.RING,x,CITY+.1,z,0,0,0,1.3,.5,13,1.5,5,7,1);fx.add(P.RING,x,1.2,z,0,0,0,.9,.5,9,3,7,9,1);for(let i=0;i<(low?24:50);i++){const a=rnd(6.28),q=rnd(.1,.9),k=i/50;fx.add(i%3?P.SMOKE:P.FIRE,x+Math.cos(a)*q,rnd(.2,1),z+Math.sin(a)*q,Math.cos(a)*q*.8,1+k*3,Math.sin(a)*q*.8,rnd(1.6,4),.7,2.4,i%3?.16:2.6,i%3?.15:2.8,i%3?.16:3.4,.85,0,.6);}G.slowT=1.1;G.shake(1);G.freeze(.16,1);G.sound('boomBig');G.sound('rail');T.rage=1;G.say('Reactor power: core beam full');city.quake(x,z,6.5,900,{score:1});N.wave(x,z,6.5,400);}
    else{K.boom(x,y,z,r*(t.kind==='fuel'?.95:1),r*130);if(t===city.foundry)G.slowT=.5;if(t.kind==='fuel'){city.burn(x,CITY+.1,z,.3,20);N.wave(x,z,r,200);}}};
  city.hitFall=(x,y,z,wd)=>{for(const s of N.ships)if(s.alive&&s.st==='fly'&&Math.hypot(s.x-x,s.z-z)<wd*.6+.5&&Math.abs(s.y-y)<.6)N.hurt(s,200,0,-1,0,3);for(const m of N.mechs)if(m.alive&&m.st==='walk'&&Math.hypot(m.x-x,m.z-z)<wd*.5+.3&&y<m.h+.2)N.hurt(m,999,rnd(-1,1),0,rnd(-1,1),4);if(R()&&!(K.fh>0)&&Math.hypot(K.rival.x-x,K.rival.z-z)<.8&&y<2.6){K.fh=.5;K.rival.blow('body',260,x,y,z,K.rival.x-T.x,K.rival.z-T.z,1);}};
  // ---------- camera moves ----------
  // f(camera, seconds, real dt) until T; `end` always runs, also when it is skipped
  const play=(len,f,end,o={})=>{cin={t:0,len,f,end,o};document.body.classList.add('cin');G.cin=(c,rdt)=>{if(!cin)return;cin.t+=rdt;f(c,cin.t,rdt);};};
  const stop=()=>{const q=cin;if(!q)return;cin=null;G.cin=null;document.body.classList.remove('cin');q.end?.();};
  const look=(c,x,y,z,a,b,d,fov)=>{c.position.set(x,y,z);c.up.set(0,1,0);c.lookAt(a,b,d);c.fov=fov;};
  function opening(){const p=T.p;Object.assign(p,{x:0,z:-27.5,yaw:0,pitch:.02});T.body=0;T.sink=2.5;G.cinWalk=false;const E2=6.8;N.flock(low?6:10,0,4,-8);
    play(E2,(c,t,dt)=>{const q=smooth(.9,4.2,t);T.sink=2.5*(1-q);p.z=-27.5+smooth(.9,E2,t)*9;p.vz=t>.9&&t<E2-.3?1.15:0;S.wake=.4+q;if(t>.6&&Math.random()<dt*60){const a=rnd(6.28);fx.add(P.SMOKE,p.x+Math.cos(a)*.6,SEA+.05,p.z+Math.sin(a)*.6,Math.cos(a)*.8,rnd(.6,2.2)*(1.4-q),Math.sin(a)*.8,1.1,.2,.8,.62,.64,.64,.55,3,.7);}if(t>1&&t<5&&Math.random()<dt*50)fx.add(P.SMOKE,p.x+rnd(-.5,.5),p.y+rnd(.8,2.1),p.z+rnd(-.3,.3),0,-.6,0,.7,.05,.14,.6,.64,.66,.5,5,0);
      if(t>1&&!S.o1){S.o1=1;G.sound('rivalRise',null,.6);G.shake(.5);}if(t>4.6&&!S.o2){S.o2=1;T.go('roar');G.sound('kaiRoar');}
      const k=smooth(0,E2,t);look(c,3.1-k*1.1,.32+k*.25,-15.9-k*1.2,p.x*.5,lerp(.25,1.75,smooth(1,4.4,t)),p.z,lerp(46,54,k));},()=>{T.sink=0;p.z=Math.max(p.z,-19);p.vz=0;p.y=floorAt(p.z);S.o1=S.o2=1;stage(0);});}
  function wake(){const d=w.dock,p=T.p;S.st='wake';G.orders.clear();N.shells=[];S.w=0;const ang=Math.atan2(p.x-DK[0],p.z-DK[1]);
    play(7.4,(c,t,dt)=>{if(t<1.9){d.position.x=Math.sin(t*50)*.02*t;if(Math.random()<dt*30)city.dust(DK[0]+rnd(-3,3),CITY+.2,DK[1]+rnd(-1.6,1.6),.6,1,1);G.shakeV=Math.max(G.shakeV,.25+t*.12);if(!S.w1){S.w1=1;G.sound('golShake');}}
      else if(!S.w2){S.w2=1;const B=K.rival=spare;B.yaw=ang;B.awake=true;B.hp=B.max;G.sound('rivalRise');G.sound('musBoss');G.shake(.9);for(let i=0;i<8;i++)city.dust(DK[0]+rnd(-3,3),.3,DK[1]+rnd(-2,2),1.4,3,1);}
      if(t>1.9){const q=smooth(1.9,3.4,t);d.position.y=CITY-q*3.2;d.rotation.z=q*.1;if(t>3.6)d.visible=false;}
      const k=smooth(0,7.4,t),s=Math.sin(ang+.5),e=Math.cos(ang+.5);look(c,DK[0]+s*(6.2-k*1.2),.45+k*.5,DK[1]+e*(6.2-k*1.2),DK[0],lerp(.8,2,smooth(1.9,5,t)),DK[1]-.4,lerp(40,50,k));},
      ()=>{d.visible=false;K.rival=spare;const B=K.rival;B.awake=true;B.rise=0;B.y=0;const q=Math.hypot(p.x-B.x,p.z-B.z);if(q<2.4||p.z>25){p.x=B.x+Math.sin(ang)*4;p.z=Math.min(23,B.z+Math.cos(ang)*4);}p.yaw=Math.atan2(B.x-p.x,B.z-p.z);p.pitch=0;G.boss=B;S.st='boss';fight();});}
  function fight(){const B=K.rival;G.say('The Harbourmaster');G.orders.give({icon:'kill',head:'Your own size',text:'Break the Harbourmaster',sub:'Tear off its arms and its bow plate, then hit the core',at:()=>({x:B.x,y:0,z:B.z,h:4.3,alive:B.alive}),label:'Harbourmaster',trail:false});}
  // rip out the core, hold it up, and put it through the middle of the city
  function finale(){const B=K.rival,p=T.p;S.pct=city.down/city.total;G.stats.flat=S.pct;S.st='end';G.orders.clear();N.shells=[];K.mort=[];T.letgo();T.act=null;T.stag=0;T.beam=0;G.slowOn=false;G.slowT=.7;G.sound('bossDie');G.sound('golFall',B);fx.blast(B.x,1.6,B.z,2);G.shake(1);
    const a=Math.atan2(p.x-B.x,p.z-B.z),X=B.x+Math.sin(a)*1.25,Z=clamp(B.z+Math.cos(a)*1.25,QUAY+2,29),x0=p.x,z0=p.z,F=a+Math.PI;B.yaw=a;for(const t of[...city.things])if(t!==city.hq&&Math.hypot(t.x-B.x,t.z-B.z)<5.5){t.boom=0;city.sink(t);}let ring=-1,done={};const once=(k,f)=>{if(!done[k]){done[k]=1;f();}};const core={core:1,held:true,x:0,y:0,z:0};
    play(15,(c,t,dt)=>{p.yaw=T.body=F;p.pitch=0;if(t<1.2){const q=smooth(0,1,t);p.x=lerp(x0,X,q);p.z=lerp(z0,Z,q);p.vx=(X-x0)*(1-q);p.vz=(Z-z0)*(1-q);}else{p.vx=p.vz=0;}
      const s=(o,h,d,y,fv,sw=0)=>{const b=F+o+sw;look(c,p.x+Math.sin(b)*d,h,p.z+Math.cos(b)*d,p.x+Math.sin(F)*.5,y,p.z+Math.cos(F)*.5,fv);};
      if(t<1.3)s(1.9,1.1,3.6,1.3,46);
      if(t>1.1)once('grab',()=>{T.stag=0;T.act=null;T.go('grab');T.act&&(T.act.done=true);B.parts.door.hp=0;B.r.hide.door=true;});
      if(t>1.55)once('rip',()=>{B.r.hide.core=true;T.held=core;G.sound('kaiGrab');G.sound('coreOpen');G.sound('golHeart');G.shake(1);B.joint('core',0,0,.1,V);fx.blast(V.x,V.y,V.z,1.3,[.45,.85,1]);fx.sparks(V.x,V.y,V.z,Math.sin(a),.4,Math.cos(a),60,[.5,.85,1],6);});
      if(t>1.3&&t<4.4)s(2.5-(t-1.3)*.16,.5,3.1-(t-1.3)*.12,1.9,48);if(t>2)B.tip=smooth(2,3.6,t)**2*1.35;if(t>3.4)once('thud',()=>{G.sound('golFall');G.shake(.7);city.dust(B.x,CITY,B.z,1.4,12,1);});
      if(T.held&&t<5)for(let i=0;i<2;i++){const q=rnd(6.28),b=rnd(-1,1),l=rnd(.6,1.3);fx.add(P.GLOW,core.x,core.y,core.z,0,0,0,.05,.9+rnd(.4),.35,2,7,12);fx.add(P.GLOW,core.x+Math.cos(q)*l,core.y+b*l,core.z+Math.sin(q)*l,-Math.cos(q)*l*3,-b*l*3,-Math.sin(q)*l*3,.3,.05,.02,2,7,12);fx.light(core.x,core.y,core.z,0x70d0ff,60,.1,9);}
      if(t>4.3)once('slam',()=>{T.held=null;T.act=null;T.go('hammer');T.act&&(T.act.done=true);});
      if(t>4.72)once('hit',()=>{const x=p.x+Math.sin(F)*.9,z=p.z+Math.cos(F)*.9;S.bx=x;S.bz=z;ring=0;S.quiet=1;G.space.flash=.3;G.shake(1);G.sound('boomBig');G.sound('rail');G.sound('novaFire');fx.blast(x,.5,z,4,[.5,.9,1]);for(let i=0;i<4;i++)fx.add(P.RING,x,CITY+.1+i*.1,z,0,0,0,3.4,.5,38-i*4,2.5,6,9,1);});
      if(ring>=0){G.space.flash=Math.max(0,G.space.flash-dt*.35);ring+=dt*9.5;S.ring=ring;for(let i=0;i<(low?4:9);i++){const q=rnd(6.28);const x=S.bx+Math.cos(q)*ring,z=S.bz+Math.sin(q)*ring;if(z>QUAY&&Math.abs(x)<33&&z<34)city.dust(x,CITY+.1,z,1.1,1,1);}G.shakeV=Math.max(G.shakeV,.35*clamp(1-ring/45,0,1));
        const k=smooth(4.72,10,t),b=F+Math.PI+.5+k*.7;if(t<10.6)look(c,p.x+Math.sin(b)*(3+k*15),1.2+k*11.5,clamp(p.z+Math.cos(b)*(3+k*15),-34,60),p.x*.6,1.2-k*.6,lerp(p.z,8,k),lerp(58,52,k));}
      if(t>6.4)once('ruin',()=>city.ruin(S.bx,S.bz));if(ring>=0){const q=smooth(5,8.4,t),f=U.uFog.value;f.set(lerp(AIR.x,AIR.x*.34,q),lerp(AIR.y,AIR.y*.3,q),lerp(AIR.z,AIR.z*.3,q),AIR.w*lerp(1,.75,q));}if(t>=10.6){once('last',()=>{city.stump();for(let i=0;i<14;i++)city.burn(p.x+rnd(-13,13),CITY+.05,p.z+rnd(-12,12),rnd(.25,.6),40);T.stag=0;T.act=null;G.space.flash=0;for(let i=0;i<10;i++)city.burn(rnd(-9,9),CITY+.05,p.z+rnd(-8,3),rnd(.15,.35),30);});const q=smooth(10.6,15,t);s(Math.PI-.5+q*.25,.55+q*.15,2.9+q*.8,1.25,46);if(t>11.5)once('roar',()=>{T.go('roar');G.sound('kaiRoar');});}
    },()=>{T.held=null;G.space.flash=0;city.raze(()=>true);if(G.state==='play')G.win();},{keep:1});S.level=()=>{if(ring<0)return;if(ring<75)city.char(S.bx,S.bz,ring);const L=[];for(const t of city.things){if(Math.hypot(t.x-S.bx,t.z-S.bz)<ring)L.push(t);}for(const t of L){const dx=t.x-S.bx,dz=t.z-S.bz;if(t===city.hq||t.h>.9&&Math.random()<(low?.25:.5)&&city.falls.length<70){t.boom=0;city.fell(t,CITY+t.h*rnd(.1,.45),dx,dz);}else{t.boom=0;if(Math.random()<.45&&city.falls.length<160)city.sink(t);else{city.rubble(t.x,t.z,t.w,t.d,.3);city.gone(t);if(Math.random()<.4)city.dust(t.x,.2,t.z,t.w*.6,2);}}}N.wave(S.bx,S.bz,ring,9999);};}
  // ---------- stages ----------
  function stage(n){S.ph=n;const O=G.orders;
    if(n===0){S.st='land';const L=city.cranes.filter(t=>t.alive);O.run([{icon:'go',head:'Flatten the shipyards',text:'Wade ashore',sub:'W to walk, left mouse to punch',at:[0,0,-13],label:'Shipyard',reach:3.4,trail:false},
        {icon:'break',text:'Knock down the cranes',sub:'Space to lunge through anything. E to stomp',kill:L,label:'Crane',trail:false}],()=>{G.checkpoint(1);stage(1);});for(let i=0;i<7;i++)N.tank(rnd(-9,9),QUAY+1.4+rnd(1.5));}
    if(n===1){S.st='fleet';const a=[S1('escort',-.6),S1('escort',0),S1('escort',.6)];G.sound('alarm',null,.6);O.run([{icon:'grab',head:'The fleet is here',text:'Swat the warships',sub:'F to grab one, then click to throw it at another',kill:a,label:'Warship',trail:false,onDone:()=>{S.b=[S1('raider',-.7),S1('escort',-.25),S1('escort',.25),S1('raider',.7)];}},
        {icon:'kill',text:'Finish the fleet',sub:'Hold right mouse for the core beam. Lunge when one lights up',at:()=>S.b?.find(q=>q.alive),label:'Warship',until:()=>S.b&&S.b.every(q=>!q.alive),trail:false}],()=>{G.checkpoint(2);stage(2);});}
    if(n===2){S.st='yards';const L=[city.hq,city.fusion,city.foundry].filter(t=>t.alive);S.tM=3;O.give({icon:'break',head:'Now the city',text:'Flatten the three yards',sub:'The fusion plant goes up best, and charges your beam',kill:L,label:'Yard',trail:false,onDone:()=>{S.st='lull';S.lt=2.4;G.say('Something is moving in the dry dock');G.sound('golFar');}});for(const q of L){const o=q;S.wait=(S.wait||[]).concat(o);}}
    if(n===3){N.mechs=N.mechs.slice(0,2);wake();}}
  const S1=(k,a)=>N.ship(k,{a:Math.PI+a,x:clamp(T.x+Math.sin(Math.PI+a)*19,-30,30),z:-33+Math.abs(a)*3,y:5+rnd(2)});
  const rim=(r0,r1)=>{for(let i=0;i<30;i++){const a=T.p.yaw+rnd(-1.5,1.5),r=rnd(r0,r1),x=T.x+Math.sin(a)*r,z=T.z+Math.cos(a)*r;if(Math.abs(x)>29||z<QUAY+.6||z>30)continue;let b=false;city.near(x,z,.14,()=>b=true);if(!b)return[x,z];}return null;};
  function director(dt){const st=S.st,tank=N.tanks.length,jet=N.jets.length,mech=N.mechs.filter(m=>m.alive).length,cr=city.cranes.filter(c=>!c.alive).length,k=(G.diff.agg||1);const wantT=st==='land'?9:st==='fleet'?5:st==='yards'?10:st==='boss'?4:0,wantJ=st==='land'?(cr>=2?12:0):st==='fleet'?10:st==='yards'?16:st==='boss'?6:0;
    S.tT-=dt*k;S.tJ-=dt*k;S.tM-=dt*k;if(S.tT<0&&tank<wantT){S.tT=rnd(.5,1.4);const q=rim(6,10);if(q)N.tank(...q);}if(S.tJ<0&&jet<wantJ){S.tJ=rnd(3,6);const a=rnd(6.28);N.flock(low?4:6,T.x+Math.sin(a)*13,5,T.z+Math.cos(a)*13);}
    if(st==='yards'){const done=3-[city.hq,city.fusion,city.foundry].filter(t=>t.alive).length;if(S.tM<0&&mech<2+done){S.tM=rnd(4,7);const q=rim(2.6,4.6);if(q){N.mech(q[0],q[1],{drop:9});}}if(S.dn!==done){S.dn=done;if(done===1)S.b=[S1('raider',.3)];if(done===2)S.b=[S1('escort',-.5),S1('raider',.5)];}}
    if(st==='lull'){S.lt-=dt;if(S.lt<0){S.st='';G.checkpoint(3);stage(3);}}}
  // ---------- the panel ----------
  const css=document.createElement('style');css.textContent=CSS;document.head.append(css);const el=document.createElement('div');el.id='kai';el.className='sw';el.innerHTML='<span class="n">0%</span><span class="lab">of the city flattened</span><b style="margin-top:9px">Core beam</b><div class="seg"><i></i></div><dl><dt>Punch</dt><dd>Mouse</dd><dt>Core beam</dt><dd>Right</dd><dt>Grab and throw</dt><dd>F</dd><dt>Stomp</dt><dd>E</dd><dt>Lunge</dt><dd>Space</dd><dt>Roar</dt><dd>R</dd></dl>';const ret=document.createElement('div');ret.id='kaiR';document.getElementById('hud').append(el,ret);document.getElementById('hud').classList.add('kai');
  const nE=el.firstChild,bE=el.querySelector('.seg i'),sE=el.querySelector('.seg'),DT=[...el.querySelectorAll('dt')],set=(e,k,v2)=>{if(e[k]!==v2)e[k]=v2;};
  const ui=G.ui,rad=ui.radar;ui.radar=function(k){const e=G.enemies;G.enemies=N.blips();if(R())G.enemies.push({alive:true,x:K.rival.x,z:K.rival.z,t:{},boss:1});try{rad.call(ui,k);}finally{G.enemies=e;}};
  function panel(){const p=T.p;set(nE,'textContent',Math.round((S.st==='end'?S.pct:city.down/city.total)*100)+'%');const q=T.rage.toFixed(2);if(S.q!==q){S.q=q;bE.style.transform=`scaleX(${q})`;}set(sE,'className','seg'+(T.rage>.2||T.beam>0?' on':''));const a=T.act?.k,c=(i,off,now)=>set(DT[i],'className',off?'off':now?'now':'');c(0,0,a==='jab'||a==='hammer');c(1,T.rage<=.2&&!T.beam,T.beam>0);c(2,0,!!T.held||a==='grab');c(3,p.focus<.4,a==='stomp');c(4,T.cool>0,a==='lunge');c(5,0,a==='roar');set(DT[2],'textContent',T.held?'Throw it':'Grab and throw');set(ret,'className',T.beam>0?'beam':T.lock?'on':'');}
  // ---------- music: its own track while it is loaded, the game's layers until then ----------
  const bank=G.snd.bank,proto=Object.getPrototypeOf(bank);bank.hum=()=>bank.entries.ambHarbour?'ambHarbour':'ambHall';bank.score=function(){const e=bank.entries.musKaiju;if(!mus&&e?.buffers?.length&&G.state==='play')mus=bank.play('musKaiju',0,0);if(!mus)return proto.score.call(bank);bank.layers?.forEach(l=>l.set(0,0,1,.13));mus.set(G.state==='play'?(G.slowOn?.45:.9):0,0,G.slowOn?.8:1,.3);return true;};
  return{S,K,
    start(cp){const p=T.p;U.uFog.value.copy(AIR);N.clear();S.quiet=1;if(cp>=1)city.raze(t=>t.kind==='crane'||t.kind==='box'&&Math.random()<.6||t.z<QUAY+4&&Math.random()<.4);if(cp>=2)city.raze(t=>t.kind==='tower'&&t.z<2&&Math.random()<.35);if(cp>=3)city.raze(t=>t.kind==='mark'||Math.random()<.5||Math.hypot(t.x,t.z-22)<4);S.quiet=0;T.rage=cp?.5:.15;
      const at=[[0,-27.5,0],[0,QUAY+1.6,Math.PI],[0,-6.2,0],[0,18,0]][cp]||[0,-20,0];if(cp)city.raze(t=>t!==city.hq&&Math.hypot(t.x-at[0],t.z-at[1])<1.3);Object.assign(p,{x:at[0],z:at[1],yaw:at[2],pitch:0,hp:p.max});p.y=floorAt(p.z);T.body=at[2];T.fresh=true;cp?stage(cp):opening();},
    key(k){if(cin){if(!cin.o.keep&&cin.t>.5&&/Space|Enter|KeyF/.test(k)){stop();return true;}return k!=='Escape'&&k!=='KeyP';}if(k==='KeyF'||k==='KeyG'){T.grab();return true;}if(k==='KeyE'||k==='KeyQ'){T.stomp();return true;}if(k==='KeyR'){T.roar();return true;}return k==='KeyT'||/^Digit/.test(k);},
    update(dt){K.fh-=dt;director(dt);if(!cin&&G.cin===null&&S.st!=='end'&&K.rival&&!K.rival.alive)finale();if(cin&&G.I.fire&&!cin.o.keep&&cin.t>1)stop();
      for(let i=K.mort.length-1;i>=0;i--){const m=K.mort[i];m.t+=dt;const k=Math.min(1,m.t/m.T),x=lerp(m.sx,m.X,k),z=lerp(m.sz,m.Z,k),y=lerp(m.sy,CITY,k)+Math.sin(k*3.14)*3.6;V.set(x-m.x,y-m.y,z-m.z).normalize().multiplyScalar(.28);m.x=x;m.y=y;m.z=z;fx.streak(x,y,z,V.x,V.y,V.z,.035,14,6,2);if(Math.random()<dt*50)fx.add(P.SMOKE,x,y,z,0,0,0,1,.06,.3,.35,.33,.31,.55);fx.add(P.RING,m.X,CITY+.05,m.Z,0,0,0,.05,.75*(1.5-k*.5),.75*(1.5-k*.5),6,.9,.3,.25+.6*k);if(k>=1){K.mort.splice(i,1);K.boom(m.X,CITY+.1,m.Z,.85,260,1);const p=T.p,d=Math.hypot(p.x-m.X,p.z-m.Z);if(d<.85)T.hurt(5,m.X,m.Z,1);}}},
    // these run in every state, so a wreck keeps falling while the results come up
    draw(B,dt){if(dt>0){sx+=dt;if(cin&&cin.t>=cin.len)stop();S.level?.();city.update(dt);N.update(dt);K.rival?.update(dt);}N.draw(B);K.rival?.draw(B,dt);},
    present(dt){if(cin&&!document.body.classList.contains('cin'))document.body.classList.add('cin');U.uTime.value=G.time;const p=T.p,wet=clamp((QUAY-p.z)/1.5,0,1);S.wake=damp(S.wake||0,.25+Math.hypot(p.vx,p.vz)*.35,2,dt);city.wu.p.value.set(p.x,p.z,S.wake*wet,wet);if(G.state==='play')G.snd.heat=Math.max(G.snd.heat,S.st==='boss'?1:S.st==='land'?.5:.8);panel();},
    dispose(){T.dispose();delete G.orders.metres;delete bank.hum;delete bank.score;delete ui.radar;mus?.stop(.3);mus=null;css.remove();el.remove();ret.remove();document.getElementById('hud').classList.remove('kai');document.body.classList.remove('cin');G.cin=null;G.cinWalk=false;G.space.flash=0;}};
}
