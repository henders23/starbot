// The maps: a three-room cruiser assault, and the survival arena.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {rnd,pick} from './util.js';
import {P} from './fx.js';
const TINT=[0x74402c,0x43585c,0x7e6a3c,0x545c46,0x686c6e,0x5a5d60],HP=Math.PI/2;
const MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
const row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};
// placement helpers shared by both maps
export function kit(w){const P=(t,x,y,z,o)=>w.prop(t,x,y,z,o);
  return{c:(x,z,n=1,t='crate')=>{const q=t==='crate'?.6:.36;for(let i=0;i<n;i++)P(t,x,q+i*q*2,z,{jy:rnd(-.08,.08),tint:pick(TINT)});},b:(x,z)=>P('barrel',x,.55,z),K:(x,z,y=1.1,ry=0,o={})=>P('container',x,y,z,{ry,tint:pick(TINT),...o}),
    col:(x,z,n,tint=0x85837c)=>{for(let i=0;i<n;i++)P('drum',x,.6+i*1.2,z,{tint,jy:i*.3});w.grid.fill(x-.5,z-.5,x+.5,z+.5,1);},one:(t,x,z,ry=0,o={})=>P(t,x,w.defH(t),z,{ry,...o}),
    hang:(t,x,y,z,ry=0,o={})=>{const p=P(t,x,y,z,{hang:true,ry,tint:t==='container'?pick(TINT):0xffffff,...o});w.cables.push([x,y+(p?p.def.h[1]:1),z,p]);}};}

