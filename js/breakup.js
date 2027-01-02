// Ships and rooms that come apart.
// Any mesh is cut into pieces once, when it loads. Every piece then has one row in a small data texture, and the
// vertex shader moves it, so a ship breaking into hundreds of pieces is still a single draw call.
//   Shards      the pieces of one mesh
//   Ship        a whole hull: named sections and parts that snap off, holes, hull collision, insides, the final blast
import * as THREE from '../vendor/three.module.min.js';
import {clamp,rnd,pick,seeded} from './util.js';
import {U,uber} from './gfx.js';
import {Geo} from './geo.js';
import {img} from './skins.js';
import {P} from './fx.js';

const v=new THREE.Vector3(),u=new THREE.Vector3(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),I4=new THREE.Quaternion();

// how many creases one ship can have (see Ship.grip)
export const GRIPS=16;
// ---------- pieces ----------
// a body is a rigid group of pieces: one section of a ship, or several still joined together
export class Body{constructor(c=[0,0,0]){this.c=new THREE.Vector3(...c);this.p=this.c.clone();this.v=new THREE.Vector3();this.w=new THREE.Vector3();this.q=new THREE.Quaternion();this.qi=new THREE.Quaternion();this.moving=false;}
  step(dt){if(!this.moving)return;if(this.tr)return this.follow(dt);this.p.addScaledVector(this.v,dt);turn(this.q,this.w,dt);this.qi.copy(this.q).invert();}
  follow(dt){const T=this.tr,c=T.c;T.t+=dt;const k=Math.min(T.t*c.fps,c.n-1),i=Math.min(k|0,c.n-2);this.q.set(...rot(c.cr,0,i,c.n));q0.set(...rot(c.cr,0,i+1,c.n));this.q.slerp(q0,k-i);u.set(...pos(c.cp,0,i,k-i,c.n,T.L)).add(T.at);
    if(T.inv){this.q.invert();u.sub(T.lead).applyQuaternion(this.q).negate().add(T.lead);}if(T.ex)u.addScaledVector(T.ex,T.t*T.t*.5);const was=NV.copy(this.p);this.p.copy(this.c).sub(T.lead).applyQuaternion(this.q).add(u);if(T.B.moving){T.B.out(this.p);this.q.premultiply(T.B.q);}this.qi.copy(this.q).invert();
    if(dt>1e-4)this.v.copy(this.p).sub(was).multiplyScalar(1/dt);if(T.t*c.fps>=c.n-1){q0.set(...rot(c.cr,0,c.n-2,c.n)).invert().premultiply(q1.set(...rot(c.cr,0,c.n-1,c.n)));this.w.set(q0.x,q0.y,q0.z).multiplyScalar(2*c.fps*(T.inv?-1:1));this.tr=null;}}
  out(a){return a.sub(this.c).applyQuaternion(this.q).add(this.p);} // ship space to world
  in(a){return a.sub(this.p).applyQuaternion(this.qi).add(this.c);}}
const turn=(q,w,dt)=>{const l=w.length();if(l>1e-4)q.premultiply(q1.setFromAxisAngle(v.copy(w).multiplyScalar(1/l),l*dt)).normalize();};

export class Shards{
  constructor(piv,body){const n=this.n=piv.length;this.W=Math.min(n,1024);this.H=Math.ceil(n/this.W);this.a=new Float32Array(this.W*this.H*3*4);
    this.tex=new THREE.DataTexture(this.a,this.W,this.H*3,THREE.RGBAFormat,THREE.FloatType);this.u={value:this.tex};this.gp={value:new Float32Array(GRIPS*2)};
    this.b=piv.map((p,i)=>({i,c:new THREE.Vector3(...p),body:typeof body==='function'?body(i):body,free:null,heat:0,sc:1}));this.loose=[];for(const b of this.b)this.write(b);this.tex.needsUpdate=true;}
  write(b){const A=this.a,i=(b.i%this.W)*4+(b.i/this.W|0)*this.W*12,r=this.W*4,f=b.free;let p,q;if(f){p=f.p;q=f.q;}else if(b.body){p=b.body.out(u.copy(b.c));q=b.body.q;}else{p=b.c;q=I4;}
    A[i]=p.x;A[i+1]=p.y;A[i+2]=p.z;A[i+3]=b.sc;A[i+r]=q.x;A[i+r+1]=q.y;A[i+r+2]=q.z;A[i+r+3]=q.w;A[i+r*2]=b.c.x;A[i+r*2+1]=b.c.y;A[i+r*2+2]=b.c.z;A[i+r*2+3]=b.heat;this.dirty=true;}
  at(b,o=new THREE.Vector3()){return b.free?o.copy(b.free.p):b.body?b.body.out(o.copy(b.c)):o.copy(b.c);}
  // let one piece go. o: {g: gravity, floor, life, heat}
  free(b,vx,vy,vz,w=1,o={}){if(b.free)return b.free;const f={p:this.at(b),q:b.body?b.body.q.clone():new THREE.Quaternion(),v:new THREE.Vector3(vx,vy,vz),w:new THREE.Vector3(rnd(-w,w),rnd(-w,w),rnd(-w,w)),g:0,l:1e9,...o};b.free=f;b.heat=o.heat??1;this.loose.push(b);return f;}
  update(dt){const mv=new Set();
    for(let i=this.loose.length-1;i>=0;i--){const b=this.loose[i],f=b.free;if(f.tr){follow(b,f,dt);this.write(b);continue;}f.l-=dt;if(f.l<=0){b.sc=0;this.write(b);this.loose.splice(i,1);continue;}if(f.rest){if(b.heat>.02){b.heat*=1-dt*.3;this.write(b);}continue;}
      f.v.y-=f.g*dt;f.p.addScaledVector(f.v,dt);turn(f.q,f.w,dt);b.heat=Math.max(0,b.heat-dt*.04);if(f.l<1.5)b.sc=f.l/1.5;
      if(f.g&&f.p.y<(f.floor??.3)&&f.v.y<0){f.p.y=f.floor??.3;f.land?.(f,-f.v.y);if(f.v.y<-3){f.v.set(f.v.x*.4,-f.v.y*.16,f.v.z*.4);f.w.multiplyScalar(.3);}else f.rest=true;}
      this.write(b);}
    for(const b of this.b){if(b.free)continue;if(b.body?.moving||b.heat>0){b.heat=Math.max(0,b.heat-dt*.02);this.write(b);}}
    if(this.dirty){this.dirty=false;this.tex.needsUpdate=true;}}
  // hand a piece over to a baked track (see loadBreaks)
  ride(b,tr){if(!b.free){b.free={p:this.at(b),q:new THREE.Quaternion(),v:new THREE.Vector3(),w:new THREE.Vector3(),g:0,l:1e9};this.loose.push(b);}b.free.tr=tr;return b.free;}
  dispose(){this.tex.dispose();}
}
// a track: piece motion simulated ahead of time, stored relative to the section the piece was part of
function follow(b,f,dt){const T=f.tr,c=T.c,pt=T.t;T.t+=dt;const k=Math.min(T.t*c.fps,c.n-1),i=Math.min(k|0,c.n-2),a=k-i,hot=Math.max(b.heat-dt*.04,0);f.p.set(...pos(c.p,T.i,i,a,c.n,T.L)).add(T.at);f.q.set(...rot(c.r,T.i,i,c.n));q0.set(...rot(c.r,T.i,i+1,c.n));f.q.slerp(q0,a);
  if(!T.hot&&f.p.distanceToSquared(u.copy(b.c))>(T.L>1500?900:.3)){T.hot=1;b.heat=1.2;}else b.heat=hot;const B=T.B;if(B.moving||B!==T.B0){B.out(f.p);f.q.premultiply(B.q);}
  if(T.t*c.fps>=c.n-1){ // off the end of the recording: keep drifting the same way
    const e=c.n-1,x=pos(c.p,T.i,e,0,c.n,T.L),y=pos(c.p,T.i,e-1,0,c.n,T.L);f.v.set(x[0]-y[0],x[1]-y[1],x[2]-y[2]).multiplyScalar(c.fps);f.w.set(rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3));if(B.moving)f.v.applyQuaternion(B.q).add(B.v);f.tr=null;}}
