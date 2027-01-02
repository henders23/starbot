// A miniature city that comes apart. 1 unit is about 150 m, so the player robot, at its normal size, is a giant.
// Every building is a few instanced boxes. cut() splits one at any height and hands the top to a Fall, which topples,
// hits its neighbours and brings them down too. Nothing here knows about the mission; js/kaiju/play.js drives it.
import * as THREE from '../../vendor/three.module.min.js';
import {U,uber} from '../gfx.js';
import {Geo} from '../geo.js';
import {rnd,pick,clamp,seeded,smooth} from '../util.js';
import {P} from '../fx.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
export const QUAY=-12,CITY=.07,SEA=.02,BED=-.62;
// what the giant stands on: the city, the sea bed, and a bank of broken quay between them
export const floorAt=z=>BED+(CITY-BED)*smooth(QUAY-1.5,QUAY+.2,z);

// ---------- materials ----------
// sky light, the planet's haze, and a soft hole in anything that stands between the camera and the giant
export const PV={value:new THREE.Vector3(0,0,-.01)};
export function aired(m,key,o={}){const see=o.see!==false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uAmb:U.uAmb,uFog:U.uFog,uGr:U.uGr,uTime:U.uTime,uPv:PV},o.u||{});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+(o.vh||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.v||''))
      .replace('#include <project_vertex>','#include <project_vertex>\nvec4 wpq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpq=instanceMatrix*wpq;\n#endif\nvWP=(modelMatrix*wpq).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform vec3 uAmb,uPv;uniform vec4 uFog;uniform sampler2D uGr;uniform float uTime;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}'+(o.fh||''))
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+(see?'{vec3 vp=-vViewPosition;float lp=length(uPv),al=dot(vp,uPv)/lp;if(al<lp-.45){float q=length(vp-uPv*(al/lp));if(smoothstep(.85,.4,q)*.95>fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}}':''))
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(o.color||''))
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.rough||''))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(o.glow||''))
      .replace('#include <lights_fragment_maps>','{vec3 wN=inverseTransformDirection(normal,viewMatrix);reflectedLight.indirectDiffuse+=uAmb*(.75+.35*wN.y)*diffuseColor.rgb;}\n#include <lights_fragment_maps>')
      .replace('#include <opaque_fragment>','{float fd=length(vViewPosition);outgoingLight=mix(outgoingLight,uFog.rgb,1.-exp(-fd*uFog.w*(1.+.6*exp(-max(vWP.y,0.)*.5))));}\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>'kai-'+key;return m;}

// aI: seed, height of the piece's foot above the building's foot, damage, which ends are torn (1 top, 2 bottom). A seed over 10 has no windows
const wall=lit=>aired(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:.12,envMapIntensity:.45,side:THREE.DoubleSide}),'wall'+lit,{
  vh:'attribute vec4 aI;varying vec3 vL,vSz;varying vec4 vI;varying vec3 vNo;',
  v:'#ifdef USE_INSTANCING\nvSz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\nvL=position*vSz;vI=aI;vNo=abs(normal);',
  fh:'varying vec3 vL,vSz;varying vec4 vI;varying vec3 vNo;float win,on,face,slab;',
  color:`float jn=hh(floor(vL.xz*19.)+vI.x)*.6+hh(floor(vL.xz*47.))*.4;
    if(mod(vI.w,2.)>.5&&vSz.y-vL.y<jn*min(.22,vSz.y*.5))discard;if(vI.w>1.5&&vL.y<jn*min(.16,vSz.y*.4))discard;
    vec3 q=vL;q.y+=vI.y;float sd=fract(vI.x);face=step(vNo.y,.5);float ux=vNo.x>vNo.z?q.z:q.x,st=floor(sd*4.);
    vec2 dn=st<1.?vec2(19.,24.):st<2.?vec2(9.,27.):st<3.?vec2(34.,15.):vec2(14.,20.),c=vec2(ux*dn.x+.5,q.y*dn.y),id=floor(c),fr=fract(c),fw=fwidth(c);
    vec2 lo=st<1.?vec2(.18,.26):st<2.?vec2(.05,.34):st<3.?vec2(.3,.07):vec2(.1,.2);vec2 a=smoothstep(lo-fw,lo+fw,fr)*(1.-smoothstep(1.-lo-fw,1.-lo+fw,fr));float det=1.-smoothstep(.4,1.2,max(fw.x,fw.y));
    win=mix((1.-2.*lo.x)*(1.-2.*lo.y),a.x*a.y,det)*face*step(vI.x,10.);slab=step(.92,fract(q.y*dn.y/8.+sd));win*=1.-slab;on=step(${(1-lit).toFixed(2)},mix(hh(id+sd*91.),hh(floor(id/vec2(5.,1.))+sd*17.),.4));
    vec2 gq=(vNo.y>.5?q.xz:vec2(ux,q.y))*.9+sd*7.;float gr=texture2D(uGr,gq).g,g2=texture2D(uGr,gq*4.3).g,dirt=smoothstep(.45,.95,gr)*.45+smoothstep(.5,0.,q.y)*.25;
    if(vI.x>10.)diffuseColor.rgb*=.8+.2*mix(.55,step(.45,fract(ux*26.)),1.-smoothstep(.15,.5,fwidth(ux)*26.))*face;
    diffuseColor.rgb*=(1.-dirt)*(.8+.4*g2)*mix(vec3(1.),vec3(.1,.13,.16),win);
    float bn=texture2D(uGr,gq*2.3+.3).g*.55+texture2D(uGr,gq*9.).g*.45,so=smoothstep(.95-vI.z*.75,1.05-vI.z*.6,bn+.25)*step(.01,vI.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.018,.016),so*.92);on*=1.-step(.3,so);win*=1.-so*.6;
    bool inn=!gl_FrontFacing;if(inn){diffuseColor.rgb=vec3(.05,.045,.04)*(.5+step(.3,fract(q.y*dn.y*.5)));win=0.;on=0.;}`,
  rough:'roughnessFactor=mix(roughnessFactor*(.8+.3*g2),.14,win);',
  glow:`totalEmissiveRadiance+=mix(vec3(1.,.55,.22),vec3(.6,.82,1.),step(.8,hh(id.yx+3.)))*mix(${(lit*.75).toFixed(2)},on,det)*win*1.15;
    {float fl=vI.z*step(.35,vI.z);float f1=step(.72,hh(floor(id/vec2(2.,1.))+sd*33.))*(.6+.4*sin(uTime*(7.+5.*hh(id))+hh(id)*9.));totalEmissiveRadiance+=vec3(3.,.75,.1)*f1*fl*a.x*a.y*det*face*(inn?.5:1.)*.9;
    float eg=(mod(vI.w,2.)>.5?smoothstep(.4,.1,vSz.y-vL.y):0.)+(vI.w>1.5?smoothstep(.3,.08,vL.y):0.);totalEmissiveRadiance+=vec3(2.6,.62,.08)*eg*smoothstep(.5,.75,g2)*(inn?1.3:.7);}`});

