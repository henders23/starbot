// Where David and Goliath happens. Three places in one level, far enough apart that only one is ever drawn:
//   the square   x -84..84,  z -64..64   the capital at dusk, with the machine standing in the middle as a tower block
//   the climb    x -50..44,  z  76..136  its back, life size. The city moves underneath instead of the deck moving
//   the inside   x  98..140              the balance hall, and the heart under it
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {World,THEME} from '../world.js';
import {DEF} from '../kit.js';
import '../places/parts.js';
import {wake} from '../places/join.js';
import {horizon} from '../places/land.js';
import {seeded,clamp,rnd} from '../util.js';
import {Giant} from '../giants.js';
import {City,DUSK} from '../city.js';
import {hull,panes,thigh,shin,foot,kneeLight,DECK,HALF,TOWER,TOP,HIPS,THIGH,SHIN,FOOT,STEP,STAIR,LAND,RAILS,stairH} from './hull.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],CON=[.05,.85,0],GL=g=>[0,.5,g];
export const CZ=106,BX=140,AZ=84,HZ=8;
THEME.street={wall:0x6c6c66,dark:0x2b2e30,acc:0xffcf9a,trim:0x80691f,floor:0x808080,shell(){}};
// inside it: heavy ribs, pipes as thick as you, and a red glow between the plates
THEME.gut={wall:0x565c5e,dark:0x202426,acc:0xff6a2c,trim:0x7a5a24,floor:0x4a4f51,
  low(g,r,t,odd,k){g.box(0,1.55,-.06,2,3.1,.12,t.dark,DK,{b:.005}).box(0,.3,.1,2,.6,.3,t.dark,DK,{b:.06}).box(0,.66,.16,1.9,.05,.05,t.acc,GL(.9),{b:.01});if(k<.5)g.box(0,1.75,.06,1.86,1.9,.16,t.wall,MT,{b:.06}).box(0,1.75,.15,1.3,.12,.05,t.dark,DK);else for(let i=0;i<3;i++)g.cyl(0,1.15+i*.62,.2,.24,.24,2,i%2?0x6e2a1c:0x8a8f92,MT,{rz:HP,s:10});g.box(0,2.95,.1,2,.2,.26,t.trim,MT,{b:.04});if(odd)g.box(1,1.55,.24,.4,3.1,.6,t.wall,MT,{b:.1});},
  tall(g,r,t,i){const k=((i%4)+4)%4,H=r.h;g.box(0,(3+H)/2,-.06,2,H-3,.12,t.dark,DK,{b:.005});if(k===0)g.box(-1,(3+H)/2,.5,.9,H-3,1.2,t.wall,MT,{b:.2}).box(-1,(3+H)/2,1.15,.3,H-5,.14,t.trim,MT,{b:.04});else if(k===2)g.cyl(0,(3+H)/2,.35,.5,.5,H-3,0x6a3424,MT,{s:12}).cyl(.75,(3+H)/2,.2,.2,.2,H-3,0x8a8f92,CH,{s:8});else for(let y=3.4;y<H-1;y+=2.9)g.box(0,y+1.3,.05,1.9,2.6,.16,t.wall,MT,{b:.06}).box(0,y+2.75,.06,1.9,.1,.06,t.acc,GL(1.3),{b:.01});for(const y of[6.6,13])if(y<H-2)g.box(0,y,.35,2,.5,.9,t.dark,DK,{b:.08});}};
Object.assign(DEF,{
  storey:{h:[3.2,1.8,3.2],hp:230,deb:20,cap:150,sh:1,pts:140000,big:1,stone:1,col:[0x8a8274,0x6c665c,0x4a4a48,0x9a5a3c]},
  shop:{h:[3.2,1.8,3.2],hp:200,deb:24,cap:40,sh:1,pts:190000,big:1,stone:1,col:[0x8a8274,0x6c665c,0x9ab4bc,0x9a5a3c]},
  attic:{h:[3.3,.55,3.3],hp:90,deb:14,cap:60,sh:1,pts:40000,big:1,stone:1,col:[0x6c665c,0x4a4a48]},
  barrierw:{h:[1.5,.55,.35],hp:120,deb:9,cap:60,sh:1,pts:1500,stone:1,col:[0x8a8a84,0x6c6c66]},
  carriage:{h:[2.1,.72,.95],hp:70,deb:24,cap:26,sh:1,pts:88000,boom:4.2,dmg:120,fx:'fire',big:1,col:[0x7c8284,0x2a2c2f,0x8a3420]}});