// the two flagships wear their own colours
const PAINT={iron:{wall:0x80583a,dark:0x2c211b,acc:0xffa452,trim:0xa06c22,lamp:0xffdcb0},crown:{wall:0x55393c,dark:0x1d1517,acc:0xff5240,trim:0xa8842e,lamp:0xffc4b4}};
export function cruiser(w,op={}){
  w.size(-4,-24,168,48);w.cables=[];
  const A=w.room('Launch bay',0,-18,44,36,13,'hangar'),c1=w.room('Spine',44,-4,10,8,4,'hall'),B=w.room('Foundry',54,-20,46,40,15,'foundry'),c2=w.room('Gallery',100,-4,10,8,4,'hall'),C=w.room('Command deck',110,-20,48,40,14,'bridge');
  w.areas=[A,c1,B,c2,C];const pt=PAINT[op.place];if(pt)for(const r of w.areas)r.th={...r.th,...pt};
  const crown=op.place==='crown'&&!op.raid;
  if(crown){
    A.name='Crown • Dorsal batteries';
    A.th={...A.th,glassRoof:true,ceil:()=>{},deck:true};
  }
  for(const x of[44,54,100,110])row(z=>w.edge(x,z,'open'),-2,2);
  row(x=>w.edge(x,-18,'big'),8,36);row(x=>{w.edge(x,-4,'window');w.edge(x,4,'window');},46,52);row(x=>{w.edge(x,-4,'window');w.edge(x,4,'window');},102,108);
  row(z=>w.edge(158,z,'big'),-18,18);row(x=>w.edge(x,-20,'big'),138,154);
  w.begin();const S=w.static.bind(w),{c,b,K,col,one,hang}=kit(w);
  if(crown){
    for(const z of [-14,14])for(let x=3;x<44;x+=4){
      A.g.box(x,.012,z,3.85,.02,.18,0xe66b21,GL(.7));
      A.g.box(x,0,z,.24,.24,1.6,0x606469,DK,{b:.05,ry:.65});
    }
    for(const x of [8,20,33])for(const z of [-9,9])K(x,z);
    for(const x of [12,25,36])for(const z of [-5,5])c(x,z,1);
    one('ammobox',15,2);one('cryo',30,-4);one('tank',17,10);
    w.signs.push(['HAZ',43.4,.02,0,6,.9,'floor',HP]);
  }else{
  // ---- room 1: launch bay ----
  for(const x of[14,30]){for(const s of[-1,1])A.f.box(x+s*3.4,.005,-7,.18,.02,20,0x94761e,[.2,.6,0],{b:.001});for(let i=0;i<5;i++)for(const s of[-1,1])A.f.box(x+s*.7,.005,-1.5-i*3.2,1.9,.02,.26,0x94761e,[.2,.6,0],{b:.001,ry:s*.6});}
  w.signs.push(['BAY',22,.02,8,15,1.9,'floor'],['HAZ',14,.02,-16.4,8,1,'floor'],['HAZ',30,.02,-16.4,8,1,'floor'],['BAY',22,6.2,17.55,13,1.7,Math.PI],['STEP',36.5,.02,11,5,.8,'floor',HP],['DNG',5,.02,11,4,.7,'floor',HP],['HAZ',43.4,.02,0,6,.9,'floor',HP]);
  // control booth on a low deck
  S(A,7,0,13,9,.6,6.5,0x4a5054);A.g.box(7,.62,9.8,9,.05,.1,0x8e7020,MT,{b:.01});for(const x of[4,6,8,10])w.prop('glass',x,1.8,10.1,{fixed:true});for(const x of[4.2,6,7.8,9.6])w.prop('console',x,1.18,11.4,{ry:0});S(A,7,0,16.3,8,4.6,1.2,0x59636a,undefined,{b:.15});A.g.box(7,2.9,15.66,6.4,1.5,.05,0x402818,GL(.5)).box(5.4,2.9,15.6,.9,.9,.05,0xffd8a8,GL(.9)).box(7.3,2.8,15.6,1.8,.3,.05,0xffd8a8,GL(.9)).box(8.9,3.1,15.6,.6,.6,.05,0xff6040,GL(1));
  // gantry crane across the bay
  for(const s of[-1,1])A.g.box(22+s*14,9.6,0,.7,.6,35,0x3a4045,MT,{b:.1}).box(22+s*14,9.95,0,.3,.14,35,0x8e7020,MT);A.g.box(22,9.9,4,29,.9,1.2,0x8e7020,MT,{b:.15}).box(22,9.35,4,28,.2,.5,0x2a2e32,DK).box(25,9.2,4,2.6,1,2,0x3a4045,DK,{b:.15});for(let i=0;i<14;i++)A.g.box(9+i*2,9.9,4.62,.5,.9,.03,0x1a1c1e,DK,{rz:.5});
  one('fighter',14,-7,HP);one('fighter',30,-6,-HP);
  one('tank',23,-11);one('tank',39,8,HP);one('rack',19,-2);one('rack',26.5,-14.5);one('coil',38,-12);one('coil',5,-9);one('pipe',20.5,16.9);one('pipe',33,16.9);one('pipe',42.9,9);one('pipe',1.2,2);one('cryo',35,13.5);one('cryo',11,2.5);one('grav',23,1.5);
  hang('container',17,6.2,4);hang('container',29,6.4,4,0);hang('container',34.5,5.6,-9);hang('walk',22,6.8,-13);hang('walk',8,6,4.5,HP);
  K(40,-15);K(40,-15,3.3);K(37.2,-15);K(41,14.5,1.1,HP);K(41,14.5,3.3,HP);K(17,12);K(19.6,12);K(18.2,12,3.3);K(27.5,13.6,1.1,HP);K(4,-15);
  w.blocks(25.5,6.5,5,5,0);w.blocks(12.5,5.5,4,4,1);w.blocks(34,-1,5,5,1);w.blocks(20,-5.5,3,3,0);
  for(const[x,z,n]of[[9,-2,1],[10.3,-2.4,2],[24,9.5,2],[25.3,9.9,1],[32,3.4,3],[33.3,3.8,1],[36,2,2],[18,-10,2],[28,-10.4,1],[31,10,2],[7,-13,2],[8.3,-13.3,1]])c(x,z,n);for(const[x,z]of[[20,7.6],[20.8,8.2],[35,-4],[35.7,-4.6],[11.5,-12],[26,-3],[37,11],[24,14],[9,7],[41.5,-8],[41.2,-7.2]])b(x,z);c(28,2,2,'small');c(15,9,3,'small');
  one('ammobox',13,-1);one('ammobox',31,13);one('ammobox',37,-7,HP);one('ammobox',24.5,-7.5);
  }
  // ---- corridor 1 ----
  one('ammobox',50,-3.2);one('pipe',53.3,3.2);w.blocks(49,1,2.5,3,1);
  // ---- room 2: foundry ----
  w.pool(B,64,-14,88,-10.5);w.pool(B,64,10.5,88,14);
  for(const s of[-1,1])for(const x of[76]){B.g.box(x,.34,s*12.25,3,.12,4.6,0x4a4642,DK,{b:.03});for(let i=0;i<7;i++)B.g.box(x-1.2+i*.4,.42,s*12.25,.08,.04,4.4,0x8a8378,CH,{b:.008});w.navOpen(x-1.2,s*12.25-2.9,x+1.2,s*12.25+2.9);}
  w.bridges=[[74.5,77.5]];
  // plasma core with turning rings
  const cx=77,cz=0;S(B,cx,0,cz,8,.55,8,0x35302c,undefined,{b:.12});w.solid(cx-2,.5,cz-2,cx+2,15,cz+2,{});w.grid.fill(cx-1.6,cz-1.6,cx+1.6,cz+1.6,1);
  w.core=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.35,13.5,28),new THREE.MeshBasicMaterial({color:new THREE.Color(0xff7a24).multiplyScalar(2.6),toneMapped:false,fog:false}));w.core.position.set(cx,7.5,cz);w.core.matrixAutoUpdate=true;w.scene.add(w.core);B.g.cyl(cx,1.2,cz,2.1,2.9,1.5,0x2a2623,DK,{s:28}).cyl(cx,13.2,cz,3.6,2.1,2.4,0x2a2623,DK,{s:28}).cyl(cx,2.1,cz,1.9,2.1,.4,0x80601f,MT,{s:28});for(let i=0;i<8;i++){const a=i*.785;B.g.box(cx+Math.cos(a)*1.85,7.4,cz+Math.sin(a)*1.85,.34,11.5,.3,0x7a7268,MT,{ry:-a,b:.06}).box(cx+Math.cos(a)*3.1,.75,cz+Math.sin(a)*3.1,1.2,.5,.3,0x80601f,MT,{ry:-a});}
  for(const[y,R,sp,tl]of[[4.2,2.9,.5,.12],[7.4,3.4,-.35,-.16],[10.4,2.9,.6,.1]]){const g=new Geo(.9).ring(0,0,0,R,.2,0x8a8378,MT,{rx:HP,s:44}).ring(0,.16,0,R,.06,0xffa868,GL(1.5),{rx:HP,s:44});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.cos(a)*R,0,Math.sin(a)*R,.7,.6,.9,0x80601f,MT,{ry:-a,b:.08}).box(Math.cos(a)*(R+.3),0,Math.sin(a)*(R+.3),.1,.3,.5,0xffa868,GL(1.2),{ry:-a});}const m=new THREE.Mesh(g.build(),w.mHull);m.position.set(cx,y,cz);m.rotation.z=tl;m.castShadow=true;w.scene.add(m);let fall=0,sink=0;w.anim.push((dt,t)=>{w.core.visible=m.visible=w.rooms[2].fm.visible;if(w.coreOff){/* power cut: the rings drop onto the plinth and lie there */if(!sink){fall+=16*dt;m.position.y-=fall*dt;const lie=.9+y*.1;if(m.position.y<lie){m.position.y=lie;if(fall>3){w.game.sound('land',m.position,1.4);w.game.shake(.3,m.position);w.fx.sparks(cx,1,cz,0,1,0,30,[1,.6,.2],9);}fall*=-.25;if(Math.abs(fall)<.6)sink=1;}m.rotation.z=tl*(1+(1-sink)*1.5);}return;}m.rotation.y+=sp*dt;m.position.y=y+Math.sin(t*.8+y)*.2;});}
  w.signs.push(['FND',77,.02,-7.2,13,1.7,'floor'],['HOT',60.5,.02,-12,6,.8,'floor',HP],['HOT',91.5,.02,12,6,.8,'floor',-HP],['HAZ',69,.02,-9.6,9,.9,'floor'],['HAZ',84,.02,-9.6,9,.9,'floor'],['HAZ',69,.02,9.6,9,.9,'floor'],['HAZ',84,.02,9.6,9,.9,'floor'],['FND',77,6.6,19.55,13,1.7,Math.PI],['DNG',77,6.6,-19.55,8,1.4,0]);
  hang('ladle',69,7.2,-5);hang('ladle',85,7.2,5);hang('ladle',93,7,-12);hang('walk',62,6.5,0,HP);hang('walk',92,6.5,3,HP);hang('walk',77,6.8,8.2);hang('container',60,6.6,-15);
  for(const[x,z]of[[62,-6],[62,6],[92,-6],[92,7]])col(x,z,6,0x7c7264);
  one('tank',58,16.5);one('tank',96,-16.5);one('tank',84,-17.5);one('rack',96.5,13,-HP);one('rack',56.5,-11,HP);one('coil',70,17);one('coil',88,-2.5);one('coil',66.5,1.5);one('cryo',81,17);one('cryo',58,-3);one('cryo',95.5,-3);one('grav',70,6.8);one('grav',86,-7.5);for(const[x,z]of[[65,-18.9],[73,-18.9],[91,-18.9],[65,18.9],[89,18.9],[98.9,7]])one('pipe',x,z);one('cell',98,-9);one('cell',56,9);one('cell',76,17.5);
  w.blocks(59.5,8,5,5,0);w.blocks(89,-9,5,5,1);w.blocks(71,-3,4,4,1);w.blocks(83,-8.6,4,4,0);w.blocks(66,4,3,3,0);
  for(const[x,z,n]of[[57,4.5,2],[58.3,4.8,1],[68,-16.5,2],[80,-16.2,2],[94,1.5,2],[95.2,1,1],[72,16,2],[93.5,16.5,3],[60,12,2],[83,2.6,1],[90.5,3.6,2]])c(x,z,n);K(57,-17.5);K(57,-17.5,3.3);K(95.5,17.8);K(61.5,17.6);for(const[x,z]of[[64,8],[64.7,8.6],[79,-8],[90,9],[90.7,9.3],[72,8.6],[60,-9],[97,4],[68,7.5],[81,7.6]])b(x,z);
  one('ammobox',59.5,-7);one('ammobox',74,-17.5);one('ammobox',80,9);one('ammobox',95,-7,HP);one('ammobox',66,16.5);
  // ---- corridor 2 ----
  one('ammobox',105,3.2);one('pipe',101,-3.2);w.blocks(106,-3.5,2.5,3,1);
  // ---- room 3: command deck ----
  S(C,148,0,0,16,.3,26,0x454d5a);S(C,150,.3,0,12,.3,20,0x525b6a);for(const[x,d,y]of[[139.98,26,.18],[143.98,20,.48]])C.g.box(x,y,0,.05,.05,d,0xa8d4f0,GL(1.2),{b:.005});
  S(C,153,.6,0,2,1.2,4,0x2b303b,undefined,{b:.2});C.g.box(152.6,1.84,0,1.3,.05,3.4,0x8ac4e4,GL(1)).box(153.6,2.3,0,.2,1.1,3.6,0x2b303b,MT,{b:.05});for(const s of[-1,1])S(C,151,.6,s*6.5,1.6,.5,1.6,0x2b303b,undefined,{b:.15});
  w.helm=[151.4,0];
  // hologram of the planet over the plotting table
  S(C,128,0,0,5.4,.5,5.4,0x343b46,undefined,{b:.15});w.solid(127,0,-1,129,1.3,1,{});C.g.cyl(128,.8,0,1.5,1.9,.7,0x262b34,DK,{s:28}).ring(128,1.16,0,1.5,.07,0xa8d4f0,GL(1.6),{rx:HP,s:40}).cyl(128,1.12,0,1.3,1.3,.06,0x2a6a9a,GL(1.6),{s:28});
  const hm=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,wireframe:true});const gl=new THREE.Group(),g1=new THREE.Mesh(new THREE.SphereGeometry(1.5,22,14),hm(0x1a5a80)),g2=new THREE.Mesh(new THREE.TorusGeometry(2.3,.02,4,60),new THREE.MeshBasicMaterial({color:0x6fc8ff})),g3=new THREE.Mesh(new THREE.TorusGeometry(2.7,.015,4,60),new THREE.MeshBasicMaterial({color:0xff6a3c}));g2.rotation.x=1.3;g3.rotation.set(1.9,.4,0);gl.add(g1,g2,g3);gl.position.set(128,3.4,0);w.scene.add(gl);w.anim.push((dt,t)=>{g1.rotation.y+=dt*.3;g2.rotation.z+=dt*.5;g3.rotation.z-=dt*.4;gl.visible=w.rooms[4].fm.visible;if(gl.visible&&Math.random()<dt*8)w.fx.add(P.GLOW,128+rnd(-1,1),1.3,rnd(-1,1),0,1.2,0,1.4,.03,.01,1,3,5);});
  for(const s of[-1,1]){for(const x of[119,133]){col(x,s*9,7,0x757a80);}for(const z of[13.5,16]){for(const x of[122,126,130,134])one('console',x,s*z,s>0?0:Math.PI);}for(const x of[116,119])one('console',x,s*6,-HP);for(const z of[3.6,9.5])one('console',142,s*z,-HP,{fixed:true});w.prop('glass',124,1.2,s*11,{fixed:true});w.prop('glass',128,1.2,s*11,{fixed:true});w.prop('glass',132,1.2,s*11,{fixed:true});
    one('coil',138,s*15);one('rack',114,s*18.5,s>0?Math.PI:0);one('cryo',123,s*7);one('grav',136,s*5.5);one('tank',146,s*17);one('cell',155,s*16);one('cell',113,s*9);one('pipe',124,s*18.9);one('pipe',132,s*18.9);one('ammobox',121,s*17.6);one('ammobox',140.5,s*12.5,HP);one('ammobox',116,s*13);hang('walk',128,7,s*13.5);hang('walk',139,7.6,s*3.5);b(112.5,s*13);b(137,s*10.5);b(137.7,s*11);b(127,s*5);c(117.5,s*16,2);c(135.5,s*17.5,2);w.blocks(114.5,s>0?3:-6.5,3.5,4,1);w.blocks(121,s>0?2.5:-5.5,3,3,1);}
  w.signs.push(['CMD',119.5,.02,0,10,1.5,'floor',-HP],['HAZ',111.2,.02,0,6,.9,'floor',HP],['CMD',124,6.6,19.55,13,1.7,Math.PI],['CMD',124,6.6,-19.55,13,1.7,0]);
  // ---- lights ----
  for(const x of[8,22,36])for(const z of[-9,3,13])w.lampAt(x,z,7.6,0xfff0e2,2.5,12.5,x===22?HP:0);w.light(15,-19,18,0xb8d0f0,3.4);w.light(29,-19,18,0xb8d0f0,3.4);w.light(2,-4,9,0xffa870,1.2);w.light(42,0,8,0xffa870,1);w.light(7,15,7,0xffa050,1.6);
  for(const x of[46.5,51.5])w.lampAt(x,0,3.7,0xe8f4ff,1.5,7);w.dark=[102.5,107.5].map(x=>w.lampAt(x,0,3.7,0xe8f4ff,1.5,7));
  for(const[x,z]of[[cx,-3.4],[cx,3.4],[cx-3.4,0],[cx+3.4,0]])(w.coreL||=[]).push(w.light(x,z,15,0xff9450,2.2));for(const s of[-1,1])for(const x of[67,76,85])w.light(x,s*12.2,9,0xff6a28,2);for(const[x,z]of[[59,-12],[59,12],[95,-12],[95,12],[60,0],[94,0],[77,18],[77,-18]])w.lampAt(x,z,8,0xe2eefc,2.2,11);
  for(const[x,z]of[[116,-9],[116,9],[128,-15],[128,15],[140,-9],[140,9],[122,0],[134,0]])w.lampAt(x,z,8,pt?.lamp||0xdce8ff,1.8,11);for(const z of[-12,0,12])w.light(158,z,19,0xffb070,3);w.light(128,0,9,0xa8d0f0,1.8);w.light(146,-20,12,0xffa060,2.4);w.light(112,0,7,0xff9070,.7);w.light(151,0,7,0xa8c8f0,1.2);
  w.shafts.push([10,34,-18,-18,10,5,15,0xb8d0f0],[158,158,-16,16,11,-15,4,0xffb070]);
  // ---- doors ----
  w.gate=[w.door(44,0,1,4,true,'hangar'),w.door(54,0,1,4,false,'hall'),w.door(100,0,1,4,true,'foundry'),w.door(110,0,1,4,false,'hall')];
  // where attackers arrive: [x,z] drops, and open-space entries for gunships
  w.drops=[[[22,10],[34,8],[10,-4],[30,-12],[40,2],[14,14],[36,-12],[24,4],[6,6],[32,15]],[[58,-14],[58,10],[66,-1],[70,-7],[88,6],[95,-13],[95,10],[84,-3],[72,4],[90,-15],[66,-17],[82,17]],[[114,-12],[114,12],[124,-3],[124,4],[134,-12],[134,12],[138,0],[145,-8],[145,8],[120,13],[130,-7]]];
  w.sky=[[[14,-24],[30,-24]],[[77,-16],[77,16]],[[150,-16],[150,16]]];
  w.start={x:4,z:-3,yaw:HP};w.entry=[[4,-3],[56.5,0],[112.5,0]];
  w.load=[{fighter:1,tank:2,container:3,barrel:6},{},{}];
}

