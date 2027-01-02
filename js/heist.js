// Mission: Bank heist. The Vault, the richest ship in the fleet: a banking hall, a lock hall with a round vault door eleven metres across,
// the vault, and the way out through the mint, the bullion gallery and the getaway bay. The story is in js/heistrun.js, the star in js/star.js.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {pick,seeded,rnd} from './util.js';
import {P} from './fx.js';
import {kit} from './levels.js';
import {DEF,tallWall} from './kit.js';
import {World,THEME} from './world.js';
import './places/parts.js';
import {uber} from './gfx.js';
import {wake} from './places/join.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GD=[1,.3,0],ST=[.05,.32,0],GL=g=>[0,.5,g],row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};
export const AU=0xd8a23a,AU2=0xa87622;
// ---- things worth stealing. They join the same list as the rest of the scenery ----
const BITS=[0xe0a83a,0xc08a28,0xf0c058],on=f=>(w,p,x,y,z)=>w.chaos?w.chaos.before(p,f,x,y,z):false;
Object.assign(DEF,{
  gold:{h:[.72,.46,.52],hp:34,deb:26,cap:26,sh:1,pts:620000,col:BITS},
  safe:{h:[.6,.95,.55],hp:80,deb:18,cap:16,sh:1,pts:240000,tall:1,lies:1,col:[0xe0a83a,0x3a4246,0xc08a28],onKill:on((C,p,x,y,z)=>C.topple(p,x,z))},
  coin:{h:[.24,1.5,1.5],hp:60,deb:24,cap:10,sh:1,pts:2500000,wheel:1.5,col:BITS,onKill:on((C,p,x,y,z)=>C.roll(p,x,z))},
  gcase:{h:[.6,.85,.6],hp:16,deb:22,cap:20,sh:1,pts:910000,spark:1,col:[0xbfe8f0,0xe0a83a,0xf0c058,0x2a2c2f]}});
function treasure(){World.G??={};const bar=(g,x,y,z,ry=0,c=AU)=>g.box(x,y,z,.44,.13,.19,c,GD,{b:.02,t:[.86,.7],ry});
  if(!World.G.gold){let g=new Geo(.9);g.box(0,-.4,0,1.44,.12,1.04,0x2a2622,DK,{b:.02});for(let y=0;y<5;y++)for(let i=0;i<3;i++)for(let j=0;j<5-(y>3?2:0);j++)bar(g,-.47+i*.47,-.27+y*.145,-.4+j*.2+(y>3?.2:0),0,(i+j+y)%4?AU:0xe8b850);World.G.gold=g.build();
    g=new Geo(.9).box(0,0,0,1.2,1.9,1.05,0x2c3436,MT,{b:.06}).box(0,.02,.5,1,1.66,.1,0x3c4648,MT,{b:.04}).cyl(.1,.15,.6,.2,.2,.1,AU,GD,{rx:HP,s:20}).cyl(.1,.15,.66,.06,.06,.1,0x1a1c1e,DK,{rx:HP,s:12}).box(-.3,.15,.6,.08,.42,.08,AU,GD,{b:.02}).box(0,.75,.56,.7,.1,.03,AU,GD,{b:.01});for(const s of[-1,1])for(const y of[-.6,.6])g.cyl(.52*1,y,.5,.05,.05,.3,0x8c8f8c,CH,{s:8});World.G.safe=g.build();
    g=new Geo(.9).cyl(0,0,0,1.5,1.5,.34,AU,GD,{rz:HP,s:40}).ring(0,0,0,1.44,.1,0xf0c058,GD,{ry:HP,s:40});for(const s of[-1,1]){g.ring(s*.18,0,0,1.15,.035,0xf0c058,GD,{ry:HP,s:36}).box(s*.18,.12,0,.08,.75,.62,AU2,GD,{b:.1}).box(s*.2,.2,0,.08,.12,.44,0x1a1408,DK,{b:.02}).box(s*.18,-.5,0,.08,.3,.9,AU2,GD,{b:.08});for(let i=0;i<24;i++){const a=i*.2618;g.box(s*.17,Math.cos(a)*1.31,Math.sin(a)*1.31,.06,.07,.07,0xf0c058,GD,{b:.01});}}World.G.coin=g.build();
    g=new Geo(.9).box(0,-.42,0,1.15,.85,1.15,0x1b2624,ST,{b:.05}).box(0,.03,0,1.2,.07,1.2,AU2,GD,{b:.02}).box(0,.2,0,.34,.2,.34,AU,GD,{b:.05,t:[.5,.5]}).ball(0,.45,0,.17,0xfff0c0,GL(1.4),{s:10,t:6});for(const a of[-1,1])for(const b of[-1,1])g.box(a*.56,.42,b*.56,.05,.8,.05,AU2,GD,{b:.01});g.box(0,.82,0,1.2,.06,1.2,AU2,GD,{b:.02});World.G.gcase=g.build();}}

// ---- the bank's own walls: green marble, brass and rows of deposit boxes ----
function marble(w,r){const t=r.th,g=r.g,f=r.f,H=r.h,pl=new THREE.PlaneGeometry(r.w,r.d),cx=r.x+r.w/2,cz=r.z+r.d/2;f.add(pl,cx,0,cz,t.floor,[.1,.34,0],-HP);g.add(pl,cx,H,cz,t.dark,DK,HP);
  for(let x=r.x+4;x<r.x+r.w;x+=4)g.box(x,H-.35,cz,.5,.7,r.d,t.dark,DK,{b:.05}).box(x,H-.74,cz,.2,.08,r.d,t.trim,GD,{b:.02});for(let z=r.z+4;z<r.z+r.d;z+=4)g.box(cx,H-.25,z,r.w,.5,.4,t.dark,DK,{b:.05}).box(cx,H-.52,z,r.w,.06,.14,t.trim,GD,{b:.02});
  for(let j=0;j<r.d/2;j++)for(let i=0;i<r.w/2;i++){const x=r.x+i*2+1,z=r.z+j*2+1;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const o=w.idAt(x+dx*2,z+dz*2);if(o===r.id)continue;const ex=x+dx,ez=z+dz,e=w.edges.get(ex+','+ez);if(e==='none')continue;
    g.base=new THREE.Matrix4().makeRotationY(Math.atan2(-dx,-dz)).setPosition(ex,0,ez);const k=((Math.round((dx?ez:ex)/2+40)%4)+4)%4;
    if(e==='open')g.box(0,(3.1+H)/2,-.02,2,H-3.1,.2,t.dark,DK,{b:.01}).box(0,3.3,.22,2,.34,.5,t.trim,GD,{b:.06}).box(0,3.85,.16,2,.5,.16,t.wall,ST,{b:.05});
    else{if(e==='big')w.wall(g,r,t,e,0,ex,ez,dx,dz);else skin(g,t,H,k);w.solid(ex-(dx?.16:1),0,ez-(dz?.16:1),ex+(dx?.16:1),H,ez+(dz?.16:1),{wall:1});}
    g.base=null;}}}
