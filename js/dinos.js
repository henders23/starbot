// The robot dinosaurs: Tyrant (tyrannosaur, boss), Ram (triceratops, boss) and raptor (hunts in packs).
//
//   await loadDinos(G)                          once, before the first spawn. Loads about 2 MB of models
//   G.boss=G.spawn('tyrant',x,z,{yaw})          needs open floor: 12 m clear round it and a 10 m ceiling
//   G.boss=G.spawn('ram',x,z,{yaw})             needs 20 m or more of run-up and solid walls to crash into
//   G.spawn('raptor',x,z,{drop})                packs of 4 to 6. Corridors 4 m wide and 3.5 m high or more
//
// How the player wins. Tyrant: break a leg and it falls, break the breastplate to reach the reactor, or shoot down its open
// throat while it breathes fire and the furnace blows back. It also stuns itself on walls, and anything hanging overhead can be dropped on it.
// Ram: its face stops bullets. Make it charge a wall, then shoot the engine on its back while its horns are stuck.
// Raptors: two hold the player's attention while the rest come round the sides. They shriek before they pounce.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,angDiff} from './util.js';
import {uber,SURF} from './gfx.js';
import {KIND,SCALE,CAP} from './robots.js';
import {Enemy,TYPE,HS,PART} from './actors.js';
import {biped,quad} from './dinopose.js';
import {unpack} from './dinomodel.js';
import {P} from './fx.js';
const v=new THREE.Vector3(),u=new THREE.Vector3(),A={x:0,z:0,d:0};

// ---------- measurements and looks ----------
const glow=(r,q,k)=>{(r.hot??={})[q]=k;};
const POSE={
  tyrant:biped({hip:4.75,by:-.05,L:[2.1,2.1,1.35],fh:.38,w:1.1,stride:2.9,dur:[.24,.62],lift:.85,fast:10,nod:.16,tail:6,tailK:7,sway:.05,legs:[{x:1.15,z:.35,g:0},{x:-1.15,z:.35,g:1}],extra(r,st,dt,dn){const o=r.o;
    const ay=Math.atan2(st.aim.x,st.aim.z)-st.yaw,yw=Math.atan2(Math.sin(ay),Math.cos(ay)),pt=-Math.asin(clamp(st.aim.y,-1,1));o.arL.rotation.set(clamp(pt+.1,-.6,.9),clamp(yw,-.35,.8),0);o.arR.rotation.set(clamp(pt+.1,-.6,.9),clamp(yw,-.8,.35),0);
    r.gs=damp(r.gs||0,dn.guns?1:0,4,dt);r.ga=(r.ga||0)+dt*r.gs*38;o.baL.rotation.z=r.ga;o.baR.rotation.z=-r.ga;r.rk=damp(r.rk||0,dn.rack?1:0,5,dt);o.rkL.rotation.set(-.55*r.rk,0,0);o.rkR.rotation.copy(o.rkL.rotation);
    const h=dn.heat||0,p=.8+.2*Math.sin(r.bt*5);glow(r,'furn',.25+h*2.2);glow(r,'ventB',p*.5+h*1.8);glow(r,'ventC',p*.5+h*1.8);glow(r,'core',.7+.5*p);glow(r,'eye',dn.out?0:1);o.core.rotation.y=r.bt*.8;}}),
  raptor:biped({hip:1.81,by:-.04,L:[.85,.9,.7],fh:.13,w:.33,stride:1.35,dur:[.11,.34],lift:.4,fast:7.5,nod:.1,tail:4,tailK:10,sway:.07,legs:[{x:.3,z:.12,g:0},{x:-.3,z:.12,g:1}],extra(r,st,dt,dn){const k=st.swing||0,s=Math.sin(k*3.1);for(const[n,q]of[['L',1],['R',-1]]){const w=st.flail?Math.sin(r.ph*19+q)*.8:0;r.o['ua'+n].rotation.set(-.35-s*1.1-(st.air?1.1:0)+w,0,q*(.15+s*.35+(st.air?.4:0)));r.o['fa'+n].rotation.set(-1.25+s*.9+(st.air?.7:0),0,-q*s*.4);}glow(r,'eye',.9+.5*Math.sin(r.bt*9)*(dn.hot?1:0)+(dn.hot?1:0));}}),
  ram:quad({by:2.7,bz:-1,Lf:[1,.95],Lr:[1.15,1.05],fh:.37,stride:1.9,dur:[.16,.5],lift:.5,fast:12,nod:.1,tail:3,tailK:6,sway:.05,legs:[{x:1.02,z:.95,g:0,f:1},{x:-1.02,z:.95,g:1,f:1},{x:1.12,z:-1.75,g:1},{x:-1.12,z:-1.75,g:0}],extra(r,st,dt,dn){const h=dn.heat||0,p=.8+.2*Math.sin(r.bt*6);glow(r,'vent',.35+h*2.4);glow(r,'core',.6+.5*p+h);glow(r,'eye',1+h);r.o.core.rotation.y=r.bt*1.4;const z=dn.arc||0;glow(r,'hnL',1+z*2.5);glow(r,'hnR',1+z*2.5);}})};
SCALE.tyrant=SCALE.ram=1;SCALE.raptor=1.12;Object.assign(CAP,{tyrant:2,ram:2,raptor:14});

Object.assign(TYPE,{
  raptor:{hp:170,sp:7.4,rad:.6,h:2.9,far:0,near:0,dmg:13,cool:[.7,1.2],melee:2.9,pts:400},
  ram:{hp:4300,sp:3,rad:1.5,h:4.2,far:0,near:0,dmg:28,cool:[1,1.8],pts:9000,smash:1,boss:'The Ram',col:[.4,.7,1]},
  tyrant:{hp:8200,sp:3.8,rad:1.7,h:7.6,far:0,near:0,dmg:30,cool:[.7,1.4],pts:30000,smash:1,boss:'The Tyrant',col:[1,.5,.2]}});