// small flat parts do not need rounded edges
class Lean extends Geo{box(x,y,z,w,h,d,c,m,o={}){return Math.min(w,h,d)<.3&&!o.t?this.add(new THREE.BoxGeometry(w,h,d),x,y,z,c,m,o.rx||0,o.ry||0,o.rz||0):super.box(x,y,z,w,h,d,c,m,o);}}
const made=(k,f)=>{if(!Object.getOwnPropertyDescriptor(World.G??={},k))Object.defineProperty(World.G,k,{configurable:true,enumerable:true,get(){const v=f(new Lean(.5)).build();Object.defineProperty(World.G,k,{value:v,writable:true,enumerable:true,configurable:true});return v;}});};
const W=0xffffff;
made('storey',g=>{g.box(0,0,0,6.1,3.6,6.1,W,CON,{b:.05}).box(0,1.68,0,6.4,.26,6.4,0xb8b2a6,CON,{b:.05}).box(0,-1.7,0,6.3,.2,6.3,0x9a948a,CON,{b:.04});for(const s of[-1,1])for(let i=0;i<3;i++){const u=-2+i*2,on=(i*3+s)%4===1;g.box(u,-.05,s*3.06,1.3,1.9,.06,on?0xffc27a:0x141a20,on?GL(1.3):[.1,.08,0],{b:.01}).box(s*3.06,-.05,u,.06,1.9,1.3,i===(s>0?0:2)?0xffc27a:0x141a20,i===(s>0?0:2)?GL(1.3):[.1,.08,0],{b:.01}).box(u,-1.08,s*3.1,1.5,.14,.24,0xc4beb2,CON,{b:.02}).box(s*3.1,-1.08,u,.24,.14,1.5,0xc4beb2,CON,{b:.02}).box(u,-.05,s*3.1,.06,1.9,.04,0x3a3a38,DK).box(s*3.1,-.05,u,.04,1.9,.06,0x3a3a38,DK);}for(const a of[-1,1])for(const b of[-1,1])g.box(a*3.02,0,b*3.02,.34,3.5,.34,0xc4beb2,CON,{b:.05});return g;});
made('shop',g=>{g.box(0,0,0,6,3.6,6,0x8a857c,CON,{b:.05}).box(0,1.6,0,6.4,.4,6.4,0xb8b2a6,CON,{b:.05});for(const s of[-1,1]){g.box(0,-.35,s*3.02,4.9,2.3,.06,0xffd9a0,GL(.75),{b:.01}).box(0,1.05,s*3.2,5.4,.5,.3,W,MT,{b:.04}).box(s*3.02,-.35,0,.06,2.3,4.9,0x182026,[.1,.06,0],{b:.01});for(let i=-2;i<=2;i++)g.box(i*1.2,-.35,s*3.08,.07,2.3,.06,0x2a2c2e,DK);for(let i=-2;i<=2;i++)g.box(s*3.08,-.35,i*1.2,.06,2.3,.07,0x2a2c2e,DK);}for(const a of[-1,1])for(const b of[-1,1])g.box(a*2.95,0,b*2.95,.5,3.6,.5,0xb8b2a6,CON,{b:.06});return g;});
made('attic',g=>{g.box(0,-.25,0,6.5,.5,6.5,0xa8a296,CON,{b:.06}).box(0,.1,0,5.6,.3,5.6,0x55524c,CON,{b:.03}).box(1.2,.5,.8,1.6,.9,1.3,0x8d9294,MT,{b:.06}).cyl(-1.5,.5,-1.2,.5,.5,1,0x7a4630,MT,{s:12});for(const s of[-1,1])g.box(0,.2,s*3.1,6.5,.5,.2,0xa8a296,CON,{b:.03}).box(s*3.1,.2,0,.2,.5,6.5,0xa8a296,CON,{b:.03});return g;});
made('barrierw',g=>g.box(0,-.25,0,3,.6,.7,0xa8a8a0,CON,{b:.06}).box(0,.2,0,3,.7,.34,0xb4b4ac,CON,{b:.06}).box(0,.25,.18,2.2,.14,.02,0xb05a1c,MT,{b:.005}).box(0,.25,-.18,2.2,.14,.02,0xb05a1c,MT,{b:.005}));
made('carriage',g=>{g.box(0,-.15,0,4.1,.6,1.8,W,[.3,.35,0],{b:.16}).box(-.2,.38,0,2.3,.6,1.6,0x12171b,[.2,.08,0],{b:.16,t:[.76,.86]}).box(-.2,.7,0,1.6,.06,1.3,W,[.3,.35,0],{b:.02}).box(0,-.5,0,3.9,.2,1.7,0x1c1e20,DK,{b:.04});for(const a of[-1,1])for(const b of[-1,1])g.cyl(a*1.25,-.42,b*.82,.34,.34,.26,0x151515,[.05,.9,0],{rx:HP,s:14}).box(a*2.04,-.08,b*.62,.06,.14,.34,a>0?0xfff0d0:0xff2a18,GL(2.2),{b:.01});return g;});