function skin(g,t,H,k){g.box(0,H/2,-.06,2,H,.12,t.dark,DK,{b:.005});if(t.plain)return;
  g.box(0,.22,.14,2,.44,.3,t.dark,ST,{b:.05}).box(0,.95,.06,1.94,.9,.14,t.wall,ST,{b:.04}).box(0,1.47,.13,2,.08,.14,t.trim,GD,{b:.02});
  if(k===0)g.box(0,H/2,.3,.95,H,.5,t.wall,ST,{b:.1}).box(0,.5,.42,1.25,1,.55,t.dark,ST,{b:.08}).box(0,1.1,.42,1.15,.14,.6,t.trim,GD,{b:.03}).box(0,H-1.5,.42,1.2,.9,.6,t.trim,GD,{b:.1,t:[1.25,1.2]}).box(-.3,H/2,.56,.08,H-4.4,.06,t.trim,GD,{b:.01}).box(.3,H/2,.56,.08,H-4.4,.06,t.trim,GD,{b:.01}).box(0,(H+2.4)/2,.56,.12,Math.max(.5,H-7.6),.05,t.acc,GL(1.3),{b:.01}).box(0,3,.66,.26,.7,.2,0xffe2b0,GL(2.2),{b:.05}).box(0,3,.62,.4,.9,.12,t.trim,GD,{b:.03});
  else if(k===2){for(let i=0;i<4;i++)for(let j=0;j<5;j++){const x=-.72+i*.48,y=1.78+j*.48;g.box(x,y,.05,.44,.44,.1,(i*3+j)%5?t.box:AU2,GD,{b:.02}).cyl(x+.1,y,.12,.035,.035,.05,0x1c1a16,DK,{rx:HP,s:6});}}
  else g.box(0,2.75,.05,1.86,2.3,.14,t.wall,ST,{b:.06}).box(0,2.75,.13,1.5,1.9,.04,t.dark,ST,{b:.03}).box(0,2.75,.155,.1,1.9,.02,t.trim,GD,{b:.004});
  g.box(0,4.25,.16,2,.14,.3,t.trim,GD,{b:.03}).box(0,4.42,.12,2,.06,.05,t.acc,GL(1.5),{b:.01});if(k)for(let y=4.6;y<H-1.4;y+=2.1){const h=Math.min(2,H-1.3-y);if(h>.5)g.box(0,y+h/2,.02,1.9,h-.06,.14,t.wall,ST,{b:.05});}g.box(0,H-.9,.35,2,.4,.7,t.trim,GD,{b:.08});}
Object.assign(THEME,{
  bank:{wall:0x3c5a4c,dark:0x131c1a,acc:0xffd9a0,trim:0xc08c30,floor:0x56625c,box:0x7a6a44,shell:marble},
  locks:{wall:0x4c5456,dark:0x1a1d20,acc:0xffa850,trim:0xa87a2c,floor:0x4a5054,box:0x666e70,shell:marble},
  vault:{wall:0x6a5a34,dark:0x1a1610,acc:0xffd080,trim:0xd09a38,floor:0x7a6840,box:0xa88438,plain:1,shell:marble},
  gallery:{wall:0x6c2c24,dark:0x1a1210,acc:0xffd9a0,trim:0xc08c30,floor:0x54443c,box:0x8a6a34,shell:marble}});

export const WALLS={mint:{x:112,z:18,ax:0,len:8},hall:{x:94,z:34,ax:1,len:8},mid:{x:72,z:34,ax:1,len:8},bay:{x:50,z:34,ax:1,len:8},out:{x:4,z:44,ax:1,len:16,h:7,rx:5.2,ry:4.4,cy:2.6,thick:.8,col:0x5c6668}};
export const DOOR={x:94,y:4.4,r:5},VC=[112,0],LOCKS=[[66,-21],[66,21]];

