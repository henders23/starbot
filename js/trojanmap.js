// The Gift Horse: a scrap intake, a carrier's great hangar behind a wall of blue light, and the outside of the ship round its mouth.
// Everything that moves or breaks as one piece (crates, field, scanner, hull plates) is built here and driven by js/trojan.js.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {rnd,seeded,clamp} from './util.js';
import {kit} from './levels.js';
import {THEME} from './world.js';
import {tallWall,tallCeiling} from './kit.js';
const MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],HP=Math.PI/2;
export const X0=36,X1=120,MOUTH=30,TOP=16,BELT=.6,END=87;       // hangar from X0 to X1; the mouth is MOUTH wide each side and TOP high
export const PADS=[[56,22],[74,22],[92,22],[108,22],[56,-22],[74,-22],[92,-22],[108,-22]];
export const HATCH=[[48,35],[66,35],[83,35],[48,-35],[66,-35],[83,-35]];
const inMouth=g=>g.base&&Math.abs(g.base.elements[12]-X1)<.5&&Math.abs(g.base.elements[14])<MOUTH;
const row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};

export function trojanMap(w){
  w.size(-4,-42,188,84);w.cables=[];
  THEME.troyBay={...THEME.hangar,wall:0x626a70,acc:0xffc890,trim:0x8a5a1c,/* upper walls are far away: square edges will do */tall:(g,r,t,i)=>{if(!inMouth(g)){Geo.lod=1;tallWall(g,r,t,i);Geo.lod=0;}},ceil:r=>{Geo.lod=1;tallCeiling(r);Geo.lod=0;},low:(g,r,t,odd)=>{if(!inMouth(g))w.wall(g,{h:3.1},{...t,low:null},undefined,odd,0,0,1,0);}};
  THEME.void={...THEME.hall,shell:(w,r)=>{for(const g of[r.g,r.f])g.box(r.x+r.w/2,-90,0,.01,.01,.01,0,DK);}};
  const A=w.room('Scrap intake',0,-6,36,12,5,'cargo'),B=w.room('Hangar',X0,-36,X1-X0,72,22,'troyBay'),O=w.room('Outside',X1,-42,60,84,90,'void');w.areas=[A,B,O];
  row(z=>w.edge(X0,z,'open'),-4,4);
  w.begin();const S=w.static.bind(w),{c,b,K,one,hang}=kit(w);
  // the mouth: no wall tiles there, so one collider does for the field. It is a prop, so shots ripple it instead of marking it
  for(const q of new Set([...w.hash.values()].flat()))if(q.wall&&Math.abs((q.x0+q.x1)/2-X1)<.3&&Math.abs((q.z0+q.z1)/2)<MOUTH)w.remove(q);
  // ---- belt ----
  const R=A.g;for(let x=0;x<END+1;x+=4){const r=x<X0?A:B;S(r,x+2,0,0,4,BELT-.06,2.7,0x2c3033,undefined,{b:.04});for(const s of[-1,1]){r.g.box(x+2,BELT-.02,s*1.42,4,.16,.14,0x8e7020,MT,{b:.03}).box(x+.3,.2,s*1.4,.3,.4,.2,0x4a4f54,DK);if(x%8===0)r.g.box(x+2,BELT+.01,s*1.5,.5,.06,.03,0xffa040,GL(2.5));}}
  {const g=new Geo(.6);for(let x=0;x<=END;x+=.5)g.box(x,0,0,.44,.05,2.5,x%2?0x23272a:0x2b2f32,[.3,.8,0],{b:.01});const m=w.beltM=new THREE.Mesh(g.build(),w.mHull);m.position.y=BELT-.02;m.receiveShadow=true;w.scene.add(m);}
  // ---- intake ----
  for(const x of[10,22]){for(const s of[-1,1])S(A,x,0,s*2.35,.9,3.9,.6,0x59636a,undefined,{b:.08});A.g.box(x,4.1,0,1.1,.5,5.4,0x59636a,MT,{b:.08}).box(x,3.82,0,.5,.08,3.6,x===10?0xff3a20:0xffb050,GL(3));for(const s of[-1,1])A.g.box(x-.47,2.4,s*2.1,.05,2,.12,x===10?0xff3a20:0xffb050,GL(2.4)).box(x+.46,3.2,s*2.35,.05,.5,.4,0x102028,DK).box(x+.49,3.2,s*2.35,.02,.36,.3,0x60d0ff,GL(1));}
  A.g.box(.25,2.1,0,.6,4,3.6,0x14171a,DK).box(.6,4.1,0,.3,.4,4,0x8e7020,MT);for(let i=0;i<9;i++)A.g.box(.62,2.2,-1.5+i*.375,.04,3,.3,0x191a1a,[.05,.9,0],{ry:.1});
  for(const[x,z,n]of[[4,-4.6,2],[5.4,-4.8,1],[15,4.7,2],[16.3,4.5,1],[29,-4.7,2],[30.4,-4.5,1],[33,4.6,2]])c(x,z,n);one('rack',18,-5.2);one('pipe',13,5.3);one('pipe',27,5.3);one('ammobox',32,-4.9);b(7,4.8);b(7.7,4.4);b(25.3,-4.7);K(14.5,-4.7,1.1);K(3.6,4.8,1.1);
  for(const x of[5,16,28])w.lampAt(x,0,4.6,x===16?0xffb070:0xffd8b0,1.5,9);w.light(10,0,6,0xff4a28,1.3);w.signs.push(['HAZ',18,.02,3.6,12,.7,'floor'],['DNG',13,.02,-3.8,5,.8,'floor']);
  // ---- shredder at the end of the belt: two toothed drums in a furnace mouth ----
  for(const s of[-1,1])S(B,END+4,0,s*3.1,7,6.4,2.6,0x4e4a44,undefined,{b:.25});S(B,END+5,0,0,5,6.4,3.8,0x2a2622,undefined,{b:.1});B.g.box(END+4,6.9,0,8,1.4,9,0x4e4a44,MT,{b:.3}).box(END+2.4,2.6,0,.1,4.6,3.5,0xff6a20,GL(2)).box(END+.45,5.9,0,.3,1,8.6,0x8e7020,MT,{b:.06}).cyl(END+5,11,2.4,.9,1.1,8,0x5a4a3c,MT,{s:16}).cyl(END+5,11,-2.4,.9,1.1,8,0x5a4a3c,MT,{s:16});
  w.solid(END+.5,0,-1.5,END+2.6,6,1.5,{});w.drums=[];for(const s of[-1,1]){const g=new Geo(.6).cyl(0,0,0,.8,.8,3.3,0x6a6660,DK,{rx:HP,s:14});for(let i=0;i<40;i++){const a=i*2.4,z=-1.5+(i%10)*.33;g.box(Math.cos(a)*.95,Math.sin(a)*.95,z,.5,.34,.26,0x9a948a,CH,{rz:a,b:.04,t:[.3,1]});}const m=new THREE.Mesh(g.build(),w.mHull);m.position.set(END+1.5,2.4+s*.98,0);m.userData.s=s;w.scene.add(m);w.drums.push(m);}
  w.light(END,0,10,0xff7a28,3);
  // ---- pads: cradles, painted rings, fuel lines ----
  w.cradle=[];PADS.forEach(([x,z],i)=>{const s=Math.sign(z);B.f.ring(x,.004,z,8.2,.07,0xa8801e,[.2,.6,0],{rx:HP,s:56}).ring(x,.004,z,7.7,.03,0xd8d0c0,[.2,.6,0],{rx:HP,s:56});for(let k=0;k<4;k++)B.f.box(x+[9.4,-9.4,0,0][k]*.94,.006,z+[0,0,9.4,-9.4][k]*.94,k<2?1.5:.25,.02,k<2?.25:1.5,0xa8801e,[.2,.6,0],{b:.002});
    const g=new Geo(.5).box(0,.4,0,6,.5,1.8,0x3a4045,DK,{b:.08});for(const a of[-1,1])g.box(a*2.3,.85,0,.7,.5,3,0x8e7020,MT,{b:.06}).cyl(a*2.3,.5,1.5,.12,.12,1,0x9aa0a4,CH).cyl(a*2.3,.5,-1.5,.12,.12,1,0x9aa0a4,CH);for(const a of[-1,1])g.box(0,.67,a*.8,5.6,.05,.07,0x70d0ff,GL(1.4),{b:.01});
    const m=new THREE.Mesh(g.build(),w.mHull);m.position.set(x,0,z);m.castShadow=m.receiveShadow=true;w.scene.add(m);w.cradle.push(m);
    B.g.cyl(x-3,.14,z+s*6.5,.13,.13,13,0x7a2c1c,MT,{rx:HP,s:10}).cyl(x-3,.14,z+s*2,.2,.2,.3,0x9aa0a4,CH,{rx:HP,s:12});});
  for(const s of[-1,1])B.g.cyl(81,.3,s*35,.26,.26,70,0x7a2c1c,MT,{rz:HP,s:12}).cyl(81,.75,s*35.2,.14,.14,70,0x8c8f8c,MT,{rz:HP,s:10});
  for(const x of[65,83,100.5])for(const s of[-1,1])one('tank',x,s*31.5);
  w.signs.push(['BAY',47,.02,11,13,1.8,'floor',HP],['HAZ',78,.02,3.4,16,.9,'floor'],['HAZ',78,.02,-3.4,16,.9,'floor'],['HAZ',60,.02,3.4,16,.9,'floor'],['HAZ',60,.02,-3.4,16,.9,'floor'],['DNG',115,.02,0,16,1.8,'floor',HP],['BAY',78,9,35.3,20,2.6,Math.PI],['BAY',78,9,-35.3,20,2.6,0]);
  // ---- hatches the reinforcements come from ----
  for(const[x,z]of HATCH){const s=Math.sign(z);B.g.box(x,1.6,s*35.75,3.6,3.2,.3,0x08090a,DK).box(x,3.4,s*35.5,4.4,.4,.7,0x8e7020,MT,{b:.06}).box(x,3.1,s*35.45,3,.1,.1,0xff5030,GL(3));for(const a of[-1,1])B.g.box(x+a*2,1.6,s*35.5,.4,3.4,.7,0x59636a,MT,{b:.06});}
  // ---- control gallery high on one side ----
  S(B,78,7.5,-33.6,26,.5,4.6,0x4a5054,undefined,{b:.08});B.g.box(78,9.9,-34.6,25,4.2,2.4,0x59636a,MT,{b:.1}).box(78,10,-33.35,23.6,2.1,.1,0xffb060,GL(.55)).box(78,8.5,-31.4,26,.06,.08,0x8e7020,MT);for(let i=0;i<9;i++)B.g.box(67+i*2.75,10,-33.25,.18,2.3,.16,0x2a2e32,DK);for(let i=-6;i<=6;i++)B.g.box(78+i*2.1,8.05,-31.4,.06,.9,.06,0x8c8f8c,MT);for(const x of[67,78,89])B.g.box(x,6.4,-34.4,.7,2.4,1.6,0x3a4045,DK,{rx:.5,b:.06});
  // ---- cranes ----
  for(const x of[52,86,104])B.g.box(x,17.6,0,1.1,1.2,71,0x8e7020,MT,{b:.15}).box(x,16.9,0,.5,.3,71,0x2a2e32,DK);for(const z of[-10,10,-28,28])B.g.box(78,18.5,z,84,.5,.6,0x3a4045,MT,{b:.1});
  hang('container',52,11,8);hang('container',52,12.5,-9);hang('container',86,11.5,10,HP);hang('container',86,10.5,-11);hang('container',104,12,0);hang('walk',66,9.5,11);hang('walk',66,9.5,-11);hang('walk',98,9.6,10,HP);hang('walk',98,9.6,-10,HP);hang('ladle',74,12,0);hang('ladle',104,11,13);
  // ---- cover, and things to break ----
  K(43,12);K(43,12,3.3);K(43,-13);K(46,-13,1.1,HP);K(66,30.5,1.1,HP);K(100,-9,1.1,HP);K(100,8);K(100,8,3.3);K(39.5,-30);K(39.5,-30,3.3);K(39.5,30);K(65,-14.5);K(85,14);
  w.blocks(44,6,5,4,0);w.blocks(64,-5,4,4,1);w.blocks(83,7,5,4,0);w.blocks(97,-5,5,4,1);w.blocks(83.5,-9,4,4,1);w.blocks(65.5,8,4,4,1);w.blocks(104,3,5,4,1);
  one('rack',64.5,13);one('rack',84,-4);one('rack',112,12,-HP);one('coil',46,-8);one('coil',90,-7);one('coil',101,14);one('cryo',47,-5.5);one('cryo',86.5,9.5);one('grav',66,7);one('cell',45,18);one('cell',99,-15);one('ladle',40,20);
  for(const[x,z]of[[45,9],[45.8,9.5],[65.6,-10],[64,6],[82.8,10],[82,-5.5],[94,7],[95,-9],[95.8,-9.4],[103,-12],[41,7],[66,14.5],[88,-13]])b(x,z);for(const[x,z,n]of[[47.5,5.2,2],[46,12,2],[65,-12,1],[82.5,-13,2],[82,12,3],[86,-11,2],[93.5,10,2],[106,-7,2],[108,6,1],[41,-9,3],[63.8,10.5,1]])c(x,z,n);
  for(const[x,z]of[[46,-6],[66.5,5.2],[84,12.5],[90,5],[98,-12],[107,10],[44,8]])one('ammobox',x,z);
  // ---- light ----
  for(const[x,z]of PADS)w.lampAt(x,z,12.5,0xe6eeff,3.4,15);for(const x of[44,60,76,96])for(const s of[-1,1])w.lampAt(x,s*8,9,0xffe0bc,2.9,14);
  for(const z of[-24,-12,0,12,24])w.light(X1-1,z,20,0x3f8cff,2.6);for(const[x,z]of HATCH)w.light(x,z-Math.sign(z)*2,7,0xff6038,1.1);w.light(78,-30,12,0xffa850,1.2);
  for(const z of[-38,-20,0,20,38])w.light(X1+14,z,30,0xa8c0e8,2.4);for(const z of[-24,0,24])w.light(X1+3,z,18,0x4a90ff,3);
  w.shafts.push([X1-.5,X1-.5,-MOUTH,MOUTH,TOP+2,-22,0,0x3878d8]);
  // ---- the mouth itself ----
  const g=B.g;g.box(X1-.1,(TOP+22)/2,0,.9,22-TOP,MOUTH*2+1,0x59636a,MT,{b:.1}).box(X1-.75,TOP+.3,0,.7,.7,MOUTH*2+2,0x8e7020,MT,{b:.1}).box(X1-.9,TOP-.12,0,.3,.12,MOUTH*2,0x6ab8ff,GL(3.5)).box(X1-.5,.06,0,1.4,.1,MOUTH*2,0x8e7020,MT,{b:.03}).box(X1-1.25,.08,0,.12,.1,MOUTH*2,0x6ab8ff,GL(3));for(const s of[-1,1])g.box(X1-.9,TOP/2,s*(MOUTH+.7),1.6,TOP+1,1.5,0x4a5258,MT,{b:.15}).box(X1-1.2,TOP/2,s*(MOUTH-.1),.3,TOP,.12,0x6ab8ff,GL(3.5));
  w.field=field(w);w.hullOut=outside(w);
  w.drops=[[[48,16],[48,-16],[66,16],[66,-16],[83,18],[83,-18],[98,20],[98,-4],[112,8],[112,-8],[44,0]]];
  w.start={x:3,z:0,yaw:HP};w.entry=[[3,0]];w.stops=[{room:A,key:'cargo'},{room:B,key:'bay'}];
}

