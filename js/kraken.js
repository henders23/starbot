// The Kraken: a machine bigger than the ship it is holding. A body with one great eye, and arms made of armoured links.
//
//   const K=new Kraken(G)                          one per level. Call K.update(dt) from the mission's update, K.draw(dt) from its draw
//   K.place([x,y,z],[dx,dy,dz])                    where the middle of the eye is, and which way it looks out
//   K.arm({root,dir,...})                          an arm that reaches in through a hole and fights
//   K.arm({path:[[x,y,z],...],hint:[x,y,z]|fn})    an arm wound round something. It grows along the path and squeezes
//   K.eye                                          the eye: .lid 0 shut to 1 open, .hp, .heat
//
// Every arm has one joint. Armour plates cover it; shoot them off, then the joint, and everything past it comes away as a
// loose chain that thrashes, then goes back out through the hole it came in by. Arms and eye stand in G.enemies, so every weapon works on them.
// This is the Kraken's own many-jointed body. It shares nothing with the labyrinth's spider.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth} from './util.js';
import {Geo} from './geo.js';
import {uber,SURF} from './gfx.js';
import {addKind} from './robots.js';
import {P} from './fx.js';
import {Shards,shatterGeo,shardMat} from './breakup.js';
const HP=Math.PI/2,TAU=Math.PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),arr=a=>Array.isArray(a)?V(...a):a.clone();
const SK=[.45,.42,0],DK=[.7,.45,0],CH=[.95,.22,0],GL=g=>[0,.5,g];
const C={skin:0x857a98,skin2:0x675d7c,dark:0x24202d,bone:0xcfc8da,steel:0x6c6876,vio:0xa04cff,hot:0xff7a24};
const v=V(),u=V(),w=V(),X=V(),Y=V(),Z=V(),m4=new THREE.Matrix4(),mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),q4=new THREE.Quaternion(),S3=V(),UP=V(0,1,0),col=new THREE.Color();

// ---------- shapes. Links are one unit in radius and lie along +Y, with their back toward +Z ----------
const round=(g,a,r,y,f)=>f(Math.sin(a)*r,y,Math.cos(a)*r,a);
function link(){const g=new Geo(.35);g.cyl(0,0,0,.7,.7,1.5,C.dark,DK,{s:12});for(const y of[-.52,0,.52])g.ring(0,y,0,.72,.07,C.steel,CH,{rx:HP,s:14});
  for(const[a,s]of[[0,1],[.95,.92],[-.95,.92]])round(g,a,.8,.02,(x,y,z)=>g.box(x,y,z,.9*s,1.42,.34,a?C.skin2:C.skin,SK,{ry:a,b:.1,t:[.82,1.35]}));
  g.box(0,.1,1.06,.22,.95,.22,C.bone,SK,{b:.06,t:[.5,1.5]});
  for(const s of[-1,1]){g.cyl(s*.86,0,-.28,.13,.13,1.3,C.steel,CH,{s:8}).cyl(s*.86,.35,-.28,.19,.19,.5,C.dark,DK,{s:8}).box(s*.9,-.25,.1,.05,.5,.12,C.vio,GL(1.5),{b:.01});
    round(g,Math.PI+s*.44,.76,0,(x,y,z,a)=>{g.cyl(x,y,z,.26,.34,.26,C.steel,CH,{rx:HP,ry:0,rz:0,s:12});g.ball(x*1.16,y,z*1.16,.17,C.vio,GL(2.2),{s:8,t:6});});}
  return g.build();}
function jointShut(){const g=new Geo(.35);g.cyl(0,0,0,.95,.95,1.9,C.dark,DK,{s:14}).ring(0,.85,0,1.05,.2,C.steel,CH,{rx:HP,s:18}).ring(0,-.85,0,1.05,.2,C.steel,CH,{rx:HP,s:18});for(let i=0;i<6;i++)round(g,i*TAU/6,1.12,0,(x,y,z,a)=>{g.box(x,y,z,1.02,1.35,.34,0x7c6a58,[.55,.4,0],{ry:a,b:.11});for(const q of[-.3,.3])g.box(x*1.16,y+q,z*1.16,.66,.15,.05,C.hot,GL(4.5),{ry:a,b:.01});});for(const y of[-.62,.62])g.ring(0,y,0,1.16,.09,C.hot,GL(4),{rx:HP,s:22});return g.build();}
function jointOpen(){const g=new Geo(.35);g.ball(0,0,0,.98,C.hot,GL(3.6),{s:16,t:12}).ring(0,.85,0,1.05,.2,C.steel,CH,{rx:HP,s:18}).ring(0,-.85,0,1.05,.2,C.steel,CH,{rx:HP,s:18}).ring(0,0,0,1.06,.07,0xffe0a0,GL(3),{rx:HP,s:20});for(let i=0;i<5;i++)round(g,i*TAU/5,1.05,0,(x,y,z,a)=>g.box(x,y,z,.16,1.7,.2,C.dark,DK,{ry:a,b:.04}));return g.build();}
function plate(){return new Geo(.4).box(0,0,0,1,1.35,.34,0x7c6a58,[.55,.4,0],{b:.11}).box(0,.28,.18,.5,.09,.05,C.hot,GL(1),{b:.01}).build();}
function hub(){const g=new Geo(.35);g.cyl(0,-.1,0,1.15,.8,1.1,C.skin,SK,{s:14}).ring(0,.45,0,1.05,.2,C.steel,CH,{rx:HP,s:18}).cyl(0,.5,0,.8,.8,.1,C.vio,GL(3.2),{s:16});for(let i=0;i<8;i++)round(g,i*TAU/8,.74,.62,(x,y,z,a)=>g.cyl(x,y,z,.16,0,.5,C.bone,SK,{rx:-Math.cos(a)*.55,rz:Math.sin(a)*.55,s:5}));return g.build();}
function finger(){const g=new Geo(.35);g.cyl(0,0,0,.34,.34,.8,C.steel,CH,{rz:HP,s:10}).box(0,.95,0,.62,1.9,.6,C.skin,SK,{b:.14,t:[.75,.8]}).box(0,.95,.34,.3,1.3,.12,C.bone,SK,{b:.04}).cyl(0,1.9,0,.27,.27,.66,C.steel,CH,{rz:HP,s:10});return g.build();}
function talon(){const g=new Geo(.35);g.box(0,.7,.02,.5,1.45,.5,C.skin2,SK,{b:.12,t:[.72,.72]}).box(0,1.75,-.16,.32,1,.34,C.bone,CH,{b:.08,t:[.6,.6],rx:-.3}).box(0,2.45,-.5,.18,.85,.2,0xd8d2de,CH,{b:.05,t:[.15,.15],rx:-.62}).box(0,.75,-.27,.16,1,.05,C.vio,GL(2),{b:.01});return g.build();}
function slab(){const g=new Geo(.5);g.box(0,0,0,2.2,.3,1.8,0x5c5f60,SK,{b:.06}).box(.1,-.3,0,1.7,.4,.22,0x2a2c2e,DK).box(-.3,-.3,.3,.22,.4,1.5,0x2a2c2e,DK).cyl(.5,-.4,-.4,.08,.08,1.8,0xa8652a,CH,{rz:1.3,s:7}).cyl(1.2,.05,.6,.05,.05,.9,C.steel,CH,{rz:1.2,s:6}).box(1.1,-.05,-.4,.05,.14,.8,C.hot,GL(1.6),{b:.01});return g.build();}
// one lid of eight, hinged at the origin. Shut, it follows the dome of the eye: +Y runs in toward the middle and +Z faces out
function lid(){const g=new Geo(.12),N=6;for(let i=0;i<N;i++){const f=(i+.5)/N*1.5,r=17.6*Math.cos(f),z=14.8*Math.sin(f),ty=17.6*Math.sin(f),tz=14.8*Math.cos(f),l=Math.hypot(ty,tz)*1.5/N*1.25,rx=Math.atan2(tz,ty),wd=TAU*17.6*Math.cos(Math.max(0,f-.16))/8,w2=TAU*17.6*Math.cos(Math.min(1.52,f+.16))/8;
    g.box(0,17.6-r,z,wd*1.03,l,1.1,i%2?C.skin2:C.skin,SK,{b:.3,rx,t:[clamp(w2/wd,.1,1),1]});if(i<N-1)g.box(0,17.6-r-.9*Math.cos(f),z+.9*Math.sin(f)+.3,wd*.2,l*.8,.8,C.bone,SK,{b:.2,rx});if(i===1||i===3)g.box(0,17.6-r-.65*Math.cos(f),z+.65*Math.sin(f)+.2,wd*.8,.35,.5,C.vio,GL(1.8),{b:.05,rx});}
  g.cyl(0,0,0,1.1,1.1,11,C.steel,CH,{rz:HP,s:12});return g.build();}
