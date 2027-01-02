// The shape of Goliath: a war machine that passes for a tower block. Used twice, once as the thing that walks over you
// and once, life size, as the decks you climb. Local space: +x is its front, y=0 its belly, the middle at 0,0.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {seeded} from '../util.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
const WALL=0x6d6f6c,DARK=0x2a2d30,TRIM=0x6b5a2c,RUST=0x7a3a22,STEEL=0x8a8f92;
// the terraces down its back, lowest first, then the tower. Stairs climb along z: [first step, direction, steps]
export const DECK=[{x0:-37,x1:-23,y:14,st:[14,-1,15]},{x0:-23,x1:-9,y:20,st:[-15,1,18]},{x0:-9,x1:5,y:27,st:[15,-1,18]},{x0:5,x1:17,y:34}],HALF=19,TOWER=[17,37],TOP=64,STEP=.7,STAIR=3.2,LAND=3;
export const HIPS=[[22,14,17],[22,14,-17],[-22,14,17],[-22,14,-17]],THIGH=24,SHIN=30,FOOT=[4.6,1.8,4.6];
// where rail sections stand along the long edges of a deck (the gaps are where things slide off)
export const RAILS=d=>{const L=[];for(let z=0,x=d.x0+.2;x<d.x1-1.6;x+=3.5,z++)if(z%4!==2)L.push([x,Math.min(3.3,d.x1-x)]);return L;};
export const stairH=(d,up,z)=>{const[s,k,n]=d.st,t=(z-s)*k/STEP;return t<0?d.y:t>=n?up.y:d.y+(Math.floor(t)+1)*(up.y-d.y)/n;};