export function heistMap(w,op={}){treasure();
  w.size(-4,-26,138,92);wake(w);
  const A=w.room('Banking hall',0,-18,40,36,13,'bank'),c1=w.room('Security',40,-4,10,8,4,'hall'),B=w.room('Lock hall',50,-22,44,44,16,'locks'),V=w.room('The vault',94,-18,36,36,17,'vault'),M=w.room('The mint',94,18,36,28,11,'foundry'),F=w.room('Bullion gallery',72,26,22,16,8,'gallery'),F2=w.room('Bullion gallery',50,26,22,16,8,'gallery'),H=w.room('Getaway bay',4,24,46,38,15,'hangar');
  w.areas=[A,B,V,M,F,F2,H];
  for(const x of[40,50])row(z=>w.edge(x,z,'open'),-2,2);row(x=>{w.edge(x,-4,'window');w.edge(x,4,'window');},42,48);row(z=>w.edge(94,z,'none'),-6,6);
  row(x=>w.edge(x,18,'open'),108,116);for(const x of[94,72,50])row(z=>w.edge(x,z,'open'),30,38);row(z=>w.edge(4,z,'none'),36,52);row(x=>w.edge(x,62,'big'),14,42);row(x=>w.edge(x,-18,'big'),10,30);
  // the getaway bay's outer door is a gap in an ordinary hangar wall: leave those pieces out
  {const t0=H.th,W0=w.wall,S0=w.solid;let gap=false;H.th={...t0,tall:(...a)=>{if(!gap)tallWall(...a);},shell(q,r){const keep=H.th.shell;H.th.shell=null;q.wall=function(g,a,t,e,...o){gap=e==='none';if(!gap)W0.call(q,g,a,t,e,...o);};q.solid=function(...a){if(gap){gap=false;return null;}return S0.apply(q,a);};q.shell(r);delete q.wall;delete q.solid;H.th.shell=keep;}};}
  w.begin();w.grid.void=true;const S=w.static.bind(w),{c,b,K,col,one,hang}=kit(w),R=seeded(5),lamp=(x,z,y,c,I,r)=>w.lampAt(x,z,y,c,I,r);
  // ---- banking hall ----
  {const g=A.g,f=A.f;f.box(20,.006,0,39,.02,5,0x6e2018,[0,.9,0],{b:.002});for(const s of[-1,1])f.box(20,.012,s*2.6,39,.03,.14,AU,GD,{b:.004});f.ring(20,.01,0,4.4,.07,AU,GD,{rx:HP,s:48}).ring(20,.01,0,5.2,.1,AU,GD,{rx:HP,s:48});
    // chandelier
    g.cyl(20,11.4,0,.14,.14,3.4,0x2a241a,DK,{s:10}).cyl(20,9.5,0,.9,.35,.8,AU2,GD,{s:20});for(const[q,y]of[[4.2,8.7],[2.6,9.1]]){g.ring(20,y,0,q,.15,AU,GD,{rx:HP,s:48});for(let i=0;i<q*6;i++){const a=i/(q*6|0||1)*6.2832;g.cyl(20+Math.cos(a)*q,y+.3,Math.sin(a)*q,.07,.1,.42,0xffe0a8,GL(3.4),{s:8});}}for(let i=0;i<6;i++){const a=i*1.047;g.box(20+Math.cos(a)*2.1,9,Math.sin(a)*2.1,4.2,.1,.12,AU2,GD,{ry:-a,rz:-.08,b:.03});}w.light(20,0,15,0xffd090,1.1);
    for(const s of[-1,1])for(const x of[7,13.5,26.5,33])pillar(w,A,x,s*9.5,13);
    // tellers
    for(const z of[-14,-11.6,-7,7,11.6,14]){one('console',29,z,-HP);}for(const s of[-1,1]){S(A,30.2,0,s*11,.9,1.1,9,0x24332e,undefined,{b:.08});g.box(30.2,1.16,s*11,1.15,.1,9.2,AU2,GD,{b:.03});for(let i=0;i<4;i++)w.prop('glass',30.2,2.4,s*(7.6+i*2.2),{fixed:true,ry:HP});g.box(30.2,3.75,s*11,.5,.25,9.2,AU2,GD,{b:.05});}
    for(const[x,z]of[[35,-15],[35,-12.6],[36.6,-15],[35,15],[36.6,15],[35,12.6]])one('gold',x,z,0);for(const z of[-16.7,-8,8,16.7])one('safe',38.6,z,-HP);
    for(const[x,z]of[[10,-6],[10,6],[16.5,-13],[16.5,13],[23.5,-13],[23.5,13]])one('gcase',x,z);one('coin',20,-15.2,HP);one('coin',20,15.2,HP);one('coin',4,-13);one('coin',4,13);
    w.blocks(14,-4.5,4,4,0);w.blocks(24,4,4,4,0);w.blocks(33,-4,3,4,1);w.blocks(26,-10,3,4,1);for(const[x,z]of[[12,10],[12.8,10.7],[25,-7],[34,5],[8,-15]])b(x,z);one('ammobox',11.5,-9);one('ammobox',33,9);one('ammobox',22,11);one('tank',22.5,-9.5);one('coil',37.5,4.8);one('coil',37.5,-4.8);
    for(const x of[8,20,32])for(const s of[-1,1])lamp(x,s*6.5,8.5,0xffe0b0,2.1,12);w.light(20,0,16,0xffd090,.9);w.shafts.push([10,30,-17.6,-17.6,13,1,12,0xbcd8ff]);}
  // ---- security corridor ----
  one('ammobox',47,-3.1);one('pipe',49,3.1);lamp(45,0,3.5,0xffe6c0,1.8,8);w.gate=[w.door(40,0,1,4,true,'hall'),w.door(50,0,1,4,false,'hall')];
  // ---- lock hall ----
  {const g=B.g,f=B.f;for(const s of[-1,1]){const z=s*21;
      // lock housing, with a great bolt running along the wall to the door
      S(B,66,0,z+s*.2,8.4,8.6,1.4,0x2c3236,undefined,{b:.25});g.ring(66,4.2,z-s*.55,3.55,.3,AU2,GD,{s:48}).cyl(66,4.2,z-s*.4,3.5,3.5,.3,0x15181a,DK,{rx:HP,s:40});for(const a of[-1,1])g.box(66+a*3.9,4.3,z-s*.5,.5,8,.5,0x4c5456,MT,{b:.1});
      g.box(79,6.6,s*20.9,19,.3,1.1,0x24282b,DK,{b:.06}).box(79,5.1,s*20.9,19,.3,1.1,0x24282b,DK,{b:.06});for(let x=71;x<90;x+=3)g.box(x,5.85,s*21.2,.4,2,1.2,0x4c5456,MT,{b:.08});
      for(const x of[56,86])pillar(w,B,x,s*13,16,1);}
    f.ring(78,.01,0,7,.1,AU,GD,{rx:HP,s:56}).ring(78,.01,0,7.8,.05,AU,GD,{rx:HP,s:56});for(const s of[-1,1]){f.box(74,.006,s*3.4,36,.02,.16,AU2,GD,{b:.003});for(let i=0;i<9;i++)f.box(57+i*4,.006,s*3.9,1.4,.02,.3,0x94761e,[.2,.6,0],{b:.002,ry:.6*s});}
    one('tank',57,-18);one('tank',88,17.5);one('rack',76,-19);one('rack',76,19);one('coil',55,7);one('coil',61,-13);one('cryo',90,-13);one('cryo',58,15);one('grav',72,9.5);one('grav',71,-10);one('cell',82,-16);one('cell',54,-10);
    w.blocks(60,-7,5,5,0);w.blocks(60,7,5,5,0);w.blocks(70,-13,5,5,1);w.blocks(70,9,5,5,1);w.blocks(81,-9,5,4,0);w.blocks(81,9,5,4,0);w.blocks(75,-3,3,4,1);w.blocks(75,1,3,4,1);
    for(const[x,z,n]of[[64,-4,2],[65.3,-4.4,1],[66,5,2],[79,-12,2],[78,13,2],[53,16,2],[54.3,16.4,1],[87,5.4,1]])c(x,z,n);for(const[x,z]of[[63,10],[63.8,10.5],[73,-6],[84,13],[84.8,13.5],[58,-3.5],[78,6]])b(x,z);K(53,-19);K(53,-19,3.3);K(90.5,20,1.1);hang('container',62,8,-4);hang('container',80,8,6,HP);hang('walk',74,7.5,15);
    for(const[x,z]of[[53,-6],[88,-19.8],[64,15.5],[73,16],[56,11]])one('ammobox',x,z);for(const[x,z]of[[92,-15],[92,15],[92,-12],[92,12]])one('safe',x,z,-HP);
    for(const x of[58,70,82])for(const s of[-1,1])lamp(x,s*10,9.5,0xffe2bc,2.3,13);for(const s of[-1,1])w.light(66,s*17,8,0xff7a30,1.5);w.glowDoor=w.light(89.5,0,13,0xffbe70,4);}
  vaultDoor(w,B);
  // ---- the vault: a round strongroom, its walls made of deposit boxes ----
  {const[cx,cz]=VC,g=V.g,f=V.f,Rr=17,N=44;
    for(let i=0;i<N;i++){const a=(i+.5)/N*6.2832,x=cx+Math.cos(a)*Rr,z=Math.sin(a)*Rr;if(x<97&&Math.abs(z)<5.6||z>14&&Math.abs(x-112)<5.2)continue;g.base=new THREE.Matrix4().makeRotationY(-a-HP).setPosition(x,0,z);
      g.box(0,6.5,-.25,2.5,13,.4,0x1a1610,DK,{b:.02}).box(-1.22,6.5,.1,.22,13,.45,AU2,GD,{b:.05}).box(0,13,.2,2.6,.6,1,AU2,GD,{b:.12}).box(0,.25,.15,2.5,.5,.5,0x1a1610,ST,{b:.06});
      for(let j=0;j<7;j++)for(let k=0;k<2;k++){const X=-.5+k*1.06,Y=1.3+j*1.7,h=(i*7+j*3+k)%9;if(h===4)g.box(X,Y,-.02,.9,1.5,.06,0x0c0a08,DK).box(X,Y-.5,.1,.5,.2,.3,AU,GD,{b:.03});else g.box(X,Y,.06,.98,1.6,.16,h===7?0x5a4a28:h%2?0xa8823a:0x93722f,GD,{b:.05}).cyl(X,Y,.18,.17,.17,.1,0x2a241a,DK,{rx:HP,s:12}).ring(X,Y,.22,.15,.025,AU,GD,{s:14});}
      if(i%4===0)g.box(0,12.2,.25,1.8,.16,.1,0xffe0a0,GL(3),{b:.02});g.base=null;}
    // the corners behind the round wall are solid
    for(let z=-18;z<18;z+=2){const m=Math.max(Math.abs(z),Math.abs(z+2)),hw=Math.sqrt(Math.max(0,Rr*Rr-m*m)),melt=z>=14,door=m<=4;const L=cx-hw,Q=cx+hw;if(melt){w.solid(94,0,z,108,13,z+2,{wall:1});w.solid(116,0,z,130,13,z+2,{wall:1});w.grid.fill(94,z,108,z+2,1);w.grid.fill(116,z,130,z+2,1);continue;}
      if(!door&&L>94.3){w.solid(94,0,z,L,13,z+2,{wall:1});w.grid.fill(94,z,L-.3,z+2,1);}if(Q<129.7){w.solid(Q,0,z,130,13,z+2,{wall:1});w.grid.fill(Q+.3,z,130,z+2,1);}}
    for(const s of[-1,1])g.box(112+s*4.3,2.4,16,.5,4.8,4.4,AU2,GD,{b:.1});g.box(112,4.9,16.1,9.1,.6,4.4,AU2,GD,{b:.1}).box(112,5.3,14.2,7,.1,.1,0xffe0a0,GL(2));
    // stepped dome and the crane that holds the star
    for(let i=0;i<4;i++)g.ring(cx,13.6+i*.95,cz,15.6-i*3.3,.7,i%2?0x2a241a:AU2,i%2?DK:GD,{rx:HP,s:56});g.cyl(cx,13.5,cz,1.6,2.6,7,0x2a241a,DK,{s:28}).cyl(cx,10.3,cz,2.2,1.2,1,AU2,GD,{s:28});for(let i=0;i<8;i++){const a=i*.785;g.box(cx+Math.cos(a)*7,16.2,cz+Math.sin(a)*7,13,.7,.5,0x2a241a,DK,{ry:-a,b:.06});}
    S(V,cx,0,cz,5.4,.34,5.4,0x2a241a,undefined,{b:.1});f.ring(cx,.03,cz,6,.14,AU,GD,{rx:HP,s:56}).ring(cx,.03,cz,9.5,.08,AU,GD,{rx:HP,s:64});g.cyl(cx,.2,cz,3.4,3.7,.4,AU2,GD,{s:40}).cyl(cx,.42,cz,2.6,2.8,.14,0x1a1610,DK,{s:40});
    for(let i=0;i<4;i++){const a=i*HP+.785;g.box(cx+Math.cos(a)*3.5,1.1,cz+Math.sin(a)*3.5,.6,2,.5,0x3a3022,MT,{ry:-a,b:.1,t:[.6,.7]}).box(cx+Math.cos(a)*3.2,2.3,cz+Math.sin(a)*3.2,.9,.3,.24,AU,GD,{ry:-a,rz:-.5,b:.05});}
    // heaps of bullion. Nobody has ever counted it
    for(const[x,z,k]of[[101,-9,1.5],[105,-13.5,1.3],[120,-12.5,1.6],[125,-6,1.3],[126,5,1.5],[121,12,1.3],[102,10.5,1.4]]){g.ball(x,-.25*k,z,1.7*k,0x9a7228,GD,{sc:[1,.55,1],s:18,t:10});w.solid(x-1.15*k,0,z-1.15*k,x+1.15*k,.62*k,z+1.15*k,{});for(let i=0;i<46;i++){const a=R()*6.28,q=Math.sqrt(R())*1.9*k,y=Math.sqrt(Math.max(0,1-(q/(1.75*k))**2))*.93*k-.25*k;g.box(x+Math.cos(a)*q,Math.max(.06,y+.03),z+Math.sin(a)*q,.5,.14,.22,pick([AU,AU,0xe8b850,AU2]),GD,{ry:R()*3,rx:(R()-.5)*.9,rz:(R()-.5)*.9,b:.02});}}
    for(const[x,z]of[[103.5,-4],[103.5,4.5],[109,-9],[115,-10],[120.5,-3.5],[120.5,4],[116,9],[108,9],[123,0]])one('gold',x,z,R()<.5?0:HP);one('coin',98.5,-7.5,.0);one('coin',118,-14,HP);one('coin',127,0);one('coin',104,13,HP);for(const[x,z]of[[111,-13.6],[107.3,-13.6]])one('safe',x,z,0);one('gcase',106,-7.5);one('gcase',118,7);one('ammobox',101,0);one('ammobox',122,8.5);one('ammobox',113,-11);
    for(let i=0;i<6;i++){const a=i*1.047+.5;w.light(cx+Math.cos(a)*12,Math.sin(a)*12,11,0xffca78,1);}w.starLight=w.light(cx,cz,20,0xffb860,3.4);V.view=true;
    w.rings=[];for(const[q,t]of[[2.05,.16],[2.5,.13],[2.95,.19]]){const k=new Geo(.8).ring(0,0,0,q,t,AU,GD,{s:52});for(let i=0;i<6;i++){const a=i*1.047;k.box(Math.cos(a)*q,Math.sin(a)*q,0,.34,.5,.44,0x3a3022,DK,{rz:a,b:.05}).box(Math.cos(a)*(q-.2),Math.sin(a)*(q-.2),0,.08,.26,.2,0xfff0c0,GL(3),{rz:a,b:.01});}const m=new THREE.Mesh(k.build(),w.mHull);m.position.set(cx,4.9,cz);m.castShadow=true;w.scene.add(m);w.rings.push(m);}w.ringK=1;
    w.anim.push(dt=>{const v=V.vis!==false;w.rings.forEach((m,i)=>{m.visible=v&&w.ringK>.02;m.rotation.x+=dt*[.7,-.5,.33][i]*w.ringK;m.rotation.y+=dt*[.4,.6,-.45][i]*w.ringK;});});}
  // ---- the mint: molten gold and two presses that do not stop for anyone ----
  {const g=M.g,f=M.f;w.pool(M,120,24,128,28);w.pool(M,97,42,111,45);
    w.press=[];for(const[x,z,p]of[[104,34,0],[120,35,1.3]]){f.box(x,.02,z,5,.06,5,0x2a2d30,DK,{b:.01});for(const s of[-1,1])f.box(x,.05,z+s*2.3,4.8,.04,.3,0x94761e,[.2,.6,0],{b:.004}).box(x+s*2.3,.05,z,.3,.04,4.8,0x94761e,[.2,.6,0],{b:.004});
      for(const a of[-1,1])for(const s of[-1,1])S(M,x+a*2.9,0,z+s*2.9,.7,10.8,.7,0x4a4640,undefined,{b:.1});g.box(x,9.4,z,6.6,1.6,6.6,0x3a3430,MT,{b:.2}).box(x,8.5,z+3.1,4,.3,.2,0xffa040,GL(1.4));
      const k=new Geo(.6).box(0,.8,0,4.2,1.6,4.2,0x7a2c1c,MT,{b:.2}).box(0,.1,0,4.4,.3,4.4,0x2a2d30,DK,{b:.08}).cyl(0,4.5,0,.7,.7,6,0x9aa0a4,CH,{s:18}).ring(0,1.7,0,1.1,.16,AU2,GD,{rx:HP,s:22});const m=new THREE.Mesh(k.build(),w.mHull);m.castShadow=true;m.position.set(x,5,z);w.scene.add(m);w.press.push({x,z,m,t:p,y:5,down:false});}
    g.cyl(124,5.5,26,1.3,1.8,6,0x3a3430,DK,{s:20}).cyl(124,2.1,26,.5,.5,2.6,0xffb040,GL(3),{s:14}).cyl(104,7,44.3,.5,.5,5,0x3a3430,DK,{s:14}).cyl(104,2.6,43.5,.28,.28,4.6,0xffb040,GL(3),{s:10});
    for(const[x,z]of[[98,21],[99.6,21],[98,23],[126,43],[124.4,43],[126,41],[115,43.5],[116.6,43.5]])one('gold',x,z);one('ladle',112,42);one('cell',99,39);one('rack',117,20.5);one('tank',127.8,33.5,HP);one('cryo',96,30);one('coil',116,39.5);one('coin',113,38,0);one('coin',110,30.5,HP);
    w.blocks(107,23,4,5,1);w.blocks(113,28,4,5,0);w.blocks(98,27,4,4,0);w.blocks(122,31,4,4,0);w.blocks(100,37.6,4,4,0);for(const[x,z,n]of[[102,21,2],[110,40,2],[122,39,1],[127,30,2]])c(x,z,n);for(const[x,z]of[[108.5,37],[101,29.5],[118,31]])b(x,z);one('ammobox',105,20);one('ammobox',123,44);one('ammobox',97,35.5,HP);hang('ladle',116,6.5,33);hang('walk',104,7.6,27.2);
    for(const[x,z]of[[101,25],[115,25],[124,37],[109,39]])lamp(x,z,6.5,0xffce98,1.9,11);w.light(124,26,9,0xff9030,2.2);w.light(104,43,9,0xff9030,2);}
  // ---- bullion gallery: a long straight hall, made for bowling ----
  for(const[q,r]of[[F,72],[F2,50]]){const g=q.g,f=q.f;f.box(r+11,.006,34,22,.02,6,0x7a1c14,[0,.9,0],{b:.002});for(const s of[-1,1]){f.box(r+11,.012,34+s*3.1,22,.03,.14,AU,GD,{b:.004});for(const x of[4,11,18]){pillar(w,q,r+x,34+s*5.2,8,0,.55);}one('gcase',r+7.5,34+s*6.8);one('gcase',r+14.5,34+s*6.8);}lamp(r+6,34,6.4,0xffdca8,1.9,10);lamp(r+16,34,6.4,0xffdca8,1.9,10);}
  one('coin',92,28.5,HP);one('coin',60,39.5,HP);one('ammobox',89,27.5);one('ammobox',67.5,40.3);one('ammobox',55.5,27.6);
  // ---- getaway bay ----
  {const g=H.g,f=H.f;frame(H,4,44,16,7);one('fighter',20,55,HP);one('fighter',34,55,-HP);one('tank',12,28);one('tank',44,57);one('tank',26,27,HP);one('rack',33,27);one('rack',14,59);one('coil',47,45);one('coil',9,32.5);one('cryo',39,46);one('cryo',17,37);one('grav',29,40);one('pipe',5.2,57);
    K(7,26.2);K(7,26.2,3.3);K(9.7,26.2);K(46,60);K(43.3,60);K(46,60,3.3);K(40,26.4);K(22,47);w.blocks(38,31,5,5,1);w.blocks(38,36,5,5,1);w.blocks(28,46,5,5,0);w.blocks(20,33,5,5,0);w.blocks(14,44,5,4,1);w.blocks(30,33.5,4,4,0);
    hang('container',18,7,42);hang('container',34,7.2,38,HP);hang('walk',26,7.5,50);hang('fighter',27,8.6,34);for(const[x,z,n]of[[42,42,2],[43.3,42.5,1],[25,37,2],[11,51,2],[12.3,51.4,3],[33,50,1]])c(x,z,n);for(const[x,z]of[[36,44],[36.8,44.5],[24,42],[18,29],[45,29],[9,38],[28,58]])b(x,z);for(const[x,z]of[[44,37],[22,59],[10,35.5],[31,29]])one('ammobox',x,z);
    w.signs.push(['BAY',28,.02,40,15,1.9,'floor',-HP],['HAZ',6,.02,44,12,1,'floor',HP],['DNG',4.55,8.1,44,8,1.4,HP]);for(const x of[12,26,40])for(const z of[33,51])lamp(x,z,8.5,0xffe6c4,2.2,13);w.light(8,44,9,0xff5030,1.4);}
  for(const k in WALLS){const o=WALLS[k],l=o.len/2;o.ax?w.grid.fill(o.x-.3,o.z-l,o.x+.3,o.z+l,1):w.grid.fill(o.x-l,o.z-.3,o.x+l,o.z+.3,1);}
  // where guards drop in
  w.drops=[[[8,0],[14,8],[24,0],[18,-7],[27,13],[34,0],[22,8],[12,-12],[36,10],[30,-4]],[[58,0],[64,12],[64,-10],[74,-7],[76,8],[86,0],[85,-6],[85,11],[57,-13],[70,0],[78,-17],[60,18]],[[100,-3],[104,8],[115,-7],[118,5],[108,-11],[112,10],[122,-8],[100,4]],[[100,24],[108,33],[116,24],[123,40],[118,42],[104,39],[111,26],[126,37]],[[76,34],[80,32],[84,36],[88,34]],[[54,34],[58,32],[62,36],[66,34]],[[42,34],[30,37],[20,40],[12,46],[24,52],[36,50],[10,40],[40,53],[18,31]]];
  w.start={x:5,z:0,yaw:HP};
  // the bank keeps its walls cleaner than most ships do
  exterior(w);w.ready=()=>{const m=w.mBank=uber(w.gfx.hull,{detail:w.gfx.q.detail,chip:'.3'});for(const r of[A,B,V,F,F2])r.mesh.material=m;};}

