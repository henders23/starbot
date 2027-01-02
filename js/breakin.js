// Mission: Break-in. Chase a ship that is running for its jump, clamp on, cut a hole in its back, creep past hundreds of
// sleeping robots to the vault, wake every one of them, and get out before the ship jumps to light speed.
// Where you cut decides the room you land in: the stores (quiet), the robot hall (close, and full of ears) or the guard room (loud).
// Quiet is a bonus and never a rule: being seen turns it into a fight and nothing is lost but the bonus.
// Reusable from here: Racks (hundreds of sleeping robots that wake one by one) and Cutter (a glowing cut in any surface). The chase is js/chase.js.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {clamp,damp,rnd,pick,seeded,smooth,angDiff} from './util.js';
import {P} from './fx.js';
import {kit} from './levels.js';
import {Ship} from './breakup.js';
import {Target} from './space.js';
import {Chase} from './chase.js';
import {pose} from './robots.js';
import {GUNS} from './actors.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);},O=new THREE.Object3D(),C=new THREE.Color(),V3=THREE.Vector3,UP=new V3(0,1,0);
// how long each ship is and how it sits around the rooms, which stay at the same place near its tail
const HULLS={machine:{len:1100,at:[430,34,0]},escort:{len:1000,at:[420,44,0]},raider:{len:1000,at:[410,46,0]}};
// light you can see: a beam or a flame that fades toward its edges. f is the brightness along it, from q.y
const glowMat=(col,f)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(...col)},k:{value:1}},vertexShader:'varying vec2 q;varying vec3 n,d;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;d=p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:`varying vec2 q;varying vec3 n,d;uniform vec3 c;uniform float k;void main(){float e=abs(dot(normalize(n),normalize(d)));gl_FragColor=vec4(c*k*e*e*(${f}),1.);}`});
export const hullOf=op=>/^frigate/.test(op?.hull||'')?'escort':/^(carrier|battleship|flagship)/.test(op?.hull||'')?'raider':'machine';
// what is in the vault: a gun to shoot your way out with
const LOOT={mule:7,cold:9,anvil:8,wake:7};
const STARN=2750,CLEAR=240,WAYS={store:['Stores','quiet'],hall:['Robot hall','risky'],guard:['Guard room','loud']};

// ---------- the map ----------
export function breakinMap(w,op={}){
  const sd=w.sd=(op.seed||0)%2?-1:1,gz=sd>0?18:-46;w.size(-66,-48,132,96);w.cables=[];w.grid0=1;
  const A=w.room('Stores',-64,-16,36,32,9,'cargo'),B=w.room('Robot hall',-28,-22,56,44,12,'foundry'),V=w.room('Vault',28,-18,36,36,11,'bridge'),D=w.room('Guard room',30,gz,32,28,8,'hangar');
  {const th=B.th;B.th={...th,shell:(w,r)=>{const l=Geo.lod;Geo.lod=1;r.th=th;w.shell(r);Geo.lod=l;}};} // square edges for the hall's walls: the racks hide most of them
  w.areas=[A,B,V,D];row(z=>w.edge(-28,z,'open'),-2,2);row(z=>w.edge(28,z,'open'),-6,6);row(x=>w.edge(x,sd*18,'open'),44,48);
  w.begin();const S=w.static.bind(w),{c,b,K,one,hang}=kit(w);
  // ---- stores: crates to hide behind ----
  K(-58,-11,1.1);K(-58,-11,3.3);K(-52,-12.6);K(-45,-11,1.1,HP);K(-38,-12.4);K(-38,-12.4,3.3);K(-59,11,1.1,HP);K(-40,12.4);K(-34,11.6,1.1,HP);K(-46,-2.6,1.1,HP);K(-38,3.4,1.1);w.blocks(-53,-6,4,4,1);w.blocks(-43,6,5,4,0);w.blocks(-34,-7,4,4,1);
  one('rack',-61,2,HP);one('rack',-50,14.4);one('tank',-61,-3,HP);one('ammobox',-55,-13.4);one('ammobox',-36,8);one('cell',-61,13);one('coil',-31,-13);one('cryo',-43,-13.5);for(const[x,z,n]of[[-54,10,2],[-48,-8,2],[-41,-5,1],[-33,4.6,2],[-57,-4,1],[-36,-1.8,1]])c(x,z,n);for(const[x,z]of[[-49,8.4],[-48.2,9],[-60,6],[-31,8]])b(x,z);hang('container',-47,6,-6);hang('walk',-40,6.4,6);
  for(const[x,z]of[[-57,-7],[-57,8],[-44,-9],[-35,0],[-43,10]])w.lampAt(x,z,6.4,0xffd6a0,1.5,9);w.light(-50,4,8,0x9fc4ff,1.6);w.signs.push(['CHEV',-33,.02,0,6,1.3,'floor'],['DNG',-28.7,5.4,-9,7,1.2,-HP]);
  // ---- robot hall: racks two high, with a giant in the middle ----
  const lod=Geo.lod;Geo.lod=1;w.bays=[];for(const z0 of[-15,-6,6,15])for(const h of[-1,1]){const x0=h<0?-21.6:6.6,x1=x0+15,xm=(x0+x1)/2;
    for(const y of[.1,2.72,5.34])B.g.box(xm,y,z0,15.3,.16,2.7,0x2c3236,DK,{b:.03});B.g.box(xm,2.8,z0,15,5.3,.14,0x23282c,DK,{b:.02});w.solid(x0,0,z0-.12,x1,5.4,z0+.12,{});w.solid(x0,2.64,z0-1.3,x1,2.8,z0+1.3,{nonav:true});w.solid(x0,5.26,z0-1.3,x1,5.42,z0+1.3,{nonav:true});w.grid.fill(x0,z0-.3,x1,z0+.3,1);
    for(let i=0;i<=6;i++)for(const s of[-1,1])B.g.box(x0+i*2.5,2.72,z0+s*1.28,.13,5.3,.13,0x8a5a24,MT,{b:.02});for(const s of[-1,1])for(const y of[.2,2.82,5.44])B.g.box(xm,y,z0+s*1.36,15,.05,.04,0xff9a40,GL(y>5?.5:.9),{b:.005});
    for(const s of[-1,1])for(const y of[.18,2.8])for(let i=0;i<12;i++)w.bays.push({x:x0+.63+i*1.25,y,z:z0+s*.72,s,x1});}
  Geo.lod=lod;B.g.cyl(0,.1,0,4.2,4.5,.2,0x30363a,DK,{s:36}).ring(0,.22,0,4.1,.07,0xff8a30,GL(1),{rx:HP,s:44});for(const s of[-1,1]){B.g.box(0,8.6,s*3.3,1.1,6.6,.7,0x4c5256,MT,{b:.1}).box(0,5.8,s*2.9,.7,.8,1.2,0x8a5a24,MT,{b:.1}).cyl(0,7.5,s*2.2,.12,.12,5,0x8c8f8c,CH,{s:8});for(let i=0;i<4;i++)B.g.cyl(-1.2+i*.8,9.3,s*1.4,.07,.07,5.4,[0x24272a,0x5a2018,0x24272a,0x1a3a5a][i],[.05,.85,0],{s:6,rx:s*.18});}B.g.box(0,11.4,0,5,.9,8.4,0x3a4044,DK,{b:.12});
  for(const x of[-24.6,24.6])for(const z of[-19,-10.4,10.4,19])one(Math.abs(z)>15?'crate':'console',x,z,x<0?HP:-HP);one('coil',-25,5);one('coil',25,-8.5);one('grav',0,-19);one('grav',0,19);one('ammobox',-25.5,-5);one('ammobox',25,8.5);one('cell',3,-12);one('cell',-3,12);one('tank',4,18.5);one('tank',-4,-18.5);c(-2.6,-9.5,2);c(2.8,9.6,2);
  for(const x of[-17,-3,11])for(const z of[-10.5,10.5])w.lampAt(x+3,z,8.6,0x7fb4e8,1,10);w.light(0,0,11,0xff9a50,1.7);w.light(-24,0,9,0x86b8f0,1.3);w.light(24,0,9,0x86b8f0,1.3);for(const x of[-14,14])for(const z of[0,-19.5,19.5])w.light(x,z,8,0x5f8fc8,.75);
  w.signs.push(['CHEV',-20,.02,0,8,1.4,'floor'],['CHEV',18,.02,0,8,1.4,'floor']);
  // ---- vault: a strongroom behind a round door ----
  for(const s of[-1,1]){S(V,52,0,s*10.6,1.4,11,14.8,0x565f68,undefined,{b:.1});S(V,58.2,0,s*8.2,11.4,11,.8,0x4a525a,undefined,{b:.08});for(let i=0;i<3;i++)V.g.box(51.2,2+i*3.1,s*10.6,.2,.3,13.6,0x8a7440,MT,{b:.04}).box(51.18,3.3+i*3.1,s*10.6,.1,.07,12,0xbfe0ff,GL(.7),{b:.01});}
  S(V,52,6.6,0,1.4,4.4,6.4,0x565f68,undefined,{b:.1});V.g.ring(51.3,3.3,0,3.6,.34,0x8a7440,CH,{ry:HP,s:48});for(let i=0;i<16;i++){const a=i*.3927;V.g.cyl(51.1,3.3+Math.sin(a)*3.95,Math.cos(a)*3.95,.15,.15,.3,0x8c979c,CH,{rz:HP,s:8});}
  V.g.box(50.4,.06,4.4,.5,.1,15,0x2a2f33,DK,{b:.02}).box(50.4,.12,4.4,.12,.06,15,0x8a7440,CH,{b:.01});
  S(V,57.5,0,0,1.5,.9,1.5,0x2f353d,undefined,{b:.1});V.g.ring(57.5,.95,0,.7,.06,0x7fe8ff,GL(2.4),{rx:HP,s:26});for(const s of[-1,1])for(let i=0;i<3;i++){const x=54.6+i*3;S(V,x,0,s*6.9,2.2,2.4,1.2,0x343b43,undefined,{b:.06});for(let k=0;k<4;k++)V.g.box(x-.8+k*.53,1.3,s*6.24,.36,.9,.1,[0xd8a840,0x9ab0c0,0xd8a840,0x70808a][k],CH,{b:.03}).box(x-.8+k*.53,2,s*6.22,.3,.05,.06,0x7fe8ff,GL(1.3));}
  w.blocks(38,-9,5,4,1);w.blocks(38,4,5,4,1);w.blocks(43,-14,4,4,0);w.blocks(33,11,4,4,0);one('console',48,-5.6,-HP);one('rack',34,-16);one('rack',48.5,16,HP);one('ammobox',33,-9);one('ammobox',47.6,8);one('ammobox',42,15.5);one('cell',48.6,-14);one('tank',33,15.4);c(44,8,2);c(35,-2.6,1);c(43,-8,2);K(45,-16.2);b(40,11);b(31,-14);
  for(const x of[33,45])for(const z of[-10,0,10])w.lampAt(x,z,7.4,0xd4e6ff,1.5,10);w.light(58,0,9,0x9fe0ff,2.4);w.light(50,-4,6,0xff8040,1.3);
  // ---- guard room ----
  const Z=z=>gz+z,far=sd>0?Z(25.4):Z(2.6);w.blocks(38,Z(12),4,4,1);w.blocks(53,Z(11),5,4,1);w.blocks(44,Z(18),5,4,0);one('rack',33,far);one('rack',59,far);one('rack',40,far);one('console',46,far,sd>0?Math.PI:0);one('console',50,far,sd>0?Math.PI:0);one('tank',59.6,Z(14),HP);one('ammobox',33,Z(8));one('ammobox',58,Z(7));one('ammobox',48,Z(14));one('coil',32.5,Z(19));one('cryo',58.6,Z(20));one('cell',55,Z(6));c(35,Z(15),2);c(50,Z(8),2);c(57,Z(16),2);c(41,Z(7),1);b(36,Z(20));b(53.4,Z(20));hang('container',50,5.6,Z(16));
  for(const x of[36,46,56])for(const z of[8,20])w.lampAt(x,Z(z),5.8,0xffe2c0,1.8,10);w.signs.push(['DNG',46,.02,sd*21,6,1.1,'floor',sd>0?0:Math.PI]);
  w.gateA=w.door(-28,0,1,4,false,'cargo');w.gateD=w.door(46,sd*18,0,4,false,'hangar');
  w.holes={store:[-50,9,4],hall:[-25,12,14],guard:[46,8,Z(14)]};w.start={x:-46,z:8,yaw:HP};
  w.drops=[[[-58,-7],[-48,-12],[-36,-6],[-37,7.6],[-57,7],[-44,2],[-50,1]],[],[[34,-12],[34,7],[42,0],[40,-13],[40,14],[46,-10],[46,11],[31,0]],[[36,Z(9)],[56,Z(9)],[48,Z(22)],[36,Z(23)],[56,Z(23)],[42,Z(13)],[51,Z(13)]]];
  w.ready=game=>{const k=hullOf(op),H=HULLS[k];
    w.ship=new Ship(w,k,{len:H.len,at:H.at,keep:'aft',dense:[],carve:[[-68,-3,-49,68,16,49]]});w.stern=H.at[0]-H.len*.5;w.mid=H.at[1]-H.len*.05;
    // engine fire, and a light that can be seen from thousands of metres away
    const g=new THREE.CylinderGeometry(.35,1,1,24,6,true).rotateZ(HP).translate(-.5,0,0);
    w.plume=new THREE.Group();for(const z of[-.06,0,.06])for(const[r,l]of[[.017,.3],[.008,.17]]){const m=new THREE.Mesh(g,glowMat(r>.01?[.2,.4,.75]:[1,1.7,2.6],'pow(1.-q.y,2.6)'));m.position.set(w.stern+H.len*.012,w.mid,z*H.len);m.userData.l=l*H.len;m.scale.set(l*H.len,r*H.len,r*H.len);w.plume.add(m);}
    const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#fff');gr.addColorStop(.12,'rgba(190,225,255,.85)');gr.addColorStop(.4,'rgba(90,150,255,.18)');gr.addColorStop(1,'rgba(40,80,200,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(cv);
    w.star=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));w.star.position.set(w.stern-20,w.mid,0);w.scene.add(w.plume,w.star);(w.off||=[]).push(()=>{t.dispose();w.star.material.dispose();});};}