const J=(...q)=>q;
Object.assign(HS,{
  raptor:[J('chest',0,0,.05,.34,0,1),J('body',0,0,-.05,.34,0,.9),J('neck1',0,.05,.1,.2,0,1),J('neck2',0,.1,.1,.2,0,1.1),J('head',0,.03,.2,.22,0,1.3,1),J('head',0,-.02,.6,.16,0,1.3,1),J('tail1',0,0,-.3,.24,0,.7),J('tail2',0,0,-.35,.17,'tail',.5),J('tail3',0,0,-.35,.13,'tail',.5),J('faL',0,-.25,0,.16,'armL',.5),J('faR',0,-.25,0,.16,'armR',.5),J('thL',0,-.35,.02,.22,0,.7),J('thR',0,-.35,.02,.22,0,.7),J('shL',0,-.4,0,.16,0,.6),J('shR',0,-.4,0,.16,0,.6)],
  ram:[J('head',0,.1,.7,.68,0,.05),J('head',0,-.2,1.5,.48,0,.05),J('head',0,.95,-.45,.85,0,.05),J('head',.95,.4,-.35,.75,0,.05),J('head',-.95,.4,-.35,.75,0,.05),J('head',.8,1.35,-.6,.7,0,.05),J('head',-.8,1.35,-.6,.7,0,.05),
    J('hnL',.05,.2,.25,.26,'hnL',.1),J('hnL',.12,.6,.9,.24,'hnL',.1),J('hnL',.14,.85,1.7,.2,'hnL',.1),J('hnR',-.05,.2,.25,.26,'hnR',.1),J('hnR',-.12,.6,.9,.24,'hnR',.1),J('hnR',-.14,.85,1.7,.2,'hnR',.1),
    J('plL',1.45,0,.9,.62,'plL',.06),J('plL',1.5,0,.1,.68,'plL',.06),J('plL',1.5,0,-.7,.68,'plL',.06),J('plR',-1.45,0,.9,.62,'plR',.06),J('plR',-1.5,0,.1,.68,'plR',.06),J('plR',-1.5,0,-.7,.68,'plR',.06),
    J('chest',0,.1,.4,1.15,0,.3),J('body',0,.1,0,1.2,0,.35),J('body',0,.1,-1.2,1.0,0,.5),J('core',0,0,0,.55,'core',1.7),J('tail1',0,0,-.5,.5,0,.4),J('tail2',0,0,-.4,.3,0,.3),...['ftL','ftR','rtL','rtR'].map(q=>J(q,0,-.5,0,.5,0,.3)),...['fsL','fsR','rsL','rsR'].map(q=>J(q,0,-.5,0,.36,0,.25))],
  tyrant:[J('head',0,.2,.5,.75,0,.3),J('head',0,.1,1.5,.55,0,.3),J('head',0,.05,2.4,.48,0,.3),J('furn',0,0,.3,.62,'throat',1.5),J('jaw',0,-.2,.6,.5,'jaw',.25),J('jaw',0,-.2,1.4,.4,'jaw',.25),J('jaw',0,-.2,2.1,.34,'jaw',.25),
    J('neck1',0,.25,.3,.72,0,.35),J('neck2',0,.3,.3,.6,0,.35),J('chest',0,.15,.3,1.1,0,.2),J('chest',0,.25,1.0,.95,0,.2),J('body',0,.1,.2,1.08,0,.2),J('body',0,.05,-.8,.95,0,.2),
    J('plC',0,-.75,1.15,.62,'plC',.08),J('plC',0,-.25,1.75,.6,'plC',.08),J('core',0,0,0,.5,'core',1.5),J('rkL',.1,.36,0,.55,'rkL',.15),J('rkR',-.1,.36,0,.55,'rkR',.15),
    ...['L','R'].flatMap(n=>[J('th'+n,0,-.5,.05,.85,'leg'+n,.15),J('th'+n,0,-1.3,.05,.66,'leg'+n,.15),J('sh'+n,0,-.1,0,.52,'leg'+n,.15),J('sh'+n,0,-.9,0,.42,0,.25),J('mt'+n,0,-.2,0,.4,0,.25),J('mt'+n,0,-1,0,.38,0,.25)]),
    J('tail1',0,0,-.6,.8,0,.2),J('tail2',0,0,-.6,.62,0,.2),J('tail3',0,0,-.6,.5,0,.2),J('tail4',0,0,-.6,.42,'tail',.2),J('tail5',0,0,-.6,.34,'tail',.2),J('tail6',0,0,-.5,.3,'tail',.2)]});
Object.assign(PART,{
  raptor:{armL:{hp:55,j:['uaL','faL']},armR:{hp:55,j:['uaR','faR']},tail:{hp:60,j:['tail2','tail3','tail4']}},
  ram:{hnL:{hp:420,j:['hnL'],nm:'Left horn'},hnR:{hp:420,j:['hnR'],nm:'Right horn'},plL:{hp:620,j:['plL'],nm:'Left armour'},plR:{hp:620,j:['plR'],nm:'Right armour'}},
  tyrant:{jaw:{hp:900,j:['jaw','pc0','pr0','pc6','pr6'],nm:'Jaw'},rkL:{hp:480,j:['rkL'],nm:'Left launcher'},rkR:{hp:480,j:['rkR'],nm:'Right launcher'},legL:{hp:760,j:['atL'],nm:'Left leg'},legR:{hp:760,j:['atR'],nm:'Right leg'},plC:{hp:620,j:['plC'],nm:'Breastplate'},tail:{hp:520,j:['tail4','tail5','tail6'],nm:'Tail'}}});

// ---------- loading ----------
let loading;
export function loadDinos(G){return loading??=(async()=>{const mat=uber(SURF.armor,{ns:.5,rim:true}),old=mat.onBeforeCompile,key=mat.customProgramCacheKey;
    // rust and dirt are fixed to the robot, not to the room it walks through
    mat.onBeforeCompile=s=>{old(s);s.vertexShader=s.vertexShader.replace('varying vec3 vWP;','varying vec3 vWP;varying vec3 vLP;').replace('#include <project_vertex>','vLP=position*1.7;\n#include <project_vertex>');s.fragmentShader=s.fragmentShader.replace('varying vec3 vWP;','varying vec3 vWP;varying vec3 vLP;').replaceAll('vWP.xz*.083+vWP.y*.061','vLP.xz*.083+vLP.y*.061').replaceAll('vWP.zx*.31+vWP.y*.27','vLP.zx*.31+vLP.y*.27');};mat.customProgramCacheKey=()=>key()+'dino';
    await Promise.all(['tyrant','ram','raptor'].map(async n=>{const D=await unpack(await import('../models/'+n+'.js'));for(const L of D)for(const q in L.geo)L.geo[q].userData.mat=mat;let i=0;
      KIND[n]=()=>({p:D[i++%2].geo,J:D[0].J,links:D[0].links,kind:'dino',pose:POSE[n],turn:n==='raptor'?-.3:-1.15});G.bots.kind(n);}));
    Object.assign(G.cls,{raptor:Raptor,tyrant:Tyrant,ram:Ram});G.snd.extra={...G.snd.extra,...SND};
    // done now so that nothing hitches when one arrives
    for(const n of['tyrant','ram'])G.ui.bossScan(n,G.ui.bossParts(Object.fromEntries(Object.entries(PART[n]).map(([k,q])=>[k,{...q,k,max:1}]))));G.g.r.compile(G.scene,G.cam);})();}