// ---------- instanced pieces that can be added and taken away ----------
const OFF=new THREE.Matrix4().makeScale(0,0,0),C=new THREE.Color(),M=new THREE.Matrix4(),M2=new THREE.Matrix4(),V=new THREE.Vector3(),W=new THREE.Vector3(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),ONE=new THREE.Vector3(1,1,1);
export class Pool{
  constructor(scene,geo,mat,cap,o={}){this.cap=cap;this.n=0;this.freeL=[];this.ring=o.ring;const g=o.attr?geo.clone():geo;this.at={};if(o.attr)for(const k in o.attr){const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*o.attr[k]),o.attr[k]);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);this.at[k]=a;}
    const m=this.im=new THREE.InstancedMesh(g,mat,cap);m.count=0;m.frustumCulled=false;m.castShadow=o.shadow!==false;m.receiveShadow=true;m.setColorAt(0,C.set(0xffffff));scene.add(m);}
  add(mat,col=0xffffff,at){let i=this.freeL.pop();if(i===undefined){if(this.n<this.cap)i=this.n++;else if(this.ring)i=this.rg=((this.rg??-1)+1)%this.cap;else return -1;}this.im.count=this.n;this.im.setMatrixAt(i,mat);this.im.setColorAt(i,C.set(col));if(at)for(const k in at)this.set(i,k,at[k]);this.im.instanceMatrix.needsUpdate=this.im.instanceColor.needsUpdate=true;return i;}
  move(i,mat){if(i<0)return;this.im.setMatrixAt(i,mat);this.im.instanceMatrix.needsUpdate=true;}
  set(i,k,v){if(i<0)return;const a=this.at[k];a.array.set(v,i*a.itemSize);a.needsUpdate=true;}
  tint(i,r,g,b){if(i<0)return;this.im.setColorAt(i,C.setRGB(r,g,b));this.im.instanceColor.needsUpdate=true;}
  drop(i){if(i<0)return;this.im.setMatrixAt(i,OFF);this.im.instanceMatrix.needsUpdate=true;this.freeL.push(i);}
}

// ---------- shapes ----------
export function truss(g,a,b,w,col,m=MT,n){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),L=A.distanceTo(B),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()),old=g.base;
  const m4=new THREE.Matrix4().compose(A,q,ONE);g.base=old?old.clone().multiply(m4):m4;const t=w*.16;for(const s of[-1,1])for(const u of[-1,1])g.box(s*w/2,L/2,u*w/2,t,L,t,col,m,{b:t*.2});n=n||Math.max(2,Math.round(L/w));const d=L/n,hy=Math.hypot(d,w),an=Math.atan2(w,d);
  for(let i=0;i<n;i++){const y=(i+.5)*d,s=i%2?1:-1;for(const u of[-1,1])g.box(0,y,u*w/2,t*.6,hy,t*.6,col,m,{rz:s*an,b:t*.1}).box(u*w/2,y,0,t*.6,hy,t*.6,col,m,{rx:s*an,b:t*.1});}g.base=old;return g;}
function craneG(){const g=new Geo(5),Y=0xa87418,D=0x24282b,R=0x8a2c18;for(const x of[-.34,.34]){for(const z of[-.26,.3])truss(g,[x,0,z],[x*.86,1.35,z*.8],.085,Y);g.box(x,.05,.02,.13,.1,.78,D,DK,{b:.02}).box(x*.93,.62,.02,.05,.06,.6,Y,MT,{b:.01});}
  g.box(0,1.35,.02,.8,.09,.62,R,MT,{b:.02}).box(0,1.46,.22,.34,.2,.3,0x6c7274,MT,{b:.03});truss(g,[0,1.45,.6],[0,1.5,-1.5],.15,Y);truss(g,[0,1.45,.05],[0,2.05,.1],.12,Y);for(const z of[-1.35,-.75])g.cyl(0,1.76,(z+.1)/2,.01,.01,Math.hypot(z-.1,.55),D,DK,{rx:-Math.atan2(z-.1,.55)+Math.PI,s:5});
  g.box(0,1.36,-.85,.13,.1,.18,D,DK,{b:.02}).cyl(-.03,1.1,-.85,.005,.005,.46,D,DK,{s:4}).cyl(.03,1.1,-.85,.005,.005,.46,D,DK,{s:4}).box(0,.86,-.85,.3,.1,.12,0x2c5a6c,MT,{b:.01}).box(.16,1.3,.1,.1,.12,.12,0xffd090,GL(1.6));for(const z of[-1.5,.1])g.ball(0,z<0?1.62:2.1,z,.022,0xff3018,GL(7),{s:6,t:5});return g.build();}
