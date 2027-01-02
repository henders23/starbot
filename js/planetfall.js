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
  ugly:{name:'Big Ugly',biome:'scrap',foes:[['raider',300,[215,128,-120]]],hits:7,mix:['trooper','trooper','hunter','trooper','crusher','hunter','trooper','reaper'],boss:'foreman',rain:9,
    paint:[0x7a6a52,0x3a342e,0x9a5a22],flak:[[-25,-21],[-25,18],[-5,-4],[13,-24],[13,21]]},
  comfort:{name:'Cold Comfort',biome:'ice',foes:[['machine',330,[225,140,110]]],hits:8,mix:['trooper','hunter','trooper','trooper','heavy','hunter','reaper','trooper'],
    paint:[0x77838a,0x2b3034,0x8a6a1c],flak:[[-25,-20],[-25,17],[-5,-2],[13,-23],[13,20]]},
  ember:{name:'Ember Gate',biome:'lava',foes:[['raider',270,[215,125,-125]],['machine',300,[235,150,105]]],hits:5,mix:['trooper','hunter','reaper','trooper','crusher','hunter','trooper','grinder'],boss:'marauder',rain:7,
    paint:[0x4a4442,0x1e1c1c,0x9a3418],flak:[[-27,-20],[-27,21],[-5,-9],[12,-23],[12,21]]}};
let turn=0;const KEYS=Object.keys(PLACE);
// from the title screen the three planets take turns: win one to see the next
export const placeOf=op=>PLACE[op.place]?op.place:op.planet||KEYS[turn%3];
export const loadPlanet=()=>Promise.all(['escort','raider','machine'].map(loadHull));