// ---------- shared by the two giants ----------
class Giant extends Enemy{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.act='walk';this.at=0;this.acd=1.6;this.dn={};this.st={aim:this.aim,dn:this.dn};this.half=true;this.old=null;this.stam=0;if(!o.idle)this.state='fight';this.radi={};for(const q in this.r.k.J){const g=this.r.k.mesh[0][q]?.geometry;this.radi[q]=g?clamp(g.boundingSphere.radius*.35,.16,.6):.16;}}
  go(a){this.act=a;this.at=0;this.did=0;}
  get f(){return[Math.sin(this.yaw),Math.cos(this.yaw)];}
  // solid lumps along the body, so it does not walk through walls; anything breakable gets crushed
  walls(lumps,force=900,dt=.016){const G=this.G,W=G.world,[s,c]=this.f;let wall=false;for(const[z,rad,y,h]of lumps){const b={x:this.x+s*z,z:this.z+c*z,y:this.y+y},ox=b.x,oz=b.z;W.push(b,rad,h,.7,k=>{const q=k.prop;if(!q){wall=true;return false;}if(q.armor||q.t==='window')return false;W.hurt(q,force>2000?999:dt*force+30,s*(3+Math.hypot(this.vx,this.vz)),3,c*(3+Math.hypot(this.vx,this.vz)));return true;});this.x+=b.x-ox;this.z+=b.z-oz;}return wall;}
  steps(k,R){const G=this.G,p=G.player,r=this.r;if(r.stepped){r.stepped=false;for(const f of r.land||[]){G.sound(this.n==='tyrant'?'rexStep':'ramStep',this,k);G.shake(.3*k,f);G.fx.smoke(f.x,.15,f.z,3,1.2,.28);G.fx.add(P.RING,f.x,.06,f.z,0,0,0,.3,.4,2.2*k,.5,.45,.4,.35);
      for(const q of[...G.world.props])if(q.alive&&!q.hang&&!q.armor&&q.y-q.h[1]<.8&&q.def.hp<90&&Math.hypot(q.x-f.x,q.z-f.z)<R)G.world.hurt(q,300,(q.x-f.x)*3,4,(q.z-f.z)*3);
      for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-f.x,e.z-f.z)<R*.8)e.hurt(260,(e.x-f.x)*9,6,(e.z-f.z)*9);
      if(Math.hypot(p.x-f.x,p.z-f.z)<R*.75&&p.y<1){p.hurt(12,f.x,f.z);p.vx+=(p.x-f.x)*6;p.vz+=(p.z-f.z)*6;}}r.land.length=0;}}
  // everything that stops it acting. Returns true while it can't
  blocked(dt){const G=this.G,r=this.r;r.tint=null;if(this.ice>0||this.zap>0)this.release?.();if(this.ice>0){this.ice-=dt;r.tint=[.5,1.3,2.1];this.vx=this.vz=0;return true;}
    if(this.drop){this.vy-=22*dt;this.y+=this.vy*dt;if(this.y<=0){this.y=0;this.drop=false;this.vy=0;G.sound('boom',this,1);G.shake(.9);this.smashNear(6);G.fx.add(P.RING,this.x,.2,this.z,0,0,0,.6,1,11,5,2.6,1.2,1);for(let i=0;i<14;i++)G.fx.smoke(this.x+rnd(-4,4),.2,this.z+rnd(-4,4),1,2,.3);this.go('roar');}return true;}
    if(this.zap>0){this.zap-=dt;this.flail=false;if(Math.random()<dt*30){const h=pick(this.hs);G.fx.sparks(h.p.x,h.p.y,h.p.z,0,0,0,4,[.5,.8,1],5);}if(Math.random()<.3)r.flash=.5;this.vx*=.9;this.vz*=.9;this.dn.cock=rnd(-.12,.12);if(this.zap<=0)this.dn.cock=0;return true;}return false;}
  hurt(d,ix,iy,iz,head,part,m){super.hurt(d,ix*.1,iy,iz*.1,head,part,m);}
  // wreckage this big needs a bigger body, or it sinks into the floor
  track(f){const n=this.G.parts.length,a=new Set(this.G.parts);f();for(const b of this.G.parts)if(!a.has(b)&&b.n===this.n)b.r=this.radi[b.p];return n;}
  lose(pt,x,y,z){this.track(()=>super.lose(pt,x,y,z));this.G.sound('partOff',this);this.onLose?.(pt);}
  // the last moments: systems fail one after another, then it comes down
  die(dt){const G=this.G,c=this.com,dn=this.dn,fx=G.fx;this.release?.();c.t+=dt;const k=clamp(c.t/1.5,0,1);this.vx=this.vz=0;dn.hold=1;dn.guns=dn.rack=0;dn.jaw=.5+.2*Math.sin(c.t*23)*(1-k);dn.drop=k*k;dn.roll=(c.s??=pick([-1,1]))*k*k*.5;dn.neck=lerp(.6,-.9,clamp((c.t-.3)/1.3,0,1));dn.hy=c.s*-.5*k;dn.whip=Math.sin(c.t*9)*.5*(1-k);dn.heat=Math.random()*(1-k*.7);
    if((c.n=(c.n||0)-dt)<0){c.n=rnd(.1,.24);const h=pick(this.hs).p;fx.blast(h.x,h.y,h.z,rnd(1.3,2.8));G.sound('boom',this,.6);G.shake(.25,this);const L=this.r.k.names.filter(j=>!this.r.hide[j]&&/^(pl|rk|ar|ba|at|hn|tail[3-6]|p[cr])/.test(j));if(L.length&&Math.random()<.6){const j=pick(L);this.track(()=>G.pieces(this,[j],rnd(-6,6),rnd(4,10),rnd(-6,6)));this.r.hide[j]=true;}}
    if(c.t>1.35&&!c.h){c.h=1;G.sound('rexFall',this);G.shake(1);this.smashNear(6);fx.add(P.RING,this.x,.15,this.z,0,0,0,.6,1,12,4,2,1,1);for(let i=0;i<16;i++)fx.smoke(this.x+rnd(-5,5),.2,this.z+rnd(-5,5),1,2.2,.3);}
    if(c.t>1.4){dn.out=1;if(Math.random()<dt*26){const h=pick(this.hs).p;fx.fire(h.x,Math.max(.3,h.y),h.z,.9);}}
    if(c.t>3.1){const x=this.x,z=this.z;this.track(()=>G.shatter(this));G.explode(x,2.4,z,10,320);G.confetti(x,3.5,z,70);G.hitStop=.3;G.hazard('fire',{x,y:1,z,def:{big:1}});G.hazard('fire',{x:x+this.f[0]*4,y:1,z:z+this.f[1]*4,def:{big:1}});}}
  draw(dt){const r=this.r,bd=r.hide.jaw;super.draw(dt);const c=this.G.camP;for(const h of this.hs){if(!r.hide[h.j]&&!h.r)h.r=h.o[4];}this.spots?.();
    r.far=Math.hypot(c.x-this.x,c.z-this.z)>(this.G.g.qn==='low'?9:this.G.g.q.lod*2.4);}
}
const near=(G,x,y,z,r)=>{const p=G.player;return p.alive&&Math.hypot(p.x-x,p.z-z)<r&&Math.abs(p.y+(p.tilt>.5?.3:1)-y)<r+.6;};