export function arena(w){
  w.size(-26,-26,52,52);w.cables=[];
  const A=w.room('Arena',-18,-18,36,36,13,'hangar'),N=[['N',-2,-24,4,6],['S',-2,18,4,6],['E',18,-2,6,4],['W',-24,-2,6,4]].map(([n,x,z,a,b])=>w.room(n,x,z,a,b,3.3,'hall'));w.areas=[A,...N];
  for(const s of[-1,1])for(const k of[-1,1]){w.edge(k,s*18,'open');w.edge(s*18,k,'open');}
  row(x=>w.edge(x,-18,'window'),6,14);row(x=>w.edge(x,18,'window'),-14,-6);row(z=>w.edge(18,z,'big'),4,16);row(z=>w.edge(-18,z,'window'),-14,-6);
  w.begin();const S=w.static.bind(w),{c,b,K,col,one,hang}=kit(w);
  S(A,0,0,0,8,.5,8,0x5b564b,undefined,{b:.1});A.g.box(0,.52,0,6,.03,6,0x4a4d50,[.7,.42,0],{b:.005});for(const q of[-1,1])A.g.box(q*3.05,.525,0,.08,.03,6.2,0xffa040,GL(2.2),{b:.005}).box(0,.525,q*3.05,6.2,.03,.08,0xffa040,GL(2.2),{b:.005});w.signs.push(['DNG',0,.56,0,4,.7,'floor'],['HAZ',0,.02,-16.8,6,.9,'floor'],['HAZ',0,.02,16.8,6,.9,'floor'],['BAY',0,6.2,-17.5,13,1.7,0]);
  for(const x of[-11,0,11])for(const z of[-11,0,11])w.lampAt(x,z,7.5,(x+z)%22?0xfff2e6:0xffd0a0,x||z?2.1:2.8,12);w.light(18,10,16,0xb8d0f0,3.2);w.light(-17,14,9,0xffa870,1);w.light(16,-15,9,0xb0e0f0,1);for(const[x,z]of[[0,-21],[0,21],[21,0],[-21,0]])w.light(x,z,8,0xff8a68,1);
  w.shafts.push([18,18,5,15,10,-13,-4,0xb8d0f0]);
  w.gates=[w.door(0,-18,0,4,false,'hall'),w.door(0,18,0,4,false,'hall'),w.door(18,0,1,4,false,'hall'),w.door(-18,0,1,4,false,'hall')];
  w.start={x:0,z:3,yaw:Math.PI};
  w.stock=()=>{ // refill the arena between waves
    const ok=(x,z,r)=>{let f=true;w.near(x,z,r,c=>{if(c.y1>.6&&c.y0<3&&c.x0<x+r&&c.x1>x-r&&c.z0<z+r&&c.z1>z-r)f=false;});const p=w.game.player;return f&&(!p||Math.hypot(p.x-x,p.z-z)>2.5);};
    if(!w.first){w.first=true;w.blocks(-7.5,-11.5,5,5,0);w.blocks(3,11.5,5,5,0);w.blocks(-12,2,5,5,1);w.blocks(12,-7,5,5,1);for(const[x,z]of[[-9,-9],[9,9]])col(x,z,6);hang('container',6.5,6.5,0,HP);hang('container',-6.5,6.5,0,HP);hang('walk',0,6.8,-8);hang('walk',0,6.8,8);}
    const n=t=>w.props.filter(p=>p.t===t).length;
    const put=(t,max,r)=>{const h=w.defH(t);for(let i=0;n(t)<max&&i<60;i++){const x=rnd(-16,16),z=rnd(-16,16);if(Math.abs(x)<4.9&&Math.abs(z)<4.9||Math.abs(x)<3&&Math.abs(z)>12||Math.abs(z)<3&&Math.abs(x)>12||!ok(x,z,r))continue;const p=w.prop(t,x,h+6+rnd(2),z,{jy:rnd(-.08,.08),tint:['crate','container'].includes(t)?pick(TINT):0xffffff});if(p){p.vy=-1;p.drop=true;w.falling.add(p);}}};
    put('container',5,1.6);put('tank',2,1.9);put('rack',2,1.3);put('coil',2,1);put('cryo',2,1);put('grav',2,1);put('crate',16,1);put('barrel',14,.6);put('cell',2,.7);put('ammobox',4,.8);};
}
