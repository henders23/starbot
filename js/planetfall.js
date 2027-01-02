// Planetfall: fall through the flak, break the flak line, climb the gun that is shooting down your fleet, turn it round
// and use it on the warship covering it, then run, because the warship is coming down on top of you.
// Three planets share one script: Big Ugly (scrap), Cold Comfort (ice) and Ember Gate (lava). What differs is in PLACE.
//   planetMap(w,op)     the level. +x is east: you land in the west, the gun stands in the east on two terraces (T1, T2 metres high)
//   planetScript(G,op)  the mission. Phases: fall, line, awe, climb, deck, gun, break, run, end
// Parts other missions may want: SkyShip (a warship in the sky over a planet that can be shot, split and dropped), Flak (a gun that
// fills the sky) and GreatGun (a 60 m gun that turns, fires and can be aimed by the player). All three are built in code or from ships/.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {U} from './gfx.js';
import {clamp,damp,lerp,rnd,pick,seeded,smooth,angDiff} from './util.js';
import {P} from './fx.js';
import {Spot} from './places/rooms.js';
import {outdoor,weather,horizon,far,fbm} from './places/land.js';
import {HULL,Ship,loadHull} from './breakup.js';
import {Target} from './space.js';

const HP=Math.PI/2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v=V(),u=V(),q0=new THREE.Quaternion(),UP=V(0,1,0);
const MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],RB=[.05,.85,0],GL=g=>[0,.5,g],BK=0x24272a,GR=0x6a7074;
const ss=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};

export const PLACE={
  ugly:{name:'Big Ugly',biome:'scrap',foes:[['raider',300,[215,128,-120]]],hits:3,mix:['trooper','trooper','hunter','trooper','crusher','hunter','trooper','reaper'],boss:'foreman',rain:9,
    paint:[0x7a6a52,0x3a342e,0x9a5a22],flak:[[-25,-21],[-25,18],[-5,-4],[13,-24],[13,21]]},
  comfort:{name:'Cold Comfort',biome:'ice',foes:[['machine',330,[225,140,110]]],hits:4,mix:['trooper','hunter','trooper','trooper','heavy','hunter','reaper','trooper'],
    paint:[0x77838a,0x2b3034,0x8a6a1c],flak:[[-25,-20],[-25,17],[-5,-2],[13,-23],[13,20]]},
  ember:{name:'Ember Gate',biome:'lava',foes:[['raider',270,[215,125,-125]],['machine',300,[235,150,105]]],hits:2,mix:['trooper','hunter','reaper','trooper','crusher','hunter','trooper','grinder'],boss:'marauder',rain:7,
    paint:[0x4a4442,0x1e1c1c,0x9a3418],flak:[[-27,-20],[-27,21],[-5,-9],[12,-23],[12,21]]}};
let turn=0;const KEYS=Object.keys(PLACE);
// from the title screen the three planets take turns: win one to see the next
export const placeOf=op=>PLACE[op.place]?op.place:op.planet||KEYS[turn%3];
export const loadPlanet=()=>Promise.all(['escort','raider','machine'].map(loadHull));

