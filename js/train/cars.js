// The train: nine cargo cars and an engine, each a room whose floor is the roof of the car. Roofs are at y=0 and there is nothing beside them.
//   w.train.cut(i)     uncouples car i and everything behind it: it falls back, leaves the rail and blows up
//   w.train.drop(n)    takes cars 0 to n-1 away without a show, for a checkpoint
//   w.train.deck(x,z)  height of the roof there, or null for a long way down
import * as THREE from '../../vendor/three.module.min.js';
import {World} from '../world.js';
import {Geo} from '../geo.js';
import {U} from '../gfx.js';
import {clamp,damp,rnd,pick,seeded,lerp} from '../util.js';
import {P} from '../fx.js';
import {kit} from '../levels.js';
import '../places/parts.js';
import {wake} from '../places/join.js';
import {Track,SUN,SUNC} from './track.js';
export const PITCH=30,LEN=26,CARS=9,NOSE=314,HALF=6,DROP=-60;
export const NAMES=['Tail car','Container car','Fuel car','Robot transport','Ore car','Scrap car','Gun car','Loose freight','Power car','Engine'];
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],X=i=>i*PITCH;
const BODY=[0x6a4a34,0x4b5a60,0x7c6a34,0x4a5048,0x5e4438,0x59564e,0x4c4f44,0x6b5236,0x3f5158,0x5a2a22];

// the side you would see from the rail: ribs, lit ports, pipes, and the shoes that hold it there
function body(g,x0,len,i,S){const c=BODY[i],cx=x0+len/2,z=HALF;
  g.box(cx,-.16,0,len,.3,12,0x2f3235,DK,{b:.06}).box(cx,-2.3,0,len-.5,3.9,10.9,c,MT,{b:.12}).box(cx,-4.55,0,len-2,.8,8,0x25282a,DK,{b:.1});
  for(const s of[-1,1]){g.box(cx,-.1,s*(z-.1),len,.36,.24,0x8a6420,MT,{b:.04}).box(cx,-1,s*5.55,len-.6,.16,.2,0x26292b,DK).box(cx,-3.9,s*5.55,len-.6,.5,.34,0x3a3d3f,MT,{b:.05}).cyl(cx,-3.3,s*5.62,.1,.1,len-2,0x8c8f8c,MT,{rz:HP,s:8});
    for(let k=0;k<=len/2;k++){const x=x0+.3+k*(len-.6)/(len/2|0);if(k%2===0)g.box(x,-2.3,s*5.58,.3,3.7,.34,k%4?c:0x2b2e30,MT,{b:.05});}
    for(let k=0;k<len/4-1;k++){const x=x0+3+k*4,q=S();if(q<.62)g.box(x,-2.2,s*5.5,2.3,1,.1,0xffc98a,GL(q<.3?1.7:.7)).box(x,-2.2,s*5.56,2.5,.1,.1,0x26292b,DK);else g.box(x,-2.2,s*5.52,2.5,1.5,.16,0x2f3336,DK,{b:.04});}
    for(let k=0;k<4;k++){const x=x0+len*(k+.5)/4;g.box(x,-5.5,s*3.4,2.6,1.1,1.7,0x3b3f42,MT,{b:.1}).box(x,-6.1,s*3.4,2.3,.12,1.2,0x8ad8ff,GL(3));}
    for(let x=x0+1.5;x<x0+len;x+=4.6)g.box(x,.05,s*(z-.16),.34,.12,.14,s>0?0xff5a24:0xffb050,GL(5));}
  for(const e of[x0+.2,x0+len-.2])g.box(e,-2.2,0,.4,4,11,0x2b2e31,DK,{b:.06}).box(e,-1.2,0,.5,1.2,2.6,0x8a6420,MT,{b:.05});}
