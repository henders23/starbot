// Specialists: five robots that ordinary shooting does not solve. Each asks for a different answer, and each belongs to certain missions.
//
//   bulwark     yellow   a robot behind a tower shield. Turns slowly: get behind it and hit the power cell. A kick or a blast opens its guard, a railgun goes through
//   warden      blue     a halo on its back shields up to four robots near it. Nothing gets through to them until it is down
//   marksman    red      a laser that follows you for two seconds, turns white, then one very hard shot. Break its line of sight, or shoot the lens while it charges
//   bombard     orange   a mortar that drops shells where you are heading, over any cover. It cannot fire at anything close, and the shells on its back go off
//   harpooner   green    hooks you and reels you in to its blade. Dive as it fires, or put enough damage into it to snap the cable
//
// ROSTER says which missions have which. A mission with a roster has some of its ordinary robots swapped for them as they arrive (deal, called by
// G.spawn), with a limit on how many of each are alive at once. A mission can also spawn one by name: G.spawn('marksman',x,z,{drop:9}).
// Every kind carries its own colour, a large part no other robot has, and a tag over its head. The tag says how to beat it until you have scrapped two.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick,angDiff} from './util.js';
import {Geo} from './geo.js';
import {KIND as BUILD,SCALE,CAP,MZ,muzzle} from './robots.js';
import {SKIN} from './skins.js';
import {Enemy,TYPE,HS,PART} from './actors.js';
import {NAME} from './hud.js';
import {P} from './fx.js';
const v=new THREE.Vector3(),u=new THREE.Vector3(),o3=new THREE.Object3D(),HP=Math.PI/2,$=i=>document.getElementById(i);

