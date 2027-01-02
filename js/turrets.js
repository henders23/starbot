// Defence works: turrets, barricades and charges the player places, and robots that attack them instead of the player.
// Any mission can use this file. Hold (js/hold.js) gives the player the building menu; Last stand (js/stand.js) uses only the walls and guns.
//
//   const D=new Works(G,{scrap:300,max:8,rail:true,core})    core: what the robots are after, see target() below
//   D.place('gun',x,z,{free:true,level:2})                   put one down from code. Returns it, or null when it does not fit
//   D.menu()                                                  adds the building menu: B opens it, 1 to 7 pick, click places, X salvages
//   D.recruit(enemy,hunt)                                     this robot goes for the core and the works. hunt 0 to 1: how likely it is to go for the player
//   D.key(code)  D.update(dt)  D.present(dt)  D.dispose()     call these from the mission script's own key, update, present and dispose
//   D.target({x,z,hx,hz,hp,...})                              anything solid with health that robots may attack
//   D.save()  D.load(list)                                    for checkpoints
//
// How robots find their way: a second distance field leads to the core, kept apart from the one that leads to the player. Works can be walked
// through in that field at a price, so a corridor that is walled off is not a dead end: the robots come up to the wall and break it.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {clamp,damp,rnd,angDiff} from './util.js';
import {P} from './fx.js';

const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],ST=[.9,.35,0],GL=g=>[0,.5,g],BK=0x1b1d1f,AR=0x59605c,YL=0x9a7420,MAX=24;
// cost in scrap, health, reach in metres, damage per shot, seconds between shots
export const WORKS={
  gun:{n:'Gun turret',d:'Steady fire, long reach',cost:100,hp:420,range:17,dmg:9.5,every:.17,v:46,spread:.035,col:[1,.75,.3],turret:1},
  flak:{n:'Scatter turret',d:'Shreds anything close',cost:120,hp:520,range:9.5,dmg:13,pel:7,every:.85,v:34,spread:.13,col:[1,.6,.2],turret:1},
  arc:{n:'Arc coil',d:'Jumps between robots and stuns them',cost:160,hp:420,range:9,dmg:42,every:1.5,chain:4,col:[.4,.8,1],turret:1},
  rocket:{n:'Rocket rack',d:'Slow, far, and loud',cost:200,hp:420,range:26,near:5,dmg:105,every:2.7,v:19,blast:3.2,col:[1,.5,.15],turret:1},
  rail:{n:'Rail turret',d:'Goes through the whole queue',cost:260,hp:380,range:34,dmg:260,every:3,col:[.5,.85,1],turret:1},
  wall:{n:'Barricade',d:'They have to break it to get past',cost:30,hp:650},
  mine:{n:'Charge',d:'Goes off under their feet',cost:40,hp:1,blast:4.8,dmg:330}};
export const UP=3,priceOf=(k,l)=>Math.round(WORKS[k].cost*(l===0?1:.8+l*.3)/5)*5;
const LV=[1,1.55,2.3],HPL=[1,1.45,2];

// ---------- models ---------- the gun looks along +z
const base=()=>{const g=new Geo(.6);g.box(0,.1,0,1.1,.2,1.1,BK,DK,{b:.05}).box(0,.46,0,.62,.62,.62,AR,MT,{b:.08,t:[.78,.78]}).cyl(0,.84,0,.27,.34,.2,BK,DK,{s:18}).ring(0,.95,0,.27,.035,0x8d9094,CH,{rx:HP,s:22});
  for(let i=0;i<4;i++){const a=i*HP+HP/2,x=Math.cos(a),z=Math.sin(a);g.box(x*.52,.13,z*.52,.2,.3,.52,AR,MT,{ry:-a+HP,b:.04}).box(x*.34,.4,z*.34,.09,.62,.09,0x8d9094,CH,{rz:-x*.5,rx:z*.5,b:.02}).cyl(x*.66,.25,z*.66,.045,.045,.16,BK,DK,{s:8});}
  for(const s of[-1,1])g.box(s*.315,.5,0,.03,.26,.34,YL,MT,{b:.01}).box(0,.5,s*.315,.34,.26,.03,YL,MT,{b:.01});return g.build();};