function deck(f,x0,len,i,S){const cx=x0+len/2;f.add(new THREE.PlaneGeometry(len,12),cx,0,0,[0x5b5c5a,0x565a5c,0x625c4e,0x50555a,0x5f574f,0x5c5850,0x565a50,0x615a4e,0x4d575c,0x5a5250][i],[.3,.62,0],-HP);
  for(let x=x0+2;x<x0+len;x+=4)f.box(x,.006,0,.1,.02,11.6,0x26292b,DK,{b:.002});for(const s of[-1,1]){f.box(cx,.012,s*4.9,len-.4,.014,.1,0x26292b,DK,{b:.002});for(let k=0;k<len/1.3;k++)f.box(x0+.6+k*1.3,.014,s*5.45,.5,.016,.6,0xa87a1c,[.2,.6,0],{b:.002,ry:s*.7});}
  for(let k=0;k<5;k++)f.box(x0+rnd(2,len-2),.01,rnd(-4,4),rnd(.8,1.6),.02,rnd(.8,1.6),0x3a3d3f,DK,{b:.004});}

export function trainMap(w){const S=seeded(31),G=w.game;
  w.size(-4,-16,328,32);wake(w);
  const R=[];for(let i=0;i<CARS;i++)R.push(w.room(NAMES[i],X(i),-HALF,LEN,12,60,'cargo'));R.push(w.room('Engine',X(9),-HALF,44,12,60,'cargo'));
  const C=[];for(let i=0;i<CARS;i++)C.push(w.room('Coupling',X(i)+LEN,-2,4,4,60,'cargo'));
  w.areas=R;w.shell=()=>{};w.begin();
  R.forEach((r,i)=>{body(r.g,r.x,r.w,i,S);deck(r.f,r.x,r.w,i,S);});
  C.forEach((r,i)=>{const g=r.g,x=r.x+2;g.box(x,-.12,0,4.2,.22,3.9,0x3a3e41,DK,{b:.04}).cyl(x,-1.2,0,.42,.42,4.4,0x8c8f8c,CH,{rz:HP,s:14}).box(x,-1.2,0,1.3,1.5,1.7,0x33373a,MT,{b:.12});for(const s of[-1,1])g.box(x,-.5,s*2.6,1.1,.5,1.6,0x2f3336,DK,{b:.06}).cyl(x,-.9,s*1.5,.12,.12,4.6,0x7a2a1c,MT,{rz:HP,s:8}).box(x,0,s*1.95,4,.1,.1,0xa87a1c,MT);r.f.add(new THREE.PlaneGeometry(4,4),x,.002,0,0x4a4e50,[.5,.5,0],-HP);for(let k=0;k<7;k++)r.f.box(r.x+.4+k*.55,.01,0,.1,.03,3.7,0x24272a,DK,{b:.003});});
  load(w,R,S);
  w.start={x:5,z:0,yaw:HP};
  // light: lamps baked into the roofs, warm at the edges; the sun does the rest
  for(let i=0;i<=CARS;i++){const r=R[i],c=[0xffb070,0xffc890,0xffa050,0x80ff9a,0xffb878,0xff9a60,0xff8a60,0xffd8a0,0x80d8ff,0xff6a38][i];for(const s of[-1,1])for(let k=0;k<(i===9?3:2);k++)w.light(r.x+7+k*12.5,s*4.5,9,c,i===3?.9:.62);if(i<CARS)w.light(r.x+28,0,5,0xff5a30,.5);}
  const T=w.train=new Train(w,R,C);w.track=new Track(w);
  w.look={amb:new THREE.Vector3(.34,.33,.37),fog:new THREE.Vector4(.012,.011,.014,.0011),sun:[SUN.x*40,SUN.y*40,SUN.z*40],sunC:SUNC,sunI:3.1,day:.34};
  const env=G.scene.environment;G.scene.environment=w.track.env.texture;w.off.push(()=>{G.scene.environment=env;});}