// the body: the eye is at the origin and looks along +Z, everything else is behind it
export const CROWN=11,ROOT_R=30;
function body(low){const g=new Geo(.1),seg=low?8:14;
  g.ring(0,0,0,17.5,2.6,C.dark,DK,{s:36}).ring(0,0,2,18.6,.9,C.steel,CH,{s:36}).ring(0,0,2.9,16.2,.28,C.vio,GL(2.6),{s:40}).cyl(0,0,-9,25,17,16,C.dark,DK,{rx:HP,s:24});
  for(let i=0;i<CROWN;i++)round(g,0,0,0,()=>{const a=i*TAU/CROWN,x=Math.sin(a),y=Math.cos(a);g.cyl(x*ROOT_R,y*ROOT_R,-5,6.8,8.2,13,C.skin2,SK,{rx:HP,s:16}).ring(x*ROOT_R,y*ROOT_R,1.6,6.5,1,C.steel,CH,{s:22}).ring(x*ROOT_R,y*ROOT_R,2,5.4,.3,C.vio,GL(1.8),{s:22}).box(x*23,y*23,1.5,3.4,7,4,C.skin,SK,{rz:-a,b:.6,t:[.7,.6]});});
  const prof=k=>k<.18?lerp(35,45,k/.18):k<.5?45-Math.pow((k-.18)/.32,2)*5:lerp(40,7,Math.pow((k-.5)/.5,1.25)),N=low?8:12,LEN=190;
  for(let k=0;k<N;k++){const q=k/(N-1),z=-14-q*LEN,r=prof(q),n=seg;g.cyl(0,0,z,r*.9,r*.86,LEN/N*1.15,C.dark,DK,{rx:HP,s:18});g.ring(0,0,z+LEN/N*.52,r*.915,.5,C.vio,GL(k%2?.5:1.5),{s:30});
    for(let i=0;i<n;i++){const a=(i+(k%2)*.5)*TAU/n,x=Math.sin(a),y=Math.cos(a),wd=TAU*r/n*.96;g.box(x*r*.95,y*r*.95,z,wd,r*.16,LEN/N*1.22,(i*7+k*3)%5?C.skin:C.skin2,SK,{rz:-a,b:.9,rx:0});if((i*5+k)%3===0)g.box(x*r*1.06,y*r*1.06,z+2,wd*.3,r*.16,LEN/N*.8,C.bone,SK,{rz:-a,b:.4});}
    if(k>0&&k<N-1){for(const a of[0,2.3,-2.3])g.box(Math.sin(a)*r*1.18,Math.cos(a)*r*1.18,z-4,1.8,r*.55,9,C.skin2,SK,{rz:-a,rx:-.0,b:.5,t:[.4,.3,0,-4]});}}
  for(const s of[-1,1]){g.box(s*62,6,-118,54,4,46,C.skin2,SK,{b:1.2,ry:s*.5,rz:s*.16}).box(s*84,10,-146,40,2.6,24,C.skin,SK,{b:.8,ry:s*.85,rz:s*.2}).box(s*60,8.6,-117,42,.6,1.2,C.vio,GL(1.6),{b:.1,ry:s*.5,rz:s*.16});
    g.box(s*12,-27,10,7,8,26,C.skin,SK,{b:1.4,t:[.8,.8],rx:.35,ry:-s*.12}).box(s*9,-31,25,4,5,16,C.bone,CH,{b:.8,t:[.5,.6],rx:-.25,ry:-s*.35});}
  for(let i=0;i<5;i++){const a=i*TAU/5;g.cyl(Math.sin(a)*9,Math.cos(a)*9,-212,6,4,22,C.dark,DK,{rx:HP,s:16}).cyl(Math.sin(a)*9,Math.cos(a)*9,-223.2,5.2,5.2,.4,C.vio,GL(4),{rx:HP,s:16});}
  return g.build();}

// the eye: a machine lens under glass. Iris blades, glowing fibres and a pupil that closes down on whoever it is looking at
const EYE={vertexShader:'varying vec3 n,wp;void main(){n=normalize(position);vec4 m=modelMatrix*vec4(position,1.);wp=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
  fragmentShader:`varying vec3 n,wp;uniform vec3 look,side;uniform float t,pup,heat,hurt,pw,dead;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 L=normalize(look),S=normalize(side-L*dot(side,L)),U=cross(L,S);float r=acos(clamp(dot(n,L),-1.,1.)),a=atan(dot(n,U),dot(n,S));
    vec3 vio=vec3(.5,.13,1.),hot=vec3(1.,.16,.05),c=mix(vio,hot,heat);
    float blade=abs(fract(a*1.43239+r*.7)-.5)*2.,pr=pup*(.92+.1*blade),iris=smoothstep(pr,pr+.025,r)*(1.-smoothstep(.70,.74,r));
    float fib=ns(vec2(a*16.,r*3.-t*.12))*.6+ns(vec2(a*43.,r*9.+t*.2))*.5;float q=clamp((r-pr)/max(.05,.72-pr),0.,1.);
    vec3 k=c*(pow(fib,2.)*2.6*(1.-q*.55)+.10)+mix(c,vec3(1.,.9,1.),.5)*smoothstep(.16,.0,q)*3.2;
    k+=c*2.6*smoothstep(.014,.004,abs(r-.60-.006*sin(t)))*step(.3,fract(a*3.8197+t*.11))+c*1.7*smoothstep(.01,.002,abs(r-.46))*step(.5,fract(a*7.6394-t*.2));
    vec3 o=k*iris*(1.+heat*.9);
    o+=c*(.02+.9*pw)*smoothstep(pr,0.,r)*(.35+pw*6.*smoothstep(pr*.8,0.,r)); // the charge builds in the pupil
    float rim=smoothstep(.74,.8,r),vein=smoothstep(.1,.0,abs(ns(vec2(a*6.,r*7.))-.5))*(1.-smoothstep(.8,1.5,r));o+=rim*(vec3(.012,.01,.018)+c*vein*.28);o+=vec3(.9,.8,1.)*smoothstep(.03,.0,abs(r-.755))*.5;
    vec3 E=normalize(cameraPosition-wp);float f=pow(1.-max(dot(normalize(wp-cameraPosition+E*0.)*-1.,normalize(mat3(1.)*n)),0.),3.);
    // glints on the glass
    vec3 H=reflect(-E,n);o+=vec3(1.,.95,.9)*(pow(max(dot(H,normalize(vec3(.3,.7,.6))),0.),60.)*.9);
    float cr=smoothstep(.055,.0,abs(ns(n.xy*9.+n.z*5.)-.5))*hurt;o=mix(o,vec3(1.8,.7,.2)*(1.+fib),cr*.8);
    o*=1.-dead*.96;gl_FragColor=vec4(o,1.);}`};

// ---------- the boss scanner's small model ----------
let kinds=false;
function small(){const p={},J={};const b=p.body=new Geo(.5);J.body=[null,0,2,0];b.ring(0,0,0,.62,.16,C.skin,SK,{s:20}).ball(0,.95,-.35,.62,C.skin,SK,{sc:[1,1.2,.8],s:14}).box(0,1.9,-.4,.5,.9,.4,C.skin2,SK,{b:.1,t:[.3,.3]});const e=p.eye=new Geo(.5);J.eye=['body',0,0,.05];e.ball(0,0,0,.5,C.vio,GL(2),{s:16});
  [['aG',-1],['aH',1],['aC',-.35],['aO',.35]].forEach(([n,s],k)=>{const g=p[n]=new Geo(.5);J[n]=['body',0,0,0];for(const o of[0,.22]){let x=s*.55,y=-.35,a=s*(1+o*1.4)+(s>0?0:0);for(let i=0;i<11;i++){g.ball(x,y,0,.17-i*.011,C.skin,SK,{s:7,t:5});x+=Math.sin(a)*.2;y-=Math.cos(a)*.2;a-=s*(Math.abs(s)>.5?.2+o*.4:-.05-o*.5+.02*i);}}});return{p,J,kind:'craft',turn:0};}