// a street block: n storeys on a footprint of a by b modules
const TONE=[0xb8ab98,0x9c9488,0xa88a72,0x8c9296,0xb09a7c];
function block(w,x,z,a,b,n,R){const c=TONE[R()*TONE.length|0];for(let i=0;i<a;i++)for(let j=0;j<b;j++){const X=x+(i-(a-1)/2)*6.5,Z=z+(j-(b-1)/2)*6.5,m=Math.max(1,n-(R()<.35?1:0));for(let k=0;k<m;k++)w.prop(k||R()<.4?'storey':'shop',X,1.8+k*3.6,Z,{tint:c,ry:(R()*4|0)*HP,fixed:!k});w.prop('attic',X,m*3.6+.55,Z,{tint:c});}}

export function goliathMap(w){const R=seeded(5),G0=w.gfx;w.size(-86,-66,248,206);wake(w);
  const sq=w.room('Capital square',-84,-64,168,128,140,'street'),cl=w.room('Its back',-50,CZ-30,94,60,110,'street'),ga=w.room('Balance hall',BX-18,AZ-14,36,28,16,'gut'),ht=w.room('The heart',BX-20,HZ-20,40,40,22,'gut');sq.probe=cl.probe=false;
  w.begin();
  // how high the floor is at a place, for robots finding their way on the decks
  w.lvl=(x,z)=>{z-=CZ;if(z<-HALF||z>HALF||x<-37||x>17)return 0;for(let i=0;i<DECK.length;i++){const d=DECK[i];if(x<d.x0||x>=d.x1)continue;const up=DECK[i+1];if(up&&x>=d.x1-STAIR){const[s,k,n]=d.st,t=(z-s)*k;if(t>=0&&t<n*STEP+LAND)return stairH(d,up,z);}return d.y;}return 0;};
  square(w,sq,R);decks(w,cl);inside(w,ga,ht);
  const B=DUSK,d=new THREE.Vector3(...B.sun[2]).normalize(),mid=new THREE.Color(B.mid);w.sunD=d;
  w.out={amb:new THREE.Vector3(mid.r,mid.g,mid.b).multiplyScalar(.72).add(new THREE.Vector3(.1,.105,.14)),fog:new THREE.Vector4(mid.r*.72,mid.g*.72,mid.b*.72,B.fog*.5),sun:[d.x*60,Math.max(d.y,.42)*60,d.z*60],sunC:B.sun[0],sunI:B.sun[1]*1.15,day:.8};
  w.look={...w.out};w.start={x:76,z:0,yaw:-HP};
  const city=w.city=new City(w,{hole:[84,64],seed:7});horizon(w,22,330,0xffa060);
  w.ready=G=>{w.goliath=machine(w);};}