// ---------- hundreds of sleeping robots ----------
// bays: [{x,y,z,s}] with s the side each one faces (+z or -z). The nearest few are drawn as real robots, the rest as light copies
export class Racks{
  constructor(G,bays){this.G=G;const W=G.world,low=G.g.qn==='low',lod=Geo.lod;Geo.lod=1;const g=new Geo(.6),c=0xffffff,d=0x9a9a9a;
    g.box(0,1.5,0,.5,.5,.32,c,MT,{t:[1.12,1]}).box(0,1.1,0,.34,.34,.24,d,DK).box(0,1.9,.02,.24,.28,.28,c,MT).box(0,.92,0,.38,.16,.26,c,MT);for(const s of[-1,1])g.box(s*.37,1.62,0,.2,.24,.28,c,MT).box(s*.38,1.2,.03,.13,.62,.15,d,MT).box(s*.38,.84,.1,.12,.3,.14,c,MT).box(s*.14,.62,0,.17,.5,.2,c,MT).box(s*.14,.24,-.01,.14,.48,.18,d,MT).box(s*.14,.04,.07,.16,.09,.32,c,DK);
    const n=bays.length,geo=g.build();Geo.lod=lod;this.m=new THREE.InstancedMesh(geo,W.mProp,n);this.e=new THREE.InstancedMesh(new THREE.BoxGeometry(.17,.045,.03).translate(0,1.92,.17),new THREE.MeshBasicMaterial({toneMapped:false}),n);for(const m of[this.m,this.e]){m.frustumCulled=false;m.castShadow=false;W.scene.add(m);}
    const R=seeded(9);this.a=bays.map((q,i)=>{const b=this.prop(q,i);b.c=W.solid(q.x-.45,q.y,q.z-.34,q.x+.45,q.y+2.05,q.z+.34,{prop:b,nonav:q.y>1.7});W.props.push(b);b.k=R()<.24?'hunter':'trooper';this.m.setColorAt(i,C.setHSL(.07+R()*.04,.1+R()*.16,.09+R()*.08));this.e.setColorAt(i,C.setRGB(.9,.3,.05));this.put(b);return b;});
    this.rigs=Array.from({length:low?6:12},()=>({r:{trooper:G.bots.make('trooper'),hunter:G.bots.make('hunter')},b:null}));this.pt=0;this.wave=null;}
  prop(q,i){const S=this;return{...q,i,t:'key',h:[.45,1,.34],y:q.y+1.02,y0:q.y,alive:true,fixed:true,asleep:true,eye:0,hp:55,def:{hp:55,pts:2400,deb:0,h:[.45,1,.34]},hurt(dm,ix=0,iy=0,iz=0){if(!this.alive)return;this.hp-=dm;S.onHit?.(this);if(this.hp<=0)S.gone(this,ix,iz);else S.G.fx.sparks(this.x,this.y+.4,this.z,0,.4,this.s,5);}};}
  put(b){O.position.set(b.x,b.y0,b.z);O.rotation.set(0,b.s>0?0:Math.PI,0);O.scale.setScalar(b.alive&&b.asleep&&!b.rig?1:0);O.updateMatrix();this.m.setMatrixAt(b.i,O.matrix);O.scale.setScalar(b.alive&&b.asleep?1:0);O.updateMatrix();this.e.setMatrixAt(b.i,O.matrix);this.m.instanceMatrix.needsUpdate=this.e.instanceMatrix.needsUpdate=true;}
  off(b){const W=this.G.world;b.asleep=false;if(b.rig){b.rig.b=null;b.rig=null;}W.remove(b.c);const i=W.props.indexOf(b);if(i>=0)W.props.splice(i,1);this.put(b);}
  gone(b,ix=0,iz=0){if(!b.alive)return;const G=this.G,W=G.world;b.alive=false;this.off(b);W.damage+=b.def.pts;for(let i=0;i<9;i++)W.chunk(b.x+rnd(-.4,.4),b.y+rnd(-.8,.8),b.z,ix*rnd(.2,.8)+rnd(-3,3),rnd(0,4),iz*rnd(.2,.8)+b.s*rnd(0,4),rnd(.1,.3),pick([0x5c5a52,0x2a2c2f,0x8d9094]),i%2);G.fx.sparks(b.x,b.y+.3,b.z,0,.5,b.s,14,[.7,.85,1],7);G.sound('break',b);G.stats.asleep=(G.stats.asleep||0)+1;}
  // one of them opens its eyes and steps out
  wake(b,o={}){if(!b.alive||!b.asleep)return null;const G=this.G;b.alive=false;this.off(b);G.fx.smoke(b.x,b.y0+.3,b.z+b.s*.6,4,.8,.3);const e=G.spawn(o.kind||b.k,b.x+rnd(-.2,.2),b.z+b.s*1.35,{yaw:b.s>0?0:Math.PI,hp:o.hp||1,...(b.y0>2?{drop:b.y0}:{})});return e;}
  near(p,a,z){let L=this.a.filter(b=>b.asleep&&b.alive).map(b=>[Math.hypot(b.x-p.x,b.z-p.z),b]).filter(q=>q[0]>a&&q[0]<z);return L.length?pick(L)[1]:null;}
  // eyes turn red outward from a point
  rouse(x,z,v=14){this.wave={x,z,v,t:0};}
  left(){let n=0;for(const b of this.a)if(b.alive&&b.asleep)n++;return n;}
  update(dt){const w=this.wave;if(w){w.t+=dt;let ch=false;for(const b of this.a)if(b.eye<1&&Math.hypot(b.x-w.x,b.z-w.z)<w.t*w.v){b.eye=1;ch=true;this.e.setColorAt(b.i,C.setRGB(9,.7,.2));if(Math.random()<.1)this.G.sound('headPing',b,.35);}if(ch)this.e.instanceColor.needsUpdate=true;if(w.t>7)this.wave=null;}}
  draw(B,vis){this.m.visible=this.e.visible=vis;if(!vis)return;const c=this.G.cam.position,cap=this.G.g.qn==='low'?11:17;
    if(--this.pt<0){this.pt=8;const L=[],f=this.G.cam.getWorldDirection(new V3());for(const b of this.a)if(b.alive&&b.asleep){const d=(b.x-c.x)**2+(b.y-c.y)**2+(b.z-c.z)**2;if(d<cap*cap&&(d<2||(b.x-c.x)*f.x+(b.y-c.y)*f.y+(b.z-c.z)*f.z>Math.sqrt(d)*.35))L.push([d,b]);}L.sort((a,b)=>a[0]-b[0]);L.length=Math.min(L.length,this.rigs.length);const S=new Set(L.map(q=>q[1]));for(const r of this.rigs)if(r.b&&!S.has(r.b)){const b=r.b;b.rig=null;r.b=null;this.put(b);}for(const[,b]of L)if(!b.rig){const r=this.rigs.find(r=>!r.b);if(!r)break;r.b=b;b.rig=r;this.put(b);const o=r.r[b.k];o.far=true;o.tint=[.62,.64,.68];pose(o,{x:b.x,y:b.y0,z:b.z,yaw:b.s>0?0:Math.PI,vx:0,vz:0,tilt:0,tx:0,tz:1,relaxed:true,aim:new V3(0,-.55,b.s).normalize()},0);}}
    for(const r of this.rigs)if(r.b){const o=r.r[r.b.k];o.far=(r.b.x-c.x)**2+(r.b.z-c.z)**2>14;B.draw(o);}}}