const HEAD={
  gun(){const g=new Geo(.6);g.box(0,.1,-.1,.5,.34,.72,AR,MT,{b:.07}).box(0,.32,-.12,.34,.12,.5,YL,MT,{b:.04}).box(0,.1,.3,.3,.24,.2,BK,DK,{b:.03});for(const s of[-1,1]){g.cyl(s*.1,.08,.72,.035,.04,.86,0x2e3235,ST,{rx:HP,s:12}).cyl(s*.1,.08,1.14,.055,.055,.14,BK,DK,{rx:HP,s:12}).box(s*.34,.06,-.1,.2,.28,.42,BK,DK,{b:.04});}g.box(0,.27,.2,.16,.05,.04,0xffb050,GL(5),{b:.01});return g.build();},
  flak(){const g=new Geo(.6);g.box(0,.1,-.08,.62,.42,.62,AR,MT,{b:.09}).box(0,.35,-.1,.4,.1,.4,YL,MT,{b:.03});for(const[x,y]of[[-.13,.2],[.13,.2],[-.13,-.02],[.13,-.02]])g.cyl(x,y,.46,.085,.095,.52,0x2e3235,ST,{rx:HP,s:14}).cyl(x,y,.73,.065,.065,.02,0x050505,DK,{rx:HP,s:12});g.box(0,.42,.12,.2,.05,.04,0xff8a30,GL(5),{b:.01});return g.build();},
  arc(){const g=new Geo(.6);g.cyl(0,.1,0,.2,.3,.3,AR,MT,{s:16});for(let i=0;i<4;i++)g.ring(0,.3+i*.17,0,.27-i*.035,.05,i%2?0xa86a34:0x8d5a2c,CH,{rx:HP,s:22});g.cyl(0,.6,0,.07,.09,.9,BK,DK,{s:12}).ball(0,1.1,0,.19,0x8fd8ff,GL(3),{s:16,t:12}).ring(0,1.1,0,.27,.02,0x8d9094,CH,{s:22}).ring(0,1.1,0,.27,.02,0x8d9094,CH,{ry:HP,s:22});return g.build();},
  rocket(){const g=new Geo(.6);g.box(0,.02,0,.24,.3,.4,BK,DK,{b:.04});for(const s of[-1,1]){g.box(s*.34,.18,0,.4,.5,.94,AR,MT,{b:.06}).box(s*.34,.45,-.05,.34,.06,.6,YL,MT,{b:.02});for(const[x,y]of[[-.09,.28],[.09,.28],[-.09,.08],[.09,.08]])g.cyl(s*.34+x,y,.47,.07,.07,.06,0x0a0a0a,DK,{rx:HP,s:12}).cyl(s*.34+x,y,.47,.035,.05,.1,0xb03418,MT,{rx:HP,s:10});}g.box(0,.3,.2,.14,.08,.05,0xff5030,GL(5),{b:.01});return g.build();},
  rail(){const g=new Geo(.6);g.box(0,.08,-.3,.44,.34,.8,AR,MT,{b:.07});for(const s of[-1,1])g.box(s*.11,.08,.66,.07,.16,1.5,0x2e3235,ST,{b:.02}).box(s*.062,.08,.66,.012,.06,1.4,0x70d8ff,GL(3.5),{b:.003});for(let i=0;i<4;i++)g.box(0,.08,.25+i*.34,.34,.24,.07,BK,DK,{b:.02});g.cyl(0,.3,-.45,.1,.1,.4,0x8d9094,CH,{rx:HP,s:14});return g.build();}};
const wallG=()=>{const g=new Geo(.5);g.box(0,.55,0,2.3,1.06,.2,AR,MT,{b:.05}).box(0,1.1,0,2.36,.12,.34,BK,DK,{b:.03}).box(0,.09,0,2.36,.18,.56,BK,DK,{b:.04});for(const s of[-1,1]){for(const x of[-.72,0,.72])g.box(x,.55,s*.13,.6,.74,.08,0x6a5a44,MT,{b:.03});for(const x of[-1.08,-.36,.36,1.08])g.box(x,.45,s*.24,.1,.8,.1,0x8d9094,CH,{rx:-s*.3,b:.02});for(let i=0;i<8;i++)g.box(-1+i*.286,.95,s*.135,.13,.12,.05,i%2?BK:YL,MT,{b:.005});}return g.build();};
const mineG=()=>{const g=new Geo(.6);g.cyl(0,.05,0,.34,.42,.1,BK,DK,{s:20}).cyl(0,.11,0,.22,.27,.05,AR,MT,{s:20}).cyl(0,.145,0,.08,.08,.03,0xff3418,GL(5),{s:14});for(let i=0;i<4;i++)g.box(Math.cos(i*HP)*.36,.08,Math.sin(i*HP)*.36,.14,.09,.14,YL,MT,{ry:-i*HP,b:.02});return g.build();};
const pipG=()=>new Geo(1).ring(0,0,0,.36,.022,0x8fe9ff,GL(4),{rx:HP,s:26}).build();

const o3=new THREE.Object3D(),HIDE=new THREE.Matrix4().makeScale(0,0,0),C1=new THREE.Color(),$=i=>document.getElementById(i);
let id=0;

export class Works{
  constructor(G,o={}){this.G=G;this.W=G.world;this.scrap=o.scrap||0;this.max=o.max||8;this.rail=!!o.rail;this.list=[];this.T=[];this.foes=[];this.core=null;this.t=0;this.dirty=true;this.open=false;this.pick='gun';this.earn=o.earn??1;this.pops=[];
    const w=this.W;this.flow=new Int32Array(w.nx*w.nz);this.mk=new Uint8Array(w.nx*w.nz);this.own=new Map();this.M={};this.bk=Array.from({length:32},()=>[]);}
  mesh(k){if(this.M[k])return this.M[k];const g=k==='base'?base():k==='wall'?wallG():k==='mine'?mineG():k==='pip'?pipG():HEAD[k](),m=new THREE.InstancedMesh(g,this.W.mProp,k==='wall'?60:k==='pip'?MAX*2:MAX);m.setColorAt(0,C1.set(0xffffff));m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.W.scene.add(m);return this.M[k]=m;}