// ---- the square ----
function square(w,r,R){const g=r.g,f=r.f,P=(t,x,z,o)=>w.prop(t,x,DEF[t].h[1],z,o);r.mat=w.mHull;
  f.add(new THREE.PlaneGeometry(168,128,42,32),0,0,0,0x5a564f,[.02,.95,0],-HP);
  // avenues, paving and markings
  const flat=(x,z,a,b,c,y=.012,m=CON)=>f.add(new THREE.PlaneGeometry(a,b),x,y,z,c,m,-HP);flat(0,0,168,15,0x37373a);flat(0,0,15,128,0x37373a,.014);for(let x=-80;x<84;x+=6)if(Math.abs(x)>9)flat(x,0,2.8,.28,0xa89a78,.022);for(let z=-60;z<64;z+=6)if(Math.abs(z)>9)flat(0,z,.28,2.8,0xa89a78,.022);
  for(const s of[-1,1])for(const[x0,x1]of[[-84,-7.5],[7.5,84]])g.box((x0+x1)/2,.07,s*8.1,x1-x0,.14,1.1,0x8a857a,CON,{b:.03});for(const s of[-1,1])for(const[z0,z1]of[[-64,-8.6],[8.6,64]])g.box(s*8.1,.07,(z0+z1)/2,1.1,.14,z1-z0,0x8a857a,CON,{b:.03});
  for(let i=0;i<46;i++)flat(-80+R()*160,-60+R()*120,2+R()*6,1.5+R()*5,[0x4c4944,0x625d55,0x6b655b,0x45423e][R()*4|0],.006+i*.0001);
  for(const[a,b,c,d]of[[-86,-66,86,-63.4],[-86,63.4,86,66],[-86,-66,-83.4,66],[83.4,-66,86,66]])w.solid(a,0,b,c,60,d,{wall:1});
  // the army has walled the square off
  const wall=(x,z,ax)=>{const q=ax?[.9,3.1]:[3.1,.9];g.box(x,1.6,z,q[0],3.2,q[1],0x77756e,CON,{b:.12}).box(x,3.3,z,q[0]+.2,.3,q[1]+.1,0x4a4a48,DK,{b:.05}).box(x,.25,z,q[0]+.9,.5,q[1],0x66645e,CON,{b:.1});};
  for(let x=-82.4;x<84;x+=3.2)for(const s of[-1,1])wall(x,s*63.2,0);for(let z=-62;z<64;z+=3.2)for(const s of[-1,1])wall(s*83.2,z,1);
  // blocks of flats that all come down
  for(const[x,z,a,b,n]of[[63,24,2,1,4],[46,22,1,2,3],[66,42,2,2,5],[44,46,2,1,4],[62,-25,2,2,4],[45,-24,1,1,3],[66,-48,2,1,5],[45,-46,1,2,4],[20,50,2,1,4],[-20,51,2,1,5],[20,-51,2,1,5],[-21,-50,1,1,4],[-46,26,1,2,4],[-63,24,1,1,5],[-66,46,2,2,4],[-46,-26,2,1,3],[-64,-25,1,2,5],[-63,-50,2,1,4],[-44,-50,1,1,5]])block(w,x,z,a,b,n,R);
  // what is left in the streets
  for(const[x,z,y]of[[70,5.2,0],[61,-5.6,0],[52,4.8,.2],[44,-4.4,-.3],[34,26,1.2],[-34,26,.4],[36,-32,1.9],[-30,-34,.8],[4,38,HP],[-5,46,HP],[4.6,-40,HP],[-4.5,-52,HP],[-50,5,0],[-62,-5,0],[-74,4.6,0],[54,36,.4],[-54,-38,.9],[74,-14,HP],[-76,14,HP]])P('carriage',x,z,{ry:y,tint:[0x8a4a34,0x4c6470,0x8d9094,0x8a7434,0x3a3f42][R()*5|0]});
  for(const[x,z]of[[66,-3],[66,0],[66,3],[40,8],[40,-8],[36,12],[36,-12],[28,32],[-28,32],[28,-36],[-30,-30],[-44,8],[-44,-8],[10,34],[-10,34],[10,-34],[-10,-34],[56,12],[56,-12],[-56,10],[-56,-12]])P('barrierw',x,z,{ry:Math.abs(x)>35?HP:0});
  for(const[x,z]of[[57,8],[58,9],[50,-9],[42,12],[30,-28],[31,-27],[-32,30],[14,40],[-14,-40],[-52,12],[-60,-12],[72,12],[38,34],[-38,-36],[-38,38]])P('barrel',x,z);
  for(const[x,z,y]of[[54,-14,0],[33,40,1],[-36,-42,0],[-54,36,1],[12,-44,1],[72,32,0],[-74,-36,1]])P('container',x,z,{ry:y?HP:0,tint:[0x8a3a26,0x3c5664,0x8a7434][R()*3|0]});
  for(const[x,z,y]of[[36,0,HP],[-40,14,-HP],[12,44,0]])P('flak',x,z,{ry:y});for(const[x,z]of[[58,-38],[-52,-12],[36,44]])P('tank',x,z);for(const[x,z]of[[74,8],[40,-18],[-38,20],[18,40],[-16,-42],[-70,-14],[70,-36]])P('ammobox',x,z);
  for(const[x,z]of[[30,9],[-30,9],[30,-9],[-30,-9],[60,9.6],[60,-9.6],[-60,9.6],[-60,-9.6],[9.6,42],[-9.6,42],[9.6,-42],[-9.6,-42]]){const s=x&&Math.abs(z)<10?[0,-Math.sign(z)]:[-Math.sign(x),0];g.cyl(x,3.2,z,.09,.15,6.4,0x3a3f42,DK,{s:8}).box(x+s[0]*.8,6.4,z+s[1]*.8,.2+Math.abs(s[0])*1.7,.14,.2+Math.abs(s[1])*1.7,0x3a3f42,DK).box(x+s[0]*1.3,6.3,z+s[1]*1.3,.35+Math.abs(s[0])*.5,.1,.35+Math.abs(s[1])*.5,0xffc890,GL(5));w.solid(x-.15,0,z-.15,x+.15,6.4,z+.15);w.light(x+s[0]*1.3,z+s[1]*1.3,11,0xffb878,1.6);}}