function roofG(R){const g=new Geo(4),c=[0x6c7274,0x4a4e50,0x8a8c88];for(let i=0;i<7;i++){const w=.1+R()*.2,d=.1+R()*.2;g.box((R()-.5)*.65,.04,(R()-.5)*.65,w,.06+R()*.08,d,c[i%3],MT,{b:.01});}g.cyl(.18,.1,-.2,.07,.07,.16,0x7c8080,MT,{s:12}).cyl(-.24,.22,.2,.008,.014,.44,0x9aa0a4,CH,{s:5}).ball(-.24,.45,.2,.018,0xff3018,GL(7),{s:6,t:4}).cyl(-.2,.14,-.22,.005,.007,.26,0x9aa0a4,CH,{s:5});return g.build();}
function pileG(R){const g=new Geo(3),hs=[0x59544c,0x3c3833,0x6e675c,0x2a2826,0x7c7468];for(let i=0;i<34;i++){const a=R()*6.28,r=Math.sqrt(R())*.52,s=(.05+R()*R()*.2)*(1.2-r),m4=i%4?[.1,.9,0]:DK;g.add(new THREE.BoxGeometry(s,s*(.3+R()*.5),s*(.5+R())),Math.cos(a)*r,.02+Math.max(0,.5-r)*.7*R(),Math.sin(a)*r,hs[i%5],m4,(R()-.5)*1.5,R()*6,(R()-.5)*1.5);}for(let i=0;i<7;i++)g.add(new THREE.BoxGeometry(.008,.25+R()*.3,.008),(R()-.5)*.6,.14,(R()-.5)*.6,0x5a3a26,DK,(R()-.5)*2,0,(R()-.5)*2);for(let i=0;i<4;i++)g.add(new THREE.BoxGeometry(.04,.02,.03),(R()-.5)*.6,.05,(R()-.5)*.6,0xff5a14,GL(2.2),0,R()*6,0);return g.build();}