// ---------- arms ----------
// reaching arms count their links from the claw back to the hole. Wound arms count from the root out to the claw
const MAXN=92,GAP=1.24;
class Arm{
  constructor(K,o){const G=this.G=K.G;this.K=K;this.o=o;this.nm=o.name||'Arm';this.wound=!!o.path;const d=({easy:.75,normal:1,hard:1.25}[G.opt.diff]||1)*(o.tough||1);
    Object.assign(this,{n:'krakarm',craft:true,boss:true,void:true,alive:true,state:'fight',x:0,y:3,cy:0,z:0,h:o.span||34,rad:o.rad||1.8,yaw:0,vx:0,vy:0,vz:0,wind:0,shots:0,ice:0,zap:0,tilt:0,tx:0,tz:1,stun:0,hsOk:false,r:{flash:0,k:{kind:'craft'},root:{scale:{x:1}}},t:{boss:'Arm',h:3,hp:1},act:'in',at:0,cd:o.cd??1.5,T:rnd(9),flash:0,open:.25,hole:1,did:0,k:o.k??(this.wound?0:1),ph:rnd(6.28),pull:0,old:null});
    this.plate={k:'plate',hp:(o.plate||420)*d,max:(o.plate||420)*d};this.core={k:'core'};this.hp=this.max=(o.hp||760)*d;
    this.N=0;this.pt=Array.from({length:MAXN},()=>V());this.nz=Array.from({length:MAXN},()=>V(0,0,1));this.rr=new Float32Array(MAXN);this.ss=new Float32Array(MAXN);
    this.root=V();this.dir=V(0,0,1);this.tip=V();this.td=V(0,-1,0);this.tv=V();this.goal=V();this.gd=V(0,-1,0);this.reach=o.reach||22;
    if(this.wound)this.setPath(o.path);else{this.root.copy(arr(o.root));this.dir.copy(arr(o.dir)).normalize();const r1=o.r1||.85,r0=o.r0||1.9,far=o.far||r0,ext=o.ext||9;let s=0;for(let i=0;i<MAXN;i++){const r=s<15?lerp(r1,r0,smooth(0,15,s)):lerp(r0,far,smooth(15,60,s));this.rr[i]=r;this.ss[i]=s;s+=r*GAP;}this.ext=ext;this.J=1;while(this.ss[this.J]<(o.jointAt||7.4))this.J++;this.tip.copy(this.root).addScaledVector(this.dir,-ext);this.goal.copy(this.tip);this.gd.copy(this.dir);this.td.copy(this.dir);}
    this.hs=[];for(let i=0;i<MAXN;i++)this.hs.push({j:'link',p:this.pt[i],r:0,part:null,m:.03});
    const e=this;this.mark={n:this.nm,h:[1,1,1],get x(){return e.x;},get y(){return e.cy;},get z(){return e.z;},get hp(){return Math.max(0,e.hp+Math.max(0,e.plate.hp));},max:this.max+this.plate.max,get alive(){return e.alive;}};
    this.nodes(0);}
  // a wound arm: spread the links evenly along a smooth line through the points
  setPath(L){const o=this.o,c=new THREE.CatmullRomCurve3(L.map(arr),false,'centripetal'),n=260,Q=c.getPoints(n),D=[0];for(let i=1;i<=n;i++)D.push(D[i-1]+Q[i].distanceTo(Q[i-1]));const len=this.len=D[n],r0=o.r0||1.1,r1=o.r1||.5,at=s=>{let a=0,b=n;while(b-a>1){const m=a+b>>1;D[m]<s?a=m:b=m;}return v.lerpVectors(Q[a],Q[b],clamp((s-D[a])/((D[b]-D[a])||1),0,1));};
    let s=0,i=0;this.rest=[];while(i<MAXN){const r=lerp(r0,r1,Math.min(1,s/len));this.rr[i]=r;this.ss[i]=s;this.rest.push(at(Math.min(s,len)).clone());i++;s+=r*GAP;if(s>len)break;}this.M=i;this.J=1;const J=o.jointAt||len*.4;while(this.J<i-2&&this.ss[this.J]<J)this.J++;
    this.hint=this.rest.map(p=>typeof o.hint==='function'?o.hint(p).clone():v.copy(arr(o.hint)).sub(p).normalize().clone());}
  alert(){} unhand(){} blocked(){return this.ice>0||this.zap>0;}
  say(n,k=1){this.G.sound(n,this,k);}
  // ---- where the links are this frame ----
  nodes(dt){const K=this.K,P=this.pt,t=this.T;
    if(this.wound){const end=this.k*this.len;let n=0;const sq=this.sq||0,am=(this.o.sway??.18);for(let i=0;i<this.M;i++){if(this.ss[i]>end)break;const h=this.hint[i],q=Math.sin(t*1.3-i*.42)*am*this.rr[i]+Math.sin(t*3.1-i*.9)*am*.3*this.rr[i];P[i].copy(this.rest[i]);if(this.off)P[i].add(this.off);P[i].addScaledVector(h,sq*this.rr[i]*.35-Math.abs(q));const a=clamp((end-this.ss[i])/(this.rr[i]*9),0,1);if(a<1)P[i].addScaledVector(h,-Math.sin(t*5+i)*(1-a)*this.rr[i]*2.4-(1-a)*this.rr[i]*2);n++;}
      if(this.base){const B=this.base(w);for(let i=0;i<Math.min(n,16);i++){const q=1-i/16;P[i].addScaledVector(v.subVectors(B,this.rest[0]),q*q);}}
      this.N=n;this.frame(this.hint,-1);return;}
    const L=Math.max(.5,this.root.distanceTo(this.tip)),h=clamp(L*.52,2.2,13),a=this.root,d=this.tip,M=22,Q=this.q||(this.q=Array.from({length:M+1},()=>V()));X.copy(a).addScaledVector(this.dir,h);Y.copy(d).addScaledVector(this.td,-h*.85);u.subVectors(d,a).normalize();Z.crossVectors(u,UP);if(Z.lengthSq()<.01)Z.set(1,0,0);Z.normalize();w.crossVectors(Z,u);
    for(let i=0;i<=M;i++){const s=i/M,o=1-s,f=Math.sin(Math.PI*s)*L*(this.wob??.045);Q[i].set(0,0,0).addScaledVector(a,o*o*o).addScaledVector(X,3*o*o*s).addScaledVector(Y,3*o*s*s).addScaledVector(d,s*s*s).addScaledVector(Z,Math.sin(t*2.1+s*7+this.ph)*f).addScaledVector(w,Math.cos(t*1.7+s*6)*f*.7);}
    // walk back from the claw
    let j=M,left=0,n=0,sg=Q[M].distanceTo(Q[M-1]),run=0;for(let i=0;i<MAXN;i++){const want=this.ss[i];while(j>0&&run+sg<want){run+=sg;j--;if(j>0)sg=Q[j].distanceTo(Q[j-1]);}if(j<=0){const e=want-run;if(e>this.ext)break;P[i].copy(a).addScaledVector(this.dir,-e);if(this.o.away)P[i].addScaledVector(this.o.away,smooth(0,this.ext,e)*this.ext*.25);}else P[i].lerpVectors(Q[j],Q[j-1],clamp((want-run)/(sg||1),0,1));n++;}
    this.N=n;this.frame(null,1);}
  // which way each link's back faces. Suckers turn toward the hint, or the floor
  frame(H,sgn){const P=this.pt,n=this.N;let pz=this.pz||(this.pz=V(0,1,.2));v.copy(pz);for(let k=0;k<n;k++){const i=k,a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)];u.subVectors(a,b).multiplyScalar(sgn).normalize();if(H)w.copy(H[i]).negate();else w.set(0,1,0);const d=w.dot(u);w.addScaledVector(u,-d).multiplyScalar(1-Math.abs(d)*.8);v.addScaledVector(u,-v.dot(u)).normalize();w.addScaledVector(v,.45);if(w.lengthSq()<1e-4)w.set(0,0,1);w.normalize();this.nz[i].copy(w);v.copy(w);if(!k)pz.copy(w);}}
  dirAt(i,o){const P=this.pt,n=this.N;o.subVectors(P[Math.max(0,i-1)],P[Math.min(n-1,i+1)]);if(this.wound)o.negate();return o.normalize();}
  spots(){const c=this.pt[Math.min(this.J,this.N-1)],cut=!this.alive;this.x=c.x;this.cy=c.y;this.z=c.z;const big=this.wound||this.o.ext>20;for(let i=0;i<MAXN;i++){const h=this.hs[i];if(i>=this.N||cut){h.r=0;continue;}if(i===this.J){h.r=this.rr[i]*1.5;h.part=this.plate.hp>0?this.plate:this.core;h.m=1;h.j='joint';}else{h.r=this.rr[i]*1.02;if(Math.abs(i-this.J)===1)h.r*=.8;}}if(!this.wound&&!cut){const h=this.hs[0];h.r=this.rr[0]*1.7;h.m=.12;}this.hsOk=this.N>this.J+1&&!cut;}
  // ---- damage ----
  hurt(d,ix,iy,iz,head,part,m=1){if(!this.alive||!this.hsOk||this.shy)return;const G=this.G;if(G.calm)G.alertAll();if(this.ice>0)d*=1.4;
    if(part===this.plate&&this.plate.hp>0){this.plate.hp-=d;this.flash=1;if(this.plate.hp<=0)this.bare();}
    else if(part===this.core){this.hp-=d;this.flash=1;if(Math.random()<.4)G.fx.sparks(this.x,this.cy,this.z,0,.3,0,5,[1,.6,.2],9);}
    else{this.hp-=d*.03;this.link=.4;}
    if(this.prey&&(this.pull+=d*(part?1:.35))>140)this.release(true);if(this.hp<=0)this.cut();}
  blastHurt(d,x,y,z){const q=Math.hypot(x-this.x,y-this.cy,z-this.z);this.hurt(d*(q<4+this.rad*2?1:.3),0,0,0,false,this.plate.hp>0?this.plate:this.core);}
  down(){this.cut();}
  bare(){const G=this.G,fx=G.fx,k=this.rad/1.8;this.plate.hp=0;G.sound('bossPart',this);G.sound('coreOpen',this);G.freeze(.07);G.shake(.4,this);fx.sparks(this.x,this.cy,this.z,0,.2,0,34,[1,.7,.3],14*k);fx.blast(this.x,this.cy,this.z,1.6*k);for(let i=0;i<6;i++){const a=i*TAU/6;this.K.bits.push({p:V(this.x+Math.sin(a)*1.2*k,this.cy+rnd(-.5,.5),this.z+Math.cos(a)*1.2*k),v:V(Math.sin(a)*rnd(4,9)*k,rnd(1,6),Math.cos(a)*rnd(4,9)*k),q:new THREE.Quaternion().random(),w:V(rnd(-6,6),rnd(-6,6),rnd(-6,6)),s:this.rr[this.J],t:5,g:this.o.air?0:16});}
    if(!this.wound&&this.act!=='in'){this.release();this.go('reel');}this.o.bare?.(this);}
  // the joint goes: everything past it is now loose
  cut(quiet){if(!this.alive)return;this.alive=false;this.release();const G=this.G,K=this.K,fx=G.fx,k=this.rad/1.8,s=G.stats,x=this.x,y=this.cy,z=this.z;this.act='cut';this.at=0;this.wind=this.shots=0;
    const L=[],n=this.N,a=this.wound?this.J+1:0,b=this.wound?n:this.J;for(let i=a;i<b;i++)L.push(i);if(!this.wound)L.reverse();if(L.length>1)K.loose.push(new Chain(K,L.map(i=>this.pt[i].clone()),L.map(i=>this.rr[i]),{air:this.o.air,out:this.o.out??(this.wound?null:this.root.clone().addScaledVector(this.dir,-9)),from:V(x,y,z),axis:this.o.axis,k,quiet}));
    if(quiet)return;s.kills++;s.arms=(s.arms||0)+1;G.combo++;G.comboT=5;s.bestCombo=Math.max(s.bestCombo,G.combo);G.player.focus=Math.min(1,G.player.focus+.4);G.hitMark(true);G.sound('krakArmOff',null,1.5);G.sound('kill',this);G.world.damage+=Math.round(1.5e6*k);G.freeze(.16,true);G.slowT=.7;G.shake(1);G.chaos=.6;
    if(this.o.air)G.space.blast(x,y,z,9*Math.sqrt(k),{safe:1});else{fx.blast(x,y,z,4);G.sound('boom',this,1.4);}fx.sparks(x,y,z,0,.3,0,60,[1,.6,.2],20*Math.sqrt(k));fx.sparks(x,y,z,0,.1,0,30,[.7,.35,1],14*Math.sqrt(k));this.o.dead?.(this);}
  // ---- what a reaching arm does ----
  go(a){this.act=a;this.at=0;this.did=0;}
  release(th){const p=this.G.player;if(!this.prey)return;this.prey=false;if(p.held===this)p.held=null;const r=this.G.world.roomAt(p.x,p.z),cx=r?r.x+r.w/2-p.x:0,cz=r?r.z+r.d/2-p.z:1,l=Math.hypot(cx,cz)||1;p.vx=cx/l*(th?11:3);p.vz=cz/l*(th?11:3);p.vy=th?4:1;p.tx=cx/l;p.tz=cz/l;if(th)p.dive={t:.2,land:false};p.inv=.45;}
  inRoom(x,z,o,m=2.2){const r=this.o.room;if(r){x=clamp(x,r.x+m,r.x+r.w-m);z=clamp(z,r.z+m,r.z+r.d-m);}const a=x-this.root.x,b=z-this.root.z,l=Math.hypot(a,b);if(l>this.reach){x=this.root.x+a/l*this.reach;z=this.root.z+b/l*this.reach;}o.x=x;o.z=z;return o;}
  ease(k,dt){this.tip.x=damp(this.tip.x,this.goal.x,k,dt);this.tip.y=damp(this.tip.y,this.goal.y,k,dt);this.tip.z=damp(this.tip.z,this.goal.z,k,dt);this.td.lerp(this.gd,1-Math.exp(-k*1.2*dt)).normalize();}
  near(i,r){const p=this.G.player,q=this.pt[i];if(!p.alive||i>=this.N)return false;const y=clamp(q.y,p.y+.2,p.y+(p.tilt>.5?.7:1.7));return Math.hypot(q.x-p.x,q.y-y,q.z-p.z)<r+this.rr[i];}
  smash(n,r,dx,dz){const W=this.G.world;for(const q of[...W.props]){if(!q.alive||q.t==='key'||q.armor)continue;for(let i=0;i<n;i++){const a=this.pt[i],R=r+this.rr[i];if(Math.abs(q.x-a.x)<q.h[0]+R&&Math.abs(q.z-a.z)<q.h[2]+R&&Math.abs(q.y-a.y)<q.h[1]+R){W.hurt(q,400,dx,5,dz);break;}}}for(const e of this.G.enemies)if(e.alive&&!e.craft&&!e.drop)for(let i=0;i<n;i++)if(this.pt[i].distanceTo(v.set(e.x,e.cy,e.z))<r+.6+this.rr[i]){e.hurt(260,dx*4,12,dz*4);break;}}
  update(dt){const G=this.G,fx=G.fx,K=this.K;this.T+=dt*(this.ice>0?.1:1);this.flash=Math.max(0,this.flash-dt*6);this.link=Math.max(0,(this.link||0)-dt*4);this.at+=dt;this.r.flash=this.flash;
    if(!this.alive){this.back(dt);return;}
    if(this.zap>0){this.zap-=dt;if(Math.random()<dt*24&&this.N>3){const a=this.pt[Math.random()*this.N|0],b=this.pt[Math.random()*this.N|0];if(a.distanceTo(b)<12)fx.bolt(a.x,a.y,a.z,b.x,b.y,b.z);}}if(this.ice>0)this.ice-=dt;
    if(this.wound)this.squeeze(dt);else if(!this.blocked())this.fight(dt);else if(this.prey)this.release();
    this.nodes(dt);this.spots();this.bump();if(this.hsOk&&!this.shy&&(this.gl=(this.gl||0)-dt)<0){this.gl=.16;fx.light(this.x,this.cy,this.z,this.plate.hp>0?0xff8a30:0xff5a14,(this.plate.hp>0?34:60)*this.rad*.6,.24,9+this.rad*3);}
    if(this.plate.hp<=0&&Math.random()<dt*16)fx.sparks(this.x,this.cy,this.z,0,.1,0,2,[1,.6,.2],6*this.rad);if(this.plate.hp<=0&&Math.random()<dt*7)fx.light(this.x,this.cy,this.z,0xff7a24,16*this.rad,.16,5+this.rad*4);}
  // a severed stump pulls back out of its hole
  back(dt){if(this.wound){this.nodes(dt);this.spots();return;}this.k=clamp(this.at/1.6,0,1);this.goal.copy(this.root).addScaledVector(this.dir,-this.ext-2);this.gd.copy(this.dir);const q=this.pt[Math.min(this.J,this.N-1)];if(this.N>this.J&&Math.random()<dt*40)this.G.fx.sparks(q.x,q.y,q.z,0,0,0,4,[1,.6,.25],9);this.ease(this.at<.35?1:3.4,dt);this.wob=.09*(1-this.k)+.03;this.nodes(dt);this.spots();if(this.at>2.6)this.gone=true;}
  squeeze(dt){const o=this.o;if(this.k<1){this.k=Math.min(1,this.k+dt/(o.grow||4));return;}this.sqT=(this.sqT??rnd(2,4))-dt;if(this.sqT<0){this.sqT=o.beat||5;this.sqA=1;}this.sqA=damp(this.sqA||0,0,1.4,dt);const was=this.sq||0;this.sq=smooth(1,.72,this.sqA)*smooth(0,.6,this.sqA)*1.5;if(this.sq>.5&&was<=.5)o.crush?.(this);}
  // the player can't walk through it
  bump(){const p=this.G.player;if(!p.alive||this.prey)return;const air=this.G.space.on;for(let i=0;i<this.N;i++){const q=this.pt[i],R=this.rr[i]+.42,dx=p.x-q.x,dz=p.z-q.z;if(Math.abs(dx)>R||Math.abs(dz)>R)continue;const dy=clamp(q.y,p.y+.1,p.y+1.8)-q.y,d=Math.hypot(dx,dy,dz);if(d<R&&d>.001){const k=(R-d)/d;if(air){p.x+=dx*k;p.y+=dy*k;p.z+=dz*k;}else{const h=Math.hypot(dx,dz)||1;p.x+=dx/h*(R-d)*.8;p.z+=dz/h*(R-d)*.8;}}}}
  fight(dt){const G=this.G,W=G.world,p=G.player,fx=G.fx,a=this.at,T=this.tip,agg=G.diff.agg;this.cd-=dt;this.wob=damp(this.wob??.05,.05,2,dt);const px=p.x+p.vx*.15,pz=p.z+p.vz*.15;
    const ring=(x,z,r,k)=>{fx.add(P.RING,x,.07,z,0,0,0,.045,r,r,4*k,1,5*k,.9);};
    switch(this.act){
      case'in':{ // through the hole, straight across the room, then it looks round
        this.open=damp(this.open,1,3,dt);this.goal.copy(this.root).addScaledVector(this.dir,7.5);this.goal.y=Math.max(4.5,this.goal.y*.8+1);this.gd.copy(this.dir);this.wob=.08;this.ease(a<.5?7:3,dt);if(a<.5)this.smash(4,.5,this.dir.x*9,this.dir.z*9);if(a>.5&&!this.did){this.did=1;this.say('krakRoar',.9);}if(a>1.5)this.go('hover');break;}
      case'hover':{this.open=damp(this.open,.35+.2*Math.sin(this.T*2),4,dt);const dx=this.root.x-p.x,dz=this.root.z-p.z,l=Math.hypot(dx,dz)||1,R=Math.min(6.5,l*.6);this.inRoom(px+dx/l*R+Math.sin(this.T*.9)*2.2,pz+dz/l*R+Math.cos(this.T*.7)*2.2,this.goal);this.goal.y=5+Math.sin(this.T*1.3)*.9;this.gd.set(p.x-T.x,p.y+1-T.y,p.z-T.z).normalize();this.ease(2.3,dt);
        if(this.cd<0&&p.alive&&!p.held&&G.state==='play'){const d=Math.hypot(p.x-this.root.x,p.z-this.root.z),far=d>this.reach+2,o=far?['throw','spit','throw']:['slam','slam','sweep','grab','throw','spit'];if(this.K.carry>0&&a>.4)o.push('drop','drop');const k=pick(o.filter(q=>q!==this.old)),hog=this.K.arms.some(e=>e!==this&&e.alive&&!e.wound&&/slam|sweep|grab/.test(e.act)&&e.at<1);if(hog){this.cd=.4;break;}this.old=k;this.go(k);if(k==='sweep')this.sd=pick([-1,1]);if(k!=='drop')this.say('tele',1.2);if(k==='slam')this.say('slamUp');}break;}
      case'slam':{const w=.8/Math.sqrt(agg);this.wind=a<w?1:0;if(a<w){if(a<w*.72)this.inRoom(px,pz,this.goal,1);this.goal.y=Math.min((this.o.room?.h||12)-2.5,8.6);this.gd.set(0,-1,0);this.ease(7,dt);this.open=damp(this.open,.05,8,dt);ring(this.goal.x,this.goal.z,2.9,.4+a);}
        else if(!this.did){this.goal.y=.7;this.tip.x=damp(T.x,this.goal.x,30,dt);this.tip.z=damp(T.z,this.goal.z,30,dt);T.y-=dt*62;this.td.set(0,-1,0);if(T.y<=.75){T.y=.75;this.did=1;this.land();}}
        else{this.goal.set(T.x,.75,T.z);this.wob=.02;if(a>w+1.25){this.go('hover');this.cd=rnd(.7,1.6)/agg;}}break;}
      case'sweep':{const w=.95/Math.sqrt(agg),dx=p.x-this.root.x,dz=p.z-this.root.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*this.sd,nz=dx/l*this.sd;this.wind=a<w?1:0;if(a<w){this.bx=p.x;this.bz=p.z;this.nx=nx;this.nzz=nz;this.inRoom(p.x-nx*9,p.z-nz*9,this.goal,1.2);this.goal.y=1.15;this.gd.set(nx*.9+dx/l*.5,-.12,nz*.9+dz/l*.5).normalize();this.ease(6,dt);this.open=damp(this.open,1,6,dt);if(T.y<1.9&&Math.random()<dt*50)fx.sparks(T.x,.1,T.z,0,.5,0,6,[1,.7,.3],8);
            for(let i=0;i<7;i++){const q=-8+i*2.7;fx.streak(this.bx+nx*q,.07,this.bz+nz*q,nx*1.9,.001,nz*1.9,.07,4,1,5,.8);}}
          else{const k=(a-w)/.5;if(!this.did){this.did=1;this.hitP=0;this.say('swish',2);this.sx=T.x;this.sz=T.z;}if(k<1.1){T.x=lerp(this.sx,this.bx+this.nx*9.5,k);T.z=lerp(this.sz,this.bz+this.nzz*9.5,k);T.y=1.15;const r=this.o.room;if(r){T.x=clamp(T.x,r.x+1,r.x+r.w-1);T.z=clamp(T.z,r.z+1,r.z+r.d-1);}this.goal.copy(T);this.smash(5,.5,this.nx*16,this.nzz*16);if(Math.random()<dt*60)fx.sparks(T.x,.15,T.z,this.nx,.4,this.nzz,6,[1,.7,.3],10);
              if(!this.hitP&&p.tilt<.5&&p.y<2)for(let i=0;i<7;i++)if(this.near(i,.75)){this.hitP=1;p.hurt(22,T.x,T.z);p.vx+=this.nx*15;p.vz+=this.nzz*15;p.vy=4;G.shake(.6);G.sound('bonk',this,1.5);break;}}
            else{this.goal.y=2.2;this.ease(3,dt);if(k>2.6){this.go('hover');this.cd=rnd(.6,1.4)/agg;}}}break;}
      case'grab':{const w=.75/Math.sqrt(agg);if(a<w){this.wind=1;this.open=damp(this.open,1.25,7,dt);const dx=T.x-p.x,dz=T.z-p.z,l=Math.hypot(dx,dz)||1;this.inRoom(p.x+dx/l*5.5,p.z+dz/l*5.5,this.goal);this.goal.y=2.7;this.gd.set(p.x-T.x,p.y+1-T.y,p.z-T.z).normalize();this.ease(6,dt);this.g1=V(p.x+p.vx*.16,1.1,p.z+p.vz*.16);ring(p.x,p.z,1.3,.5+a);}
        else if(!this.prey&&a<w+.3){this.wind=0;this.goal.copy(this.g1);this.ease(20,dt);if(this.near(0,1)&&p.alive&&p.inv<=0&&!(p.dive&&p.dive.t<.3)&&!p.held){this.prey=true;this.pull=0;p.held=this;p.dive=null;p.hurt(7,T.x,T.z);this.gt=0;if(!p.alive){this.release();break;}this.say('rexJaw',1);this.say('bonk');G.shake(.5);if(!this.K.told){this.K.told=1;G.say('Shoot your way free');}}}
        else if(this.prey){this.gt+=dt;this.open=damp(this.open,.12,14,dt);const c=this.o.room;this.inRoom(lerp(T.x,c?c.x+c.w/2:T.x,.03)+Math.sin(this.gt*13)*.5,lerp(T.z,c?c.z+c.d/2:T.z,.03)+Math.cos(this.gt*11)*.5,this.goal,3);this.goal.y=6;this.gd.set(Math.sin(this.gt*9)*.3,-1,Math.cos(this.gt*8)*.3).normalize();this.ease(5,dt);p.x=T.x+this.td.x*.9;p.z=T.z+this.td.z*.9;p.y=Math.max(0,T.y+this.td.y*.9-1);p.vx=p.vy=p.vz=0;p.tilt=.25;if(Math.random()<dt*30)fx.sparks(p.x,p.y+1,p.z,0,0,0,3,[1,.8,.4],6);if(this.gt>.5&&this.did<1){this.did=1;p.hurt(5,T.x,T.z);}if(this.gt>1.1&&this.did<2){this.did=2;p.hurt(5,T.x,T.z);}
          if(this.gt>1.9||!p.alive){this.release(true);this.say('swish',1.5);this.go('hover');this.cd=1.6;}}
        else{this.wind=0;this.open=damp(this.open,.1,16,dt);if(a>w+1.1){this.go('hover');this.cd=rnd(.6,1.2)/agg;}}break;}
      case'throw':{if(a<.55){const r=this.o.room;if(!this.did){this.did=1;this.inRoom(lerp(this.root.x,p.x,.42),lerp(this.root.z,p.z,.42),this.goal,3);}this.goal.y=.5;this.gd.set(0,-1,0);this.open=damp(this.open,1,9,dt);this.ease(8,dt);}
        else if(a<1.35){if(this.did===1){this.did=2;this.open=.35;const s=this.slab={p:V(),q:new THREE.Quaternion().random(),v:V(),w:V(),s:rnd(.9,1.2),held:this,t:9};this.K.slabs.push(s);this.say('clampOn',1);this.say('break',1.4);G.shake(.3,this);fx.decal(T.x,.014,T.z,0,1,0,3.4,1);for(let i=0;i<14;i++)W.chunk(T.x,.2,T.z,rnd(-4,4),rnd(2,7),rnd(-4,4),rnd(.1,.4),0x5c5f60,i%2);fx.smoke(T.x,.3,T.z,6,1.3,.25);}
          this.goal.y=7;this.gd.set(p.x-T.x,p.y+1-T.y,p.z-T.z).normalize();this.ease(5,dt);ring(p.x,p.z,1.8,.4+a*.4);}
        else{if(this.slab){const s=this.slab,t=clamp(Math.hypot(p.x-T.x,p.z-T.z)/20,.5,1);this.slab=null;s.held=null;s.v.set((p.x+p.vx*t*.55-s.p.x)/t,(.6-s.p.y)/t+9*t,(p.z+p.vz*t*.55-s.p.z)/t);s.w.set(rnd(-7,7),rnd(-4,4),rnd(-7,7));this.say('swish',2);this.tv.copy(this.td);}this.goal.copy(T).addScaledVector(this.gd,1.5);this.open=damp(this.open,1.1,14,dt);this.ease(6,dt);if(a>1.9){this.go('hover');this.cd=rnd(.8,1.7)/agg;}}break;}
      case'spit':{this.open=damp(this.open,1.15,8,dt);this.gd.set(p.x-T.x,p.y+1-T.y,p.z-T.z).normalize();this.inRoom(T.x,T.z,this.goal);this.goal.y=4.4;this.ease(4,dt);if(a<.7){this.wind=1;fx.streak(T.x+this.td.x*6,T.y+this.td.y*6,T.z+this.td.z*6,this.td.x*11,this.td.y*11,this.td.z*11,.03,3,.6,5,.8);fx.add(P.GLOW,T.x+this.td.x*.6,T.y+this.td.y*.6,T.z+this.td.z*.6,0,0,0,.05,a*1.2,.2,5,1.6,9);}
        else{this.wind=0;this.shots=1;this.sh=(this.sh||0)-dt;if(this.sh<0&&this.did<14){this.sh=.085;this.did++;const s=.07*G.diff.spread,d=this.td,x=d.x+rnd(-s,s),y=d.y+rnd(-s,s),z=d.z+rnd(-s,s),l=Math.hypot(x,y,z);G.shot({x:T.x+d.x*.7,y:T.y+d.y*.7,z:T.z+d.z*.7,dx:x/l,dy:y/l,dz:z/l,v:30,dmg:6,mine:false,col:[.75,.3,1],len:1.1,push:1.4,own:this});fx.muzzle(T.x+d.x*.7,T.y+d.y*.7,T.z+d.z*.7,d.x,d.y,d.z,1,[.7,.35,1]);this.say('eshot',1.1);}if(a>2.2){this.shots=0;this.go('hover');this.cd=rnd(.7,1.5)/agg;}}break;}
      case'drop':{const r=this.o.room;if(!this.did){this.did=1;this.inRoom(r?r.x+r.w*rnd(.3,.7):T.x,r?r.z+r.d*rnd(.25,.75):T.z,this.goal,4);}this.goal.y=5;this.gd.set(0,-1,0);this.ease(3.5,dt);this.open=damp(this.open,a>.8?1.3:0,8,dt);if(a>1&&this.did===1){this.did=2;this.say('crateBurst');for(let i=0;i<Math.min(3,this.K.carry);i++){this.K.carry--;G.spawn(pick(this.K.crew),T.x+rnd(-1.4,1.4),T.z+rnd(-1.4,1.4),{drop:4.5+i}).alert?.();}}if(a>1.6){this.go('hover');this.cd=rnd(.8,1.5);}break;}
      case'reel':{this.open=damp(this.open,1.3,9,dt);this.wob=.16;this.goal.copy(this.root).addScaledVector(this.dir,6);this.goal.x+=Math.sin(a*11)*3;this.goal.z+=Math.cos(a*9)*3;this.goal.y=clamp(5+Math.sin(a*8)*2.5,2,9);this.gd.set(Math.sin(a*9),Math.cos(a*7),Math.cos(a*9)).normalize();this.ease(6,dt);if(a<.05)this.say('krakRoar',1);if(a>1.5){this.go('hover');this.cd=.6;}break;}}
    if(this.slab){const s=this.slab;s.p.copy(T).addScaledVector(this.td,1.5*this.rr[0]/.5*.7);}}
  land(){const G=this.G,fx=G.fx,T=this.tip,p=G.player;this.open=.7;G.sound('slam',this,1.5);G.shake(.85,this);fx.add(P.RING,T.x,.14,T.z,0,0,0,.42,.6,6.6,5,2,6,1);fx.decal(T.x,.014,T.z,0,1,0,4,1);fx.sparks(T.x,.2,T.z,0,.8,0,36,[1,.75,.4],12);for(let i=0;i<12;i++){const k=i*.524;fx.add(P.SMOKE,T.x,.2,T.z,Math.sin(k)*8,.7,Math.cos(k)*8,.9,.45,1.7,.36,.34,.33,.5,-.1,2);}for(let i=0;i<9;i++)G.world.chunk(T.x,.2,T.z,rnd(-5,5),rnd(2,7),rnd(-5,5),rnd(.1,.34),0x55585a,i%2);
    for(const q of[...G.world.props])if(q.alive&&!q.armor&&q.t!=='key'&&q.y-q.h[1]<2.4&&Math.hypot(q.x-T.x,q.z-T.z)<3.3)G.world.hurt(q,260,(q.x-T.x)*3,6,(q.z-T.z)*3);for(const e of G.enemies)if(e.alive&&!e.craft&&Math.hypot(e.x-T.x,e.z-T.z)<3.2)e.hurt(260,(e.x-T.x)*12,12,(e.z-T.z)*12);
    const d=Math.hypot(p.x-T.x,p.z-T.z);if(d<3.1&&p.y<1.6&&p.alive){const k=1-d/4.2;p.hurt(10+20*k,T.x,T.z);p.vx+=(p.x-T.x)/(d||1)*11;p.vz+=(p.z-T.z)/(d||1)*11;p.vy=4.5;}this.o.slam?.(this);}
  draw(){} // the Kraken draws all of its links together
}