  // ---- anything robots may attack ----
  // {x,z,hx,hz,h,hp,onHurt(d),onDie(),soft:true if robots may plan a way through it, aim: height they shoot at}
  target(o){const D=this,w=this.W,b=Object.assign(o,{id:++id,max:o.max||o.hp,alive:true,y:o.y||0}),h=[o.hx,o.h/2,o.hz];
    const p=b.p={t:'works',def:{h,hp:999,pts:0},x:o.x,y:b.y+h[1],z:o.z,h,ry:0,jy:0,alive:true,fixed:true,vy:0,tint:C1,work:b,hurt(d,ix,iy,iz){if(D.hostile(b))D.hit(b,d*.6,ix,iz);}};
    p.c=w.solid(o.x-o.hx,b.y,o.z-o.hz,o.x+o.hx,b.y+o.h,o.z+o.hz,{prop:p});w.props.push(p);this.T.push(b);if(o.soft)this.mark(b,1);this.dirty=true;return b;}
  // the navigation cells a solid covers, worked out as World.link does
  mark(b,s){const w=this.W,c=b.p.c,e=.34,a=Math.max(0,Math.floor((c.x0-e-w.x0)*2+.5)),q=Math.min(w.nx,Math.ceil((c.x1+e-w.x0)*2-.5)),f=Math.max(0,Math.floor((c.z0-e-w.z0)*2+.5)),g=Math.min(w.nz,Math.ceil((c.z1+e-w.z0)*2-.5));
    if(!(c.y1>.66&&c.y0<1.7))return;for(let j=f;j<g;j++)for(let i=a;i<q;i++){const k=j*w.nx+i;this.mk[k]+=s;if(s>0)this.own.set(k,b);else if(this.own.get(k)===b)this.own.delete(k);}}
  gone(b){if(!b.alive)return;b.alive=false;const p=b.p,w=this.W;if(b.soft)this.mark(b,-1);p.alive=false;w.remove(p.c);const i=w.props.indexOf(p);if(i>=0)w.props.splice(i,1);this.T.splice(this.T.indexOf(b),1);const j=this.list.indexOf(b);if(j>=0)this.list.splice(j,1);this.dirty=true;}
  // the engine does not say who fired, so look for an enemy round, beam or fist close by
  hostile(b){const G=this.G,R=Math.max(b.hx,b.hz);if(b.hack>0)return true;for(const s of G.shots)if(!s.mine&&Math.abs(s.x-b.x)<b.hx+1.6&&Math.abs(s.z-b.z)<b.hz+1.6)return true;for(const e of G.enemies)if(e.alive&&!(e.hack>0)&&(e.t.smash&&Math.hypot(e.x-b.x,e.z-b.z)<R+e.rad+3.2||e.beam>0))return true;return false;}
  hit(b,d,ix=0,iz=0){if(!b.alive||this.G.state!=='play')return;const G=this.G;if(b.hack>0){b.hack-=d/25;if(b.hack<=0)this.free(b);return;}
    b.hp-=d*(b===this.core?1:G.diff.taken);b.hot=1;b.hurtT=0;b.onHurt?.(d);if(Math.random()<.4)G.fx.sparks(b.x+rnd(-b.hx,b.hx),rnd(.4,b.h),b.z+rnd(-b.hz,b.hz),0,.4,0,4,[1,.7,.3],5);
    if(b.hp<=0){b.hp=0;this.gone(b);if(b.onDie)b.onDie();if(b.k)this.wreck(b);}}
  wreck(b){const G=this.G,T=WORKS[b.k].turret;G.sound(T?'turretBreak':'break',b);if(T){G.explode(b.x,.9,b.z,2.6,30,undefined,null,true);if(this.open||Math.hypot(b.x-G.player.x,b.z-G.player.z)<40)G.say(WORKS[b.k].n+' lost');}else G.fx.smoke(b.x,.6,b.z,6,1.4,.2);
    for(let i=0;i<(T?14:9);i++)this.W.chunk(b.x+rnd(-.5,.5),rnd(.3,1.1),b.z+rnd(-.5,.5),rnd(-4,4),rnd(2,6),rnd(-4,4),rnd(.1,.34),[AR,BK,YL][i%3],i%2);}

