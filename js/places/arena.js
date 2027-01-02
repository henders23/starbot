// The gladiator arena: an eight-sided pit under an open roof, with ten thousand robots round it.
// build(w) makes the level and returns the machinery that the mission works: gates, blades, lava, lights, screens, the crowd,
// the claw that brings the prisoner in, and the owner's box. The rules of the mission are in js/missions/gladiator.js.
// The crowd: new Crowd(w, seats, near) draws any number of robots that cheer on the graphics card alone. Other missions can use it.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {U} from '../gfx.js';
import {THEME} from '../world.js';
import {P} from '../fx.js';
import {clamp,damp,rnd,pick,seeded,smooth} from '../util.js';
import {wake} from './join.js';
const HP=Math.PI/2,TAU=Math.PI*2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],RB=[.05,.85,0],AU=[1,.28,0],GL=g=>[0,.5,g],BK=0x1d2022,GR=0x6a7074,RU=0x6b3a24,GOLD=0xc98a2a;
export const A=22,WALL=5.4;               // half width of the pit, height of its wall
const T8=Math.tan(Math.PI/8);              // an eight-sided ring at distance R has sides 2*R*T8 long
THEME.arena={wall:0x5a5148,dark:0x24211f,acc:0xffa050,trim:0x7a5a20,floor:0xa88a68,shell(){}};
// is this spot on the pit floor, at least m from the wall?
export const inPit=(x,z,m=0)=>Math.max(Math.abs(x),Math.abs(z))<A-m&&Math.abs(x)+Math.abs(z)<(A-m)*Math.SQRT2;
// the four corners of the lava channel, each bent like an L, with bridges 6 m wide between them
export const MOAT=[];for(const i of[-1,1])for(const j of[-1,1])MOAT.push([Math.min(i*3,i*11.5),Math.min(j*8,j*11.5),Math.max(i*3,i*11.5),Math.max(j*8,j*11.5)],[Math.min(i*8,i*11.5),Math.min(j*3,j*8),Math.max(i*8,i*11.5),Math.max(j*3,j*8)]);
const inMoat=(x,z,m=0)=>MOAT.some(q=>x>q[0]-m&&x<q[2]+m&&z>q[1]-m&&z<q[3]+m);

// ---------- the crowd ----------
const LIT=`uniform float t,hype,wave,bright;uniform vec3 key,glow;uniform vec3 spot[2];
  float hs(float n){return fract(sin(n*91.7)*43758.5);}`;
const MOVE=`float a0=atan(iP.z,iP.x),dw=abs(mod(a0-wave+9.42478,6.28319)-3.14159),wv=smoothstep(.5,0.,dw)*step(-50.,wave);float h=clamp(hype*(.55+.9*iR.x)+wv,0.,1.);
  float up=smoothstep(.25,.6,h*(.6+.6*sin(t*(1.1+iR.x)+iR.x*40.)+.25)+wv);float jump=max(0.,sin(t*(5.+3.*iR.y)+iR.x*40.))*h*.42+wv*.3;`;
const SHADE=`float fl=step(.9988-hype*.0025,hs(floor(t*9.+iR.x*77.)+iR.y*311.));vFlash=fl;
  float sp=0.;for(int i=0;i<2;i++)sp+=smoothstep(7.5,1.,distance(iP.xz,spot[i].xy))*spot[i].z;vLight=key*(.55+.45*iR.y)+glow*(.35+h*.9)+vec3(1.5,1.35,1.1)*sp;`;
let CARD=null;
// flat pictures of robots for the far rows: four kinds, arms down and arms up. Red is shade, green is eye light
function cards(){if(CARD)return CARD;const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  for(let k=0;k<4;k++)for(let u=0;u<2;u++){x.save();x.translate(k*128+64,u*128+124);const s=v=>`rgb(${v},0,0)`,b=(X,Y,W,H,v,r=5)=>{x.fillStyle=s(v);x.beginPath();x.roundRect(X-W/2,-Y-H/2,W,H,r);x.fill();};
    b(-11,20,13,42,80);b(11,20,13,42,70);b(0,57,[40,34,44,38][k],[40,34,38,44][k],150);b(0,66,24,14,200);for(const q of[-1,1]){x.save();x.translate(q*24,-70);x.rotate(u?q*(.25+k*.12):q*-.12);x.fillStyle=s(q>0?130:165);x.beginPath();if(u)x.roundRect(-5,-44,11,46,5);else x.roundRect(-5,-4,11,42,5);x.fill();x.restore();}
    b(0,90,[22,26,18,28][k],[22,17,26,19][k],175,k===1?8:4);if(k===2)b(0,108,4,12,120);if(k===3)for(const q of[-1,1])b(q*12,102,5,14,150);x.fillStyle='rgb(40,255,0)';if(k===1)x.fillRect(-9,-94,18,5);else if(k===2){x.beginPath();x.arc(0,-92,5,0,TAU);x.fill();}else{x.fillRect(-8,-95,6,5);x.fillRect(2,-95,6,5);}x.restore();}
  CARD=new THREE.CanvasTexture(c);CARD.anisotropy=4;return CARD;}
let FIG=null;
function figure(){if(FIG)return FIG;const g=new Geo(1);// metalness holds "this is an arm", glow holds "this is an eye"
  const B=(x,y,z,w,h,d,s,a=0)=>{const q=new THREE.BoxGeometry(w,h,d),c=new THREE.Color().setRGB(s,s,s);g.add(q,x,y,z,c,[a,0,0]);};
  B(0,1.02,0,.52,.5,.32,.75);B(0,1.12,.17,.26,.2,.06,1);B(0,1.42,0,.27,.25,.28,.9);B(0,.72,0,.34,.16,.26,.45);for(const q of[-1,1]){B(q*.35,1.48,.02,.13,.62,.15,.75,1);B(q*.33,1.2,0,.18,.18,.22,.6);B(q*.14,.34,0,.17,.68,.2,.45);}
  g.add(new THREE.BoxGeometry(.2,.055,.03),0,1.45,.145,0xffffff,[0,0,1]);return FIG=g.build();}