// ---------- a severed length of arm ----------
class Chain{
  constructor(K,P0,R,o){this.K=K;this.p=P0;this.r=R;this.o=o;this.t=0;this.q=P0.map(p=>p.clone());this.d=P0.map((p,i)=>i?p.distanceTo(P0[i-1]):0);this.n=P0.map(()=>V(0,0,1));const a=o.axis;P0.forEach((p,i)=>{const k=i/P0.length;if(o.air){v.subVectors(p,a||o.from);if(a)v.x*=.15;v.normalize().multiplyScalar(rnd(.08,.16)+k*.06);this.q[i].sub(v);}else this.q[i].sub(v.set(rnd(-.1,.1),rnd(-.02,.12),rnd(-.1,.1)));});this.z=V(0,0,1);}
  update(dt){const o=this.o,G=this.K.G,P=this.p,Q=this.q,n=P.length,fx=G.fx;this.t+=dt;const h=Math.min(dt,.033),life=o.air?15:5.2,going=!o.air&&this.t>2.3;if(!h)return;
    const tw=this.t<2.6&&!o.quiet?1-this.t/2.6:0;for(let i=0;i<n;i++){const p=P[i],q=Q[i],dx=(p.x-q.x)*.985,dy=(p.y-q.y)*.985,dz=(p.z-q.z)*.985;q.copy(p);p.x+=dx;p.y+=dy;p.z+=dz;if(!o.air)p.y-=18*h*h;if(tw){const a=this.t*17+i*.8,k=(o.air?60*o.k*.2:95)*tw*h*h;p.x+=Math.sin(a)*k;p.z+=Math.cos(a*1.1)*k;if(o.air||p.y<2)p.y+=Math.sin(a*.7)*k*.9;}
      if(going&&o.out){v.subVectors(o.out,p);const l=v.length()||1;p.addScaledVector(v,h*h*130/l);}
      if(!o.air&&!going&&p.y<this.r[i]*.8){p.y=this.r[i]*.8;q.x=lerp(q.x,p.x,.35);q.z=lerp(q.z,p.z,.35);}}
    for(let k=0;k<4;k++)for(let i=1;i<n;i++){v.subVectors(P[i],P[i-1]);const l=v.length()||1;v.multiplyScalar((l-this.d[i])/l*.5);P[i].sub(v);P[i-1].add(v);}
    if(going&&o.out){if(!this.g){this.g=1;G.sound('airRush',null,.6);}for(let i=0;i<n;i++)if(P[i].distanceTo(o.out)<3)this.r[i]=Math.max(.001,this.r[i]*(1-dt*9));if(Math.random()<dt*50){const a=P[Math.random()*n|0];fx.add(P_S,a.x,a.y,a.z,(o.out.x-a.x)*2,(o.out.y-a.y)*2,(o.out.z-a.z)*2,.5,.3,1.2,.5,.52,.55,.3);}}
    const c=P[0];if(this.t<4&&Math.random()<dt*36)fx.sparks(c.x,c.y,c.z,0,0,0,4,[1,.6,.25],7*Math.sqrt(o.k));if(Math.random()<dt*9)fx.smoke(c.x,c.y,c.z,1,.8*o.k,.06);if(this.t>life-1.5)for(let i=0;i<n;i++)this.r[i]*=1-Math.min(1,dt*2.6);if(this.t>life)this.dead=true;}
}
const P_S=P.SMOKE;