// ---------- who they are ----------
export const ELITE={
  bulwark:{col:'#ffc22e',tip:'Get behind it',why:'Get behind it, or kick it to open its guard.',max:2,d:'M4 3h16v9c0 5-4 8-8 10-4-2-8-5-8-10z'},
  warden:{col:'#55b8ff',tip:'Scrap this one first',why:'It shields the others. Scrap it first.',max:1,d:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12z'},
  marksman:{col:'#ff5a5a',tip:'Break its line of sight',why:'Get behind something solid before the laser turns white.',max:2,d:'M11 1h2v6h-2zM11 17h2v6h-2zM1 11h6v2H1zM17 11h6v2h-6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'},
  bombard:{col:'#ff9a3c',tip:'Get in close',why:'It cannot fire at anything close. Run at it.',max:1,d:'M3 4h18l-9 9zM3 13h18l-9 9z'},
  harpooner:{col:'#6dff7a',tip:'Dive as it fires',why:'Dive as it fires, or shoot it to snap the cable.',max:2,d:'M12 1l6 8h-4v7c0 3 4 2 5-1l2 1c-2 7-11 6-11-1V9H6z'}};
for(const n in ELITE)NAME[n]=n[0].toUpperCase()+n.slice(1);

// which missions have which, in the order you meet them. every: one in this many arrivals. op is where on the map it is played
const two=op=>{const L=['bulwark','warden','marksman','bombard','harpooner'],s=(op.seed||1)+(op.sector||0)*3;return[L[s%5],L[(s+1+(s>>3)%4)%5]];};
const ROSTER={
  capture:op=>op.place==='tin'?{k:['bulwark'],every:9}:op.place==='crown'?{k:['marksman','warden','bulwark','bombard','harpooner'],every:6}:{k:['bulwark','warden'],every:7},
  remix:op=>({k:two(op),every:7}),raid:()=>({k:['bulwark','harpooner'],every:7}),heist:()=>({k:['warden','bulwark'],every:8}),
  gladiator:()=>({k:['harpooner','bulwark'],every:6}),stand:()=>({k:['marksman','bombard'],every:9}),planetfall:()=>({k:['marksman','bombard'],every:8}),
  breakin:()=>({k:['warden'],every:7}),
  survive:()=>({k:['bulwark','warden','marksman','bombard','harpooner'],every:0})}; // the waves ask for them by name, see js/waves.js
const SWAP=/^(trooper|hunter|reaper|heavy|crusher)$/,KEY='sb5_foes';

Object.assign(SCALE,{bulwark:1.42,warden:1.24,marksman:1.26,bombard:1.56,harpooner:1.26});
Object.assign(CAP,{bulwark:8,warden:6,marksman:8,bombard:6,harpooner:8});
Object.assign(TYPE,{
  bulwark:{hp:360,sp:2.1,rad:.8,h:2.8,far:16,near:0,burst:9,gap:.1,dmg:6,cool:[1.5,2.4],wind:.7,spread:.07,v:25,pts:700,col:[1,.7,.15],smash:1},
  warden:{hp:190,sp:3.6,rad:.5,h:2.5,far:24,near:13,burst:2,gap:.35,dmg:9,cool:[2.6,3.8],wind:.6,spread:.04,v:14,pts:600,col:[.3,.7,1.2]},
  marksman:{hp:130,sp:4.2,rad:.45,h:2.5,far:36,near:11,burst:1,gap:.2,dmg:36,cool:[1.5,2.4],wind:1.9,spread:.01,v:60,pts:500,col:[1,.2,.2]},
  bombard:{hp:420,sp:2.4,rad:.9,h:3,far:30,near:0,burst:3,gap:.24,dmg:20,cool:[2.8,4],wind:.75,spread:.05,v:20,pts:800,col:[1,.5,.1],smash:1},
  harpooner:{hp:210,sp:4.8,rad:.5,h:2.45,far:15,near:7,burst:1,gap:.2,dmg:20,cool:[2.8,4.2],wind:.75,spread:.02,v:32,pts:500,col:[.3,1,.4]}});
// the shield is a wall of spheres, so bullets stop on its face and not on the robot
const wall=[];for(const x of[-.5,0,.5])for(const y of[.35,.8,1.25,1.7])if(!(x<0&&y>1.5))wall.push(['shield',x,y-1.02,0,.3,'shield',0]);
Object.assign(HS,{
  bulwark:[...HS.heavy.filter(h=>h[5]!=='gun'),['faR',0,-.5,0,.22,0,.4],['cell',0,0,-.05,.3,'cell',1.6],...wall],
  bombard:[...HS.crusher,['mort',0,.45,0,.26,0,.5],['mort',0,.9,0,.24,0,.5],['rack',0,0,0,.34,'rack',1.3]]});
Object.assign(PART,{bulwark:{cell:{hp:95,j:['cell'],nm:'Power cell'}},bombard:{rack:{hp:85,j:['rack'],nm:'Shells'}}});
Object.assign(MZ,{bulwark:['faR',0,-1.02,0],warden:['halo',0,0,.2],marksman:['gun',0,-1.72,.05],bombard:['mort',0,1.28,0],harpooner:['gun',0,-1.05,0]});

// ---------- how they look ----------
const GM=[.9,.42,0],ST=[.95,.3,0],PT=[.25,.5,0],DK=[.75,.5,0],GL=g=>[0,.5,g],K=0x141517,M=0x3a3d40;
const N=()=>new Geo(1.1),on=(n,extra)=>()=>{const d={p:{},J:{...SKIN[n].J},kind:'biped',rig:SKIN[n].rig,spin:SKIN[n].spin||{},base:n};extra(d.p,d.J,d);return d;};
const spear=(g,y)=>g.cyl(0,y+.3,0,.022,.022,.7,0xb8bcc0,ST,{s:8}).cyl(0,y-.14,0,.075,0,.26,0xd8dcde,ST,{s:4}).box(.07,y+.03,0,.022,.2,.03,0xd8dcde,ST,{rz:-.5,b:.004}).box(-.07,y+.03,0,.022,.2,.03,0xd8dcde,ST,{rz:.5,b:.004}).cyl(0,y+.1,0,.036,.036,.07,0x50ff60,GL(5),{s:8});
Object.assign(BUILD,{
  bulwark:on('heavy',(p,J,d)=>{d.big=1;d.paint=[1.15,.95,.6];const Y=0xc88a10,s=p.shield=N();
    // three slabs, folded back at the sides, cut away on its right so the gun can look over
    const slab=(x,z,ry,w,h,y)=>{s.box(x,y,z,w,h,.085,Y,PT,{b:.025,ry}).box(x,y-h/2+.1,z+.03,w*.98,.13,.09,K,DK,{b:.01,ry}).box(x,y+h/2-.05,z+.02,w*.98,.08,.1,M,GM,{b:.015,ry});for(const q of[-.16,.16])s.box(x+Math.cos(ry)*w*q*1.6,y,z+.05,.05,h*.8,.04,M,GM,{b:.008,ry});};
    slab(0,0,0,.62,1.86,.0);slab(.52,-.11,.4,.5,1.7,-.06);slab(-.52,-.11,-.4,.5,1.24,-.29);
    for(let i=0;i<5;i++)s.box(-.24+i*.12,-.52,.052,.055,.3,.02,K,DK,{rz:.55,b:.003});
    s.box(0,.62,.05,.44,.075,.03,0xffb020,GL(6),{b:.005}).box(.5,.3,-.03,.06,.5,.03,0xffb020,GL(3),{ry:.4,b:.005}).cyl(0,.06,.07,.16,.2,.07,M,GM,{rx:HP,s:18}).cyl(0,.06,.112,.08,.08,.02,0xffb020,GL(2.4),{rx:HP,s:14}).box(0,.1,-.12,.3,.5,.1,K,DK,{b:.02});
    J.shield=['',.02,1.02,.86];
    p.faL=N().cyl(0,-.18,0,.075,.09,.36,M,GM,{s:14}).cyl(0,-.42,0,.05,.05,.3,0xb0b4b8,ST,{s:12}).box(0,-.58,0,.2,.07,.2,K,DK,{b:.02});
    const c=p.cell=N();c.box(0,0,.02,.5,.56,.12,K,DK,{b:.03});for(const q of[-.13,.13])c.cyl(q,0,-.1,.1,.1,.44,0xff7a18,GL(2.2),{s:16}).cyl(q,.24,-.1,.115,.115,.06,M,GM,{s:16}).cyl(q,-.24,-.1,.115,.115,.06,M,GM,{s:16}).ring(q,0,-.1,.106,.014,K,DK,{rx:HP,s:16});
    J.cell=['torso',0,.2,-.48];}),
  warden:on('trooper',(p,J,d)=>{d.paint=[.62,.86,1.5];const h=p.halo=N(),B=0x3aa0ff;
    h.ring(0,0,0,.66,.05,B,GL(4.6),{s:40}).ring(0,0,-.02,.78,.045,M,GM,{s:40}).ring(0,0,0,.3,.03,B,GL(3),{s:26}).ball(0,0,0,.12,0xbfe4ff,GL(5),{s:14,t:10});
    for(let i=0;i<4;i++){const a=i*HP+.785,x=Math.cos(a),y=Math.sin(a);h.box(x*.52,y*.52,-.02,.46,.06,.05,M,GM,{rz:a,b:.012}).box(x*.82,y*.82,0,.16,.2,.12,K,DK,{rz:a,b:.025}).box(x*.87,y*.87,0,.07,.13,.13,B,GL(3.5),{rz:a,b:.01});}
    J.halo=['torso',0,.72,-.34];p.mast=N().box(0,.2,-.24,.3,.5,.16,K,DK,{b:.03}).cyl(0,.52,-.3,.05,.07,.5,M,GM,{s:12}).box(0,.16,-.34,.16,.3,.05,B,GL(2.4),{b:.01});J.mast=['torso',0,0,0];}),
  marksman:on('hunter',(p,J,d)=>{d.two=1;d.paint=[.95,.55,.55];const g=p.gun=N(),R=0xff2a20;
    g.box(0,-.3,.03,.09,.62,.15,0x5a1a18,PT,{b:.018}).box(0,.08,-.02,.07,.28,.13,K,DK,{b:.02}).cyl(0,-1.0,.05,.03,.038,.95,M,GM,{s:14}).box(0,-.86,.0,.045,.56,.05,K,DK,{b:.008}).cyl(0,-1.58,.05,.055,.055,.24,K,DK,{s:14});for(let i=0;i<4;i++)g.box(0,-1.5-i*.05,.05,.12,.02,.05,K,DK,{b:.003});
    for(let i=0;i<4;i++)g.ring(0,-.68-i*.12,.05,.06,.014,0xb08a45,ST,{rx:HP,s:16});
    J.gun=['faR',0,-.04,.06];p.lens=N().cyl(0,-.22,.2,.065,.05,.5,K,DK,{s:18}).cyl(0,-.49,.2,.1,.07,.1,M,GM,{s:18}).cyl(0,-.545,.2,.085,.085,.012,R,GL(6),{s:18}).cyl(0,.06,.2,.05,.06,.07,M,GM,{s:14}).box(0,-.2,.12,.04,.16,.09,M,GM,{b:.006});J.lens=['gun',0,0,0];
    p.mast=N().box(0,.12,-.2,.26,.42,.14,0x5a1a18,PT,{b:.03}).cyl(-.1,.72,-.24,.012,.016,.95,K,DK,{s:6}).ball(-.1,1.2,-.24,.035,R,GL(7),{s:10,t:7}).cyl(.1,.5,-.24,.01,.014,.5,K,DK,{s:6});J.mast=['torso',0,0,0];}),
  bombard:on('crusher',(p,J,d)=>{d.big=1;d.fists=1;d.paint=[1.1,.72,.42];const g=p.mort=N(),O=0xff7a10;
    g.cyl(0,.5,0,.2,.25,1.1,0x6a3a14,PT,{s:24}).cyl(0,1.1,0,.27,.24,.2,M,GM,{s:24}).cyl(0,1.204,0,.19,.19,.01,0x080808,[0,.9,0],{s:20}).ring(0,1.2,0,.23,.035,O,GL(5),{rx:HP,s:24}).cyl(0,-.06,0,.3,.24,.18,K,DK,{s:20});for(const y of[.25,.55,.85])g.ring(0,y,0,.235,.028,K,DK,{rx:HP,s:22});
    for(const q of[-.26,.26])g.cyl(q,.3,.06,.035,.035,.7,0xb0b4b8,ST,{s:10}).box(q,-.06,.04,.1,.16,.16,M,GM,{b:.02});
    J.mort=['torso',0,.42,-.34];const r=p.rack=N();r.box(0,-.02,.1,.66,.42,.08,K,DK,{b:.02}).box(0,-.2,-.02,.7,.06,.3,M,GM,{b:.015});for(const q of[-.22,0,.22])r.cyl(q,.0,-.04,.09,.09,.3,0x54585c,GM,{s:14}).cyl(q,.2,-.04,.02,.09,.14,O,GL(3.4),{s:14}).cyl(q,-.02,-.04,.094,.094,.05,O,GL(2.4),{s:14});J.rack=['torso',0,.02,-.5];}),
  harpooner:on('reaper',(p,J,d)=>{d.blades=1;d.paint=[.62,1.12,.62];const G=0x38e04a,g=p.gun=N();
    p.faR=N().cyl(0,-.16,0,.07,.06,.34,M,GM,{s:14});
    g.box(0,-.4,0,.13,.5,.15,0x24502c,PT,{b:.025}).cyl(0,-.78,0,.075,.09,.36,M,GM,{s:18,open:true}).ring(0,-.96,0,.08,.02,G,GL(4),{rx:HP,s:18}).cyl(.11,-.4,0,.045,.045,.4,K,DK,{s:12});for(const q of[-1,1])g.box(q*.19,-.72,0,.26,.05,.06,0xb0b4b8,ST,{rz:q*.45,b:.01});
    J.gun=['faR',0,-.14,.02];p.spear=spear(N(),-1.02);J.spear=['gun',0,0,0];
    const w=p.drum=N();w.cyl(0,0,0,.24,.24,.34,G,GL(1.3),{rz:HP,s:22});for(const q of[-.19,.19])w.cyl(q,0,0,.34,.34,.05,M,GM,{rz:HP,s:24}).cyl(q*1.16,0,0,.1,.1,.04,G,GL(4),{rz:HP,s:14});for(let i=-3;i<4;i++)w.ring(i*.045,0,0,.25,.018,0x1c3a20,DK,{ry:HP,s:20});
    J.drum=['torso',0,.3,-.4];})});

// ---------- how they fight ----------
const B={x:0,z:0},to=(x,z)=>{B.x=x;B.z=z;return B;};
export class Elite extends Enemy{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.ward=null;}
  // true while it can act at all
  get able(){return this.alive&&!(this.down>0)&&!(this.stun>.05)&&!(this.ice>0)&&!(this.float>0)&&!(this.zap>0)&&!this.com&&!this.held&&!this.out&&!(this.groove>0)&&!this.drop;}
  // hurt the player, and remember who did it for the results screen
  strike(p,d,k=0){const E=this.G.el;E.by=this.n;p.hurt(d,this.x,this.z);E.by=null;if(k){const x=p.x-this.x,z=p.z-this.z,l=Math.hypot(x,z)||1;p.vx+=x/l*k;p.vz+=z/l*k;}}
  gun(dt,d,ok){const t=this.t,G=this.G;if(this.wind>0){if(!ok){this.wind=0;this.cd=.5;return;}this.wind-=dt;this.tele();if(this.wind<=0){this.shots=t.burst;this.sh=0;}}
    else if(this.shots>0){if(!ok){this.shots=0;this.cd=.8;return;}this.sh-=dt;if(this.sh<=0){this.sh=t.gap;this.shots--;this.shoot();if(!this.shots)this.cd=rnd(...t.cool)/G.diff.agg;}}
    else if(this.cd<=0&&this.los&&ok&&d<30&&G.shooters<G.diff.tokens+1){this.wind=t.wind;G.sound('tele',this,.35);}}
  // one slow, heavy blow
  blow(dt,d,p,range,k){if(this.hitT>0){this.hitT-=dt;if(this.hitT<=0&&d<range+.5)this.strike(p,this.t.dmg,k);return true;}if(d<range&&this.bcd<=0){this.swing=1;this.hitT=.28;this.bcd=rnd(1.5,2.3);this.G.sound('swish',this);return true;}return false;}
  // circle between two distances
  ring(d,dx,dz,lo,hi,k=.6){const s=this.str*k;let x=-dz/d*s,z=dx/d*s;if(d<lo){x-=dx/d;z-=dz/d;}else if(d>hi){x+=dx/d;z+=dz/d;}return to(x,z);}
  update(dt){this.bcd=(this.bcd||0)-dt;super.update(dt);if(!this.able||this.disarmed||this.hack>0)this.cease?.();}
  kick(v){this.r.flash=Math.max(this.r.flash,v);}
}
class Bulwark extends Elite{
  constructor(...a){super(...a);this.turn=.95;this.open=0;this.sw=0;this.bash=0;}
  get shut(){return!this.r.hide.shield&&this.open<=0&&!(this.down>0)&&!(this.ice>0)&&!(this.float>0)&&!(this.zap>0)&&!this.com&&!(this.groove>0);}
  pack(dt,d,dx,dz){if(this.hack>0||this.r.hide.shield)return null;if(this.bash>0||this.open>0)return to(0,0);if(this.los&&d<16)return d<2.2?to(0,0):to(dx/d*(this.shots>0?.5:.8),dz/d*(this.shots>0?.5:.8));return null;}
  cease(){this.bash=0;}
  update(dt){this.open-=dt;if(this.alive&&!this.r.hide.shield&&(this.crawl||this.limb?.armL<=0)){this.G.pieces(this,['shield'],0,4,0);this.r.hide.shield=true;this.turn=0;this.G.sound('clank',this,1);}
    super.update(dt);this.sw=damp(this.sw,this.open>0?1:0,this.open>0?14:5,dt);}
  fight(dt,d,dx,dz,p){const off=Math.abs(angDiff(Math.atan2(dx,dz),this.yaw)),G=this.G;
    if(this.r.hide.shield)return this.gun(dt,d,true);
    if(this.bash>0){this.bash-=dt;if(this.bash<=0){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);this.vx+=s*9;this.vz+=c*9;G.sound('dive',this);if(d<3.4&&off<.8){this.strike(p,18,12);G.sound('bonk',this);G.shake(.4);}this.bcd=rnd(1.8,2.6);this.cd=Math.max(this.cd,.6);}return;}
    if(d<2.9&&off<.7&&this.bcd<=0&&this.open<=0){this.bash=.55;this.wind=this.shots=0;G.sound('tele',this,.8);return;}
    if(this.open<=0)this.gun(dt,d,off<.55);}
  guard(k){const G=this.G;if(this.open>0||this.r.hide.shield)return;this.open=k;this.stun=Math.max(this.stun,.7);this.wind=this.shots=this.bash=0;this.kick(1);G.sound('clank',this,1.2);G.fx.add(P.RING,this.x+Math.sin(this.yaw),this.y+1.4,this.z+Math.cos(this.yaw),0,0,0,.3,.3,2.6,5,3.4,.8,1);}
  hurt(d,ix,iy,iz,head,part,m=1){const l=Math.hypot(ix,iz),rail=part==='shield'&&m>=.5;
    // did it come from the front? i is the way the blow travels
    if(this.alive&&this.shut&&l>1&&!rail&&(part==='shield'||!(part&&part.hp!==undefined)&&(ix*Math.sin(this.yaw)+iz*Math.cos(this.yaw))/l<-.25)){this.zone=null;this.alert();const G=this.G;G.blocked=1;
      if(d>=55){this.guard(2.3);this.vx+=ix*.08;this.vz+=iz*.08;G.el.told('guard',this,'Its guard is open');}else if(Math.random()<.4){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);G.fx.sparks(this.x+s*1.25+rnd(-.5,.5)*c,this.y+rnd(.6,2),this.z+c*1.25-rnd(-.5,.5)*s,s,.3,c,4,[1,.8,.3],6);}return;}
    super.hurt(d,ix,iy,iz,head,part==='shield'?undefined:part,rail?1:m);}
  lose(pt,ix,iy,iz){super.lose(pt,ix,iy,iz);if(pt.k==='cell'&&this.alive){const G=this.G;G.explode(this.x,this.y+1.4,this.z,4,110,[1,.7,.2],this,true);G.kill(this,ix,8,iz,'boom');}}
  dress(){const o=this.r.o.shield,k=this.sw,b=this.bash>0?this.bash/.55:0,w=b?Math.sin(Math.min(1,(1-b)*1.3)*HP):0;o.position.set(.02+k*.62,1.02-k*.06,.86-k*.34-w*.26);o.rotation.set(-w*.12,k*1.25,-k*.18);
    const on=this.alive&&this.shut;for(const h of this.hs)if(h.part==='shield')h.r=on?h.o[4]*1.42:0;}
}
class Warden extends Elite{
  constructor(...a){super(...a);this.links=[];this.lt=0;this.hs2=0;}
  // keeps the others between itself and you
  pack(dt,d,dx,dz){if(this.hack>0)return null;if(!this.los)return d<22&&this.links.length?to(0,0):null;return this.ring(d,dx,dz,12,20,.4);}
  cease(){this.links.length=0;}
  fight(dt,d){const G=this.G;if((this.lt-=dt)<0){this.lt=.25;const was=this.links.length;this.links=G.enemies.filter(e=>e!==this&&e.alive&&!e.boss&&!e.craft&&!e.out&&!e.com&&!(e.hack>0)&&!(e instanceof Warden)&&e.state!=='idle'&&!e.drop&&Math.hypot(e.x-this.x,e.z-this.z)<10.5).sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z)).slice(0,4);if(!was&&this.links.length)G.sound('coreOpen',this,.5);}
    for(const e of this.links)if(e.alive){e.ward=this;e.wardT=.35;}
    if(!this.links.length)this.gun(dt,d,true);else this.wind=this.shots=0;}
  shoot(){const G=this.G,m=muzzle(this.r,'R',v),q=this.aim;this.rec=1;G.shot({x:m.x,y:m.y-.6,z:m.z,dx:q.x,dy:q.y,dz:q.z,v:this.t.v,dmg:this.t.dmg,mine:false,col:this.t.col,len:.5,push:2,own:this,home:G.player,turn:.9});G.fx.light(m.x,m.y,m.z,0x50b0ff,14,.1,8);G.sound('eshot',this);}
  dress(dt){this.st.reach=!this.crawl&&this.links.length>0;this.hs2+=dt*(this.links.length?2.6:.7);this.r.o.halo.rotation.z=this.hs2;}
}
class Marksman extends Elite{
  constructor(...a){super(...a);this.ch=0;this.s=new THREE.Vector3();this.cd=rnd(.8,1.8);}
  pack(dt,d,dx,dz){if(this.hack>0||!this.los&&!(this.ch>0))return null;if(this.ch>0)return to(0,0);return this.ring(d,dx,dz,11,30,1);}
  cease(){this.ch=0;}
  fight(dt,d,dx,dz,p){const G=this.G,W=G.world,T=this.t.wind;
    if(!(this.ch>0)){if(this.cd<=0&&this.los&&d<44){this.ch=T;this.lost=0;this.s.set(p.x,p.y+1.1,p.z);G.sound('tele',this,.8);}return;}
    const lock=this.ch<.42;if(!lock){if(this.los)this.lost=0;else if((this.lost+=dt)>.7){this.ch=0;this.cd=rnd(.5,1);return;}}
    if(!lock&&this.los){v.set(p.x+(p.vx||0)*.1,p.y+(p.tilt>.5?.4:1.15),p.z+(p.vz||0)*.1);this.s.lerp(v,1-Math.exp(-7*dt));}
    const was=this.ch;this.ch-=dt;if(was>=.42&&this.ch<.42)G.sound('lockGo',this,.7);
    const m=muzzle(this.r,'R',u);v.copy(this.s).sub(m).normalize();this.aim.copy(v);const h=W.ray(m.x,m.y,m.z,v.x,v.y,v.z,70,c=>c.prop&&c.prop.def.glass),L=h.t,x=m.x+v.x*L/2,y=m.y+v.y*L/2,z=m.z+v.z*L/2,k=1-this.ch/T,X=v.x,Y=v.y,Z=v.z;
    G.fx.streak(x,y,z,X*L,Y*L,Z*L,lock?.05:.016+k*.014,...(lock?[14,13,12]:[7+k*6,.5,.4]),1);G.fx.add(P.GLOW,m.x+X*L,m.y+Y*L,m.z+Z*L,0,0,0,.05,.16,.14,9,lock?8:1,lock?7:1);if(lock)G.fx.add(P.GLOW,m.x,m.y,m.z,0,0,0,.05,.5,.4,9,7,6);
    if(this.ch<=0){this.ch=0;this.cd=rnd(...this.t.cool)/G.diff.agg;this.str=pick([-1,1]);this.strT=1.6;this.rec=1;
      const e=G.segHit({t:{},x:p.x,z:p.z,y:p.y,h:p.tilt>.5?.8:1.95,rad:p.tilt>.5?.5:.42},{x:m.x,y:m.y,z:m.z,dx:X,dy:Y,dz:Z},L);if(e&&p===G.player)this.strike(p,this.t.dmg,6);else if(e)p.hurt(this.t.dmg);else if(h.c?.prop)W.hurt(h.c.prop,90,X*12,2,Z*12);
      G.fx.streak(x,y,z,X*L,Y*L,Z*L,.16,14,7,5,1);for(let i=0;i<8;i++){const q=rnd(L);G.fx.add(P.GLOW,m.x+X*q,m.y+Y*q,m.z+Z*q,0,.3,0,rnd(.2,.45),.12,.02,8,2,1.4);}G.fx.muzzle(m.x,m.y,m.z,X,Y,Z,.9,[1,.6,.5]);G.fx.light(m.x,m.y,m.z,0xff5040,40,.1,12);G.fx.sparks(m.x+X*L,m.y+Y*L,m.z+Z*L,-X,.4,-Z,14,[1,.5,.3],8);G.sound('rail',this,1);G.shake(.12);}}
  // a shot into the lens, or anything that staggers it, while it charges blows up in its face
  hurt(d,ix,iy,iz,head,part,m){const hot=this.ch>0&&this.ch<1.6;super.hurt(d,ix,iy,iz,head,part,m);if(hot&&this.alive&&(head||this.stun>.05)){this.ch=0;this.cd=rnd(1.6,2.4);const G=this.G,q=muzzle(this.r,'R',v);G.fx.blast(q.x,q.y,q.z,.9,[1,.4,.3]);G.sound('zap',this,.8);this.stun=Math.max(this.stun,.8);super.hurt(45,0,2,0);}}
  dress(){const c=this.ch>0;(this.r.hot??={}).lens=c?1+2*(1-this.ch/this.t.wind):.6;}
}
class Bombard extends Elite{
  constructor(...a){super(...a);this.q=0;this.cd=rnd(1,2.2);}
  pack(dt,d,dx,dz){if(this.hack>0)return null;if(this.wind>0||this.q>0)return to(0,0);if(d<7.5)return this.los?to(dx/d,dz/d):null;if(!this.los)return d>26?null:to(0,0);return this.ring(d,dx,dz,0,20,.5);}
  cease(){this.wind=this.q=0;}
  fight(dt,d,dx,dz,p){const G=this.G,W=G.world,t=this.t;if(this.blow(dt,d,p,3.1,10))return;
    if(this.q>0){if((this.sh-=dt)<=0){this.sh=t.gap;this.lob(p,t.burst-this.q);this.q--;if(!this.q)this.cd=rnd(...t.cool)/G.diff.agg;}return;}
    if(this.wind>0){this.wind-=dt;const m=muzzle(this.r,'R',v);G.fx.add(P.GLOW,m.x,m.y,m.z,0,.5,0,.07,.3+(t.wind-this.wind)*.8,.2,9,3.6,.6);if(this.wind<=0){this.q=t.burst;this.sh=0;}return;}
    if(this.cd<=0&&d>7.5&&d<34&&(this.los||W.roomAt(this.x,this.z)===W.roomAt(p.x,p.z))){this.wind=t.wind;G.sound('tele',this,.9);}}
  // the first goes where you are heading, the others round it
  lob(p,i){const G=this.G,m=muzzle(this.r,'R',v),T=1.35+i*.08,a=rnd(6.28),r=i?rnd(2.2,3.8):0;G.el.shell({x:m.x,y:m.y,z:m.z,tx:p.x+(p.vx||0)*.7+Math.cos(a)*r,tz:p.z+(p.vz||0)*.7+Math.sin(a)*r,ty:p.y||0,T,own:this});this.rec=1;this.stq=.01;G.sound('rocket',this,.8);G.fx.muzzle(m.x,m.y,m.z,0,1,0,1,[1,.6,.25]);G.fx.smoke(m.x,m.y,m.z,4,.9,.2);G.shake(.12,this);}
  lose(pt,ix,iy,iz){super.lose(pt,ix,iy,iz);if(pt.k==='rack'&&this.alive){const G=this.G;for(let i=0;i<3;i++)G.dly.push({t:i*.12,f:()=>G.explode(this.x+rnd(-1,1),this.y+1.2,this.z+rnd(-1,1),4.2,120,undefined,null,true)});G.kill(this,ix,8,iz,'boom');}}
  dress(dt){this.stq=0;const o=this.r.o.mort;o.rotation.x=.16+this.rec*.1;o.position.y=.42-this.rec*.16;(this.r.hot??={}).mort=this.wind>0?1.8:1;}
}
class Harpooner extends Elite{
  constructor(...a){super(...a);this.hk=null;this.cd=rnd(1,2.4);}
  pack(dt,d,dx,dz){if(this.hack>0)return null;if(this.hk||this.wind>0)return to(0,0);return this.los?this.ring(d,dx,dz,6.5,14,.8):null;}
  cease(){if(this.hk){if(this.hk.on)this.snap();else this.hk=null;this.cd=Math.max(this.cd,2);}this.wind=0;}
  snap(){const h=this.hk,G=this.G,p=G.player;this.hk=null;this.cd=rnd(...this.t.cool);if(h?.on){const m=muzzle(this.r,'R',v);for(let i=0;i<7;i++){const k=i/6;G.fx.sparks(m.x+(p.x-m.x)*k,m.y+(p.y+1.1-m.y)*k,m.z+(p.z-m.z)*k,0,.4,0,4,[.5,1,.5],5);}G.sound('limbOff',this,.9);}}
  hurt(d,...a){super.hurt(d,...a);const h=this.hk;if(h?.on&&this.alive&&!(this.wardT>0)&&(h.took+=d)>95){this.snap();this.stun=Math.max(this.stun,.9);this.G.ui.note('Cable snapped');}}
  fight(dt,d,dx,dz,p){const G=this.G,W=G.world,t=this.t,h=this.hk;
    if(h){const m=muzzle(this.r,'R',u);
      if(!h.on){const s=t.v*dt,q=W.ray(h.x,h.y,h.z,h.dx,h.dy,h.dz,s);const e=!p.dive&&G.segHit({t:{},x:p.x,z:p.z,y:p.y,h:p.tilt>.5?.8:1.95,rad:.5},h,q.t);h.x+=h.dx*q.t;h.y+=h.dy*q.t;h.z+=h.dz*q.t;h.L+=q.t;
        if(e&&p===G.player&&p.alive&&!p.held&&!(p.inv>0)){h.on=true;h.t=0;h.took=0;h.stuck=0;this.strike(p,7);G.sound('throwGrab',this,1);G.shake(.5);G.el.told('hook',this,'Hooked. Shoot it, or kick it when you get there');}
        else if(q.c||h.L>24){if(q.c?.prop)W.hurt(q.c.prop,60,h.dx*8,2,h.dz*8);G.fx.sparks(h.x,h.y,h.z,-h.dx,.3,-h.dz,12,[.7,1,.6],6);G.sound('clank',this,.7);this.hk=null;this.cd=rnd(...t.cool);return;}}
      else{h.t+=dt;h.x=p.x;h.y=p.y+1.1;h.z=p.z;if(!p.alive||p.inv>1||G.edge.on||h.t>2.6||h.stuck>.45){this.snap();return;}
        if(d<2.5){this.hk=null;this.cd=rnd(...t.cool);this.swing=1;this.hitT=.3;this.bcd=1.4;G.sound('swish',this);return;}
        const ox=p.x,oz=p.z,k=Math.min(d-2.2,9.5*dt);p.x-=dx/d*k;p.z-=dz/d*k;W.push(p,p.rad,1.8,.66);h.stuck=Math.hypot(p.x-ox,p.z-oz)<k*.35?h.stuck+dt:0;if(Math.random()<dt*40)G.fx.sparks(p.x,p.y+.06,p.z,-dx/d,.3,-dz/d,2,[.7,1,.5],5);}
      // the cable, with a little slack in it
      const X=h.x-m.x,Y=h.y-m.y,Z=h.z-m.z,sag=h.on?0:.25;let a=0;for(let i=1;i<=4;i++){const b=i/4,s=q=>-sag*Math.sin(q*Math.PI),c=(a+b)/2;G.fx.streak(m.x+X*c,m.y+Y*c+s(c),m.z+Z*c,X/4*1.15,Y/4*1.15+(s(b)-s(a)),Z/4*1.15,h.on?.075:.05,1.2,h.on?8:4.5,1.6,1);a=b;}return;}
    if(this.wind>0){this.wind-=dt;const m=muzzle(this.r,'R',v),L=Math.min(18,d);G.fx.add(P.GLOW,m.x,m.y,m.z,0,0,0,.06,.7-this.wind*.5,.3,1.5,9,2);G.fx.streak(m.x+this.aim.x*L/2,m.y+this.aim.y*L/2,m.z+this.aim.z*L/2,this.aim.x*L,this.aim.y*L,this.aim.z*L,.02,.5,4,.8,.8);
      if(this.wind<=0){const q=this.aim;this.hk={x:m.x,y:m.y,z:m.z,dx:q.x,dy:q.y,dz:q.z,L:0,on:false};this.rec=1;G.sound('rocket',this,.6);G.fx.muzzle(m.x,m.y,m.z,q.x,q.y,q.z,.6,[.5,1,.4]);}return;}
    if(this.blow(dt,d,p,2.6,5))return;
    if(this.cd<=0&&this.los&&d>4.5&&d<19&&!p.held&&!G.el.hooked){this.wind=t.wind;G.sound('tele',this,.8);}}
  dress(dt){const r=this.r;r.hide.spear=!!this.hk||!!r.hide.gun;r.o.drum.rotation.x+=dt*(this.hk?(this.hk.on?-14:20):.3);}
}
const CLS={bulwark:Bulwark,warden:Warden,marksman:Marksman,bombard:Bombard,harpooner:Harpooner};