// what each car carries
function load(w,R,S){const {c,b,K,one}=kit(w),st=w.static.bind(w),hz=(r,x,z,wd,d,h=1.15,col=0x555b5e)=>{st(r,x,0,z,wd,h,d,col,MT,{b:.08});r.g.box(x,h+.03,z,wd*.94,.07,d*.9,0x8a6420,MT,{b:.02});};
  const mast=(r,x,z)=>{r.g.cyl(x,1.4,z,.06,.08,2.8,0x3b4043,DK,{s:8}).box(x,2.8,z,.5,.16,.3,0x2a2d30,DK).box(x,2.7,z,.42,.06,.24,0xffe0b0,GL(6));};
  let r=R[0],x=0; // 0: where you land
  K(13,-4.2);K(15.6,-4.2);K(14.3,-4.2,3.3);K(18.5,4.4);c(9,3.6,2);c(10.3,4,1);c(21,-2,1);c(17,1.2,1);c(18.3,1.6,2);b(21.5,-3);b(22.2,-3.6);b(12,4.8);one('ammobox',8,-4);one('reel',22.8,4,HP);mast(r,1.2,5.2);mast(r,1.2,-5.2);hz(r,2,0,.5,7,.8);
  r=R[1];x=X(1); // 1: stacked containers with three lanes between them
  for(const[a,z,n]of[[5,-3.6,2],[7.6,-3.6,1],[5.5,3.9,1],[12,.6,2],[14.6,.6,2],[18.5,-4,2],[19,4,1],[21.6,4,2]])for(let k=0;k<n;k++)K(x+a,z,1.1+k*2.2);c(x+10,-4,1);c(x+16.5,4.6,2);b(x+9,4.6);b(x+22,-.5);b(x+22.7,0);one('ammobox',x+2.5,4.6);one('ammobox',x+23.4,-4.6);one('gas',x+16.6,-1.6);one('gas',x+17.1,-1.8);
  r=R[2];x=X(2); // 2: fuel. Three great tanks sunk into the roof, and a lot of smaller ones
  for(const[a,z]of[[8,-3.7],[18.4,3.7]]){r.g.cyl(x+a,.5,z,1.55,1.55,7.4,0xa8842c,MT,{rz:HP,s:lod(w)}).ball(x+a-3.7,.5,z,1.55,0xa8842c,MT,{sc:[.4,1,1],s:18}).ball(x+a+3.7,.5,z,1.55,0xa8842c,MT,{sc:[.4,1,1],s:18});for(const q of[-2.6,0,2.6])r.g.ring(x+a+q,.5,z,1.58,.07,0x2a2d30,DK,{ry:HP,s:20});r.g.box(x+a,2.12,z,3,.1,.7,0x3b4043,DK).box(x+a,1.3,z+(z<0?1.45:-1.45),2.6,.5,.06,0x8a2a18,MT);w.solid(x+a-4.2,0,z-1.5,x+a+4.2,2.05,z+1.5,{});}
  one('tank',x+17.5,-3.6);one('tank',x+7.4,3.8);for(const[a,z]of[[3.5,1],[4.2,1.5],[12.6,-1.4],[13,4.6],[13.7,4.9],[21.5,-.6],[22.2,-1.2],[22.6,-4.6]])b(x+a,z);for(const[a,z]of[[11.5,1.2],[12,.9],[16,-.4],[24,2]])one('gas',x+a,z);one('pipe',x+13.5,-5.2);one('pipe',x+22.9,5.2);one('ammobox',x+2.6,-4.6);
  r=R[3];x=X(3); // 3: rows of robots in cradles
  for(const z of[-4.6,4.6])for(let k=0;k<7;k++)one(k%3===1?'rackbot':'pod',x+4+k*3.1,z,z<0?0:Math.PI);for(const a of[7,14.5,20])for(const s of[-1,1])one('pod',x+a,s*1.5,s<0?HP:-HP);r.g.box(x+13,.03,0,22,.06,.34,0x6aff8a,GL(1.5));one('ammobox',x+11,0);one('ammobox',x+23.6,-1.5);one('breaker',x+2.4,-5.2);one('breaker',x+2.4,5.2);
  r=R[4];x=X(4); // 4: an ore car, open on the side the cutter comes from
  for(const[a,z,d]of[[5,1.6,3.4],[10.5,-1.8,3.4],[16,2,3.4],[21.5,-2,3.4]])hz(r,x+a,z,.9,d,1.2,0x6a4a38);for(const[a,z]of[[7,-4.6],[13,-4.8],[18.4,-4.7]])one('rock',x+a,z);one('boulder',x+2.6,-3);one('rack',x+13.4,4.8,Math.PI);one('ammobox',x+19,.2);one('ammobox',x+7.5,4.6);b(x+23,4);b(x+23.5,3.3);c(x+24,-4.4,2);
  r=R[5];x=X(5); // 5: scrap, loosely tied
  for(const[a,z]of[[13,-4.4],[20.5,4.4]])one('scrap',x+a,z);for(const[a,z]of[[9,4.5],[10.4,4.5],[22.8,-3.4]])one('reel',x+a,z,HP);hz(r,x+7,-2.4,2.2,.8);hz(r,x+15.5,1.6,2.2,.8);hz(r,x+19,-2,.8,2.4);one('loader',x+4,4);one('coil',x+17,-5);one('grav',x+12.3,.2);one('ammobox',x+2.5,-4.6);one('ammobox',x+23.8,1);c(x+5,-5,1);c(x+22,1.4,1);b(x+11.5,-3);b(x+17.4,4.6);
  r=R[6];x=X(6); // 6: the gun car and the robot that lives on it
  for(const[a,z]of[[5.5,-3],[5.5,3.4],[11.5,0],[19.5,-4.2],[19.5,4.2]])hz(r,x+a,z,1,2.6,1.25,0x4a4f46);one('rack',x+13,-5,0);one('tank',x+15,4.7);one('cryo',x+22.6,-1.2);one('coil',x+9,5);one('ammobox',x+3,0);one('ammobox',x+12.4,3.2);one('ammobox',x+23.5,4.7);b(x+8.5,-4.8);b(x+17,-.5);
  r=R[7];x=X(7); // 7: nothing here is tied down
  for(const[a,z,n]of[[5,-3,2],[6.3,-3.4,3],[5.5,3,1],[9.5,.4,2],[10.8,.7,1],[10.2,4.4,3],[14.5,-4,2],[15.8,-3.6,1],[16,2,2],[17.3,2.4,3],[21,-1.4,2],[22.3,-1.1,1],[21.4,4.3,2]])c(x+a,z,n);for(const[a,z]of[[12.5,-1.5],[13,-4.9],[19.4,.6],[19.8,-4.4],[7.6,.4]])one('pallet',x+a,z);K(x+13,2.9);K(x+19,-4.1);one('ammobox',x+2.8,4.6);one('ammobox',x+24,-4);b(x+8,-4.9);b(x+18.9,4.9);
  r=R[8];x=X(8); // 8: three regulators keep the shield round the engine up
  w.regs=[[x+9,-3.4],[x+14.5,3.4],[x+20,-2.6]].map(([a,z])=>{r.g.cyl(a,.06,z,1.5,1.6,.14,0x2a2d30,DK,{s:20}).ring(a,.14,z,1.35,.06,0xff6a24,GL(4),{rx:HP,s:28});return w.prop('regulator',a,w.defH('regulator')+.1,z,{fixed:true});});
  for(const[a,z]of[[4.5,3.6],[12,-5],[22.6,4.6]])one('coil',x+a,z);hz(r,x+5,-1.4,1,2.8);hz(r,x+11.6,1,.9,2.6);hz(r,x+17,.2,.9,2.4);one('cell',x+3,-5);one('cell',x+17.6,-5);one('ammobox',x+2.6,0);one('ammobox',x+12,5);one('ammobox',x+23.6,-4.8);for(const s of[-1,1])r.g.cyl(x+13,.25,s*5.3,.16,.16,22,0x6a7074,CH,{rz:HP,s:10});
  r=R[9];x=X(9); // the engine: low armour on the way up to the thing that drives it
  for(const[a,z]of[[8,-3.4],[8,3.4],[14.5,0],[20.5,-4.2],[20.5,4.2]])hz(r,x+a,z,1.1,2.4,1.25,0x5c3a30);for(const s of[-1,1]){r.g.box(x+22,.9,s*5.4,28,.5,.5,0x6a2a1c,MT,{b:.06});for(let k=0;k<6;k++)r.g.box(x+9+k*5,.45,s*5.4,.5,.9,.6,0x2a2d30,DK,{b:.05}).box(x+11.5+k*5,1.2,s*5.4,2,.12,.3,0xff7a30,GL(3));}
  // the cab and the plough in front of it
  r.g.box(x+38,1.1,0,9,2.4,11,0x5a2a22,MT,{b:.3,t:[.9,.9]}).box(x+33.7,1.4,0,.3,1,7,0xffa040,GL(1.6)).box(x+47,-2,0,8,6.5,9,0x3a2420,MT,{b:.5,t:[.5,.8,-1.4,0]}).cyl(x+36,-5,0,.5,.5,3,DK);for(const s of[-1,1])r.g.cyl(x+39,3.6,s*3.6,.75,.95,4.4,0x2b2e31,DK,{s:14}).ring(x+39,5.8,s*3.6,.78,.12,0xff7a30,GL(5),{rx:HP,s:18}).box(x+51.6,-1.4,s*2.6,.3,.9,1.6,0xfff0d0,GL(12));w.solid(x+33.6,0,-6,x+44,3.4,6,{wall:1});
  one('ammobox',x+3,-4.6);one('ammobox',x+3,4.6);one('ammobox',x+16,-4.8);}
