// Scenery parts: destructible props, tall-room walls and ceilings, signs.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {seeded} from './util.js';
const MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],HP=Math.PI/2;

/* h: half extents, hp, deb: debris count, boom/dmg: explosion, fx: special effect when destroyed, pts: damage bill */
export const DEF={
  crate:{h:[.6,.6,.6],hp:42,deb:12,cap:60,sh:1,pts:900},
  small:{h:[.36,.36,.36],hp:18,deb:7,cap:50,sh:1,pts:350},
  container:{h:[1.25,1.1,.9],hp:170,deb:28,cap:30,sh:1,pts:6000},
  barrel:{h:[.34,.55,.34],hp:14,deb:6,cap:50,sh:1,boom:4.6,dmg:150,pts:2500},
  cell:{h:[.42,.75,.42],hp:30,deb:8,cap:16,sh:1,boom:6,dmg:210,pts:12000,cy:1},
  console:{h:[.7,.58,.4],hp:34,deb:11,cap:44,sh:1,pts:8500,spark:1},
  block:{h:[.25,.25,.16],hp:24,deb:3,cap:640,sh:1,pts:220},
  glass:{h:[1,1.2,.05],hp:4,cap:40,pts:1800,glass:1},
  window:{h:[.95,.9,.06],hp:34,cap:30,pts:45000,glass:1},
  lamp:{h:[.9,.08,.22],hp:4,cap:40,deb:4,pts:600,spark:1},
  regulator:{h:[.6,1.25,.6],hp:420,cap:6,sh:1,deb:22,boom:5,dmg:120,pts:250000,cy:1},
  fighter:{h:[3.1,1.15,2.3],hp:330,cap:4,sh:1,deb:70,boom:7.5,dmg:190,fx:'fire',pts:4800000,big:1},
  tank:{h:[1.7,1,.95],hp:85,cap:8,sh:1,deb:26,boom:7,dmg:230,fx:'fire',pts:90000,big:1},
  rack:{h:[.95,.95,.55],hp:36,cap:8,sh:1,deb:14,fx:'missiles',pts:320000},
  coil:{h:[.55,1.6,.55],hp:46,cap:8,sh:1,deb:16,fx:'arc',pts:140000,spark:1},
  cryo:{h:[.62,1.1,.62],hp:40,cap:8,sh:1,deb:14,fx:'cryo',pts:75000},
  grav:{h:[.75,.6,.75],hp:50,cap:6,sh:1,deb:16,fx:'grav',pts:660000,spark:1},
  pipe:{h:[.34,1.25,.34],hp:20,cap:16,sh:1,deb:8,fx:'jet',pts:14000},
  drum:{h:[.7,.6,.7],hp:95,cap:48,sh:1,deb:16,pts:9000,stone:1},
  ammobox:{h:[.55,.34,.36],hp:10,cap:20,sh:1,deb:6,fx:'ammo',pts:1200},
  ladle:{h:[1.15,1,1.15],hp:70,cap:6,sh:1,deb:26,fx:'fire',boom:4.5,dmg:160,pts:400000,big:1},
  walk:{h:[2.4,.35,.85],hp:60,cap:10,sh:1,deb:34,pts:52000,big:1}};