// ---- its back ----
function decks(w,r){const g=r.g;g.base=new THREE.Matrix4().makeTranslation(0,0,CZ);hull(g,true);
  // pipework, hatches and vents you can use as cover
  w.pipes=[];g.base=null;r.f.box(0,-40,CZ,.1,.1,.1,0,DK);
  for(const d of DECK)w.solid(d.x0,0,CZ-HALF,d.x1,d.y,CZ+HALF);w.solid(TOWER[0],0,CZ-HALF,TOWER[1],TOP,CZ+HALF);
  DECK.forEach((d,i)=>{for(const s of[-1,1])for(const[x,l]of RAILS(d)){const z=CZ+s*(HALF-.1);w.solid(x,d.y,z-.12,x+l,d.y+1.12,z+.12);}const up=DECK[i+1];if(!up)return;const[s,k,n]=d.st;for(let j=0;j<n;j++){const a=CZ+s+k*STEP*j,b=a+k*STEP;w.solid(d.x1-STAIR,d.y,Math.min(a,b),d.x1,d.y+(j+1)*(up.y-d.y)/n,Math.max(a,b));}const a=CZ+s+k*STEP*n,b=a+k*LAND;w.solid(d.x1-STAIR,d.y,Math.min(a,b),d.x1,up.y,Math.max(a,b));});
  // nothing may walk where there is no deck
  for(let j=0;j<w.nz;j++)for(let i=0;i<w.nx;i++){const x=w.x0+i/2+.25,z=w.z0+j/2+.25;if(z>CZ-32&&z<CZ+32&&x<46&&x>-52&&!w.lvl(x,z))w.nav[j*w.nx+i]+=100;}
  const st=(x,y,z,a,b,c,col,m=MT,o={})=>{g.box(x,y+b/2,CZ+z,a,b,c,col,m,o);w.solid(x-a/2,y,CZ+z-c/2,x+a/2,y+b,CZ+z+c/2);};
  const vent=(x,y,z)=>{st(x,y,z,2.4,1.5,2.4,0x5b5f60,MT,{b:.12});g.box(x,y+1.52,CZ+z,1.9,.1,1.9,0x15181a,DK,{b:.02});for(let i=-2;i<=2;i++)g.box(x+i*.38,y+1.58,CZ+z,.12,.1,1.9,0x8a8f92,MT,{b:.02,rz:.4});};
  vent(-31,14,-8);vent(-32,14,8);vent(-17,20,8);vent(-16,20,-9);st(-34,14,0,1.4,1.2,5,0x6b5a2c);st(-29,14,16,3,1.2,1.3,0x5b5f60);st(-19.5,20,0,1.3,1.2,6,0x6b5a2c);st(-20,20,15.5,3,1.3,1.4,0x5b5f60);
  st(-5,27,-12,3.2,2.2,3.2,0x4c5052);st(-5,27,12,3.2,2.2,3.2,0x4c5052);st(-3.5,27,1,1.3,1.2,5,0x6b5a2c);st(8.6,34,-11,1.4,1.3,5,0x6b5a2c);st(8.6,34,9,1.4,1.3,5,0x6b5a2c);
  const D=w.prop.bind(w),q=(t,x,y,z,o)=>D(t,x,y+DEF[t].h[1],CZ+z,o);for(const[t,x,y,z]of[['crate',-28,14,-13],['crate',-28,14,-11.7],['barrel',-33,14,-14],['barrel',-26.9,14,16.5],['ammobox',-35,14,12],['barrel',-20,20,-4],['crate',-20.5,20,4.5],['barrel',-13.6,20,14],['ammobox',-21,20,-17],['barrel',-6,27,7],['cell',-7,27,-6],['ammobox',-7.5,27,16.5],['barrel',2.4,27,-16.5],['ammobox',7,34,16],['barrel',8,34,2.5]])q(t,x,y,z,t==='crate'?{tint:0x8a7434}:{});
  // the hatch in the back of the tower
  g.box(16.8,36.6,CZ,.9,6.2,8.4,0x2a2d30,DK,{b:.2}).box(16.5,39.9,CZ,1,.6,8.8,0x6b5a2c,MT,{b:.1});for(const s of[-1,1])g.box(16.4,36.6,CZ+s*4.3,1.2,6,.8,0x6b5a2c,MT,{b:.15});}