  // ---- building ----
  fits(k,x,z,ry=0){const w=this.W,G=this.G,d=WORKS[k],mine=k==='mine',turn=Math.abs(Math.sin(ry))>.7,hx=mine?.3:k==='wall'?(turn?.3:1.18):.55,hz=mine?.3:k==='wall'?(turn?1.18:.3):.55;if(!d||!w.roomAt(x,z))return'Not here';
    for(let X=x-hx;X<=x+hx+.01;X+=Math.max(.2,hx/2))for(let Z=z-hz;Z<=z+hz+.01;Z+=Math.max(.2,hz/2))if(!w.roomAt(X,Z))return'Not here';
    let bad='';w.near(x,z,Math.max(hx,hz)+.1,c=>{if(c.y1>.5&&c.y0<1.8&&c.x0<x+hx&&c.x1>x-hx&&c.z0<z+hz&&c.z1>z-hz)bad='Something is in the way';});if(bad)return bad;
    for(const b of this.list)if(b.k==='mine'&&Math.hypot(b.x-x,b.z-z)<(mine?1.4:.9))return'Too close to a charge';if(this.ban?.(x,z))return'Keep the doorway clear';
    if(!mine){const p=G.player;if(Math.abs(p.x-x)<hx+.45&&Math.abs(p.z-z)<hz+.45)return'You are standing there';for(const e of G.enemies)if(e.alive&&Math.abs(e.x-x)<hx+e.rad&&Math.abs(e.z-z)<hz+e.rad)return'A robot is in the way';}
    if(d.turret&&this.turrets>=this.max)return`All ${this.max} turrets placed`;if(this.list.filter(b=>b.k===k).length>=(k==='wall'?40:MAX))return'No more of these';return'';}
  get turrets(){return this.list.reduce((n,b)=>n+(WORKS[b.k].turret?1:0),0);}
  place(k,x,z,o={}){const d=WORKS[k],l=o.level||0;if(!o.force&&this.fits(k,x,z,o.ry))return null;const c=priceOf(k,0);if(!o.free){if(this.scrap<c)return null;this.scrap-=c;}
    const y=this.W.ground(x,z,.3,.9);let b;if(k==='mine'){b={k,x,z,y,hp:1,alive:true,arm:o.free?0:.8,id:++id};}
    else{const turn=Math.abs(Math.sin(o.ry||0))>.7;b=this.target({k,x,z,y,hx:k==='wall'?(turn?.28:1.18):.55,hz:k==='wall'?(turn?1.18:.28):.55,h:k==='wall'?1.16:1,hp:d.hp*HPL[l],soft:true,ry:k==='wall'?(turn?HP:0):0});if(o.hp)b.hp=b.max*o.hp;}
    Object.assign(b,{level:l,paid:o.paid??c,yaw:o.yaw??0,pitch:0,cd:rnd(.3),look:rnd(.25),rec:0,up:o.force?1:0,heat:0});this.list.push(b);this.dirty=true;if(!o.quiet){this.G.sound(k==='mine'?'trapSet':'turretPlace',b);this.G.fx.smoke(x,y+.1,z,4,.8,.3);}return b;}
  upgrade(b){const d=WORKS[b.k];if(b.hp<b.max*.98){const c=Math.max(5,Math.round(b.paid*.45*(1-b.hp/b.max)/5)*5);if(this.scrap<c)return this.no('Not enough scrap');this.scrap-=c;b.hp=b.max;this.G.sound('repair',b);this.G.fx.sparks(b.x,1.1,b.z,0,1,0,16,[.5,1,.7],4);return true;}
    if(!d.turret||b.level>=UP-1)return this.no(d.turret?'Fully upgraded':'In good shape');const c=priceOf(b.k,b.level+1);if(this.scrap<c)return this.no('Not enough scrap');this.scrap-=c;b.paid+=c;b.level++;b.max=d.hp*HPL[b.level];b.hp=b.max;this.G.sound('partDone',b);this.G.sound('turretPlace',b,.7);this.G.fx.add(P.RING,b.x,.3,b.z,0,0,0,.5,.4,2.6,1,4,5,1);this.G.fx.sparks(b.x,1.3,b.z,0,1,0,22,[.5,.9,1],5);return true;}
  sell(b){const c=Math.round(b.paid*.75*(b.hp/(b.max||1))/5)*5;this.scrap+=c;if(c){this.pop(b.x,1.4,b.z,'+'+c);this.G.sound('partUndo',b);}if(b.k==='mine')this.list.splice(this.list.indexOf(b),1),b.alive=false;else this.gone(b);return true;}
  no(t){this.why=t;this.whyT=1.4;this.G.sound('empty',null,.7);return false;}
  save(){return this.list.map(b=>({k:b.k,x:b.x,z:b.z,ry:b.ry||0,level:b.level,hp:b.hp/(b.max||1),paid:b.paid}));}
  load(L){for(const b of L||[])this.place(b.k,b.x,b.z,{...b,free:true,quiet:true,force:true});}