export function propGeo(t){const g=new Geo(.9),w=0xffffff;
  switch(t){
    case'crate':g.box(0,0,0,1.1,1.1,1.1,0xb9b4a8,MT,{b:.03});for(const a of[-1,1])for(const b of[-1,1]){g.box(a*.55,0,b*.55,.12,1.2,.12,w,MT,{b:.02}).box(a*.55,b*.55,0,.12,.12,1.2,w,MT,{b:.02}).box(0,a*.55,b*.55,1.2,.12,.12,w,MT,{b:.02});}
      for(const s of[-1,1]){g.box(0,0,s*.555,.5,.3,.03,0x202326,DK).box(.1,.02,s*.575,.16,.05,.01,0x8a5a24,MT).box(s*.555,0,0,.03,.6,.5,0x8d897e,MT);}break;
    case'small':g.box(0,0,0,.72,.72,.72,w,MT,{b:.05}).box(0,.1,0,.74,.06,.74,0x24272a,DK).box(0,-.05,.365,.2,.14,.02,0x24272a,DK).box(0,-.05,-.365,.2,.14,.02,0x24272a,DK);break;
    case'container':g.box(0,0,0,2.4,2.1,1.7,0xd0cabd,MT,{b:.05});for(let i=-4;i<=4;i++)for(const s of[-1,1])g.box(i*.26,0,s*.86,.13,1.9,.07,w,MT,{b:.02});for(const a of[-1,1])for(const b of[-1,1])g.box(a*1.2,0,b*.85,.14,2.2,.14,0x2a2d30,DK).box(0,a*1.05,b*.85,2.5,.13,.14,0x2a2d30,DK);g.box(1.215,0,0,.04,1.7,1.3,0x8d897e,MT).box(1.24,0,.1,.04,1.5,.05,0x22252a,DK);break;
    case'barrel':g.cyl(0,0,0,.32,.32,1.08,0x54201a,[.3,.45,0],{s:14});for(const y of[-.5,-.17,.17,.5])g.ring(0,y,0,.325,.022,0x2a2d30,DK,{rx:HP,s:14});g.cyl(0,0,0,.326,.326,.2,0x6e5a1e,[.25,.55,0],{s:14}).cyl(.1,.56,.1,.05,.05,.06,0x2a2d30,DK);break;
    case'cell':g.cyl(0,-.66,0,.42,.44,.18,0x2a2d30,DK,{s:14}).cyl(0,.66,0,.44,.42,.18,0x2a2d30,DK,{s:14}).cyl(0,0,0,.28,.28,1.2,0x30f0e0,GL(2.4),{s:14});for(let i=0;i<4;i++){const a=i*1.571+.785;g.box(Math.cos(a)*.36,0,Math.sin(a)*.36,.07,1.25,.07,0xa8adb0,MT);}break;
    case'console':g.box(0,-.2,0,1.36,.76,.66,0x8a929a,MT,{b:.05}).box(0,.24,.02,1.4,.1,.8,0x24282d,DK,{rx:.28}).box(0,.305,0,1.2,.02,.55,0x10303e,GL(.6),{rx:.28}).box(0,.5,-.3,1.2,.42,.06,0x24282d,DK,{rx:-.15}).box(0,.5,-.262,1.08,.34,.02,0x7ab0d0,GL(.9),{rx:-.15});for(let i=0;i<7;i++)g.box(-.45+i*.15,.335-.02*(i%2),.1,.07,.02,.07,[0xff5030,0xffc040,0x50ffb0][i%3],GL(3),{rx:.28});g.box(0,-.45,.34,1.1,.03,.03,0x9ad8f0,GL(2));for(const s of[-1,1])g.box(s*.69,-.1,0,.05,.8,.6,0x3a3f44,DK,{b:.015});break;
    case'block':g.box(0,0,0,.49,.49,.3,0x6f6c65,[.12,.8,0],{b:.035}).box(0,0,0,.28,.28,.33,0x5a5852,[.12,.75,0],{b:.03});break;
    case'lamp':g.box(0,.03,0,1.8,.1,.44,0x2a2d30,DK).box(0,-.035,0,1.66,.05,.3,w,GL(6),{b:.01});break;
    case'regulator':g.cyl(0,-1.1,0,.6,.66,.3,0x2a2d30,DK,{s:16}).cyl(0,1.1,0,.66,.55,.3,0x2a2d30,DK,{s:16}).cyl(0,0,0,.33,.33,2,0xff5a20,GL(2.6),{s:16});break;
    case'fighter':{const A=0x7c8284,B=0x8a3420,K=0x2a2e32; // nose toward +x
      g.box(.2,0,0,4.2,.8,.95,A,MT,{b:.16,t:[.85,.6]}).box(2.6,-.05,0,1.2,.5,.6,A,MT,{b:.1,t:[.5,.5,-.3,0]}).box(1.1,.46,0,1.5,.42,.58,0x0c1116,[.3,.1,0],{b:.12,t:[.6,.6]}).box(1.1,.47,0,.06,.46,.62,K,DK).box(-1.2,.45,0,1.7,.2,.4,B,MT,{b:.05}).box(-1.7,1,0,.9,1,.1,B,MT,{b:.03,t:[.5,1,-.25,0]});
      for(const s of[-1,1]){g.box(-.5,-.02,s*1.3,1.9,.14,1.9,A,MT,{b:.04,ry:s*-.2}).box(-.3,.05,s*1.35,.5,.05,1.9,B,MT,{b:.012,ry:s*-.2}).box(-.3,-.05,s*2.15,2.2,.3,.22,K,DK,{b:.05}).cyl(1.05,-.05,s*2.15,.05,.06,.9,0x6a7074,CH,{rz:HP}).cyl(-1.7,.05,s*.5,.34,.28,1.5,K,DK,{rz:HP,s:16}).cyl(-2.47,.05,s*.5,.26,.26,.04,0x5ab8ff,GL(3),{rz:HP,s:16}).ring(-2.45,.05,s*.5,.31,.05,0x6a7074,CH,{ry:HP}).cyl(-.3,-.35,s*.9,.11,.11,1.3,0xe0dccf,MT,{rz:HP}).cyl(.45,-.35,s*.9,0,.11,.25,B,MT,{rz:-HP}).cyl(-.6,-.7,s*.7,.05,.05,.9,K,CH).box(-.6,-1.1,s*.7,.4,.12,.25,K,DK);}
      g.cyl(1.6,-.7,0,.05,.05,.9,K,CH).box(1.6,-1.1,0,.4,.12,.25,K,DK);for(let i=0;i<4;i++)g.box(-.6+i*.35,.12,.49,.2,.22,.02,0x8a9094,MT).box(-.6+i*.35,.12,-.49,.2,.22,.02,0x8a9094,MT);}break;
    case'tank':g.cyl(0,.05,0,.85,.85,2.7,0x8e7020,[.35,.4,0],{rz:HP,s:22}).ball(1.35,.05,0,.85,0x8e7020,[.35,.4,0],{sc:[.35,1,1],s:20}).ball(-1.35,.05,0,.85,0x8e7020,[.35,.4,0],{sc:[.35,1,1],s:20});for(const x of[-1.2,-.4,.4,1.2])g.ring(x,.05,0,.86,.035,0x2a2d30,DK,{ry:HP,s:24});for(const x of[-.9,.9])g.box(x,-.75,0,.3,.5,1.4,0x2a2d30,DK);g.box(0,.05,.87,1.1,.5,.03,0x15171a,DK).box(0,.05,.89,.9,.12,.01,0xa03018,[.2,.5,0]).box(0,.05,-.87,1.1,.5,.03,0x15171a,DK).box(0,.05,-.89,.9,.12,.01,0xa03018,[.2,.5,0]).cyl(.3,.95,0,.18,.18,.12,0x6a7074,CH).ring(-.3,1,0,.14,.03,0x6e2a1c,MT,{rx:HP,s:14});break;
    case'rack':g.box(0,-.8,0,1.8,.25,1,0x2a2d30,DK).box(0,.1,-.4,1.8,1.6,.12,0x4c5a4a,MT);for(const s of[-1,1])g.box(s*.88,0,0,.1,1.8,.9,0x4c5a4a,MT,{b:.03}).box(s*.94,.2,0,.02,.3,.6,0x8e7020,MT);for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=-.6+i*.4,y=-.45+j*.5;g.cyl(x,y,.02,.13,.13,.8,0x8c8a82,MT,{rx:HP,s:12}).cyl(x,y,.5,0,.13,.24,0x5e2018,[.3,.5,0],{rx:HP,s:12}).ring(x,y,.3,.135,.015,0x2a2d30,DK,{s:12});}break;
    case'coil':g.cyl(0,-1.45,0,.55,.6,.3,0x2a2d30,DK,{s:16}).cyl(0,-.3,0,.16,.22,2.1,0x8a4a22,[.8,.3,0],{s:14});for(let i=0;i<9;i++)g.ring(0,-1.2+i*.2,0,.25-i*.006,.05,0xc87a3a,CH,{rx:HP,s:18});g.add(new THREE.TorusGeometry(.4,.16,10,24),0,1.05,0,0xc9ced2,CH,HP).ball(0,1.3,0,.24,0x8ac8ff,GL(4));for(let i=0;i<3;i++){const a=i*2.094;g.box(Math.cos(a)*.45,-.95,Math.sin(a)*.45,.1,.9,.1,0x8e7020,MT,{ry:-a});}break;
    case'cryo':g.cyl(0,0,0,.5,.5,1.7,0xa8b0b2,[.3,.3,0],{s:20}).ball(0,.85,0,.5,0xa8b0b2,[.3,.3,0],{sc:[1,.45,1],s:20}).cyl(0,-.95,0,.56,.6,.25,0x2a2d30,DK,{s:18});for(const y of[-.5,.1,.7])g.ring(0,y,0,.51,.04,0x6a7074,CH,{rx:HP,s:22});g.cyl(0,-.2,0,.515,.515,.3,0x8ac8e0,GL(.8),{s:20});for(let i=0;i<4;i++){const a=i*1.571;g.cyl(Math.cos(a)*.56,0,Math.sin(a)*.56,.035,.035,1.8,0x9aa0a4,CH,{s:6});}g.ring(0,1.12,0,.16,.03,0x2a7ac8,MT,{rx:HP,s:14}).cyl(0,1.05,0,.06,.06,.15,0x6a7074,CH);break;
    case'grav':g.cyl(0,-.45,0,.72,.78,.3,0x2a2d30,DK,{s:20});g.ring(0,0,0,.62,.07,0x9aa0a4,CH,{rx:HP,s:28}).ring(0,.05,0,.5,.05,0x7a62c8,GL(1),{rx:HP,s:28}).ball(0,.18,0,.3,0x54489a,GL(.7),{s:16}).ring(0,.18,0,.42,.035,0xc9ced2,CH,{rx:.5,s:24}).ring(0,.18,0,.42,.035,0xc9ced2,CH,{rx:-.5,ry:1,s:24});for(let i=0;i<4;i++){const a=i*1.571+.785;g.box(Math.cos(a)*.6,-.1,Math.sin(a)*.6,.16,.7,.2,0x8c8a82,MT,{ry:-a,b:.03});}break;
    case'pipe':g.cyl(0,0,0,.2,.2,2.5,0x6e2a1c,[.4,.45,0],{s:14});for(const y of[-1.1,-.3,.5,1.1])g.cyl(0,y,0,.27,.27,.09,0x6a7074,CH,{s:14});g.cyl(0,.1,.25,.1,.1,.3,0x6a7074,CH,{rx:HP}).ring(0,.1,.42,.17,.03,0x8e7020,MT,{s:16}).box(0,.1,.42,.3,.03,.03,0x8e7020,MT).box(0,-.7,.21,.22,.3,.02,0x8a5a24,MT);break;
    case'drum':g.cyl(0,0,0,.66,.7,1.18,w,[.15,.7,0],{s:10});for(const y of[-.5,.5])g.cyl(0,y,0,.74,.74,.12,0x8a8f94,MT,{s:10});for(let i=0;i<5;i++){const a=i*1.257+.314;g.box(Math.cos(a)*.66,0,Math.sin(a)*.66,.06,.8,.1,0x58606a,MT,{ry:-a});}break;
    case'ammobox':g.box(0,0,0,1.1,.66,.7,0x4c5a3c,MT,{b:.04}).box(0,.22,0,1.14,.08,.74,0x24272a,DK).box(0,-.02,.36,.7,.2,.02,0x9a7c28,[.25,.5,0]).box(0,-.02,-.36,.7,.2,.02,0x9a7c28,[.25,.5,0]);for(const s of[-1,1])g.box(s*.56,.05,0,.04,.1,.3,0x6a7074,CH);break;
    case'ladle':g.cyl(0,-.1,0,1.1,.8,1.7,0x3a3632,[.5,.7,0],{s:20}).cyl(0,.72,0,1,1,.06,0xff8a20,GL(4),{s:20});for(const y of[-.7,0,.7])g.ring(0,y,0,1.1-(.7-y)*.2,.07,0x6a6258,DK,{rx:HP,s:24});for(const s of[-1,1])g.box(s*1.12,.9,0,.14,1.4,.2,0x2a2d30,DK);g.box(0,1.55,0,2.4,.14,.2,0x2a2d30,DK);break;
    case'walk':g.box(0,-.25,0,4.8,.12,1.6,0x3a3f44,DK,{b:.02});for(const s of[-1,1]){g.box(0,.3,s*.78,4.8,.05,.05,0x8e7020,MT,{b:.01}).box(0,.03,s*.78,4.8,.04,.04,0x8e7020,MT,{b:.01});for(let i=-3;i<=3;i++)g.box(i*.75,.05,s*.78,.05,.6,.05,0x6a7074,MT,{b:.01});}for(let i=-5;i<=5;i++)g.box(i*.43,-.18,0,.05,.05,1.5,0x6a7074,CH,{b:.01});g.box(0,-.33,.5,4.6,.02,.08,0xffd8a0,GL(.6),{b:.004});break;
  }return g.build();}