// columns hold the roof up and stop bullets, the star included
function pillar(w,r,x,z,H,steel,k=.9){const g=r.g;w.solid(x-k,0,z-k,x+k,H,z+k,{wall:1});w.grid.fill(x-k*.8,z-k*.8,x+k*.8,z+k*.8,1);const c=steel?0x59636a:0x45685a;g.cyl(x,H/2,z,k*.82,k*.95,H,c,steel?MT:ST,{s:20}).box(x,.35,z,k*2.3,.7,k*2.3,r.th.dark,ST,{b:.08}).ring(x,.85,z,k,.1,AU,GD,{rx:HP,s:26}).ring(x,H-1.4,z,k*.95,.12,AU,GD,{rx:HP,s:26}).cyl(x,H-.7,z,k*1.5,k,1.3,AU2,GD,{s:20}).ring(x,3.1,z,k*.93,.06,0xffd9a0,GL(1.6),{rx:HP,s:26});}
function frame(r,x,z,L,h){const g=r.g,H=r.h;for(const s of[-1,1])g.box(x+.1,h/2,z+s*(L/2+.6),1.1,h+1.2,1.3,0x8e7020,MT,{b:.15});g.box(x+.1,h+.5,z,1.1,1.1,L+2.4,0x8e7020,MT,{b:.15}).box(x-.05,(h+H)/2+.4,z,.3,H-h-.6,L+1.6,0x5a6063,MT,{b:.05});for(let i=0;i<6;i++)g.box(x+.68,h+.5,z-L/2+1+i*(L-2)/5,.05,.5,.9,i%2?0x15171a:0xff5030,i%2?DK:GL(2),{b:.01});for(let y=h+1.6;y<H;y+=1.6)g.box(x+.14,y,z,.12,.14,L+1.4,0x2a2e32,DK,{b:.02});}