export function hull(g,near){const R=seeded(77),b=(x,y,z,w,h,d,c,m=MT,o={})=>g.box(x,y,z,w,h,d,c,m,o);
  // belly: a keel of ribs and machinery that is only seen once it stands up
  b(-3,1.6,0,58,3.2,30,DARK,DK,{b:.5});if(!near){for(let i=0;i<13;i++)b(-30+i*4.6,.2,0,1.1,1.6,33,i%3?WALL:TRIM,MT,{b:.3});for(const s of[-1,1]){g.cyl(-2,.1,s*9,1,1,52,STEEL,CH,{rz:HP,s:12}).cyl(-2,.4,s*12.5,.55,.55,56,RUST,MT,{rz:HP,s:10});}g.cyl(12,-.6,0,4.4,5.2,2.2,DARK,DK,{s:24}).ring(12,-1.6,0,3.6,.5,TRIM,MT,{rx:HP,s:30});b(-12,-.5,0,9,1.6,9,DARK,DK,{b:.3});for(const s of[-1,1])b(-12+s*4.8,-1,0,.5,.8,10,TRIM,MT);}
  const block=(x0,x1,y)=>{const cx=(x0+x1)/2,w=x1-x0;b(cx,(3+y)/2,0,w,y-3-.01,HALF*2,WALL,MT,{b:.35});
    for(const s of[-1,1]){for(let x=x0+1.2;x<x1;x+=3.6){b(x,(3+y)/2-.6,s*(HALF+.35),.9,y-5,1,DARK,DK,{b:.15});b(x,y-1.1,s*(HALF+.55),1.3,1.8,1.3,WALL,MT,{b:.25});}
      b(cx,4.6,s*(HALF+.3),w,1.5,.9,TRIM,MT,{b:.2});for(let j=0;j<3;j++)if(y-7-j*3>5)g.cyl(cx,y-5.5-j*3,s*(HALF+.3),.34,.34,w,j%2?STEEL:RUST,MT,{rz:HP,s:8});
      if(y>18)for(let i=0;i<2;i++){const x=x0+3+i*(w-6);b(x,y*.45,s*(HALF+.2),3.4,4.4,.5,DARK,DK,{b:.1});for(let k=0;k<5;k++)b(x,y*.45-1.7+k*.85,s*(HALF+.45),3,.22,.5,STEEL,MT,{b:.04,rx:s*.5});}}};
  for(const d of DECK)block(d.x0,d.x1,d.y);b(-37.3,8,0,1,7,30,DARK,DK,{b:.3});for(let i=0;i<6;i++)g.cyl(-37.9,8,-12.5+i*5,1.5,1.9,1.6,DARK,DK,{rz:HP,s:16}).cyl(-38.5,8,-12.5+i*5,1.25,1.25,.5,0xff6a22,GL(near?1.5:2.4),{rz:HP,s:16});
  // the tower
  const tx=(TOWER[0]+TOWER[1])/2,tw=TOWER[1]-TOWER[0];b(tx,24,0,tw,42,HALF*2,WALL,MT,{b:.5});b(tx,51,0,tw-2.4,13,HALF*2-3,WALL,MT,{b:.7});b(tx,45.2,0,tw+.9,1.3,HALF*2+.9,DARK,DK,{b:.3});b(tx,58.5,0,tw+.5,2.4,HALF*2-1.6,DARK,DK,{b:.5});b(tx-1,62,0,tw-7,5,24,WALL,MT,{b:.8,t:[.8,.8]});
  for(const s of[-1,1])for(const x of[TOWER[0]+1,TOWER[1]-1])b(x,31,s*(HALF-.6),3.4,57,3.4,WALL,MT,{b:.6,t:[.86,.86]}).box(x,31,s*(HALF+1.15),1,50,.5,DARK,DK,{b:.1});
  for(let y=9;y<45;y+=7.2){b(tx,y,0,tw+.7,.55,HALF*2+.7,DARK,DK,{b:.1});}for(const s of[-1,1])for(let i=0;i<4;i++)b(TOWER[0]+4+i*4,26,s*(HALF+.3),.7,36,.9,WALL,MT,{b:.15});for(let i=-3;i<=3;i++)b(TOWER[1]+.2,25,i*4.9,.9,38,.8,WALL,MT,{b:.15});
  // its front door, which is what it looks like from the street
  b(37.5,5.4,0,1.6,7.4,11,DARK,DK,{b:.3}).box(38.2,4.8,0,.5,5.6,8.4,0x15181a,DK,{b:.1}).box(38.3,8.1,0,.7,.5,9.4,TRIM,MT,{b:.1});for(const s of[-1,1])b(38.1,4.8,s*2.1,.5,5.2,3.9,STEEL,MT,{b:.12}).box(38.5,7.9,s*4.9,.5,.4,1.2,0xffd9a0,GL(2.2));
  // round the eye
  b(37,51.6,0,1.8,11,17,DARK,DK,{b:.5});for(const s of[-1,1])b(37.5,51.6,s*8.2,2.2,11.6,1.5,TRIM,MT,{b:.3}).box(37.5,51.6+s*5.5,0,2.2,1.3,17.6,TRIM,MT,{b:.3});
  // masts, dishes and a rooftop water tank, like any block
  const roof=64.4;for(const[x,z,h]of[[22,-9,13],[30,8,9],[24,6,7],[31,-6,16]]){g.cyl(x,roof+h/2,z,.14,.34,h,STEEL,MT,{s:6}).ball(x,roof+h,z,.3,0xff3020,GL(5),{s:8});for(let k=1;k<4;k++)b(x,roof+h*k/4,z,1.8-.3*k,.12,.12,STEEL,MT);}g.cyl(26.5,roof+1.6,-1,2.4,2.4,3.4,RUST,MT,{s:16});b(21,roof+.6,2,4,1.6,5,DARK,DK,{b:.2});
  // hips
  for(const[x,y,z]of HIPS){const s=Math.sign(z);g.cyl(x,y,s*(HALF+1),5.6,5.6,2.6,DARK,DK,{rx:HP,s:24}).cyl(x,y,s*(HALF+2.2),4,4,1.4,TRIM,MT,{rx:HP,s:20}).ring(x,y,s*(HALF+2.4),4.9,.4,STEEL,CH,{s:28});}
  // decks: plates, edges, rails and stairs
  DECK.forEach((d,i)=>{const up=DECK[i+1];for(let a=0;a<4;a++)for(let c=0;c<10;c++){const w=(d.x1-d.x0)/4,k=R();b(d.x0+w*(a+.5),d.y-.02,-HALF+3.8*(c+.5),w-.09,.1,3.71,k<.12?TRIM:k<.5?0x4c5052:0x5b5f60,k<.3?DK:MT,{b:.02});if(near&&k>.86)b(d.x0+w*(a+.5),d.y+.035,-HALF+3.8*(c+.5),1.5,.05,1.5,DARK,DK,{b:.01});}
    for(const s of[-1,1]){b((d.x0+d.x1)/2,d.y-.15,s*(HALF+.1),d.x1-d.x0,.6,.7,TRIM,MT,{b:.1});for(const[x,l]of RAILS(d)){b(x+l/2,d.y+1.05,s*(HALF-.1),l,.16,.16,TRIM,MT,{b:.03}).box(x+l/2,d.y+.5,s*(HALF-.1),l-.1,.7,.1,DARK,DK,{b:.02});for(const e of[.1,l-.1])b(x+e,d.y+.55,s*(HALF-.1),.16,1.1,.2,STEEL,MT,{b:.03});}}
    if(up){const[s,k,n]=d.st,x=d.x1-STAIR/2;for(let j=0;j<n;j++){const h=(j+1)*(up.y-d.y)/n;b(x,d.y+h-.1,s+k*STEP*(j+.5),STAIR,.2,STEP+.04,0x6b6f70,MT,{b:.03});b(x,d.y+h/2-.1,s+k*STEP*(j+.5),STAIR-.3,h-.15,STEP,DARK,DK,{b:.01});if(near)b(x,d.y+h+.005,s+k*STEP*(j+.06),STAIR-.2,.03,.07,0xffb040,GL(.9),{b:.005});}const z=s+k*(STEP*n+LAND/2);b(x,(d.y+up.y)/2,z,STAIR,up.y-d.y,LAND,0x5b5f60,MT,{b:.05});
      b(d.x1+.1,(d.y+up.y)/2,0,.5,up.y-d.y-1,HALF*2-3,DARK,DK,{b:.05});for(let z2=-16;z2<=16;z2+=4)b(d.x1-.1,(d.y+up.y)/2,z2,.5,up.y-d.y,.8,WALL,MT,{b:.12});}});
  return g;}