// ---------- the Tyrant ----------
class Tyrant extends Giant{
  constructor(...a){super(...a);this.tc=0;this.grabT=6;this.gunT=3;this.back=0;this.rage=0;}
  spots(){const r=this.r;for(const h of this.hs){if(h.part==='throat')h.r=(this.dn.jaw>.3||r.hide.jaw)?.62:0;if(h.part==='core')h.r=this.parts.plC.hp>0?0:.5;}}
  onLose(pt){const G=this.G;this.release();if(pt.k.startsWith('leg')){this.go('down');G.sound('rexFall',this);}else if(pt.k==='plC'){G.dly.push({t:1.3,f:()=>this.alive&&G.say('The reactor is exposed')});this.go('reel');}else if(pt.k==='jaw'){this.rage=1;this.go('reel');}else this.go('reel');}
  hurt(d,ix,iy,iz,head,part,m){if(part==='throat'){if(this.act==='fire'){this.back+=d;if(this.back>300*this.G.diff.hp&&this.alive){this.back=0;this.blowback();}}}if(part==='core'&&this.parts.plC.hp>0)m=.08;const low=!this.mad&&this.hp<this.max*.5;super.hurt(d,ix,iy,iz,head,part,m);
    if(low&&this.alive&&this.act!=='down'){this.mad=1;this.release();this.go('roar');this.call=1;}}
  blowback(){const G=this.G;this.mouth(v);const{x,y,z}=v;G.say('Furnace blowback');G.sound('boom',this,1.4);G.fx.blast(x,y,z,4);G.freeze(.14,true);G.shake(.7);this.go('down');super.hurt(420,0,0,0);if(this.alive&&this.parts.jaw.hp>0){this.parts.jaw.hp-=450;if(this.parts.jaw.hp<=0){this.lose(this.parts.jaw,0,0,0);this.go('down');}}}
  mouth(o,f=1.6){return o.set(0,-.25,f).applyMatrix4(this.r.o.head.matrixWorld);}
  release(t){const p=this.G.player;if(!this.prey)return;this.prey=false;p.held=null;const[s,c]=this.f;const W=this.G.world,m=W.roomAt(this.x,this.z);let X=s,Z=c;if(m&&t){const a=m.x+m.w/2-p.x,b=m.z+m.d/2-p.z,l=Math.hypot(a,b);if(l>6){X=a/l;Z=b/l;}}p.vx=X*(t?13:3);p.vz=Z*(t?13:3);p.vy=t?5:1;p.tx=X;p.tz=Z;p.dive={t:.2,land:false};p.inv=.4;}
  update(dt){const G=this.G,W=G.world,p=G.player,dn=this.dn,t=this.t,fx=G.fx;this.rec=0;if(this.com)return this.die(dt);this.steps(1,1.7);this.r.flash=Math.max(0,this.r.flash);if(this.blocked(dt))return;
    if(this.state==='idle'){this.vx=this.vz=0;const d=Math.hypot(p.x-this.x,p.z-this.z);if(d<16)this.alert();return;}
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01,to=Math.atan2(dx,dz),off=angDiff(to,this.yaw),[s,c]=this.f,legs=(this.parts.legL.hp<=0)+(this.parts.legR.hp<=0);this.at+=dt;const a=this.at;this.think-=dt;if(this.think<0){this.think=.2;this.los=p.alive&&W.sees({x:this.x+s*3,z:this.z+c*3},5,p,p.y+1.2);}
    this.acd-=dt;this.grabT-=dt;this.gunT-=dt;let sp=0,turn=1.15,mx=s,mz=c,force=900;const tight=this.mad?1.25:1;
    Object.assign(dn,{guns:0,rack:0,stamp:0,hold:0,snap:0,whip:damp(dn.whip||0,0,5,dt),tp:damp(dn.tp||0,0,4,dt),pitch:damp(dn.pitch||0,0,4,dt),roll:damp(dn.roll||0,0,4,dt),drop:damp(dn.drop||0,0,3,dt),heat:damp(dn.heat||0,this.parts.plC.hp<=0?.25:0,3,dt),neck:.1,jaw:this.rage?.5:.06+.05*Math.sin(G.time*1.3)});
    const H=this.r.o.head.matrixWorld.elements,hx=p.x-H[12],hz=p.z-H[14];dn.hy=clamp(off*1.05,-1.35,1.35);dn.hp=clamp(Math.atan2(H[13]-p.y-1,Math.hypot(hx,hz))*.75,-.2,.95);
    u.set(dx,p.y+1-4.4,dz).normalize();this.aim.lerp(u,1-Math.exp(-5*dt)).normalize();
    switch(this.act){
      case'roar':dn.neck=a<.5?-.2:1.1;dn.jaw=a<.45?.1:.78+.05*Math.sin(a*50);dn.hp=a<.5?.3:-.35;dn.hy=Math.sin(a*3)*.25;dn.heat=1;if(a>.45&&!this.did){this.did=1;G.sound('rexRoar',this,1.5);G.shake(.9);this.mouth(v);fx.add(P.RING,this.x+s*3,.15,this.z+c*3,0,0,0,.8,1,13,.7,.6,.5,.35);if(d<11&&p.alive){p.vx+=dx/d*7;p.vz+=dz/d*7;}for(const q of[...W.props])if(q.alive&&(q.t==='glass'||q.hang&&Math.random()<.5))W.hurt(q,q.t==='glass'?99:5,0,0,0);}
        if(a>.5&&a<1.9&&Math.random()<dt*40){this.mouth(v);fx.add(P.SMOKE,v.x,v.y,v.z,s*9+rnd(-1,1),rnd(-1,1),c*9+rnd(-1,1),.8,.3,1.5,.3,.28,.26,.3);}if(a>2.1){if(this.call){this.call=0;G.say('It is calling a pack');G.sound('rapCall');for(let i=0;i<3;i++){const k=rnd(6.28);G.spawn('raptor',this.x+Math.sin(k)*9,this.z+Math.cos(k)*9,{drop:9});}}this.go('walk');this.acd=.3;}break;
      case'walk':{const far=d>8;sp=far?t.sp*(this.mad?1.35:1):Math.abs(off)>.7?1.2:d>5.5?1.6:0;if(far&&!this.los){W.toward(this.x,this.z,A);if(A.x||A.z){mx=A.x;mz=A.z;turn=1.5;this.face(Math.atan2(mx,mz),turn*dt);}else this.face(to,turn*dt);}else this.face(to,turn*dt);
        // the little guns never stop nagging
        if(this.gunT<0&&this.los&&Math.abs(off)<.9&&d>6){dn.guns=1;if(this.gunT<-.5){this.bs=(this.bs||0)-dt;if(this.bs<0){this.bs=.085;this.gun();}}if(this.gunT<-2.2)this.gunT=rnd(1.6,3.2);}
        if(this.acd<0&&p.alive){const o=[],ab=Math.abs(off),jaw=this.parts.jaw.hp>0;if(d<9.5&&ab<.75&&d>3.4&&jaw)o.push('bite','bite','bite');if(d<5)o.push('stomp','stomp');if(ab>1.5&&d<12&&this.parts.tail.hp>0)o.push('tail','tail','tail','tail');if(d>10&&ab<.5&&this.los&&!legs)o.push('wind','wind');if(d>5&&d<15&&ab<.6&&this.los)o.push('inhale',...(jaw?[]:['inhale']));if(d>8&&(this.parts.rkL.hp>0||this.parts.rkR.hp>0))o.push('rack');const k=pick(o.length>1?o.filter(q=>q!==this.old||o.every(w=>w===q)):o);if(k){this.old=k;this.go(k);const S={bite:'rexJaw',wind:'rexCharge',inhale:'furnaceUp',tail:'rexTail'}[k];if(S)G.sound(S,this,1.2);}else this.acd=.25;}break;}
      case'bite':{const w=.55/tight;if(a<w){this.face(to,2.4*dt);dn.neck=1;dn.jaw=.75*clamp(a/.35,0,1);dn.pitch=-.1;sp=d>6.5?3:0;this.bx=p.x+p.vx*.12;this.bz=p.z+p.vz*.12;}
        else{dn.snap=22;const k=a-w;const ex=this.bx-this.x,ez=this.bz-this.z;dn.hy=angDiff(Math.atan2(ex,ez),this.yaw)*1.05;dn.neck=-1;dn.hp=.55;dn.pitch=.28;dn.jaw=k<.13?.75:0;if(k<.2&&Math.hypot(ex,ez)>6)sp=9;
          if(k>.14&&!this.did){this.did=1;G.sound('rexBite',this,1.4);G.shake(.45,this);this.mouth(v,1.9);fx.sparks(v.x,Math.max(.4,v.y),v.z,0,.6,0,24,[1,.8,.5],8);const r2=Math.hypot(p.x-this.bx,p.z-this.bz),hit=p.alive&&r2<1.7&&p.y<2.4&&!(p.dive&&p.dive.t<.35&&r2>.8);for(const q of[...W.props])if(q.alive&&!q.armor&&!q.hang&&q.t!=='window'&&Math.hypot(q.x-this.bx,q.z-this.bz)<1.9)W.hurt(q,400,s*6,3,c*6);
            if(hit){if(this.grabT<0&&p.hp>30&&p.inv<=0){this.grabT=14;p.hurt(12,this.x,this.z);if(p.alive){this.prey=true;p.held=this;p.dive=null;this.go('shake');G.sound('rexJaw',this);return;}}else{p.hurt(t.dmg,this.x,this.z);p.vx+=s*11;p.vz+=c*11;p.vy=3;}}}
          if(k>.75){this.go('walk');this.acd=rnd(...t.cool)/G.diff.agg/tight;}}break;}
      case'shake':{ // caught: shaken, then thrown
        dn.snap=14;dn.neck=.7;dn.hp=-.1;dn.jaw=.34;dn.hy=Math.sin(a*13)*.75;dn.cock=Math.sin(a*13+1)*.25;this.mouth(v,2.2);p.x=v.x;p.z=v.z;p.y=Math.max(0,v.y-.9);p.vx=p.vy=p.vz=0;p.tilt=1;p.tx=c;p.tz=-s;if(Math.random()<dt*40)fx.sparks(v.x,v.y,v.z,0,0,0,5,[1,.8,.4],6);G.shake(dt*3);if(a>.35&&this.did<1){this.did=1;p.hurt(6,this.x,this.z);}if(a>.75&&this.did<2){this.did=2;p.hurt(6,this.x,this.z);}
        if(a>1.15||!p.alive){dn.cock=0;this.release(true);G.sound('swish',this,1.4);this.go('walk');this.acd=1.6;}break;}
      case'stomp':{const w=.62/tight;dn.hold=1;dn.stamp=a<w?clamp(a/.4,0,1):0;dn.roll=a<w?-.1:.04;dn.neck=a<w?.5:-.2;if(a>=w&&!this.did){this.did=1;const X=this.x+c*1.2+s*.5,Z=this.z-s*1.2+c*.5;G.sound('rexStep',this,2);G.sound('boom',this,.8);G.shake(.9,this);fx.add(P.RING,X,.15,Z,0,0,0,.5,.6,8.5,5,2.4,1,1);for(let i=0;i<12;i++){const k=i*.52;fx.add(P.SMOKE,X+Math.sin(k),.2,Z+Math.cos(k),Math.sin(k)*9,.6,Math.cos(k)*9,1,.5,1.8,.34,.32,.3,.5,-.1,2);}
          for(const q of[...W.props])if(q.alive&&!q.armor&&q.t!=='window'&&Math.hypot(q.x-X,q.z-Z)<6.5){if(q.hang||q.y-q.h[1]<2.5)W.hurt(q,q.hang?5:130,(q.x-X)*2,6,(q.z-Z)*2);}const e=Math.hypot(p.x-X,p.z-Z);if(e<6.5&&p.y<.5&&p.alive){const k=1-e/7;p.hurt(8+22*k,X,Z);p.vy=4+3*k;p.vx+=(p.x-X)/(e||1)*6*k;p.vz+=(p.z-Z)/(e||1)*6*k;}}if(a>w+.5){this.go('walk');this.acd=rnd(.6,1.2);}break;}
      case'tail':{const w=.6/tight,g=Math.sign(off)||1;this.tg??=g;dn.pitch=-.3;dn.tp=-.95;if(a<w){dn.whip=-this.tg*.9*clamp(a/w,0,1);this.yaw-=this.tg*dt*.5;}else{const k=a-w;dn.whip=this.tg*1.15;this.yaw+=this.tg*dt*(k<.45?5.2:0);if(k<.5){if(!this.did){this.did=1;this.hitP=0;}
            for(const q of['tail3','tail4','tail5','tail6']){const o=this.r.o[q];if(this.r.hide[q])continue;const e=o.matrixWorld.elements,X=e[12]-e[8]*.6,Y=e[13]-e[9]*.6,Z=e[14]-e[10]*.6;if(!this.hitP&&p.alive&&p.tilt<.55&&Math.hypot(p.x-X,p.z-Z)<1.5&&Y<p.y+3.4){this.hitP=1;p.hurt(22,X,Z);const l=Math.hypot(dx,dz)||1;p.vx+=dx/l*13;p.vz+=dz/l*13;p.vy=5;G.sound('bonk',this,1.5);}
              for(const h of[...W.props])if(h.alive&&!h.armor&&h.t!=='window'&&Math.hypot(h.x-X,h.z-Z)<1.7&&Math.abs(h.y-Y)<2.8)W.hurt(h,500,dx*1.3,6,dz*1.3);for(const h of G.enemies)if(h!==this&&h.alive&&!h.boss&&Math.hypot(h.x-X,h.z-Z)<1.7)h.hurt(300,dx*5,14,dz*5);}}
          if(k>.8){this.tg=undefined;this.go('walk');this.acd=rnd(.5,1.1);}}break;}
      case'wind':dn.neck=-.5;dn.hp=.15;dn.jaw=.3;dn.pitch=.12;dn.heat=clamp(a,0,1);this.face(to,1.8*dt);if(Math.random()<dt*30)fx.smoke(this.x-s*2,.2,this.z-c*2,1,1.4,.3);if(a>.95/tight){this.go('charge');this.cy0=this.yaw;this.hitP=0;}break;
      case'charge':{sp=11.5;dn.neck=-.7;dn.hp=.1;dn.jaw=.7;dn.pitch=.1;dn.heat=.8;dn.hy=clamp(off,-.5,.5);force=5000;if(a<.8&&d>5)this.face(to,.55*dt);const X=this.x+s*4,Z=this.z+c*4;if(!this.hitP&&p.alive&&(Math.hypot(p.x-X,p.z-Z)<2.3||Math.hypot(p.x-this.x-s*1.5,p.z-this.z-c*1.5)<1.9)&&p.y<3){this.hitP=1;p.hurt(30,this.x,this.z);const g=Math.sign(dx*c-dz*s)||1;p.vx+=c*g*9+s*8;p.vz+=-s*g*9+c*8;p.vy=6;G.shake(.8);}
        for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&Math.hypot(e.x-X,e.z-Z)<2.6)e.hurt(500,s*60,14,c*60);if(a>2.6||this.hitP&&a>1.2){this.go('walk');this.acd=.8;}break;}
      case'inhale':dn.neck=.75;dn.hp=-.1;dn.jaw=.2+.25*clamp(a,0,1);dn.heat=clamp(a/1.1,0,1)*1.2;this.face(to,1.6*dt);this.mouth(v);for(let i=0;i<2;i++){const k=rnd(6.28),q=rnd(1.5,3.5);fx.add(P.GLOW,v.x+s*2+Math.sin(k)*q,v.y+rnd(-2,2),v.z+c*2+Math.cos(k)*q,-Math.sin(k)*q*2.4-s*4,0,-Math.cos(k)*q*2.4-c*4,.4,.09,.03,7,2.4,.5);}if(a>1.1/tight){this.go('fire');this.back=0;this.fa2=off;G.sound('furnace',this,1.3);}break;
      case'fire':this.fire(dt,off,d);this.face(to,.5*dt);if(a>(this.mad?3:2.4)){this.go('walk');this.acd=rnd(.8,1.5);}break;
      case'rack':dn.rack=1;dn.neck=.3;this.face(to,1.2*dt);if(a>.6){this.sh=(this.sh||0)-dt;if(this.sh<0){this.sh=.13;const L=['L','R'].filter(n=>this.parts['rk'+n].hp>0);if(L.length)this.rocket(L[this.did%L.length],this.did);this.did++;}}if(this.did>=(this.mad?10:7)){this.go('walk');this.acd=rnd(.8,1.6);}break;
      case'reel':dn.neck=.8*Math.sin(a*5);dn.hp=-.3;dn.jaw=.7;dn.cock=.3*Math.sin(a*9)*(1-a/1.2);dn.pitch=-.12;if(a<.1)G.sound('rexRoar',this,.7);if(a>1.2){dn.cock=0;this.go('walk');this.acd=.6;}break;
      case'crash':dn.neck=-.4;dn.hp=.5;dn.jaw=.5;dn.cock=.35*Math.sin(a*7);dn.pitch=.1;if(a>2.4){dn.cock=0;this.go('walk');this.acd=.5;}break;
      case'down':{const T=6;const k=a<T-1?clamp(a/.45,0,1):clamp(T-a,0,1);dn.drop=k;dn.hold=a>.3&&a<T-1?1:0;const g=this.parts.legL.hp<=0?1:-1;dn.roll=-g*.24*k;dn.pitch=.1*k;dn.neck=-.9*k+.25*Math.sin(a*3);dn.hp=.1;dn.jaw=.35+.25*Math.sin(a*4);dn.whip=Math.sin(a*2.6)*.5*k;dn.heat=.6;if(a>.4&&!this.did){this.did=1;G.sound('boom',this,1);G.shake(.9);this.smashNear(4.5);for(let i=0;i<14;i++)fx.smoke(this.x+rnd(-4,4),.2,this.z+rnd(-4,4),1,2,.3);if(this.alive)G.say('It is down. Hit it hard');}
        if(Math.random()<dt*20){const j=this.r.o['sh'+(g>0?'L':'R')].matrixWorld.elements;fx.sparks(j[12],j[13],j[14],0,.6,0,6,[.6,.8,1],5);}if(a>T){this.go('walk');this.acd=.6;}break;}}
    if(legs&&this.act==='walk')sp*=1-.22*legs;const q=sp>8?3:4;this.vx=damp(this.vx,mx*sp,q,dt);this.vz=damp(this.vz,mz*sp,q,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;
    const hit=this.walls([[0,1.5,0,6],[2.6,1.35,1.5,5],[5.4,.95,4.2,3],[-3.2,.9,2.5,3]],force,dt);if(hit&&this.act==='charge'&&a>.35){const X=this.x+s*6.3,Z=this.z+c*6.3;this.vx*=-.3;this.vz*=-.3;this.go('crash');G.sound('ramHit',this,1.5);G.shake(1);fx.sparks(X,5,Z,-s,.3,-c,50,[1,.8,.5],12);fx.blast(X,4.5,Z,2.4);for(let i=0;i<14;i++)W.chunk(X,rnd(3,7),Z,-s*rnd(1,7),rnd(1,6),-c*rnd(1,7),rnd(.12,.35),0x5a5d60,i%2);super.hurt(160,0,0,0);for(const q of W.props)if(q.alive&&q.hang&&Math.hypot(q.x-X,q.z-Z)<14)W.hurt(q,5,0,0,0);}
    this.wind=/^(bite|stomp|tail|wind|inhale|rack)$/.test(this.act)&&!this.did?1:0;this.shots=0;
    if(!W.roomAt(this.x,this.z)){const m=W.roomAt(p.x,p.z);if(m){this.x=m.x+m.w/2;this.z=m.z+m.d/2;}}
    if(this.hp<this.max*.35&&Math.random()<dt*12){const h=pick(this.hs).p;fx.smoke(h.x,h.y,h.z,1,1.3,.05);if(Math.random()<.4)fx.fire(h.x,h.y,h.z,.6);}}
  face(w,m){this.yaw+=clamp(angDiff(w,this.yaw),-m,m);}
  gun(){const G=this.G,n=(this.sd^=1)?'L':'R',m=v.set(0,0,.78).applyMatrix4(this.r.o['ba'+n].matrixWorld),p=G.player;u.set(p.x-m.x,p.y+(p.tilt>.5?.35:1.15)-m.y,p.z-m.z).normalize();const s=.06*G.diff.spread*(p.dive?1.9:1);const X=u.x+rnd(-s,s),Y=u.y+rnd(-s,s),Z=u.z+rnd(-s,s),l=Math.hypot(X,Y,Z);G.shot({x:m.x,y:m.y,z:m.z,dx:X/l,dy:Y/l,dz:Z/l,v:28,dmg:5,mine:false,col:this.t.col,len:.9,push:1,own:this});G.fx.muzzle(m.x,m.y,m.z,u.x,u.y,u.z,.5,[1,.7,.35]);G.sound('eshot',this);}
  rocket(n,i){const G=this.G,m=v.set((n==='L'?.12:-.12)+(i%3-1)*.18,.36,.8).applyMatrix4(this.r.o['rk'+n].matrixWorld),p=G.player,[s,c]=this.f,a=rnd(-.5,.5),X=s*Math.cos(a)+c*Math.sin(a),Z=c*Math.cos(a)-s*Math.sin(a),l=Math.hypot(1,.75);G.shot({x:m.x,y:m.y,z:m.z,dx:X/l,dy:.75/l,dz:Z/l,v:rnd(12,15),dmg:20,mine:false,col:[1,.4,.15],len:.8,rocket:3,own:this,push:4,home:p,turn:2});G.sound('rocket',this,1);G.fx.muzzle(m.x,m.y,m.z,X/l,.6,Z/l,.9,[1,.7,.35]);}
  // the furnace: a jet that reaches the floor ahead and follows the player slowly
  fire(dt,off,d){const G=this.G,W=G.world,fx=G.fx,dn=this.dn;dn.neck=-.15;dn.jaw=.68+.05*Math.sin(G.time*40);dn.heat=1.3;dn.snap=0;this.fa2+=clamp(angDiff(off,this.fa2),-dt*.75,dt*.75);dn.hy=this.fa2*1.05;this.mouth(v,2.5);const mx=v.x,my=v.y,mz=v.z,w=this.yaw+this.fa2,R=clamp(d+1.5,6.5,15),X=Math.sin(w),Z=Math.cos(w),tx=this.x+X*R,tz=this.z+Z*R;
    let L=Math.hypot(tx-mx,.4-my,tz-mz);const ix=(tx-mx)/L,iy=(.4-my)/L,iz=(tz-mz)/L,h=W.ray(mx,my,mz,ix,iy,iz,L);L=Math.max(1,h.t);if(h.c?.prop)W.hurt(h.c.prop,dt*190,ix*4,1,iz*4);
    this.fn=(this.fn||0)+dt*(G.g.qn==='low'?75:130);while(this.fn>1){this.fn--;const s=rnd(20,28);fx.add(P.FIRE,mx+rnd(-.15,.15),my+rnd(-.15,.15),mz+rnd(-.15,.15),ix*s+rnd(-1.6,1.6),iy*s+rnd(-1.2,1.6),iz*s+rnd(-1.6,1.6),L/s*rnd(.9,1.25),.28,rnd(1.1,1.9),3.8,3.8,3.8,1,-1.5,.3);}
    if(Math.random()<dt*14)fx.light(mx+ix*L*.7,my+iy*L*.7+.8,mz+iz*L*.7,0xff8a30,90,.2,18);const ex=mx+ix*L,ez=mz+iz*L;if(Math.random()<dt*60)fx.fire(ex+rnd(-1,1),.3,ez+rnd(-1,1),1.2);
    this.pt=(this.pt||0)-dt;if(this.pt<0){this.pt=.14;const p=G.player;for(let i=1;i<=5;i++){const k=L*i/5;if(near(G,mx+ix*k,my+iy*k,mz+iz*k,.7+i*.22)){p.hurt(6,this.x,this.z);break;}}for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&Math.hypot(e.x-ex,e.z-ez)<2)e.hurt(40,0,0,0);
      if(!this.hzT||G.time-this.hzT>.45){this.hzT=G.time;if(G.hz.a.length<14)G.hz.a.push({k:'fire',x:ex,z:ez,r:1.5,t:rnd(3.5,5),n:0});}}}
}