// ---------- the land ----------
const W0=150,D0=76,GX=50,T1=4.8,T2=9.6; // size of the fighting ground, where the gun stands, height of its two terraces
export const LZ=V(-54,0,0);
export function planetMap(w,op){const id=placeOf(op),C=PLACE[id],R=seeded((op.seed||7)%997+3),low=w.gfx.qn==='low',lava=id==='ember',ice=id==='comfort';w.pf=id;
  const cols=lava?[[-40,[[-29,-12],[-7,8],[13,29]]],[0,[[-29,-19],[-3,11],[18,30]]]]:[[-40,[[-27,-11],[-5,9],[15,29]]],[-18,[[-30,-15],[-9,5],[11,27]]],[2,[[-26,-8],[-2,13],[19,31]]]],banks=[];for(const[x,L]of cols)for(const[a,b]of L)for(const q of[0,5.4])banks.push([x+q,(a+b)/2,.85,(b-a)/2,1.45]);
  const amp=ice?1:lava?.95:.7,{r,B,hgt}=outdoor(w,C.biome,{name:C.name,size:[W0,D0],banks,hill:(x,z,e)=>{const k=clamp(e/22,0,1),q=1-Math.abs(fbm(x*.03+2,z*.03+7,4)*2-1);return k*k*(3-2*k)*(2.5+q*q*12)+Math.pow(clamp((e-40)/170,0,1),1.2)*(10+105*amp*Math.pow(1-Math.abs(fbm(x*.009+4,z*.009+3,6)*2-1),2.6));}});
  if(lava)r.th={...r.th,trim:0x15100e};
  const s=new Spot(w,r,{R}),g=r.g,T=B.rock[0];
  // ---- dressing, planet by planet ----
  const near=(x,z,d)=>C.flak.some(f=>Math.hypot(f[0]-x,f[1]-z)<d)||x>22&&Math.abs(z)<24||Math.hypot(x+54,z)<5,put=(t,L,ry=0,o)=>s.many(t,L.filter(q=>!near(q[0],q[1],3.6)),ry,o),scatter=(t,n,x0,x1,o)=>{for(let i=0,k=0;i<n&&k<200;k++){const x=x0+R()*(x1-x0),z=(R()-.5)*(D0-8);if(near(x,z,4.2)||!w.free(x,z)||banks.some(b=>Math.abs(x-b[0])<2.6&&Math.abs(z-b[1])<b[3]+1.6))continue;s.one(t,x,z,R()*6.28,{any:1,...o});i++;}};
  if(ice){scatter('spire',11,-68,20,{tint:0xd8ecf6});scatter('icerock',20,-70,20,{tint:0xd8ecf6});scatter('drill',2,-30,18);scatter('icicle',14,-70,18,{tint:0xd8ecf6});put('cryo',[[-20,3],[16,11]]);for(const[x,z]of[[-22,-8],[-8,13],[14,-9],[17,31],[-48,16],[-22,29]]){w.chaos.geyser(x,z,rnd(6,10));g.ring(x,.02,z,1.45,.22,0xa9c4d2,[0,.3,0],{rx:HP,s:26}).cyl(x,-.03,z,1.3,1.3,.08,0x0e2a38,[0,.1,.1],{s:24});}}
  else{scatter('rock',lava?15:9,-70,20,{tint:T});scatter('boulder',lava?13:7,-70,20,{tint:T});}
  if(!ice&&!lava){scatter('scrap',6,-66,18);scatter('container',9,-62,18);scatter('reel',5,-48,18);scatter('loader',3,-40,18);}
  if(lava)for(const[x0,x1,L]of[[-19,-12.6,[[-37.4,-25],[-18.5,-3.4],[3.4,18.5],[25,37.4]]],[17.2,21.6,[[-37.4,-5.6],[5.6,37.4]]]])for(const[a,b]of L){w.pool(r,x0,a,x1,b);w.light((x0+x1)/2,(a+b)/2,15,0xff5a1c,1.5);}
  scatter('hut',2,-30,18);scatter('container',4,-34,18);scatter('buggy',3,-34,18);scatter('tank',3,-34,18);scatter('silo',2,-10,18);scatter('barrel',12,-50,18);scatter('ammobox',6,-46,18);scatter('gas',5,-30,18);
  for(const[x,L]of cols)for(const[a,b]of L){const z=a+3+R()*(b-a-6);if(!near(x+2.7,z,3))s.pile(x+2.7,z,1+(R()*2|0));if(R()<.6)s.one('ammobox',x+2.7,b-2.2,0,{any:1});}
  // ---- two terraces that carry the gun ----
  const[c,d,tr]=C.paint,box=(x0,y0,z0,x1,y1,z1,col,m=MT,o={b:.16})=>g.box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,col,m,o),block=(x0,z0,x1,z1)=>{for(let j=Math.floor((z0-w.z0)*2);j<(z1-w.z0)*2;j++)for(let i=Math.floor((x0-w.x0)*2);i<(x1-w.x0)*2;i++)w.nav[j*w.nx+i]+=3;};
  const A=[30,-20,70,20],E=[38,-13,64,13],nn={nonav:true};w.solid(A[0],0,A[1],A[2],T1,A[3],nn);w.solid(E[0],T1,E[1],E[2],T2,E[3],nn);
  box(A[0],-.2,A[1],A[2],T1-.3,A[3],d,DK);box(A[0]-.2,T1-.5,A[1]-.2,A[2]+.2,T1,A[3]+.2,c);box(E[0],T1,E[1],E[2],T2-.3,E[3],d,DK);box(E[0]-.2,T2-.5,E[1]-.2,E[2]+.2,T2,E[3]+.2,c);
  // edges: painted, ribbed, and closed to robots looking for a way up
  for(const[x0,z0,x1,z1]of[[30,-20,31,-4],[30,4,31,20],[30,-20,70,-19],[30,19,70,20],[69,-20,70,20],[37.5,-13.5,38.5,13.5],[63.5,-13.5,64.5,13.5],[38,-13.5,54,-12.5],[58.5,-13.5,64,-12.5],[38,12.5,54,13.5],[58.5,12.5,64,13.5]])block(x0,z0,x1,z1);
  for(const[L,y0,y1]of[[A,0,T1],[E,T1,T2]]){const[x0,z0,x1,z1]=L;for(let x=x0+1;x<x1;x+=2.6)for(const z of[z0-.12,z1+.12])g.box(x,(y0+y1)/2-.2,z,.5,y1-y0-.5,.5,c,MT,{b:.08});for(let z=z0+1;z<z1;z+=2.6)for(const x of[x0-.12,x1+.12])if(!(x<x0&&y0===0&&Math.abs(z)<4.4))g.box(x,(y0+y1)/2-.2,z,.5,y1-y0-.5,.5,c,MT,{b:.08});
    for(const z of[z0+.35,z1-.35])g.box((x0+x1)/2,y1+.015,z,x1-x0-.6,.03,.3,tr,MT,{b:.004});for(const x of[x0+.35,x1-.35])g.box(x,y1+.015,0,.3,.03,z1-z0-.6,tr,MT,{b:.004});
    for(let x=x0+3;x<x1;x+=6)for(const z of[z0-.3,z1+.3])g.box(x,y1-.9,z,1.1,.12,.12,0xffb870,GL(4),{b:.02});for(let z=z0+3;z<z1;z+=6)for(const x of[x0-.3,x1+.3])if(Math.abs(z)>4.5||x>x0)g.box(x,y1-.9,z,.12,.12,1.1,0xffb870,GL(4),{b:.02});}
  for(let x=31.5;x<69;x+=2.4)for(let z=-18.6;z<19;z+=2.4)if(!(x>37&&x<65&&Math.abs(z)<14))g.box(x,T1+.012,z,2.3,.03,2.3,((x*5|0)+(z*3|0))%3?c:d,MT,{b:.006});for(let x=39.3;x<63.5;x+=2.4)for(let z=-11.8;z<12.5;z+=2.36)g.box(x,T2+.012,z,2.3,.03,2.26,((x*5|0)+(z*3|0))%3?c:d,MT,{b:.006});
  const stair=(x0,x1,z0,z1,y0,y1,n)=>{for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,y=y0+(y1-y0)*(i+1)/n;w.solid(a,y0,z0,x1,y,z1,nn);g.box((a+a+(x1-x0)/n)/2,(y0+y)/2,(z0+z1)/2,(x1-x0)/n,y-y0,z1-z0,i%2?d:c,DK,{b:.03}).box(a+.06,y-.03,(z0+z1)/2,.1,.08,z1-z0-.1,tr,MT,{b:.01});}};
  stair(20.4,30,-4,4,0,T1,10);block(20.4,-4.6,30.5,-4);block(20.4,4,30.5,4.6);for(const k of[-1,1]){box(20.2,0,k*4.35-.35,30,1,k*4.35+.35,c);w.solid(24,0,k*4.35-.35,30,T1+.7,k*4.35+.35,nn);g.box(27,T1*.72,k*4.35,6.4,T1*.72+1.4,.6,d,DK,{b:.1,t:[.94,1]});
    stair(45,54.6,k>0?13:-17,k>0?17:-13,T1,T2,10);w.solid(54.6,T1,k>0?13:-17,58.6,T2,k>0?17:-13,nn);box(54.6,T1,k>0?13:-17,58.6,T2,k>0?17:-13,d,DK);g.box(56.6,T2+.012,k*15,3.8,.03,3.8,c,MT,{b:.006});block(45,k>0?17:-17.5,59,k>0?17.5:-17);block(58.6,k>0?13:-17,59.1,k>0?17:-13);}
  // firing room: an open cab behind the gun with a console in it
  for(const k of[-1,1]){g.box(61.8,T2+1.6,k*3.9,3.4,3.2,.4,c,MT,{b:.08});w.solid(60.1,T2,k*3.9-.2,63.5,T2+3.2,k*3.9+.2,nn);block(60.1,k*3.9-.3,63.5,k*3.9+.3);}g.box(63.5,T2+1.6,0,.4,3.2,8.2,c,MT,{b:.08}).box(61.4,T2+3.45,0,4.9,.5,8.8,d,DK,{b:.16}).box(59.1,T2+3.4,0,.12,.14,7,0x6fe4ff,GL(3),{b:.02});w.solid(63.3,T2,-4,63.7,T2+3.2,4,nn);w.solid(59,T2+3.2,-4.4,63.8,T2+3.7,4.4,nn);
  g.box(62.3,T2+.55,0,1.2,1.1,3.4,BK,DK,{b:.1}).box(61.75,T2+1.25,0,.5,.1,3.2,GR,MT,{b:.03,rz:.5}).box(62.6,T2+1.75,0,.16,1,3.2,0x0c1a20,DK,{b:.04});for(let i=0;i<5;i++)g.box(62.5,T2+1.75,-1.25+i*.62,.03,.5+.2*(i%2),.5,i===2?0xff6a30:0x5fdcff,GL(2.4),{b:.02});w.solid(61.6,T2,-1.8,63,T2+1.2,1.8,nn);block(61.6,-1.8,63,1.8);block(43.2,-6.8,57,6.8);w.solid(44.4,T2,-5.6,55.8,T2+3,5.6,nn);
  for(const[x,z]of[[34,-16],[34,16],[67,-12],[67,12],[67,0],[41,-9.5],[41,9.5],[60,-10],[60,10]])w.light(x,z,10,0xffb070,1.3);
  // crates and barrels on the decks, for cover
  for(const[t,x,z]of[['crate',33,-9],['crate',33,-10.3],['crate',33.2,9.6],['barrel',35.6,-15],['barrel',35.8,15.4],['ammobox',34,-17.6],['ammobox',34,17.6],['container',42,-18],['container',41,18],['crate',61,-16.4],['crate',61,16.4],['barrel',67.6,-8],['barrel',67.6,8]])s.one(t,x,z,0,{any:1,y:T1+w.defH(t)});
  for(const[t,x,z]of[['crate',40,-11],['crate',40,11],['barrel',62,-11],['barrel',62,11],['ammobox',61,7],['ammobox',61,-7],['gas',58,-8.4],['gas',42,8.2]])s.one(t,x,z,0,{any:1,y:T2+w.defH(t)});
  // where loose things lie: the deck above ground level, if there is one here
  w.deck=(x,z)=>x>E[0]&&x<E[2]&&z>E[1]&&z<E[3]?T2:x>54.6&&x<58.6&&Math.abs(z)<17?T2:x>45&&x<54.6&&Math.abs(z)>13&&Math.abs(z)<17?T1+Math.min(10,Math.floor((x-45)/.96)+1)*.48:x>A[0]&&x<A[2]&&z>A[1]&&z<A[3]?T1:x>20.4&&x<=30&&Math.abs(z)<4?Math.min(10,Math.floor((x-20.4)/.96)+1)*.48:0;
  // ---- far away ----
  if(ice){far(w,'spire',hgt,60,92,210,[2.5,11],0xd2e6f0,.18,3);far(w,'icerock',hgt,46,84,140,[1.5,6],0xd2e6f0,.25,8);weather(w,{n:900,box:[30,16,30],wind:[-2.6,-1.5,1.4],col:0xffffff,size:.03,alpha:.85,gust:4});horizon(w,20,330,0xa0d0ff);}
  else{far(w,'rock',hgt,lava?60:34,92,230,[3,lava?13:9],T,.42,4);weather(w,lava?{n:520,box:[30,16,30],wind:[1.4,1.5,.8],col:0xff7a30,size:.03,alpha:.9,gust:3}:{n:420,box:[34,14,34],wind:[4,.1,1.6],col:0xc8b494,size:.02,alpha:.5,gust:5});horizon(w,26,330,lava?0xff7030:0xffb070);}
  if(!ice&&!lava){const Q=[[-70,-120,120,'escort'],[30,-112,90,'raider'],[-150,-30,150,'machine'],[-120,95,110,'raider'],[10,118,130,'escort'],[120,70,110,'raider'],[150,-60,140,'machine'],[-190,-130,190,'escort']].slice(0,low?4:8);for(const[x,z,L,k]of Q){const m=hullMesh(w,k,1,0x8a7258,.3);m.scale.setScalar(L);m.position.set(x,Math.max(0,hgt(x,z))+L*.03,z);m.rotation.set(R()*2-1,R()*6.28,R()*.7-.35);w.scene.add(m);}}
  // from high up the land would end in mid air, so a plain runs on under it into the haze
  {const f=w.look.fog,m=new THREE.Mesh(new THREE.CircleGeometry(880,40).rotateX(-HP),new THREE.MeshBasicMaterial({color:new THREE.Color(f.x,f.y,f.z),fog:false}));m.position.y=-9;w.scene.add(m);(w.off||=[]).push(()=>m.material.dispose());}
  w.start={x:LZ.x,z:LZ.z,yaw:HP};w.drops=[[[0,0]]];
  w.gun=new GreatGun(w,C.paint);
}