  // ---- turrets at work ----
  free(b){b.hack=0;this.G.sound('deflect',b);this.G.say('Turret is ours again');this.G.fx.sparks(b.x,1.4,b.z,0,1,0,20,[.5,.9,1],5);}
  shoot(b,dt){const G=this.G,d=WORKS[b.k],W=this.W,r=d.range*(1+.1*b.level),mad=b.hack>0;b.cd-=dt;b.look-=dt;b.rec=damp(b.rec,0,9,dt);b.up=Math.min(1,b.up+dt*2);if(b.up<1)return;
    if(mad){b.hack-=dt;if(Math.random()<dt*14)G.fx.sparks(b.x,1.5,b.z,0,1,0,3,[1,.2,.3],3);if(b.hack<=0)return this.free(b);}
    const my=b.y+1.36+(b.k==='arc'?.9:.08),from={x:b.x,z:b.z};
    if(b.look<=0){b.look=rnd(.18,.3);let best=null,bd=1e9;if(mad){const p=G.player;if(p.alive&&Math.hypot(p.x-b.x,p.z-b.z)<r&&W.sees(from,my,p,p.y+1.2))best=p;}
      else for(const e of G.enemies){if(!e.alive||e.out||e.drop||e.hack>0||e.com||e.state==='idle')continue;let q=Math.hypot(e.x-b.x,e.z-b.z);if(q>r||q<(d.near||0))continue;if(e.craft&&b.k!=='gun')continue;if(d.blast||d.chain)q-=e.boss?4:0;if(e===b.at)q-=2.5;if(q<bd&&W.sees(from,my,e,e.cy)){bd=q;best=e;}}b.at=best;}
    const e=b.at;if(!e||!e.alive){b.yaw+=Math.sin(G.time*.5+b.id)*dt*.35;b.pitch=damp(b.pitch,0,3,dt);return;}
    const dx=e.x-b.x,dz=e.z-b.z,q=Math.hypot(dx,dz)||1,lead=d.v?q/d.v:0,ax=dx+(e.vx||0)*lead*.8,az=dz+(e.vz||0)*lead*.8,ty=(e.cy??e.y+1.1),want=Math.atan2(ax,az),off=angDiff(want,b.yaw);b.yaw+=clamp(off,-dt*6,dt*6);b.pitch=damp(b.pitch,Math.atan2(ty-my,q),10,dt);
    if(b.cd>0||Math.abs(off)>.16&&!d.chain)return;const k=LV[b.level],s=Math.sin(b.yaw),c=Math.cos(b.yaw);b.cd=d.every*rnd(.9,1.1);b.rec=1;
    const P0=b.k==='arc'?[b.x,my,b.z]:[b.x+s*1.15,my,b.z+c*1.15],l=Math.hypot(ax,ty-my,az),X=ax/l,Y=(ty-my)/l,Z=az/l,hurt=mad?.35:1;
    if(d.chain){const seen=new Set();let a=P0,t=e;for(let i=0;i<d.chain+b.level&&t;i++){seen.add(t);const T=[t.x,t.cy??t.y+1.1,t.z];for(let j=0;j<2;j++)G.fx.bolt(...a,...T);if(t===G.player)t.hurt(14,b.x,b.z);else{t.hurt(d.dmg*k,0,3,0);if(t.alive&&!t.boss)t.zap=Math.max(t.zap,.35+.15*b.level);}a=T;if(mad)break;let n=null,nd=5.5;for(const o of G.enemies)if(o.alive&&!seen.has(o)&&!o.out&&!o.drop){const u=Math.hypot(o.x-t.x,o.z-t.z);if(u<nd){nd=u;n=o;}}t=n;}G.sound('zap',b);G.fx.light(b.x,my,b.z,0x70c0ff,26,.14,9);return;}
    if(b.k==='rail'){const u=new THREE.Vector3(X,Y,Z),w=W.ray(P0[0],my,P0[2],X,Y,Z,r+6);G.fx.streak(P0[0]+X*w.t/2,my+Y*w.t/2,P0[2]+Z*w.t/2,X*w.t,Y*w.t,Z*w.t,.07,3,9,14);for(let i=1;i<w.t;i+=1.2)G.fx.add(P.GLOW,P0[0]+X*i,my+Y*i,P0[2]+Z*i,rnd(-.3,.3),rnd(-.1,.4),rnd(-.3,.3),.45,.12,.02,.8,3,5);
      if(mad)e.hurt(26,b.x,b.z);else for(const o of[...G.enemies])if(o.alive&&!o.out){const vx=o.x-P0[0],vz=o.z-P0[2],t=vx*u.x+vz*u.z;if(t>0&&t<w.t+1&&Math.abs(vx*u.z-vz*u.x)<o.rad+.3)o.hurt(d.dmg*k*(o.boss?.6:1),u.x*40,6,u.z*40);}G.sound('rail',b,.7);G.fx.light(...P0,0x70c0ff,40,.12,10);return;}
    for(let i=0;i<(d.pel||1);i++){const sp=d.spread||.02,A=X+rnd(-sp,sp),B=Y+rnd(-sp,sp)*.7,D=Z+rnd(-sp,sp),n=Math.hypot(A,B,D),sd=b.k==='gun'?(b.sd^=1)?.1:-.1:0;G.shot({x:P0[0]+c*sd,y:my+(d.blast?.15:0),z:P0[2]-s*sd,dx:A/n,dy:B/n,dz:D/n,v:d.v,dmg:d.dmg*k*hurt,mine:!mad,free:true,col:mad?[1,.15,.3]:d.col,len:d.blast?.7:.9,push:d.pel?2.4:1,rocket:d.blast&&d.blast*(1+.12*b.level),home:d.blast&&!mad?e:null,turn:2.2});}
    G.fx.muzzle(P0[0],my,P0[2],X,Y,Z,d.pel?.6:.34,d.col);G.sound(d.blast?'rocket':d.pel?'shotgun':'turretShot',b,d.pel?.6:.5);}