// ---------- the land ----------
const W0=150,D0=76,GX=50,T1=4.8,T2=9.6; // size of the fighting ground, where the gun stands, height of its two terraces
export const LZ=V(-54,0,0);
export function planetMap(w,op){const id=placeOf(op),C=PLACE[id],R=seeded((op.seed||7)%997+3),low=w.gfx.qn==='low',lava=id==='ember',ice=id==='comfort';w.planet=id;
  const cols=lava?[[-40,[[-29,-12],[-7,8],[13,29]]],[0,[[-29,-19],[-3,11],[18,30]]]]:[[-40,[[-27,-11],[-5,9],[15,29]]],[-18,[[-30,-15],[-9,5],[11,27]]],[2,[[-26,-8],[-2,13],[19,31]]]],banks=[];for(const[x,L]of cols)for(const[a,b]of L)for(const q of[0,5.4])banks.push([x+q,(a+b)/2,.85,(b-a)/2,1.45]);
  const amp=ice?1:lava?.95:.7,{r,B,hgt}=outdoor(w,C.biome,{name:C.name,size:[W0,D0],banks,hill:(x,z,e)=>{const k=clamp(e/22,0,1),q=1-Math.abs(fbm(x*.03+2,z*.03+7,4)*2-1);return k*k*(3-2*k)*(2.5+q*q*12)+Math.pow(clamp((e-40)/170,0,1),1.2)*(10+105*amp*Math.pow(1-Math.abs(fbm(x*.009+4,z*.009+3,6)*2-1),2.6));}});
  if(lava)r.th={...r.th,trim:0x15100e};
  const s=new Spot(w,r,{R}),g=r.g,T=B.rock[0];
  // ---- dressing, planet by planet ----
  const near=(x,z,d)=>x>10&&Math.abs(z)<8||C.flak.some(f=>Math.hypot(f[0]-x,f[1]-z)<d)||x>22&&Math.abs(z)<24||Math.hypot(x+54,z)<5,put=(t,L,ry=0,o)=>s.many(t,L.filter(q=>!near(q[0],q[1],3.6)),ry,o),scatter=(t,n,x0,x1,o)=>{for(let i=0,k=0;i<n&&k<200;k++){const x=x0+R()*(x1-x0),z=(R()-.5)*(D0-8);if(near(x,z,4.2)||!w.free(x,z)||banks.some(b=>Math.abs(x-b[0])<2.6&&Math.abs(z-b[1])<b[3]+1.6))continue;s.one(t,x,z,R()*6.28,{any:1,...o});i++;}};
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
  w.close=(x0,z0,x1,z1,n)=>{for(let j=Math.floor((z0-w.z0)*2);j<(z1-w.z0)*2;j++)for(let i=Math.floor((x0-w.x0)*2);i<(x1-w.x0)*2;i++)w.nav[j*w.nx+i]+=n;};
  const cu=w.cull.bind(w);w.cull=()=>cu(0,0); // one open place: the land stays drawn however high the camera is
  // edges: painted, ribbed, and closed to robots looking for a way up
  for(const[x0,z0,x1,z1]of[[30,-20,31,-4],[30,4,31,20],[30,-20,70,-19],[30,19,70,20],[69,-20,70,20],[37.5,-13.5,38.5,13.5],[63.5,-13.5,64.5,13.5],[38,-13.5,54,-12.5],[58.5,-13.5,64,-12.5],[38,12.5,54,13.5],[58.5,12.5,64,13.5]])block(x0,z0,x1,z1);
  for(const[L,y0,y1]of[[A,0,T1],[E,T1,T2]]){const[x0,z0,x1,z1]=L;for(let x=x0+1;x<x1;x+=2.6)for(const z of[z0-.12,z1+.12])g.box(x,(y0+y1)/2-.2,z,.5,y1-y0-.5,.5,c,MT,{b:.08});for(let z=z0+1;z<z1;z+=2.6)for(const x of[x0-.12,x1+.12])if(!(x<x0&&y0===0&&Math.abs(z)<4.4))g.box(x,(y0+y1)/2-.2,z,.5,y1-y0-.5,.5,c,MT,{b:.08});
    for(const z of[z0+.35,z1-.35])g.box((x0+x1)/2,y1+.015,z,x1-x0-.6,.03,.3,tr,MT,{b:.004});for(const x of[x0+.35,x1-.35])g.box(x,y1+.015,0,.3,.03,z1-z0-.6,tr,MT,{b:.004});
    for(let x=x0+3;x<x1;x+=6)for(const z of[z0-.3,z1+.3])g.box(x,y1-.9,z,1.1,.12,.12,0xffb870,GL(4),{b:.02});for(let z=z0+3;z<z1;z+=6)for(const x of[x0-.3,x1+.3])if(Math.abs(z)>4.5||x>x0)g.box(x,y1-.9,z,.12,.12,1.1,0xffb870,GL(4),{b:.02});}
  for(let x=31.5;x<69;x+=2.4)for(let z=-18.6;z<19;z+=2.4)if(!(x>37&&x<65&&Math.abs(z)<14))g.box(x,T1+.012,z,2.3,.03,2.3,((x*5|0)+(z*3|0))%3?c:d,MT,{b:.006});for(let x=39.3;x<63.5;x+=2.4)for(let z=-11.8;z<12.5;z+=2.36)g.box(x,T2+.012,z,2.3,.03,2.26,((x*5|0)+(z*3|0))%3?c:d,MT,{b:.006});
  // the walls are machinery: blast doors, vents, pipes, shell racks and work lights, so the gun looks lived in from the ground
  {const wall=(x,z,nx,nz,y0,H,L,k)=>{const ax=nx?0:1,at=(a,o,y,la,h,de,col,m,b=.05)=>g.box(x+nx*o+(ax?a:0),y0+y,z+nz*o+(ax?0:a),ax?la:de,h,ax?de:la,col,m,{b});
      if(k===0){at(0,.16,H*.42,4,H*.8,.3,BK,DK);for(const q of[-.95,.95])at(q,.3,H*.4,1.8,H*.72,.2,c,MT,.08);at(0,.42,H*.4,.1,H*.7,.1,tr,MT);at(0,.36,H*.86,3,.14,.14,0x6fe4ff,GL(3),.02);for(let i=0;i<6;i++)at(-1.75+i*.7,.34,.14,.36,.24,.3,i%2?BK:0xc8961c,MT,.02);}
      else if(k===1){for(let i=0;i<7;i++)at(0,.22,H*.25+i*.3,3.2,.13,.34,i%2?BK:d,DK,.02);at(0,.14,H*.25+.9,3.6,2.3,.2,GR,MT);at(0,.1,H*.25+.9,3,1.9,.24,0xff7a28,GL(1.1),.02);}
      else if(k===2){for(let i=0;i<5;i++)g.cyl(x+nx*.55+(ax?i*.6-1.2:0),y0+.95,z+nz*.55+(ax?0:i*.6-1.2),.2,.24,1.5,0x9a6a24,CH,{s:12}).cyl(x+nx*.55+(ax?i*.6-1.2:0),y0+1.9,z+nz*.55+(ax?0:i*.6-1.2),.03,.2,.45,0x6a2a18,MT,{s:12});at(0,.5,.16,3.4,.26,.9,BK,DK);at(0,.5,1.35,3.4,.1,.7,GR,MT,.02);}
      else{for(const q of[-.5,.1,.6])g.cyl(x+nx*.35+(ax?q:0),y0+H/2-.2,z+nz*.35+(ax?0:q),.16,.16,H-.6,q>.5?tr:GR,CH,{s:12});at(.1,.35,H*.55,1.9,.5,.5,BK,DK);}
    };
    for(const k of[-1,1]){for(const[a,t]of[[36,3],[41,0],[47,2],[51.5,1],[56.5,3],[61,0],[66,1]])wall(a,k*20.2,0,k,0,T1,5,t);for(const[a,t]of[[8,2],[12.6,1],[17,3]])wall(29.8,k*a,-1,0,0,T1,5,t);for(const[a,t]of[[41,1],[62,3]])wall(a,k*13.2,0,k,T1,T2-T1,4,t);wall(37.8,k*9,-1,0,T1,T2-T1,4,1);wall(64.2,k*9,1,0,T1,T2-T1,4,3);}wall(37.8,0,-1,0,T1,T2-T1,4,0);wall(64.2,0,1,0,T1,T2-T1,4,0);
    for(const k of[-1,1])for(const y of[T1*.84,T1*.84+.3])g.cyl(50,y,k*20.62,.11,.11,38,y>4.2?tr:GR,CH,{rz:HP,s:10});}
  // lift pads on the ground throw you up to the first terrace, so a fall costs seconds rather than a walk round
  w.pads=[];for(const[x,ux]of[[36,36],[66.3,66.3]])for(const k of[-1,1]){const z=k*24.4;g.cyl(x,.1,z,1.5,1.7,.2,BK,DK,{s:30}).cyl(x,.22,z,1.15,1.15,.06,0x58e8ff,GL(2.2),{s:30}).ring(x,.24,z,1.4,.08,tr,MT,{rx:HP,s:30});for(const q of[-1,1])g.box(x+q*1.75,.7,z,.22,1.4,.5,c,MT,{b:.05}).box(x+q*1.62,1.15,z,.05,.35,.3,0x58e8ff,GL(3),{b:.02});w.pads.push({x,z,tx:ux,tz:k*16.9,k});}
  // a parapet on three sides; the front is open, which is the quick way down
  for(const[x0,z0,x1,z1]of[[33,-20,70,-19.6],[33,19.6,70,20],[69.6,-20,70,20]]){w.solid(x0,T1,z0,x1,T1+1.05,z1,nn);box(x0,T1,z0,x1,T1+.95,z1,d,DK,{b:.08});box(x0-.06,T1+.95,z0-.06,x1+.06,T1+1.07,z1+.06,c,MT,{b:.04});}
  const stair=(x0,x1,z0,z1,y0,y1,n)=>{for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,y=y0+(y1-y0)*(i+1)/n;w.solid(a,y0,z0,x1,y,z1,nn);g.box((a+a+(x1-x0)/n)/2,(y0+y)/2,(z0+z1)/2,(x1-x0)/n,y-y0,z1-z0,i%2?d:c,DK,{b:.03}).box(a+.06,y-.03,(z0+z1)/2,.1,.08,z1-z0-.1,tr,MT,{b:.01});}};
  stair(20.4,30,-4,4,0,T1,10);block(20.4,-4.6,30.5,-4);block(20.4,4,30.5,4.6);for(const k of[-1,1]){box(20.2,0,k*4.35-.35,30,1,k*4.35+.35,c);w.solid(24,0,k*4.35-.35,30,T1+.7,k*4.35+.35,nn);g.box(27,T1*.72,k*4.35,6.4,T1*.72+1.4,.6,d,DK,{b:.1,t:[.94,1]});
    stair(45,54.6,k>0?13:-17,k>0?17:-13,T1,T2,10);w.solid(54.6,T1,k>0?13:-17,58.6,T2,k>0?17:-13,nn);box(54.6,T1,k>0?13:-17,58.6,T2,k>0?17:-13,d,DK);g.box(56.6,T2+.012,k*15,3.8,.03,3.8,c,MT,{b:.006});block(45,k>0?17:-17.5,59,k>0?17.5:-17);block(58.6,k>0?13:-17,59.1,k>0?17:-13);}
  // firing room: an open cab behind the gun with a console in it
  for(const k of[-1,1]){g.box(61.8,T2+1.6,k*3.9,3.4,3.2,.4,c,MT,{b:.08});w.solid(60.1,T2,k*3.9-.2,63.5,T2+3.2,k*3.9+.2,nn);block(60.1,k*3.9-.3,63.5,k*3.9+.3);}g.box(63.5,T2+1.6,0,.4,3.2,8.2,c,MT,{b:.08}).box(61.4,T2+3.45,0,4.9,.5,8.8,d,DK,{b:.16}).box(59.1,T2+3.4,0,.12,.14,7,0x6fe4ff,GL(3),{b:.02});w.solid(63.3,T2,-4,63.7,T2+3.2,4,nn);w.solid(59,T2+3.2,-4.4,63.8,T2+3.7,4.4,nn);
  g.box(62.3,T2+.55,0,1.2,1.1,3.4,BK,DK,{b:.1}).box(61.75,T2+1.25,0,.5,.1,3.2,GR,MT,{b:.03,rz:.5}).box(62.6,T2+1.75,0,.16,1,3.2,0x0c1a20,DK,{b:.04});for(let i=0;i<5;i++)g.box(62.5,T2+1.75,-1.25+i*.62,.03,.5+.2*(i%2),.5,i===2?0xff6a30:0x5fdcff,GL(2.4),{b:.02});w.solid(61.6,T2,-1.8,63,T2+1.2,1.8,nn);block(61.6,-1.8,63,1.8);block(43.2,-6.8,57,6.8);w.solid(44.4,T2,-5.6,55.8,T2+3,5.6,nn);
  for(const[x,z]of[[34,-16],[34,16],[67,-12],[67,12],[67,0],[41,-9.5],[41,9.5],[60,-10],[60,10]])w.light(x,z,10,0xffb070,1.3);
  // crates and barrels on the decks, for cover
  for(const[t,x,z]of[['crate',33,-9],['crate',33,-10.3],['crate',33.2,9.6],['barrel',35.6,-15],['barrel',35.8,15.4],['ammobox',32.6,-13],['ammobox',32.6,13],['crate',68.6,2.2],['crate',68.6,-2.4],['crate',39.5,-18.2],['crate',39.5,18.2],['crate',61,-16.4],['crate',61,16.4],['barrel',67.6,-8],['barrel',67.6,8]])s.one(t,x,z,0,{any:1,y:T1+w.defH(t)});
  for(const[t,x,z]of[['crate',40,-11],['crate',40,11],['barrel',62,-11],['barrel',62,11],['ammobox',61,7],['ammobox',61,-7],['gas',58,-8.4],['gas',42,8.2]])s.one(t,x,z,0,{any:1,y:T2+w.defH(t)});
  // where loose things lie: the deck above ground level, if there is one here
  w.lvl=(x,z)=>x>E[0]&&x<E[2]&&z>E[1]&&z<E[3]?T2:x>54.6&&x<58.6&&Math.abs(z)<17?T2:x>45&&x<54.6&&Math.abs(z)>13&&Math.abs(z)<17?T1+Math.min(10,Math.floor((x-45)/.96)+1)*.48:x>A[0]&&x<A[2]&&z>A[1]&&z<A[3]?T1:x>20.4&&x<=30&&Math.abs(z)<4?Math.min(10,Math.floor((x-20.4)/.96)+1)*.48:0;
  // ---- far away ----
  if(ice){far(w,'spire',hgt,60,92,210,[2.5,11],0xd2e6f0,.18,3);far(w,'icerock',hgt,46,84,140,[1.5,6],0xd2e6f0,.25,8);weather(w,{n:900,box:[30,16,30],wind:[-2.6,-1.5,1.4],col:0xffffff,size:.03,alpha:.85,gust:4});horizon(w,20,330,0xa0d0ff);}
  else{far(w,'rock',hgt,lava?60:34,92,230,[3,lava?13:9],T,.42,4);weather(w,lava?{n:520,box:[30,16,30],wind:[1.4,1.5,.8],col:0xff7a30,size:.03,alpha:.9,gust:3}:{n:420,box:[34,14,34],wind:[4,.1,1.6],col:0xc8b494,size:.02,alpha:.5,gust:5});horizon(w,26,330,lava?0xff7030:0xffb070);}
  if(!ice&&!lava){const Q=[[-70,-120,120,'escort'],[30,-112,90,'raider'],[-150,-30,150,'machine'],[-120,95,110,'raider'],[10,118,130,'escort'],[120,70,110,'raider'],[150,-60,140,'machine'],[-190,-130,190,'escort']].slice(0,low?4:8);for(const[x,z,L,k]of Q){const m=hullMesh(w,k,1,0x8a7258,.3);m.scale.setScalar(L);m.position.set(x,Math.max(0,hgt(x,z))+L*.03,z);m.rotation.set(R()*2-1,R()*6.28,R()*.7-.35);w.scene.add(m);}}
  // from high up the land would end in mid air, so a plain runs on under it into the haze
  {const gc=new THREE.Color(B.ground[0]).lerp(new THREE.Color(B.rock[0]),.5).multiplyScalar(.5),m=new THREE.Mesh(new THREE.RingGeometry(300,860,48).rotateX(-HP),new THREE.ShaderMaterial({uniforms:{uFog:U.uFog,g:{value:gc}},vertexShader:'varying vec3 p;void main(){vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 p;uniform vec4 uFog;uniform vec3 g;void main(){gl_FragColor=vec4(mix(g,uFog.rgb,max(1.-exp(-length(p)*uFog.w*1.15),smoothstep(420.,800.,length(p)))),1.);}'}));m.position.y=-9;w.scene.add(m);const lo=new THREE.Mesh(new THREE.SphereGeometry(600,32,8,0,6.3,HP,HP),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{uFog:U.uFog},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',fragmentShader:'varying vec3 p;uniform vec4 uFog;void main(){gl_FragColor=vec4(uFog.rgb,1.);}'}));lo.frustumCulled=false;lo.renderOrder=-4;w.scene.add(lo);(w.off||=[]).push(()=>{m.material.dispose();lo.material.dispose();});}
  w.start={x:LZ.x,z:LZ.z,yaw:HP};w.drops=[[[0,0]]];
  w.gun=new GreatGun(w,C.paint);
}

// ---------- ships in the sky ----------
// a picture of a hull, one draw call. haze: how much of the planet's air lies in front of it
const geos={};
function hullMat2(w,k,haze,tint,metal=.25){const H=HULL[k],m=new THREE.MeshStandardMaterial({map:H.map,normalMap:H.nm,roughness:.7,metalness:metal,color:tint,envMapIntensity:.8});hazeOn(m,haze);(w.off||=[]).push(()=>m.dispose());return m;}
function hazeOn(m,k,sun){const was=m.onBeforeCompile,key=m.customProgramCacheKey?.()||'';m.onBeforeCompile=(s,r)=>{was?.call(m,s,r);s.uniforms.uAir=U.uFog;if(s.uniforms.uSunC&&sun){s.uniforms.uSunC={value:sun.c};s.uniforms.uSunD={value:sun.d};}s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uAir;').replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,uAir.rgb*.85,1.-exp(-length(vViewPosition)*uAir.w*${k.toFixed(3)}));\n#include <opaque_fragment>`);};m.customProgramCacheKey=()=>key+'|air'+k;}
function hullMesh(w,k,haze,tint=0xa0a4a8,metal){if(!geos[k]){const H=HULL[k],g=geos[k]=new THREE.BufferGeometry(),A=(n,a,s)=>g.setAttribute(n,new THREE.BufferAttribute(a,s));A('position',H.p,3);A('normal',H.n,3);A('uv',H.uv,2);g.setIndex(new THREE.BufferAttribute(H.ix,1));g.computeBoundingSphere();}
  const m=new THREE.Mesh(geos[k],hullMat2(w,k,haze,tint,metal));m.userData.keep=true;return m;}

export class SkyShip{
  // o: {len, at:[x,y,z], yaw, full: true for one that can be hit and broken}
  constructor(w,kind,o){this.w=w;this.kind=kind;this.len=o.len;this.full=!!o.full;this.pos=V(...o.at);this.home=this.pos.clone();this.yaw=o.yaw||0;this.pitch=o.pitch||0;this.roll=0;this.t=rnd(9);this.hp=o.hp||3;this.max=this.hp;this.alive=true;
    if(this.full){const S=this.S=new Ship(w,kind,{len:o.len,pieces:w.gfx.qn==='low'?260:420,guts:w.gfx.qn!=='low',dense:[]});this.g=S.group;const L=w.look,sun={c:new THREE.Color(L.sunC).multiplyScalar(L.sunI*.55),d:V(...L.sun).normalize()};hazeOn(S.mesh.material,.08,sun);for(const k in S.gut)if(S.gut[k])hazeOn(S.gut[k].mesh.material,.08,sun);
      // the ship's own fires and blasts work in its own space; these carry them out to the world
      const p=V(),q=V();this.fx={add:(t,x,y,z,a,b,c,...r)=>{p.set(x,y,z).applyMatrix4(this.g.matrixWorld);q.set(a,b,c).applyQuaternion(this.g.quaternion);w.fx.add(t,p.x,p.y,p.z,q.x,q.y+2,q.z,...r);}};this.sg={cam:{position:V(0,0,0)},space:{blast:(x,y,z,r)=>{p.set(x,y,z).applyMatrix4(this.g.matrixWorld);w.fx.burst(p.x,p.y,p.z,Math.min(r,26),undefined,.5);}}};}
    else{this.g=hullMesh(w,kind,.08,0xb8bcc0);this.g.scale.setScalar(o.len);w.scene.add(this.g);}this.place();}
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
const FS=()=>{const g=new Geo(.3);g.cyl(0,-2.2,0,2.4,2.6,.5,BK,DK,{s:30}).cyl(0,-1.7,0,.9,1.8,.7,0x1c1a18,RB,{s:9});for(let i=0;i<7;i++){const a=i*.9;g.box(Math.cos(a)*1.5,-1.5,Math.sin(a)*1.5,.5,1.1+.4*(i%3),.3,0x26221e,RB,{ry:-a,rx:.5,rz:.3*(i%2),b:.05});}return g;};
const FH=()=>{const g=new Geo(.3),o=0x6e6a50;g.box(0,0,-.2,2.2,1.4,2,o,MT,{b:.16}).box(0,.1,-1.5,1.7,1.1,.9,BK,DK,{b:.1}).box(0,.95,-.3,1,.5,1.2,o,MT,{b:.1}).box(0,1,.34,.5,.16,.06,0xff3a18,GL(7),{b:.02});for(const k of[-1,1]){g.box(k*1.3,0,.3,.14,1.7,2.4,o,MT,{b:.05}).box(k*1.45,.5,.2,.1,.5,1.1,0x8a3418,MT,{b:.03});for(const y of[-.32,.32])g.cyl(k*.62,y,2.2,.13,.18,2.6,0x3a3f42,[.8,.4,0],{rx:HP,s:14}).cyl(k*.62,y,4.1,.1,.11,1.6,0x3a3f42,[.85,.35,0],{rx:HP,s:12}).cyl(k*.62,y,4.95,.17,.17,.4,BK,CH,{rx:HP,s:12});}return g;};
export class Flak extends Target{
  constructor(G,x,z,S){super(G,{at:[x,2.4,z],h:[2.1,2.4,2.1],hp:620,n:'Flak gun',kind:'flak',geo:FB(),stump:FS(),pts:1400000,boom:8,dead:()=>this.gone_()});this.S=S;const h=this.hd2=new THREE.Mesh(FH().build(),G.world.mProp);h.castShadow=true;h.position.y=.35;this.g.add(h);this.yw=rnd(6.28);this.pt=.9;this.fc=rnd(1.5);this.n=0;this.sc=rnd(3,6);}
  gone_(){const G=this.G,S=this.S;this.hd2.visible=false;G.world.flakHulk?.(this);for(let i=0;i<5;i++)G.dly.push({t:.15+i*.16,f:()=>G.fx.blast(this.x+rnd(-2,2),rnd(1,4),this.z+rnd(-2,2),rnd(2,4))});for(let i=0;i<14;i++)S.tracer(this.x,3,this.z,rnd(-40,40),rnd(20,80),rnd(-40,40),rnd(.3,1),.06,[9,4,1]);S.onFlak(this);}
  kill(a,b,c,quiet){super.kill(a,b,c,quiet);if(quiet)this.hd2.visible=false;}
  tick(dt){if(!this.alive){if(Math.random()<dt*9){const f=this.G.fx,d=rnd(.03,.07);f.add(P.SMOKE,this.x+rnd(-1,1),1.2,this.z+rnd(-1,1),rnd(.3,1.2),rnd(2,4),rnd(-.3,.3),rnd(4,7),1.6,6.5,d,d,d,.6,-.1,.2);f.fire(this.x+rnd(-1.4,1.4),.8,this.z+rnd(-1.4,1.4),1.4,1,1.6);}return;}
    this.update(dt);const G=this.G,S=this.S,p=G.player,h=this.hd2;
    // busy with the fleet, until somebody comes too close
    const d=Math.hypot(p.x-this.x,p.z-this.z),me=S.ph==='line'&&d<36&&d>7&&p.alive&&!G.cin,T=S.fleet[this.ti??=Math.random()*S.fleet.length|0];this.sc-=me?dt:0;
    const low=this.sc<1.3&&me,ty=low?Math.atan2(p.x-this.x,p.z-this.z):T?Math.atan2(T.pos.x-this.x,T.pos.z-this.z)+Math.sin(G.time*.7+this.x)*.3:this.yw,tp=low?.35:.85+Math.sin(G.time*.9+this.z)*.2;this.yw+=clamp(angDiff(ty,this.yw),-dt*2.4,dt*2.4);this.pt=damp(this.pt,tp,3,dt);h.rotation.set(-this.pt,this.yw,0,'YXZ');h.position.z=0;
    const c=Math.cos(this.pt),X=Math.sin(this.yw)*c,Y=Math.sin(this.pt),Z=Math.cos(this.yw)*c,ox=this.x+X*5,oy=2.75+Y*5,oz=this.z+Z*5;
    if(low){if(!this.wn){this.wn=1;G.sound('tele',this,1.3);this.tg=[0,1,2].map(i=>[p.x+p.vx*.6+rnd(-3.4,3.4)*(i?1:.2),p.z+p.vz*.6+rnd(-3.4,3.4)*(i?1:.2)]);this.tg.forEach(([x,z],i)=>S.shell([ox,oy,oz],x,z,1.25+i*.22,3.2,28));}if(this.sc<=0){this.sc=rnd(5,8)/G.diff.agg;this.wn=0;}}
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


// ---------- the mission ----------
// Checkpoints: 0 the fall, 1 the climb, 2 the firing room, 3 the run
const CSS=`.pfsky #ret,.pfsky #arm,.pfgun #ret,.pfgun #arm,.pfgun #vit{display:none!important}#pf{position:fixed;inset:0;pointer-events:none;display:none;z-index:1}.pfgun #pf{display:block}
#pf svg{position:absolute;left:50%;top:50%;width:440px;height:440px;margin:-220px;overflow:visible}#pf .ln{fill:none;stroke:#ffb04a;stroke-width:1.6;opacity:.85}#pf .ld{fill:none;stroke:#ffb04a;stroke-width:5;opacity:.95}#pf .ld.ok{stroke:#8fe9ff}#pfp{position:absolute;width:34px;height:34px;margin:-17px;border:2.5px solid #ffb04a;border-radius:50%}#pfp.ok{border-color:#8fe9ff;background:#8fe9ff2a}
#pf p{position:absolute;left:0;right:0;bottom:7%;margin:0;text-align:center;font:600 15px 'IBM Plex Mono',monospace;color:#efe9dc;text-shadow:0 1px 4px #000}`;
const HTML='<svg viewBox="-220 -220 440 440"><path class="ln" d="M-200-60v-50a90 90 0 0 1 60-50M200-60v-50a90 90 0 0 0-60-50M-200 60v50a90 90 0 0 0 60 50M200 60v50a90 90 0 0 1-60 50M-26 0h-34M26 0h34M0 26v90M-9 50h18M-7 74h14M-5 98h10"/><circle class="ln" r="2.5"/><circle class="ld" id="pfl" r="120" pathLength="100" transform="rotate(-90)"/></svg><div id="pfp"></div><p>Left button fires the great gun. Hold the right button to shoot down missiles</p>';
export function planetScript(G,op){const W=G.world,id=W.planet,C=PLACE[id],gun=W.gun,lowQ=G.g.qn==='low',hard=(op.threat||3)-3+(op.sector||0)*.5,more=op.foes||1,fx=G.fx,base=W.look.fog.w;
  const S={ph:'',t:0,fleet:[],foes:[],flak:[],rain:C.rain||0,alt:1},Q=[],later=(t,f)=>Q.push({t,f}),p=()=>G.player,body=document.body.classList,ord=o=>G.orders.give(o);
  const foot=()=>G.enemies.reduce((n,e)=>n+(e.alive&&!e.craft&&!e.gone?1:0),0);
  // ---- shells, tracers and falling things ----
  const TR=[],FL=[],rg=new THREE.RingGeometry(.86,1,40).rotateX(-HP),dg=new THREE.CircleGeometry(1,32).rotateX(-HP),RG=[];for(let i=0;i<14;i++){const m=new THREE.MeshBasicMaterial({color:0xff3010,transparent:true,depthWrite:false,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),a=new THREE.Mesh(rg,m),b=new THREE.Mesh(dg,m.clone());b.material.opacity=.2;a.add(b);a.visible=false;a.renderOrder=3;W.scene.add(a);RG.push(a);}
  S.tracer=(x,y,z,vx,vy,vz,t,s,c,end)=>{if(TR.length<220)TR.push({x,y,z,vx,vy,vz,t,s,c,end});};
  S.puff=(x,y,z,k=1)=>{fx.add(P.FLASH,x,y,z,0,0,0,.14,5*k,9*k,9,5,2);fx.add(P.SMOKE,x,y,z,rnd(-1,1),0,rnd(-1,1),rnd(2,3.4),3*k,9*k,.07,.065,.06,.75,0,.4);};
  // something that lands on (x,z) in t seconds, with a ring on the ground to warn you
  S.shell=(from,x,z,t,r,dmg,o={})=>{const g=RG.find(q=>!q.visible);if(!g)return;const y=W.lvl(x,z)+.08;g.visible=true;g.position.set(x,y,z);g.scale.setScalar(r);FL.push({from,x,y,z,t,T:t,r,dmg,g,...o});};
  const sky=()=>{const p0=p(),a=rnd(6.28),r=rnd(4,20);S.shell([p0.x+rnd(40,80)*(Math.random()<.5?-1:1),rnd(120,160),p0.z+rnd(-60,60)],clamp(p0.x+p0.vx+Math.sin(a)*r,-70,72),clamp(p0.z+p0.vz+Math.cos(a)*r,-35,35),2.3,4.4,48,{big:1});};
  const things=dt=>{for(let i=TR.length-1;i>=0;i--){const s=TR[i];s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.t<=0){TR.splice(i,1);s.end?.(s.x,s.y,s.z);continue;}fx.streak(s.x,s.y,s.z,s.vx*.05,s.vy*.05,s.vz*.05,s.s,...s.c);}
    for(let i=FL.length-1;i>=0;i--){const s=FL[i];s.t-=dt;const k=clamp(1-s.t/s.T,0,1),[a,b,c]=s.from,arc=s.big?0:Math.sin(k*Math.PI)*14,x=lerp(a,s.x,k),y=lerp(b,s.y,s.big?k:k)+arc,z=lerp(c,s.z,k);s.g.material.opacity=.5+.5*Math.sin(s.t*26);s.g.children[0].scale.setScalar(Math.max(.02,k));
      const d=s.big?1.5:.4;fx.add(P.GLOW,x,y,z,0,0,0,.05,d*1.6,d,9,3,.8);if(Math.random()<dt*(s.big?50:26)){fx.add(P.SMOKE,x,y,z,rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(.8,2),d,d*3,.08,.07,.07,.5);if(s.big)fx.add(P.FIRE,x,y,z,0,0,0,.4,d*1.3,d*.5,3,3,3);}
      if(s.t<=0){s.g.visible=false;FL.splice(i,1);G.explode(s.x,s.y+.3,s.z,s.r,s.dmg);if(s.big)for(let n=0;n<7;n++)W.chunk(s.x,s.y+.5,s.z,rnd(-7,7),rnd(4,11),rnd(-7,7),rnd(.2,.5),0x2a2623,1);s.end?.();}}};
  // ---- the two fleets ----
  const F=(k,len,at,yaw,o={})=>{const s=new SkyShip(W,k,{len,at,yaw,...o});return s;};
  S.fleet=[F('escort',210,[-150,225,70],.35),F('escort',190,[-30,275,-170],.9),F('escort',200,[70,320,130],.2)];
  S.foes=C.foes.map(([k,len,at],i)=>F(k,len,at,at[2]<0?-.7:.85,{full:true,hp:C.hits}));
  const mk=gun.dir(V()).multiplyScalar(330).add(gun.piv);S.victim=F('escort',240,[mk.x,mk.y,mk.z],.75,{full:true});S.fleet.push(S.victim);
  const war=dt=>{for(const s of S.fleet){s.update(dt,G);if((!s.mv||s.alive)&&Math.random()<dt*(lowQ?2:4)){const q=s.at(rnd(-.35,.3),rnd(0,.05),rnd(-.05,.05),v);fx.add(P.FIRE,q.x,q.y,q.z,rnd(-2,2),5,rnd(-2,2),rnd(.8,1.5),9,15,3,3,3);fx.add(P.SMOKE,q.x,q.y+5,q.z,rnd(-3,3),7,rnd(-3,3),rnd(3,5),9,30,.06,.055,.05,.6,0,.1);}}
    for(const s of S.foes)s.update(dt,G);
    if((S.vol=(S.vol||0)-dt)<0){S.vol=rnd(.25,.8);const a=S.foes.filter(s=>s.alive),b=S.fleet.filter(s=>s.alive);if(a.length&&b.length){const e=Math.random()<.6,A=pick(e?a:b),B=pick(e?b:a),f=A.at(rnd(-.3,.3),0,0),t=B.at(rnd(-.4,.4),rnd(-.03,.03),0),d=t.clone().sub(f),l=d.length();d.multiplyScalar(260/l);for(let i=0;i<3;i++)later(i*.12,()=>S.tracer(f.x,f.y,f.z,d.x,d.y,d.z,l/260,.34,e?[9,1.6,.6]:[1.5,5,9],(x,y,z)=>{fx.add(P.GLOW,x,y,z,0,0,0,.25,10,18,8,4,1.5);}));}}
    for(const c of S.col||[])if(Math.random()<dt*5){fx.add(P.SMOKE,c.x+rnd(-8,8),c.y,c.z+rnd(-8,8),rnd(1,3),rnd(9,15),0,rnd(7,10),14,48,.05,.046,.044,.6,0,0);if(Math.random()<.5)fx.add(P.FIRE,c.x+rnd(-14,14),c.y,c.z+rnd(-14,14),0,8,0,1.4,16,26,3,3,3);}};
  // ---- helpers ----
  const cine=(f,cls='cin')=>{S.cls=f&&cls;G.cin=f;G.slowOn=false;for(const k of['cin','pfsky','pfgun'])body.toggle(k,!!f&&k===cls);if(!f){G.camP.set(0,0,0);G.cam.fov=70;}};
  const supply=(t,near)=>{const q=p(),y=W.lvl(q.x,q.z);for(let i=0;i<30;i++){const a=rnd(6.28),r=near?rnd(3,7):rnd(6,15),x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r;if(Math.abs(x)<72&&Math.abs(z)<35&&W.free(x,z)&&Math.abs(W.lvl(x,z)-y)<.1){G.pickup(t,x,z);return;}}};
  let mi=0;const kind=()=>C.mix[mi++%C.mix.length];
  const drop=(k=kind())=>{const q=p();for(let i=0;i<30;i++){const a=rnd(6.28),r=rnd(13,32),x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r;if(x>-70&&x<19&&Math.abs(z)<34&&W.free(x,z))return G.spawn(k,x,z,{drop:13+rnd(5)});}};
  const SP1=[[34,-12],[34,12],[36,-16],[36,16],[41,-16.5],[41,16.5],[66.5,-6],[66.5,6],[61.5,-15.5],[61.5,15.5]],SP2=[[41,-9],[41,9],[59,-9.5],[59,9.5],[49,10.5],[49,-10.5],[41,0]];
  const on=(L,k,hi=3)=>{const q=p(),o=L.filter(([x,z])=>Math.hypot(x-q.x,z-q.z)>7),[x,z]=pick(o.length?o:L);return G.spawn(k,x+rnd(-.5,.5),z+rnd(-.5,.5),{drop:W.lvl(x,z)+hi});};
  const clear=()=>G.enemies.forEach((e,i)=>{if(e.alive&&!e.craft)later(i*.07,()=>e.alive&&G.kill(e,rnd(-5,5),6,rnd(-5,5),'hack'));});
  const put=(x,z,yaw)=>{const q=p();Object.assign(q,{x,z,y:W.lvl(x,z),vx:0,vy:0,vz:0,yaw,pitch:0,held:false,hidden:false,dive:null,tilt:0});G.camP.set(0,0,0);};
  const arm=()=>{const q=p();q.give(2);q.give(3);q.swap(2);};
  const arrow=(x,z)=>[x,W.lvl(x,z)+1,z];
  for(const[x,z]of C.flak)S.flak.push(new Flak(G,x,z,S));

  // ---- lift pads ----
  const hopping=dt=>{const q=p(),h=S.hop;if(h){h.t+=dt/.85;const k=Math.min(1,h.t);q.held=true;q.x=lerp(h.x,h.tx,k);q.z=lerp(h.z,h.tz,k);q.y=lerp(h.y,T1,k)+Math.sin(k*Math.PI)*3.4;q.vx=q.vz=q.vy=0;if(Math.random()<dt*60)fx.add(P.GLOW,q.x+rnd(-.4,.4),q.y,q.z+rnd(-.4,.4),0,-3,0,.35,.4,.1,1,5,8,.8);if(k>=1){S.hop=null;q.held=false;q.y=T1;G.sound('land',q,1);G.shake(.15);}return;}
    for(const a of W.pads){if(Math.random()<dt*7)fx.add(P.GLOW,a.x+rnd(-1,1),.3,a.z+rnd(-1,1),0,rnd(2,4),0,.9,.16,.04,.8,4,6,.7);if(q.y<.9&&!q.held&&q.alive&&Math.hypot(q.x-a.x,q.z-a.z)<1.35){S.hop={t:0,x:q.x,z:q.z,y:q.y,...{tx:a.tx,tz:a.tz}};q.dive=null;q.tilt=0;G.sound('dive');fx.add(P.RING,a.x,.4,a.z,0,0,0,.5,1,5,1,5,8,.8);}}};
  // ---- the landing you opened the way for: pods with your own side in them ----
  const PODS=[],podG=()=>{const g=new Geo(.3),o=0x5d6a70;g.cyl(0,1.9,0,1.05,1.3,2.9,o,MT,{s:20}).cyl(0,3.6,0,.4,1.05,.6,BK,DK,{s:20}).cyl(0,.3,0,1.45,1.1,.5,0x1c1a18,RB,{s:20}).ring(0,2.9,0,1.16,.07,0x58e8ff,GL(3),{rx:HP,s:28});for(let i=0;i<4;i++){const a=i*HP+.4;g.box(Math.cos(a)*1.75,.75,Math.sin(a)*1.75,.14,2.1,1.2,i%2?o:0x2f6f8a,MT,{ry:-a,rz:-.95,b:.04}).box(Math.cos(a)*1.24,1.9,Math.sin(a)*1.24,.06,1.5,.8,0x9fe8ff,GL(1.3),{ry:-a,b:.02});}return g.build();};let pg=null;
  const pod=(x,z)=>{pg||=podG();const m=new THREE.Mesh(pg,W.mProp);m.castShadow=true;m.position.set(x,190,z);m.rotation.y=rnd(6.28);W.scene.add(m);PODS.push({m,x,z,y:190+rnd(60)});};
  const podding=dt=>{for(const o of PODS)if(!o.on){o.y-=105*dt;const m=o.m;m.position.y=Math.max(0,o.y);for(let i=0;i<2;i++)fx.add(P.FIRE,o.x+rnd(-.6,.6),o.y+rnd(2,6),o.z+rnd(-.6,.6),0,12,0,.5,2.6,1,3,3,3);fx.add(P.SMOKE,o.x,o.y+6,o.z,0,2,0,1.6,1.4,4.5,.3,.28,.26,.35);
      if(o.y<=0){o.on=1;G.sound('torpHit',o,1);G.shake(.45,o);fx.blast(o.x,.4,o.z,2);fx.decal(o.x,.015,o.z,0,1,0,3.4,1);for(let i=0;i<16;i++){const a=rnd(6.28);fx.add(P.SMOKE,o.x,.4,o.z,Math.cos(a)*rnd(4,10),rnd(.4,2),Math.sin(a)*rnd(4,10),rnd(1,2),.7,3,.4,.36,.32,.4,0,1.5);}W.solid(o.x-1.1,0,o.z-1.1,o.x+1.1,3.6,o.z+1.1);}}
    // and they keep coming down behind the front for as long as the climb lasts
    if((S.ph==='climb'||S.ph==='deck')&&(S.pt=(S.pt||2)-dt)<0){S.pt=rnd(2.5,5);const x=rnd(-170,-78),z=rnd(-90,90);S.tracer(x,170,z,rnd(-6,6),-95,rnd(-6,6),1.75,.5,[8,4.5,1.8],(a,b,c)=>{for(let i=0;i<4;i++)fx.add(P.SMOKE,a+rnd(-3,3),4,c+rnd(-3,3),rnd(-3,3),rnd(1,5),rnd(-3,3),rnd(2,4),3,9,.34,.31,.28,.5);fx.add(P.FLASH,a,4,c,0,0,0,.16,8,14,8,5,2);});}};
  const landing=()=>{const q=p();let n=0;for(let i=0;i<80&&n<(lowQ?4:6);i++){const x=rnd(-44,12),z=rnd(-30,30);if(Math.abs(z)<4||Math.hypot(x-q.x,z-q.z)<8||!W.free(x,z)||S.flak.some(f=>Math.hypot(f.x-x,f.z-z)<6)||PODS.some(o=>Math.hypot(o.x-x,o.z-z)<9))continue;later(.5+n*.33,()=>pod(x,z));n++;}};
  const SQUAD=[{n:'trooper',name:'Rivet',hp:420,tint:[.62,1.2,.78],side:1,say:'Rivet and Clamp are with you'},{n:'hunter',name:'Clamp',hp:360,tint:[.7,1.2,.92],side:-1}];

  // ---- 1: the fall ----
  const fall=()=>{S.ph='fall';const q=p();S.f={x:-54,y:335,z:0,vx:0,vz:0,T:0,n:0};q.held=true;q.dive={t:.4,land:true};q.tx=1;q.tz=0;q.yaw=HP;G.calm=true;G.sound('dropLoop');ord({icon:'go',head:C.name,text:op?.order||'Fall through the flak',sub:'Steer with W A S D. Land on a flak gun to crush it'});
    cine((c,rdt)=>{const f=S.f,k=ss((f.T-1.5)/1.6),g=ss(1-f.y/60);c.fov=lerp(68,80,k);v.set(lerp(f.x+11,f.x-6.2,k),lerp(f.y-5,f.y+lerp(7.5,4,g),k),lerp(f.z+6,f.z,k));c.position.copy(v);c.lookAt(lerp(f.x,f.x+10,k),lerp(f.y+5,f.y-lerp(12,1.5,g),k),lerp(f.z-3,f.z+f.vz*.1,k));},'pfsky');};
  const falling=dt=>{const f=S.f,q=p(),{mx,mz}=G.axes();f.T+=dt;const k=S.skip?3.4:1;f.vx=damp(f.vx,mz*17,2.4,dt);f.vz=damp(f.vz,mx*17,2.4,dt);f.x=clamp(f.x+f.vx*dt,-66,17);f.z=clamp(f.z+f.vz*dt,-31,31);f.y-=27*k*dt;
    Object.assign(q,{x:f.x,z:f.z,y:f.y,vx:0,vy:0,vz:0});q.dive={t:.4,land:true};q.tilt=.85+Math.sin(f.T*3)*.06;q.tx=1;q.tz=f.vz*.03;U.uFog.value.w=base*lerp(1,.3,ss(f.y/200));
    for(let i=0;i<3;i++){const a=rnd(6.28),r=rnd(2,9);fx.streak(f.x+Math.cos(a)*r,f.y+rnd(-16,6),f.z+Math.sin(a)*r,0,rnd(2,5),0,.012,1,1,1.1,.5);}
    if(f.y<262&&f.y>205&&Math.random()<dt*22){const c=W.look.fog;fx.add(P.SMOKE,f.x+rnd(-45,45),f.y-rnd(26,55),f.z+rnd(-40,40),rnd(1,3),0,0,rnd(2.6,3.6),22,34,c.x*1.25,c.y*1.25,c.z*1.25,.26,0,0);}
    // each burst shows a closing red ring where you are about to be
    if(f.T>2&&f.y>58&&(f.n-=dt)<0){f.n=rnd(.3,.5)-hard*.03;const L=1.1,a=rnd(6.28),r=Math.random()<.45?0:rnd(5,13),x=f.x+f.vx*L*.8+Math.cos(a)*r,y=f.y-27*L*k,z=f.z+f.vz*L*.8+Math.sin(a)*r;fx.add(P.RING,x,y,z,0,0,0,L,9,2.4,7,1,.3,.55);fx.add(P.GLOW,x,y,z,0,0,0,L,.3,1.5,8,1.2,.3);
      later(L,()=>{S.puff(x,y,z,1.5);G.sound('flak',null,.7);const d=Math.hypot(x-f.x,y-f.y,z-f.z);if(S.ph!=='fall')return;G.shake(clamp(1-d/26,0,.7));if(d<6&&q.hp>72){const h=5*G.diff.taken;q.hp-=h;G.hurtFx(h,x,z);f.vx+=(f.x-x)*2;f.vz+=(f.z-z)*2;}});}
    if(Math.random()<dt*7){const a=rnd(6.28),r=rnd(25,90);S.puff(f.x+Math.cos(a)*r,f.y+rnd(-70,20),f.z+Math.sin(a)*r,rnd(1,1.7));}
    if(!f.e&&f.y<130){f.e=1;for(let i=0;i<6;i++){const a=i*1.05,r=rnd(4.5,9),x=clamp(f.x+f.vx+Math.cos(a)*r,-70,18),z=clamp(f.z+f.vz+Math.sin(a)*r,-33,33);if(W.free(x,z))G.spawn('trooper',x,z);}}
    if(f.y<=1.2)land();};
  const land=()=>{const f=S.f,q=p();U.uFog.value.w=base;let x=f.x,z=f.z;const F0=S.flak.find(g=>g.alive&&Math.hypot(g.x-x,g.z-z)<5.5);if(F0){F0.kill();G.stats.crushed=1;G.say('Direct hit');x=F0.x;z=F0.z;}
    for(let i=0;i<60&&!W.free(x,z);i++){x=f.x+Math.cos(i)*i*.14;z=f.z+Math.sin(i)*i*.14;}put(x,z,Math.atan2(-10-x,-z));cine(null);S.ph='line';S.t=0;G.calm=false;G.shockwave(x,.1,z);G.sound('torpHit');G.sound('boomBig');G.shake(1);fx.blast(x,.4,z,3);fx.decal(x,.015,z,0,1,0,5,1);
    for(let i=0;i<30;i++){const a=rnd(6.28);fx.add(P.SMOKE,x,.4,z,Math.cos(a)*rnd(5,13),rnd(.5,3),Math.sin(a)*rnd(5,13),rnd(1,2.4),.8,3.6,.4,.36,.32,.45,0,1.5);}for(let i=0;i<16;i++)W.chunk(x,.3,z,rnd(-8,8),rnd(4,10),rnd(-8,8),rnd(.15,.5),0x4a423a,1);
    for(const e of G.enemies)if(e.alive&&Math.hypot(e.x-x,e.z-z)<10)e.hurt(700,(e.x-x)*9,9,(e.z-z)*9);line();};

  // ---- 2: the flak line ----
  const line=()=>{S.left=S.flak.filter(f=>f.alive).length;S.sp=2.5;S.sup=10;S.n=Math.round((20+hard*3)*more);ord({icon:'break',head:C.name,text:'Destroy the flak guns',sub:'Your army cannot land until they are gone',kill:S.flak.filter(f=>f.alive)});
    if(id==='ugly')later(16,()=>S.ph==='line'&&!S.air&&air('ugly'));};
  const air=k=>{if(S.air||S.ph!=='line')return;
    if(k==='ugly')S.air=G.air.raid({fighters:2,bombs:true,hp:.85,gap:2});
    if(k==='ember')S.air=G.air.raid({fighters:4,hp:.7,gap:2.4,bombs:true});
    if(k==='comfort'){S.air=G.air.raid({corvette:1,drops:true,maxDrops:2,from:HP,crashAt:{x:-32,z:-29}});const c=G.boss=S.air.craft[0];later(2,()=>c.alive&&ord({icon:'break',urgent:true,head:C.name,text:'Shoot down the corvette',sub:'Take out its side guns, then its engines',kill:[...S.air.turrets,...S.air.engines]}));}
    G.say(k==='comfort'?'Corvette overhead':'Fighters inbound');};
  const gunship=()=>{const f=S.flak.filter(f=>f.alive),t=pick(f);S.air2=G.air.raid({gunship:1,around:t&&{x:t.x-8,z:t.z*.6},crashAt:t&&{x:t.x,z:t.z}});S.tgt=t;const c=G.boss=S.air2.craft[0];G.say('Gunship');later(3,()=>c.alive&&G.say('Drop it on the last guns'));};
  S.onFlak=f=>{if(S.ph!=='line')return;const n=S.flak.filter(q=>q.alive).length;S.left=n;G.freeze(.08);G.ammo(.3);later(.9,()=>{supply('hp',true);supply('ammo');supply('nade');});G.say(n?n===1?'One flak gun left':n+' flak guns left':'Flak line broken');
    if(id==='ugly'&&n<=3)later(2,()=>air('ugly'));if(id==='ember'&&n<=3)later(2,()=>air('ember'));if(id==='ember'&&n===2)later(7,()=>S.ph==='line'&&!S.air2&&S.flak.some(f=>f.alive)&&gunship());if(id==='comfort'&&!n)later(2.5,()=>air('comfort'));
    if(!n&&id!=='comfort')later(1.2,()=>{const L=[S.air,S.air2].filter(a=>a&&!a.done);if(S.ph==='line'&&L.length)ord({icon:'kill',head:C.name,text:'Clear the sky',sub:'The landing waits for you. Shoot their engines',kill:L.flatMap(a=>a.marks)});});};
  const lining=dt=>{S.sup-=dt;if(S.sup<0){S.sup=rnd(11,15);if(G.pick.length<9){supply('ammo');if(p().hp<60)supply('hp',true);}}
    S.sp-=dt;if(S.sp<0&&S.n>0&&foot()<(lowQ?4:5)+(op.threat>3?1:0)&&!(id==='comfort'&&S.air&&foot()>1)){S.sp=rnd(1.5,3.2)/more;S.n--;drop();}
    // the gunship comes down on a gun and takes it with it
    if(S.air2&&S.tgt?.alive&&!S.air2.craft[0].alive){const c=S.air2.craft[0];if(c.y<4||c.gone){S.tgt.kill();G.say('That is one way to do it');}}
    if(!S.left&&(!S.air||S.air.done)&&(id!=='comfort'||S.air)&&(!S.air2||S.air2.done)){S.ph='calm';ord({icon:'done',text:'Flak line broken',sub:'Your army is landing'});clear();landing();later(1.6,()=>G.sound('bigGunTurn'));later(4.2,awe);}};

  // ---- 3: the gun fires ----
  const awe=()=>{S.ph='awe';S.t=0;G.say('');S.hush=true;const q=p();q.held=true;G.sound('alarm');
    const sh=S.victim,a=V(-14,7,10);cine((c,rdt)=>{const t=S.t;if(t<2.4){const k=ss(t/2.4);c.fov=60;c.position.set(lerp(6,11,k),lerp(4,6,k),lerp(9,5,k));const m=gun.tip(lerp(14,50,k),v);c.lookAt(m.x,m.y,m.z);}else{const g=sh.g.position;c.fov=damp(c.fov,t<3.4?58:46,2,rdt);c.position.copy(a);S.look=S.look||V().copy(g);S.look.lerp(g,1-Math.exp(-5*rdt));c.lookAt(S.look.x,Math.max(S.look.y,8),S.look.z);}});};
  const awing=dt=>{const t=S.t;gun.ch=t<2?ss(t/1.9):gun.ch;if(t>2&&!S.a1){S.a1=1;boomGun(S.victim,()=>{const s=S.victim;G.space.flash=.5;G.shake(.8);G.sound('finalBlast');const c=s.at(0,0,0);for(let i=0;i<6;i++){const q=s.at(rnd(-.3,.3),0,0);fx.burst(q.x,q.y,q.z,rnd(20,40));}fx.add(P.RING,c.x,c.y,c.z,0,0,0,1.4,20,170,6,4,2,.8);s.S.snap('reactor',{speed:12});s.S.punch(0,0,0,26,40);s.alive=false;const vel=V(-14,2,-10);s.mv=d=>{vel.y-=17*d;s.pos.addScaledVector(vel,d);s.roll+=d*.16;s.pitch-=d*.13;if(Math.random()<d*40){const q=s.at(rnd(-.4,.4),0,0,v);fx.add(P.FIRE,q.x,q.y,q.z,0,6,0,1.3,14,24,3,3,3);fx.add(P.SMOKE,q.x,q.y,q.z,0,5,0,4,12,34,.05,.045,.042,.7,0,0);}
        if(s.pos.y<14&&!s.dn){s.dn=1;s.mv=()=>{};S.crash={x:s.pos.x,z:s.pos.z};downed(s.pos.x,s.pos.z);}};});}
    if((t>8.6||S.skip&&S.a1)&&!S.cut)S.cut=G.cut(climb);};
  // a great ship hits the land beyond the ridge
  const downed=(x,z)=>{G.space.flash=1;G.sound('warshipFall');G.shake(1);(S.col||=[]).push({x,y:20,z});for(let i=0;i<12;i++)later(i*.09,()=>{fx.burst(x+rnd(-50,50),rnd(10,50),z+rnd(-50,50),rnd(28,60));});for(let i=0;i<24;i++)fx.add(P.SMOKE,x+rnd(-40,40),rnd(5,40),z+rnd(-40,40),rnd(-16,16),rnd(6,18),rnd(-16,16),rnd(5,8),24,70,.14,.12,.1,.6,0,.3);
    // then the shock wave reaches you
    const q=p(),d=Math.hypot(q.x-x,q.z-z);later(clamp(d/160,.4,1.4),()=>{G.shake(1);G.sound('boomBig');const l=Math.hypot(50-x,z)||1,X=(50-x)/l,Z=-z/l;for(let i=0;i<46;i++)fx.add(P.SMOKE,q.x+rnd(-30,30)-X*18,rnd(.2,3),q.z+rnd(-30,30)-Z*18,X*rnd(22,40),rnd(0,2),Z*rnd(22,40),rnd(.8,1.8),1.4,5,.42,.37,.32,.4,0,.8);for(const o of[...W.props])if(!o.fixed&&!o.hang&&/barrel|crate|container|drum|tank/.test(o.t)&&Math.random()<.35)W.hurt(o,30,X*12,5,Z*12);});};
  // fire the gun at a ship; done() when the shell gets there
  const boomGun=(s,done)=>{G.sound('bigGunFire');G.shake(1);const{p:o,d}=gun.fire(),t=s.at(0,0,0),l=t.distanceTo(o),e=t.sub(o).multiplyScalar(1/l),T=l/620;S.tracer(o.x,o.y,o.z,e.x*620,e.y*620,e.z*620,T,1.1,[14,8,3]);for(let i=0;i<5;i++)S.tracer(o.x,o.y,o.z,e.x*600+rnd(-9,9),e.y*600+rnd(-9,9),e.z*600+rnd(-9,9),T*rnd(.5,1),.4,[9,5,2]);later(T,done);};

  // ---- 4: the climb ----
  const PW=[[62,-15.3],[62,15.3]];
  const climb=()=>{S.hush=false;S.skip=false;S.ph='climb';S.t=0;S.ch=0;S.gt=8;S.sp=5;S.sup=12;S.n=Math.round((15+hard*3)*more);const q=p();q.held=false;cine(null);G.checkpoint(1);G.ammo(.6);supply('hp');supply('ammo');
    if(q.x>19||Math.abs(q.z)>30)put(16,0,HP);q.yaw=Math.atan2(25-q.x,-q.z);S.victim.alive=false;
    if(!G.mates.list.length)later(1.6,()=>S.ph==='climb'&&!G.mates.list.length&&G.mates.join(2,SQUAD));
    S.pow=PW.map(([x,z])=>{const g=new Geo(.3),o=C.paint;g.cyl(0,-1.2,0,1.3,1.5,.5,o[1],DK,{s:26}).cyl(0,.1,0,.72,.72,2.4,0x58e8ff,GL(2.6),{s:22}).cyl(0,1.45,0,1.3,1.1,.5,o[0],MT,{s:26});for(let i=0;i<5;i++){const a=i*1.257;g.box(Math.cos(a)*1.1,.1,Math.sin(a)*1.1,.3,2.5,.26,o[0],MT,{ry:-a,b:.05});}return new Target(G,{at:[x,T1+1.45,z],h:[1.2,1.45,1.2],hp:520,n:'Power unit',kind:'power',geo:g,pts:900000,boom:5,cold:true,dead:()=>power(x,z)});});
    S.wall=[-1,1].map(k=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(4,3.6).rotateY(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:1}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float t,k;void main(){float w=sin(q.y*40.-t*7.)*.5+.5,e=pow(max(abs(q.x-.5),abs(q.y-.5))*2.,7.);gl_FragColor=vec4(vec3(.15,.8,1.2)*(.22+w*.2+e*1.8)*k,1.);}'}));m.position.set(44.7,T1+1.8,k*15);W.scene.add(m);W.close(43.5,k>0?13:-17,45,k>0?17:-13,3);return{m,c:W.solid(44.4,T1,k>0?13:-17,45,T1+3.6,k>0?17:-13,{nonav:true}),k};});
    S.o1=ord({icon:'go',head:C.name,text:'Climb the gun',sub:'Stairs at the front, blue lift pads at the sides',at:arrow(33,0),label:'Stairs',reach:5,onDone:()=>{ord({icon:'break',head:C.name,text:'Destroy both power units',sub:'They feed the barriers on the upper stairs',kill:S.pow.filter(f=>f.alive)});}});
    for(let i=0;i<5;i++)on(SP1.slice(0,6),i===4?'hunter':'trooper',.4);};
  const power=(x,z)=>{if(S.ph!=='climb')return;G.say('Power unit destroyed');G.ammo(.35);G.sound('barrier');supply('hp',true);supply('ammo',true);const n=S.pow.filter(f=>f.alive).length;
    if(n){const f=S.pow.find(f=>f.alive);ord({icon:'break',head:C.name,text:'Destroy the other power unit',sub:'On the far side. Go round behind the gun',at:arrow(f.x,f.z*1.12),label:'Power unit',trail:true,kill:[f]});later(1.2,()=>{if(C.boss){const e=G.boss=on([[35,0],[34,-14],[34,14]],C.boss,9);e.hp*=(op.bossHp||1)*.7;e.max=e.hp;G.intro(e);}else for(let i=0;i<2;i++)on(SP1,'heavy',9);});return;}
    for(const w of S.wall){W.remove(w.c);W.close(43.5,w.k>0?13:-17,45,w.k>0?17:-13,-3);w.off=1;}G.sound('barrier');S.ph='deck';S.sp=6;S.n=Math.round(6*more);ord({icon:'go',head:C.name,text:'Take the firing room',sub:'Up the side stairs, behind the gun',at:[60.7,T2+1,0],label:'Firing room'});for(const k of['trooper','hunter','trooper','crusher','trooper'])on(SP2,k,.4);};
  const climbing=dt=>{const q=p();for(const o of S.pow)o.off=S.ph==='climb'&&!S.up;if(q.y>3.4&&!S.hop&&!S.up){S.up=1;if(S.o1?.on)S.o1.done();}S.sup-=dt;if(S.sup<0){S.sup=rnd(11,15);if(G.pick.length<9){supply('ammo',true);if(q.hp<60)supply('hp',true);}}
    S.sp-=dt;if(S.sp<0&&S.n>0&&foot()<(lowQ?5:6)){S.sp=rnd(2,3.6)/more;S.n--;on(S.ph==='deck'&&q.y>T1+1?SP2:SP1,kind(),7);}
    // it goes on firing over your head: the blast throws anyone standing near it
    S.gt-=dt;gun.ch=clamp(1-S.gt/2.6,0,1);if(S.gt<2.6&&!S.w1){S.w1=1;G.sound('bigGunTurn');if(!S.told&&q.y>3){S.told=1;G.say('It is about to fire. Brace');}}
    if(S.gt<=0){S.gt=rnd(9,12);S.w1=0;const L=S.fleet.filter(s=>s.alive);boomGun(pick(L),()=>{const c=L[0]?.at(0,0,0);if(c)for(let i=0;i<4;i++)fx.burst(c.x+rnd(-40,40),c.y+rnd(-9,9),c.z+rnd(-40,40),rnd(14,26));});const near=o=>o.y>3&&Math.hypot(o.x-GX,o.z)<26;if(near(q)){const d=Math.hypot(q.x-GX,q.z)||1;q.vx+=(q.x-GX)/d*7;q.vz+=q.z/d*7;G.slowT=Math.max(G.slowT,.25);}for(const e of G.enemies)if(e.alive&&!e.boss&&!e.craft&&near(e)){e.stun=Math.max(e.stun||0,1.4);e.vx+=rnd(-4,4);e.vz+=rnd(-4,4);}}
    if(S.ph==='deck'&&q.y>T2-.6&&Math.hypot(q.x-60.6,q.z)<1.9)room();};

  // ---- 5: turn it round ----
  const A={yaw:0,pit:.4,rel:0,hp:1,msl:[],cd:0};S.A=A;
  const mouse=e=>{if(S.ph!=='gun'||G.state!=='play'||A.t<3.4)return;const k=.0015*G.opt.sens;A.yaw-=clamp(e.movementX,-250,250)*k;A.pit=clamp(A.pit-clamp(e.movementY,-250,250)*k*(G.opt.invert?-1:1),-.02,1.1);};addEventListener('mousemove',mouse);
  const css=document.createElement('style');css.textContent=CSS;const ui=document.createElement('div');ui.id='pf';ui.innerHTML=HTML;document.head.append(css);document.body.append(ui);const pip=ui.querySelector('#pfp'),ld=ui.querySelector('#pfl');
  const eye=o=>{return o.set(gun.piv.x-Math.sin(A.yaw)*15,gun.piv.y+6.4,gun.piv.z-Math.cos(A.yaw)*15);},look=o=>{const c=Math.cos(A.pit);return o.set(Math.sin(A.yaw)*c,Math.sin(A.pit),Math.cos(A.yaw)*c);};
  const room=()=>{S.ph='gun';S.t=0;G.checkpoint(2);clear();G.boss=null;gun.cols(false);const q=p();S.hop=null;put(60.7,0,-HP);q.held=true;G.I.fire=G.I.aim=false;Object.assign(A,{t:0,rel:1,hp:1,msl:[],cd:3.5,yaw:gun.yaw,pit:.35,from:gun.yaw});const f=S.foes.find(s=>s.alive);A.to=Math.atan2(f.pos.x-GX,f.pos.z);gun.slew=1.5;G.sound('bigGunTurn');ord({icon:'grab',head:C.name,text:'Turn the gun round',sub:'It is yours now'});
    const E=V(),D=V();cine((c,rdt)=>{const k=ss(A.t/3.2);eye(E);look(D);c.fov=lerp(64,G.I.aim?50:58,k);v.copy(E);if(k<1)v.y+=(1-k)*7;c.position.copy(v);c.lookAt(E.x+D.x*100,E.y+D.y*100,E.z+D.z*100);},'pfgun');G.orders.gauge('The gun',()=>A.hp);};
  const gunning=dt=>{A.t+=dt;if(A.t<3.4){const k=ss(A.t/3.2);A.yaw=A.from+angDiff(A.to,A.from)*k;A.pit=lerp(.35,Math.atan2(S.foes.find(s=>s.alive).pos.y-24,180),k);if(A.t>2.9&&!A.told){A.told=1;gun.slew=.85;ord({icon:'kill',head:C.name,text:S.foes.length>1?'Shoot down both warships':'Shoot down the warship',sub:'Hit the glowing reactor in the middle',at:()=>{const f=S.foes.find(s=>s.alive);if(!f)return null;const q=f.at(-.04,0,0,v);return[q.x,q.y,q.z];},label:'Reactor'});}}
    const o=eye(u).clone(),d=look(V()),aim=o.clone().addScaledVector(d,270);gun.aim(aim.x,aim.y,aim.z);gun.tp=Math.max(gun.tp,-.02);
    // the big one
    const was=A.rel;A.rel=Math.max(0,A.rel-dt/2.3);if(was>0&&!A.rel)G.sound('reloadDone');gun.ch=clamp(1-A.rel*1.4,0,1);const I=G.I,go=A.t>3.4&&G.state==='play';
    if(go&&I.fire&&!A.rel){A.rel=1;G.stats.shells=(G.stats.shells||0)+1;G.stats.shots++;G.sound('bigGunFire');G.shake(1);G.space.flash=.12;const{p:m,d:e}=gun.fire();(S.sh||=[]).push({p:m.clone(),d:e.clone(),t:1.4});}
    for(let i=(S.sh||[]).length-1;i>=0;i--){const s=S.sh[i],b=s.p.clone().addScaledVector(s.d,700*dt);let hit=null;for(const f of S.foes)if(f.alive){const h=f.hit(s.p,b);if(h){const c=f.at(-.04,0,0).sub(s.p);hit=[f,h,c.addScaledVector(s.d,-c.dot(s.d)).length()<f.len*.06];break;}}
      for(const m of A.msl)if(m.hp>0&&segd(m.p,s.p,b)<9)m.hp=0;
      if(hit){S.sh.splice(i,1);struck(...hit);continue;}s.p.copy(b);s.t-=dt;if(s.t<0){S.sh.splice(i,1);S.puff(b.x,b.y,b.z,3);continue;}fx.streak(b.x,b.y,b.z,s.d.x*34,s.d.y*34,s.d.z*34,1.1,14,8,3);fx.add(P.SMOKE,b.x,b.y,b.z,0,0,0,1.4,2,6,.5,.46,.42,.4);}
    // flak on the right button
    A.fd=(A.fd||0)-dt;if(go&&I.aim&&A.fd<0){A.fd=.075;const s=A.s=-(A.s||1),q=o.clone().add(V(Math.cos(A.yaw)*s*5,-5.5,-Math.sin(A.yaw)*s*5)).addScaledVector(d,13),e=aim.clone().sub(q).normalize();S.tracer(q.x,q.y,q.z,(e.x+rnd(-.012,.012))*330,(e.y+rnd(-.012,.012))*330,(e.z+rnd(-.012,.012))*330,rnd(.55,.9),.16,[4,8,11],(x,y,z)=>S.puff(x,y,z,.6));fx.muzzle(q.x,q.y,q.z,e.x,e.y,e.z,2.2,[.5,.9,1]);G.sound('turretFire',null,.5);
      for(const m of A.msl){const w=v.copy(m.p).sub(o),l=w.length();if(l<330&&w.multiplyScalar(1/l).dot(d)>Math.cos(.035+5/l))m.hp-=1;}}
    // they shoot back
    A.cd-=dt;const L=S.foes.filter(f=>f.alive);if(go&&A.cd<0&&L.length){A.cd=rnd(3.4,4.8)/(G.diff.agg*(L.length>1?1.25:1));const f=pick(L),n=f.hp<f.max?3:2;G.sound('rocket',null,.8);for(let i=0;i<n;i++)later(i*.35,()=>{if(!f.alive||S.ph!=='gun')return;const q=f.at(rnd(-.35,.35),-.02,0);A.msl.push({p:q,v:V(rnd(-34,34),rnd(-4,26),rnd(-34,34)),hp:3,t:0});});}
    for(let i=A.msl.length-1;i>=0;i--){const m=A.msl[i];m.t+=dt;const w=V().copy(gun.piv).sub(m.p),l=w.length();w.multiplyScalar(46/l);m.v.lerp(w,1-Math.exp(-1.1*dt));m.p.addScaledVector(m.v,dt);fx.add(P.GLOW,m.p.x,m.p.y,m.p.z,0,0,0,.05,4.4,3.4,11,2.2,.5);fx.add(P.RING,m.p.x,m.p.y,m.p.z,0,0,0,.05,13,13,5,.8,.25,.6);if(Math.random()<dt*30)fx.add(P.SMOKE,m.p.x,m.p.y,m.p.z,0,0,0,1.6,1.4,4.5,.4,.38,.36,.5);
      if(m.hp<=0){fx.burst(m.p.x,m.p.y,m.p.z,10);G.sound('boom',null,.5);A.msl.splice(i,1);G.stats.msl=(G.stats.msl||0)+1;continue;}
      if(l<9){A.msl.splice(i,1);A.hp-=.085*G.diff.taken;fx.blast(m.p.x,m.p.y,m.p.z,5);G.sound('boomBig');G.shake(.9);G.hurtA=.6;if(A.hp<=0){gunLost();return;}}}
    // where the barrel really points
    const c=G.cam,w=gun.dir(v).multiplyScalar(270).add(gun.piv).project(c),ok=!A.rel&&Math.hypot(w.x,w.y)<.09;pip.style.left=(w.x*.5+.5)*100+'%';pip.style.top=(.5-w.y*.5)*100+'%';pip.style.visibility=w.z<1?'':'hidden';pip.className=ok?'ok':'';ld.style.strokeDasharray=`${(1-A.rel)*100} 100`;ld.setAttribute('class','ld'+(A.rel?'':' ok'));
    for(const f of L){const q=f.at(-.04,0,0,v);fx.add(P.GLOW,q.x,q.y,q.z,0,0,0,.06,26+Math.sin(G.time*7)*7,20,1.2,3.4,5,.8);}};
  const segd=(c,a,b)=>{const d=b.clone().sub(a),k=clamp(c.clone().sub(a).dot(d)/d.lengthSq(),0,1);return d.multiplyScalar(k).add(a).distanceTo(c);};
  const gunLost=()=>{const q=p();G.sound('finalBlast');G.space.flash=1;cine(null);for(let i=0;i<8;i++)fx.blast(GX+rnd(-7,7),T2+rnd(1,10),rnd(-7,7),rnd(4,8));q.held=false;q.inv=0;S.ph='lost';q.hp=.1;q.inv=0;q.hurt(99,GX,0);};
  const struck=(f,h,crit)=>{const L=f.len,at=h.clone().applyMatrix4(f.g.matrixWorld);f.hp-=crit?2:1;G.stats.shellHits=(G.stats.shellHits||0)+1;G.stats.hits++;G.hitMark(true);G.sound('boomBig');G.sound('hullGroan',null,.8);G.say(crit?'Reactor hit':'Direct hit');fx.burst(at.x,at.y,at.z,34);fx.burst(at.x,at.y,at.z,20);G.space.flash=.25;f.S.punch(h.x,h.y,h.z,L*.06,34);f.S.fire(h.x,h.y,h.z,9);W.damage+=18e6;
    if(f.hp>0){f.cut=(f.cut||0)+1;if(f.cut===1)later(.25,()=>f.S.snap('guns',{speed:9})&&bodyFall(f));else for(const n of['wingL','podL','armL','finL','wingR','podR','armR','finR'])if(f.S.breakOff(n,{speed:10})){bodyFall(f);break;}return;}
    f.alive=false;A.msl.length=0;G.freeze(.12);G.sound('finalBlast');for(let i=0;i<9;i++)later(i*.13,()=>{const q=f.at(rnd(-.4,.3),0,0);fx.burst(q.x,q.y,q.z,rnd(24,48));});
    if(S.foes.some(s=>s.alive)){f.S.snap('reactor',{speed:14});bodyFall(f);const w=V(8,1,Math.sign(f.pos.z)*-5);f.mv=d=>{w.y-=9*d;f.pos.addScaledVector(w,d);f.roll+=d*.1;f.pitch-=d*.08;if(f.pos.y<5&&!f.dn){f.dn=1;f.mv=()=>{};downed(f.pos.x,f.pos.z);}};G.say('One down');return;}
    later(.5,()=>brk(f));};
  const bodyFall=f=>{for(const B of f.S.bodies)if(B.moving&&!B.fall)B.fall=7;};

  // ---- 6: it is coming down ----
  const brk=f=>{S.ph='break';S.t=0;S.last=f;f.S.snap('reactor',{speed:10,keep:'aft'});bodyFall(f);G.sound('warshipFall');dropOn(f);body.remove('pfgun');const e=eye(V());S.cl=null;cine((c,rdt)=>{const q=f.g.position;S.cl=S.cl||V().copy(q);S.cl.lerp(q,1-Math.exp(-4*rdt));c.fov=damp(c.fov,50,2,rdt);c.position.set(e.x,e.y+3,e.z);c.lookAt(S.cl.x,S.cl.y,S.cl.z);});};
  const RUN=21;
  const dropOn=f=>{const a=f.pos.clone(),y0=f.yaw,y1=Math.atan2(a.z,GX-a.x),p0=f.pitch,N=f.len*.03,b=V(GX+4-Math.cos(y1)*Math.cos(.72)*N,T2+6+Math.sin(.72)*N,Math.sin(y1)*Math.cos(.72)*N);S.ft=0;f.mv=dt=>{S.ft+=dt;const k=clamp(S.ft/RUN,0,1),m=Math.pow(k,1.9);f.pos.lerpVectors(a,b,m);f.pos.y+=Math.sin(k*Math.PI)*46;f.yaw=y0+angDiff(y1,y0)*ss(k*1.3);f.pitch=lerp(p0,-.72,ss(k));f.roll=k*.5;
      if(Math.random()<dt*(lowQ?30:60)){const q=f.at(rnd(-.1,.42),rnd(-.03,.03),0,v),s=rnd(.7,1.3);fx.add(P.FIRE,q.x,q.y,q.z,0,9,0,1.1,13*s,24*s,3,3,3);fx.add(P.SMOKE,q.x,q.y+6,q.z,rnd(-4,4),12,rnd(-4,4),3.6,13*s,38*s,.05,.045,.04,.7,0,0);}
      if(k>=1)impact(f);};};
  const run=()=>{S.ph='run';S.t=0;G.checkpoint(3);put(58.6,8.6,-HP);cine(null);const q=p();q.hp=Math.max(q.hp,80);S.n=4;S.sp=1;G.orders.gauge();G.alarm=true;G.sound('alarm');G.say('It is coming down on you');ord({icon:'escape',urgent:true,head:C.name,text:'Get off the gun',sub:'Jump down and run west',at:[6,1,0],label:'Clear',trail:true,time:RUN-S.ft-.3});};
  const running=dt=>{const q=p(),k=S.ft/RUN;G.shake(dt*(1+k*4));S.sp-=dt;if(S.sp<0){S.sp=rnd(.7,1.3)*(1.3-k*.6);const a=rnd(6.28),r=rnd(3,13);S.shell([rnd(60,120),rnd(80,140),rnd(-50,50)],clamp(q.x+q.vx*1.4+Math.sin(a)*r,-60,70),clamp(q.z+q.vz*1.4+Math.cos(a)*r,-35,35),1.7,3.6,42,{big:1});}
    U.uAmb.value.copy(W.look.amb).multiplyScalar(1-.45*ss((k-.5)*2));if(!S.cl2&&q.x<14){S.cl2=1;G.orders.cur?.done?.();ord({icon:'escape',urgent:true,text:'Keep running',sub:'Do not look back'});}};
  const impact=f=>{if(S.ph==='end'||S.ph==='lost')return;f.mv=()=>{};const q=p(),d=Math.hypot(q.x-GX,q.z),out=q.alive&&!(d<32||q.x>24);S.ph='end';S.t=0;G.space.flash=1;G.shake(1);G.sound('warshipFall');G.sound('finalBlast');G.alarm=false;U.uAmb.value.copy(W.look.amb);
    gun.ty=gun.yaw+.7;gun.tp=-.12;gun.slew=2;
    for(let i=0;i<16;i++)later(i*.1,()=>{fx.blast(GX+rnd(-22,22),rnd(2,18),rnd(-20,20),rnd(6,11));G.shake(.8);if(i%3===0)G.sound('boomBig');});for(let i=0;i<3;i++)fx.add(P.RING,GX,6+i*5,0,0,0,0,1.5+i*.4,10,120,7,4,1.8,.8);
    for(let i=0;i<70;i++){const a=rnd(6.28),s=rnd(10,34);fx.add(P.SMOKE,GX+Math.cos(a)*12,rnd(1,8),Math.sin(a)*12,Math.cos(a)*s,rnd(0,7),Math.sin(a)*s,rnd(2.4,5),4,15,.3,.26,.22,.55,0,.7);}for(let i=0;i<60;i++)W.chunk(GX+rnd(-16,16),rnd(3,16),rnd(-14,14),rnd(-22,10),rnd(6,20),rnd(-16,16),rnd(.4,1.5),pick([0x2a2623,0x5a5048,0x6a7074]),1);
    (S.col||=[]).push({x:GX+6,y:16,z:0});for(const e of G.enemies)if(e.alive&&Math.hypot(e.x-GX,e.z)<40)G.kill(e,rnd(-5,5),8,rnd(-5,5),'hack');
    if(!out){q.inv=0;q.dive=null;q.hurt(9999,GX,0);S.ph='lost';return;}
    G.orders.cur?.done?.();q.held=true;q.yaw=-HP;const X=q.x,Z=q.z;cine((c,rdt)=>{const t=S.t,k=ss(t/6);c.fov=lerp(62,70,k);c.position.set(Math.max(-64,X-lerp(4.6,44,k)),lerp(1.5,15,k),Z*(1-k*.6)+lerp(2.6,5,k));c.lookAt(lerp(X+6,GX,ss(t*1.2)),lerp(4,40,ss(t/2.6)),lerp(Z,0,ss(t*1.2)));});later(1.2,()=>G.say('Gun destroyed'));};

  G.air.ready();
  return S.M={S,
    start(n=0){const q=p();arm();if(n){for(const f of S.flak)f.kill(0,0,0,true);S.left=0;S.victim.alive=false;S.fleet.pop().dispose();W.scene.remove(S.victim.g);S.col=[{x:-190,y:20,z:-180}];landing();G.calm=false;}
      if(!n)return fall();put(16,0,HP);if(n===1)return climb();if(n===2)return room();
      room();A.t=9;for(const f of S.foes)if(f!==S.foes.at(-1)){f.alive=false;f.g.visible=false;f.mv=()=>{};}const f=S.foes.at(-1);f.alive=false;brk(f);run();},
    key(k){if((S.ph==='fall'||S.ph==='awe')&&(k==='Space'||k==='Enter')){S.skip=true;return true;}return S.ph==='gun'&&/^(Space|KeyC|ShiftLeft|ShiftRight|KeyT)$/.test(k);},
    update(dt){S.t+=dt;if(S.cls)body.add(S.cls);for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();things(dt);war(dt);podding(dt);if(S.ph==='climb'||S.ph==='deck')hopping(dt);for(const f of S.flak)f.tick(dt);if(S.ph!=='gun'&&S.ph!=='end'&&S.ph!=='run')gun.ch=S.ph==='climb'||S.ph==='deck'||S.ph==='awe'?gun.ch:0;gun.update(dt);
      for(const o of S.pow||[])if(o.alive)o.update(dt);for(const w of S.wall||[]){w.m.material.uniforms.t.value+=dt;if(w.off&&w.m.visible){const k=w.m.material.uniforms.k;k.value-=dt*1.6;if(k.value<=0)w.m.visible=false;}}
      if(S.rain&&(S.ph==='line'||S.ph==='climb')&&(S.rt=(S.rt??S.rain)-dt)<0){S.rt=S.rain*rnd(.6,1.4);sky();}
      G.space.flash=Math.max(0,G.space.flash-dt*2.2);
      if(S.ph==='fall')falling(dt);else if(S.ph==='line')lining(dt);else if(S.ph==='awe')awing(dt);else if(S.ph==='climb'||S.ph==='deck')climbing(dt);else if(S.ph==='gun')gunning(dt);else if(S.ph==='break'){if(S.t>3)run();}else if(S.ph==='run')running(dt);else if(S.ph==='end'&&S.t>6.4&&!S.won){S.won=1;turn++;G.win();}},
    dispose(){removeEventListener('mousemove',mouse);css.remove();ui.remove();for(const k of['cin','pfsky','pfgun'])body.remove(k);for(const s of[...S.fleet,...S.foes])s.dispose();rg.dispose();dg.dispose();pg?.dispose();for(const r of RG){r.material.dispose();r.children[0].material.dispose();}G.alarm=false;G.orders.gauge();}};}