// ---------- ships in the sky ----------
// a picture of a hull, one draw call. haze: how much of the planet's air lies in front of it
const geos={};
function hullMat2(w,k,haze,tint,metal=.25){const H=HULL[k],m=new THREE.MeshStandardMaterial({map:H.map,normalMap:H.nm,roughness:.7,metalness:metal,color:tint,envMapIntensity:.35});hazeOn(m,haze);(w.off||=[]).push(()=>m.dispose());return m;}
function hazeOn(m,k){const was=m.onBeforeCompile,key=m.customProgramCacheKey?.()||'';m.onBeforeCompile=(s,r)=>{was?.call(m,s,r);s.uniforms.uAir=U.uFog;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uAir;').replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,uAir.rgb*1.1,1.-exp(-length(vViewPosition)*uAir.w*${k.toFixed(3)}));\n#include <opaque_fragment>`);};m.customProgramCacheKey=()=>key+'|air'+k;}
function hullMesh(w,k,haze,tint=0xa0a4a8,metal){if(!geos[k]){const H=HULL[k],g=geos[k]=new THREE.BufferGeometry(),A=(n,a,s)=>g.setAttribute(n,new THREE.BufferAttribute(a,s));A('position',H.p,3);A('normal',H.n,3);A('uv',H.uv,2);g.setIndex(new THREE.BufferAttribute(H.ix,1));g.computeBoundingSphere();}
  const m=new THREE.Mesh(geos[k],hullMat2(w,k,haze,tint,metal));m.userData.keep=true;return m;}

export class SkyShip{
  // o: {len, at:[x,y,z], yaw, full: true for one that can be hit and broken}
  constructor(w,kind,o){this.w=w;this.kind=kind;this.len=o.len;this.full=!!o.full;this.pos=V(...o.at);this.home=this.pos.clone();this.yaw=o.yaw||0;this.pitch=o.pitch||0;this.roll=0;this.t=rnd(9);this.hp=o.hp||3;this.max=this.hp;this.alive=true;
    if(this.full){const S=this.S=new Ship(w,kind,{len:o.len,pieces:w.gfx.qn==='low'?260:420,guts:w.gfx.qn!=='low',dense:[]});this.g=S.group;hazeOn(S.mesh.material,.16);for(const k in S.gut)if(S.gut[k])hazeOn(S.gut[k].mesh.material,.16);
      // the ship's own fires and blasts work in its own space; these carry them out to the world
      const p=V(),q=V();this.fx={add:(t,x,y,z,a,b,c,...r)=>{p.set(x,y,z).applyMatrix4(this.g.matrixWorld);q.set(a,b,c).applyQuaternion(this.g.quaternion);w.fx.add(t,p.x,p.y,p.z,q.x,q.y+2,q.z,...r);}};this.sg={cam:{position:V(0,0,0)},space:{blast:(x,y,z,r)=>{p.set(x,y,z).applyMatrix4(this.g.matrixWorld);w.fx.burst(p.x,p.y,p.z,Math.min(r,26),undefined,.5);}}};}
    else{this.g=hullMesh(w,kind,.16);this.g.scale.setScalar(o.len);w.scene.add(this.g);}this.place();}
  place(){this.g.position.copy(this.pos);this.g.rotation.set(this.roll,this.yaw,this.pitch,'YZX');this.g.updateMatrixWorld(true);}
  // a point on the ship, given as parts of its length: [0,0,0] is the middle, +x the bow
  at(x,y,z,o=V()){const k=this.full?this.len:1;return o.set(x*k,y*k,z*k).applyMatrix4(this.g.matrixWorld);}
  update(dt,G){this.t+=dt;if(!this.mv){this.pos.y=this.home.y+Math.sin(this.t*.3)*3;this.pos.x=this.home.x+Math.sin(this.t*.11)*this.len*.12;this.pos.z=this.home.z+Math.cos(this.t*.13)*this.len*.12;}else this.mv(dt);this.place();
    if(this.full){this.sg.cam.position.copy(G.cam.position).applyMatrix4(u_m.copy(this.g.matrixWorld).invert());this.S.update(dt,this.fx,this.sg);for(const B of this.S.bodies)if(B.fall)B.v.y-=B.fall*dt;}
    if(this.alive&&Math.random()<dt*8){const e=this.at(-.48,0,rnd(-.05,.05),v);this.w.fx.add(P.GLOW,e.x,e.y,e.z,0,0,0,.3,this.len*.03,this.len*.015,.8,1.6,2.6,.5);}}
  // where a shell going from a to b meets the hull, in the ship's own space; null for a miss
  hit(a,b){const M=u_m.copy(this.g.matrixWorld).invert(),p=a.clone().applyMatrix4(M),d=b.clone().applyMatrix4(M).sub(p),l=d.length();d.multiplyScalar(1/l);const H={t:l,c:null};this.S.ray(p.x,p.y,p.z,d.x,d.y,d.z,H);return H.c?p.addScaledVector(d,H.t):null;}
  dispose(){if(this.full)this.S.dispose();}
}
const u_m=new THREE.Matrix4();

// ---------- a flak gun: four barrels that fill the sky ----------
const FB=()=>{const g=new Geo(.3);g.cyl(0,-2.2,0,2.3,2.5,.5,BK,DK,{s:30}).cyl(0,-1.75,0,1.5,1.9,.6,0x5c5a48,MT,{s:28}).cyl(0,-1.1,0,1.05,1.2,.9,GR,MT,{s:24});for(let i=0;i<8;i++){const a=i*.785;g.box(Math.cos(a)*2.1,-1.85,Math.sin(a)*2.1,.4,.5,.4,0x8a6a1c,MT,{ry:-a,b:.05});}for(const k of[-1,1])g.box(k*1.9,-1.5,1,.7,1,1.2,0x4c5038,MT,{b:.08});return g;};
const FH=()=>{const g=new Geo(.3),o=0x6e6a50;g.box(0,0,-.2,2.2,1.4,2,o,MT,{b:.16}).box(0,.1,-1.5,1.7,1.1,.9,BK,DK,{b:.1}).box(0,.95,-.3,1,.5,1.2,o,MT,{b:.1}).box(0,1,.34,.5,.16,.06,0xff3a18,GL(7),{b:.02});for(const k of[-1,1]){g.box(k*1.3,0,.3,.14,1.7,2.4,o,MT,{b:.05}).box(k*1.45,.5,.2,.1,.5,1.1,0x8a3418,MT,{b:.03});for(const y of[-.32,.32])g.cyl(k*.62,y,2.2,.13,.18,2.6,0x3a3f42,[.8,.4,0],{rx:HP,s:14}).cyl(k*.62,y,4.1,.1,.11,1.6,0x3a3f42,[.85,.35,0],{rx:HP,s:12}).cyl(k*.62,y,4.95,.17,.17,.4,BK,CH,{rx:HP,s:12});}return g;};
export class Flak extends Target{
  constructor(G,x,z,S){super(G,{at:[x,2.4,z],h:[2.1,2.4,2.1],hp:620,n:'Flak gun',kind:'flak',geo:FB(),pts:1400000,boom:8,dead:()=>this.gone_()});this.S=S;const h=this.hd2=new THREE.Mesh(FH().build(),G.world.mProp);h.castShadow=true;h.position.y=.35;this.g.add(h);this.yw=rnd(6.28);this.pt=.9;this.fc=rnd(1.5);this.n=0;this.sc=rnd(3,6);}
  gone_(){const G=this.G,S=this.S;this.hd2.visible=false;G.world.flakHulk?.(this);for(let i=0;i<5;i++)G.dly.push({t:.15+i*.16,f:()=>G.fx.blast(this.x+rnd(-2,2),rnd(1,4),this.z+rnd(-2,2),rnd(2,4))});for(let i=0;i<14;i++)S.tracer(this.x,3,this.z,rnd(-40,40),rnd(20,80),rnd(-40,40),rnd(.3,1),.06,[9,4,1]);S.onFlak(this);}
  kill(a,b,c,quiet){super.kill(a,b,c,quiet);if(quiet)this.hd2.visible=false;}
  tick(dt){if(!this.alive){if(Math.random()<dt*9){const f=this.G.fx,d=rnd(.03,.07);f.add(P.SMOKE,this.x+rnd(-1,1),1.2,this.z+rnd(-1,1),rnd(.3,1.2),rnd(2,4),rnd(-.3,.3),rnd(4,7),1.6,6.5,d,d,d,.6,-.1,.2);f.fire(this.x+rnd(-1.4,1.4),.8,this.z+rnd(-1.4,1.4),1.4,1,1.6);}return;}
    this.update(dt);const G=this.G,S=this.S,p=G.player,h=this.hd2;
    // busy with the fleet, until somebody comes too close
    const d=Math.hypot(p.x-this.x,p.z-this.z),me=S.ph==='line'&&d<36&&d>7&&p.alive&&!G.cin,T=S.fleet[this.ti??=Math.random()*S.fleet.length|0];this.sc-=me?dt:0;
    const low=this.sc<1.3&&me,ty=low?Math.atan2(p.x-this.x,p.z-this.z):T?Math.atan2(T.pos.x-this.x,T.pos.z-this.z)+Math.sin(G.time*.7+this.x)*.3:this.yw,tp=low?.35:.85+Math.sin(G.time*.9+this.z)*.2;this.yw+=clamp(angDiff(ty,this.yw),-dt*2.4,dt*2.4);this.pt=damp(this.pt,tp,3,dt);h.rotation.set(-this.pt,this.yw,0,'YXZ');h.position.z=0;
    const c=Math.cos(this.pt),X=Math.sin(this.yw)*c,Y=Math.sin(this.pt),Z=Math.cos(this.yw)*c,ox=this.x+X*5,oy=2.75+Y*5,oz=this.z+Z*5;
    if(low){if(!this.wn){this.wn=1;G.sound('tele',this,1.3);this.tg=[0,1,2].map(i=>[p.x+p.vx*.6+rnd(-3.4,3.4)*(i?1:.2),p.z+p.vz*.6+rnd(-3.4,3.4)*(i?1:.2)]);this.tg.forEach(([x,z],i)=>S.shell([ox,oy,oz],x,z,1.25+i*.22,3.2,46));}if(this.sc<=0){this.sc=rnd(5,8)/G.diff.agg;this.wn=0;}}
    else if((this.fc-=dt)<0&&!S.hush){this.fc=this.n++%9<6?.13:rnd(.8,1.6);const a=rnd(-.03,.03),b=rnd(-.03,.03);S.tracer(ox,oy,oz,(X+a)*190,(Y+b)*190,(Z-a)*190,rnd(.9,1.5),.11,[9,4.2,1.1],(x,y,z)=>S.puff(x,y,z));G.fx.muzzle?.(ox,oy,oz,X,Y,Z,2.2,[1,.6,.3]);if(this.n%3===0)G.sound('flak',this,.8);}}
}

// ---------- the great gun ----------
// yaw and pit say where it points (yaw 0 is +z). fire() recoils and returns the muzzle. Set slew for how fast it follows ty, tp
export class GreatGun{
  constructor(w,[c,d,tr]){this.w=w;this.c=V(GX,T2,0);this.piv=V(GX,T2+8.2,0);this.len=58;const A=this.g=new THREE.Group();A.position.copy(this.c);w.scene.add(A);const add=(g,to=A)=>{const m=new THREE.Mesh(g.build(),w.mHull);m.castShadow=m.receiveShadow=true;to.add(m);return m;};
    const r=new Geo(.35);r.cyl(0,.6,0,7,7.3,1.2,d,DK,{s:48}).cyl(0,1.9,0,6.2,6.7,1.6,c,MT,{s:44}).ring(0,1.2,0,6.95,.22,tr,MT,{rx:HP,s:60});for(let i=0;i<20;i++){const a=i*.314;r.box(Math.cos(a)*6.7,1.3,Math.sin(a)*6.7,.7,1.3,1,i%2?c:d,MT,{ry:-a,b:.08});}
    for(const k of[-1,1]){r.box(k*4,6.6,-.6,1.8,8.6,8,c,MT,{b:.34,t:[.9,.6]}).box(k*5.05,6,-.4,.5,5,5,d,DK,{b:.12}).cyl(k*4.9,8.2,0,1.9,1.9,1.2,d,DK,{rz:HP,s:28}).cyl(k*5.55,8.2,0,1,1,.3,tr,MT,{rz:HP,s:24}).box(k*5.02,3.6,2.4,.1,.5,1.8,0xffc890,GL(2.4),{b:.02}).cyl(k*3.9,4,-4.6,.5,.5,3.6,GR,CH,{rx:.6,s:14});for(let i=0;i<5;i++)r.box(k*5.32,4.2+i*.8,-.4,.1,.4,4,BK,RB,{b:.03,rz:k*.3});}r.box(0,3.6,-3.6,6.6,2.4,2.6,d,DK,{b:.2}).box(0,5.2,-5.3,5,1.6,1.4,c,MT,{b:.18});add(r);
    const B=this.b=new THREE.Group();B.position.set(0,8.2,0);A.add(B);const b=new Geo(.4),T=(y,r0,r1,h,col,m=MT,o)=>b.cyl(0,y,0,r1,r0,h,col,m,{s:34,...o});
    T(-5.5,3.1,2.9,5,d,DK);T(-8.3,2.4,2.9,.8,BK,DK);T(3,3,2.75,13,c);T(20,2.3,1.95,22,c);T(42,1.9,1.5,24,c);T(53.4,2.2,2.2,4.6,d,DK);T(55.9,1.8,1.8,.5,0x141618,RB);for(let i=0;i<14;i++)T(1+i*3.7,3.2-i*.1,3.2-i*.1,.55,i%3?d:tr);
    for(const k of[-1,1]){b.cyl(k*2.9,12,0,.42,.42,20,GR,CH,{s:14}).box(k*2.9,-1,0,.9,5,3.6,c,MT,{b:.16}).cyl(0,12,k*2.9,.3,.3,18,GR,CH,{s:12});for(let i=0;i<5;i++)b.box(0,52+i*.8,k*2.12,2.1,.26,.3,BK,DK).box(k*2.12,52+i*.8,0,.3,.26,2.1,BK,DK);}const m=this.bm=add(b,B);m.rotation.x=HP;
    // coils that light up one after another before it fires
    this.gm=new THREE.MeshBasicMaterial({color:0x000000,toneMapped:false});this.coil=[];for(let i=0;i<9;i++){const q=new THREE.Mesh(new THREE.TorusGeometry(2.95-i*.11,.16,8,32),this.gm.clone());q.position.z=5+i*5;B.add(q);this.coil.push(q);}(w.off||=[]).push(()=>{this.gm.dispose();for(const q of this.coil)q.material.dispose();});
    this.yaw=this.ty=-2.19;this.pit=this.tp=.62;this.slew=.25;this.rec=0;this.ch=0;this.up=[];this.cols(true);this.pose();}
  dir(o=V()){const c=Math.cos(this.pit);return o.set(Math.sin(this.yaw)*c,Math.sin(this.pit),Math.cos(this.yaw)*c);}
  tip(k=this.len,o=V()){return this.dir(o).multiplyScalar(k).add(this.piv);}
  // the raised barrel is solid, so shots land on it and aircraft go round it
  cols(on){for(const c of this.up)this.w.remove(c);this.up=[];if(on)for(let k=10;k<this.len;k+=4){const p=this.tip(k,v);this.up.push(this.w.solid(p.x-2.2,p.y-2.4,p.z-2.2,p.x+2.2,p.y+2.4,p.z+2.2,{nonav:true}));}}
  aim(x,y,z){const dx=x-this.piv.x,dy=y-this.piv.y,dz=z-this.piv.z;this.ty=Math.atan2(dx,dz);this.tp=Math.atan2(dy,Math.hypot(dx,dz));}
  fire(){const f=this.w.fx,p=this.tip(this.len+2),d=this.dir();this.rec=1;this.ch=0;for(let i=0;i<4;i++)f.add(P.FLASH,p.x,p.y,p.z,0,0,0,.18,8+i*4,11+i*4,9,6,3);for(let i=0;i<30;i++){const k=rnd(5,38);f.add(P.SMOKE,p.x,p.y,p.z,d.x*k+rnd(-7,7),d.y*k+rnd(-7,7),d.z*k+rnd(-7,7),rnd(1.5,3.6),2,9.5,.5,.47,.43,.5,0,1.8);}for(let i=0;i<8;i++)f.add(P.FIRE,p.x,p.y,p.z,d.x*rnd(10,40)+rnd(-6,6),d.y*rnd(10,40)+rnd(-6,6),d.z*rnd(10,40)+rnd(-6,6),rnd(.25,.6),3,7,3,3,3,1,0,2);f.add(P.RING,p.x,p.y,p.z,0,0,0,.6,3,26,5,3.4,1.6,.8);f.light(this.c.x-10,T2+7,this.c.z,0xffc890,600,.35,60);
    for(let i=0;i<26;i++){const a=rnd(6.28),r=rnd(20,26);f.add(P.SMOKE,this.c.x+Math.cos(a)*r,.5,this.c.z+Math.sin(a)*r,Math.cos(a)*12,.8,Math.sin(a)*12,rnd(1.2,2.4),.8,4.5,.5,.46,.42,.35,0,1.4);}return{p,d};}
  update(dt){const s=this.slew*dt;this.vy=damp(this.vy||0,clamp(angDiff(this.ty,this.yaw)*2.4,-this.slew,this.slew),4,dt);this.yaw+=this.vy*dt;this.pit+=clamp((this.tp-this.pit)*2.4*dt,-s*.7,s*.7);this.rec=Math.max(0,this.rec-dt*.85);this.pose();
    const n=this.ch*9;this.coil.forEach((q,i)=>{const k=clamp(n-i,0,1);q.material.color.setRGB(7*k+.02,2.2*k+.02,.45*k+.02);});if(this.ch>.2&&Math.random()<dt*40*this.ch){const p=this.tip(this.len,v);this.w.fx.add(P.GLOW,p.x+rnd(-2,2),p.y+rnd(-2,2),p.z+rnd(-2,2),0,0,0,.25,1.4*this.ch,.1,5,1.8,.5);}}
  pose(){this.g.rotation.y=this.yaw;this.b.rotation.x=-this.pit;const k=this.rec*this.rec*5;this.b.position.set(0,8.2-Math.sin(this.pit)*k,-Math.cos(this.pit)*k);}
}