export class Crowd{
  // seats: [x,y,z,yaw,colour,near?]. Seats marked near are solid figures, the rest are flat pictures
  constructor(w,seats){this.u={t:{value:0},hype:{value:.15},wave:{value:-99},bright:{value:1},key:{value:new THREE.Vector3(.5,.42,.34)},glow:{value:new THREE.Vector3(.3,.12,.04)},spot:{value:[new THREE.Vector3(),new THREE.Vector3()]},map:{value:cards()},uFog:U.uFog};this.n=seats.length;this.h=.15;this.base=.14;this.seats=seats;
    const V=near=>`attribute vec4 iP;attribute vec3 iC;attribute vec2 iR;${near?'attribute vec3 aMat;':''}varying vec3 vCol,vLight;varying float vFlash,vD;${near?'varying float vEye;varying vec3 vN;':'varying vec2 vU;'}${LIT}
      void main(){${MOVE}${SHADE}vCol=iC;float cs=cos(iP.w),sn=sin(iP.w);vec3 p=position;${near?`if(aMat.x>.5)p.y=mix(2.36-p.y,p.y,up);vEye=aMat.z;vN=vec3(cs*normal.x+sn*normal.z,normal.y,cs*normal.z-sn*normal.x);vCol*=color.r;p.x+=p.y*sin(t*1.7+iR.x*30.)*.05*(.3+h);`:`vU=vec2((uv.x+floor(iR.x*3.999))*.25,uv.y*.5+(up>.5?0.:.5));`}
      p=vec3(cs*p.x+sn*p.z,p.y+jump,cs*p.z-sn*p.x)+iP.xyz;vec4 m=viewMatrix*vec4(p,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`;
    const F=near=>`uniform float bright;uniform vec4 uFog;varying vec3 vCol,vLight;varying float vFlash,vD;${near?'varying float vEye;varying vec3 vN;':'varying vec2 vU;uniform sampler2D map;'}
      void main(){${near?`vec3 n=normalize(vN);float s=.35+.65*max(0.,n.y*.75+.3)+.25*max(0.,-n.y);vec3 c=vCol*s*vLight*bright;c+=vEye*(vec3(3.2,1.2,.25)+vFlash*vec3(40.));`:`vec4 q=texture2D(map,vU);if(q.a<.5)discard;vec3 c=vCol*q.r*1.05*vLight*bright;c+=step(.6,q.g)*(vec3(2.6,1.,.2)+vFlash*vec3(40.));`}
      c=mix(c,uFog.rgb*2.2,1.-exp(-vD*uFog.w*.55));gl_FragColor=vec4(c,1.);}`;
    const mk=near=>new THREE.ShaderMaterial({uniforms:this.u,vertexColors:near,vertexShader:V(near),fragmentShader:F(near)}),M=[mk(false),mk(true)],quad=new THREE.PlaneGeometry(1.14,1.14).translate(0,.57*1.18,0),R=seeded(77),C=new THREE.Color();
    // cut into eight slices so that those behind the camera cost nothing
    for(const near of[0,1])for(let k=0;k<8;k++){const L=seats.filter(s=>!!s[5]===!!near&&(Math.round(Math.atan2(s[2],s[0])/TAU*8)+8)%8===k);if(!L.length)continue;const src=near?figure():quad,g=new THREE.InstancedBufferGeometry();g.index=src.index;for(const a of near?['position','normal','color','aMat']:['position','uv'])g.setAttribute(a,src.attributes[a]);
      const p=new Float32Array(L.length*4),c=new Float32Array(L.length*3),r=new Float32Array(L.length*2),b=new THREE.Box3(),v=new THREE.Vector3();L.forEach((s,i)=>{p.set([s[0],s[1],s[2],s[3]],i*4);C.set(s[4]);const q=.6+R()*.8;c.set([C.r*q,C.g*q,C.b*q],i*3);r.set([R(),R()],i*2);b.expandByPoint(v.set(s[0],s[1],s[2]));});
      g.setAttribute('iP',new THREE.InstancedBufferAttribute(p,4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(c,3));g.setAttribute('iR',new THREE.InstancedBufferAttribute(r,2));g.instanceCount=L.length;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=2.5;const m=new THREE.Mesh(g,M[near]);w.scene.add(m);}
    w.anim.push((dt,t)=>this.update(dt,t));}
  cheer(k=.6){this.h=Math.min(1,Math.max(this.h,this.h*.5+k));}
  ripple(){if(this.w0===undefined)this.w0=0;}
  update(dt,t){const u=this.u;u.t.value=t%3600;this.h=Math.max(this.base,this.h-dt*.16);u.hype.value=damp(u.hype.value,this.h,5,dt);if(this.w0!==undefined){this.w0+=dt*2.1;u.wave.value=(this.w0%TAU)-Math.PI;if(this.w0>TAU*1.5){this.w0=undefined;u.wave.value=-99;}}}
}

// ---------- the level ----------
export function build(w){const q=w.gfx.q,lite=w.gfx.qn==='low',hi=w.gfx.qn==='high',R=seeded(42);
  w.size(-56,-56,112,112);wake(w);const r=w.room('The Pit',-56,-56,112,112,42,'arena');w.begin();r.mat=w.mats.sand;r.f.uv=.19;const g=r.g,a={w,r,on:{}};
  // one side of an eight-sided ring: draw with x along the side and z pointing out from the centre
  const side=(i,f)=>{g.base=new THREE.Matrix4().makeRotationY(i*Math.PI/4);f(i);g.base=null;},ring=f=>{for(let i=0;i<8;i++)side(i,f);};
  // gates: south 0, east 2, north 4, west 6. The north one is for the champion
  const GATE={0:[3,4.6,8],2:[3,4.6,8],4:[4.4,7.9,9.5],6:[3,4.6,8]};
  // ---- what things bump into ----
  const B=(x0,z0,x1,z1,y0=0,y1=WALL)=>w.solid(x0,y0,z0,x1,y1,z1,{wall:1});
  for(const s of[-1,1]){const X=(a,b,c,d,y0,y1)=>s>0?B(a,c,b,d,y0,y1):B(-b,c,-a,d,y0,y1),Z=(a,b,c,d,y0,y1)=>s>0?B(a,c,b,d,y0,y1):B(a,-d,b,-c,y0,y1);
    X(A,56,-22,-3);X(A,56,3,22);X(A+8,56,-3,3);X(A,A+8,-3,3,4.6,WALL);const gw=s>0?3:4.4,gd=s>0?8:9.5,gh=s>0?4.6:WALL;Z(-22,-gw,A,56);Z(gw,22,A,56);Z(-gw,gw,A+gd,56);if(s>0)Z(-gw,gw,A,A+gd,gh,WALL);
    for(const c of[-1,1])for(let i=0;i<13;i++){const x=9+i,z=A*Math.SQRT2-x-.5;B(Math.min(c*x,c*(x+1)),s>0?z:-A-2,Math.max(c*x,c*(x+1)),s>0?A+2:-z);}}
  // ---- the floor, with the channels left open ----
  {const C=[-32,-11.5,-8,-3,3,8,11.5,32];for(let j=0;j<7;j++)for(let i=0;i<7;i++){const x=(C[i]+C[i+1])/2,z=(C[j]+C[j+1])/2;if(!inMoat(x,z))r.f.add(new THREE.PlaneGeometry(C[i+1]-C[i],C[j+1]-C[j]),x,0,z,0xa88a68,[0,.95,0],-HP);}}
  for(const[x0,z0,x1,z1]of MOAT){const x=(x0+x1)/2,z=(z0+z1)/2;for(const s of[-1,1])g.box(x,-.9,s>0?z1:z0,x1-x0+.3,1.8,.22,0x2c2420,MT,{b:.02}).box(s>0?x1:x0,-.9,z,.22,1.8,z1-z0+.3,0x2c2420,MT,{b:.02});}
  for(const i of[-1,1])for(const j of[-1,1]){const L=[[3,8,8,8],[3,11.5,11.5,11.5],[3,8,3,11.5],[8,3,8,8],[11.5,3,11.5,11.5],[8,3,11.5,3]];for(const[x0,z0,x1,z1]of L)g.box(i*(x0+x1)/2,.02,j*(z0+z1)/2,Math.abs(x1-x0)+.3,.07,Math.abs(z1-z0)+.3,0x7a5a20,MT,{b:.02});}
  // the disc in the middle
  g.cyl(0,.012,0,2.7,2.7,.05,0x3a332e,DK,{s:40}).ring(0,.03,0,2.55,.07,0x96743c,CH,{rx:HP,s:44}).ring(0,.03,0,1.5,.05,0x7a2c1c,MT,{rx:HP,s:36});for(let i=0;i<8;i++)g.box(Math.sin(i*TAU/8)*2,.035,Math.cos(i*TAU/8)*2,.16,.03,.9,0x7a2c1c,MT,{ry:i*TAU/8,b:.01});
  // ---- the pit wall ----
  const paint=[0x5f5851,0x54463a,0x6b4a34,0x4a4d4c,0x60392a];
  ring(i=>{const L=2*A*T8,G=GATE[i],n=6,pw=L/n;for(let k=0;k<n;k++){const x=-L/2+(k+.5)*pw;if(G&&Math.abs(x)<G[0]+.1)continue;const c=paint[R()*5|0];g.box(x,WALL/2,A+.35,pw,WALL,.5,0x2a2623,DK,{b:.03}).box(x,1.35,A+.06,pw-.22,2.3,.16,c,MT,{b:.05}).box(x,3.45,A+.08,pw-.22,1.5,.14,paint[R()*5|0],MT,{b:.05});
        for(const s of[-1,1])for(const y of[.4,2.3,2.85,4.05])g.cyl(x+s*(pw/2-.26),y,A-.04,.05,.05,.05,0x8d9094,CH,{rx:HP,s:6});if(R()<.5)for(let j=0;j<4;j++)g.box(x-.6+j*.34+R()*.1,1.3+R()*.5,A-.03,.05,1.2+R()*.5,.02,0x15110f,RB,{rz:.35,b:.005});
        if(R()<.45)g.cyl(x,1.5,A-.28,.05,.09,.75,0x8d9094,CH,{rx:-HP,s:6}).cyl(x+.5,2.1,A-.28,.02,.09,.75,0x8d9094,CH,{rx:-HP,s:6}).cyl(x-.5,.9,A-.28,.02,.09,.75,0x8d9094,CH,{rx:-HP,s:6});}
    // posts, the lit rail and the spikes along the top
    for(let k=0;k<=n;k++){const x=-L/2+k*pw;if(G&&Math.abs(x)<G[0]-.1)continue;g.box(x,WALL/2+.2,A+.02,.46,WALL+.5,.5,0x3a3430,DK,{b:.07}).box(x,.5,A-.1,.7,1,.6,0x2a2623,DK,{b:.08});}
    const span=(x0,x1)=>{const c=(x0+x1)/2,l=x1-x0;g.box(c,4.62,A-.02,l,.1,.1,0xff7a28,GL(3.4)).box(c,4.86,A+.1,l,.34,.5,0x7a5a20,MT,{b:.05}).box(c,WALL+.02,A+.4,l,.2,1.1,0x3a3430,DK,{b:.04});for(let x=x0+.5;x<x1;x+=lite?1.5:.75)g.cyl(x,WALL+.42,A-.08,0,.07,.8,0x9aa0a4,CH,{rx:-.5,s:5});};
    if(G&&i!==4){span(-L/2,-G[0]);span(G[0],L/2);g.box(0,WALL-.35,A+.15,G[0]*2+.4,.9,.8,0x54463a,MT,{b:.06}).box(0,4.62,A-.28,G[0]*2,.1,.1,0xff3a18,GL(4));}else if(G){span(-L/2,-G[0]-.9);span(G[0]+.9,L/2);}else span(-L/2,L/2);
    if(!G)return;const[h,H,D]=G;// the tunnel
    for(const s of[-1,1]){g.box(s*(h+.16),H/2,A+D/2,.34,H,D,0x3a3430,MT,{b:.04}).box(s*(h+.1),H/2,A-.06,.8,H,.9,0x4a3a30,MT,{b:.1});for(let k=1;k<4;k++)g.box(s*(h-.06),1.6,A+k*D/4,.1,.12,D/8,0xff4a20,GL(2.2));}g.box(0,H+.12,A+D/2,h*2+.6,.3,D,0x24211f,DK,{b:.04}).box(0,H/2,A+D,h*2+.6,H,.3,0x1a1816,DK,{b:.04});
    if(i===4){// the champion's gate: a great iron skull, teeth and all
      for(const s of[-1,1])g.box(s*(h+.7),H/2+.5,A+.1,1.5,H+1.4,1.5,0x3a2c26,MT,{b:.18}).cyl(s*(h+.7),H+2.3,A-.1,.02,.5,2.6,0x9aa0a4,CH,{rz:-s*.35,s:8}).box(s*(h+.7),2.2,A-.68,.5,3,.1,0xff3a18,GL(1.6),{b:.02});
      g.box(0,H+.75,A-.05,h*2+1.6,1.7,1.7,0x3a2c26,MT,{b:.2}).box(0,H+1.9,A+.1,6,1.1,1.5,0x4a3a30,MT,{b:.2});for(const s of[-1,1])g.box(s*1.9,H+.95,A-.95,1.5,.62,.1,0xff2a10,GL(5),{rz:s*.28,b:.02}).box(s*1.9,H+1.5,A-.95,2.1,.3,.3,0x2a201c,MT,{rz:s*.28,b:.05});for(let k=0;k<7;k++)g.cyl(-3.6+k*1.2,H-.35,A-.55,.28,.02,.95,0xb8a888,MT,{s:6});}});
  // ---- the stands: two decks, with a lit band between them ----
  const seats=[],FAN=[0x8a2a1c,0x8a2a1c,0xa06a1c,0x3c5a66,0x6a6d70,0x7c2f4a,0x4a6a34,0x8a2a1c],LOW=8,UP=10,lowR=k=>24.6+k*1.75,lowY=k=>WALL+.2+k*1.05,upR=k=>41+k*1.5,upY=k=>18.6+k*1.3;
  ring(i=>{for(let k=0;k<LOW+UP;k++){const up=k>=LOW,j=up?k-LOW:k,D=up?1.5:1.75,rr=up?upR(j):lowR(j),y=up?upY(j):lowY(j),L=2*(rr+D/2)*T8,h=up?1.3:1.05;g.box(0,y-h/2,rr+.1,L,h,D+.2,k%2?0x342e2a:0x3e3731,MT,{b:.03});
      if(i%2===0||!lite)g.box(0,y+.02,rr-D/2+.06,L,.05,.07,0x7a5a20,MT,{b:.01});
      const sp=.66,n=Math.floor((L-1)/sp),c=Math.cos(i*Math.PI/4),t=Math.sin(i*Math.PI/4);for(const back of[0,1])for(let s=0;s<n;s++){if(s%16===15)continue;const x=(s-(n-1)/2+back*.5)*sp+(R()-.5)*.14,sec=Math.floor((s/n)*3),z=rr+(back?D*.3:-D*.2)+(R()-.5)*.16;if(i===4&&Math.abs(x)<8.5&&!up)continue;
        seats.push([x*c+z*t,y,z*c-x*t,i*Math.PI/4+Math.PI+(R()-.5)*.3,R()<.72?FAN[(i*3+sec*5+(up?2:0))%8]:pick([0x6a6d70,0x5a4a3c,0x8d9094]),!up&&(hi?j<5:j<(lite?1:3)&&!back)]);}}
    // aisles, barriers, and the wall between the decks
    for(const s of[-1,1]){const x=s*6;for(let k=0;k<LOW;k++)g.box(x,lowY(k)+.45,lowR(k)-.7,.07,.9,.07,GR,CH,{b:.01});}
    const F=39.2,L=2*F*T8;g.box(0,15.8,F+.3,L+.4,5.6,.8,0x2e2926,MT,{b:.05}).box(0,13.6,F-.25,L,.16,.3,0xffa050,GL(1.6)).box(0,18.2,F-.15,L,.4,.9,0x4a3a30,MT,{b:.06});for(let k=0;k<9;k++)g.box(-L/2+(k+.5)*L/9,15.8,F-.16,.4,4.6,.3,0x4a3a30,MT,{b:.06});
    for(let k=0;k<12;k++)g.box(-L/2+(k+.5)*L/12,19,F+.2,.06,1,.06,GR,CH,{b:.01});g.box(0,19.5,F+.2,L,.07,.07,GR,CH,{b:.01});
    // the outer wall and the roof over the stands
    const O=56.6,K=2*O*T8;g.box(0,36,O,K,12,1,0x26221f,MT,{b:.1});for(let k=0;k<7;k++){const x=-K/2+(k+.5)*K/7;g.box(x,36,O-.7,1,12,.8,0x3a3430,DK,{b:.1}).box(x+K/14,36.5,O-.55,.3,7,.1,k%2?0xff5a20:0xffa050,GL(1.3));}
    for(const[y,rr,d]of[[42,51,12],[41.4,41,9]])g.box(0,y,rr,2*(rr+d/2)*T8,.5,d,0x2c2825,MT,{b:.05});for(let k=0;k<5;k++){const x=(k-2)*6.6;g.box(x,40.8,47,.4,1,21,0x4a4038,DK,{b:.05});}
    g.box(0,40.9,36.4,2*36.4*T8,1.6,.7,0x54463a,MT,{b:.1}).box(0,40.3,36,2*35.4*T8,.14,.2,0xff7a28,GL(3));
    // floodlights
    for(let k=0;k<6;k++){const x=(k-2.5)*4.4;g.box(x,39.6,36.6,2.6,1.1,.6,BK,DK,{rx:.55,b:.06});for(let j=0;j<3;j++)g.cyl(x-.8+j*.8,39.42,36.28,.32,.32,.08,0xfff0d8,GL(9),{rx:HP+.55,s:12});}});
  // girders across the opening hold the scoreboard
  for(const ax of[0,1])for(const s of[-1,1])for(const y of[40.4,42]){g.box(ax?s*1.6:0,y,ax?0:s*1.6,ax?.34:74,.34,ax?74:.34,0x4a4038,DK,{b:.05});if(y<41)for(let k=-17;k<18;k++)if(Math.abs(k)>0)g.box(ax?s*1.6:k*2.1,41.2,ax?k*2.1:s*1.6,ax?.14:2.5,.14,ax?2.5:.14,GR,DK,{[ax?'rx':'rz']:(k%2?1:-1)*.68,b:.02});}
  for(const x of[-1,1])for(const z of[-1,1])g.cyl(x*3.4,32.6,z*3.4,.07,.07,16,BK,DK,{s:6});
  // banners on the outer wall
  const bn=new Geo(1);for(let i=0;i<8;i++){bn.base=new THREE.Matrix4().makeRotationY(i*Math.PI/4);for(const s of[-1,1])bn.box(s*13.2,34.4,55.2,4.4,9.5,.08,i%2?0x7a1c10:0x2a2420,[0,.9,0],{b:.01}).box(s*13.2,35.6,55.12,2.3,2.3,.06,GOLD,AU,{rz:Math.PI/4,b:.01}).box(s*13.2,35.6,55.06,1.2,1.2,.06,0x1e1a18,[0,.9,0],{rz:Math.PI/4,b:.01});bn.base=null;}
  w.scene.add(new THREE.Mesh(bn.build(),w.mHull));
  // ---- light ----
  const L=(x,z,rr,c,I)=>w.light(x,z,rr,c,I);a.pitL=[L(0,0,20,0xffe2c0,3.4),...[0,1,2,3].map(i=>L(Math.sin(i*HP+Math.PI/4)*14,Math.cos(i*HP+Math.PI/4)*14,15,0xffe8d0,2.3))];
  for(let i=0;i<8;i++){const c=Math.cos(i*Math.PI/4),s=Math.sin(i*Math.PI/4);L(s*20,c*20,8,0xff8a40,1.5);if(!(i%2))L(s*27,c*27,7,0xff3a18,i===4?2.6:1.6);for(const[R2,I]of[[31,1.1],[47,1]])for(const t of[-.2,.2])L(Math.sin(i*Math.PI/4+t)*R2,Math.cos(i*Math.PI/4+t)*R2,14,i%2?0xffa868:0xff8a50,I);}
  w.look={amb:new THREE.Vector3(.13,.12,.125),fog:new THREE.Vector4(.05,.032,.022,.0075),sun:[7,26,5],sunC:0xfff0dc,sunI:3.1};
  w.ready=G=>{const s=G.skyG,pl=s.children[1],was=pl.position.clone();s.visible=s.ships.visible=true;pl.position.set(-110,300,190);w.off=[...(w.off||[]),()=>pl.position.copy(was)];};
  // ---- grates over the lava ----
  {const k=new Geo(.6);for(const[x0,z0,x1,z1]of MOAT){const x=(x0+x1)/2,z=(z0+z1)/2,wd=x1-x0,d=z1-z0,long=wd>d;for(const s of[-1,1])k.box(x,-.06,z+s*(d/2-.1),wd,.14,.2,0x4a4440,DK,{b:.02}).box(x+s*(wd/2-.1),-.06,z,.2,.14,d,0x4a4440,DK,{b:.02});const n=Math.floor((long?wd:d)/.44);for(let i=1;i<n;i++){const o=-(long?wd:d)/2+i*(long?wd:d)/n;long?k.box(x+o,-.05,z,.2,.1,d-.2,0x5c544e,DK,{b:.02}):k.box(x,-.05,z+o,wd-.2,.1,.2,0x5c544e,DK,{b:.02});}long?k.box(x,-.11,z,wd,.1,.16,0x3a3430,DK,{b:.01}):k.box(x,-.11,z,.16,.1,d,0x3a3430,DK,{b:.01});}
    a.grate=new THREE.Mesh(k.build(),w.mHull);a.grate.receiveShadow=true;w.scene.add(a.grate);
    const p=[],id=[];for(const[x0,z0,x1,z1]of MOAT){const o=p.length/3;p.push(x0,0,z0,x1,0,z0,x1,0,z1,x0,0,z1);id.push(o,o+2,o+1,o,o+3,o+2);}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));lg.setIndex(id);
    a.lavaM=new THREE.Mesh(lg,new THREE.ShaderMaterial({uniforms:{t:{value:0},k:{value:.2}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:'varying vec3 p;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=p.xz;float a=n(q*.7+vec2(t*.2,t*.13)),b=n(q*1.9-vec2(t*.3,a*2.)),d=n(q*5.+vec2(a*3.,t*.5));float r=a*.5+b*.35+d*.15;float c=smoothstep(.5,.08,abs(r-.5)*2.6);gl_FragColor=vec4((mix(vec3(.16,.012,.0),vec3(7.,2.1,.3),c*c)+vec3(1.6,.3,.03)*a)*k,1.);}'}));a.lavaM.position.y=-1;w.scene.add(a.lavaM);}
  // ---- blades ----
  {const rad=1.45,bg=new Geo(.9).cyl(0,0,0,rad*.88,rad*.88,.09,0xa8adb0,CH,{rx:HP,s:40}).cyl(0,0,0,.4,.4,.22,0x7a2c1c,MT,{rx:HP,s:16}).ring(0,0,0,rad*.55,.05,0x7a2c1c,MT,{s:30});for(let i=0;i<20;i++){const t=i*TAU/20;bg.add(new THREE.BoxGeometry(.26,.36,.09),Math.cos(t)*rad*.92,Math.sin(t)*rad*.92,0,0xd0d5d8,CH,0,0,t+.5);}const geo=bg.build();a.saws=[];
    for(const[x,z,ax,l,t]of[[-5.4,0,0,9,0],[5.4,0,0,9,3.5],[0,-16.6,1,12,1.7],[0,16.6,1,12,5.2],[-16.6,0,0,12,5.2],[16.6,0,0,12,1.7]]){const W2=ax?l+2.8:.4,D2=ax?.4:l+2.8;r.f.box(x,.004,z,W2,.02,D2,0x0a0a0a,RB,{b:.001});for(const s of[-1,1])g.box(x+(ax?0:s*.3),.012,z+(ax?s*.3:0),ax?W2+.3:.2,.05,ax?.2:D2+.3,0x8a6a1c,MT,{b:.01});
      const m=new THREE.Mesh(geo,w.mHull);m.castShadow=true;m.rotation.order='YXZ';m.rotation.y=ax?0:HP;m.visible=false;w.scene.add(m);a.saws.push({x,z,ax,L:l,m,r:rad,ph:x+z,t,k:0});}}
  // ---- gates ----
  a.gates=[0,2,4,6].map(i=>{const[h,H,D]=GATE[i],s=Math.round(Math.sin(i*Math.PI/4)),c=Math.round(Math.cos(i*Math.PI/4)),k=new Geo(.6);for(let n=0,N=Math.round(h*2/.5);n<=N;n++){const x=-h+n*h*2/N;k.box(x,H/2+.1,0,.13,H-.2,.13,0x4a4440,DK,{b:.02}).cyl(x,.14,0,.07,0,.3,0x8d9094,CH,{s:5});}for(let y=.6;y<H;y+=.9)k.box(0,y,0,h*2,.13,.18,0x5c4a3c,DK,{b:.02});
    const m=new THREE.Mesh(k.build(),w.mHull);m.castShadow=m.receiveShadow=true;m.rotation.y=i*Math.PI/4;w.scene.add(m);const x=s*(A+.9),z=c*(A+.9),q={i,x,z,sx:s,sz:c,h,H,D,m,k:0,open:false,hold:0,rate:1};q.in={x:s*(A+D-2.6),z:c*(A+D-2.6)};q.out={x:s*(A-3),z:c*(A-3)};const e=s?[x-.15,z-h,x+.15,z+h]:[x-h,z-.15,x+h,z+.15];q.c=w.solid(e[0],0,e[1],e[2],H,e[3],{wall:1});return q;});
  // ---- the crowd ----
  while(seats.length>1e4){const k=R()*seats.length|0;seats[k]=seats[seats.length-1];seats.pop();} // ten thousand, exactly
  a.crowd=new Crowd(w,seats);a.seats=seats.filter(s=>s[1]<WALL+4);
  // ---- lights that swing ----
  {const cg=new THREE.CylinderGeometry(.12,1,1,18,1,true).translate(0,-.5,0),n=lite?3:6;a.beams=[];for(let i=0;i<n;i++){const t=(i+.5)/n*TAU,m=new THREE.Mesh(cg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Vector3(1,.86,.62)},k:{value:1}},vertexShader:'varying float h;varying vec3 n,e;void main(){h=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;n=mat3(modelViewMatrix)*vec3(normal.x,0.,normal.z);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 c;uniform float k;varying float h;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*k*pow(f,2.)*(.05+.5*h*h)*.6*smoothstep(0.,.1,h)*smoothstep(1.,6.,length(e)),1.);}'}));m.renderOrder=6;m.frustumCulled=false;w.scene.add(m);
      const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:THREE.AdditiveBlending,uniforms:m.material.uniforms,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float k;varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(c*k*smoothstep(1.,.75,r)*(.1+.1*r),1.);}'}));o.renderOrder=3;w.scene.add(o);
      a.beams.push({m,o,x:Math.sin(t)*35,y:39,z:Math.cos(t)*35,tx:0,ty:0,tz:0,R:2.4,ph:t,to:null,crowd:i%3===2});}}
  // ---- screens: a cube over the pit and a ribbon round the stands ----
  a.board=board(w,lite);a.ribbon=ribbon(w);a.claw=claw(w);a.box=ownerBox(w);
  w.start={x:0,z:9,yaw:Math.PI};Object.defineProperties(a,Object.getOwnPropertyDescriptors(works(a)));w.anim.push((dt,t)=>a.update(dt,t));w.arena=a;return a;}