// a wall of blue light. field.hit(y,z) sends a ripple through it, field.k is how strong it is
function field(w){const u={t:{value:0},k:{value:1},h:{value:Array.from({length:4},()=>new THREE.Vector3(0,0,-99))}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(MOUTH*2,TOP).rotateY(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec3 p;uniform float t,k;uniform vec3 h[4];float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float hex(vec2 q){q*=vec2(1.,1.1547);vec2 a=mod(q,vec2(1.,2.))-vec2(.5,1.),b=mod(q+vec2(.5,1.),vec2(1.,2.))-vec2(.5,1.);vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return max(g.x,g.x*.5+g.y*.75);}
    void main(){vec2 q=p.zy;float e=smoothstep(.40,.5,hex(q*.9)),n=.5+.5*sin(q.y*1.7+sin(q.x*.7+t)*2.-t*2.2)*sin(q.x*.35-t*.6);float ed=exp(-min(q.y,min(${TOP}.-q.y,${MOUTH}.-abs(q.x)))*.55);
      float r=0.;for(int i=0;i<4;i++){float a=t-h[i].z,d=length(q-h[i].xy);r+=smoothstep(1.1,0.,abs(d-a*13.))*max(0.,1.-a*1.1)*step(0.,a);}
      float fl=k<.99?step(.35*(1.-k)+.1,H(vec2(floor(q.y*3.),floor(t*24.))))*k:1.;
      gl_FragColor=vec4((vec3(.05,.2,.6)*(.16+n*.16)+vec3(.12,.42,1.1)*e*(.1+n*.25+r*2.)+vec3(.15,.5,1.3)*ed*.8+vec3(.2,.6,1.4)*r*.6)*fl,1.);}`}));
  m.position.set(X1-.3,TOP/2,0);m.renderOrder=4;w.scene.add(m);let at=0;
  const F={mesh:m,k:1,hit(y,z){u.h.value[at=(at+1)%4].set(z,y,u.t.value);},t:'field',x:X1,y:TOP/2,z:0,h:[.2,TOP/2,MOUTH],alive:true,fixed:true,armor:0,def:{pts:0,h:[.2,TOP/2,MOUTH],hp:1e9,deb:0},hurt(){const p=w.game.shots;let b=null;for(const s of p)if(Math.abs(s.x-X1)<2)b=s;if(b)F.hit(b.y,b.z);}};
  F.c=w.solid(X1-.3,0,-MOUTH,X1+.2,22,MOUTH,{prop:F});w.anim.push((dt)=>{u.t.value+=dt;u.k.value=F.k;m.visible=F.k>.01;});F.open=()=>{w.remove(F.c);F.alive=false;};return F;}

// the hull seen from space: a grid of plates round the mouth, each its own piece so that it can come off
function outside(w){const G=new THREE.Group(),R=seeded(5),P=[];G.visible=false;
  const plate=(y0,y1,z0,z1,d=0)=>{const g=new Geo(.25),cy=(y0+y1)/2,cz=(z0+z1)/2,W=z1-z0,H=y1-y0,q=(x,y,z,a,b,c,col,m)=>g.add(new THREE.BoxGeometry(a,b,c),x,y-cy,z-cz,col,m);q(3+d,cy,cz,6,H-.5,W-.5,0x4a5056,MT);
    const n=Math.round(W*H/26);for(let i=0;i<n;i++){const a=1.5+R()*6,b=.8+R()*4,y=y0+b/2+.5+R()*Math.max(0,H-b-1),z=z0+a/2+.5+R()*Math.max(0,W-a-1),t=.3+R()*1.8;q(6+d+t/2,y,z,t,b,a,[0x5a6066,0x3c4247,0x6a6258,0x50555a][i%4],MT);if(R()<.3)q(6+d+t+.1,y,z,.3,b*.3,a*.5,0x2a2e32,DK);}
    for(let i=0;i<n/3;i++){const y=y0+1+R()*(H-2),z=z0+2+R()*(W-4);for(let k=0;k<4;k++)q(6.15+d,y,z+k*1.1,.3,.45,.7,R()<.8?0xffcf90:0xff7a50,GL(3.5));}
    const m=new THREE.Mesh(g.build(),w.mHull);m.position.set(X1+.4,cy,cz);m.userData.h=m.position.clone();G.add(m);P.push(m);return m;};
  const Y=[-46,-22,-.6,TOP+.6,34,60],Z=[-112,-72,-MOUTH-1.5,0,MOUTH+1.5,72,112];for(let j=0;j<Y.length-1;j++)for(let i=0;i<Z.length-1;i++){if(j===2&&(i===2||i===3))continue;plate(Y[j],Y[j+1],Z[i],Z[i+1],((i+j)%3)*.9-(i===0||i===5?3:0)-(j===0||j===4?2:0));}
  // lip and landing lights
  {const g=new Geo(.3);for(const s of[-1,1])g.box(5,TOP/2,s*(MOUTH+1.2),10,TOP+4,2,0x8e7020,MT,{b:.3}).box(10.2,TOP/2,s*(MOUTH+1.2),.3,TOP,.5,0x6ab8ff,GL(4));g.box(5,TOP+1.4,0,10,2,MOUTH*2+4,0x8e7020,MT,{b:.3}).box(6,-1.1,0,12,1.4,MOUTH*2+4,0x4a5056,MT,{b:.3}).box(10.2,TOP+1.4,0,.3,.5,MOUTH*2,0x6ab8ff,GL(4));for(let i=-4;i<=4;i++)g.box(12.1,-1,i*6.4,.3,.6,2.4,0xffa040,GL(5));const m=w.lip=new THREE.Mesh(g.build(),w.mHull);m.position.set(X1+.4,0,0);m.userData.h=m.position.clone();G.add(m);P.push(m);}
  // the scrap chute
  {const g=new Geo(.3).box(7.5,0,0,5,11,12,0x3c4247,MT,{b:.4}).box(10.1,0,0,.3,8,9,0x050606,DK).box(10.3,4.6,0,.3,.5,9,0xff7a30,GL(5)).box(10.3,-4.6,0,.3,.5,9,0xff7a30,GL(5));const m=new THREE.Mesh(g.build(),w.mHull);m.position.set(X1+.4,6,47);m.userData.h=m.position.clone();G.add(m);P.push(m);}
  w.scene.add(G);return{g:G,P};}

// your crate. Seen from inside most of the time: a dark box with a slit all the way round at eye height. The top half lifts
export function crate(w){const g=new THREE.Group(),lo=new Geo(.8),hi=new Geo(.8),I=[.3,.85,0],C=0x2a2622;const W=1.25,D=.9,y0=0,slit=1.3,t=.07;
  for(const s of[-1,1]){lo.box(s*W,slit/2,0,t,slit,D*2,C,I,{b:.01}).box(0,slit/2,s*D,W*2,slit,t,C,I,{b:.01});for(let i=-3;i<=3;i++)lo.box(i*.36,slit/2,s*(D+.05),.1,slit-.1,.05,0x6e4a2a,MT,{b:.01}).box(i*.36,slit/2,s*(D-.06),.07,slit-.06,.05,0x1a1816,I,{b:.01});for(let i=-2;i<=2;i++)lo.box(s*(W-.06),slit/2,i*.36,.05,slit-.06,.07,0x1a1816,I,{b:.01});lo.box(s*W,slit-.03,0,.14,.07,D*2+.1,0x4a3c2c,MT,{b:.015}).box(0,slit-.03,s*D,W*2,.07,.14,0x4a3c2c,MT,{b:.015});for(const a of[-1,1])lo.box(s*W,slit/2,a*D,.16,slit,.16,0x3a3f44,DK,{b:.02});}
  lo.box(0,.04,0,W*2,.08,D*2,C,I);
  // junk round your feet, and somebody's arm
  const R=seeded(9);for(let i=0;i<16;i++)lo.box((R()-.5)*2,.12+R()*.5,(R()-.5)*1.4,.15+R()*.5,.08+R()*.14,.1+R()*.3,[0x5a4a3a,0x3a4045,0x6a3a24,0x50565c][i%4],MT,{rx:R()*3,ry:R()*3,b:.02});for(let i=0;i<4;i++)lo.ring((R()-.5)*1.6,.5+R()*.2,(R()-.5)*1.2,.12+R()*.1,.03,0x8a8f94,CH,{rx:R()*3,ry:R()*3,s:12});
  const top=slit+.17,h=2.15-top;for(const s of[-1,1]){hi.box(s*W,top+h/2,0,t,h,D*2,C,I,{b:.01}).box(0,top+h/2,s*D,W*2,h,t,C,I,{b:.01}).box(s*W,top+.03,0,.14,.07,D*2+.1,0x4a3c2c,MT,{b:.015}).box(0,top+.03,s*D,W*2,.07,.14,0x4a3c2c,MT,{b:.015});for(let i=-3;i<=3;i++)hi.box(i*.36,top+h/2,s*(D+.05),.1,h-.1,.05,0x6e4a2a,MT,{b:.01});}
  hi.box(0,2.15,0,W*2+.1,.09,D*2+.1,C,I,{b:.02}).box(0,2.22,0,2,.05,.14,0x6e4a2a,MT).box(0,2.08,0,W*2,.06,.12,0x1a1816,I);
  const a=new THREE.Mesh(lo.build(),w.mHull),b=new THREE.Mesh(hi.build(),w.mHull);g.add(a,b);g.lid=b;g.position.set(0,BELT,0);w.scene.add(g);return g;}

// a flat fan of light, used by the scanner and the searchlights
export function beam(w,col,geo){const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(col)},k:{value:0},b:{value:-99}},vertexShader:'varying vec2 v;varying vec3 p;void main(){v=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 v;varying vec3 p;uniform vec3 c;uniform float k,b;void main(){if(abs(p.x-b)<1.22&&abs(p.z)<.88)discard;/* not inside your crate */gl_FragColor=vec4(c*k*(.25+v.y*v.y)*smoothstep(0.,.06,v.x)*smoothstep(1.,.94,v.x),1.);}'}));m.renderOrder=6;m.visible=false;w.scene.add(m);return m;}