// ---------- the Ram ----------
class Ram extends Giant{
  constructor(...a){super(...a);this.side2=pick([-1,1]);}
  onLose(pt){const G=this.G;if(pt.k.startsWith('hn')){G.sound('ramHorn',this,1.3);if(this.parts.hnL.hp<=0&&this.parts.hnR.hp<=0)G.dly.push({t:1.3,f:()=>this.alive&&G.say('No horns, no lightning')});}this.go('reel');}
  spots(){for(const h of this.hs)if(h.part==='core')h.m=this.act==='stuck'?2.1:1.4;}
  hurt(d,ix,iy,iz,head,part,m){const h=this.hp;super.hurt(d,ix,iy,iz,head,part,m);if(m!==undefined&&m<.1&&!(part?.hp>0)&&this.alive&&Math.random()<.25){const q=this.G;q.fx.sparks(this.r.o.head.matrixWorld.elements[12],3,this.r.o.head.matrixWorld.elements[14],this.f[0],.4,this.f[1],6,[1,.9,.6],7);if(!q.ramTip&&h-this.hp<3){this.tip=(this.tip||0)+1;if(this.tip>6){q.ramTip=1;q.say('Its face is too thick. Get behind it');}}}}
  face(w,m){this.yaw+=clamp(angDiff(w,this.yaw),-m,m);}
  update(dt){const G=this.G,W=G.world,p=G.player,dn=this.dn,t=this.t,fx=G.fx;if(this.com)return this.die(dt);this.steps(.6,1.15);if(this.blocked(dt))return;
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01,to=Math.atan2(dx,dz),off=angDiff(to,this.yaw),[s,c]=this.f,horns=(this.parts.hnL.hp>0)+(this.parts.hnR.hp>0),mad=this.hp<this.max*.5;if(this.state==='idle'){this.vx=this.vz=0;if(d<16)this.alert();return;}
    this.at+=dt;this.acd-=dt;const a=this.at;let sp=0,mx=s,mz=c,force=900;this.think-=dt;if(this.think<0){this.think=.2;this.los=p.alive&&W.sees(this,3,p,p.y+1.2);}
    Object.assign(dn,{scrape:0,hold:0,snap:0,arc:damp(dn.arc||0,0,6,dt),heat:damp(dn.heat||0,0,2,dt),drop:damp(dn.drop||0,0,4,dt),pitch:damp(dn.pitch||0,0,5,dt),jaw:.05,hy:off,hp:.05});
    u.set(dx,p.y-1.5,dz).normalize();this.aim.copy(u);
    switch(this.act){
      case'roar':dn.hp=a<.4?.3:-.5;dn.jaw=.5;dn.heat=1;if(a>.4&&!this.did){this.did=1;G.sound('rexRoar',this,1);G.shake(.6);}if(a>1.5)this.go('walk');break;
      case'walk':{this.face(to,(d<7?1.25:1.9)*dt);if(d<9){mx=-dx/d*.5-dz/d*this.side2;mz=-dz/d*.5+dx/d*this.side2;sp=t.sp;}else if(!this.los){W.toward(this.x,this.z,A);mx=A.x;mz=A.z;sp=t.sp*1.4;this.face(Math.atan2(mx,mz),2*dt);}else{mx=-dz/d*this.side2;mz=dx/d*this.side2;sp=t.sp*.8;}
        if(this.acd<0&&p.alive){const ab=Math.abs(off),o=[];if(d<5.6&&ab<.8)o.push('toss','toss');if(d<6.5&&ab>1.9)o.push('kick','kick');if(d>6&&ab<.5&&this.los)o.push('snort','snort','snort');if(d>6&&d<18&&horns&&this.los)o.push('arc');const k=pick(o);if(k){this.go(k);if(k==='snort')G.sound('ramSnort',this,1.3);if(k==='arc')G.sound('ramArc',this,1.2);}else this.acd=.2;if(Math.random()<.4)this.side2*=-1;}break;}
      case'snort':dn.hp=.55;dn.scrape=1;dn.heat=clamp(a,0,1)*1.3;dn.pitch=.05;this.face(to,1.7*dt);if(Math.random()<dt*40)fx.smoke(this.x+c*1.1+s*.6,.15,this.z-s*1.1+c*.6,1,1,.34);for(const q of[-1,1])if(Math.random()<dt*25)fx.add(P.SMOKE,this.x-s*4+c*q*.6,4,this.z-c*4-s*q*.6,-s*3,3,-c*3,.9,.25,1.1,.12,.11,.1,.6);if(a>(mad?.7:1)){this.go('run');this.hitP=0;G.sound('ramRun',this,1.2);}break;
      case'run':{sp=mad?16:13.5;force=5000;dn.hp=.6;dn.heat=1.2;dn.hy=clamp(off,-.3,.3);if(d>5&&Math.abs(off)<1.1)this.face(to,(mad?.5:.38)*dt);const X=this.x+s*3.3,Z=this.z+c*3.3;if(Math.random()<dt*50)fx.smoke(this.x-s*2+rnd(-1,1),.2,this.z-c*2+rnd(-1,1),1,1.4,.3);G.shake(dt*2.2,this);
        if(!this.hitP&&p.alive&&p.y<2.2&&(Math.hypot(p.x-X,p.z-Z)<2||d<1.9)){this.hitP=1;p.hurt(horns?t.dmg:18,this.x,this.z);const g=Math.sign(dx*c-dz*s)||1;p.vx+=c*g*8+s*9;p.vz+=-s*g*8+c*9;p.vy=7;G.shake(.8);G.sound('bonk',this,1.4);}for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&Math.hypot(e.x-X,e.z-Z)<2.4)e.hurt(500,s*60,16,c*60);if(a>3.6){this.go('walk');this.acd=.5;}break;}
      case'stuck':{const T=horns?3.4:2.2;dn.hold=0;dn.hp=horns?.55:.2;dn.hy=Math.sin(a*9)*.16;dn.cock=Math.sin(a*7)*.1;dn.pitch=-.06;dn.heat=1;dn.drop=.12;if(a>.5&&!this.did){this.did=1;G.sound('ramStuck',this,1.2);G.say(horns?'Horns stuck. Shoot the engine on its back':'It is dazed. Shoot the engine on its back');}if(Math.random()<dt*18)fx.sparks(this.x+s*4,2.6,this.z+c*4,-s,.4,-c,5,[1,.8,.5],6);if(a>T){dn.cock=0;this.vx=-s*5;this.vz=-c*5;this.go('walk');this.acd=.9;}break;}
      case'toss':{const w=.45;if(a<w){dn.hp=.65;dn.pitch=.06;this.face(to,2*dt);}else{dn.snap=20;dn.hp=-.75;dn.pitch=-.14;sp=a<w+.2?5:0;if(!this.did&&a>w+.06){this.did=1;G.sound('swish',this,1.5);const X=this.x+s*4,Z=this.z+c*4;if(p.alive&&Math.hypot(p.x-X,p.z-Z)<2.4&&p.y<2){p.hurt(22,this.x,this.z);p.vy=9;p.vx+=s*4;p.vz+=c*4;if(p.alive){p.dive={t:.2,land:false};p.tx=s;p.tz=c;}}for(const q of[...W.props])if(q.alive&&!q.armor&&!q.hang&&q.t!=='window'&&Math.hypot(q.x-X,q.z-Z)<2.4)W.hurt(q,300,s*5,11,c*5);}}if(a>w+.6){this.go('walk');this.acd=rnd(...t.cool)/G.diff.agg;}break;}
      case'kick':{const w=.5;dn.hp=a<w?-.2:.35;dn.pitch=a<w?-.05:a<w+.3?.34:0;if(a>w&&!this.did){this.did=1;G.sound('rexStep',this,1.4);G.shake(.5,this);const X=this.x-s*4,Z=this.z-c*4;if(p.alive&&Math.hypot(p.x-X,p.z-Z)<2.9&&p.y<2){p.hurt(18,this.x,this.z);p.vx-=s*12;p.vz-=c*12;p.vy=4;}for(let i=0;i<6;i++)fx.smoke(X+rnd(-1,1),.2,Z+rnd(-1,1),1,1.4,.3);}if(a>w+.55){this.go('walk');this.acd=rnd(.9,1.6);}break;}
      case'arc':{dn.arc=clamp(a/.7,0,1);dn.hp=.35;this.face(to,1.5*dt);const H=['L','R'].filter(n=>this.parts['hn'+n].hp>0),tip=n=>u.set(n==='L'?.12:-.12,.95,2.1).applyMatrix4(this.r.o['hn'+n].matrixWorld);if(!H.length){this.go('walk');break;}if(Math.random()<dt*30){const q=tip(H[0]),x=q.x,y=q.y,z=q.z,e=tip(H.at(-1));fx.bolt(x,y,z,e.x+rnd(-.5,.5),e.y+rnd(-.5,.5),e.z+rnd(-.5,.5));}if(a<.55){this.ax=p.x;this.az=p.z;}
        if(a>.75){this.sh=(this.sh||0)-dt;if(this.sh<0){this.sh=.16;const q=tip(pick(H)),x=q.x,y=q.y,z=q.z;const tx=this.did?p.x+rnd(-1.6,1.6):this.ax,tz=this.did?p.z+rnd(-1.6,1.6):this.az,l=Math.hypot(tx-x,.5-y,tz-z),h=W.ray(x,y,z,(tx-x)/l,(.5-y)/l,(tz-z)/l,l);const X=x+(tx-x)/l*h.t,Y=y+(.5-y)/l*h.t,Z=z+(tz-z)/l*h.t;fx.bolt(x,y,z,X,Y,Z);fx.bolt(x,y,z,X,Y,Z);fx.light(X,Y+1,Z,0x70a8ff,50,.15,10);G.sound('zap',this,.9);if(h.c?.prop)W.hurt(h.c.prop,45,0,2,0);if(Math.hypot(p.x-X,p.z-Z)<1.2&&p.alive)p.hurt(10,x,z);this.did++;}if(this.did>=6){this.go('walk');this.acd=rnd(1,1.8);}}break;}
      case'reel':dn.hp=-.45;dn.cock=.25*Math.sin(a*12)*(1-a);dn.jaw=.5;if(a>.9){dn.cock=0;this.go('walk');this.acd=.5;}break;}
    const q=sp>8?4:5;this.vx=damp(this.vx,mx*sp,q,dt);this.vz=damp(this.vz,mz*sp,q,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;
    const hit=this.walls([[2.9,1.1,0,4],[.5,1.45,0,4],[-1.6,1.4,0,4]],force,dt);if(hit&&this.act==='run'&&a>.25){const X=this.x+s*4,Z=this.z+c*4;this.vx=this.vz=0;this.go('stuck');G.sound('ramHit',this,1.6);G.shake(1);fx.blast(X,2,Z,2.6);fx.sparks(X,2.6,Z,-s,.4,-c,50,[1,.8,.5],12);for(let i=0;i<16;i++)W.chunk(X,rnd(1,4),Z,-s*rnd(1,8),rnd(1,6),-c*rnd(1,8),rnd(.12,.4),0x5a5d60,i%2);for(const o of W.props)if(o.alive&&o.hang&&Math.hypot(o.x-this.x,o.z-this.z)<12)W.hurt(o,5,0,0,0);}
    this.wind=/^(snort|toss|kick|arc)$/.test(this.act)&&!this.did?1:0;this.shots=0;if(!W.roomAt(this.x,this.z)){const m=W.roomAt(p.x,p.z);if(m){this.x=m.x+m.w/2;this.z=m.z+m.d/2;}}
    if(this.hp<this.max*.35&&Math.random()<dt*10)fx.smoke(this.x+rnd(-1,1),3.4,this.z+rnd(-1,1),1,1.3,.05);}
}