// ---------- screens ----------
const SCREEN='uniform sampler2D map;uniform float t,off;varying vec2 v;void main(){vec2 q=vec2(v.x+off,v.y);vec3 c=texture2D(map,q).rgb;vec2 g=abs(fract(v*px)-.5);float d=smoothstep(.5,.28,max(g.x,g.y));float l=dot(c,vec3(.4,.4,.2));gl_FragColor=vec4((c*c*3.4+vec3(.012,.008,.005))*mix(.45,1.,d)*(.93+.07*sin(t*60.+v.y*9.)),1.);}';
const VU='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function board(w){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c),S={head:'TONIGHT',big:'THE PRISONER',fav:0,trick:'',hot:0};
  const W=10.5,H=5.25,g=new Geo(1);for(const s of[-1,1]){for(const z of[-1,1])g.box(s*W/2,0,z*W/2,.5,H+.9,.5,0x4a3a30,MT,{b:.08});for(const y of[-1,1])g.box(0,y*(H/2+.2),s*W/2,W,.45,.45,0x4a3a30,MT,{b:.06}).box(s*W/2,y*(H/2+.2),0,.45,.45,W,0x4a3a30,MT,{b:.06});}g.box(0,H/2+.3,0,W-.4,.3,W-.4,BK,DK,{b:.05}).box(0,-H/2-.3,0,W-.4,.3,W-.4,BK,DK,{b:.05}).cyl(0,-H/2-.9,0,.6,.1,1.2,GOLD,AU,{s:8});for(const a of[0,1,2,3])g.box(Math.sin(a*HP)*3,-H/2-.5,Math.cos(a*HP)*3,1.6,.2,1.6,0xff7a28,GL(3),{b:.02});
  const o=new THREE.Group();o.position.set(0,20.5,0);o.add(new THREE.Mesh(g.build(),w.mHull));const m=new THREE.ShaderMaterial({uniforms:{map:{value:tx},t:{value:0},off:{value:0}},vertexShader:VU,fragmentShader:'#define px vec2(128.,64.)\n'+SCREEN});for(let i=0;i<4;i++){const q=new THREE.Mesh(new THREE.PlaneGeometry(W-.4,H),m);q.rotation.y=i*HP;q.position.set(Math.sin(i*HP)*(W/2+.02),0,Math.cos(i*HP)*(W/2+.02));o.add(q);}w.scene.add(o);
  const draw=()=>{x.fillStyle=S.hot?'#3a0800':'#0c0502';x.fillRect(0,0,512,256);x.textAlign='center';x.textBaseline='middle';const T=(s,y,z,col)=>{let f=z;do{x.font=`700 ${f}px Rajdhani,sans-serif`;f-=3;}while(x.measureText(s).width>484&&f>12);x.fillStyle=col;x.fillText(s,256,y);};T(S.head,36,40,'#ffb050');T(S.big,112,92,S.hot?'#ff5030':'#fff2dc');if(S.trick)T(S.trick,180,36,'#70ffb0');
    x.fillStyle='#4a2410';x.fillRect(24,212,464,26);const n=Math.round(S.fav*29);for(let i=0;i<29;i++){if(i>=n)break;x.fillStyle=i<9?'#ff5a24':i<19?'#ffb040':'#7dff9a';x.fillRect(24+i*16,212,13,26);}tx.needsUpdate=true;};
  return{o,S,set(q){let ch=false;for(const k in q){const v=k==='fav'?Math.round(q[k]*29)/29:q[k];if(S[k]!==v){S[k]=v;ch=true;}}if(ch)draw();},tick(dt,t){m.uniforms.t.value=t%100;o.rotation.y=Math.sin(t*.1)*.12;},draw};}