// ---- the vault door ----
function vaultDoor(w,B){const{x:X,y:Y,r:Q}=DOOR,g=B.g,c=Math.sqrt(Q*Q-Y*Y),s=new THREE.Shape(),H=16;s.moveTo(-6,0);s.lineTo(-6,H);s.lineTo(6,H);s.lineTo(6,0);s.lineTo(c,0);s.absarc(0,Y,Q,-Math.asin(Y/Q),Math.PI+Math.asin(Y/Q),false);s.lineTo(-6,0);
  const e=new THREE.ExtrudeGeometry(s,{depth:2.1,bevelEnabled:false,curveSegments:48});g.add(e,X-.55,0,0,0x3a4246,MT,0,HP,0);
  for(const[r,t,col,m]of[[5.35,.34,AU2,GD],[6.1,.16,0x24282b,DK]])g.ring(X-.6,Y,0,r,t,col,m,{ry:HP,s:72});for(let i=0;i<24;i++){const a=i*.2618;if(Y+Math.sin(a)*5.9<.3)continue;g.cyl(X-.65,Y+Math.sin(a)*5.72,Math.cos(a)*5.72,.16,.16,.3,0x9aa0a4,CH,{rz:HP,s:8});}
  for(const z of[-5.9,5.9])g.box(X-.7,8,z,1,16,.7,0x2c3236,MT,{b:.12});for(let i=0;i<30;i++){const a=-.5+i/29*4.14;g.box(X-.72,Y+Math.sin(a)*6.55,Math.cos(a)*6.55,.12,.5,.12,0xffc070,GL(2.2),{rx:-a+HP,b:.02});}g.box(X-.8,11.6,0,1,.9,11,AU2,GD,{b:.15}).box(X-1,11.6,0,.8,.4,8,0x1a1d20,DK,{b:.05});
  // wall either side of the gap
  const sol=w.solid.bind(w);for(const k of[-1,1])sol(X-.5,0,k>0?2.5:-6,X+1.7,16,k>0?6:-2.5,{wall:1});sol(X-.5,8.6,-2.5,X+1.7,16,2.5,{wall:1});w.grid.fill(X-.5,2.5,X+1.5,6,1);w.grid.fill(X-.5,-6,X+1.5,-2.5,1);
  const shut=sol(X-1.2,0,-2.6,X+1.2,9.3,2.6,{wall:1});w.grid.fill(X-.5,-2.5,X+1.5,2.5,1);
  const plug=()=>{const k=new Geo(.5);const disc=(x,r,h,col,m,s=64)=>k.cyl(x,0,0,r,r,h,col,m,{rz:HP,s});disc(.5,4.55,1,0x4c5456,MT);disc(-.15,4.93,.5,0x5c6668,MT);disc(-.5,4.2,.4,0x2a2f33,DK);disc(-.72,3.6,.2,0x59636a,MT);disc(1.06,4,.3,0x6a727a,MT);disc(1.25,2.2,.3,AU2,GD);
    for(let i=0;i<16;i++){const a=i*.3927;k.box(-.66,Math.cos(a)*3.9,Math.sin(a)*3.9,.2,.34,.5,AU2,GD,{rx:a,b:.04}).cyl(-.45,Math.cos(a)*4.62,Math.sin(a)*4.62,.13,.13,.2,0x9aa0a4,CH,{rz:HP,s:10});}k.ring(-.62,0,0,4.5,.1,AU,GD,{ry:HP,s:64}).ring(-.82,0,0,3.55,.07,AU,GD,{ry:HP,s:56});for(let i=0;i<8;i++){const a=i*.785+.39;k.box(-.8,Math.cos(a)*2.7,Math.sin(a)*2.7,.16,1.5,.55,0x3a4246,MT,{rx:a,b:.06});}return k;};
  const hinge=new THREE.Group(),body=new THREE.Group(),mesh=(k,p)=>{const m=new THREE.Mesh(k.build(),w.mHull);m.castShadow=m.receiveShadow=true;p.add(m);return m;};hinge.position.set(X-.4,Y,-5.3);body.position.set(0,0,5.3);hinge.add(body);w.scene.add(hinge);mesh(plug(),body);
  const wk=new Geo(.6).cyl(-1.15,0,0,.75,.9,.7,AU2,GD,{rz:HP,s:28}).ring(-1.3,0,0,2,.15,AU,GD,{ry:HP,s:48}).cyl(-1.55,0,0,.4,.55,.3,0x1a1d20,DK,{rz:HP,s:20});for(let i=0;i<6;i++){const a=i*1.047;wk.box(-1.28,Math.cos(a)*1.25,Math.sin(a)*1.25,.2,1.7,.22,AU,GD,{rx:a,b:.06}).ball(-1.3,Math.cos(a)*2.45,Math.sin(a)*2.45,.24,0xe8b850,GD,{s:12,t:8});}const wheel=mesh(wk,body);
  const ik=new Geo(.6).ring(-.95,0,0,3.05,.17,0x24282b,DK,{ry:HP,s:56});for(let i=0;i<40;i++){const a=i*.157;ik.box(-1,Math.cos(a)*3.05,Math.sin(a)*3.05,.28,i%5?.16:.36,.05,i%5?0x9aa0a4:0xffc060,i%5?CH:GL(1.6),{rx:a,b:.005});}const dial=mesh(ik,body);
  const bolts=[];for(let i=0;i<12;i++){const a=i*.5236+.26,m=mesh(new Geo(.6).cyl(0,0,0,.3,.3,2,0xa8aeb2,CH,{s:16}).cyl(0,1.05,0,.2,.3,.15,0xa8aeb2,CH,{s:16}).ring(0,-.5,0,.34,.06,AU2,GD,{rx:HP,s:16}),body);m.rotation.x=a;m.userData.a=a;bolts.push(m);}
  // light that escapes round the edge as the locks give way
  const halo=new THREE.Mesh(new THREE.RingGeometry(4.75,5.35,72),new THREE.MeshBasicMaterial({color:0xffb050,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));halo.rotation.y=HP;halo.position.set(X-.72,Y,0);w.scene.add(halo);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(4.7,8,26,40,1,true).translate(0,-13,0).rotateZ(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},t:{value:0}},vertexShader:'varying vec2 q;varying float d;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float k,t;varying vec2 q;varying float d;void main(){float s=.6+.4*sin(q.x*70.+t*.6)*sin(q.x*31.-t);gl_FragColor=vec4(vec3(1.,.66,.28)*s*q.y*q.y*k*.34*smoothstep(.5,5.,d),1.);}'}));beam.position.set(X-.5,Y,0);beam.renderOrder=6;beam.frustumCulled=false;w.scene.add(beam);
  const D=w.vdoor={k:0,leak:0,spin:0,bolt:0,pull:0,turn:0,open:false,wheel,dial,hinge,beam,
    pose(){hinge.position.x=X-.4-this.pull*1.9;hinge.rotation.y=-this.turn*1.72;wheel.rotation.x=this.spin;dial.rotation.x=-this.spin*.6;for(const m of bolts){const r=4.35-this.bolt*1.15,a=m.userData.a;m.position.set(.45,Math.cos(a)*r,Math.sin(a)*r);}halo.material.opacity=this.leak*(1-this.turn);beam.material.uniforms.k.value=this.turn*this.glow;beam.visible=this.turn*this.glow>.01;},glow:1,
    set(open){if(open===this.open)return;this.open=open;if(open){w.remove(shut);w.grid.fill(X-.5,-2.5,X+1.5,2.5,0);this.slab=w.solid(X-11.6,0,-7.1,X-2.4,8,-5,{wall:1});}else{if(!shut.on){shut.on=true;w.link(shut,1);}w.grid.fill(X-.5,-2.5,X+1.5,2.5,1);if(this.slab)w.remove(this.slab);}}};
  w.anim.push((dt,t)=>{beam.material.uniforms.t.value=t;const v=w.areas[1].vis!==false||w.areas[2].vis!==false;hinge.visible=v;D.pose();});}