// ---------- raptors ----------
class Raptor extends Enemy{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.dn={};this.st={aim:this.aim,dn:this.dn};this.slot=Raptor.n=(Raptor.n||0)+1;this.pc=rnd(1.5,3.5);this.q=0;}
  // where to run. Two stay in front and feint; the others circle to the sides and back, then shriek and leap
  pack(dt,d,dx,dz){const G=this.G,p=G.player,L=G.enemies.filter(e=>e.n==='raptor'&&e.alive&&!e.com),i=L.indexOf(this),lead=i<2,o=this.po??={x:0,z:0};this.pc-=dt;const dn=this.dn;
    if(this.q>0){this.q-=dt;this.yaw+=clamp(angDiff(Math.atan2(dx,dz),this.yaw),-9*dt,9*dt);o.x=o.z=0;if(this.q<=0){const T=clamp(d/13,.45,.8);this.air=true;this.vy=8*T;this.vx=(dx+p.vx*T*.5)/T;this.vz=(dz+p.vz*T*.5)/T;const l=Math.hypot(this.vx,this.vz);if(l>16){this.vx*=16/l;this.vz*=16/l;}G.sound('dive');G.fx.smoke(this.x,.1,this.z,3,1,.25);this.pc=rnd(2.6,5);}return o;}
    const busy=G.enemies.reduce((n,e)=>n+(e.n==='raptor'&&(e.q>0||e.air)?1:0),0);if(this.pc<0&&this.los&&d>4&&d<12&&busy<(G.diff.agg>1?3:2)&&!(this.stun>0)){this.q=.45;G.sound('rapPounce',this);return o;}
    if(d<3.2||!this.los||L.length<2||this.parts.armL.hp<=0&&this.parts.armR.hp<=0)return null;
    const a=Math.atan2(-dx,-dz),pf=p.yaw,want=lead?pf+(i?.5:-.5):pf+Math.PI+((i%4)-1.5)*.75,R=lead?7.5+Math.sin(G.time*1.7+i*2)*2.2:this.pc<.8?6:8.5,w=a+clamp(angDiff(want,a),-.8,.8),X=p.x+Math.sin(w)*R-this.x,Z=p.z+Math.cos(w)*R-this.z,l=Math.hypot(X,Z)||1;if(l<1)return null;const W=G.world;if(!W.free(this.x+X/l*1.2,this.z+Z/l*1.2)||!W.free(this.x+X/l*2.2,this.z+Z/l*2.2))return null;o.x=X/l;o.z=Z/l;return o;}
  update(dt){const t=this.q>0;super.update(dt);if(this.r.stepped){this.r.stepped=false;this.r.land.length=0;this.G.sound('rapStep',this,.6);}if(this.alive&&!this.com&&this.state==='fight'&&(this.ct=(this.ct??rnd(4,12))-dt)<0){this.ct=rnd(7,16);this.G.sound('rapCall',this,.7);}
    const dn=this.dn,p=this.G.player,to=Math.atan2(p.x-this.x,p.z-this.z);dn.hy=this.alive?angDiff(to,this.yaw):0;dn.hp=this.air?-.3:.15;dn.hot=this.q>0||this.air;dn.jaw=this.q>0?.6:this.air?.7:this.swing>0?.5:.05;dn.neck=this.q>0?-.9:this.air?-.3:.1;dn.pitch=this.q>0?.16:this.air?-.35:0;dn.snap=this.q>0||this.swing>0?16:0;this.cr=this.q>0?1:this.cr;if(this.q>0)this.vx=this.vz=0;if(t&&!this.alive)this.q=0;}
  draw(dt){const r=this.r;if(r.hide.head)for(const q of['jaw','eye'])r.hide[q]=true;super.draw(dt);}
}