function ribbon(w){const c=document.createElement('canvas');c.width=2048;c.height=64;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.wrapS=THREE.RepeatWrapping;const F=38.72,L=2*F*T8,p=[],u=[],id=[];for(let i=0;i<8;i++){const s=Math.sin(i*Math.PI/4),k=Math.cos(i*Math.PI/4),o=i*4;for(const[a,y]of[[-1,14.7],[1,14.7],[1,16.9],[-1,16.9]]){const X=a*L/2;p.push(X*k+F*s,y,F*k-X*s);u.push(((1-a)/2-i)/2+4,y>15?1:0);}id.push(o,o+1,o+2,o,o+2,o+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(id);const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:tx},t:{value:0},off:{value:0}},vertexShader:VU,fragmentShader:'#define px vec2(512.,16.)\n'+SCREEN});const q=new THREE.Mesh(g,m);q.frustumCulled=false;w.scene.add(q);let was='';
  return{say(s,col='#ffae50'){if(s===was)return;was=s;x.fillStyle='#100602';x.fillRect(0,0,2048,64);x.fillStyle=col;x.textBaseline='middle';x.font='700 54px Rajdhani,sans-serif';const l=x.measureText(s+'     ').width,n=Math.max(1,Math.floor(2048/l));for(let i=0;i<n;i++)x.fillText(s,i*2048/n+20,35);tx.needsUpdate=true;},tick(dt,t){m.uniforms.off.value=(m.uniforms.off.value+dt*.03)%1;m.uniforms.t.value=t%100;}};}