// ---- what the ship looks like from outside, for the last shot: a strongbox three hundred metres long, in two halves that can come apart ----
const CUT=150;
export function exterior(w){const R=seeded(9),n=(a,b)=>a+R()*(b-a),G=[new Geo(.09),new Geo(.09)],at=x=>G[x<CUT?0:1],PL=[0x59605f,0x4c5456,0x646c6c,0x3f474a],grey=()=>PL[R()*4|0];
  // the body, cut where it will break
  const slab=(x0,x1,y,z,h,d,col,o)=>{for(const[i,a,b]of[[0,x0,Math.min(x1,CUT)],[1,Math.max(x0,CUT),x1]])if(b>a)G[i].box((a+b)/2,y,z,b-a,h,d,col,MT,{b:.8,...o});};
  slab(14,286,4,40,50,84,0x3a4144);slab(40,262,32,40,16,58,0x4c5456);slab(40,262,-25,40,14,58,0x4c5456);slab(80,214,43,40,9,34,0x59605f);
  for(const s of[-1,1]){const z0=40+s*42; // the long sides: plates, ribs, windows and the bank's own badge
    for(let x=16;x<284;x+=9)for(let y=-20;y<28;y+=8){if(Math.hypot(x-84,y-4)<21)continue;const k=R();at(x).box(x+4.5,y+4,z0+s*n(.2,1.4),8.6,7.6,1.6,k<.08?AU2:grey(),k<.08?GD:MT,{b:.25});if(k>.45)at(x).box(x+n(2,7),y+n(2,6),z0+s*1.9,n(1,4),n(.6,3),1.4,grey(),DK,{b:.15});if(k>.6)for(let i=0;i<4;i++)at(x).box(x+1.5+i*1.9,y+6.6,z0+s*2.1,1.1,.5,.3,0xffdca0,GL(2.4),{b:.05});}
    for(let x=30;x<286;x+=32){if(Math.abs(x-84)<20)continue;at(x).box(x,4,z0+s*2.4,3.4,54,4.4,AU2,GD,{b:.6}).box(x,4,z0+s*4.8,.8,46,.4,0x24282b,DK,{b:.1});}
    const g=G[0],b=(r,z,h,c,m)=>g.cyl(84,4,z0+s*z,r,r,h,c,m,{rx:HP,s:56});b(20,1.5,4,0x24282b,DK);b(18.4,2.6,4,0x59605f,MT);b(13,3.6,4,0x3a4144,MT);b(5,5.2,4,AU2,GD);g.ring(84,4,z0+s*4.6,19,1,AU,GD,{s:64}).ring(84,4,z0+s*6.4,10.5,.8,AU,GD,{s:48});for(let i=0;i<8;i++){const a=i*.785;g.box(84+Math.cos(a)*7,4+Math.sin(a)*7,z0+s*6.4,11,1.2,1,AU,GD,{rz:a,b:.3}).box(84+Math.cos(a+.39)*15.6,4+Math.sin(a+.39)*15.6,z0+s*5,3,2,1.4,AU2,GD,{rz:a+.39,b:.3});}}
  for(let i=0;i<230;i++){const x=n(44,258),z=n(14,66);at(x).box(x,40+n(0,1),z,n(2,9),n(1,5),n(2,7),grey(),MT,{b:.2});if(i%5===0)at(x).cyl(x,46,z,.25,.5,n(8,20),0x8c9498,CH,{s:6});}
  for(const x of[60,120,200,240])for(const z of[22,58]){const g=at(x);g.cyl(x,43,z,4,5,5,0x3a4144,MT,{s:18}).box(x-2,47,z,8,3.6,5,0x59605f,MT,{b:.5});for(const s of[-1,1])g.cyl(x-10,47.4,z+s*1.4,.5,.6,12,0x24282b,CH,{rz:HP,s:10});}
  const e=G[1];for(const y of[-12,18])for(const z of[16,64])e.cyl(290,y,z,7.5,10,16,0x2a2e32,DK,{rz:HP,s:28}).ring(297,y,z,7.6,.8,AU2,GD,{ry:HP,s:32}).cyl(297.6,y,z,6,6,.6,0xff8a30,GL(4),{rz:HP,s:24});
  // the wall round the bay door, broken open
  const g=new Geo(.3),s=new THREE.Shape();s.moveTo(-3,-22);s.lineTo(83,-22);s.lineTo(83,30);s.lineTo(-3,30);s.closePath();const h=new THREE.Path();for(let i=0;i<=40;i++){const a=i/40*6.283,r=1+Math.sin(i*2.7)*.05+Math.sin(i*1.3)*.04;h[i?'lineTo':'moveTo'](44+Math.cos(a)*5.4*r,3.4+Math.sin(a)*4.6*r);}s.holes.push(h);
  g.add(new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:false}),6.2,0,0,0x3a4144,MT,0,-HP,0);for(let z=-2;z<82;z+=6)for(let y=-21;y<29;y+=5){if(Math.hypot((z+3-44)*.8,y+2.5-3.4)<9)continue;const k=R();g.box(2.8+n(0,.5),y+2.5,z+3,.9,4.7,5.7,k<.07?AU2:grey(),k<.07?GD:MT,{b:.12});if(k>.5)g.box(2,y+n(1,4),z+n(1,5),n(.8,2),n(.5,2),n(.6,3),grey(),DK,{b:.1});if(k>.66)for(let i=0;i<3;i++)g.box(2.2,y+4,z+1+i*1.7,.4,.35,.9,0xffdca0,GL(2.4),{b:.04});}
  for(const k of[-1,1])g.box(1.6,3.4,44+k*8.6,2.2,15,1.6,AU2,GD,{b:.3}).box(1.6,3.4+k*7.4,44,2.2,1.4,18,AU2,GD,{b:.3}).box(9,4,40+k*42,14,52,4,0x4c5456,MT,{b:.5});
  for(let i=0;i<40;i++){const a=i/40*6.283,r=1+Math.sin(i*2.7)*.05+Math.sin(i*1.3)*.04;g.box(3.1,3.4+Math.sin(a)*4.75*r,44+Math.cos(a)*5.55*r,1.2,n(.3,.9),n(.5,1),0xff6a1c,GL(3),{rx:-a+n(-.4,.4),b:.1});}
  const add=(q,mat=w.mHull,v=false)=>{const m=new THREE.Mesh(q,mat);m.frustumCulled=false;m.visible=v;return m;},grp=new THREE.Group();grp.visible=false;w.scene.add(grp);const hot=new THREE.MeshBasicMaterial({color:new THREE.Color(5,1.7,.4),toneMapped:false,side:THREE.DoubleSide});
  const fire=add(new THREE.CircleGeometry(7,30).rotateY(-HP),hot,true);fire.position.set(3.4,3.4,44);
  const half=G.map((q,i)=>{const o=new THREE.Group();o.position.set(CUT,4,40);const m=add(q.build(),w.mHull,true);m.position.set(-CUT,-4,-40);o.add(m);if(!i){const f=add(g.build(),w.mHull,true);f.position.copy(m.position);fire.position.add(m.position);o.add(f,fire);}
    // what shows when it snaps: burning decks
    const d=new Geo(.2);for(let k=0;k<70;k++)d.box((i?1:-1)*n(-3.5,5),n(-22,22),n(-38,38),n(2,9),n(.6,3),n(3,16),k%4?0x24282b:0xff7a24,k%4?DK:GL(n(1.5,4)),{b:.1});const c=add(d.build());o.add(c);o.userData.core=c;grp.add(o);return o;});return w.outside={grp,half,fire,CUT};}