// ---- tall rooms: 2 m wall modules repeating every 8 m. Local space: x along the wall, +z into the room ----
export function tallWall(g,r,t,idx){const H=r.h,k=((idx%4)+4)%4,bay=Math.abs(Math.floor(idx/4))%3,top=H-1.1;
  g.box(0,(3+H)/2,-.06,2,H-3,.12,t.dark,DK,{b:.005});
  // gallery ledge with railing
  g.box(0,3.22,.42,2,.16,1,t.dark,DK,{b:.03}).box(0,3.1,.93,2,.14,.05,t.trim,MT,{b:.01}).box(0,3.9,.88,2,.05,.05,t.trim,MT,{b:.01}).box(0,3.6,.88,2,.03,.03,t.trim,MT,{b:.008}).box(0,3.6,.88,.05,.66,.05,0x6a7074,MT,{b:.01});
  if(k===0){ // giant buttress, tapering toward the ceiling
    g.box(-1,H*.5,.42,1.15,H,.95,t.wall,MT,{b:.05,t:[.8,1.5,0,.25]}).box(-1,1,.78,1.35,2,.7,t.dark,DK,{b:.1,t:[.85,.6]}).box(-1,H*.5+1,.96,.2,H*.62,.12,t.dark,DK,{b:.02}).box(-1,5.2,1.02,.1,1.1,.06,t.acc,GL(1.6),{b:.01}).box(-1.36,H*.5+1,.98,.16,H*.66,.2,t.dark,DK,{b:.03}).box(-.64,H*.5+1,.98,.16,H*.66,.2,t.dark,DK,{b:.03});for(let y=4.6;y<H-1;y+=2.4)g.box(-1,y,.85,1.35,.26,.75,t.trim,MT,{b:.06});}
  if(bay===0){ // turbine louvre, lit from behind
    g.box(k===0?.3:0,(4+top)/2,.02,k===0?1.3:2,top-4,.04,t.acc,GL(.035),{b:.002});for(let y=4.25;y<top;y+=.42)g.box(0,y,.2,2,.3,.07,t.wall,MT,{rx:.65,b:.015});if(k===2)g.box(1,(4+top)/2,.25,.24,top-4,.36,t.dark,DK,{b:.04});}
  else if(bay===1){for(let i=0;i<3;i++){const R=[.3,.2,.26][i],x=-.62+i*.62;if(k===0&&i===0)continue;g.cyl(x,(3.3+H)/2,.3,R,R,H-3.3,[0x8c8f8c,t.trim,0x5a6066][i],MT,{s:12});for(let y=5;y<H;y+=2.2)g.cyl(x,y+i*.3,.3,R+.06,R+.06,.16,0x2a2d30,DK,{s:12});}if(k===1)g.ring(.3,5.6,.72,.34,.05,0x6e2a1c,MT,{s:18}).box(.3,5.6,.72,.6,.05,.04,0x6e2a1c,MT).cyl(.3,5.6,.6,.05,.05,.3,0x6a7074,CH,{rx:HP});}
  else{let y=4.1;const hs=[1.7,1.1,2.2,1.5];for(let i=0;y<top-.5;i++){const h=Math.min(hs[i%4],top-y);g.box(k===0?.35:0,y+h/2,.1,k===0?1.2:1.88,h-.1,.24,i%2?t.dark:t.wall,MT,{b:.06});if(i%2===0&&k!==0){g.box(0,y+h/2,.24,1.2,h*.5,.06,t.dark,DK,{b:.03}).box(-.35,y+h/2,.28,.34,h*.3,.03,t.wall,MT,{b:.008}).box(.25,y+h/2,.28,.03,.03,.02,i%3?0x60c080:0xffb050,GL(1.4));}y+=h;}}
  g.box(0,H-.9,.3,2,.5,.7,t.wall,MT,{b:.08}).box(0,H-1.2,.5,2,.08,.1,t.dark,DK,{b:.01}).cyl(0,H-.45,.5,.18,.18,2,0x8c8f8c,MT,{rz:HP,s:10}).cyl(0,H-.35,.9,.1,.1,2,t.trim,MT,{rz:HP,s:8});}