// ---------- the city ----------
const K={plain:[0x8a8378,0x716e6a,0x9a958a,0x5e6468,0x7c6a58,0x86796a,0x565a60],glass:[0x4c5a66,0x3c4854,0x5c6a70],box:[0x8a3a22,0x2c5a6c,0x8a6a24,0x4c5a3c,0x6c6c6a,0x7a2a2a]};
export class City{
  constructor(w){this.w=w;this.fx=w.fx;this.things=[];this.falls=[];this.total=0;this.down=0;this.hot=[];const s=w.scene,low=w.gfx.qn==='low',R=this.R=seeded(20);this.low=low;
    const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),cyl=new THREE.CylinderGeometry(.5,.5,1,22,1).translate(0,.5,0);
    const at={aI:4};this.mat=wall(.26);this.box=new Pool(s,box,this.mat,2600,{attr:at});this.cyl=new Pool(s,cyl,this.mat,160,{attr:at});
    const mp=this.mp=uber(w.gfx.armor,{detail:false,ns:.6,chip:'.51'});this.roof=new Pool(s,roofG(R),mp,420,{shadow:false});this.crane=new Pool(s,craneG(),mp,14);this.pile=new Pool(s,pileG(R),mp,low?190:360,{ring:true,shadow:!low});
    this.ash=new Uint8Array(128*92);this.ashT=new THREE.DataTexture(this.ash,128,92,THREE.RedFormat);this.ashT.magFilter=this.ashT.minFilter=THREE.LinearFilter;(w.off||=[]).push(()=>this.ashT.dispose());
    this.ground();this.water();this.build();}
  // one building: tiers are [pool,x,z,y,w,h,d,colour,seed]
  thing(o){const t={alive:true,dmg:0,inst:[],kind:'tower',...o};t.max=t.hp;t.h0=t.h;t.vol=t.w*t.d*t.h;if(!t.free)this.total+=t.vol;this.things.push(t);return t;}
  tier(t,pool,x,y,z,w,h,d,col,seed){M.compose(V.set(x,y,z),Q.identity(),W.set(w,h,d));const i={pool,m:M.clone(),x,y,z,w,h,d,col,a:[seed,y-CITY,0,0]};i.i=pool.add(M,col,pool.at.aI?{aI:i.a}:null);t.inst.push(i);return i;}
  tower(x,z,w,d,h,o={}){const R=this.R,t=this.thing({x,z,w,d,h,hp:60+h*w*d*150,...o}),sd=R()+(o.nowin?10:0),pal=o.col?[o.col]:R()<.35?K.glass:K.plain,col=pal[R()*pal.length|0];let y=CITY,a=w,b=d,left=h;const n=o.tiers||(h>1.6?3:h>.8&&R()<.6?2:1);
    for(let i=0;i<n;i++){const q=i===n-1?left:left*(.45+R()*.2);this.tier(t,o.round?this.cyl:this.box,x+(i?(R()-.5)*(w-a)*.5:0),y,z+(i?(R()-.5)*(d-b)*.5:0),a,q,b,col,sd);y+=q;left-=q;a*=.68+R()*.16;b*=.68+R()*.16;}
    if(!o.bare&&h>.35&&R()<(this.low?.35:.75)){const l=t.inst.at(-1),k=Math.min(l.w,l.d);M.compose(V.set(l.x,y,l.z),Q.setFromAxisAngle(W.set(0,1,0),R()<.5?0:Math.PI),W.set(l.w,k*(.5+R()*.8),l.d));t.inst.push({pool:this.roof,m:M.clone(),x:l.x,y,z:l.z,w:l.w,h:.05,d:l.d,i:this.roof.add(M,0xffffff),solid:1});}
    return t;}
  build(){const R=this.R,keep=[[0,12,3.4,3.4],[-17,17,5.4,4.4],[17,16.5,5.6,4.2],[0,27.5,8,5.5],[23,-7.5,5,4]],free=(x,z,m)=>!keep.some(([a,b,c,d])=>Math.abs(x-a)<c+m&&Math.abs(z-b)<d+m);
    for(let bx=-7;bx<=7;bx++)for(let bz=0;bz<11;bz++){const x=bx*3.7,z=-8.2+bz*3.7;if(!free(x,z,.9))continue;const q=Math.hypot(x*.8,z-7),H=.34+3*Math.exp(-q*q/105)+.5*R(),r=R(),S=1.5;
      if(r<.3&&q<15){this.tower(x,z,1.5+R()*.5,1.4+R()*.5,H*(1+R()*.45));for(const s of[-1,1])this.tower(x+s*1.24,z+(R()-.5)*1.6,.46,.55,.3+R()*.5);}
      else if(r<.72){for(const a of[-1,1])for(const b of[-1,1])if(R()<(this.low?.72:.95))this.tower(x+a*.76,z+b*.76,.95+R()*.4,.95+R()*.4,Math.max(.25,H*(.4+R()*.85)));}
      else if(r<.9)for(const a of[-1,0,1])for(const b of[-1,0,1]){if(R()<(this.low?.55:.88))this.tower(x+a*1.03,z+b*1.03,.66+R()*.2,.66+R()*.2,Math.max(.2,H*(.28+R()*.5)));}
      else{this.tower(x,z,2.6,1.1,.34+R()*.2,{nowin:true,col:0x6a7074,tiers:1});this.tower(x-.6,z+1.1,1.2,.7,.5+R()*.4);this.tower(x+.8,z+1.1,.5,.5,H,{round:true});}}
    // the three yards
    const hq=this.hq=this.thing({name:'Shipyard tower',x:0,z:12,w:2.3,d:2.3,h:5.6,hp:1700,kind:'mark',pts:9e5});let y=CITY;for(const[a,h,c]of[[3.1,.5,0x5e6468],[2.3,2.1,0x4c5a66],[1.8,1.6,0x566470],[1.2,1,0x4c5a66],[.6,.4,0x8a8378]]){this.tier(hq,this.box,0,y,12,a,h,a,c,.27);y+=h;}
    for(const s of[-1,1])for(const u of[-1,1])this.tier(hq,this.box,s*1.16,CITY+.5,12+u*1.16,.22,2.5,.22,0x8a3a22,11);M.compose(V.set(0,y,12),Q.identity(),W.set(.9,1.8,.9));hq.inst.push({pool:this.roof,m:M.clone(),x:0,y,z:12,w:.5,h:.05,d:.5,i:this.roof.add(M),solid:1});
    const fu=this.fusion=this.thing({name:'Fusion plant',x:-17,z:17,w:2.5,d:2.5,h:1.9,hp:900,kind:'mark',boom:4.2,pts:1.4e6});this.tier(fu,this.cyl,-17,CITY,17,2.6,.7,2.6,0x6c7274,11.2);this.tier(fu,this.cyl,-17,CITY+.7,17,1.9,.85,1.9,0x9a958a,11.4);this.tier(fu,this.cyl,-17,CITY+1.55,17,1,.35,1,0x8a3a22,11.1);
    for(const[a,b]of[[-3.2,-2.6],[3.2,-2.4],[-3.1,2.5],[3.2,2.6]])this.tower(-17+a,17+b,1.1,1.1,2.1,{round:true,nowin:true,col:0x9a958a,tiers:2,bare:true,smoke:1});for(const[a,b]of[[0,-3.2],[0,3.3]])this.tower(-17+a,17+b,2.4,.9,.5);
    const fo=this.foundry=this.thing({name:'Engine foundry',x:17,z:16.5,w:5.2,d:2.6,h:1.25,hp:900,kind:'mark',boom:2.6,pts:1.1e6});for(const s of[-1,0,1])this.tier(fo,this.box,17+s*1.75,CITY,16.5,1.65,1.05+.2*(s===0),2.6,[0x6e3a28,0x5e6468,0x6e3a28][s+1],11.3);
    for(let i=0;i<4;i++)this.tower(14.6+i*1.6,19.3,.5,.5,2.5+R()*.8,{round:true,nowin:true,col:i%2?0x8a3a22:0x86796a,tiers:1,bare:true,smoke:1});for(let i=0;i<4;i++)this.tower(14.6+i*1.6,13.5,1.2,.9,.4+R()*.4);
    // waterfront: cranes, container stacks, fuel
    this.cranes=[-20,-12.5,-5,5,12.5,19.5].map((x,i)=>{const t=this.thing({name:'Crane',x,z:QUAY+.75,w:.8,d:.8,h:2.05,hp:110,kind:'crane',pts:4e5});M.compose(V.set(x,CITY,QUAY+.75),Q.identity(),W.set(1.15,1.15,1.15));t.inst.push({pool:this.crane,m:M.clone(),x,y:CITY,z:t.z,w:.8,h:2.3,d:.8,i:this.crane.add(M),solid:1});return t;});
    for(let i=0;i<(this.low?26:46);i++){const x=-25+R()*44,z=QUAY+1.9+R()*.9;if(this.cranes.some(c=>Math.abs(c.x-x)<1))continue;const n=1+(R()*3|0),t=this.thing({x,z,w:.5,d:.2,h:n*.1,hp:5,kind:'box'});for(let j=0;j<n;j++)this.tier(t,this.box,x+(R()-.5)*.04,CITY+j*.1,z,.5,.1,.2,K.box[R()*6|0],12);}
    for(let i=0;i<14;i++){const x=20+(i%5)*1.5+(i>9?.7:0),z=-9.6+(i/5|0)*1.9;this.tower(x,z,1,1,.55+R()*.25,{round:true,nowin:true,col:0xb8b2a4,tiers:1,bare:true,kind:'fuel',boom:1.7,hp:30});}
    for(const x of[-23.5,-16,-8.7,0,8.7,16]){const t=this.thing({x,z:-15.2,w:1.1,d:5.4,h:.1,hp:15,kind:'pier'});this.tier(t,this.box,x,-.16,-15.2,1,.26,5.4,0x5e5a52,11);for(let j=0;j<3;j++)this.tier(t,this.box,x+(R()-.5)*.5,.1,-13.6-j*1.5,.34,.1,.16,K.box[R()*6|0],12);}
    // the city goes on past where you can walk
    const far=this.far=new Pool(this.w.scene,new THREE.BoxGeometry(1,1,1).translate(0,.5,0),this.mat,620,{attr:{aI:4},shadow:false});for(let i=0,left=this.low?260:520;i<2400&&left>0;i++){const a=-.55+R()*4.25,r=34+R()*R()*60,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z<QUAY+1.5||Math.abs(x)<31&&z<33)continue;const h=(.4+R()*R()*3.6)*(r<60?1:1.5),a1=.9+R()*1.6,a2=.9+R()*1.6,g=this.w.land,L=g?[g(x-a1/2,z-a2/2),g(x+a1/2,z-a2/2),g(x-a1/2,z+a2/2),g(x+a1/2,z+a2/2)]:[0],y=Math.min(...L)-.15;if(Math.max(...L)-y>.5)continue;left--;M.compose(V.set(x,y,z),Q.identity(),W.set(a1,h+Math.max(...L)-y,a2));far.add(M,pick(K.plain),{aI:[R(),0,0,0]});}}
  // streets, with traffic that never knows when to leave
  ground(){const m=aired(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:.05,envMapIntensity:.3}),'street',{see:false,u:{uAsh:{value:this.ashT}},fh:'uniform sampler2D uAsh;float car;',
      color:`vec2 p=vWP.xz;p.y+=8.2+1.85;vec2 b=mod(p+vec2(1.85,0.),3.7),e=min(b,3.7-b);float rd=step(min(e.x,e.y),.3),g1=texture2D(uGr,vWP.xz*.21).g,g2=texture2D(uGr,vWP.xz*1.7).g;bool vx=e.x<e.y;float al=vx?p.y:p.x,ac=vx?e.x:e.y,sg=vx?sign(b.x-1.85):sign(b.y-1.85);
      vec3 ro=vec3(.075,.077,.082)*(.7+.6*g2);ro=mix(ro,vec3(.5,.42,.2),step(ac,.012)*step(.5,fract(al*3.))*.7);ro=mix(ro,vec3(.34),step(abs(ac-.285),.012));
      vec3 bl=mix(vec3(.058,.056,.053),vec3(.066,.063,.058),step(.5,fract(floor(vWP.x*6.)*.5+floor(vWP.z*6.)*.5)));vec2 pk=floor((p+vec2(1.85,0.))/3.7);if(hh(pk+4.)>.86)bl=mix(vec3(.03,.045,.018),vec3(.05,.055,.025),g2);
      float ash=texture2D(uAsh,vec2(vWP.x/64.+.5,(vWP.z+12.)/46.)).r,g3=texture2D(uGr,vWP.xz*.55).g;ash=smoothstep(.15,.85,ash*(.55+.9*g3));ro=mix(ro,vec3(.02,.017,.014)*(.5+g2),ash*.92);bl=mix(bl,vec3(.03,.024,.019)*(.3+1.5*g2*g3),ash);
      float ed=step(vWP.z,-11.6);diffuseColor.rgb=mix(mix(bl,ro,rd),vec3(.34,.25,.05)*(step(.5,fract(vWP.x*2.+vWP.z*2.))*.8+.2),ed)*(.55+.75*g1)*(1.-.6*ash);
      float cx=al*5.+uTime*1.5*sg,ci=floor(cx),cf=fract(cx);car=(1.-step(.2,ash))*rd*smoothstep(.045,.01,abs(ac-.14))*smoothstep(.3,.42,cf)*smoothstep(.62,.5,cf)*step(.55,hh(vec2(ci,floor((vx?p.x:p.y)/3.7+.5)+sg*7.)));`,
      glow:'totalEmissiveRadiance+=(sg>0.?vec3(1.,.8,.5):vec3(1.,.08,.03))*car*2.6+vec3(1.,.55,.2)*(1.-ash)*rd*smoothstep(.1,0.,length(vec2(fract(al*1.35)-.5,(ac-.3)*1.35)))*.9;'});
    const q=new THREE.Mesh(new THREE.PlaneGeometry(64,46).rotateX(-HP),m);q.position.set(0,CITY,QUAY+23);q.receiveShadow=true;this.w.scene.add(q);
    const g=new Geo(4);g.box(0,-.2,QUAY-.05,64,.53,.16,0x4a4842,[.1,.9,0],{b:.02});for(let i=0;i<64;i++)g.box(-31.5+i,-.12,QUAY-.16,.12,.36,.08,0x23211e,[.05,.9,0],{b:.02});const k=new THREE.Mesh(g.build(),this.mp);this.w.scene.add(k);}
  water(){const look=this.w.look,u=this.wu={t:U.uTime,sun:{value:new THREE.Vector3(...look.sun).normalize()},sc:{value:new THREE.Color(look.sunC)},fog:U.uFog,p:{value:new THREE.Vector4(0,-99,0,0)}};
    const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`varying vec3 w;uniform float t;uniform vec3 sun,sc;uniform vec4 fog,p;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float H(vec2 q){float d=length(q-p.xy);float s=n(q*1.3+t*.2)*.5+n(q*3.1-t*.35)*.3+n(q*7.3+t*.6)*.16+n(q*17.-t)*.07;return s+sin(d*9.-t*5.)*exp(-d*.55)*(.08+p.z*.35);}
      void main(){vec3 v=normalize(cameraPosition-w);float ds=length(cameraPosition-w),e=.03+ds*.004,k=1./(1.+ds*.06);float a=H(w.xz);vec3 N=normalize(vec3(a-H(w.xz+vec2(e,0.)),e*9./k,a-H(w.xz+vec2(0.,e))));
      float f=.03+.97*pow(1.-max(dot(N,v),0.),5.);vec3 r=reflect(-v,N);vec3 sky=mix(fog.rgb*1.1,vec3(.1,.17,.28),smoothstep(0.,.6,r.y));vec3 c=mix(vec3(.012,.034,.042),sky,f);
      c+=sc*pow(max(dot(r,sun),0.),220.)*5.+sc*pow(max(dot(r,sun),0.),18.)*.16;
      float d=length(w.xz-p.xy);float fo=smoothstep(.6,.95,n(w.xz*9.+t*.4)*.35+n(w.xz*23.-t)*.25+exp(-d*1.3)*(.3+p.z*.8))+smoothstep(.8,1.05,n(w.xz*2.3-t*.2)*.45+n(w.xz*11.-t*.5)*.5+smoothstep(-13.1,-12.2,w.z)*.3);c=mix(c,vec3(.62,.6,.56),clamp(fo,0.,.8));
      c=mix(c,fog.rgb,1.-exp(-ds*fog.w*1.6));gl_FragColor=vec4(c,1.);}`});
    const g=new THREE.PlaneGeometry(900,420,1,1).rotateX(-HP).translate(0,SEA,QUAY-.1-210),q=new THREE.Mesh(g,m);q.frustumCulled=false;this.w.scene.add(q);}
  // ---------- damage ----------
  // every standing thing whose footprint is within r of a point and that is taller than y
  near(x,z,r,f,y=-9){for(const t of this.things)if(t.alive&&t.h>y&&Math.abs(t.x-x)<t.w/2+r&&Math.abs(t.z-z)<t.d/2+r)f(t,Math.hypot(Math.max(0,Math.abs(t.x-x)-t.w/2),Math.max(0,Math.abs(t.z-z)-t.d/2)));}
  ray(o,d,max){let T=max,hit=null;for(const t of this.things){if(!t.alive)continue;let a=0,b=T;for(const[p,q,l,h]of[[o.x,d.x,t.x-t.w/2,t.x+t.w/2],[o.y,d.y,0,t.h+CITY],[o.z,d.z,t.z-t.d/2,t.z+t.d/2]]){if(Math.abs(q)<1e-6){if(p<l||p>h)b=-1;continue;}let u=(l-p)/q,v=(h-p)/q;if(u>v)[u,v]=[v,u];a=Math.max(a,u);b=Math.min(b,v);}if(a<b&&a<T){T=a;hit=t;}}return{t:T,hit};}
  hurt(t,dmg,y,dx,dz,o={}){if(!t.alive)return false;t.hp-=dmg;const k=clamp(1-t.hp/t.max,0,1)*.8;if(k>t.dmg){t.dmg=k;for(const i of t.inst)if(i.pool.at.aI){i.a[2]=k;i.pool.set(i.i,'aI',i.a);}}if(t.hp>0)return false;this.fell(t,y,dx,dz,o);return true;}
  // bring one down. y: height of the blow
  fell(t,y,dx,dz,o={}){const l=Math.hypot(dx,dz);if(l<.01){const a=rnd(6.28);dx=Math.cos(a);dz=Math.sin(a);}else{dx/=l;dz/=l;}const was=t.h,tall=t.h/Math.min(t.w,t.d)>.75&&t.h>.42,first=!t.hit;t.hit=true;
    if(first&&!t.free){this.down+=t.vol;if(!o.quiet){this.w.damage+=t.pts||Math.round(9e4*t.vol+2e4);this.on?.(t);}}
    if(o.quiet){this.rubble(t.x,t.z,t.w,t.d,.35);return this.gone(t);}
    if(t.boom){const b=t.boom;t.boom=0;this.gone(t);this.rubble(t.x,t.z,t.w,t.d,.4);this.boom?.(t.x,CITY+.4,t.z,b,t);return;}
    if(t.kind==='box'||t.kind==='pier'){this.gone(t);this.w.game.sound('crateBurst',t,.5);for(let i=0;i<5;i++)this.bit(t.x+rnd(-.5,.5)*t.w,.1,t.z+rnd(-.5,.5)*t.d,dx*2,rnd(.8,2),dz*2,rnd(.05,.11),pick(K.box));this.dust(t.x,.1,t.z,.3,2);return;}
    if(!tall||o.flat)return this.sink(t);
    const q=t.kind==='crane'?0:clamp(y-CITY,.12,t.h*.72);return this.cut(t,q,dx,dz,o);}
  gone(t){t.alive=false;for(const i of t.inst)i.pool.drop(i.i);t.inst=[];this.things.splice(this.things.indexOf(t),1);}
  // split at height q. Returns the falling part, which the giant may also pick up
  cut(t,q,dx,dz,o={}){const up=[],yw=CITY+q;for(const i of[...t.inst]){if(i.solid?(i.y>=yw-.01||t.kind==='crane'):i.y>=yw-.02){up.push(i);t.inst.splice(t.inst.indexOf(i),1);continue;}if(i.y+i.h<=yw+.02)continue;
        const hi=i.h-(yw-i.y),n={...i,y:yw,h:hi,a:[i.a[0],i.a[1]+yw-i.y,Math.max(.55,i.a[2]),(i.a[3]&1)|2]};n.m=new THREE.Matrix4().compose(V.set(i.x,yw,i.z),Q.identity(),W.set(i.w,hi,i.d));n.i=i.pool.add(n.m,i.col,{aI:n.a});up.push(n);
        i.h=yw-i.y;i.a[3]|=1;i.a[2]=Math.max(.6,i.a[2]);i.m.compose(V.set(i.x,i.y,i.z),Q.identity(),W.set(i.w,i.h,i.d));i.pool.move(i.i,i.m);i.pool.set(i.i,'aI',i.a);}
    const f=new Fall(this,t,up,yw,t.h-q,dx,dz);f.score=o.score;if(q<.02||!t.inst.length){this.gone(t);}else{const b=t.inst.reduce((a,i)=>i.y+i.h>a.y+a.h?i:a);M.compose(V.set(b.x,yw-.03,b.z),Q.setFromAxisAngle(W.set(0,1,0),rnd(6.28)),W.set(b.w*.95,.5*Math.min(1,b.w),b.d*.95));t.inst.push({pool:this.pile,m:M.clone(),x:b.x,y:yw,z:b.z,w:b.w,h:.05,d:b.d,i:this.pile.add(M),solid:1});t.h=q;t.hp=t.max=40+q*60;if(Math.random()<.5)this.burn(t.x,yw+.05,t.z,rnd(.12,.24),rnd(12,30));}
    for(let i=0;i<8;i++)this.bit(t.x+rnd(-.5,.5)*t.w,yw,t.z+rnd(-.5,.5)*t.d,dx*rnd(.5,3),rnd(.3,2),dz*rnd(.5,3),rnd(.04,.13));this.dust(t.x,yw,t.z,t.w*.6,4);this.falls.push(f);return f;}
  // straight down into its own footprint
  sink(t){t.alive=false;this.things.splice(this.things.indexOf(t),1);const f={t:0,T:.35+t.h*.5,done:false,update:dt=>{f.t+=dt;const k=f.t/f.T;for(const i of t.inst){M.copy(i.m);M.elements[13]-=t.h*k*k;if(k<1)i.pool.move(i.i,M);}if(Math.random()<dt*22)this.dust(t.x+rnd(-.5,.5)*t.w,CITY+.05,t.z+rnd(-.5,.5)*t.d,.3+t.w*.3,1);if(k>=1){f.done=true;for(const i of t.inst)i.pool.drop(i.i);t.inst=[];this.rubble(t.x,t.z,t.w,t.d,.3+t.h*.25);this.dust(t.x,CITY+.1,t.z,t.w*.7,5,1);}}};this.falls.push(f);for(let i=0;i<6;i++)this.bit(t.x+rnd(-.5,.5)*t.w,t.h*rnd(.3,1),t.z+rnd(-.5,.5)*t.d,rnd(-1.5,1.5),rnd(.3,1.8),rnd(-1.5,1.5),rnd(.04,.11));this.w.game.sound('break',t,1.1);return f;}
  // the outskirts are only scenery: this breaks them off low, for when nobody can see it happen
  stump(){const m=this.far.im,a=this.far.at.aI;for(let i=0;i<this.far.n;i++){const k=rnd(.06,.4),e=m.instanceMatrix.array;e[i*16+4]*=k;e[i*16+5]*=k;e[i*16+6]*=k;a.array[i*4+2]=1;a.array[i*4+3]=1;}m.instanceMatrix.needsUpdate=a.needsUpdate=true;}
  // the morning after, behind the last scene: blackened hills, wreckage on every street and smoke standing over it
  ruin(cx,cz){const g=this.w.rooms?.[0]?.fm?.geometry,c=g?.attributes.color,p=g?.attributes.position;if(c){for(let i=0;i<c.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x-cx,z-cz)+Math.sin(x*.31+Math.sin(z*.23)*2)*9+Math.sin(z*.57+x*.11)*5,k=.16+.84*clamp((d-62)/46,0,1);c.setXYZ(i,c.getX(i)*k,c.getY(i)*k*.96,c.getZ(i)*k*.92);}c.needsUpdate=true;}
    for(let i=0;i<(this.low?110:230);i++){const a=rnd(6.28),r=1.6+Math.sqrt(Math.random())*21,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(z<QUAY+1||Math.abs(x)>30||z>32)continue;const q=rnd(.5,1.9);M.compose(V.set(x,CITY-.01,z),Q.setFromAxisAngle(W.set(0,1,0),rnd(6.28)),W.set(q,rnd(.3,1.5),q*rnd(.6,1.1)));this.pile.add(M,0xffffff);}
    this.plumes=[];for(let i=0;i<(this.low?6:11);i++){const a=rnd(6.28),r=rnd(11,38),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(z>QUAY+2)this.plumes.push([x,Math.max(CITY,this.w.land(x,z)),z,rnd(.7,1.5),0]);}}
  // everything inside a ring: no street is left with its lights on
  char(x,z,r){const a=this.ash;for(let j=0;j<92;j++)for(let i=0;i<128;i++){const n=j*128+i,d=Math.hypot((i+.5)/2-32-x,(j+.5)/2+QUAY-z);if(d<r&&a[n]<190)a[n]=150+((i*7+j*13)%5)*18;}this.ashT.needsUpdate=true;}
  // soot and grit on the streets where something came down
  scorch(x,z,r){const i0=(x/64+.5)*128,j0=(z-QUAY)/46*92,q=r*2;for(let j=Math.max(0,Math.ceil(j0-q));j<=Math.min(91,j0+q);j++)for(let i=Math.max(0,Math.ceil(i0-q));i<=Math.min(127,i0+q);i++){const k=1-Math.hypot(i-i0,j-j0)/q,n=j*128+i;if(k>0)this.ash[n]=Math.min(255,this.ash[n]+k*230);}this.ashT.needsUpdate=true;}
  rubble(x,z,w,d,h=.3){this.scorch(x,z,Math.max(w,d)*.9+.7);M.compose(V.set(x,CITY-.01,z),Q.setFromAxisAngle(W.set(0,1,0),rnd(6.28)),W.set(Math.max(.3,w*1.1),h*1.5,Math.max(.3,d*1.1)));this.pile.add(M,0xffffff);}
  bit(x,y,z,vx,vy,vz,s,col){const b=this.w.chunk(x,y,z,vx*1.6,vy*1.9,vz*1.6,s,col??pick([0x6e675c,0x4a4640,0x86796a,0x2c2a28]),Math.random()<.5?0:1);b.l=rnd(5,13);return b;}
  dust(x,y,z,s,n,ring){const f=this.fx;if(this.low)n=Math.ceil(n*.6);for(let i=0;i<n;i++){const a=rnd(6.28),q=ring?rnd(1.2,2.6):rnd(.1,.6),c=rnd(.13,.23);f.add(P.SMOKE,x+Math.cos(a)*s*.4,y+rnd(.1)*s,z+Math.sin(a)*s*.4,Math.cos(a)*q,rnd(.1,.55),Math.sin(a)*q,rnd(1.6,3.4),s*.5+.08,s*1.5+.3,c*1.15,c*.95,c*.76,.66,0,1.3);}}
  burn(x,y,z,s,l){this.hot.push({x,y,z,s,l,n:0});if(this.hot.length>(this.low?12:24))this.hot.shift();}
  // a shock through the ground: weak buildings close by give way, thrown outward
  quake(x,z,r,dmg,o={}){const L=[];this.near(x,z,r,(t,d)=>L.push([t,d]));for(const[t,d]of L)this.hurt(t,dmg*(1-d/r*.7),CITY+Math.min(t.h*.4,.5),t.x-x,t.z-z,o);}
  raze(f){for(const t of[...this.things])if(t.alive&&f(t))this.fell(t,0,0,0,{quiet:true});}
  update(dt){for(let i=this.falls.length-1;i>=0;i--){const f=this.falls[i];if(!f.held)f.update(dt);if(f.done)this.falls.splice(i,1);}
    if(this.plumes)for(const q of this.plumes)if((q[4]-=dt)<0){q[4]=.16;const s=q[3];this.fx.add(P.SMOKE,q[0]+rnd(-.3,.3),q[1]+.2,q[2]+rnd(-.3,.3),.35,rnd(1.5,2.2)*s,.12,rnd(4,6),s*.7,s*4.2,.045,.04,.037,.62,0,.12);if(Math.random()<.6)this.fx.add(P.FIRE,q[0]+rnd(-.5,.5),q[1]+.1,q[2]+rnd(-.5,.5),0,rnd(.5,1.1),0,rnd(.5,.9),s*.5,s*1.1,2.6,2.6,2.6,1,0,1);}
    const cam=this.w.game.cam.position,k=this.low?3:5;for(let i=this.hot.length-1;i>=0;i--){const h=this.hot[i];h.l-=dt;if(h.l<=0){this.hot.splice(i,1);continue;}if(Math.hypot(h.x-cam.x,h.z-cam.z)>22)continue;h.n+=dt*k;while(h.n>1){h.n--;this.fx.add(P.FIRE,h.x+rnd(-.5,.5)*h.s,h.y,h.z+rnd(-.5,.5)*h.s,rnd(-.05,.05),rnd(.2,.5),0,rnd(.4,.8),h.s*.6,h.s*1.1,2.6,2.6,2.6,1,0,1);if(Math.random()<.4)this.fx.add(P.SMOKE,h.x,h.y+h.s,h.z,.12,rnd(.3,.6),.05,rnd(2.5,4.5),h.s*.7,h.s*2.8,.05,.045,.04,.6);}}
    for(const t of this.things)if(t.smoke&&!t.hit&&Math.random()<dt*.9)this.fx.add(P.SMOKE,t.x,CITY+t.h,t.z,.25,rnd(.3,.5),.1,rnd(3,5),.2,1.1,.5,.48,.46,.4);}
}