// ---------- the claw that brings the prisoner in ----------
function claw(w){const o=new THREE.Group(),g=new Geo(1);g.cyl(0,1.1,0,.34,.5,.7,0x8a6a1c,MT,{s:12}).cyl(0,1.55,0,.6,.34,.3,BK,DK,{s:12}).ring(0,.82,0,.48,.07,0xff3a18,GL(3),{rx:HP,s:20});const hub=new THREE.Mesh(g.build(),w.mHull);o.add(hub);const k=new Geo(1).box(0,-.5,.5,.16,1.2,.2,0x8a6a1c,MT,{rx:-.5,b:.04}).box(0,-1.35,.66,.14,.95,.18,0x5c544e,DK,{rx:.22,b:.04}).box(0,-1.9,.42,.12,.2,.5,0x9aa0a4,CH,{rx:-.3,b:.03}).build(),J=[];
  for(let i=0;i<3;i++){const y=new THREE.Group(),m=new THREE.Mesh(k,w.mHull);y.rotation.y=i*TAU/3+.5;m.position.y=.9;m.castShadow=true;y.add(m);o.add(y);J.push(m);}const cb=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1,6).translate(0,.5,0),new THREE.MeshBasicMaterial({color:0x0a0a0a}));cb.position.y=1.6;o.add(cb);o.visible=false;w.scene.add(o);
  // x,y,z: where its grip is. k: 0 closed, 1 open
  return{o,set(x,y,z,k){o.visible=true;o.position.set(x,y+1.5,z);cb.scale.y=Math.max(.1,39-y);for(const m of J)m.rotation.x=-k*.75;},hide(){o.visible=false;}};}