// ---- the insides ----
function inside(w,a,h){const g=a.g,S=(r,...q)=>w.static(r,...q);
  // balance hall: three great gyroscopes keep it upright. The mission builds and spins them
  for(const[x,z]of[[-9,-6],[9,-6],[0,7]]){g.cyl(BX+x,.35,AZ+z,3.4,3.7,.7,0x2a2d30,DK,{s:28}).ring(BX+x,.72,AZ+z,3.1,.14,0x80691f,MT,{rx:HP,s:32});w.solid(BX+x-2.5,0,AZ+z-2.5,BX+x+2.5,.62,AZ+z+2.5);for(let i=0;i<4;i++){const t=i*HP+.785;g.box(BX+x+Math.cos(t)*3.3,1.4,AZ+z+Math.sin(t)*3.3,.6,2.8,.6,0x80691f,MT,{b:.1,ry:-t});}}
  for(const[x,z,ry]of[[-13,4,0],[13,4,0],[-4,-11,1],[4,-11,1]]){S(a,BX+x,0,AZ+z,ry?4:1.4,1.25,ry?1.4:4,0x4c5658,MT,{b:.1});}
  const P=(t,x,z,o)=>w.prop(t,x,DEF[t].h[1],z,o);for(const[t,x,z]of[['coil',-15,-11],['coil',15,-11],['pipe',-15.6,10],['pipe',15.6,10],['barrel',-6,11.5],['barrel',-7,11.2],['ammobox',14,12],['ammobox',-14,12],['regulator',0,-12],['crate',6,11.5],['crate',7.4,11.5],['drum',-13,-3],['drum',13,-3]])P(t,BX+x,AZ+z);
  for(const[x,z,c]of[[-11,-10,0xffb070],[11,-10,0xffb070],[-12,9,0xa8e0d8],[12,9,0xa8e0d8],[0,0,0xffe0b8]])w.lampAt(BX+x,AZ+z,8,c,3.6,13);
  w.drop2=[BX,AZ-1];
  // the heart
  const k=h.g;k.cyl(BX,.3,HZ,7.6,8.2,.6,0x22262a,DK,{s:40}).ring(BX,.62,HZ,7.5,.22,0xff5a20,GL(1.4),{rx:HP,s:48});w.solid(BX-5.6,0,HZ-5.6,BX+5.6,.58,HZ+5.6);
  for(let i=0;i<4;i++){const t=i*HP+.785,x=Math.cos(t),z=Math.sin(t);S(h,BX+x*13.4,0,HZ+z*13.4,2.6,22,2.6,0x4f585c,MT,{b:.3});k.box(BX+x*13.4,2.4,HZ+z*13.4,3.1,1,3.1,0x7a5a24,MT,{b:.15}).box(BX+x*13.4,9,HZ+z*13.4,3,.7,3,0x2a2d30,DK,{b:.1});
    // an artery from each pillar to the heart
    const c=new THREE.CatmullRomCurve3([new THREE.Vector3(x*12.4,11,z*12.4),new THREE.Vector3(x*9.5,13.4,z*9.5),new THREE.Vector3(x*6.4,11.4,z*6.4),new THREE.Vector3(x*3.6,9,z*3.6)]);k.add(new THREE.TubeGeometry(c,14,.95,12),BX,0,HZ,0x6a2418,[.3,.35,0]);for(let j=0;j<6;j++){const p=c.getPoint(j/5);k.ring(BX+p.x,p.y,HZ+p.z,1.02,.16,0x8a8f92,CH,{ry:-t+HP,rx:0,s:18});}}
  for(let i=0;i<8;i++){const t=i*HP/2,x=Math.cos(t),z=Math.sin(t);k.cyl(BX+x*5.2,19.4,HZ+z*5.2,.4,.55,6,0x6a2418,[.3,.35,0],{s:10}).box(BX+x*7.2,1,HZ+z*7.2,.7,1.4,.7,0x7a5a24,MT,{b:.1,ry:-t});}
  k.cyl(BX,18.6,HZ,4.6,3,5.5,0x2a2d30,DK,{s:28}).ring(BX,16,HZ,3.6,.4,0x8a8f92,CH,{rx:HP,s:32});
  for(const[x,z,ry]of[[-15,0,0],[15,0,0],[0,-15,1],[0,15,1]])S(h,BX+x,0,HZ+z,ry?5:1.4,1.3,ry?1.4:5,0x4c5658,MT,{b:.1});
  for(const[t,x,z]of[['tank',-17,-10],['barrel',-9,-17],['barrel',-10,-17.3],['cell',17,10],['cell',-17,12],['ammobox',17.5,-17],['ammobox',-17.5,17],['ammobox',17.5,17],['ammobox',-17.5,-17],['coil',9,17.5],['coil',-9,17.5],['barrel',17.6,-6],['drum',8,-17],['drum',-17.8,4]])P(t,BX+x,HZ+z);
  for(const[x,z]of[[-9,-9],[9,-9],[-9,9],[9,9]])w.lampAt(BX+x,HZ+z,9,0xffc8a0,3,13);w.beatL=w.light(BX,HZ,19,0xff5a24,5.5);
  for(const[x,z]of[[0,-17],[0,17],[-17,0],[17,0]])w.lampAt(BX+x,HZ+z,6,0xc8dce8,3,11);}