// ---------- a building on its way down ----------
export class Fall{
  constructor(c,t,inst,y,h,dx,dz){this.c=c;this.inst=inst;this.h=h;this.w=Math.max(.2,...inst.map(i=>i.solid&&inst.length>1?0:i.w));this.dx=dx;this.dz=dz;this.a=.02;this.av=.12;this.kind='building';this.y0=y;const e=Math.min(t.w,t.d)*.42;this.c0=new THREE.Vector3(t.x,y,t.z);this.p0=new THREE.Vector3(t.x+dx*e,y,t.z+dz*e);this.ax=new THREE.Vector3(dz,0,-dx);this.G=new THREE.Matrix4();this.q=new THREE.Quaternion();this.seen=new Set([t]);this.mass=h*this.w*this.w;
    this.local=inst.map(i=>new THREE.Matrix4().makeTranslation(-t.x,-y,-t.z).multiply(i.m));c.w.game.sound('towerCrush',t,clamp(.4+h*.4,.4,1.2));}
  put(){this.inst.forEach((i,k)=>{M2.multiplyMatrices(this.G,this.local[k]);i.pool.move(i.i,M2);});}
  // where a point s along the height is now
  at(s,o){return o.set(this.c0.x-this.p0.x,s,this.c0.z-this.p0.z).applyQuaternion(this.q).add(this.p0);}
  update(dt){const c=this.c;this.av+=(.35+1.9*Math.sin(Math.min(this.a,1.5)))/Math.max(.6,Math.sqrt(this.h))*dt;this.a+=this.av*dt;this.p0.y=Math.max(CITY,this.p0.y-dt*this.a*.35);this.q.setFromAxisAngle(this.ax,this.a);
    this.G.compose(this.p0,this.q,ONE).multiply(M.makeTranslation(this.c0.x-this.p0.x,0,this.c0.z-this.p0.z));this.put();
    if(Math.random()<dt*14){this.at(rnd(this.h),V);c.dust(V.x,V.y,V.z,this.w*.5,1);c.bit(V.x,V.y,V.z,this.dx,0,this.dz,rnd(.03,.1));}
    for(const k of[1,.66,.35]){this.at(this.h*k,V);const x=V.x,y=V.y,z=V.z;let hit=null;c.near(x,z,this.w*.25,t=>{if(!this.seen.has(t)&&t.h+CITY>y-.05)hit=t;});if(hit){this.seen.add(hit);const big=this.mass>hit.vol*.35;c.hurt(hit,big?9999:60+this.mass*160,Math.max(.15,y*.9),this.dx,this.dz,{score:this.score});c.dust(x,y,z,.5,3);this.av*=big?.82:.5;c.w.game.sound('break',V,.8);if(!big&&this.av<.25){this.smash();return;}}}
    this.at(this.h,V);c.hitFall?.(V.x,V.y,V.z,this.w);if(V.y<CITY+.06||this.a>1.52)this.smash();}
  smash(){if(this.done)return;this.done=true;const c=this.c,n=Math.ceil(this.h/.45);for(const i of this.inst)i.pool.drop(i.i);for(let k=0;k<=n;k++){this.at(this.h*k/Math.max(1,n),V);const x=V.x,y=Math.max(CITY,V.y),z=V.z;c.dust(x,y,z,this.w*.55+.15,3,1);if(y<.5&&z>QUAY)c.rubble(x,z,this.w*rnd(.7,1.1),this.w*rnd(.6,1),.25);for(let j=0;j<4;j++)c.bit(x,y+.05,z,this.dx*rnd(.5,2.5)+rnd(-1,1),rnd(.4,2),this.dz*rnd(.5,2.5)+rnd(-1,1),rnd(.05,.16));
      c.near(x,z,this.w*.3,t=>{if(!this.seen.has(t)){this.seen.add(t);c.hurt(t,80+this.mass*120,CITY+.2,this.dx,this.dz);}});}
    this.at(this.h*.6,V);const G=c.w.game,s=clamp(.15+this.mass*.16,.1,.75);G.shake(s,V);G.sound('boomBig',V,clamp(s*1.4,.3,1));if(Math.random()<.4)c.burn(V.x,CITY+.05,V.z,rnd(.15,.3),rnd(10,24));}
}