export function tallCeiling(r){const g=r.g,t=r.th,y=r.h,cx=r.x+r.w/2,cz=r.z+r.d/2,R=seeded(r.id*7+3);
  for(let x=r.x+4;x<r.x+r.w;x+=8){ // triangular trusses
    g.box(x,y-.25,cz,.5,.5,r.d,t.dark,DK,{b:.06}).box(x,y-1.9,cz,.34,.3,r.d,t.wall,MT,{b:.05});for(let z=r.z+1,i=0;z<r.z+r.d-1;z+=2,i++)g.box(x,y-1.08,z+1,.16,2.3,.16,t.wall,MT,{rx:i%2?.85:-.85,b:.03});}
  for(let i=0;i<3;i++){const z=r.z+r.d*(.2+i*.3);g.box(cx,y-.5,z,r.w,.5,1.2,t.dark,DK,{b:.08}).box(cx,y-.78,z,r.w-1,.05,.16,t.trim,MT,{b:.01}).cyl(cx,y-.7,z+1,.22,.22,r.w,0x8c8f8c,MT,{rz:HP,s:10}).cyl(cx,y-.6,z+1.5,.12,.12,r.w,t.trim,MT,{rz:HP,s:8});}
  for(let i=0;i<14;i++){const x=r.x+3+R()*(r.w-6),z=r.z+3+R()*(r.d-6),L=1+R()*2.4;g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x,y-.6,z],[x+.6,y-.6-L,z+.4],[x+1.8+R(),y-.6-L*.9,z+1],[x+2.6,y-.6,z+1.2]].map(p=>new THREE.Vector3(...p))),10,.045,5),0,0,0,0x101214,[.1,.7,0]);}}