const pos=(A,i,k,a,n,L)=>{const o=i*3*n,g=j=>{const s=A[o+j*n+k];return(s+(a?(A[o+j*n+k+1]-s)*a:0))/16000*L;};return[g(0),g(1),g(2)];},rot=(A,i,k,n)=>{const o=i*4*n+k;return[A[o]/32767,A[o+n]/32767,A[o+2*n]/32767,A[o+3*n]/32767];};
export const BREAKS={};
// break-ups baked with Physika (tools/physika). Without them the same calls still work, with simpler motion
export async function loadBreaks(k){if(BREAKS[k])return BREAKS[k];const d=structuredClone((await import('../ships/'+k+'_break.js')).default),un=async(s,c,n)=>{const a=new Int16Array(await new Response(new Blob([raw(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());for(let i=0;i<a.length;i+=n)for(let j=1;j<n;j++)a[i+j]+=a[i+j-1];return a;};
  for(const q of Object.values(d)){q.p=await un(q.p,3,q.n);q.r=await un(q.r,4,q.n);if(q.cp){q.cp=await un(q.cp,3,q.n);q.cr=await un(q.cr,4,q.n);}}return BREAKS[k]=d;}

// make a material move its pieces and glow along fresh tears
export function shardMat(m,S,lit){const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.side=THREE.DoubleSide;
  m.onBeforeCompile=(s,r)=>{old.call(m,s,r);s.uniforms.uPc=S.u;s.uniforms.uGp=S.gp;s.uniforms.uGr=U.uGr;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute float aPc,aEdge;attribute vec4 aGrip,aGripN;uniform vec2 uGp[${GRIPS}];uniform highp sampler2D uPc;varying float vHeat,vDent;varying vec3 vOP;vec3 pcq(vec4 q,vec3 a){return a+2.*cross(q.xyz,cross(q.xyz,a)+q.w*a);}`)
      .replace('#include <beginnormal_vertex>',`ivec2 pcS=textureSize(uPc,0);int pcI=int(aPc+.5),pcX=pcI%pcS.x,pcY=(pcI/pcS.x)*3;vec4 pcP=texelFetch(uPc,ivec2(pcX,pcY),0),pcQ=texelFetch(uPc,ivec2(pcX,pcY+1),0),pcC=texelFetch(uPc,ivec2(pcX,pcY+2),0);
      #include <beginnormal_vertex>
      vec2 gp=uGp[int(clamp(aGrip.w,0.,${GRIPS-1}.)+.5)]*step(.0001,dot(aGrip.xyz,aGrip.xyz)+dot(aGripN.xyz,aGripN.xyz));
      objectNormal=normalize(objectNormal+aGripN.xyz*gp.x);objectNormal=pcq(pcQ,objectNormal);`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vOP=position;vHeat=max(aEdge*pcC.w,(1.-aGripN.w)*gp.y);vDent=clamp(length(aGrip.xyz)*gp.x*.3,0.,1.);transformed=pcq(pcQ,(position+aGrip.xyz*gp.x-pcC.xyz)*pcP.w)+pcP.xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying float vHeat,vDent;varying vec3 vOP;${lit?'':'uniform sampler2D uGr;'}`)
      .replace('vec2 lp=vWP.xz','vec2 lp=vOP.xz').replace('float sy=vWP.y','float sy=vOP.y').replace('#include <lights_physical_fragment>',`if(!gl_FrontFacing)diffuseColor.rgb*=.35;diffuseColor.rgb*=1.-.5*vDent;
      if(vHeat>.01){float hn=texture2D(uGr,vOP.xz*.11+vOP.y*.07).g,hk=clamp((vHeat-.5-hn*.45)*2.2,0.,1.);totalEmissiveRadiance+=mix(vec3(.9,.06,.008),vec3(4.2,1.35,.26),hk*hk)*hk*hk;diffuseColor.rgb*=1.-min(1.,vHeat*1.3)*.8;}
      #include <lights_physical_fragment>`);};
  m.customProgramCacheKey=()=>key+'|shard'+(lit?1:0);return m;}

// split triangles that are longer than `max`, so big flat panels can tear
function tess(g,max){const A=Object.entries(g.attributes),ix=g.index?.array,n=ix?ix.length:g.attributes.position.count,pos=g.attributes.position.array,out=A.map(()=>[]),ti=[],mx=max*max;let cnt=g.attributes.position.count;const extra=A.map(()=>[]);
  const get=(k,i)=>{const[,a]=A[k],s=a.itemSize;if(i<a.count)return[a.array,i*s,s];return[extra[k],(i-a.count)*s,s];};
  const P=i=>{const[a,o]=get(0,i);return[a[o],a[o+1],a[o+2]];},mid=new Map(),m=(i,j)=>{const k=i<j?i+'_'+j:j+'_'+i;let r=mid.get(k);if(r!==undefined)return r;A.forEach((_,t)=>{const[a,o,s]=get(t,i),[b,q]=get(t,j);for(let c=0;c<s;c++)extra[t].push((a[o+c]+b[q+c])/2);});mid.set(k,r=cnt++);return r;};
  const d=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
  const go=(a,b,c,k)=>{const x=P(a),y=P(b),z=P(c),e=d(x,y),f=d(y,z),h=d(z,x),M=Math.max(e,f,h);if(M<mx||k>9){ti.push(a,b,c);return;}if(M===e){const q=m(a,b);go(a,q,c,k+1);go(q,b,c,k+1);}else if(M===f){const q=m(b,c);go(a,b,q,k+1);go(a,q,c,k+1);}else{const q=m(c,a);go(a,b,q,k+1);go(q,b,c,k+1);}};
  if(A[0][0]!=='position')throw Error('position first');for(let i=0;i<n;i+=3)ix?go(ix[i],ix[i+1],ix[i+2],0):go(i,i+1,i+2,0);
  const at={};A.forEach(([k,a],t)=>{const r=new Float32Array(cnt*a.itemSize);for(let i=0;i<a.array.length;i++)r[i]=a.normalized?a.array[i]/65535:a.array[i];r.set(extra[t],a.array.length);at[k]=[r,a.itemSize];});return{at,ti,cnt};}

// cut a mesh. pieceOf(x,y,z,tri) names the piece a triangle belongs to (any key, or null to drop it)
export function shatterGeo(g,max,pieceOf,scale){const{at,ti}=tess(g,max),p=at.position[0],ids=new Map(),piv=[],keys=[],tp=[],keep=[];
  for(let i=0;i<ti.length;i+=3){const a=ti[i]*3,b=ti[i+1]*3,c=ti[i+2]*3,x=(p[a]+p[b]+p[c])/3,y=(p[a+1]+p[b+1]+p[c+1])/3,z=(p[a+2]+p[b+2]+p[c+2])/3,k=pieceOf(x,y,z,i/3);if(k===null)continue;let d=ids.get(k);if(d===undefined){ids.set(k,d=piv.length);piv.push([0,0,0,0]);keys.push(k);}const q=piv[d];q[0]+=x;q[1]+=y;q[2]+=z;q[3]++;tp.push(d);keep.push(ti[i],ti[i+1],ti[i+2]);}
  for(const q of piv){const n=q.pop();q[0]/=n;q[1]/=n;q[2]/=n;}
  // one copy of a vertex for each piece that uses it; vertices shared between pieces are the torn edges
  const vm=new Map(),src=[],vp=[],ix=[],first=new Map(),edge=new Set(),hs=50*(scale||1),pk=i=>Math.round(p[i*3]*hs)+','+Math.round(p[i*3+1]*hs)+','+Math.round(p[i*3+2]*hs);
  for(let i=0;i<keep.length;i++){const s=keep[i],d=tp[i/3|0],k=s*4096+d;let n=vm.get(k);if(n===undefined){vm.set(k,n=src.length);src.push(s);vp.push(d);const e=pk(s),f=first.get(e);if(f===undefined)first.set(e,d);else if(f!==d)edge.add(e);}ix.push(n);}
  const o=new THREE.BufferGeometry();for(const k in at){const[a,s]=at[k],r=new Float32Array(src.length*s);for(let i=0;i<src.length;i++)for(let c=0;c<s;c++)r[i*s+c]=a[src[i]*s+c];o.setAttribute(k,new THREE.BufferAttribute(r,s));}
  o.setAttribute('aPc',new THREE.BufferAttribute(Float32Array.from(vp),1));o.setAttribute('aEdge',new THREE.BufferAttribute(Float32Array.from(src,s=>edge.has(pk(s))?1:0),1));
  o.setIndex(new THREE.BufferAttribute(src.length>65535?Uint32Array.from(ix):Uint16Array.from(ix),1));return{g:o,piv,keys,tp,ix};}

// turn a finished room into pieces. Returns its Shards; the room looks the same until something is freed
export function shatterRoom(w,r,body,size=5){const j=(a,b)=>a+1.1*Math.sin(b*1.9)+.5*Math.sin(b*4.7),{g,piv}=shatterGeo(r.mesh.geometry,3.2,(x,y,z)=>Math.floor(j(x,z+y)/size)+','+Math.floor(j(y,x+z)/size)+','+Math.floor(j(z,x-y)/size));
  const S=new Shards(piv,body);r.mesh.geometry.dispose();r.mesh.geometry=g;r.mesh.material=shardMat(uber(w.gfx.hull,{detail:w.gfx.q.detail}),S,1);r.mesh.frustumCulled=false;r.sh=S;return S;}

// ---------- hull models ----------
export const HULL={};
const raw=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
export async function loadHull(k){if(HULL[k])return HULL[k];const base=new URL('../ships/',import.meta.url).href;
  const[d,...M]=await Promise.all([import('../ships/'+k+'.js').then(x=>x.default),...['c','m','n'].map(s=>img(base+k+'_'+s+'.jpg',1024))]);
  const f=(s,Y,g)=>{const a=new Y(raw(s)),o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=g(a[i]);return o;},[lo,hi]=d.uv,uv=f(d.u,Uint16Array,x=>lo+x/65535*(hi-lo));
  for(let i=0;i<uv.length;i+=2){uv[i]=d.off[0]+uv[i]*d.rep[0];uv[i+1]=d.off[1]+uv[i+1]*d.rep[1];}
  const tx=(i,s)=>{const t=new THREE.Texture(i);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  return HULL[k]={p:f(d.p,Int16Array,x=>x/40000),n:f(d.q,Int8Array,x=>x/127),uv,ix:new(d.big?Uint32Array:Uint16Array)(raw(d.i)),map:tx(M[0],1),m:tx(M[1]),nm:tx(M[2])};}

// the hull up close: the ship's own paint, with scanned metal layered on so it holds up when you are flying past it
const ONE={value:1};
function hullMat(H,gfx){const m=new THREE.MeshStandardMaterial({map:H.map,normalMap:H.nm,roughnessMap:H.m,metalnessMap:H.m,roughness:1,metalness:1,envMapIntensity:.16,vertexColors:!!H.col});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uPow:H.pow||ONE,uDt:{value:gfx.hull.map},uDn:{value:gfx.hull.normal}});
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform float uPow;uniform sampler2D uDt,uDn;uniform vec3 uSunD,uSunC;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 dw=abs(normalize(cross(dFdx(vOP),dFdy(vOP))));dw=step(dw.yzx,dw)*step(dw.zxy,dw);vec2 duv=dw.x>.5?vOP.zy:dw.y>.5?vOP.xz:vOP.xy;float dd=1.-smoothstep(60.,260.,length(vViewPosition));
      vec3 dt=texture2D(uDt,duv*.11).rgb*texture2D(uDt,duv*.023).rgb;diffuseColor.rgb*=mix(vec3(1.),dt*3.2,.75*dd+.15)*vec3(.3,.305,.315);
      // plating: staggered panels with dark seams, each a slightly different grey
      {vec2 pv=duv*vec2(.06,.085);pv.x+=floor(pv.y)*.37;vec2 pi=floor(pv),pf=fract(pv);float ph0=fract(sin(dot(pi,vec2(41.3,17.9)))*9341.7);if(ph0>.6){pf=fract(pf*(ph0>.8?vec2(2.,2.):vec2(3.,1.)));}float ph=fract(sin(dot(pi,vec2(12.7,78.2)))*43758.5),sm=min(min(pf.x,1.-pf.x)*11.8,min(pf.y,1.-pf.y)*5.9),aa=max(fwidth(duv.x)+fwidth(duv.y),.02);diffuseColor.rgb*=(.72+.5*ph)*mix(1.,mix(.28,1.,smoothstep(.06,.06+aa*1.5,sm)),dd);}
      // lit portholes in rows along the decks
      vec2 wc=vec2(dw.x>.5?vOP.z:vOP.x,vOP.y)*vec2(.42,.3)*${((H.win||.42)/.42).toFixed(4)},wi=floor(wc),wf=fract(wc);float wr=fract(sin(dot(wi,vec2(12.99,78.23)))*43758.5),wg=fract(sin(dot(floor(wi/vec2(9.,1.)),vec2(39.3,11.1)))*24634.6);
      float win=dw.y<.5&&wg>.72&&wr>.35?smoothstep(.2,.28,wf.x)*smoothstep(.8,.72,wf.x)*smoothstep(.34,.4,wf.y)*smoothstep(.66,.6,wf.y):0.;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 dn=texture2D(uDn,duv*.11).xyz*2.-1.;normal=normalize(normal+(dw.x>.5?vec3(0.,dn.y,dn.x):dn)*.5*dd);}`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(1.5,1.,.55)*win*(.5+wr)*uPow;'+(H.col?'if(vColor.r>1.01){totalEmissiveRadiance+=max(vColor-1.,0.)*1.5*uPow;diffuseColor.rgb*=.1;}':''))
      .replace('#include <lights_fragment_maps>',`{vec3 wN=inverseTransformDirection(normal,viewMatrix),wV=inverseTransformDirection(geometryViewDir,viewMatrix);float nl=max(dot(wN,uSunD),0.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uSunC*nl*.62+vec3(.05,.055,.07)+vec3(.2,.1,.05)*max(dot(wN,vec3(.9,-.05,.42)),0.))*(1.-metalnessFactor*.55);
        float al=max(material.roughness*material.roughness,.06);reflectedLight.indirectSpecular+=uSunC*material.specularColor*min(D_GGX(al,max(dot(wN,normalize(uSunD+wV)),0.)),6.)*nl*.3;}
        #include <lights_fragment_maps>`);};
  m.customProgramCacheKey=()=>'hull'+(H.win||'');return m;}

// a whole hull in one piece, to be looked at from outside. len in metres, bow toward +x; pow: {value} dims its portholes
export function hullMesh(gfx,kind,len,pow){const H=HULL[kind],m=hullMat(pow?{...H,pow}:H,gfx),old=m.onBeforeCompile,g=new THREE.BufferGeometry(),key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{old.call(m,s,r);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;');};m.customProgramCacheKey=()=>key+'|whole';
  g.setAttribute('position',new THREE.BufferAttribute(H.p.map(a=>a*len),3));g.setAttribute('normal',new THREE.BufferAttribute(H.n,3));g.setAttribute('uv',new THREE.BufferAttribute(H.uv,2));if(H.col)g.setAttribute('color',new THREE.BufferAttribute(H.col,3));g.setIndex(new THREE.BufferAttribute(H.ix,1));
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;return q;}

// plating around rooms that stand proud of the hull, in the hull's own paint. boxes: [x,y,z,w,h,d]. It belongs to section sec of the ship
export function casing(ship,boxes,sec='aft'){const H=HULL[ship.kind],P=[],N=[],V=[],I=[];for(const[x,y,z,w,h,d]of boxes){const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,o=P.length/3;for(let i=0;i<p.count;i++){const X=p.getX(i)+x,Y=p.getY(i)+y,Z=p.getZ(i)+z;P.push(X,Y,Z);N.push(n.getX(i),n.getY(i),n.getZ(i));V.push((Math.abs(n.getX(i))>.5?Z:X)/40,(Math.abs(n.getY(i))>.5?Z:Y)/40);}for(const i of g.index.array)I.push(o+i);}
  const g=new THREE.BufferGeometry(),c=ship.at;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(V,2));g.setAttribute('aPc',new THREE.Float32BufferAttribute(new Float32Array(P.length/3),1));g.setAttribute('aEdge',new THREE.Float32BufferAttribute(new Float32Array(P.length/3),1));g.setIndex(I);
  const S=new Shards([[c.x,c.y,c.z]],ship.body[sec]),m=new THREE.Mesh(g,shardMat(hullMat(H,ship.w.gfx),S));m.frustumCulled=false;ship.group.add(m);ship.sets.push({S,sec:[sec],mesh:m,all:sec});return m;}
// ---------- ships ----------
// Break points agreed with the campaign map, for a ship one unit long with its bow at +0.5.
export const CUTS={guns:.2,reactor:-.04,engine:-.29};
// side parts that can come off on their own: [name, x from, x to, side, how far out]
const SIDE={raider:[['wingL',-.22,.01,-1,.15],['wingR',-.22,.01,1,.15]],escort:[['podL',-.4,.2,-1,.14],['podR',-.4,.2,1,.14]],machine:[['armL',-.2,.1,-1,.14],['armR',-.2,.1,1,.14]],alien:[['finL',-.4,.1,-1,.15],['finR',-.4,.1,1,.15]]};

export class Ship{
  // o: {len, at:[x,y,z], carve:[[x0,y0,z0,x1,y1,z1]] space to leave empty, keep: section that stays still, dense: cuts whose insides get full detail}
  constructor(w,kind,o){const H=HULL[kind],L=this.len=o.len;this.w=w;this.kind=kind;this.o=o;this.at=new THREE.Vector3(...(o.at||[0,0,0]));this.cb=[];this.fires=[];this.R=seeded(77);this.q=[];this.parts={};this.group=new THREE.Group();w.scene.add(this.group);
    const names=['bow','fore','aft','tail'],cx=Object.values(CUTS).map(c=>c*620);const side=SIDE[kind]||[],R=this.R;
    this.secOf=(x,y,z)=>{if(o.sections)return o.sections(x/L,y/L,z/L);const k=620/L;x*=k;y*=k;z*=k;for(const[n,a,b,s,d]of side)if(x>a*620&&x<b*620&&z*s>d*620+2.5*Math.sin(x*.23)+2*Math.sin(y*.31))return n;const j=x+3.5*Math.sin(y*.17+z*.09)+3*Math.sin(z*.23+1)+1.6*Math.sin(y*.61+z*.47);return names[cx.findIndex(c=>j>c)>=0?cx.findIndex(c=>j>c):3];};
    const g=new THREE.BufferGeometry(),p=H.p.map((a,i)=>a*L);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(H.n,3));g.setAttribute('uv',new THREE.BufferAttribute(H.uv,2));if(H.col)g.setAttribute('color',new THREE.BufferAttribute(H.col,3));g.setIndex(new THREE.BufferAttribute(H.ix,1));
    // choose piece centres on the surface, spread over each section
    const T=H.ix.length/3,cen=i=>{const a=H.ix[i*3]*3,b=H.ix[i*3+1]*3,c=H.ix[i*3+2]*3;return[(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3];},sites={};
    for(let i=0;i<(o.pieces||620);i++){const c=cen(R()*T|0),s=this.secOf(...c);(sites[s]||=[]).push(c);}
    const carve=o.carve||[],cut=(x,y,z)=>carve.some(c=>x>c[0]&&x<c[3]&&y>c[1]&&y<c[4]&&z>c[2]&&z<c[5]),at=this.at;
    this.siteOf=(x,y,z)=>{const s=this.secOf(x,y,z),S=sites[s]||[];let b=0,bd=1e9;for(let i=0;i<S.length;i++){const q=S[i],d=(q[0]-x)**2+(q[1]-y)**2*1.3+(q[2]-z)**2;if(d<bd){bd=d;b=i;}}return s+'#'+b;};
    const sh=shatterGeo(g,L*.0387,(x,y,z)=>cut(x+at.x,y+at.y,z+at.z)?null:this.siteOf(x,y,z),620/L);this.cut=cut;
    for(const a of[sh.g.attributes.position.array]){for(let i=0;i<a.length;i+=3){a[i]+=at.x;a[i+1]+=at.y;a[i+2]+=at.z;}}for(const q of sh.piv){q[0]+=at.x;q[1]+=at.y;q[2]+=at.z;}
    this.secs=[...new Set(sh.keys.map(k=>k.split('#')[0]))];this.root=new Body([at.x,at.y,at.z]);this.body={};for(const s of this.secs)this.body[s]=this.root;this.bodies=[this.root];
    this.sec=sh.keys.map(k=>k.split('#')[0]);this.key=new Map(sh.keys.map((k,i)=>[k,i]));this.S=new Shards(sh.piv,i=>this.root);this.mesh=new THREE.Mesh(sh.g,shardMat(hullMat(H,w.gfx),this.S));this.mesh.frustumCulled=false;this.group.add(this.mesh);this.sets=[{S:this.S,sec:this.sec}];
    this.rooms=[];this.grid(sh);this.gut={};if(o.guts!==false)this.guts(o.dense||['guns','reactor']);}
  on(f){this.cb.push(f);return this;}emit(k,d){for(const f of this.cb)f(k,d);}
  // rooms travel with the section they are in
  addRoom(r,S,sec){this.rooms.push({r,S,sec});this.sets.push({S,sec:null,all:sec});}

  // ---- collision against the real triangles, through a coarse grid ----
  grid(sh){const L=this.len,CELL=L/62,p=sh.g.attributes.position.array,ix=sh.ix,n=ix.length/3,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i]);}this.lo=lo;this.hi=hi;const N=this.N=lo.map((a,k)=>Math.floor((hi[k]-a)/(this.cz=L/62))+1),cnt=new Uint32Array(N[0]*N[1]*N[2]+1);
    const each=(f)=>{for(let t=0;t<n;t++){const a=ix[t*3]*3,b=ix[t*3+1]*3,c=ix[t*3+2]*3,r=[];for(let k=0;k<3;k++){r.push(Math.floor((Math.min(p[a+k],p[b+k],p[c+k])-lo[k])/CELL),Math.floor((Math.max(p[a+k],p[b+k],p[c+k])-lo[k])/CELL));}for(let z=r[4];z<=r[5];z++)for(let y=r[2];y<=r[3];y++)for(let x=r[0];x<=r[1];x++)f((z*N[1]+y)*N[0]+x,t);}};
    each(c=>cnt[c+1]++);for(let i=1;i<cnt.length;i++)cnt[i]+=cnt[i-1];const li=new Uint32Array(cnt.at(-1)),w=cnt.slice();each((c,t)=>{li[w[c]++]=t;});Object.assign(this,{cs:cnt,cl:li,tp:sh.tp,tv:p,ti:ix,mark:new Uint32Array(n),mk:0});}
  solidTri(t,B){const b=this.S.b[this.tp[t]];return!b.free&&b.body===B;}
  // shortest hit along a ray, written into H the way World.ray does
  ray(x,y,z,dx,dy,dz,H){for(const B of this.bodies){v.set(x,y,z);u.set(dx,dy,dz);if(B.moving){B.in(v);u.applyQuaternion(B.qi);}this.ray1(v.x,v.y,v.z,u.x,u.y,u.z,H,B);}}
  ray1(x,y,z,dx,dy,dz,H,B){const CELL=this.cz,{lo,hi,N,cs,cl,tv,ti}=this,o=[x,y,z],d=[dx,dy,dz];let t0=0,t1=H.t;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-7){if(o[k]<lo[k]||o[k]>hi[k])return;continue;}let a=(lo[k]-o[k])/d[k],b=(hi[k]-o[k])/d[k];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);}if(t0>t1)return;
    const c=[],st=[],tn=[],td=[];for(let k=0;k<3;k++){c[k]=clamp(Math.floor((o[k]+d[k]*t0-lo[k])/CELL),0,N[k]-1);st[k]=d[k]>0?1:-1;if(Math.abs(d[k])<1e-7){tn[k]=td[k]=1e18;continue;}td[k]=Math.abs(CELL/(d[k]||1e-9));tn[k]=(lo[k]+(c[k]+(d[k]>0?1:0))*CELL-o[k])/(d[k]||1e-9);}const mk=++this.mk;
    for(let n=0;n<220;n++){const ci=(c[2]*N[1]+c[1])*N[0]+c[0];for(let i=cs[ci];i<cs[ci+1];i++){const t=cl[i];if(this.mark[t]===mk)continue;this.mark[t]=mk;const A=ti[t*3]*3,Q=ti[t*3+1]*3,C=ti[t*3+2]*3,ax=tv[A],ay=tv[A+1],az=tv[A+2],e1x=tv[Q]-ax,e1y=tv[Q+1]-ay,e1z=tv[Q+2]-az,e2x=tv[C]-ax,e2y=tv[C+1]-ay,e2z=tv[C+2]-az;
        const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-9)continue;const iv=1/det,sx=x-ax,sy=y-ay,sz=z-az,a=(sx*px+sy*py+sz*pz)*iv;if(a<0||a>1)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,b=(dx*qx+dy*qy+dz*qz)*iv;if(b<0||a+b>1)continue;const T=(e2x*qx+e2y*qy+e2z*qz)*iv;if(T<1e-3||T>=H.t||!this.solidTri(t,B))continue;
        let nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x;const l=Math.hypot(nx,ny,nz)||1,s=nx*dx+ny*dy+nz*dz>0?-1:1;q0.copy(B.q);H.t=T;H.c=this.hit||(this.hit={door:{},hull:this});H.tri=t;v.set(nx*s/l,ny*s/l,nz*s/l);if(B.moving)v.applyQuaternion(B.q);H.nx=v.x;H.ny=v.y;H.nz=v.z;}
      const k=tn[0]<tn[1]?(tn[0]<tn[2]?0:2):(tn[1]<tn[2]?1:2);if(tn[k]>H.t||tn[k]>t1+CELL)return;c[k]+=st[k];if(c[k]<0||c[k]>=N[k])return;tn[k]+=td[k];}}
  // push a ball out of the hull; returns the last contact normal, or null
  push(o,r){let hit=null;const CELL=this.cz;for(const B of this.bodies){const p=this.pv||(this.pv=new THREE.Vector3());p.set(o.x,o.y,o.z);if(B.moving)B.in(p);const{lo,N,cs,cl,tv,ti}=this,a=[p.x,p.y,p.z],c0=[],c1=[];let out=false;for(let k=0;k<3;k++){c0[k]=Math.max(0,Math.floor((a[k]-r-lo[k])/CELL));c1[k]=Math.min(N[k]-1,Math.floor((a[k]+r-lo[k])/CELL));if(c0[k]>c1[k])out=true;}if(out)continue;const mk=++this.mk;let mv=false;
      for(let z=c0[2];z<=c1[2];z++)for(let y=c0[1];y<=c1[1];y++)for(let x=c0[0];x<=c1[0];x++){const ci=(z*N[1]+y)*N[0]+x;for(let i=cs[ci];i<cs[ci+1];i++){const t=cl[i];if(this.mark[t]===mk)continue;this.mark[t]=mk;if(!this.solidTri(t,B))continue;TRI.a.fromArray(tv,ti[t*3]*3);TRI.b.fromArray(tv,ti[t*3+1]*3);TRI.c.fromArray(tv,ti[t*3+2]*3);TRI.closestPointToPoint(p,CP);const d=CP.distanceTo(p);if(d<r&&d>1e-4){NV.copy(p).sub(CP).multiplyScalar(1/d);p.addScaledVector(NV,r-d);mv=true;}}}
      if(mv){if(B.moving)B.out(p);hit=hit||new THREE.Vector3();hit.set(p.x-o.x,p.y-o.y,p.z-o.z);o.x=p.x;o.y=p.y;o.z=p.z;}}
    return hit&&hit.lengthSq()>1e-9?hit.normalize():null;}

  // ---- insides: decks, bulkheads, pipes and lit cabins behind the skin, seen only where the ship has opened ----
  guts(dense){const p=this.mesh.geometry.attributes.position.array,at=this.at,L=this.len,X=12,Y=8,Z=12,R=this.R,ext=new Map(),K=(i,j)=>i*1000+j,low=this.w.gfx.qn==='low';
    for(let i=0;i<p.length;i+=3){const a=Math.round((p[i]-at.x)/X),b=Math.round((p[i+1]-at.y)/Y);for(let da=-1;da<=1;da++)for(let db=-1;db<=1;db++){const k=K(a+da,b+db+500);let e=ext.get(k);if(!e)ext.set(k,e=[1e9,-1e9,1e9,-1e9]);const z=p[i+2]-at.z;if(!da&&!db){e[0]=Math.min(e[0],z);e[1]=Math.max(e[1],z);}e[2]=Math.min(e[2],z);e[3]=Math.max(e[3],z);}}
    const yr=new Map();for(let i=0;i<p.length;i+=3){const a=Math.round((p[i]-at.x)/X),y=p[i+1]-at.y,z=Math.round((p[i+2]-at.z)/24),k=a*100+z;let e=yr.get(k);if(!e)yr.set(k,e=[1e9,-1e9]);e[0]=Math.min(e[0],y);e[1]=Math.max(e[1],y);}
    const MT=[.5,.55,0],DK=[.7,.5,0],GL=g=>[0,.5,g],lod=Geo.lod,cols=[0x565b5e,0x4a4540,0x3c4144,0x5c5348],glow=[0xffc890,0xbfdcf0,0xff8a50];Geo.lod=1;
    const fill=(x0,x1,step,cutX)=>{const G=new Geo(.5),eg=[];for(let x=x0;x<=x1;x+=step)for(let j=-14;j<=14;j++){const y=j*Y,e=ext.get(K(Math.round(x/X),j+500));if(!e||e[2]>e[3])continue;const a=Math.max(e[2],-L*.34),b=Math.min(e[3],L*.34);if(b-a<14)continue;
          for(let z=Math.ceil((a+4)/Z)*Z;z<b-4;z+=Z){const r=yr.get(Math.round(x/X)*100+Math.round(z/24));if(!r||y<r[0]+5||y>r[1]-7)continue;const wx=x+at.x,wy=y+at.y,wz=z+at.z,bad=(dx,dy,dz,w,h,d)=>{for(const c of this.o.carve||[])if(wx+dx+w/2>c[0]&&wx+dx-w/2<c[3]&&wy+dy+h/2>c[1]&&wy+dy-h/2<c[4]&&wz+dz+d/2>c[2]&&wz+dz-d/2<c[5])return true;return false;};
            const B=(dx,dy,dz,w,h,d,c,m,o)=>{if(!bad(dx,dy,dz,w,h,d)){const n0=G.p.length/3;G.box(wx+dx,wy+dy,wz+dz,w,h,d,c,m,o);for(let i=n0;i<G.p.length/3;i++)eg.push(cutX===undefined?.35:clamp(1.15-Math.abs(G.p[i*3]-cutX-at.x)/9,0,1));}};
            const t=R(),S=step;B((R()-.5)*3,0,0,S*(.75+R()*.4),.5,Z*.98,cols[0],MT);if(t<.6)B(0,Y/2,-Z/2+.2,S*(.6+R()*.5),Y*.94,.3,cols[R()*4|0],MT);
            if(R()<.55)B((R()-.5)*S*.5,Y/2,(R()-.5)*3,.3,Y*.9,Z*(.4+R()*.5),cols[R()*4|0],MT);B((R()-.5)*S*.4,Y/2,Z*.48,.7,Y,.7,cols[2],DK);
            if(R()<.5)B(0,Y-.9,(R()-.5)*8,S*1.1,.5,.5,0x7a5a30,MT);if(R()<.35)B((R()-.5)*3,1.5,(R()-.5)*6,2.5+R()*3,2.4,2+R()*2.5,cols[3],DK);
            const c=glow[R()*3|0];if(R()<.4)B((R()-.5)*4,Y-.35,(R()-.5)*6,2.6,.12,.3,c,GL(5));if(R()<.25)B((R()-.5)*S*.3,Y*.5,-Z/2+.42,3,1.4,.06,c,GL(1.6));}}
      if(!G.p.length)return;const gg=G.build();gg.setAttribute('aEdge',new THREE.BufferAttribute(Float32Array.from(eg),1));
      // pieces: whole boxes stay whole, so assign by the first vertex of each box
      const ids=new Map(),piv=[],sec=[],pc=new Float32Array(G.p.length/3);for(let i=0;i<pc.length;i+=24){let x=0,y=0,z=0;for(let k=0;k<24;k++){x+=G.p[(i+k)*3];y+=G.p[(i+k)*3+1];z+=G.p[(i+k)*3+2];}x=x/24-at.x;y=y/24-at.y;z=z/24-at.z;const s=this.secOf(x,y,z),k=s+(Math.round(x/17)*1e4+Math.round(y/15)*100+Math.round(z/17));let d=ids.get(k);if(d===undefined){ids.set(k,d=piv.length);piv.push([x+at.x,y+at.y,z+at.z]);sec.push(s);}pc.fill(d,i,i+24);}
      gg.setAttribute('aPc',new THREE.BufferAttribute(pc,1));const S=new Shards(piv,i=>this.root),m=new THREE.Mesh(gg,shardMat(uber(this.w.gfx.hull,{detail:false}),S,1));m.frustumCulled=false;m.visible=false;this.group.add(m);const s={S,sec,mesh:m,cutX};this.sets.push(s);return s;};
    for(const k in CUTS){const c=CUTS[k]*L,f=dense.includes(k)&&!low;this.gut[k]=fill(c-(f?30:18),c+(f?30:18),12,c);}
    this.gut.rest=fill(-L*.42,L*.42,low?36:24);if(this.gut.rest)for(const b of this.gut.rest.S.b){b.sc=0;this.gut.rest.S.write(b);}Geo.lod=lod;}
  // show the decks behind a new hole, and only there, so nothing pokes through plating that is still whole
  reveal(pts,r){const g=this.gut.rest;if(!g)return;g.mesh.visible=true;for(const b of g.S.b)if(!b.sc&&!b.free&&pts.some(p=>p.distanceToSquared(b.c)<r*r)){b.sc=1;g.S.write(b);}}

  // ---- breaking ----
  get joined(){return new Set(Object.values(this.body)).size===1;}
  // split the ship at a named point ('guns', 'reactor', 'engine'). The side holding o.keep stays where it is.
  // o.thrust: extra push on the side that leaves, in m/s², on top of the baked motion
  snap(name,o={}){const i=Object.keys(CUTS).indexOf(name),S=['bow','fore','aft','tail'],front=S.slice(0,i+1),back=S.slice(i+1),sides=this.secs.filter(s=>!S.includes(s)),host=s=>{const d=(SIDE[this.kind]||[]).find(q=>q[0]===s);return(d[1]+d[2])/2>CUTS[name]?'f':'b';};
    if(this.body[front.at(-1)]!==this.body[back[0]])return null;const B=this.body[back[0]],F=[...front,...sides.filter(s=>host(s)==='f')].filter(s=>this.body[s]===B),K=[...back,...sides.filter(s=>host(s)==='b')].filter(s=>this.body[s]===B),keep=o.keep||'aft',go=F.includes(keep)?K:F;
    if(this.gut[name])this.gut[name].mesh.visible=true;this.opened=true;return this.part(go,{dir:go===F?1:-1,at:CUTS[name]*this.len+this.at.x,name,...o});}
  // break named sections or side parts ('wingL', 'podR', 'bow') away from whatever they are joined to
  breakOff(name,o={}){const d=(SIDE[this.kind]||[]).find(q=>q[0]===name),old=this.body[name];if(!old||this.secs.every(s=>s===name||this.body[s]!==old))return null;const B=this.part([name],{side:d?d[3]:0,name,thrust:d&&[-3,2,d[3]*9],...o});const P=this.S.b.filter((b,i)=>this.sec[i]===name).map(b=>b.c),in0=Math.min(...P.map(c=>Math.abs(c.z-this.at.z)));this.reveal(P.filter(c=>Math.abs(c.z-this.at.z)<in0+this.len*.02),this.len*.022);return B;}
  part(list,o){const old=this.body[list[0]],c=new THREE.Vector3();let n=0;this.S.b.forEach((b,i)=>{if(list.includes(this.sec[i])){c.add(b.c);n++;}});c.multiplyScalar(1/Math.max(1,n));
    const B=new Body([c.x,c.y,c.z]),clip=o.quiet||o.live?null:BREAKS[this.kind]?.[o.name];old.out(B.p);B.q.copy(old.q);B.qi.copy(old.qi);B.v.copy(old.v);B.w.copy(old.w);const k=o.speed??6;if(o.side){B.v.add(new THREE.Vector3(rnd(-.15,.15)*k,rnd(.05,.3)*k,o.side*k));B.w.set(o.side*.05,rnd(-.03,.03),rnd(-.04,.04));}else if(o.dir){B.v.add(new THREE.Vector3(o.dir*k,(o.lift??-.12)*k,(o.slide??.1)*k));B.w.set(rnd(.012,.03)*pick([-1,1]),.014*o.dir,o.dir*-.022);}
    B.moving=true;this.bodies.push(B);for(const s of list)this.body[s]=B;
    for(const q of this.sets)q.S.b.forEach((b,i)=>{if(list.includes(q.all||q.sec[i])&&b.body===old)b.body=B;});
    if(clip){const L=this.len,i=this.key.get(clip.lead),own=clip.own||(o.name==='engine'?'tail':o.name==='guns'?'bow':o.name==='reactor'?'fore':o.name);if(i!==undefined){const lead=new THREE.Vector3(...pos(clip.cp,0,0,0,clip.n,L)).add(this.at);B.v.set(0,0,0);B.w.set(0,0,0);B.tr={c:clip,t:0,L,at:this.at,B:old,lead,inv:!list.includes(own),ex:o.thrust&&new THREE.Vector3(...o.thrust)};}this.track(clip,()=>old);}
    // torn edges glow on both sides, and some plates never stay with either half
    this.S.b.forEach((b,i)=>{const d=o.at!==undefined?Math.abs(b.c.x-o.at):Math.abs(Math.abs(b.c.z-this.at.z)-this.len*.15);if(d<(o.at!==undefined?26:16)){b.heat=1.15;this.S.write(b);if(!b.free&&!o.quiet&&!clip&&this.R()<.3)this.fling(b,o.at!==undefined?[o.at,this.at.y-20,this.at.z]:[c.x,c.y,c.z*.5],rnd(6,26));}});
    for(const q of this.sets)if(q.mesh?.visible)for(const b of q.S.b)if(o.at===undefined||Math.abs(b.c.x-o.at)<24){b.heat=1.1;q.S.write(b);if(!o.quiet&&this.R()<.12)q.S.free(b,rnd(-9,9)+(o.dir||0)*6,rnd(-9,9),rnd(-9,9),.8);}
    if(!o.quiet)this.burnFace(o,c);this.emit('separate',{sections:list,body:B,name:o.name});return B;}
  lose(r){r.gone=true;const W=this.w,inb=c=>c.x0<r.x+r.w-.5&&c.x1>r.x+.5&&c.z0<r.z+r.d-.5&&c.z1>r.z+.5||c.x0>=r.x-.3&&c.x1<=r.x+r.w+.3&&c.z0>=r.z-.3&&c.z1<=r.z+r.d+.3,L=new Set();for(const l of W.hash.values())for(const c of l)if(inb(c))L.add(c);for(const c of L)W.remove(c);
    W.props=W.props.filter(p=>!L.has(p.c)||(p.alive=false));W.cones.forEach(c=>{if(W.coneM&&W.roomAt(c[0],c[2])===r)W.coneOff(c[0],c[2]);});for(const e of W.game.enemies)if(e.alive&&!e.void&&W.roomAt(e.x,e.z)===r)W.game.space.swept(e,0,0,0);}
  // start a baked clip: its loose pieces follow their tracks, and its explosions go off on time
  track(c,frame){c.k.forEach((k,i)=>{const j=this.key.get(k);if(j===undefined)return;const b=this.S.b[j];if(b.free&&!b.free.tr)return;const B=b.free?.tr?.B||frame(b);this.S.ride(b,{c,i,t:0,L:this.len,at:this.at,B,B0:this.root});});
    for(const[t,x,y,z,r]of c.ev)this.q.push({t,p:new THREE.Vector3(x,y,z).multiplyScalar(this.len).add(this.at),r:r*this.len,B:frame(null)});}
  fling(b,from,sp){u.copy(this.S.at(b));const dx=u.x-from[0],dy=u.y-from[1],dz=u.z-from[2],l=Math.hypot(dx,dy,dz)||1;this.S.free(b,dx/l*sp+rnd(-3,3),dy/l*sp+rnd(-3,3),dz/l*sp+rnd(-3,3),.5);}
  // tear a hole: every plate within r of a point leaves
  punch(x,y,z,r,sp=16,o){let n=0;const opened=[];const c=new THREE.Vector3();for(const b of this.S.b)if(!b.free&&this.S.at(b,c).distanceTo(v.set(x,y,z))<r){this.fling(b,[x-(o?.dir?.[0]||0)*r,y-(o?.dir?.[1]||0)*r,z-(o?.dir?.[2]||0)*r],rnd(.5,1.3)*sp);opened.push(b.c);n++;}
    if(n&&this.gut.rest){this.reveal(opened,r*.45);for(const b of this.gut.rest.S.b)if(b.sc&&!b.free&&this.gut.rest.S.at(b,c).distanceTo(v.set(x,y,z))<r*.7)this.gut.rest.S.free(b,rnd(-1,1)*sp*.6,rnd(-1,1)*sp*.6,rnd(-1,1)*sp*.6,1);}
    if(n)this.fire(x,y,z,r*.25);return n;}
  // long-lived fires that stay with the section they were lit on
  fire(x,y,z,s,life=60){let b=null,bd=1e9;const p=new THREE.Vector3(x,y,z);this.S.b.forEach((q,i)=>{const d=this.S.at(q,u).distanceToSquared(p);if(!q.free&&d<bd){bd=d;b=q;}});const B=b?.body||this.root;if(B.moving)B.in(p);this.fires.push({p,B,s,l:life,n:0});if(this.fires.length>26)this.fires.shift();}
  burnFace(o,c){const s=this.gut[o.name]||this.gut.rest;if(!s)return;const L=s.S.b.filter(b=>!b.free&&(o.at===undefined?b.c.distanceTo(c)<70:Math.abs(b.c.x-o.at)<14));for(let i=0;i<9&&L.length;i++){const b=L.splice(Math.random()*L.length|0,1)[0];this.fires.push({p:b.c.clone(),B:b.body,s:rnd(3,7),l:rnd(40,90),n:0});}}
  // ---- metal bending under something that squeezes the hull, such as a tentacle ----
  // grip(points,radius,depth): points is the centre line of the thing, [x,y,z] in the world, lying on or close to the plating. The plates under it sink in
  // by depth metres, the metal beside it rides up, and the crease glows while it deepens. Call it again with the same points array and a new depth as often as
  // you like: that changes one number. The first call for a path does the work (some milliseconds), so call gripPrep([[points,radius],...]) while loading.
  // Dents stay with their pieces when the ship breaks. Up to 16 paths; where two cross, the deeper-set one wins. Collision keeps the old shape.
  grip(points,radius,depth){let g=this.grips?.find(g=>g.key===points);if(!g){this.gripPrep([[points,radius]]);g=this.grips.find(g=>g.key===points);if(!g)return false;}
    const A=this.S.gp.value,i=g.i*2;if(depth>A[i])A[i+1]=Math.min(1.18,A[i+1]+(depth-A[i])*1.4);A[i]=depth;return true;}
  gripPrep(list){const G=this.grips||=[];let add=0;for(const[key,radius]of list){if(G.length>=GRIPS){console.warn('grip: only '+GRIPS+' paths fit on one ship');break;}if(G.some(g=>g.key===key)||key.length<2)continue;
      // the path as each part of the ship sees it, in the ship's own unbroken space
      const sets=this.bodies.map(B=>key.map(q=>{const a=new THREE.Vector3(q[0],q[1],q[2]);return B.moving?B.in(a):a;}));G.push({key,R:radius,i:G.length,sets,of:this.S.b.map(b=>b.free?-1:this.bodies.indexOf(b.body))});add++;}
    if(add)crease(this.mesh.geometry,G.slice(-add),G,this.w.gfx?.qn==='low'?2.6:1.5);return add;}
  // the end: a chain of explosions, then everything lets go
  blow(x,y,z){const C=BREAKS[this.kind];this.end={t:0,n:0,x,y,z,baked:!!C};if(C)for(const s of['bow','fore','aft','tail'])if(C['end:'+s])this.track(C['end:'+s],b=>b?b.body:this.body[s]);}
  update(dt,fx,G){for(const B of this.bodies)B.step(dt);if(this.grips){const A=this.S.gp.value;for(let i=1;i<A.length;i+=2)if(A[i]>0)A[i]=Math.max(0,A[i]-dt*.16);}for(const q of this.sets)if(q.mesh?.visible!==false)q.S.update(dt);
    for(const{r,sec}of this.rooms){const B=this.body[sec];if(B.moving&&!r.gone)this.lose(r);}
    for(let i=this.q.length-1;i>=0;i--){const e=this.q[i];if((e.t-=dt)<=0){this.q.splice(i,1);if(e.B.moving)e.B.out(e.p);G.space.blast(e.p.x,e.p.y,e.p.z,e.r);if(e.r<50)this.fire(e.p.x,e.p.y,e.p.z,e.r*.16,20);}}
    const cam=G.cam.position;for(let i=this.fires.length-1;i>=0;i--){const f=this.fires[i];f.l-=dt;if(f.l<=0){this.fires.splice(i,1);continue;}u.copy(f.p);if(f.B.moving)f.B.out(u);const d=u.distanceTo(cam);f.n+=dt*(d>220?2.5:6)*Math.min(1,f.l*.1);while(f.n>1){f.n--;const s=f.s;fx.add(P.FIRE,u.x+rnd(-s,s)*.5,u.y+rnd(-s,s)*.4,u.z+rnd(-s,s)*.5,rnd(-1,1)*s*.5,rnd(-1,1)*s*.5,rnd(-1,1)*s*.5,rnd(.7,1.3),s*.5,s*1.1,2.6,2.6,2.6,1,0,.6);if(Math.random()<.3)fx.add(P.SMOKE,u.x,u.y,u.z,rnd(-2,2),rnd(-2,2),rnd(-2,2),rnd(2,4),s*.6,s*2,.06,.055,.05,.5);if(Math.random()<.25)for(let k=0;k<3;k++)fx.add(P.SPARK,u.x,u.y,u.z,rnd(-14,14),rnd(-14,14),rnd(-14,14),rnd(.6,1.6),.07,.02,12,7,2.5,1,0,0);}}
    const e=this.end;if(e&&!e.done){e.t+=dt;e.n-=dt;if(e.t<3.6){if(e.n<0&&!e.baked){e.n=Math.max(.07,.42-e.t*.08);const L=this.S.b.filter(b=>!b.free);if(L.length){const b=pick(L);this.S.at(b,u);const X=u.x,Y=u.y,Z=u.z;G.space.blast(X,Y,Z,rnd(14,34));this.punch(X,Y,Z,rnd(16,30),rnd(16,34));}}}
      else{e.done=true;this.emit('blown');for(const q of this.sets){if(q.mesh)q.mesh.visible=true;if(q.all){continue;}for(const b of q.S.b){b.sc=1;if(b.free){b.free.v.multiplyScalar(1.5);b.heat=Math.max(b.heat,rnd(.4,1.1));continue;}q.S.at(b,u);const dx=u.x-e.x,dy=u.y-e.y,dz=u.z-e.z,l=Math.hypot(dx,dy,dz)||1,s=rnd(.5,1.25)*(26+2600/(l+40));q.S.free(b,dx/l*s+rnd(-5,5),dy/l*s+rnd(-5,5),dz/l*s+rnd(-5,5),1.1,{heat:rnd(.4,1.25)});}}for(const{r}of this.rooms){if(!r.gone)this.lose(r);r.blown=true;}this.fires.length=0;}}}
  dispose(){for(const q of this.sets){q.S.dispose();}}
}
// nearest point of a path: fills N with the distance squared, segment and place along it
const N={d:0,s:0,t:0};
function near(P,x,y,z){N.d=1e18;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],X=b.x-a.x,Y=b.y-a.y,Z=b.z-a.z,t=clamp(((x-a.x)*X+(y-a.y)*Y+(z-a.z)*Z)/(X*X+Y*Y+Z*Z||1),0,1),d=(a.x+X*t-x)**2+(a.y+Y*t-y)**2+(a.z+Z*t-z)**2;if(d<N.d){N.d=d;N.s=i;N.t=t;}}return N;}
// cut the plating finer beside new paths, then work out for every vertex which way it gives and how its surface turns
function crease(g,fresh,all,fine){const REACH=3.3,names=Object.keys(g.attributes).filter(k=>k!=='aGrip'&&k!=='aGripN'),A=names.map(k=>({k,s:g.attributes[k].itemSize,a:Array.from(g.attributes[k].array)})),pos=A[names.indexOf('position')].a,pc=A[names.indexOf('aPc')].a;let ix=Array.from(g.index.array),cnt=pos.length/3;
  const boxes=fresh.map(q=>q.sets.map(P=>{const b=new THREE.Box3().setFromPoints(P);return b.expandByScalar(q.R*REACH);}));
  const want=(i,j)=>{const ax=pos[i*3],ay=pos[i*3+1],az=pos[i*3+2],bx=pos[j*3],by=pos[j*3+1],bz=pos[j*3+2],l=Math.hypot(ax-bx,ay-by,az-bz),x=(ax+bx)/2,y=(ay+by)/2,z=(az+bz)/2;for(let n=0;n<fresh.length;n++){const q=fresh[n];if(l<q.R*fine)continue;for(let k=0;k<q.sets.length;k++){const b=boxes[n][k],h=l/2;if(x<b.min.x-h||x>b.max.x+h||y<b.min.y-h||y>b.max.y+h||z<b.min.z-h||z>b.max.z+h)continue;const d=Math.sqrt(near(q.sets[k],x,y,z).d);if(d<q.R*2+h*.6||l>q.R*fine*2.4&&d<q.R*REACH+h)return true;}}return false;};
  for(let pass=0;pass<6;pass++){const mid=new Map(),out=[];let any=false;const M=(i,j)=>{const k=i<j?i*4194304+j:j*4194304+i;let m=mid.get(k);if(m===undefined){m=-1;if(want(Math.min(i,j),Math.max(i,j))){m=cnt++;any=true;for(const t of A)for(let c=0;c<t.s;c++)t.a.push((t.a[i*t.s+c]+t.a[j*t.s+c])/2);}mid.set(k,m);}return m;};
    for(let t=0;t<ix.length;t+=3){let a=ix[t],b=ix[t+1],c=ix[t+2],x=M(a,b),y=M(b,c),z=M(c,a);const n=(x>=0)+(y>=0)+(z>=0);if(!n){out.push(a,b,c);continue;}if(n===3){out.push(a,x,z,x,b,y,z,y,c,x,y,z);continue;}
      while(n===1?x<0:z>=0){[a,b,c]=[b,c,a];[x,y,z]=[y,z,x];}if(n===1)out.push(a,x,c,x,b,c);else out.push(x,b,y,a,x,y,a,y,c);}
    ix=out;if(!any)break;}
  const nor=A[names.indexOf('normal')].a,D=new Float32Array(cnt*4),E=new Float32Array(cnt*4),top=new Float32Array(cnt);for(let i=0;i<cnt;i++)E[i*4+3]=1;
  for(const q of all){const R=q.R,far=R*REACH;q.hit||=q.sets.map(()=>null);
    q.sets.forEach((P,k)=>{const box=new THREE.Box3().setFromPoints(P).expandByScalar(far),L=[];for(let i=0;i<cnt;i++){if(q.of[Math.round(pc[i])]!==k)continue;const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];if(x<box.min.x||x>box.max.x||y<box.min.y||y>box.max.y||z<box.min.z||z>box.max.z)continue;const n=near(P,x,y,z);if(n.d<far*far)L.push(i,n.s,n.t);}
      if(!L.length)return;
      // which way is in, at each point of the path: against the average plate there, smoothed along it
      let I=q.hit[k];if(!I){I=P.map(()=>new THREE.Vector3());for(let n=0;n<L.length;n+=3){const i=L[n],s=L[n+1],t=L[n+2];for(const[j,w]of[[s,1-t],[s+1,t]]){I[j].x-=nor[i*3]*w;I[j].y-=nor[i*3+1]*w;I[j].z-=nor[i*3+2]*w;}}
        for(let m=0;m<3;m++)I=I.map((a,j)=>a.clone().addScaledVector(I[Math.max(0,j-1)],.6).addScaledVector(I[Math.min(I.length-1,j+1)],.6));I.forEach((a,j)=>{if(a.lengthSq()<1e-6)a.set(0,-P[j].y,-P[j].z);a.normalize();});q.hit[k]=I;}
      const C=new THREE.Vector3(),W=new THREE.Vector3(),T=new THREE.Vector3();for(let n=0;n<L.length;n+=3){const i=L[n],s=L[n+1],t=L[n+2];C.lerpVectors(P[s],P[s+1],t);W.lerpVectors(I[s],I[s+1],t).normalize();T.set(pos[i*3],pos[i*3+1],pos[i*3+2]).sub(C);const h=T.dot(W);if(Math.abs(h)>R*2.6)continue;T.addScaledVector(W,-h);const l=T.length(),a=l/R,f=dent(a)*(.86+.14*Math.sin((C.x+C.y*1.3+C.z)*1.9/R)),st=Math.abs(f)+.001;if(a>REACH||st<top[i])continue;top[i]=st;
        D[i*4]=W.x*f;D[i*4+1]=W.y*f;D[i*4+2]=W.z*f;D[i*4+3]=q.i;const df=(dent(a+.05)-dent(Math.max(0,a-.05)))/(.1*R),face=Math.max(0,-(nor[i*3]*W.x+nor[i*3+1]*W.y+nor[i*3+2]*W.z));if(l>1e-4)T.multiplyScalar(df*face/l);E[i*4]=T.x;E[i*4+1]=T.y;E[i*4+2]=T.z;E[i*4+3]=1-Math.exp(-(((a-1.15)/.4)**2));}});}
  for(const t of A)g.setAttribute(t.k,new THREE.BufferAttribute(Float32Array.from(t.a),t.s));g.setAttribute('aGrip',new THREE.BufferAttribute(D,4));g.setAttribute('aGripN',new THREE.BufferAttribute(E,4));g.setIndex(new THREE.BufferAttribute(cnt>65535?Uint32Array.from(ix):Uint16Array.from(ix),1));}
// how far metal moves, by distance from the middle of the path in radii: in at the middle, up at the rim, back to flat
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},dent=a=>1-sm(.45,1.65,a)-.3*sm(1.2,1.9,a)*(1-sm(1.9,3.2,a));
const TRI=new THREE.Triangle(),CP=new THREE.Vector3(),NV=new THREE.Vector3();