const lod=w=>w.gfx.qn==='low'?14:22;

const M=new THREE.Matrix4(),M2=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1);
export class Train{
  constructor(w,R,C){this.w=w;this.parts=R.map((r,i)=>({r,i,on:true,gang:C[i],x0:r.x,x1:r.x+r.w}));this.loose=[];this.tail=0;this.lost=0;this.haul=null;this.hooks(w);}
  get G(){return this.w.game;}
  // ---- where there is something to stand on ----
  deck(x,z,m=0){for(const c of this.parts){if(c.gone||c.fly)continue;const X=x-(c.dx||0);if(X>=c.x0-m&&X<=c.x1+m&&Math.abs(z)<=HALF+m)return 0;if(c.gang&&!c.cutG&&X>c.x1&&X<c.x1+4&&Math.abs(z)<=2+m)return 0;}return null;}
  car(x){for(const c of this.parts)if(!c.gone&&x>=c.x0+(c.dx||0)&&x<=c.x1+(c.dx||0)+4)return c;return null;}
  hooks(w){const T=this,W=World.prototype;
    w.ground=function(x,z,r,y){const d=T.deck(x,z,.12);let g=d===null?DROP:d;this.near(x,z,r,c=>{if(c.y1<=y+.02&&c.y1>g&&x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1)g=c.y1;});return g;};
    w.ray=function(x,y,z,dx,dy,dz,max,skip){const H=W.ray.call(this,x,y,z,dx,dy,dz,max,skip);if(H.c==='ceil'||H.c==='floor'&&(y<0||T.deck(x+dx*H.t,z+dz*H.t)===null)){H.c=null;H.t=max;}return H;};
    w.roomAt=function(x,z){const r=W.roomAt.call(this,x,z);if(r){const c=T.parts.find(c=>c.r===r||c.gang===r);if(!c.gone&&!c.fly&&!c.dx&&!(c.gang===r&&c.cutG))return r;}for(const c of T.loose)if(!c.fly&&!c.gone&&x>=c.x0+c.dx&&x<=c.x1+c.dx&&Math.abs(z)<HALF)return c.r;return undefined;};
    // anyone on foot stops at the edge. Anyone diving, leaping, charging or blown off their feet does not
    w.push=function(b,r,h,step,hit){const t=W.push.call(this,b,r,h,step,hit),p=T.G.player,on=b===p?p.alive&&!p.dive&&!p.held&&p.y>-.25&&Math.hypot(p.vx,p.vz)<11:b.t&&b.alive&&!b.t.fly&&!b.air&&!b.drop&&!b.out&&!(b.down>0)&&!(b.dash>0)&&b.y>-.25&&Math.hypot(b.vx,b.vz)<10.5;
      if(b===p||b.t){if(T.deck(b.x,b.z,-.05)!==null){b.gx=b.x;b.gz=b.z;}else if(on&&b.gx!==undefined&&Math.hypot(b.x-b.gx,b.z-b.gz)<2){if(T.deck(b.x,b.gz,-.05)!==null)b.z=b.gz;else if(T.deck(b.gx,b.z,-.05)!==null)b.x=b.gx;else{b.x=b.gx;b.z=b.gz;}}}return t;};
    w.cull=function(x,z){const c=T.G.cam.matrixWorld.elements,fx=-c[8],lo=this.gfx.qn==='low',near=lo?40:62;for(const q of T.parts){const a=q.x0+(q.dx||0),b=q.x1+(q.dx||0),on=!q.gone&&!q.burst&&!(fx>.55&&b+6<x)&&!(fx<-.55&&a-6>x);q.r.vis=on&&(a-x<near&&x-b<near);q.r.mesh.visible=q.r.fm.visible=on;if(q.gang){q.gang.vis=on&&!q.cutG;q.gang.mesh.visible=q.gang.fm.visible=on&&!q.cutG;}}
      for(const k in this.sets){const q=this.sets[k];q.im.visible=q.im.count>0&&(q.room?q.room.vis:true);}};}
  // ---- letting go ----
  cut(i){const G=this.G,L=this.parts.filter(c=>c.i<=i&&c.on);if(!L.length)return 0;G.sound('uncouple',null,1.5);G.sound('boomBig',{x:X(i)+28,z:0});G.shake(.7);G.freeze(.08,true);G.fx.burst(X(i)+28,-.6,0,4);
    for(const c of L){c.on=false;c.dx=c.dy=0;c.t=0;c.v=0;c.cutG=c.i===i;c.at=1.5+(i-c.i)*.4+rnd(.15);this.strip(c);this.loose.push(c);}this.lost+=L.length;this.tail=i+1;return L.length;}
  drop(n){for(const c of this.parts)if(c.i<n&&c.on){c.on=false;c.gone=true;this.strip(c);}this.tail=Math.max(this.tail,n);}
  // nothing on a car that is leaving can be stood on, shot at or picked up any more
  strip(c){const w=this.w,G=this.G,a=c.x0-.5,b=c.x1+4;const seen=new Set();for(const l of w.hash.values())for(const q of l)if(q.x1>a&&q.x0<b&&(q.x0+q.x1)/2>a&&(q.x0+q.x1)/2<b)seen.add(q);for(const q of seen)w.remove(q);
    for(let i=w.props.length-1;i>=0;i--){const p=w.props[i];if(p.x>a&&p.x<b){w.props.splice(i,1);w.falling.delete(p);w.smokers.delete(p);if(p.g)p.g.visible=false;else if(p.set)(c.props||=[]).push(p);}}
    for(let j=0;j<w.nz;j++)for(let i=Math.max(0,Math.floor((c.x0-w.x0)*2));i<Math.min(w.nx,(b-w.x0)*2);i++)w.nav[j*w.nx+i]=100;
    c.sets=Object.values(w.sets).filter(s=>s.room===c.r);if(!G.hz)return;G.pick=G.pick.filter(q=>!(q.x>a&&q.x<b));G.hz.a=G.hz.a.filter(h=>!(h.x>a&&h.x<b));for(const z of[...w.zones||[]])if(z.x>a&&z.x<b)w.zones.splice(w.zones.indexOf(z),1);
    const d=G.fx.dec,A=d.instanceMatrix.array;for(let i=0;i<G.fx.ND;i++)if(A[i*16+12]>a&&A[i*16+12]<b-.2)d.setMatrixAt(i,G.fx.z);d.instanceMatrix.needsUpdate=true;}
  place(c){const cx=(c.x0+c.x1)/2;M.makeTranslation(-cx,2,0);Q.setFromEuler(E.set(c.rx||0,c.ry||0,c.rz||0));M2.compose(V.set(cx+c.dx,-2+c.dy,c.dz||0),Q,ONE).multiply(M);for(const m of[c.r.mesh,c.r.fm,c.gang.mesh,c.gang.fm,...c.sets.map(s=>s.im)]){m.matrixAutoUpdate=false;m.matrix.copy(M2);m.matrixWorldNeedsUpdate=true;}c.m=M2.clone();}
  // one car becomes three, torn where the triangles fall
  tear(c){const g=c.r.mesh.geometry,p=g.attributes.position,ix=g.index.array,L=[[],[],[]],S=c.x0+c.r.w/3,S2=c.x0+c.r.w*.66;for(let i=0;i<ix.length;i+=3){const a=ix[i],x=p.getX(a)+Math.sin(p.getY(a)*2.1+p.getZ(a)*1.3)*.9;L[x<S?0:x<S2?1:2].push(ix[i],ix[i+1],ix[i+2]);}
    c.bits=L.map((l,i)=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(l);const m=new THREE.Mesh(q,this.w.mHull),x=c.x0+(i+.5)*c.r.w/3;q.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,-2,0),16);m.matrixAutoUpdate=false;this.w.scene.add(m);return{m,x,o:new THREE.Vector3(x,-2,0).applyMatrix4(c.m),q:Q.setFromRotationMatrix(c.m).clone(),v:new THREE.Vector3(-c.v*.7+(i-1)*9,rnd(3,13),rnd(-13,13)+(c.vz||0)),w:new THREE.Vector3(rnd(-3,3),rnd(-2,2),rnd(-3,3))};});}
  boom(c){const G=this.G,fx=G.fx,fuel=c.i===2,x=(c.x0+c.x1)/2+c.dx,y=-2+c.dy,z=c.dz||0,big=fuel?2.1:1;this.tear(c);c.burst=true;c.bt=0;G.sound('carCrash',{x:Math.max(x,G.player.x-16),z:0},fuel?2:1.4);G.sound('boomBig',null,fuel?1.5:.9);G.shake(fuel?1:.6);if(fuel){G.freeze(.16,true);G.space.flash=.5;G.kick=1;}
    fx.burst(x,y,z,11*big,[1,.5,.14],fuel?2:1);for(let i=0;i<(fuel?7:3);i++)G.dly.push({t:rnd(.06,.7),f:()=>fx.burst(x+rnd(-11,11)-i*2,y+rnd(-3,7),z+rnd(-8,8),rnd(4,8)*big,[1,.5,.14],.5)});fx.light(G.player.x-3,3,0,new THREE.Color(1,.55,.2),fuel?400:130,.7,40);
    for(let i=0;i<(G.g.qn==='low'?14:34);i++){const q=this.w.chunk(x+rnd(-11,11),y+rnd(-2,3),z+rnd(-5,5),-c.v*.5+rnd(-16,16),rnd(2,18),rnd(-14,14),rnd(.4,1.7),pick([0x4a4f54,BODY[c.i],0x2a2c2f]),i%2);q.l=rnd(2,4);}}
  update(dt){const G=this.G,w=this.w,p=G.player;
    for(const c of this.loose){if(c.gone)continue;c.t+=dt;if(c.burst){c.bt+=dt;for(const b of c.bits){b.v.x-=22*dt;b.v.y-=11*dt;b.o.addScaledVector(b.v,dt);const l=b.w.length();Q.setFromAxisAngle(V.copy(b.w).multiplyScalar(1/l),l*dt);b.q.premultiply(Q);M.makeTranslation(-b.x,2,0);b.m.matrix.compose(b.o,b.q,ONE).multiply(M);b.m.matrixWorldNeedsUpdate=true;if(Math.random()<dt*26)G.fx.fire(b.o.x+rnd(-3,3),b.o.y+rnd(-2,2),b.o.z+rnd(-3,3),3.4,1,0);}
        if(c.bt>4.5){c.gone=true;for(const b of c.bits){b.m.removeFromParent();b.m.geometry.index=null;}}continue;}
      const was=c.dx;c.v=Math.min(46,c.v+(c.fly?16:7.5)*dt);c.dx-=c.v*dt;
      if(!c.fly&&c.t>c.at){c.fly=true;c.vy=rnd(5,9);c.vz=rnd(4,9)*pick([-1,1]);c.wr=[rnd(.9,1.9)*Math.sign(c.vz),rnd(-.5,.5),rnd(.35,.8)];c.dz=0;G.sound('carCrash',{x:Math.max(c.x1+c.dx,p.x-14),z:0},1.3);G.shake(.45);for(let i=0;i<5;i++)G.fx.sparks(c.x0+c.dx+i*6,-6,rnd(-4,4),0,1,0,12,[1,.7,.3],16);
        for(const e of G.enemies)if(this.rides(e,c)){if(e.boss)this.gone?.(e);else{e.out=true;e.ot=0;e.vx=rnd(-26,-14);e.vz=rnd(-9,9);}}}
      if(c.fly){c.vy-=7*dt;c.dy+=c.vy*dt;c.dz+=c.vz*dt;c.rx=(c.rx||0)+c.wr[0]*dt;c.ry=(c.ry||0)+c.wr[1]*dt;c.rz=(c.rz||0)+c.wr[2]*dt;if(Math.random()<dt*30)G.fx.sparks(c.x0+c.dx+rnd(26),c.dy-3,c.dz,0,.5,0,8,[1,.7,.3],12);if(c.t>c.at+(c.i===2?.8:1.25)){this.place(c);this.boom(c);continue;}}
      else{if(Math.random()<dt*40)for(const s of[-1,1])G.fx.sparks(c.x1+c.dx-rnd(20),-6.4,s*3.4,-1,.5,0,5,[1,.7,.3],9);for(const e of G.enemies)if(!e.out&&!e.gone&&this.rides(e,c,was))e.x+=c.dx-was;if(!p.dive&&p.x>c.x0+was&&p.x<c.x1+was&&p.y<3&&p.y>-.3)p.x+=c.dx-was;}
      this.place(c);}
    // the wind takes anything that leaves the roof
    for(const L of[G.parts,...w.deb.map(d=>d.a)])for(const b of L)if(b&&b.y<-.4&&(b.on!==false)){b.rest=false;b.x-=Math.min(30,8-b.y*6)*dt;if(b.y<-22)b.l=Math.min(b.l,.05);}
    for(const n of G.nades)if(n.y<-1)n.x-=30*dt;
    for(const e of G.enemies){if(e.gone||e.out||e.held||e.drop||e.pinned)continue;if(e.y<-1.6&&!e.air&&!e.t.fly){if(e.alive){if(e.boss){e.y=0;e.x=e.gx??e.x;e.z=e.gz??0;continue;}e.out=true;e.ot=0;e.vx=rnd(-26,-18);e.vz*=.6;G.sound('swish',e);}else e.gone=true;}else if(e.air&&e.y<-5&&e.vy<0){e.air=false;e.out=true;e.ot=.4;e.vx=-24;}}
    for(const q of[...w.props])if(q.y<-3&&q.set)w.kill(q,-20,0,0);
    this.fall(dt);}
  rides(e,c,dx=c.dx){return e.x>c.x0+dx-1&&e.x<c.x1+dx+4&&Math.abs(e.z)<HALF+1&&e.y<7;}
  // the player goes over the side: the wind, then the cable
  fall(dt){const G=this.G,p=G.player;if(this.haul){const h=this.haul;h.t+=dt/Math.max(.3,G.ts||1);const k=clamp(h.t/.62,0,1),s=k*k*(3-2*k);p.x=lerp(h.x,h.X,s);p.z=lerp(h.z,h.Z,s);p.y=lerp(h.y,0,s)+Math.sin(k*Math.PI)*1.6;p.vx=p.vy=p.vz=0;p.lostT=0;const n=9;for(let i=0;i<n;i++){const a=(i+.5)/n,X=lerp(p.x,h.X,a),Y=lerp(p.y+1.2,.1,a),Z=lerp(p.z,h.Z,a),l=[(h.X-p.x)/n,(.1-p.y-1.2)/n,(h.Z-p.z)/n];G.fx.streak(X,Y,Z,l[0]*1.6,l[1]*1.6+.001,l[2]*1.6,.03,5,3,1.2);}
      if(k>=1){this.haul=null;p.held=null;p.dive=null;p.inv=.8;G.sound('land');G.shake(.3);}return;}
    if(p.alive&&!G.space.on&&!p.held){const d=this.deck(p.x,p.z);if(d!==null&&p.y>-.2&&p.y<.4&&!p.dive){const a=this.car(p.x);if(a&&a.on){this.sx=clamp(p.x,a.x0+1,a.x1-1);this.sz=clamp(p.z,-4.6,4.6);}}
      if(p.y<-.3){p.vx=damp(p.vx,-24,1.6,dt);p.lostT=0;if(!this.fell){this.fell=1;G.sound('swish');}}else this.fell=0;
      if(p.y<-5||this.deck(p.x,p.z,1)===null&&p.x<X(this.tail)-5){let sx=this.sx??X(this.tail)+3,sz=this.sz??0;const t=this.parts[Math.min(this.tail,9)];if(sx<t.x0+1){sx=t.x0+2;sz=0;}if(!this.w.free(sx,sz))for(let i=1;i<30;i++){const a=rnd(6.28),q=i*.15;if(this.w.free(sx+Math.sin(a)*q,sz+Math.cos(a)*q)){sx+=Math.sin(a)*q;sz+=Math.cos(a)*q;break;}}
        p.inv=0;this.falls=(this.falls||0)+1;p.hurt(24,p.x-3,p.z);if(!p.alive){p.y=-5;return;}this.haul={t:0,x:p.x,y:p.y,z:p.z,X:sx,Z:sz};p.held=this;G.sound('throwGrab');if(this.falls<3)G.say('The cable holds. Mind the edge');}}}
}