// ---------- a cut in a wall, a roof or a hull ----------
export class Cutter{
  constructor(G,at,n,r=2.1){this.G=G;this.at=new V3(...at);this.n=new V3(...n).normalize();this.r=r;this.k=0;this.N=64;const a=Math.abs(this.n.y)>.9?new V3(1,0,0):UP;this.u=new V3().crossVectors(a,this.n).normalize();this.v=new V3().crossVectors(this.n,this.u);
    this.m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({toneMapped:false}),this.N);this.m.frustumCulled=false;this.g=new THREE.Group();this.g.add(this.m);G.world.scene.add(this.g);this.heat=new Float32Array(this.N);
    for(let i=0;i<this.N;i++){const p=this.pt(i/this.N),t=this.pt((i+1)/this.N).sub(p).normalize();O.position.copy(p).addScaledVector(this.n,.03);O.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t,new V3().crossVectors(this.n,t),this.n));O.scale.set(r*6.5/this.N,.17,.09);O.updateMatrix();this.m.setMatrixAt(i,O.matrix);this.m.setColorAt(i,C.setRGB(0,0,0));}this.m.count=0;}
  pt(k){const a=k*6.2832;return this.at.clone().addScaledVector(this.u,Math.cos(a)*this.r).addScaledVector(this.v,Math.sin(a)*this.r);}
  // k: how much of the ring is cut, 0 to 1
  set(k,dt,hot=true){const G=this.G,fx=G.fx;this.k=clamp(k,0,1);const n=Math.round(this.k*this.N);for(let i=this.m.count;i<n;i++)this.heat[i]=1;this.m.count=n;for(let i=0;i<n;i++){const h=this.heat[i]=Math.max(.3,this.heat[i]-dt*.16);this.m.setColorAt(i,C.setRGB(9*h,4.6*h*h,1.6*h*h*h));}this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;
    if(hot&&this.k<1){const p=this.pt(this.k).addScaledVector(this.n,.08),q=this.n;fx.add(P.GLOW,p.x,p.y,p.z,0,0,0,.05,1.5,1.5,5,7,10,1);fx.add(P.GLOW,p.x,p.y,p.z,0,0,0,.05,.35,.35,14,15,18,1);for(let i=0;i<(G.g.qn==='low'?2:4);i++)fx.add(P.SPARK,p.x,p.y,p.z,q.x*rnd(2,9)+rnd(-4,4),q.y*rnd(2,9)+rnd(-4,4),q.z*rnd(2,9)+rnd(-4,4),rnd(.2,.9),.03,.01,14,8,3,1,G.space.on?0:9);if(Math.random()<dt*9)fx.light(p.x+q.x,p.y+q.y,p.z+q.z,0x90c0ff,70,.16,13);if(Math.random()<dt*14)fx.add(P.SMOKE,p.x,p.y,p.z,q.x*2,q.y*2+.5,q.z*2,1.2,.2,1.1,.4,.42,.45,.3);}}
  // open it: a black hole full of stars with glowing edges
  open(stars=true){this.k=1;this.m.count=this.N;this.heat.fill(.8);this.set(1,0,false);if(stars){const m=new THREE.Mesh(new THREE.CircleGeometry(this.r,40),new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying vec3 d;void main(){vec4 p=modelMatrix*vec4(position,1.);d=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}void main(){vec3 v=normalize(d),q=v*46.,i=floor(q);float s=h(i);vec3 c=vec3(.006,.01,.022);if(s>.93)c+=vec3(1.3,1.5,1.9)*smoothstep(.3,0.,length(fract(q)-.5))*(s-.93)*22.;gl_FragColor=vec4(c,1.);}'}));m.position.copy(this.at).addScaledVector(this.n,.02);m.lookAt(m.position.clone().add(this.n));this.g.add(m);}return this;}
  cool(dt){if(this.m.count===this.N&&this.heat[0]>.34)this.set(1,dt,false);}}
const disc=(r,t=.35)=>{const g=new Geo(.5).cyl(0,0,0,r,r,t,0x6a7278,MT,{s:40}).cyl(0,t*.6,0,r*.72,r*.76,t*.4,0x3a4046,DK,{s:32}).ring(0,0,0,r,.09,0xffa040,GL(4),{rx:HP,s:44});for(let i=0;i<5;i++)g.box(-r*.5+i*r*.25,-t*.55,0,.14,.2,r*1.2,0x2a2f33,DK,{b:.02});return g.build();};

const tbase=()=>new Geo(.5).cyl(0,.6,0,2.2,2.7,1.5,0x3c4247,DK,{s:20}).cyl(0,1.6,0,1.5,1.7,.8,0x59605f,MT,{s:20}),thead=()=>{const g=new Geo(.5).box(0,2.4,0,2.4,1.5,2.6,0x5c5348,MT,{b:.25}).box(0,2.5,1.4,.9,.35,.2,0xff3018,GL(4));for(const s of[-1,1])g.cyl(s*.85,2.4,2.6,.19,.24,3.4,0x2b2f33,CH,{rx:HP,s:12}).cyl(s*.85,2.4,4.1,.3,.3,.5,0x1b1e21,DK,{rx:HP,s:12});return g;};

// ---------- the mission ----------
export function breakin(G,op={}){
  const W=G.world,S={stage:0,ph:'chase',t:0,sp:0,made:0,noise:0,loud:false,call:0,q:[],ms:0},Q=[],later=(t,f)=>Q.push({t,f}),p=()=>G.player,sc=()=>G.space,ship=()=>W.ship,T=[],th=op.threat||3,hard=G.opt.diff==='hard'?1:G.opt.diff==='easy'?-1:0;
  const A=W.areas[0],B=W.areas[1],VT=W.areas[2],D=W.areas[3],sd=W.sd,gun=LOOT[op.place]??7,near=()=>G.enemies.filter(e=>e.alive).length,give=o=>G.orders.give(o),phase=ph=>{S.ph=ph;S.t=0;};
  const racks=S.racks=new Racks(G,W.bays),inHall=q=>W.roomAt(q.x,q.z)===B;
  const surf=(x,y,z,dx,dy,dz)=>{const H={t:500,c:null,nx:-dx,ny:-dy,nz:-dz};ship().ray(x,y,z,dx,dy,dz,H);return H.c?{x:x+dx*H.t,y:y+dy*H.t,z:z+dz*H.t,n:new V3(H.nx,H.ny,H.nz)}:null;};
  const inside=on=>{for(const r of W.rooms)r.gone=!on;};
  // the places to cut. Which side of the hull each one is on changes from ship to ship
  const spots=S.spots=(()=>{const L=[[[-14,260,-34],[0,-1,0]],[[-4,-260,10],[0,1,0]],[[6,10,-400*sd],[0,0,sd]]],k=(op.seed||0)%3;return Object.keys(WAYS).map((id,i)=>{const[o,d]=L[(i+k)%3];let h=null;for(let t=0;t<12&&!h;t++)h=surf(o[0]+t*6,o[1]+(d[2]?t*3-14:0),o[2]+(d[2]?0:t*2),...d);h||=surf(W.stern-90,W.mid,0,1,0,0);return{id,n:WAYS[id][0],x:h.x+h.n.x*.4,y:h.y+h.n.y*.4,z:h.z+h.n.z*.4,nv:h.n};});})();
  const byId=id=>spots.find(s=>s.id===id);
  const mk=o=>{const t=new Target(G,o);T.push(t);return t;};
  const turrets=()=>{for(const s of spots)for(const k of th>3?[-1,1]:[s.id==='store'?1:-1]){const n=s.nv,u=Math.abs(n.y)>.6?[24*k,0,10*k]:[24*k,9*k,0],h=surf(s.x+u[0]+n.x*70,s.y+u[1]+n.y*70,s.z+u[2]+n.z*70,-n.x,-n.y,-n.z);if(!h)continue;const q=new THREE.Quaternion().setFromUnitVectors(UP,h.n);mk({kind:'flak',n:'Gun turret',at:[h.x+h.n.x*1.2,h.y+h.n.y*1.2,h.z+h.n.z*1.2],h:[2.6,2.6,2.6],hp:380,q,up:h.n,geo:tbase(),head:thead(),stump:new Geo(.6).box(0,.4,0,3,1,3,0x1c1a18,DK,{b:.2,rz:.06}),pts:600000,boom:9});}};
  const jets=(n,K,f)=>{for(let i=0;i<n;i++){const[x,y,z]=f(i);sc().spawn(pick(K),x,y,z);}};
  const beacons=dt=>{for(const s of spots)if(Math.random()<dt*20){const a=rnd(6.28),k=S.cutter?0:1,c=new Cross(s.nv),r=2.3;if(k)G.fx.add(P.GLOW,s.x+(c.u.x*Math.cos(a)+c.v.x*Math.sin(a))*r,s.y+(c.u.y*Math.cos(a)+c.v.y*Math.sin(a))*r,s.z+(c.u.z*Math.cos(a)+c.v.z*Math.sin(a))*r,s.nv.x*2,s.nv.y*2,s.nv.z*2,.8,.4,.1,.6,6,1.6);}};
  // a column of light stands on each place to cut: green is quiet, amber is risky, red is loud
  const COL={store:[.15,1.4,.45],hall:[1.6,.8,.15],guard:[1.8,.2,.1]},posts=S.posts=spots.map(s=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(3.4,2.1,60,26,1,true).translate(0,30,0),glowMat(COL[s.id],'.7*(1.-q.y)*(1.-q.y)'));m.position.set(s.x,s.y,s.z);m.quaternion.setFromUnitVectors(UP,s.nv);m.renderOrder=6;m.visible=false;m.userData.s=s;W.scene.add(m);return m;});
  const guide=()=>{if(S.beam){const c=G.cam.position,b=S.beam.position;S.beam.material.uniforms.k.value=clamp((Math.hypot(c.x-b.x,c.z-b.z)-2)/4,.1,1);}const q=p(),on=S.ph==='hull';for(const m of posts){const s=m.userData.s,d=Math.hypot(s.x-q.x,s.y-q.y,s.z-q.z);m.visible=on;if(on){const c=G.cam.position,n=s.nv,X=c.x-s.x,Y=c.y-s.y,Z=c.z-s.z,h=X*n.x+Y*n.y+Z*n.z,lat=Math.sqrt(Math.max(0,X*X+Y*Y+Z*Z-h*h));m.material.uniforms.k.value=clamp((d-5)/22,.12,1)*clamp((lat-3)/5,h>62||h<0?1:.04,1)*(1+.15*Math.sin(G.time*3));}}};
  class Cross{constructor(n){const a=Math.abs(n.y)>.9?new V3(1,0,0):UP;this.u=new V3().crossVectors(a,n).normalize();this.v=new V3().crossVectors(n,this.u);}}

  // ---- outside ----
  const toHull=quiet=>{phase('hull');S.stage=1;G.checkpoint(1);if(!quiet)G.say('You caught it');S.sp=4;turrets();give({head:'Caught it',text:'Pick where to cut',sub:'Stores are quiet, the robot hall is close, the guard room is loud',icon:'go',at:spots,label:'Stores'});};
  const clamp1=s=>{const q=p(),n=s.nv;phase('clamp');S.way=s.id;S.cutter=new Cutter(G,[s.x,s.y,s.z],[n.x,n.y,n.z],2.2);S.face=[Math.atan2(-n.x,-n.z),Math.abs(n.y)>.9?q.yaw:null,clamp(-Math.asin(n.y)*.72,-1,.9)];S.hold=new V3(s.x+n.x*2.6,s.y+n.y*2.6-1,s.z+n.z*2.6);q.vx=q.vy=q.vz=0;G.sound('clampOn');G.shake(.5);G.say('Clamped on');for(let i=0;i<4;i++)G.fx.sparks(s.x+rnd(-1,1),s.y+rnd(-1,1),s.z+rnd(-1,1),n.x,n.y,n.z,12);
    give({head:s.n,text:'Hold them off while you cut',icon:'defend',urgent:false});jets(1+(th>3?1:0)+(hard>0?1:0),['trooper','hunter','trooper'],i=>[s.x+n.x*45+rnd(-30,-10),s.y+n.y*45+rnd(-14,14),s.z+n.z*45+rnd(-20,20)]);S.sp=5;};
  const fallIn=()=>{const q=p();sc().flash=.9;G.sound('cutDone');for(const e of G.enemies)e.gone=true;G.shots.length=0;for(const t of T)t.g.visible=false;enter(S.way);};
  // ---- through the roof, with the plate ahead of you ----
  function enter(way){const q=p(),[hx,h,hz]=W.holes[way];S.way=G.stats.way=way;S.stage=2;inside(true);sc().on=false;sc().suck=null;G.air.used=false;G.fx.zero=false;G.sound('airBack');phase('drop');G.calm=true;G.alarm=false;S.cutter?.g.removeFromParent();
    S.hole=new Cutter(G,[hx,h-.06,hz],[0,-1,0],2.1).open();S.beam=beam(hx,h,hz);
    S.plate=new THREE.Mesh(disc(2.05),W.mProp);S.plate.position.set(hx,h-.4,hz);W.scene.add(S.plate);S.pv=0;S.pw=rnd(6);
    Object.assign(q,{x:hx,z:hz,y:h-2.4,vx:0,vy:0,vz:0,held:true,pitch:-.35,yaw:way==='guard'?(sd>0?Math.PI:0):HP,tilt:0,dive:null});G.camP.set(0,0,0);
    people(way);G.checkpoint(2);
    for(const e of G.enemies)if(Math.hypot(e.x-hx,e.z-hz)<2.4)e.under=1;}
  function people(way){const at=(k,x,z,yaw)=>G.spawn(k,x,z,{idle:true,yaw}),[hx,,hz]=W.holes[way];
    if(way==='guard'){at('trooper',hx,hz,rnd(6));[...W.drops[3],[39,hz+6*sd],[54,hz-4*sd]].slice(0,7+th/2|0).forEach(([x,z],i)=>at(['trooper','hunter','trooper','reaper','trooper','heavy','trooper','hunter','crusher'][i],x,z,rnd(6.28)));}
    else if(way==='store'){at('trooper',hx,hz,-HP);at('trooper',-41.5,-8,-HP);at('hunter',-33,2.2,HP);if(th>2)at('trooper',-57,-3.4,Math.PI);if(th>3)at('trooper',-37,9.6,HP);}}
  const guards=()=>{if(S.vg)return;S.vg=1;const L=[['trooper',45,-2.6,HP],['hunter',45.5,3,HP],['trooper',34,-7,Math.PI]];if(th>3)L.push(['heavy',40,1,HP]);for(const[k,x,z,yaw]of L)G.spawn(k,x,z,{idle:!S.loud,yaw});};
  const beam=(x,h,z)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(2,2.6,h,28,1,true).translate(0,h/2,0),glowMat([.35,.55,.95],'.08+.42*q.y*q.y'));m.position.set(x,0,z);m.renderOrder=6;W.scene.add(m);return m;};
  const goVault=()=>{const s=S.loud?'They are awake':'E tears a robot apart from behind';phase('sneak');give({head:S.loud?'They know':WAYS[S.way][0],text:'Get to the vault',sub:s,icon:'go',at:[48.4,1.2,0],label:'Vault'});
    if(!S.loud){if(!S.bon){S.bon=1;G.orders.bonus({text:'No alarm until the vault opens'});}G.orders.gauge('Noise',()=>S.noise);}};
  // ---- being noticed ----
  const loud=(why)=>{if(S.loud)return;S.loud=true;S.call=0;S.noise=1;G.stats.seen=1;G.orders.gauge();G.orders.side?.fail();G.sound('spotted');G.sound('alarm');G.alarm=true;G.shake(.3);G.say(why||'They are waking up');G.calm=false;G.alertAll();const q=p();racks.rouse(q.x,q.z,11);S.wake=18+th*2+hard*4;S.sp=1.2;if(/sneak|crack/.test(S.ph)&&!S.opened)give({head:'They know',text:S.ph==='crack'?'Crack the vault':'Fight to the vault',icon:S.ph==='crack'?'hold':'kill',urgent:true,at:[48.4,1.2,0],label:'Vault'});};
  racks.onHit=()=>{if(!S.loud&&/drop|sneak|crack/.test(S.ph))loud();};
  const wakeSome=(cap,hp)=>{if(S.sp>0||S.wake<=0||near()>=cap)return;S.sp=near()<cap*.5?rnd(.25,.5):rnd(.6,1.1);const q=p(),b=racks.near(q,inHall(q)?5:3,inHall(q)?17:60);if(b){racks.wake(b,{hp});S.wake--;}};
  // searchlights that sweep the hall
  const lights=[];{const mat=()=>glowMat([1,.9,.6],'.05+.2*q.y*q.y*q.y'),dm=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{c:{value:new THREE.Color(1,.9,.6)},k:{value:1}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform vec3 c;uniform float k;void main(){float r=length(q);gl_FragColor=vec4(c*k*(smoothstep(1.,.86,r)*.42+smoothstep(.06,.0,abs(r-.93))*.9),1.);}'});
    const paths=[t=>[Math.sin(t*.42)*18,Math.sin(t*.84)*2.6],t=>[Math.sin(t*.36+2)*17,10.5+Math.sin(t*.8)*1.6],t=>[Math.sin(t*.33+4)*17,-10.5+Math.sin(t*.7)*1.6],t=>[Math.sin(t*.9)*2.2,Math.sin(t*.38)*18]];
    for(let i=0;i<Math.min(4,2+Math.max(0,th-2));i++){const g=new THREE.CylinderGeometry(.18,1,1,22,1,true).translate(0,-.5,0),m=new THREE.Mesh(g,mat()),d=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-HP),dm()),h=new THREE.Mesh(new Geo(.6).box(0,.1,0,.6,.3,.6,0x2a2f33,DK,{b:.08}).cyl(0,-.1,0,.26,.3,.12,0xfff0c0,GL(7),{s:16}).build(),W.mProp);m.renderOrder=6;d.renderOrder=3;W.scene.add(m,d,h);lights.push({f:paths[i],m,d,h,r:2.2,x:0,z:0,see:0});}}
  const sweep=(dt,vis)=>{const q=p();for(const l of lights){const on=vis;l.m.visible=l.d.visible=l.h.visible=on;if(!on)continue;S.lt=(S.lt||0)+dt/lights.length;const[x,z]=l.f(S.lt*(S.loud?1.7:1)+2);l.x=x;l.z=z;const r=l.r;l.h.position.set(x*.9,10.6,z*.9);l.d.position.set(x,.03,z);l.d.scale.setScalar(r);const H=10.4;l.m.position.set(x*.9,10.5,z*.9);l.m.scale.set(r,H+.1,r);l.m.quaternion.setFromUnitVectors(UP,new V3(-x*.1,H,-z*.1).normalize());
      const cp=G.cam.position;l.m.visible=Math.hypot(cp.x-x*.95,cp.z-z*.95)>r+.4&&!(S.ph==='wake'&&S.ct>2.8); // never fill the view with one
      const hit=!S.loud&&/sneak|crack/.test(S.ph)&&q.alive&&Math.hypot(q.x-x,q.z-z)<r-.1;l.see=clamp(l.see+(hit?dt*2.6:-dt*2),0,1);for(const u of[l.m.material.uniforms,l.d.material.uniforms]){if(S.loud)u.c.value.setRGB(1.5,.16,.08);else u.c.value.setRGB(1,.9-.6*l.see,.6-.5*l.see);u.k.value=1+l.see*1.5;}if(hit&&!l.w){l.w=1;G.sound('scanNear',null,.8);}if(!hit&&l.see<=0)l.w=0;if(l.see>=1)loud('Spotted');}};
  // tear a sleeping guard apart from behind, without a sound
  const prey=()=>{const q=p();if(!G.calm||S.loud||!q.alive||q.held)return null;let b=null,bd=2.5;for(const e of G.enemies)if(e.alive&&e.state==='idle'&&!e.boss){const d=Math.hypot(e.x-q.x,e.z-q.z);if(d<bd){bd=d;b=e;}}return b;};
  const rip=e=>{const q=p();q.yaw=Math.atan2(e.x-q.x,e.z-q.z);q.recR=q.recL=1.3;G.sound('swish');G.sound('punchHit',null,.6);G.sound('limbOff',e);G.freeze(.12,1);G.shake(.3);G.fx.sparks(e.x,e.y+1.5,e.z,0,.5,0,26,[.6,.85,1],7);const c=G.calm,l=Math.hypot(e.x-q.x,e.z-q.z)||1;G.kill(e,(e.x-q.x)/l*24,7,(e.z-q.z)/l*24,'gun');G.calm=c;G.stats.ripped=(G.stats.ripped||0)+1;q.focus=Math.min(1,q.focus+.25);};
  // ---- the giant in the middle of the hall ----
  const big={r:G.bots.make('dread'),up:false,c:W.solid(-2.3,0,-2.1,2.3,6,2.1,{})};big.r.tint=[.5,.52,.58];
  const stir=()=>{if(big.up)return;big.up=true;W.remove(big.c);const e=G.boss=G.spawn('dread',0,0,{yaw:p().x>0?HP:-HP});e.hp=e.max=e.max*(.26+.05*th)*(op.bossHp||1);for(const k in e.parts){const q=e.parts[k];q.hp=q.max=q.max*(.4+.04*th);}e.cd=3;S.giant=e;return e;};
  // ---- the vault ----
  const door=new THREE.Group();{const g=new Geo(.45).cyl(0,0,0,3.3,3.3,1,0x7c868e,CH,{rz:HP,s:56}).ring(-.5,0,0,3.1,.14,0x8a7440,CH,{ry:HP,s:48}).cyl(-.62,0,0,1.5,1.7,.3,0x4a525a,MT,{rz:HP,s:32}).ring(-.9,0,0,1.15,.12,0xb8c0c4,CH,{ry:HP,s:32}).cyl(-.8,0,0,.3,.3,.5,0xb8c0c4,CH,{rz:HP,s:16});for(let i=0;i<5;i++)g.box(-.9,0,0,.12,2.3,.12,0xb8c0c4,CH,{rx:i*1.2566/2,b:.03});for(let i=0;i<12;i++){const a=i*.5236;g.cyl(-.55,Math.sin(a)*2.5,Math.cos(a)*2.5,.2,.2,.3,0x8a7440,CH,{rz:HP,s:10});}g.ring(-.53,0,0,2.05,.05,0x7fe8ff,GL(2),{ry:HP,s:44});door.add(new THREE.Mesh(g.build(),W.mHull));door.position.set(50.3,3.35,0);W.scene.add(door);}
  const dc=W.solid(49.9,0,-3.3,52.7,6.7,3.3,{}),opened=quiet=>{S.opened=1;W.remove(dc);S.door=quiet?1:0;};
  const unlock=()=>{phase('open');opened();G.sound('vaultOpen');G.shake(.7);G.say('Vault open');if(!S.loud){G.orders.side?.done();G.stats.ghost=1;}G.orders.gauge();G.pickup('gun',57.5,0,gun);give({head:'Vault open',text:'Take the prototype',sub:GUNS[gun].n,icon:'grab',at:[57.5,1.2,0],label:GUNS[gun].n});for(let i=0;i<30;i++)G.fx.add(P.SMOKE,51,rnd(.3,6),rnd(-3,3),rnd(-5,-1),rnd(-.5,.5),rnd(-2,2),rnd(1,2.4),.6,2.6,.6,.7,.8,.35,0,1);};
  const take=quiet=>{const q=p();q.give(gun);q.ammo[gun]={m:q.magOf(gun),r:GUNS[gun].max};q.swap(gun);G.stats.loot=1;S.stage=3;q.hp=Math.max(q.hp,100);G.sound('gunGet');S.loud=true;S.wake=999;G.calm=false;G.alarm=true;G.pick=G.pick.filter(k=>k.g!==gun);
    if(quiet)return run(true);cinWake();};
  // the shot everyone came for: the eyes come on, row by row, and the giant lifts its head
  const cinWake=()=>{phase('wake');const q=p();S.ct=0;G.slowOn=false;G.sound('spotted');document.body.classList.add('cin');q.inv=6;G.cin=(c,rdt)=>{S.ct+=rdt;const k=S.ct;if(k<2.9){const f=smooth(0,2.9,k);c.position.set(26-f*15,2.1+f*3.1,1.6-f*1.6);c.lookAt(-14,3.6-f*.8,-4+f*4);c.fov=62-f*6;}else{c.position.set(-7.2,1.7,2.4);c.lookAt(0,4.5+Math.sin(k*40)*.02,0);c.fov=54;}
      if(!S.cw&&k>.35){S.cw=1;racks.wave=null;for(const b of racks.a)b.eye=0;racks.rouse(28,0,26);G.sound('alarm');G.shake(.25);}if(!S.cb&&k>2.95){S.cb=1;const e=stir();e.stun=2.2;e.yaw=-HP;G.sound('bossCall',null,1);G.shake(.9);for(let i=0;i<26;i++)G.fx.sparks(rnd(-2,2),rnd(4,8),rnd(-3,3),0,-1,0,5,[1,.7,.3],8);}
      if(k>4.7)endCin(()=>run());};};
  const endCin=f=>{G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);f?.();};
  // ---- get out ----
  const ways=()=>{const L=[];if(S.way!=='guard')L.push({x:W.holes[S.way][0],y:1,z:W.holes[S.way][2],n:'Your hole',own:1});else L.push({x:-26.4,y:1.2,z:-19,n:'Thin wall',cut:5,dir:[-1,0],wx:-28,room:B,v:3.1});L.push({x:61.8,y:1.2,z:0,n:'Cut a new hole',cut:12,dir:[1,0],wx:64,room:VT,v:3.1});return L;};
  function run(quiet){phase('run');for(const[x,z]of[[24,3],[7,-9.8],[-9,4],[-24,-3],[36,-3]])G.pickup('hp',x,z); // repairs along the way out
    G.checkpoint(3);S.exits=ways();S.sp=quiet?1:.4;if(!big.up&&quiet){stir();}if(quiet)racks.rouse(28,0,40);W.gateA.hold=true;if(S.way==='guard'){W.gateD.locked=true;W.gateD.hold=false;later(.6,()=>{G.sound('shutter');G.say('Your way out is sealed');});}else later(.8,()=>G.say('All of them are awake'));
    give({head:'Everyone is awake',text:'Get out',sub:S.way==='guard'?'Cut through the thin wall past the hall, or hold out in the vault and cut there':'Run for your hole, or hold out in the vault and cut a new one',icon:'escape',urgent:true,at:S.exits,label:'Way out'});}
  const climb=()=>{const q=p();phase('climb');q.held=true;q.dive=null;q.vx=q.vy=q.vz=0;S.cy=q.y;G.sound('thrustGo');G.orders.clear();G.shake(.4);};
  const blowWall=e=>{phase('vent');const q=p(),[dx]=e.dir;G.sound('cutDone');G.shake(1);G.slowT=.8;G.say('Hull breach');const g=new Set();for(const l of W.hash.values())for(const c of l)if(c.wall&&Math.abs((c.x0+c.x1)/2-e.wx)<.5&&Math.abs((c.z0+c.z1)/2-e.z)<2.1)g.add(c);for(const c of g)W.remove(c);S.wcut.open();for(let i=0;i<26;i++)W.chunk(e.wx,rnd(.5,3.5),e.z+rnd(-1.6,1.6),dx*rnd(6,24),rnd(-3,3),rnd(-4,4),rnd(.2,.7),pick([0x565f68,0x3a3f43]),i%2);sc().vent(e.room,e.wx,2.4,e.z,dx,0,5);S.ex=e;q.inv=3;};
  const outside=()=>{const q=p(),s=byId(S.ph==='vent'?(S.ex.dir[0]>0?'guard':'hall'):S.way)||spots[0],n=s.nv;S.from=s;for(const e of G.enemies)e.gone=true;G.boss=null;inside(false);G.pick.length=0;G.shots.length=0;sc().suck=null;q.held=false;sc().on=false;sc().enter();sc().adrift=true;Object.assign(q,{x:s.x+n.x*3,y:s.y+n.y*3-1,z:s.z+n.z*3,vx:n.x*26-4,vy:n.y*26,vz:n.z*26,pitch:clamp(Math.asin(n.y),-1.1,1),inv:2});if(Math.hypot(n.x,n.z)>.2)q.yaw=Math.atan2(n.x,n.z);G.camP.set(0,0,0);sc().flash=.22;G.sound('airRush');G.alarm=false;ship().punch(s.x,s.y,s.z,9,22,{dir:[n.x,n.y,n.z]});sc().blast(s.x,s.y,s.z,7,{safe:1});
    for(let i=0;i<20;i++)W.chunk(s.x,s.y,s.z,n.x*rnd(6,26)+rnd(-7,7),n.y*rnd(6,26)+rnd(-7,7),n.z*rnd(6,26)+rnd(-7,7),rnd(.2,.8),0x565f68,i%2);
    phase('out');S.left=17;give({head:'Out',text:'Get clear',sub:'It is about to jump',icon:'escape',urgent:true,time:17,trail:false,at:()=>[s.x+n.x*CLEAR,s.y+n.y*CLEAR,s.z+n.z*CLEAR],label:'Clear space',onFail(){}});
    for(let i=0;i<7+(th>>1);i++)later(.5+i*.45,()=>{if(S.ph!=='out')return;const e=sc().spawn(pick(racks.a).k,s.x+n.x*2,s.y+n.y*2,s.z+n.z*2);e.vx=n.x*22+rnd(-7,7);e.vy=n.y*22+rnd(-7,7);e.vz=n.z*22+rnd(-7,7);e.wake=.8;});};
  const away=()=>{const q=p(),s=S.from;return Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z);};
  // the ship goes, and everything is quiet
  const cinJump=()=>{phase('jump');const q=p();q.x=W.stern+110;q.y=W.mid+95;q.z=-300;q.vx=q.vy=q.vz=0;for(const e of G.enemies)e.gone=true;G.shots.length=0; // on the sunny side
    G.orders.clear();G.slowOn=false;S.ct=0;document.body.classList.add('cin');const d=new V3(q.x-180,q.y-W.mid,q.z).normalize();if(!Number.isFinite(d.x))d.set(0,1,0);d.x*=.4;d.y=Math.max(d.y,.15);d.normalize();const sx=new V3().crossVectors(UP,d).normalize();S.jd=d;
    G.cin=(c,rdt)=>{const t=S.ct+=rdt;c.position.set(q.x+d.x*5.6+sx.x*2.4,q.y+2+d.y*3.4,q.z+d.z*5.6+sx.z*2.4);const k=smooth(1.8,3.2,t);c.lookAt(S.gone?q.x+(300-q.x)*.3-t*3:120+k*90,S.gone?q.y-6:W.mid*.6,S.gone?q.z*.5:0);c.fov=60-Math.min(8,t);q.yaw=Math.atan2(-d.x,-d.z);};G.sound('mapOpen',null,.6);};
  const jumpStep=dt=>{const t=S.ct,g=ship().group,x0=W.stern,q=p(),d=S.jd;q.inv=1;q.vx=damp(q.vx,d.x*9,1,dt);q.vy=damp(q.vy,d.y*9,1,dt);q.vz=damp(q.vz,d.z*9,1,dt);const k=clamp((t-1.9)/1.15,0,1),st=1+k*k*k*9,mv=k>.55?Math.pow((k-.55)/.45,3)*9000:0;
    if(!S.gone){g.scale.x=W.plume.scale.x=st;g.position.x=x0*(1-st)+mv;W.plume.position.x=x0*(1-st)+mv;W.star.position.x=W.stern-20+mv;W.star.scale.setScalar(260+900*k);G.shakeV=Math.max(G.shakeV,.15+k*.5);for(let i=0;i<5;i++)if(Math.random()<k+.2)G.fx.add(P.SPARK,rnd(W.stern,700),W.mid+rnd(-90,90),rnd(-130,130),rnd(300,900)*(.2+k),0,0,.5,.2,.1,2,4,9);for(const o of T)o.g.visible=false;
      if(k>=1){S.gone=1;g.visible=W.plume.visible=W.star.visible=false;g.scale.x=.0001;sc().flash=1;G.sound('torpWarp');G.sound('finalBlast',null,.5);for(let i=0;i<40;i++){const a=rnd(6.28),r=rnd(4,90);G.fx.add(P.SPARK,rnd(-200,900),W.mid+Math.sin(a)*r,Math.cos(a)*r,rnd(200,700),0,0,rnd(.6,1.6),.3,.06,2,4,10);}G.fx.add(P.RING,300,W.mid,0,0,0,0,1.4,10,260,1,2.4,5,.8);for(const e of G.enemies)if(e.alive){e.jet=false;e.vt=0;}}}
    else{g.position.x=1e5;if(t>6.2&&!S.won){S.won=1;document.body.classList.remove('cin');G.win();}}};

  return{S,T,
    start(cp=0){S.stage=cp;const q=p();inside(false);G.cam.far=7000;G.cam.updateProjectionMatrix();if(cp<3&&W.gateD)W.gateD.locked=false;
      if(cp>0){q.give(2);q.give(3);}if(cp>1)q.give(5);
      if(cp<2){const s=sc();G.calm=false;q.yaw=HP;q.pitch=.02;q.vx=10;if(!cp){q.x=W.stern-STARN;q.y=W.mid+22;q.z=-20;q.give(2);q.give(3);S.chase=new Chase(G,{from:q.x,to:W.stern-75,y:q.y,z:0,seed:(op.seed||5)+3,threat:th,range:2150});phase('chase');S.waves=[.3,.56,.78];
          give({head:op.order||op.name||'Break-in',text:'Catch that ship',sub:'Fly through the blue rings. Dive to boost',icon:'go',at:()=>[W.stern-40,W.mid,0],label:op.name||'The ship',trail:false,time:hard>0?84:100,onFail:()=>lose('It jumped without you')});G.orders.gauge('Closing in',()=>S.chase.done);}
        else{q.x=W.stern-62;q.y=W.mid+30;q.z=-30;toHull(true);}s.enter();}
      else{const way=G.stats.way||'store';if(cp===2)enter(way);else{inside(true);S.way=way;S.vg=1;S.bon=1;S.cw=S.cb=1;const[hx,h,hz]=W.holes[way];if(way!=='guard'){S.hole=new Cutter(G,[hx,h-.06,hz],[0,-1,0],2.1).open();S.beam=beam(hx,h,hz);}opened(true);door.position.z=7.3;q.x=55;q.z=2;q.yaw=-HP;take(true);}}},
    key(k){if(k!=='KeyE')return false;if(S.ph==='hull'&&S.by){clamp1(S.by);return true;}if(S.ph==='run'&&S.ne?.own){climb();return true;}const e=prey();if(e){rip(e);return true;}return false;},
    draw(B2){const v=W.areas[1].vis&&!W.areas[1].gone;racks.draw(B2,!!v);if(!big.up&&v){pose(big.r,big.st||={x:0,y:.2,z:0,yaw:-HP,vx:0,vz:0,tilt:0,tx:0,tz:1,aim:new V3(-.8,-.6,0).normalize(),recL:0,recR:0},0);B2.draw(big.r);}},
    dispose(){G.cin=null;document.body.classList.remove('cin');},
    update(dt){S.t+=dt;S.sp-=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const q=p(),n=near(),cur=G.orders.cur;S.loop=null;
      // the light far away, and the engines
      const ds=Math.max(1,Math.hypot(q.x-W.stern,q.y-W.mid,q.z)),pl=W.plume;if(S.ph!=='jump'){const o=sc().on||!!G.cin&&G.space.on;pl.visible=W.star.visible=o;if(o){W.star.scale.setScalar(Math.max(70,Math.min(520,ds*.16)));const near=clamp((ds-260)/700,0,1),dim=S.ph==='hull'||S.ph==='clamp';W.star.material.opacity=clamp(.25+ds/1500,.25,1)*(dim?.22:1);pl.children.forEach((m,i)=>{m.material.uniforms.k.value=damp(m.material.uniforms.k.value,dim?.06:.45+.55*near,2,dt);m.scale.x=m.userData.l*(S.ph==='out'?1.5:1)*(1+.05*Math.sin(G.time*38+i*2));});}}
      guide();racks.update(dt);S.hole?.cool(dt);const hv=W.areas[1].vis&&!W.areas[1].gone;sweep(dt,hv);if(S.door!==undefined&&S.door<1){S.door=Math.min(1,S.door+dt*.42);const k=smooth(.12,1,S.door),h=smooth(0,.14,S.door);door.position.set(50.3-h*.45,3.35,k*7.3);door.rotation.x=k*7.3/3.3;if(Math.random()<dt*20)G.fx.sparks(50,.2,door.position.z,0,1,0,3);G.shakeV=Math.max(G.shakeV,.1);}

      if(S.ph==='chase'){const c=S.chase;c.update(dt);if(S.waves.length&&c.done>S.waves[0]){S.waves.shift();G.sound('alert');G.say('Here they come');jets(2+(th>2?1:0)+(hard>0?1:0),['trooper','hunter','trooper','wasp'],i=>[q.x+rnd(90,130),q.y+rnd(-22,22),q.z+(i%2?1:-1)*rnd(16,40)]);}
        cur?.set({count:`${Math.round(c.left)} m, ${Math.round(c.wind.x+q.vx)} m/s`});if(c.over&&q.alive){G.stats.rings=c.rings;G.orders.gauge();toHull();}}
      else if(S.ph==='hull'||S.ph==='clamp'){S.chase?.gone||S.chase?.update(dt);beacons(dt);
        if(S.ph==='hull'){let b=null,bd=1e9;for(const s of spots){const d=Math.hypot(s.x-q.x,s.y-q.y-1,s.z-q.z);if(d<bd){bd=d;b=s;}}S.by=bd<9?b:null;const c=S.by?'E: clamp on and cut':`${b.n}, ${WAYS[b.id][1]}`;if(cur&&(cur.label!==b.n||cur.count!==c))cur.set({label:b.n,count:c});if(S.by&&!S.hint){S.hint=1;G.say('Press E to clamp on');}
          if(S.sp<0&&n<4+(th>>1)){S.sp=rnd(8,12);jets(2,['trooper','hunter','wasp','trooper'],()=>[q.x+rnd(30,70),q.y+rnd(-20,30),q.z+rnd(-40,40)]);}}
        else{if(S.t<.8){const[y,keep,t]=S.face,k=1-Math.exp(-7*dt);q.yaw+=angDiff(keep??y,q.yaw)*k;q.pitch+=(t-q.pitch)*k;}S.loop='cutLoop';q.x=damp(q.x,S.hold.x,9,dt);q.y=damp(q.y,S.hold.y,9,dt);q.z=damp(q.z,S.hold.z,9,dt);q.vx=q.vy=q.vz=0;sc().bt=0;S.ck=(S.ck||0)+dt/9;S.cutter.set(S.ck,dt);G.shakeV=Math.max(G.shakeV,.08);cur?.set({progress:clamp(S.ck,0,1),count:`${Math.round(clamp(S.ck,0,1)*100)}% cut`});if(S.sp<0&&n<4){S.sp=rnd(4,6);const s=byId(S.way).nv;jets(1,['trooper','hunter'],()=>[q.x+s.x*40+rnd(-30,10),q.y+s.y*40+rnd(-14,14),q.z+s.z*40+rnd(-20,20)]);}if(S.ck>=1)fallIn();}}
      else if(S.ph==='drop'){const m=S.plate,h=W.holes[S.way][1];S.pv+=26*dt;if(!S.land){m.position.y-=S.pv*dt;m.rotation.set(Math.sin(S.t*3+S.pw)*.25,0,Math.cos(S.t*2.4)*.2);if(m.position.y<=.25){S.land=1;m.position.y=.2;m.rotation.set(.03,rnd(6),-.02);G.sound('land',null,1.5);G.sound('clank',null,1);G.shake(.5);G.fx.smoke(m.position.x,.2,m.position.z,12,2.2,.4);for(const e of[...G.enemies])if(e.under){const c=G.calm;G.kill(e,0,3,0,'gun');G.calm=c;G.say('Flattened');}}}
        if(S.t>.35&&q.held){S.fv=(S.fv||0)+17*dt;q.y-=S.fv*dt;if(q.y<=.35&&S.land){q.y=.35;q.held=false;q.vy=0;G.sound('hullStep');G.shake(.3);G.fx.smoke(q.x,.2,q.z,5,1,.3);goVault();if(S.way==='guard'){G.calm=false;G.alertAll();S.noticed=1;}}}}
      else if(S.ph==='sneak'||S.ph==='crack'){if(!S.loud){ // noise: running and diving near sleeping robots
          const v=Math.hypot(q.vx,q.vz),r=W.roomAt(q.x,q.z);if(r===B){S.noise+=dt*(q.dive?.9:v>4.2?.24:v>2.4?.05:-.22);if(!S.hn){S.hn=1;G.say('Walk softly');cur?.set({sub:'Hold aim to creep. Keep out of the lights',count:''});}}else S.noise-=dt*.3;S.noise=clamp(S.noise,0,1);if(S.noise>=1)loud('They heard you');
          // guards who notice must be stopped before the call gets out
          if(!S.loud&&!G.calm){if(!S.call){S.call=S.way==='guard'&&q.z*sd>18?34+th:11;S.ce=1;G.sound('spotted',null,.6);give({head:'Spotted',text:'Silence them',sub:'Before they wake the whole ship',icon:'kill',urgent:true,time:S.call,onFail:()=>loud('The alarm is out')});}
            else if(!G.enemies.some(e=>e.alive&&e.state!=='idle')){S.call=0;G.calm=true;G.alarm=false;G.say('Nobody heard');goVault();}}
          const e=prey();if(!!e!==!!S.pr){S.pr=e;if(!S.call)G.orders.cur?.set({count:e?'E: tear it apart':''});}}
        else wakeSome(8+(th>>1)+hard,.8);
        if(q.x>-2&&!S.vg)guards();
        const at=Math.hypot(q.x-48.4,q.z)<2.4&&q.alive&&!S.call;if(S.ph==='sneak'&&at){phase('crack');give({head:'The vault',text:'Crack the lock',sub:'Stay by the door',icon:'hold',at:[48.4,1.2,0],label:'Lock',urgent:S.loud});}
        if(S.ph==='crack'){if(S.call){}else{if(at){S.lk=(S.lk||0)+dt/(S.loud?10:9);door.children[0].rotation.x+=dt*.5*Math.sign(Math.sin(S.t*1.9));if(Math.random()<dt*12)G.fx.sparks(49.2,rnd(2.4,4.4),rnd(-1,1),-1,.3,0,3,[.5,.85,1],4);if((S.tk=(S.tk||0)-dt)<0){S.tk=.55;G.sound('headPing',null,.4);}}G.orders.cur?.set({progress:clamp(S.lk||0,0,1),count:at?'Turning':'Get back to the door'});if(S.lk>=1)unlock();}}}
      else if(S.ph==='open'){if(S.loud)wakeSome(6,.8);if(Math.hypot(q.x-57.5,q.z)<2&&S.door>.6)take();}
      else if(S.ph==='run'){q.ammo[gun].r=Math.max(q.ammo[gun].r,GUNS[gun].mag*2);wakeSome(7+(th>>1)+hard*3,.62);if((S.al=(S.al||0)-dt)<0){S.al=2.6;G.sound('alarm',null,.6);}
        let b=null,bd=1e9;for(const e of S.exits){const d=Math.hypot(e.x-q.x,e.z-q.z);if(d<bd){bd=d;b=e;}}S.ne=b&&bd<(b.own?3:5)?b:null;let txt=`${racks.left()} still climbing out`;if(S.ne?.own&&q.alive){climb();return;}
        for(const e of S.exits)if(e.cut){const on=S.ne===e&&q.alive;if(on){S.loop='cutLoop';e.k=(e.k||0)+dt/e.cut;if(S.wcut?.e!==e){S.wcut?.g.removeFromParent();S.wcut=new Cutter(G,[e.wx-e.dir[0]*.35,2.3,e.z],[-e.dir[0],0,0],1.9);S.wcut.e=e;}S.wcut.set(e.k,dt);txt='Cutting. Stay close';if(e.k>=1){blowWall(e);return;}}if(e===b)cur?.set({progress:e.k?clamp(e.k,0,1):null});}
        if(b&&cur&&(cur.label!==b.n||cur.count!==txt))cur.set({label:b.n,count:txt});}
      else if(S.ph==='climb'){const h=W.holes[S.way][1],k=S.t;q.held=true;q.inv=1;q.x=damp(q.x,W.holes[S.way][0],6,dt);q.z=damp(q.z,W.holes[S.way][2],6,dt);S.cy+=(4+k*22)*dt;q.y=Math.min(S.cy,h-1.6);q.pitch=damp(q.pitch,.5,3,dt);for(const s of[-.2,.2])G.fx.add(P.GLOW,q.x+s,q.y+.05,q.z,rnd(-1,1),-14,rnd(-1,1),.16,.2,.02,3.2,1.7,.6);if(S.cy>h-1)outside();}
      else if(S.ph==='vent'){const e=S.ex;if((q.x-e.wx)*e.dir[0]>1.2||S.t>3.4)outside();else{q.vz+=(e.z-q.z)*3*dt;q.vy+=(1.2-q.y)*3*dt;if(S.t>1.2)q.vx+=e.dir[0]*26*dt;}}
      else if(S.ph==='out'){S.left-=dt;const d=away();cur?.set({count:`${Math.max(0,Math.round(CLEAR-d))} m to go`});G.shakeV=Math.max(G.shakeV,.05+.12*(1-S.left/17));if(d>CLEAR||S.left<=0&&d>45)cinJump();else if(S.left<=0&&q.alive){sc().flash=1;lose('It took you with it');}}
      else if(S.ph==='jump')jumpStep(dt);}};
  function lose(t){const q=p();S.lost=t;G.stats.lost=t;G.say(t);q.inv=0;q.mod.god=false;q.hp=.01;q.hurt(99,q.x+1,q.z);}
}