// lit windows, as loose panes so their colour can change all at once
export function panes(dim=.1){const R=seeded(12),p=[],c=[],id=[];const q=(x,y,z,ax,w,h)=>{const o=p.length/3,l=R()<.42?.5+R()*.9:dim*R();for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){if(ax)p.push(x,y+b*h/2,z+a*w/2*(ax>0?-1:1));else p.push(x+a*w/2*(z>0?1:-1),y+b*h/2,z);c.push(l,l,l);}id.push(o,o+1,o+2,o,o+2,o+3);};
  for(let y=11.5;y<44;y+=3.6){for(let z=-16.6;z<=17;z+=2.45)if(Math.abs((z+24.5)%4.9)>.5)q(37.14,y,z,1,1.5,1.9);for(const s of[-1,1])for(let x=19.6;x<36;x+=2)q(x,y,s*19.06,0,1.2,1.9);}
  for(let y=37.5;y<44;y+=3.6)for(let z=-16;z<=16;z+=2.45)q(16.9,y,z,-1,1.5,1.9);for(const y of[48.5,52,55.5]){for(const s of[-1,1])for(let x=20.5;x<34;x+=2.2)q(x,y,s*17.56,0,1.3,1.9);for(const s of[-1,1])for(const z of[10.6,13.2])q(35.9,y,s*z,1,1.5,1.9);}
  for(const[x0,x1,y]of[[-37,-23,9],[-23,-9,13],[-9,5,18],[-9,5,22],[5,17,22],[5,17,28]])for(const s of[-1,1])for(let x=x0+2;x<x1-1;x+=1.8)q(x,y,s*19.05,0,1.1,1.6);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(id);return g;}