// ---------- the whole thing ----------
export class Kraken{
  constructor(G,o={}){this.G=G;const W=this.W=G.world,low=G.g.qn==='low',s=W.scene;if(!kinds){kinds=true;addKind('kraken',small,1);addKind('krakarm',small,1);}
    this.arms=[];this.loose=[];this.bits=[];this.slabs=[];this.carry=0;this.crew=['trooper','trooper','hunter'];this.pos=V();this.face=V(0,0,1);this.shut=[];
    const mat=this.mat=uber(SURF.armor,{ns:.6,rim:true,detail:!low});mat.envMapIntensity=1.5;this.im={};const lod=Geo.lod;
    const add=(n,f,cap,sh=true,far=0)=>{Geo.lod=low||far?1:0;const g=f(low);Geo.lod=lod;const m=new THREE.InstancedMesh(g,mat,cap);m.setColorAt(0,col.set(0xffffff));m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=sh;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);s.add(m);this.im[n]=m;};
    add('link',link,760);add('linkF',link,760,false,1);this.near=low?0:G.g.qn==='medium'?11:20;add('shut',jointShut,12);add('open',jointOpen,12);add('hub',hub,26);add('finger',finger,80);add('talon',talon,80);add('slab',slab,8);add('plate',plate,48);add('lid',lid,8,false);
    this.g=new THREE.Group();this.g.visible=false;const b=this.bodyM=new THREE.Mesh(body(low),mat);b.frustumCulled=false;this.g.add(b);
    this.eu={look:{value:V(0,0,1)},side:{value:V(1,0,0)},t:{value:0},pup:{value:.3},heat:{value:0},hurt:{value:0},pw:{value:0},dead:{value:0}};this.ball=new THREE.Mesh(new THREE.SphereGeometry(14,low?32:56,low?24:40),new THREE.ShaderMaterial({uniforms:this.eu,...EYE}));this.ball.frustumCulled=false;this.g.add(this.ball);{const h=new Geo(.3);h.ball(0,0,5,7,C.hot,GL(3.4),{s:24,t:16});for(let i=0;i<7;i++)h.ring(0,0,5,7.6,.4,i%2?C.steel:0xffd0a0,i%2?CH:GL(2.4),{s:28,rx:i*.45,ry:i*.9});for(let i=0;i<9;i++){const a=i*TAU/9;h.cyl(Math.sin(a)*12,Math.cos(a)*12,3,.8,.5,10,C.steel,DK,{rz:-a,s:8});}this.heart=new THREE.Mesh(h.build(),mat);this.heart.visible=false;this.g.add(this.heart);}s.add(this.g);
    (W.off||=[]).push(()=>{mat.dispose();this.ball.material.dispose();});
    this.eye=new Eye(this);this.wave=new Float32Array(CROWN);this.reach=0;this.wp=Array.from({length:30},()=>V());this.look=V(0,0,1);this.pup=.3;this.pw=0;this.beam=null;this.T=0;this.shakeX=0;
    const K=this,Pt=(nm,j,f)=>({nm,j,k:j[0],get max(){return 1;},get hp(){return f();}});this.tally={aG:1,aH:1,aC:1,aO:1};
    this.boss={n:'kraken',alive:false,t:{boss:'The Kraken',h:0},r:this.eye.r,get x(){return K.pos.x;},get z(){return K.pos.z;},y:0,parts:{g:Pt('Gun deck',['aG'],()=>K.tally.aG),h:Pt('Hold',['aH'],()=>K.tally.aH),c:Pt('Reactor',['aC'],()=>K.tally.aC),o:Pt('Hull',['aO'],()=>K.tally.aO),e:Pt('Eye',['eye'],()=>K.eye.hp/K.eye.max)},max:1,get hp(){const q=K.tally;return Math.max(.001,(q.aG+q.aH+q.aC+q.aO)*.13+.48*K.eye.hp/K.eye.max);}};}
  place(p,f){if(p)this.pos.copy(arr(p));if(f)this.face.copy(arr(f)).normalize();this.g.position.copy(this.pos);this.g.quaternion.setFromUnitVectors(v.set(0,0,1),this.face);this.g.updateMatrixWorld(true);}
  get shown(){return this.g.visible;}set shown(k){this.g.visible=k;}
  // where arm i leaves the body
  socket(i,o=V(),z=3){const a=i*TAU/CROWN;return o.set(Math.sin(a)*ROOT_R,Math.cos(a)*ROOT_R,z).applyMatrix4(this.g.matrixWorld);}
  arm(o){const a=new Arm(this,o);this.arms.push(a);this.G.enemies.push(a);return a;}
  live(f){return this.arms.filter(a=>a.alive&&(!f||f(a)));}
  // an arm's line round the outside of the ship: from the body, across the gap, then winding along the hull toward the tail
  wrap(ship,i,{x0=112,x1=-170,turns=1.1,r=5,ax=[0,-14,0]}={}){const s=this.socket(i),a0=Math.atan2(s.z-ax[2],s.y-ax[1]),L=[s.toArray()],n=30,R=[];this.socket(i,v,16);L.push(v.toArray());const H={};
    for(let k=0;k<=n;k++){const q=k/n,x=lerp(x0,x1,q),a=a0+turns*TAU*q;let m=0;for(const da of[-.12,0,.12]){const dy=Math.cos(a+da),dz=Math.sin(a+da);H.t=300;H.c=null;ship.ray(x,ax[1]+dy*260,ax[2]+dz*260,0,-dy,-dz,H);if(H.c)m=Math.max(m,260-H.t);}R.push(clamp(m||38,34,150));}
    for(let p=0;p<3;p++)for(let k=1;k<n;k++)R[k]=Math.max(R[k]*.9,(R[k-1]+R[k]+R[k+1])/3);
    for(const[q,x]of[[.35,196],[.75,158]]){const r0=lerp(ROOT_R,R[0]+r,q)+20*Math.sin(q*3.1);L.push([x,ax[1]+Math.cos(a0)*r0+(1-q)*(s.y-ax[1]-Math.cos(a0)*ROOT_R),ax[2]+Math.sin(a0)*r0]);}
    for(let k=0;k<=n;k++){const q=k/n,a=a0+turns*TAU*q,rr=R[k]+r*lerp(.75,.45,q);L.push([lerp(x0,x1,q),ax[1]+Math.cos(a)*rr,ax[2]+Math.sin(a)*rr]);}return L;}
  // ---- every frame ----
  update(dt){const G=this.G,fx=G.fx,p=G.player;this.T+=dt;for(let i=this.loose.length-1;i>=0;i--){const c=this.loose[i];c.update(dt);if(c.dead)this.loose.splice(i,1);}
    for(let i=this.bits.length-1;i>=0;i--){const b=this.bits[i];b.t-=dt;b.v.y-=b.g*dt;b.p.addScaledVector(b.v,dt);q4.setFromAxisAngle(v.copy(b.w).normalize(),b.w.length()*dt);b.q.premultiply(q4);if(b.g&&b.p.y<.25&&b.v.y<0){b.p.y=.25;b.v.multiplyScalar(.35);b.v.y*=-.6;b.w.multiplyScalar(.3);}if(b.t<=0)this.bits.splice(i,1);}
    for(let i=this.slabs.length-1;i>=0;i--){const s=this.slabs[i];s.t-=dt;if(s.held){if(!s.held.alive){s.held=null;s.v.set(0,0,0);}else continue;}s.v.y-=18*dt;s.p.addScaledVector(s.v,dt);q4.setFromAxisAngle(v.copy(s.w).normalize(),s.w.length()*dt);s.q.premultiply(q4);const hit=p.alive&&Math.hypot(s.p.x-p.x,s.p.y-p.y-1,s.p.z-p.z)<1.6;if(s.p.y<.5||hit||s.t<0){this.slabs.splice(i,1);G.explode(s.p.x,Math.max(.4,s.p.y),s.p.z,3,62,[.7,.5,.35]);for(let k=0;k<22;k++)this.W.chunk(s.p.x,Math.max(.4,s.p.y),s.p.z,rnd(-6,6),rnd(1,7),rnd(-6,6),rnd(.15,.5),0x5c5f60,k%2);}}
    this.arms=this.arms.filter(a=>!a.gone);this.eye.step(dt);if(this.burstOn)this.sh.update(dt);if(this.heart.visible){const k=1+.12*Math.pow(Math.abs(Math.sin(this.T*3.4)),6);this.heart.scale.setScalar(k);this.heart.rotation.z+=dt*.8;if((this.hg=(this.hg||0)-dt)<0){this.hg=.12;G.fx.light(this.pos.x+this.face.x*20,this.pos.y+this.face.y*20,this.pos.z+this.face.z*20,0xff6a20,5000,.2,90);}}}
  matrix(P,i,n,sgn,nz,r,o){Y.subVectors(P[Math.max(0,i-1)],P[Math.min(n-1,i+1)]).multiplyScalar(sgn).normalize();Z.copy(nz);X.crossVectors(Y,Z).normalize();Z.crossVectors(X,Y);return o.makeBasis(X,Y,Z).scale(S3.set(r,r*1.02,r)).setPosition(P[i]);}
  // links well away from the camera, for their size, use a plainer shape and cast no shadow
  put(n,m,k=1,r=1,g=1,b=1){if(n==='link'){const e=m.elements,c=this.G.cam.position,s=Math.hypot(e[0],e[1],e[2])*Math.max(5,this.near);if((e[12]-c.x)**2+(e[13]-c.y)**2+(e[14]-c.z)**2>s*s)n='linkF';}const q=this.im[n],i=q.count;if(i>=q.instanceMatrix.count)return;q.setMatrixAt(i,m);const c=q.instanceColor.array;c[i*3]=k*r;c[i*3+1]=k*g;c[i*3+2]=k*b;q.count=i+1;}
  // the arms that are not holding anything: they hang round the eye and feel the air. wave[i] is how much of arm i is left, 0 to 1
  waveAt(i,len){const t=this.T,a=i*TAU/CROWN,n=Math.min(30,Math.max(3,Math.round(len*28))),P=this.wp;let x=Math.sin(a)*ROOT_R,y=Math.cos(a)*ROOT_R,z=1,th=.35+.25*Math.sin(t*.5+i*1.9),ph=0;const rx=Math.sin(a),ry=Math.cos(a);
    for(let k=0;k<n;k++){P[k].set(x,y,z).applyMatrix4(this.g.matrixWorld);const r=this.waveR(k);th+=.055+.05*Math.sin(t*.8-k*.3+i*2.1)-.05*this.reach*(k>6?1:0);ph+=.07*Math.sin(t*.63-k*.25+i*1.3);const s=r*GAP,o=Math.sin(th)*s,f=Math.cos(th)*Math.cos(ph)*s,q=Math.sin(ph)*s;x+=rx*o+ry*q;y+=ry*o-rx*q;z+=f;}return n;}
  waveR(k){return lerp(4.6,1.5,k/29);}
  waving(M){for(let i=0;i<CROWN;i++){if(this.wave[i]<=.02)continue;const n=this.waveAt(i,this.wave[i]),P=this.wp;Z.copy(this.face);w.copy(this.face);for(let k=0;k<n;k++){this.matrix(P,k,n,-1,w,this.waveR(k),M);if(k===n-1&&this.wave[i]>.9){M.scale(S3.set(1.25,1.25,1.25));this.claw(M,.6+.4*Math.sin(this.T*1.3+i),1);}else this.put('link',M,1);}}}
  // the free arms come off as loose chains
  shed(i,o={}){if(this.wave[i]<=.02)return;const n=this.waveAt(i,this.wave[i]);this.loose.push(new Chain(this,this.wp.slice(0,n).map(p=>p.clone()),this.wp.slice(0,n).map((_,k)=>this.waveR(k)),{air:true,axis:this.pos,from:this.pos,k:4,...o}));this.wave[i]=0;}
  // the body comes apart
  burst(){if(!this.sh){this.mk();}const S=this.sh;this.bodyM.visible=false;this.sm.visible=true;this.ball.visible=this.heart.visible=false;this.burstOn=true;for(const b of S.b){const c=b.c,l=Math.hypot(c.x,c.y)||1,k=rnd(.5,1.3);S.free(b,c.x/l*rnd(14,46)*k,c.y/l*rnd(14,46)*k,(c.z+60)*.22*k+rnd(-14,14),.9,{heat:rnd(.5,1.25)});}for(let i=0;i<CROWN;i++)this.shed(i);}
  mk(){const g=this.bodyM.geometry,{g:G2,piv}=shatterGeo(g,16,(x,y,z)=>Math.floor(Math.atan2(x,y)*2.2)+','+Math.floor((z+6*Math.sin(x*.2))/22)+','+(Math.hypot(x,y)>26?1:0));this.sh=new Shards(piv,null);this.sm=new THREE.Mesh(G2,shardMat(uber(SURF.armor,{ns:.6,detail:false}),this.sh,1));this.sm.frustumCulled=false;this.sm.visible=false;this.g.add(this.sm);(this.W.off||=[]).push(()=>this.sh.dispose());}
  claw(m,open,k){this.put('hub',m,k);for(let i=0;i<3;i++){mA.makeRotationY(i*TAU/3).setPosition(0,0,0);mB.makeTranslation(0,.35,.95).multiply(m4.makeRotationX(open*.75-.05));mA.multiply(mB).premultiply(m);this.put('finger',mA,k);mB.makeTranslation(0,1.9,0).multiply(m4.makeRotationX(-.35-.75*(1-Math.min(1,open))-.2));mA.multiply(mB);this.put('talon',mA,k);}}
  draw(dt){for(const k in this.im)this.im[k].count=0;const M=new THREE.Matrix4(),far=this.G.space.on||this.G.far;
    for(const a of this.arms){if(a.hide)continue;const n=a.N,s=a.wound?-1:1;for(let i=0;i<n;i++){if(!a.alive&&(a.wound?i>=a.J:i<=a.J))continue;const end=a.wound?i===n-1:i===0;this.matrix(a.pt,i,n,s,a.nz[i],a.rr[i],M);if(a.alive&&i===a.J){const k=1+a.flash*2.5,w=a.rr[i]*.06*Math.sin(a.T*9);M.scale(S3.set(1.12+w,1.12,1.12+w));if(a.plate.hp>0)this.put('shut',M,k);else this.put('open',M,k*(1+.35*Math.sin(a.T*11)));}else if(end&&a.alive){M.scale(S3.set(1.25,1.25,1.25));this.claw(M,a.open,1+a.flash*.7);}else this.put('link',M,1+a.link*.8,a.ice>0?.5:1,a.ice>0?1.2:1,a.ice>0?2:1);}}
    if(this.g.visible)this.waving(M);
    for(const c of this.loose){const n=c.p.length;c.z.set(0,1,.1);for(let i=0;i<n;i++){u.subVectors(c.p[Math.min(n-1,i+1)],c.p[Math.max(0,i-1)]).normalize();c.z.addScaledVector(u,-c.z.dot(u));if(c.z.lengthSq()<1e-3)c.z.set(.3,.2,1);c.z.normalize();if(c.r[i]<.01)continue;this.matrix(c.p,i,n,-1,c.z,c.r[i],M);if(i===n-1){M.scale(S3.set(1.25,1.25,1.25));this.claw(M,.5+.5*Math.sin(c.t*9),.8);}else this.put('link',M,.8);}}
    for(const b of this.bits)this.put('plate',M.compose(b.p,b.q,S3.setScalar(b.s*Math.min(1,b.t))),1);for(const s of this.slabs)this.put('slab',M.compose(s.p,s.q,S3.setScalar(s.s)),1);
    if(this.g.visible&&!this.burstOn){const e=this.eye;for(let i=0;i<8;i++){const a=i*TAU/8,k=clamp(e.lidA*1.12-(i%2)*.1,0,1);M.makeRotationZ(-a).multiply(mA.makeTranslation(0,17.4,2)).multiply(mB.makeRotationZ(Math.PI)).multiply(m4.makeRotationX(k*2.15)).premultiply(this.g.matrixWorld);this.put('lid',M,1+e.r.flash*.6);}}
    for(const k in this.im){const m=this.im[k];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;}}}
}