// ---------- one of these for every level ----------
const CSS=`.elt{position:absolute;left:0;top:0;display:flex;align-items:center;gap:6px;white-space:nowrap;font:700 20px/1 Rajdhani,sans-serif;color:var(--c);text-shadow:0 0 4px #000,0 1px 8px #000;will-change:transform}.elt[hidden]{display:none}.elt svg{width:22px;height:22px;fill:var(--c);stroke:#000;stroke-width:1.6;paint-order:stroke;flex:none}
.elt small{display:block;font:500 12px/1.4 "IBM Plex Mono",monospace;color:#fff}.elt.q span{display:none}#elT{margin:0;font:600 22px/1.25 Rajdhani,sans-serif;color:#fff;text-align:center}#elT[hidden]{display:none}#elT b{color:var(--c)}`;
let dom=null,known=null;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(known));}catch{}};
export class Elites{
  constructor(G){this.G=G;Object.assign(G.cls,CLS);this.R=ROSTER[G.mode]?.(G.op||{})||null;this.n=0;this.at=0;this.shells=[];this.by=null;this.note=null;
    if(!known)try{known=JSON.parse(localStorage.getItem(KEY));}catch{}if(!known||typeof known!=='object')known={};
    if(!dom){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);dom={tags:[],line:document.createElement('p')};dom.line.id='elT';dom.line.hidden=true;($('foeT')||$('overT')).after(dom.line);
      for(let i=0;i<5;i++){const d=document.createElement('div');d.className='elt';d.hidden=true;d.innerHTML='<svg viewBox="0 0 24 24"><path/></svg><span><b></b><small></small></span>';$('marks').after(d);dom.tags.push({d,path:d.querySelector('path'),b:d.querySelector('b'),s:d.querySelector('small'),k:''});}}
    for(const t of dom.tags)t.d.hidden=true;dom.line.hidden=true;
    // built while the level loads, so nobody's arrival makes the game stutter
    if(this.R)for(const k of this.R.k)G.bots.kind(k);this.grp=new THREE.Group();G.scene.add(this.grp);}
  // swaps a robot that is about to arrive for a specialist, if it is time for one
  deal(n,o){const R=this.R;if(!R||!R.every||this.G.space.on||o.idle||o.plain||!SWAP.test(n))return n;if(++this.n<R.every)return n;const hard=(this.G.op.threat||3)>3;let live=0;const c={};for(const e of this.G.enemies)if(e.alive&&ELITE[e.n]){live++;c[e.n]=(c[e.n]||0)+1;}if(live>=(hard?4:3))return n;
    for(let i=0;i<R.k.length;i++){const k=R.k[(this.at+i)%R.k.length];if((c[k]||0)>=(hard?ELITE[k].max:Math.ceil(ELITE[k].max/2)))continue;this.at=(this.at+i+1)%R.k.length;this.n=0;return k;}return n;}
  get hooked(){return this.G.enemies.some(e=>e.hk&&e.alive);}
  // something worth saying the first three times it happens
  told(k,e,t){const q='_'+k;if((known[q]||0)>2||this.saidT>this.G.time)return;known[q]=(known[q]||0)+1;this.saidT=this.G.time+4;save();this.G.say(t);}
  kill(e){if(ELITE[e.n]){known[e.n]=(known[e.n]||0)+1;save();}if(e.n==='warden'&&e.links){const G=this.G;for(const q of e.links)if(q.ward===e&&q.alive){q.wardT=0;q.stun=Math.max(q.stun,.9);G.fx.burst(q.x,q.cy,q.z,1.1,[.3,.7,1]);}if(e.links.length){G.sound('glass',e,1.3);G.ui.note('Shields down');}e.links=[];}}
  // the shield took it
  block(e,ix,iz){const G=this.G;G.blocked=1;e.wardF=1;if(Math.random()<.5){const l=Math.hypot(ix,iz)||1;G.fx.sparks(e.x-ix/l*e.rad*1.5,e.cy+rnd(-.4,.6),e.z-iz/l*e.rad*1.5,-ix/l,.3,-iz/l,3,[.4,.8,1],5);}}
  lost(){let n=this.by;if(!n&&!this.G.story?.foe?.alive&&this.G.enemies.some(e=>e.n==='warden'&&e.alive&&e.links?.length))n='warden';this.note=n;}
  show(){const n=this.note,L=dom.line;L.hidden=!n||this.G.state==='won'||this.G.won;if(!n)return;L.style.setProperty('--c',ELITE[n].col);const b=document.createElement('b');b.textContent=NAME[n]+'. ';L.replaceChildren(b,ELITE[n].why);for(const t of dom.tags)t.d.hidden=true;}
  shell(s){s.x0=s.x;s.y0=s.y;s.z0=s.z;s.t=0;const W=this.G.world,r=W.roomAt(s.tx,s.tz);if(!r){s.tx=this.G.player.x;s.tz=this.G.player.z;}s.ty=W.ground(s.tx,s.tz,.2,s.ty+.5);s.H=clamp((r?.h||12)-1-Math.max(s.y0,s.ty),.4,6);this.shells.push(s);}
  update(dt){const G=this.G,fx=G.fx;G.blocked=0;
    for(let i=this.shells.length-1;i>=0;i--){const s=this.shells[i],k=Math.min(1,(s.t+=dt)/s.T),px=s.x,py=s.y,pz=s.z;s.x=s.x0+(s.tx-s.x0)*k;s.z=s.z0+(s.tz-s.z0)*k;s.y=s.y0+(s.ty-s.y0)*k+s.H*4*k*(1-k);s.vx=s.x-px;s.vy=s.y-py;s.vz=s.z-pz;
      // the mark on the floor: a fixed edge, and a ring that closes on the middle as the shell comes down
      const y=s.ty+.09;fx.add(P.RING,s.tx,y,s.tz,0,0,0,.05,3.1,3.1,1.5,.22,.03,.9);fx.add(P.RING,s.tx,y,s.tz,0,0,0,.05,3.1*(1-k)+.25,3.1*(1-k)+.2,1.5,.6,.08,.8);fx.add(P.GLOW,s.tx,y+.05,s.tz,0,0,0,.05,.35+k*.4,.3,2.4,.6,.1,.8);
      if(Math.random()<dt*60)fx.add(P.SMOKE,s.x,s.y,s.z,0,0,0,.6,.14,.4,.2,.2,.2,.4);fx.add(P.GLOW,s.x,s.y,s.z,0,0,0,.05,.45,.4,8,3,.6);
      if(k>=1){this.shells.splice(i,1);this.by='bombard';G.explode(s.tx,s.ty+.3,s.tz,3.1,62,undefined,s.own);this.by=null;}}
    for(const e of G.enemies){if(e.wardT>0)e.wardT-=dt;if(e.wardF>0)e.wardF=Math.max(0,e.wardF-dt*5);}}
  // shells, hooks, shield bubbles and the lines that feed them, placed just before the picture is drawn
  present(dt){const G=this.G;let nb=0,ns=0,nh=0;const im=(k,g,m,c)=>{if(this[k])return this[k];const q=this[k]=new THREE.InstancedMesh(g(),m(),c);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.frustumCulled=false;this.grp.add(q);return q;};
    for(const e of G.enemies){if(e.wardT>0&&e.alive&&nb<12){const q=im('bub',()=>new THREE.IcosahedronGeometry(1,3),bubble,12);q.material.uniforms.t.value=G.time;const h=e.low?.9:e.h*.62;o3.position.set(e.x,e.y+(e.low?.5:e.h*.5),e.z);o3.rotation.set(0,0,0);const s=1+(e.wardF||0)*.06;o3.scale.set((e.rad+.55)*s,h*s,(e.rad+.55)*s);o3.updateMatrix();q.setMatrixAt(nb++,o3.matrix);}
      if(e.n==='warden'&&e.alive&&e.links&&dt>0)for(const q of e.links){if(!q.alive)continue;const m=muzzle(e.r,'R',v),X=q.x-m.x,Y=q.y+q.h*1.05-m.y,Z=q.z-m.z;let a=0;for(let i=1;i<=4;i++){const b=i/4,c=(a+b)/2,s=k=>Math.sin(k*Math.PI)*.7;G.fx.streak(m.x+X*c,m.y+Y*c+s(c),m.z+Z*c,X/4*1.12,Y/4*1.12+s(b)-s(a),Z/4*1.12,.045+.02*Math.sin(G.time*18+i*2),.6,2.6,6.5,.9);a=b;}}
      if(e.hk&&e.alive&&nh<4){const h=e.hk,q=im('hok',()=>spear(N(),-.1).build(),()=>G.bots.mat,4);if(h.on)u.set(h.x-e.x,0,h.z-e.z).normalize();else u.set(h.dx,h.dy,h.dz);o3.position.set(h.x-u.x*.35,h.y-u.y*.35,h.z-u.z*.35);o3.quaternion.setFromUnitVectors(v.set(0,-1,0),u);o3.scale.setScalar(1.35);o3.updateMatrix();q.setMatrixAt(nh++,o3.matrix);}}
    for(const s of this.shells)if(ns<16){const q=im('shl',()=>N().cyl(0,0,0,.13,.13,.42,0x54585c,GM,{s:14}).cyl(0,.3,0,.02,.13,.2,0xff7a10,GL(3),{s:14}).box(0,-.24,0,.36,.12,.03,K,DK,{b:.004}).box(0,-.24,0,.03,.12,.36,K,DK,{b:.004}).build(),()=>G.bots.mat,16);o3.position.set(s.x,s.y,s.z);u.set(s.vx||0,s.vy||1,s.vz||0);if(u.lengthSq()<1e-8)u.set(0,1,0);o3.quaternion.setFromUnitVectors(v.set(0,1,0),u.normalize());o3.scale.setScalar(1.3);o3.updateMatrix();q.setMatrixAt(ns++,o3.matrix);}
    for(const[k,n]of[['bub',nb],['hok',nh],['shl',ns]]){const q=this[k];if(!q)continue;q.count=n;q.visible=n>0;if(n)q.instanceMatrix.needsUpdate=true;}}
  // the tags
  draw(){const G=this.G,T=dom.tags;let n=0,tip=null,td=1e9;const P0=G.player;for(const e of G.enemies)if(ELITE[e.n]&&e.alive&&e.state!=='idle'&&!e.drop&&!((known[e.n]||0)>1)&&(e.los||e.n==='warden'||e.ch>0)){const d=Math.hypot(e.x-P0.x,e.z-P0.z)-(e===this.tip?4:0);if(d<td){td=d;tip=e;}}this.tip=tip;if(G.state==='play'&&!G.cin&&!G.ui.off&&!(G.finalT>0)){const c=G.cam;for(const e of G.enemies){const E=ELITE[e.n];if(!E||!e.alive||e.drop||e.state==='idle'||n>=T.length)continue;const d=Math.hypot(e.x-c.position.x,e.z-c.position.z);if(d>38||!e.los&&e.n!=='warden'&&!(e.ch>0))continue;
        const top=e.low?1.3:e.n==='warden'||e.n==='bombard'?e.h*1.38:e.h*1.14;v.set(e.x,e.y+top+.15,e.z).project(c);if(!(v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1))continue;const t=T[n++],q=e!==tip,key=e.n+q;
        if(t.k!==key){t.k=key;t.path.setAttribute('d',E.d);t.b.textContent=NAME[e.n];t.s.textContent=E.tip;t.d.style.setProperty('--c',E.col);t.d.classList.toggle('q',q);}t.d.hidden=false;t.d.style.transform=`translate(${((v.x*.5+.5)*innerWidth).toFixed(1)}px,${((.5-v.y*.5)*innerHeight).toFixed(1)}px) translate(-${q?50:0}%,-100%)${q?'':' translateX(-11px)'} scale(${clamp(1.25-d*.012,.75,1.1).toFixed(2)})`;}}
    for(;n<T.length;n++)T[n].d.hidden=true;}
  dispose(){this.G.scene.remove(this.grp);for(const q of this.grp.children){q.geometry.dispose();if(q.material!==this.G.bots.mat)q.material.dispose();q.dispose();}for(const t of dom.tags)t.d.hidden=true;}
}
const bubble=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0}},
  vertexShader:'varying vec3 n,e,p;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=position;n=normalize(mat3(instanceMatrix)*position);e=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'varying vec3 n,e,p;uniform float t;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));f=f*f*f;float b=smoothstep(.9,1.,sin(p.y*16.-t*5.));gl_FragColor=vec4(vec3(.16,.62,1.7)*(f*1.9+.05+b*.16),1.);}'});