  // ---- the way to the core ----
  spread(){const w=this.W,{nx,nz,nav}=w,F=this.flow,K=this.bk,c=this.core;F.fill(-1);this.dirty=false;this.ft=2.5;if(!c)return;for(const q of K)q.length=0;
    const wall=k=>nav[k]>this.mk[k];const a=Math.floor((c.x-c.hx-1-w.x0)*2),b=Math.ceil((c.x+c.hx+1-w.x0)*2),d=Math.floor((c.z-c.hz-1-w.z0)*2),e=Math.ceil((c.z+c.hz+1-w.z0)*2);let left=0;
    for(let j=d;j<=e;j++)for(let i=a;i<=b;i++){if(i<0||j<0||i>=nx||j>=nz)continue;const k=j*nx+i;if(!wall(k)&&F[k]<0){F[k]=0;K[0].push(k);left++;}}
    for(let n=0;left>0&&n<4000;n++){const q=K[n&31];for(let u=0;u<q.length;u++){const k=q[u];left--;if(F[k]!==n)continue;const x=k%nx;for(let i=0;i<4;i++){if(i===0&&x===0||i===1&&x===nx-1)continue;const m=k+(i===0?-1:i===1?1:i===2?-nx:nx);if(m<0||m>=F.length||wall(m))continue;const v=n+(nav[m]?14:1);if(F[m]<0||F[m]>v){F[m]=v;K[v&31].push(m);left++;}}}q.length=0;}}
  steer(e,o){const w=this.W,{nx,nz,nav}=w,F=this.flow,i=Math.floor((e.x-w.x0)*2),j=Math.floor((e.z-w.z0)*2);let best=1e9,bx=0,bz=0,bk=-1;const wall=k=>nav[k]>this.mk[k];
    for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const a=i+x,b=j+y;if(a<0||b<0||a>=nx||b>=nz)continue;const k=b*nx+a;if(F[k]<0)continue;if(Math.abs(x)>1||Math.abs(y)>1){if(wall((j+Math.sign(y))*nx+i+Math.sign(x)))continue;}const s=F[k]+Math.hypot(x,y)*.3;if(s<best){best=s;bx=x;bz=y;bk=k;}}
    const l=Math.hypot(bx,bz)||1;o.x=bx/l;o.z=bz/l;o.d=bk<0?-1:best;o.in=bk>=0?this.own.get(bk):null;return o;}

  // ---- robots that attack the works ----
  recruit(e,hunt=.3){e.hunter=Math.random()<hunt;e.gt=rnd(.3);e.goal=null;this.foes.push(e);const D=this,G=this.G,O={x:0,z:0,d:0,in:null};
    e.pack=(dt,d,dx,dz)=>{if(e.panic>0||!e.goal)return(e.ord||e.panic>0)&&!(e.stun>0)?G.sq.steer(e,dt,d,O):null;if(e.ord)G.sq.release(e);if(e.t.fly||e.dash>0||e.rev>0)return null;const t=e.t,near=t.melee||t.charge?(t.charge?15:5):Math.max(6,t.far*.8);if(e.los&&d<near)return null;
      D.steer(e,O);if(O.d<0)return null;const w=Math.sin(G.time*3+e.fa)*.25,x=O.x;O.x-=O.z*w;O.z+=x*w;if(O.in?.alive&&Math.hypot(O.in.x-e.x,O.in.z-e.z)<Math.max(O.in.hx,O.in.hz)+e.rad+1)D.aimAt(e,O.in);return O;};return e;}
  aimAt(e,b){if(e.goal?.b===b)return;const D=this;e.goal={b,x:b.x,y:(b.aim??.75)-1.15+b.y,z:b.z,vx:0,vz:0,tilt:0,get alive(){return b.alive;},hurt(d){D.hit(b,d*1.6);}};e.hackT=0;this.face(e);}
  // the near side of it, a hand's width off, so the robot can see what it is shooting at
  face(e){const g=e.goal,b=g.b;g.x=clamp(e.x,b.x-b.hx,b.x+b.hx);g.z=clamp(e.z,b.z-b.hz,b.z+b.hz);const dx=e.x-g.x,dz=e.z-g.z,l=Math.hypot(dx,dz)||1;g.x+=dx/l*.16;g.z+=dz/l*.16;g.vx=g.vz=0;}
  choose(e){const G=this.G,p=G.player,W=this.W,d=Math.hypot(p.x-e.x,p.z-e.z),seen=p.alive&&d<20&&W.sees(e,e.cy,p,p.y+1.2);
    const fight=p.alive&&(e.hunter?seen||d<26&&this.reach(e):seen&&d<(e.t.smash?5:8));if(fight||!this.core?.alive){e.goal=null;return;}
    let b=this.core,bd=Math.hypot(b.x-e.x,b.z-e.z)-b.hx-2;if(!e.boss||bd>8)for(const o of this.list)if(WORKS[o.k].turret&&!(o.hack>0)){const q=Math.hypot(o.x-e.x,o.z-e.z)+(o.mob||0)*1.2;if(q<Math.min(bd,e.boss?7:10)&&W.sees(e,e.cy,{x:o.x,z:o.z},1.35)){b=o;bd=q;}}
    const k=e.goal?.b;if(k&&k!==b&&k.alive&&k.k&&Math.hypot(k.x-e.x,k.z-e.z)<4)return;this.aimAt(e,b);}
  reach(e){const w=this.W,i=Math.floor((e.x-w.x0)*2),j=Math.floor((e.z-w.z0)*2);return w.flow[j*w.nx+i]>=0;}

  // ---- every step ----
  update(dt){const G=this.G;this.t+=dt;this.ft=(this.ft||0)-dt;if(this.dirty&&this.ft<2.2||this.ft<=0)this.spread();
    for(let i=this.foes.length-1;i>=0;i--){const e=this.foes[i];if(!e.alive){this.foes.splice(i,1);if(!e.paidFor){e.paidFor=true;const v=Math.round(({trooper:9,hunter:13,reaper:13,wasp:22,grinder:26,crusher:30,heavy:34}[e.n]||(e.boss?150:10))*this.earn);if(v){this.scrap+=v;this.got=(this.got||0)+v;this.pop(e.x,1.6,e.z,'+'+v);if(v>20)G.sound('scrapGet',e);}}continue;}
      if(e.drop||e.out)continue;if((e.gt-=dt)<=0){e.gt=rnd(.35,.6);this.choose(e);}const g=e.goal;if(g){if(!g.b.alive){e.goal=null;e.gt=0;continue;}this.face(e);
        // hunters know how to turn a turret against you
        if(e.n==='hunter'&&WORKS[g.b.k]?.turret&&!(g.b.hack>0)&&e.los&&Math.hypot(e.x-g.b.x,e.z-g.b.z)<6.5){e.hackT+=dt;if(Math.random()<dt*16)G.fx.bolt(e.x,e.y+1.5,e.z,g.b.x,1.4,g.b.z);if(e.hackT>2.6){g.b.hack=11;g.b.at=null;e.goal=null;G.sound('hack',g.b);G.say('Turret hacked. Shoot it to take it back');}}}}
    for(const b of[...this.list]){if(!b.alive)continue;b.hot=Math.max(0,(b.hot||0)-dt*5);if(b.k==='mine'){if((b.arm-=dt)>0)continue;for(const e of G.enemies)if(e.alive&&!e.t.fly&&!e.drop&&!(e.hack>0)&&Math.hypot(e.x-b.x,e.z-b.z)<e.rad+.75){this.list.splice(this.list.indexOf(b),1);b.alive=false;G.sound('trapGo',b);G.explode(b.x,b.y+.3,b.z,WORKS.mine.blast,WORKS.mine.dmg,undefined,null,false);break;}}
      else{if(WORKS[b.k].turret)this.shoot(b,dt);if(b.hp<b.max*.4&&Math.random()<dt*7)G.fx.smoke(b.x,1.2,b.z,1,.7,.07);}}
    if(this.ui)this.build(dt);}
  present(dt){const n={},G=this.G,put=(k,c)=>{const m=this.mesh(k),i=n[k]=(n[k]??-1)+1;if(i>=m.instanceMatrix.count)return;o3.updateMatrix();m.setMatrixAt(i,o3.matrix);m.setColorAt(i,C1.setRGB(...c));};
    for(const b of this.list){const w=1-.5*(1-b.hp/(b.max||1)),f=w*(1+(b.hot||0)*1.6),c=b.hack>0?[f*2,f*.35,f*.4]:[f,f,f],s=b.up<1?.3+.7*b.up:1;o3.rotation.order='YXZ';o3.scale.setScalar(s);
      if(b.k==='mine'){o3.position.set(b.x,b.y,b.z);o3.rotation.set(0,b.id,0);put('mine',b.arm>0?[.4,.4,.4]:Math.sin(G.time*7+b.id)>.3?[2,2,2]:[1,1,1]);continue;}
      if(b.k==='wall'){o3.position.set(b.x,b.y,b.z);o3.rotation.set(0,b.ry||0,0);put('wall',c);continue;}
      o3.position.set(b.x,b.y,b.z);o3.rotation.set(0,0,0);put('base',c);const q=b.k==='arc'?0:b.rec*.09;o3.position.set(b.x-Math.sin(b.yaw)*q,b.y+1.02*s+.02,b.z-Math.cos(b.yaw)*q);o3.rotation.set(b.k==='arc'?0:-b.pitch,b.yaw+(b.k==='arc'?G.time*.7:0),0);o3.scale.setScalar(s*(1+b.level*.1));put(b.k,c);
      for(let l=0;l<b.level;l++){o3.position.set(b.x,b.y+.24+l*.14,b.z);o3.rotation.set(0,0,0);o3.scale.setScalar(1.25-l*.14);put('pip',[1,1,1]);}}
    for(const k in this.M){const m=this.M[k];m.count=Math.min((n[k]??-1)+1,m.instanceMatrix.count);m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}this.showPops(dt);}

  // ---- the building menu ----
  menu(){if(this.ui)return;const s=document.createElement('style');s.id='wkCss';s.textContent=`#wk{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:7px;font:600 17px/1.15 Rajdhani,sans-serif;color:#efe9dc;text-align:center}
#wk .ln{display:flex;gap:14px;align-items:baseline;background:#070c0ec0;padding:5px 14px}#wk .ln b{font:700 28px/1 Rajdhani,sans-serif;color:#ffb04a;font-variant-numeric:tabular-nums}#wk kbd{font:700 14px Rajdhani,sans-serif;background:#2c3336;padding:1px 7px;border-radius:3px;margin-right:5px}
#wkL{display:flex;gap:4px}#wkL div{width:92px;padding:5px 4px 6px;background:#070c0ec8;border-top:3px solid #ffffff2e;position:relative}#wkL div.sel{border-color:#8fe9ff;background:#123540d8}#wkL div.no{color:#8d8a84}#wkL u{position:absolute;left:5px;top:3px;text-decoration:none;font:700 13px Rajdhani,sans-serif;color:#8fe9ff}#wkL i{display:block;font:700 17px/1 Rajdhani,sans-serif;color:#ffb04a;margin-top:3px}#wkL div.no i{color:#a0644a}#wkL span{display:block;font-size:15px;line-height:1.1;min-height:29px;padding:0 9px;display:grid;place-items:center}#wkH{background:#070c0ec0;padding:4px 12px;min-height:26px}#wkH.bad{color:#ff8a5c}#wk.off #wkL,#wk.off #wkH{display:none}
.wkp{position:absolute;left:0;top:0;font:700 17px Rajdhani,sans-serif;color:#ffb04a}@media(max-height:640px){#wk{zoom:.8}}@media(max-width:1180px){#wk{bottom:118px}}`;
    const e=this.ui=document.createElement('div');e.id='wk';e.className='off';e.innerHTML='<div id="wkH"></div><div id="wkL"></div><div class="ln"><span><kbd>B</kbd><span id="wkB">Build</span></span><span>Scrap <b id="wkS">0</b></span><span id="wkN"></span><span id="wkX" hidden></span></div>';document.head.append(s);$('hud').append(e);this.css=s;this.keys=Object.keys(WORKS).filter(k=>k!=='rail'||this.rail);
    this.cells=this.keys.map((k,i)=>{const d=document.createElement('div');d.innerHTML=`<u>${i+1}</u><span>${WORKS[k].n}</span><i>${WORKS[k].cost}</i>`;$('wkL').append(d);return d;});
    const gm=new THREE.MeshBasicMaterial({color:0x60ffa0,transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending});this.gm=gm;this.ghost={};const R=this.ringM=new THREE.Mesh(new THREE.RingGeometry(.985,1,72).rotateX(-HP),new THREE.MeshBasicMaterial({color:0x8fe9ff,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));R.visible=false;R.renderOrder=5;this.W.scene.add(R);}
  key(c){if(!this.ui)return false;const G=this.G;if(c==='KeyB'){this.show(!this.open);return true;}if(!this.open)return false;const n=/^Digit([1-9])$/.exec(c)?.[1];if(n){if(this.keys[n-1]){this.pick=this.keys[n-1];G.sound('uiMove');}return true;}if(c==='KeyX'){if(this.on)this.sell(this.on);return true;}if(c==='KeyR'){this.turn=!this.turn;return true;}return false;}
  show(v){this.open=v;this.ui.className=v?'':'off';this.G.sound(v?'uiPick':'uiBack');this.G.I.fire=false;this.was=true;if(!v)this.hideGhost();}
  hideGhost(){for(const k in this.ghost)this.ghost[k].visible=false;this.ringM.visible=false;this.on=null;}
  // where the crosshair points on the floor, kept within reach of the player
  spot(){const p=this.G.player,c=this.G.cam.position,a=p.aimPt;let x=a.x,z=a.z;const dy=c.y-a.y;if(a.y>.4&&dy>.05){const k=(c.y-.1)/dy;if(k<12){x=c.x+(a.x-c.x)*k;z=c.z+(a.z-c.z)*k;}}let dx=x-p.x,dz=z-p.z;const l=Math.hypot(dx,dz)||1,q=clamp(l,1.7,9);return{x:Math.round((p.x+dx/l*q)*2)/2,z:Math.round((p.z+dz/l*q)*2)/2};}
  build(dt){const G=this.G,p=G.player,set=(i,t)=>{const e=$(i);if(e&&e.textContent!==t)e.textContent=t;};set('wkS',String(Math.floor(this.scrap)));set('wkN',`Turrets ${this.turrets}/${this.max}`);if(!p.alive&&this.open)this.show(false);set('wkB',this.open?'Back to your guns':'Build');const H=$('wkH');
    if(!this.open)return;p.cd=Math.max(p.cd,.12);const press=G.I.fire&&!this.was;this.was=G.I.fire;const s=this.spot();
    let on=null,od=1.5;for(const b of this.list){const d=Math.hypot(b.x-s.x,b.z-s.z);if(d<od){od=d;on=b;}}this.on=on;const k=on?on.k:this.pick,d=WORKS[k],face=Math.abs(Math.sin(p.yaw))>.7,ry=(face?HP:0)+(this.turn?HP:0);
    this.cells.forEach((c,i)=>{const q=this.keys[i];c.className=(q===this.pick?'sel ':'')+(WORKS[q].cost>this.scrap?'no':'');});
    let txt,bad=false;if(on){const hurt=on.max&&on.hp<on.max*.98,up=d.turret&&on.level<UP-1;txt=on.hack>0?'Hacked. Shoot it to take it back':`${d.n}${d.turret?' level '+(on.level+1):''}. Click to ${hurt?'repair for '+Math.max(5,Math.round(on.paid*.45*(1-on.hp/on.max)/5)*5):up?'upgrade for '+priceOf(k,on.level+1):'do nothing, it is at its best'}. X salvages it`;if(press)this.upgrade(on);}
    else{const why=this.fits(k,s.x,s.z,ry)||(this.scrap<d.cost?'Not enough scrap':'');bad=!!why;txt=why||`${d.n}: ${d.d.toLowerCase()}. Click to place${k==='wall'?', R turns it':''}`;if(press){if(why)this.no(why);else this.place(k,s.x,s.z,{ry,yaw:p.yaw});}}
    if((this.whyT=(this.whyT||0)-dt)>0){txt=this.why;bad=true;}set('wkH',txt);H.className=bad?'bad':'';
    // a see-through copy where it would go
    for(const q in this.ghost)this.ghost[q].visible=false;if(!on){let g=this.ghost[k];if(!g){g=this.ghost[k]=new THREE.Group();const add=(q,y)=>{const m=new THREE.Mesh(this.mesh(q).geometry,this.gm);m.position.y=y;m.userData.keep=true;g.add(m);};if(d.turret){add('base',0);add(k,1.02);}else add(k,0);this.W.scene.add(g);}g.visible=true;g.position.set(s.x,this.W.ground(s.x,s.z,.3,.9)+.02,s.z);g.rotation.y=k==='wall'?ry:p.yaw;}
    this.gm.color.set(bad?0xff4020:0x60ffa0);const r=d.range?d.range*(1+.1*(on?.level||0)):d.blast||0;this.ringM.visible=r>0;if(r){this.ringM.position.set(on?on.x:s.x,.06,on?on.z:s.z);this.ringM.scale.setScalar(r);}}
  pop(x,y,z,t){if(!this.ui||this.pops.length>7)return;const e=document.createElement('div');e.className='wkp';e.textContent=t;$('hud').append(e);this.pops.push({x,y,z,e,t:0});}
  showPops(dt){for(let i=this.pops.length-1;i>=0;i--){const q=this.pops[i];q.t+=dt;if(q.t>1){q.e.remove();this.pops.splice(i,1);continue;}const v=o3.position.set(q.x,q.y+q.t,q.z).project(this.G.cam),on=v.z<1;q.e.style.opacity=on?1-q.t*q.t:0;q.e.style.transform=`translate(${((v.x*.5+.5)*innerWidth).toFixed(0)}px,${((.5-v.y*.5)*innerHeight).toFixed(0)}px)`;}}
  dispose(){for(const q of this.pops)q.e.remove();this.pops=[];this.ui?.remove();this.css?.remove();this.ui=null;this.gm?.dispose();}
}