// ---------- the owner's box ----------
function ownerBox(w){const o=new THREE.Group(),g=new Geo(.6),c=0x3a2420;g.box(0,-.4,0,13,.8,6,c,MT,{b:.1}).box(0,-.95,-.2,10,.5,4.6,0x24211f,DK,{b:.08}).box(0,2.4,-2.9,13,5,.4,0x2c1a16,MT,{b:.06}).box(0,5.2,0,13.6,.6,6.6,c,MT,{b:.12}).box(0,5.6,.2,9,.5,5,0x4a2c22,MT,{b:.1});
  g.box(0,-.05,2.95,13.1,.24,.22,GOLD,AU,{b:.04}).box(0,4.85,3.3,13.7,.22,.2,GOLD,AU,{b:.04}).box(0,4.55,3.2,12.6,.1,.1,0xffc060,GL(4)).box(0,.9,2.95,12.8,.1,.1,GOLD,AU,{b:.02});for(let i=0;i<9;i++)g.box(-6+i*1.5,.4,2.95,.08,.9,.08,GOLD,AU,{b:.01});
  for(const s of[-1,1]){g.box(s*6.3,2.4,2.7,.5,5,.5,c,MT,{b:.08}).box(s*6.3,2.4,-.1,.24,5,5.4,0x2c1a16,MT,{b:.04}).cyl(s*5.2,7.2,2.6,.02,.42,3.4,GOLD,AU,{rz:-s*.5,s:10}).box(s*3.4,2.6,-2.66,2,4,.06,0x8a1c10,[0,.9,0],{b:.01}).box(s*3.4,2.9,-2.6,.9,.9,.06,GOLD,AU,{rz:Math.PI/4,b:.01});}
  g.box(0,1,-1.9,2,2,1.1,0x4a2c22,MT,{b:.12}).box(0,3,-2.3,2.4,3,.4,GOLD,AU,{b:.1}).cyl(-.9,4.9,-2.3,.02,.2,1.2,GOLD,AU,{rz:.3}).cyl(.9,4.9,-2.3,.02,.2,1.2,GOLD,AU,{rz:-.3});
  const body=new THREE.Mesh(g.build(),w.mHull);body.castShadow=body.receiveShadow=true;o.add(body);const Y=10.9,Z=-26.2;o.position.set(0,Y,Z);
  // what holds it up: two clamps and the glass. Each is a target the player can shoot once it is armed
  const k=new Geo(.6).box(0,0,0,1.5,1.9,1.5,0x8a6a1c,MT,{b:.14}).cyl(0,0,.78,.5,.5,.2,0xff3a18,GL(4),{rx:HP,s:16}).ring(0,0,.84,.62,.08,BK,DK,{s:20}).box(0,-1.9,-.5,.5,2.6,.5,0x5c544e,DK,{rx:.3,b:.05}).build(),T=[];
  for(const s of[-1,1]){const m=new THREE.Mesh(k,w.mHull);m.castShadow=true;m.position.set(s*5.6,-1.2,2.6);o.add(m);T.push({m,x:s*5.6,y:Y-1.2,z:Z+2.6,h:[.85,1.05,.95],hp:420,nm:s<0?'Left clamp':'Right clamp'});}
  const gm=new THREE.Mesh(new THREE.BoxGeometry(12.2,3.6,.1),w.mGlass);gm.position.set(0,2.7,3);gm.renderOrder=5;o.add(gm);T.push({m:gm,x:0,y:Y+2.7,z:Z+3,h:[6.1,1.8,.15],hp:380,nm:'Armoured glass',glass:true});
  const guns=[-1,1].map(s=>{const q=new THREE.Group(),b=new Geo(.6).box(0,0,-.1,.8,.7,.9,BK,DK,{b:.08}).cyl(0,0,.9,.09,.09,1.6,0x8d9094,CH,{rx:HP,s:8}).cyl(.2,0,.8,.06,.06,1.4,0x8d9094,CH,{rx:HP,s:8}).cyl(-.2,0,.8,.06,.06,1.4,0x8d9094,CH,{rx:HP,s:8}).box(0,.42,0,.3,.14,.3,0xff3a18,GL(3)),m=new THREE.Mesh(b.build(),w.mHull);q.position.set(s*3.2,-1.35,2.4);q.add(m);o.add(q);return q;});
  w.scene.add(o);return{o,T,guns,Y,Z,vy:0,st:'up'};}