// painted signs: a texture atlas laid out in rows
const SIGN={BAY:['LAUNCH BAY 01',0],FND:['FOUNDRY 02',1],CMD:['COMMAND DECK 03',2],DNG:['DANGER',3],STEP:['NO STEP',4],HOT:['MOLTEN METAL',5],CHEV:['>>>>>>',6],HAZ:['#',7]};
export function signTex(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');x.textBaseline='middle';x.textAlign='center';
  for(const k in SIGN){const[s,i]=SIGN[k],y=i*128;if(s==='#'){x.save();x.beginPath();x.rect(0,y+30,1024,68);x.clip();x.fillStyle='#a08428';x.fillRect(0,y+30,1024,68);x.fillStyle='#15171a';for(let q=-2;q<18;q++){x.beginPath();x.moveTo(q*64,y+98);x.lineTo(q*64+32,y+98);x.lineTo(q*64+100,y+30);x.lineTo(q*64+68,y+30);x.fill();}x.restore();}
    else{x.fillStyle=i===3||i===5?'#9a3a26':i===6?'#a08428':'#b8b4a8';x.font=`900 ${s.length>12?104:112}px Impact,"Arial Black",sans-serif`;x.fillText(s,512,y+68,1000);}}
  x.globalCompositeOperation='destination-out';const R=seeded(4);for(let i=0;i<900;i++){x.globalAlpha=R()*.9;const a=R()*1024,b=R()*1024;x.fillRect(a,b,1+R()*26,1+R()*3);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
// list of [name,x,y,z,width,height,facing] -> mesh geometry. facing: 'floor' | angle around y
export function signGeo(list){const p=[],n=[],u=[],c=[],m=[],id=[];const M=new THREE.Matrix4(),E=new THREE.Euler(),V=new THREE.Vector3();
  for(const[k,x,y,z,w,h,f,ro=0]of list){const o=p.length/3,row=SIGN[k][1];M.makeRotationFromEuler(f==='floor'?E.set(-HP,0,ro):E.set(0,f,0)).setPosition(x,y,z);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){V.set(a*w/2,b*h/2,0).applyMatrix4(M);p.push(V.x,V.y,V.z);V.set(0,0,1).transformDirection(M);n.push(V.x,V.y,V.z);u.push((a+1)/2,1-(row+(1-b)/2)/8);c.push(1,1,1);m.push(.1,.6,0);}id.push(o,o+1,o+2,o,o+2,o+3);}
  const g=new THREE.BufferGeometry();const F=(a,s)=>new THREE.Float32BufferAttribute(a,s);g.setAttribute('position',F(p,3));g.setAttribute('normal',F(n,3));g.setAttribute('uv',F(u,2));g.setAttribute('color',F(c,3));g.setAttribute('aMat',F(m,3));g.setIndex(id);return g;}