// ---------- the eye ----------
class Eye{
  constructor(K){const G=this.G=K.G,d={easy:.75,normal:1,hard:1.25}[G.opt.diff]||1;this.K=K;Object.assign(this,{n:'krakarm',craft:true,boss:true,void:true,alive:true,state:'idle',x:0,y:0,cy:0,z:0,h:40,rad:13,vx:0,vy:0,vz:0,wind:0,shots:0,ice:0,zap:0,yaw:0,tilt:0,hsOk:false,r:{flash:0,k:{kind:'craft'},root:{scale:{x:1}}},t:{boss:'Eye',h:3},lid:0,lidA:0,heat:0,floor:0,hp:9500*d,max:9500*d,pts:0,armed:false});
    this.hs=[{j:'eye',p:V(),r:0,part:null,m:1,head:false},{j:'lid',p:V(),r:0,part:null,m:.03}];const e=this;this.mark={n:'The eye',h:[1,1,1],get x(){return e.x;},get y(){return e.cy;},get z(){return e.z;},get hp(){return Math.max(0,e.hp);},max:this.max,get alive(){return e.alive;}};}
  alert(){} unhand(){} draw(){} update(){}
  join(){if(!this.G.enemies.includes(this))this.G.enemies.push(this);this.armed=true;this.state='fight';}
  down(){}
  hurt(d,ix,iy,iz,head,part,m=1){if(!this.armed||!this.alive||m<.1||this.lidA<.45)return;this.hp=Math.max(this.floor*this.max,this.hp-d);this.r.flash=Math.max(this.r.flash,.5);this.took=(this.took||0)+d;if(Math.random()<.3){const k=this.hs[0];this.G.fx.sparks(k.p.x+this.K.face.x*13+rnd(-5,5),k.p.y+rnd(-6,6),k.p.z+this.K.face.z*13+rnd(-5,5),this.K.face.x,this.K.face.y,this.K.face.z,8,[.8,.5,1],22);}if(this.hp<=0){this.alive=false;this.onDead?.();}}
  blastHurt(d,x,y,z){if(Math.hypot(x-this.x,y-this.cy,z-this.z)<22)this.hurt(d,0,0,0);}
  step(dt){const K=this.K,p=K.G.player,U=K.eu;this.lidA=damp(this.lidA,this.lid,this.lid>this.lidA?4:9,dt);this.r.flash=Math.max(0,this.r.flash-dt*4);this.x=K.pos.x;this.cy=K.pos.y;this.z=K.pos.z;this.y=this.cy-1;const s=this.lidA>.45&&this.armed&&this.alive;this.hs[0].p.copy(K.pos);this.hs[0].r=s?14:0;this.hs[1].p.copy(K.pos);this.hs[1].r=this.armed?(s?0:16.5):0;this.hsOk=K.g.visible&&this.armed;
    w.set(p.x,p.y+1,p.z).sub(K.pos).normalize();if(K.stare)w.copy(K.stare).sub(K.pos).normalize();K.look.lerp(w,1-Math.exp(-dt*(K.slow||4))).normalize();
    // keep the pupil inside the socket
    const d=K.look.dot(K.face);if(d<.72){K.look.addScaledVector(K.face,.72-d+.02).normalize();}q4.copy(K.g.quaternion).invert();U.look.value.copy(K.look).applyQuaternion(q4);U.t.value=K.T;K.pup=damp(K.pup,K.wantPup??.26,5,dt);U.pup.value=K.pup+.012*Math.sin(K.T*2.3);U.heat.value=damp(U.heat.value,this.heat,4,dt);U.pw.value=K.pw;U.hurt.value=clamp(1.15*(1-this.hp/this.max)-.05,0,1);}
}