// ---- the walking machine itself ----
function machine(w){const body=new THREE.Group(),m=new THREE.Mesh(hull(new Geo(.2)).build(),w.mHull);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;body.add(m);
  const win=new THREE.Mesh(panes(),new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(1.5,.95,.5),polygonOffset:true,polygonOffsetFactor:-2}));win.frustumCulled=false;body.add(win);
  // the eye behind its shutters
  const eye=new THREE.Group();eye.position.set(37.2,51.6,0);const iris=new THREE.Mesh(new THREE.SphereGeometry(3.6,28,18).scale(.5,1,1),new THREE.MeshBasicMaterial({color:new THREE.Color(0,0,0)}));const rim=new THREE.Mesh(new Geo(.4).ring(.9,0,0,3.9,.5,0x8a8f92,CH,{ry:HP,s:36}).ring(1.1,0,0,2.3,.16,0x2a2d30,DK,{ry:HP,s:30}).box(0,0,0,.4,9.6,14.6,0x0d0f10,DK).build(),w.mHull);eye.add(iris,rim);
  const sg=new Geo(.4);sg.box(0,0,0,.8,5,15,0x6d6f6c,MT,{b:.15});for(let i=-3;i<=3;i++)sg.box(.45,0,i*2.1,.2,4.6,.4,0x2a2d30,DK);const sh=sg.build(),lids=[-1,1].map(s=>{const q=new THREE.Mesh(sh,w.mHull);q.position.set(1.5,s*2.5,0);eye.add(q);return q;});body.add(eye);
  const cone=new THREE.Mesh(new THREE.CylinderGeometry(1,.16,1,28,1,true).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:'varying float h;varying vec3 n,e;void main(){h=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float k;varying float h;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(1.,.16,.06)*k*f*f*(1.-h*.75)*.4,1.);}'}));cone.frustumCulled=false;cone.renderOrder=6;cone.visible=false;w.scene.add(cone);
  const g=new Giant(w,{L1:THIGH,L2:SHIN,body,hips:HIPS,thigh:thigh(),shin:shin(),foot:foot(),mat:w.mHull,footH:FOOT,breath:0});const kg=kneeLight(),km=g.knee=new THREE.MeshBasicMaterial({color:0x0c0c0c});for(const l of g.legs)l.shin.add(new THREE.Mesh(kg,km));Object.assign(g,{win,eye,iris,lids,cone,open:0,hullM:m});
  // the soft dark under it
  const sh2=g.shade=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:.6}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying vec2 v;void main(){vec2 q=smoothstep(1.,.25,abs(v));gl_FragColor=vec4(.02,.015,.02,q.x*q.y*k);}'}));sh2.renderOrder=2;sh2.scale.set(104,1,64);sh2.position.y=.04;w.scene.add(sh2);
  // the body as boxes: bullets and the player stop on it
  const B=[...DECK.map(d=>[d.x0,0,d.x1,d.y]),[TOWER[0],0,TOWER[1],TOP]].map(([a,b,c,d])=>({x0:0,y0:-99,z0:0,x1:1,y1:-98,z1:1,l:[a,b,c,d],body:true,on:false}));let lx=1e9,ly=0,lz=0;
  g.onPose=()=>{const p=g.pos;if(g.noBody){return;}if(Math.abs(p.x-lx)+Math.abs(p.y-ly)+Math.abs(p.z-lz)>.5){lx=p.x;ly=p.y;lz=p.z;for(const c of B){w.remove(c);const[a,b,e,d]=c.l;Object.assign(c,{x0:p.x+a,x1:p.x+e,y0:p.y+b,y1:p.y+d,z0:p.z-HALF,z1:p.z+HALF,on:true});w.link(c,1);}}};
  g.unbody=()=>{g.noBody=true;for(const c of B)w.remove(c);};g.fold=()=>{g.base.set(0,0,0);g.pos.set(0,0,0);HIPS.forEach((h,i)=>g.plant(i,h[0]+Math.sign(h[0])*3,h[2]+Math.sign(h[2])*8));g.legs.forEach(l=>l.up=3.2);};
  g.stand=(now)=>{g.base.set(0,24,0);if(now)g.pos.copy(g.base);HIPS.forEach((h,i)=>{if(now)g.plant(i,Math.sign(h[0])*34,Math.sign(h[2])*31);});g.legs.forEach(l=>l.up=.9);};
  return g;}