// ---------- making it all move ----------
function works(a){const w=a.w,W=w,v=new THREE.Vector3(),d=new THREE.Vector3(),UPV=new THREE.Vector3(0,-1,0);let lava=0,lavaOn=false,pools=false,bl=false,junk=[];
  const poolsSet=on=>{if(on===pools)return;pools=on;if(on){W.pools.push(...a.pl);}else W.pools=W.pools.filter(p=>!a.pl.includes(p));for(const p of a.pl)for(let j=Math.floor((p.z0-.3-W.z0)*2);j<(p.z1+.3-W.z0)*2;j++)for(let i=Math.floor((p.x0-.3-W.x0)*2);i<(p.x1+.3-W.x0)*2;i++)W.nav[j*W.nx+i]+=on?3:-3;};
  a.pl=MOAT.map(([x0,z0,x1,z1])=>({x0,z0,x1,z1}));
  return{
    get lavaOn(){return pools;},
    // the channels open; anything standing on a grate goes in
    lava(on){lavaOn=on;if(on){W.game.sound('door',null,1.4);W.game.sound('sizzle');for(const p of[...W.props])if(!p.hang&&!p.fixed&&p.y-p.h[1]<.4&&inMoat(p.x,p.z,-.2))W.kill(p,0,3,0);}},
    blades(on){if(on===bl)return;bl=on;const S=W.chaos.saws;for(const s of a.saws){if(on){s.k=0;S.push(s);}else{S.splice(S.indexOf(s),1);s.m.visible=false;s.k=0;}}},
    get bladesOn(){return bl;},
    // open a gate for so many seconds. It stays up while anyone is in the tunnel
    gate(i,hold=3.5,rate=1){const q=a.gates.find(g=>g.i===i);q.hold=Math.max(q.hold,hold);q.rate=rate;if(!q.open){q.open=true;if(q.c.on)W.remove(q.c);W.game.sound('gateUp',q,1.2);}return q;},
    // the gate is smashed for good
    smash(i){const q=a.gates.find(g=>g.i===i);if(q.c.on)W.remove(q.c);q.open=q.gone=true;q.m.visible=false;const G=W.game;G.fx.blast(q.x,2.4,q.z,4);G.sound('boomBig',q,1.3);G.shake(1);for(let k=0;k<46;k++){const b=W.chunk(q.x+(q.sz?rnd(-q.h,q.h):0),rnd(.3,q.H),q.z+(q.sx?rnd(-q.h,q.h):0),-q.sx*rnd(4,15)+rnd(-2,2),rnd(1,8),-q.sz*rnd(4,15)+rnd(-2,2),rnd(.2,.7),pick([0x4a4440,0x5c4a3c]),1);b.l=12;}for(let k=0;k<14;k++)G.fx.smoke(q.x-q.sx*rnd(0,4)+rnd(-2,2),rnd(.3,3),q.z-q.sz*rnd(0,4)+rnd(-2,2),1,2.6,.3);return q;},
    light(k){a.dim=k;},dim:1,
    // spotlights: give things with x and z to follow, or null to let them wander
    follow(...L){a.beams.forEach((b,i)=>{b.to=L.length?L[i%L.length]:null;});},
    hue(x,y,z){a.beams.forEach(b=>b.m.material.uniforms.c.value.set(x,y,z));},
    update(dt,t){const G=W.game,fx=W.fx;lava=clamp(lava+(lavaOn?dt*.9:-dt*.7),0,1);const k=smooth(0,1,lava);a.grate.position.y=-k*1.7;a.lavaM.position.y=-1+k*.9;a.lavaM.material.uniforms.t.value+=dt;a.lavaM.material.uniforms.k.value=.22+k*.78;poolsSet(lava>.55);a.lavaK=k;
      if(k>.3&&dt){if(Math.random()<dt*16*k){const q=pick(MOAT);fx.add(P.SPARK,rnd(q[0],q[2]),0,rnd(q[1],q[3]),rnd(-.8,.8),rnd(3,7),rnd(-.8,.8),rnd(.6,1.3),.025,.006,9,3.5,.6,1,6);}if(Math.random()<dt*5){const q=pick(MOAT);fx.light(rnd(q[0],q[2]),.8,rnd(q[1],q[3]),0xff6a20,26*k,.5,9);}}
      for(const q of a.gates){if(q.gone)continue;if(q.open){q.hold-=dt;if(q.hold<0){const busy=o=>q.sx?Math.abs(o.z)<q.h+.6&&o.x*q.sx>A-.9:Math.abs(o.x)<q.h+.6&&o.z*q.sz>A-.9;if(!G.enemies.some(e=>e.alive&&busy(e))&&!busy(G.player)){q.open=false;W.link(q.c,1);q.c.on=true;G.sound('gateUp',q,.6);}}}
        const o=q.k;q.k=clamp(q.k+(q.open?dt*1.3*q.rate:-dt*2.6),0,1);q.m.position.set(q.x,q.k*(q.H-.25),q.z);if(o>0&&q.k===0){G.sound('land',q,1.2);fx.smoke(q.x,.2,q.z,4,1.2,.3);}}
      a.board.tick(dt,t);a.ribbon.tick(dt,t);
      a.beams.forEach((b,i)=>{let x,y=0,z;if(b.to){x=b.to.x;z=b.to.z;y=b.to.y||0;}else if(b.crowd){const s=t*.23+b.ph;x=Math.sin(s)*(31+5*Math.sin(t*.4));z=Math.cos(s)*(31+5*Math.sin(t*.4));y=9;}else{x=Math.sin(t*.31+b.ph*2)*13;z=Math.sin(t*.43+b.ph)*13;}
        const s=b.snap||3;b.tx=damp(b.tx,x,s,dt);b.ty=damp(b.ty,y,s,dt);b.tz=damp(b.tz,z,s,dt);d.set(b.tx-b.x,b.ty-b.y,b.tz-b.z);const l=d.length();b.m.position.set(b.x,b.y,b.z);b.m.quaternion.setFromUnitVectors(UPV,v.copy(d).multiplyScalar(1/l));b.m.scale.set(b.R,l,b.R);b.o.visible=b.ty<2;b.o.position.set(b.tx,.05,b.tz);b.o.scale.setScalar(b.R);});
      const c=a.beams.filter(b=>b.ty>4),sp=a.crowd.u.spot.value;for(let i=0;i<2;i++)c[i]?sp[i].set(c[i].tx,c[i].tz,1):sp[i].z=0;
      a.crowd.u.bright.value=damp(a.crowd.u.bright.value,a.dim,3,dt);}};}