// legs run from y=0 at the upper joint; +z is the way the knee points
export function thigh(){const g=new Geo(.22),L=THIGH;g.box(0,L/2,-.3,4.6,L-3,5,WALL,MT,{b:.6,t:[.86,.86]}).box(0,L*.5,2.5,3.4,L*.66,1,TRIM,MT,{b:.3}).box(0,L*.5,-2.9,2.6,L*.7,.9,DARK,DK,{b:.2});g.cyl(0,0,0,3.3,3.3,6.4,DARK,DK,{rz:HP,s:20}).cyl(0,0,0,2,2,7.2,STEEL,CH,{rz:HP,s:16});
  for(const s of[-1,1]){g.cyl(s*2.9,L*.42,-.6,.62,.62,L*.6,STEEL,CH,{s:12}).cyl(s*2.9,L*.68,-.6,.95,.95,L*.4,DARK,DK,{s:12}).box(s*2.5,L*.3,.4,.7,5,3.2,RUST,MT,{b:.2});for(let i=0;i<5;i++)g.box(s*2.45,L*.24+i*2.8,1.2,.4,.5,2.4,DARK,DK,{b:.08});}return g.build();}
export function shin(){const g=new Geo(.22),L=SHIN;g.cyl(0,0,0,3.5,3.5,5.8,DARK,DK,{rz:HP,s:22}).cyl(0,0,0,2.3,2.3,6.8,STEEL,CH,{rz:HP,s:18}).ring(3.1,0,0,2.9,.3,DARK,DK,{ry:HP,s:24}).ring(-3.1,0,0,2.9,.3,DARK,DK,{ry:HP,s:24});
  g.box(0,L*.47,0,4.4,L*.82,4.8,WALL,MT,{b:.6,t:[.64,.64]}).box(0,1.2,2.9,5,6.4,1.6,TRIM,MT,{b:.5,t:[.7,.9]}).box(0,L*.42,2.4,2.8,L*.55,1,DARK,DK,{b:.25,rx:-.03}).box(0,L*.3,-2.5,2.2,L*.4,1.2,RUST,MT,{b:.2});
  for(const s of[-1,1])g.cyl(s*1.9,L*.66,-1.9,.5,.5,L*.5,STEEL,CH,{s:10}).cyl(s*1.9,L*.45,-1.9,.8,.8,L*.34,DARK,DK,{s:10});for(let i=0;i<4;i++)g.box(0,L*.34+i*3.4,0,4.3-i*.3,.4,4.9-i*.34,DARK,DK,{b:.1});g.cyl(0,L-2,0,1.5,1.7,5,STEEL,CH,{s:14});return g.build();}
// lights round the knee, dark until it wakes
export const kneeLight=()=>new Geo(.4).ring(3.25,0,0,2.75,.2,0xffffff,MT,{ry:HP,s:24}).ring(-3.25,0,0,2.75,.2,0xffffff,MT,{ry:HP,s:24}).build();
export function foot(){const g=new Geo(.22);g.box(0,2.2,0,6.4,2,6.4,WALL,MT,{b:.5,t:[.7,.7]}).box(0,.75,0,8.6,1.5,8.6,DARK,DK,{b:.4}).cyl(0,3.3,0,1.9,2.6,1.2,STEEL,CH,{s:18});for(const a of[-1,1])for(const c of[-1,1])g.box(a*3.4,1.1,c*3.4,2.9,2,2.9,TRIM,MT,{b:.45,t:[.7,.7]}).box(a*3.6,.25,c*3.6,2.6,.5,2.6,STEEL,DK,{b:.1});for(const s of[-1,1])g.box(s*4,1.2,0,1,1,2.6,RUST,MT,{b:.2}).box(0,1.2,s*4,2.6,1,1,RUST,MT,{b:.2});return g.build();}
// the joint above the foot: what you shoot, and the armour round it
export const ankle=()=>new Geo(.4).ball(0,0,0,1.75,0xff5a1e,GL(2.4),{s:18,t:12}).ring(0,.1,0,1.9,.28,STEEL,CH,{rx:HP,s:24}).ring(0,.9,0,1.55,.22,STEEL,CH,{rx:HP,s:24}).ring(0,-.8,0,1.6,.22,STEEL,CH,{rx:HP,s:24}).build();
export const plate=()=>new Geo(.4).box(0,0,0,3.7,3.6,.55,0x7c7f7c,MT,{b:.18,t:[.84,1]}).box(0,.2,.33,2.5,2.1,.2,TRIM,MT,{b:.06}).box(0,1.35,.36,2.6,.18,.1,0xff8030,GL(1.2),{b:.02}).build();