// ---------- sounds, made in code until recordings arrive. N: noise, T: tone, g: loudness, pan ----------
const SND={
  rexStep(N,T,g,p){T(1.5*g,.5,70,20,p);N(.9*g,.35,500,50,p);N(.3*g,.12,2600,700,p,'bandpass',3,.05);},ramStep(N,T,g,p){T(.9*g,.28,80,26,p);N(.5*g,.2,600,70,p);},
  rexRoar(N,T,g,p){for(const[f,d,w]of[[92,0,.5],[139,.03,.35],[61,0,.7],[233,.06,.16]]){T(w*g,1.1,f*.7,f*1.5,p,'sawtooth',d);T(w*g,1.3,f*1.5,f*.45,p,'sawtooth',d+.75);}N(.9*g,2.1,900,160,p,'bandpass',1.3);N(.4*g,1.6,3200,900,p,'bandpass',2,.2);},
  rexJaw(N,T,g,p){T(.3*g,.5,120,620,p,'sawtooth');N(.3*g,.45,900,2600,p,'bandpass',4);},rexBite(N,T,g,p){N(1.2*g,.16,6000,400,p);T(.8*g,.22,300,50,p,'square');T(.3*g,.5,1700,1500,p,'triangle');},
  rexCharge(N,T,g,p){T(.5*g,.95,45,260,p,'sawtooth');N(.6*g,.9,300,2200,p,'bandpass',1.4);},furnaceUp(N,T,g,p){T(.45*g,1.15,70,520,p,'sawtooth');N(.7*g,1.15,250,4200,p,'bandpass',1.2);},furnace(N,T,g,p){N(1.3*g,2.9,1500,900,p,'lowpass',.7);N(.5*g,2.8,420,300,p,'bandpass',1);T(.4*g,2.7,58,48,p,'sawtooth');},
  rexTail(N,T,g,p){N(.9*g,.75,250,1900,p,'bandpass',1.5,.1);},rexFall(N,T,g,p){for(let i=0;i<5;i++){N(.8*g,.35,1400-i*180,60,p,'lowpass',.8,i*.17);T(.7*g,.3,110-i*12,28,p,'sine',i*.17);}T(.3*g,1.2,300,60,p,'sawtooth');},
  rapStep(N,T,g,p){N(.25*g,.05,3800,1600,p,'bandpass',5);T(.14*g,.05,900,500,p,'triangle');},rapCall(N,T,g,p){for(let i=0;i<4;i++)T(.2*g,.09,1100-i*70,1700-i*90,p,'sawtooth',i*.13);},
  rapPounce(N,T,g,p){T(.32*g,.42,800,2300,p,'sawtooth');T(.2*g,.42,1210,3300,p,'square');N(.3*g,.4,3000,6000,p,'bandpass',3);},
  ramSnort(N,T,g,p){for(let i=0;i<3;i++)N(.7*g,.24,1600,300,p,'bandpass',1.3,i*.32);T(.35*g,1,60,210,p,'sawtooth');},ramRun(N,T,g,p){for(let i=0;i<9;i++)T(.8*g,.16,85,30,p,'sine',i*.17);T(.3*g,1.8,120,330,p,'sawtooth');},
  ramHit(N,T,g,p){N(1.6*g,.9,3000,50,p);T(1.5*g,.8,90,20,p);T(.5*g,1.2,210,196,p,'triangle');T(.3*g,1,517,500,p,'triangle');},ramStuck(N,T,g,p){for(let i=0;i<4;i++)T(.3*g,.35,90,240,p,'sawtooth',i*.4);},ramHorn(N,T,g,p){N(1*g,.2,7000,900,p);T(.5*g,.5,1900,700,p,'triangle');},
  ramArc(N,T,g,p){T(.4*g,.75,200,2400,p,'sawtooth');for(let i=0;i<5;i++)N(.35*g,.06,6000,2500,p,'bandpass',2,i*.13);},partOff(N,T,g,p){N(.9*g,.4,4200,250,p);T(.5*g,.35,420,90,p,'square');T(.25*g,.7,1300,1180,p,'triangle',.05);}};
