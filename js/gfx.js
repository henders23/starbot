// Renderer, materials, baked light grid and post-processing.
// Low-end strategy: all room lighting is baked into one small floor-plan texture,
// so dozens of coloured lights cost the GPU three texture reads per pixel.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,lerp,seeded} from './util.js';

export const QUALITY={
  low:{scale:.62,msaa:0,shadow:0,bloom:1,parts:500,debris:140,cones:false,detail:false},
  medium:{scale:.85,msaa:2,shadow:1024,bloom:1,parts:900,debris:260,cones:true,detail:true},
  high:{scale:1,msaa:4,shadow:2048,bloom:1,parts:1500,debris:420,cones:true,detail:true}};

export const LG=.25; // light grid texel size in metres
export const U={uLG:{value:null},uLGR:{value:new THREE.Vector4(0,0,1,1)},uTint:{value:new THREE.Vector3(1,1,1)},uAmb:{value:new THREE.Vector3(.13,.145,.175)},uTime:{value:0}};

// ---------- procedural surface textures ----------
function noiseTile(n,cells,r){const g=new Float32Array(cells*cells);for(let i=0;i<g.length;i++)g[i]=r();
  return(x,y)=>{const u=x/n*cells,v=y/n*cells,i=Math.floor(u),j=Math.floor(v);let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const q=(p,s)=>g[((s%cells+cells)%cells)*cells+((p%cells+cells)%cells)];
    return lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b);};}
function makeTex(kind,n=512){
  const r=seeded(kind==='floor'?7:3),H=new Float32Array(n*n),A=new Float32Array(n*n),R=new Float32Array(n*n);
  const n1=noiseTile(n,6,r),n2=noiseTile(n,17,r),n3=noiseTile(n,61,r),n4=noiseTile(n,150,r);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;
    const f=n1(x,y)*.5+n2(x,y)*.3+n3(x,y)*.2,g=n4(x,y);
    const wear=clamp((f-.5)*4,0,1);
    A[i]=.8+(f-.5)*.3+(g-.5)*.07;R[i]=.78+(f-.5)*.55+(g-.5)*.1;H[i]=(g-.5)*.05;
    if(kind==='floor'){
      const px=x%(n/2),py=y%(n/2),e=Math.min(px,py,n/2-px,n/2-py),q=(x<n/2)!==(y<n/2);
      if(e<3){H[i]-=1.2;A[i]*=.38;R[i]=1;}else if(e<7){A[i]*=1.1;R[i]*=.75;H[i]+=.1;}
      else if(q){const c=n/32,u=(x+y)%c,v=(x-y+n*2)%c,cell=(Math.floor((x+y)/c)+Math.floor((x-y+n*2)/c))%2;
        const t=cell?Math.abs(u-c/2)<1.5&&Math.abs(v-c/2)<c*.42:Math.abs(v-c/2)<1.5&&Math.abs(u-c/2)<c*.42;
        if(t){H[i]+=.55;A[i]*=1.18;R[i]*=.7;}}
      const bx=Math.min(Math.abs(px-16),Math.abs(px-(n/2-16))),by=Math.min(Math.abs(py-16),Math.abs(py-(n/2-16))),d=Math.hypot(bx,by);
      if(d<5){H[i]+=d<3.5?.5:-.5;A[i]*=.8;}
      A[i]*=1-wear*.28;R[i]-=wear*.12;
    }else{
      const e=Math.min(y%(n/2),n/2-y%(n/2));if(e<1.5){H[i]-=.5;A[i]*=.72;}
      A[i]*=1-wear*.18;
    }}
  for(let s=0;s<(kind==='floor'?150:110);s++){let x=r()*n,y=r()*n;const a=r()*6.28,l=8+r()*60,d=r()>.45;
    for(let t=0;t<l;t++){const i=((y|0)%n+n)%n*n+((x|0)%n+n)%n;A[i]*=d?1.16:.84;R[i]*=d?.8:1.05;H[i]-=.12;x+=Math.cos(a);y+=Math.sin(a);}}
  const mk=(fn,srgb)=>{const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=fn(x,y),i=(y*n+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}
    const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  const at=(x,y)=>H[((y+n)%n)*n+(x+n)%n],b=v=>clamp(v,0,1)*255;
  return{map:mk((x,y)=>{const a=b(A[y*n+x]);return[a,a,a];},true),
    rough:mk((x,y)=>{const a=b(R[y*n+x]);return[a,a,a];}),
    normal:mk((x,y)=>{const k=kind==='floor'?1.5:1.1,dx=(at(x-1,y)-at(x+1,y))*k,dy=(at(x,y-1)-at(x,y+1))*k,l=Math.hypot(dx,dy,1);return[b(dx/l*.5+.5),b(dy/l*.5+.5),b(1/l*.5+.5)];})};
}

// ---------- uber material ----------
export function uber(tex,o={}){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,map:tex.map,roughnessMap:tex.rough,normalMap:o.detail===false?null:tex.normal,envMapIntensity:1,...(o.mat||{})});
  if(m.normalMap)m.normalScale.set(o.ns||1,o.ns||1);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aMat;varying vec3 vMat;varying vec3 vWP;')
      .replace('#include <project_vertex>',`#include <project_vertex>
        vMat=aMat;vec4 wpq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wpq=instanceMatrix*wpq;
        #endif
        vWP=(modelMatrix*wpq).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 vMat;varying vec3 vWP;uniform sampler2D uLG;uniform vec4 uLGR;uniform vec3 uTint,uAmb;
        float lgl(vec3 c){return dot(c,vec3(.34,.5,.16));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vRoughnessMapUv).g*vMat.y*1.25,.06,1.);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMat.x;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor*vMat.z;diffuseColor.rgb*=1.-min(vMat.z,1.)*.8;')
      .replace('#include <lights_fragment_maps>',`
        vec3 wN=inverseTransformDirection(normal,viewMatrix);
        vec3 gN=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix);
        vec2 lp=vWP.xz+gN.xz*.34;
        vec4 lg=texture2D(uLG,(lp-uLGR.xy)*uLGR.zw);
        float l0=lgl(lg.rgb);
        float gx=lgl(texture2D(uLG,(lp+vec2(.8,0.)-uLGR.xy)*uLGR.zw).rgb)-l0;
        float gz=lgl(texture2D(uLG,(lp+vec2(0.,.8)-uLGR.xy)*uLGR.zw).rgb)-l0;
        vec3 bL=normalize(vec3(gx*3.5,l0*.9+.02,gz*3.5));
        vec3 bake=lg.rgb*uTint;
        float sh=1.;
        #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
        sh=mix(.22,1.,getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]));
        sh=mix(1.,sh,smoothstep(-.1,.35,wN.y));
        #endif
        float nl=max(dot(wN,bL)*.62+.38,0.);
        float bounce=mix(.5,.3,wN.y*.5+.5);
        vec3 amb=uAmb*lg.a*(.7+.3*wN.y);
        reflectedLight.indirectDiffuse+=(bake*(nl*sh+bounce*.8)+amb)*diffuseColor.rgb*(1.-metalnessFactor*.75);
        vec3 wV=inverseTransformDirection(geometryViewDir,viewMatrix);
        vec3 bH=normalize(bL+wV);
        float al=max(material.roughness*material.roughness,.03);
        reflectedLight.indirectSpecular+=bake*sh*material.specularColor*min(D_GGX(al,max(dot(wN,bH),0.)),14.)*max(dot(wN,bL),0.)*.55;
        #include <lights_fragment_maps>
        radiance*=(bake*1.1+amb)*mix(sh,1.,.45);iblIrradiance*=0.;${o.rim?'reflectedLight.indirectSpecular+=pow(1.-max(dot(wN,wV),0.),3.2)*(bake*.45+amb*2.+vec3(.04,.05,.06));':''}`);
  };
  m.customProgramCacheKey=()=>'uber'+(m.normalMap?1:0)+(o.rim?'r':'');
  return m;
}

// ---------- baked floor-plan lighting ----------
export class LightGrid{
  constructor(x0,z0,w,d){this.x0=x0;this.z0=z0;this.nx=Math.round(w/LG);this.nz=Math.round(d/LG);const n=this.nx*this.nz;
    this.occ=new Uint8Array(n);this.solid=new Uint8Array(n);this.ao=new Float32Array(n);this.lights=[];this.dirty=new Set();
    this.half=new Uint16Array(n*4);this.sum=new Float32Array(n*3);
    this.tex=new THREE.DataTexture(this.half,this.nx,this.nz,THREE.RGBAFormat,THREE.HalfFloatType);
    this.tex.magFilter=this.tex.minFilter=THREE.LinearFilter;}
  use(){U.uLG.value=this.tex;U.uLGR.value.set(this.x0,this.z0,1/(this.nx*LG),1/(this.nz*LG));}
  fill(x0,z0,x1,z1,v,arr=this.occ){const a=Math.max(0,Math.round((x0-this.x0)/LG)),b=Math.min(this.nx,Math.round((x1-this.x0)/LG)),c=Math.max(0,Math.round((z0-this.z0)/LG)),e=Math.min(this.nz,Math.round((z1-this.z0)/LG));
    for(let z=c;z<e;z++)for(let x=a;x<b;x++)arr[z*this.nx+x]=v;}
  addLight(x,z,r,color,I){const l={x,z,r,c:new THREE.Color(color),I,on:1};const R=Math.ceil(r/LG);l.ix=Math.round((x-this.x0)/LG)-R;l.iz=Math.round((z-this.z0)/LG)-R;l.n=R*2+1;l.f=new Float32Array(l.n*l.n);this.lights.push(l);return l;}
  trace(l){const{nx,nz,occ}=this,cx=(l.x-this.x0)/LG,cz=(l.z-this.z0)/LG,R=l.r/LG;const J=[[1.3,.5],[-1.3,-.5],[.5,-1.3],[-.5,1.3]];
    for(let j=0;j<l.n;j++)for(let i=0;i<l.n;i++){const x=l.ix+i,z=l.iz+j;let v=0;
      if(x>=0&&z>=0&&x<nx&&z<nz&&!this.solid[z*nx+x]){const d=Math.hypot(x+.5-cx,z+.5-cz)/R;
        if(d<1){let vis=0;for(const[a,b]of J){const sx=cx+a,sz=cz+b,dx=x+.5-sx,dz=z+.5-sz,n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz)));let ok=1;
            for(let k=1;k<n-1;k++){const px=sx+dx*k/n|0,pz=sz+dz*k/n|0;if(occ[pz*nx+px]){ok=0;break;}}vis+=ok;}
          const m=d*l.r,q=1-d*d;v=vis/4*q*q/(1+m*m*.1);}}
      l.f[j*l.n+i]=v;}}
  region(a,c,b,e){const{nx,nz,sum,half}=this;a=Math.max(0,a);c=Math.max(0,c);b=Math.min(nx,b);e=Math.min(nz,e);
    for(let z=c;z<e;z++)sum.fill(0,(z*nx+a)*3,(z*nx+b)*3);
    for(const l of this.lights){if(!l.on)continue;const x0=Math.max(a,l.ix),x1=Math.min(b,l.ix+l.n),z0=Math.max(c,l.iz),z1=Math.min(e,l.iz+l.n);
      const r=l.c.r*l.I*l.on,g=l.c.g*l.I*l.on,bl=l.c.b*l.I*l.on;
      for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const v=l.f[(z-l.iz)*l.n+x-l.ix];if(v){const i=(z*nx+x)*3;sum[i]+=r*v;sum[i+1]+=g*v;sum[i+2]+=bl*v;}}}
    const h=THREE.DataUtils.toHalfFloat;
    for(let z=c;z<e;z++)for(let x=a;x<b;x++){let i=z*nx+x;const o=i*4;
      let s=i*3;if(this.solid[i]){ // bleed light into solid cells so wall faces never sample black
        let q=-1;for(let k=1;k<4&&q<0;k++){if(x>=k&&!this.solid[i-k])q=i-k;else if(x+k<nx&&!this.solid[i+k])q=i+k;else if(z>=k&&!this.solid[i-k*nx])q=i-k*nx;else if(z+k<nz&&!this.solid[i+k*nx])q=i+k*nx;}
        if(q>=0)s=q*3;}
      const ao=this.ao[i];half[o]=h(Math.min(sum[s]*ao,60));half[o+1]=h(Math.min(sum[s+1]*ao,60));half[o+2]=h(Math.min(sum[s+2]*ao,60));half[o+3]=h(ao);}
    this.tex.needsUpdate=true;}
  bake(){const{nx,nz}=this,K=4;let a=new Float32Array(nx*nz),b=new Float32Array(nx*nz);
    for(let i=0;i<a.length;i++)a[i]=this.occ[i];
    for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){let s=0;for(let k=-K;k<=K;k++)s+=a[z*nx+clamp(x+k,0,nx-1)];b[z*nx+x]=s/(2*K+1);}
    for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){let s=0;for(let k=-K;k<=K;k++)s+=b[clamp(z+k,0,nz-1)*nx+x];this.ao[z*nx+x]=1-.48*clamp(s/(2*K+1)*1.5,0,1);}
    for(const l of this.lights)this.trace(l);this.region(0,0,nx,nz);}
  touch(x,z){for(const l of this.lights)if(l.on&&Math.hypot(l.x-x,l.z-z)<l.r)this.dirty.add(l);}
  set(l,on){if(l.on===on)return;l.on=on;this.region(l.ix,l.iz,l.ix+l.n,l.iz+l.n);}
  step(){for(const l of this.dirty){this.dirty.delete(l);this.trace(l);this.region(l.ix,l.iz,l.ix+l.n,l.iz+l.n);return;}}
}

// ---------- post-processing ----------
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Gfx{
  constructor(canvas){
    this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
    this.r.shadowMap.type=THREE.PCFShadowMap;this.r.info.autoReset=false;this.r.toneMapping=THREE.NoToneMapping;
    this.hull=makeTex('hull');this.floor=makeTex('floor');
    this.cam=new THREE.PerspectiveCamera(70,1,.08,900);
    this.q=QUALITY.medium;this.dyn=1;this.tris=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.tris.frustumCulled=false;
    this.fs=new THREE.Scene();this.fs.add(this.tris);this.fc=new THREE.Camera();
    const mk=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false});
    this.mDown=mk({t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}},`varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float k;
      void main(){vec3 c=min(texture2D(t,v+p*vec2(-1.,-1.)).rgb,vec3(20.))+min(texture2D(t,v+p*vec2(1.,-1.)).rgb,vec3(20.))+min(texture2D(t,v+p*vec2(-1.,1.)).rgb,vec3(20.))+min(texture2D(t,v+p).rgb,vec3(20.));c*=.25;
      if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,2.4,l)*min(1.,6./max(l,.01));}gl_FragColor=vec4(c,1.);}`);
    this.mUp=mk({t:{value:null},h:{value:null},p:{value:new THREE.Vector2()}},`varying vec2 v;uniform sampler2D t,h;uniform vec2 p;
      void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+p*vec2(1,0)).rgb+texture2D(t,v-p*vec2(1,0)).rgb+texture2D(t,v+p*vec2(0,1)).rgb+texture2D(t,v-p*vec2(0,1)).rgb)*2.;
      c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+p*vec2(1,-1)).rgb+texture2D(t,v+p*vec2(-1,1)).rgb;gl_FragColor=vec4(c/16.*.85+texture2D(h,v).rgb,1.);}`);
    this.mOut=mk({t:{value:null},b:{value:null},slow:{value:0},hurt:{value:0},time:{value:0},asp:{value:1},fade:{value:1},kick:{value:0}},`varying vec2 v;uniform sampler2D t,b;uniform float slow,hurt,time,asp,fade,kick;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*(.004+slow*.03+kick*.05);
      vec3 c;c.r=texture2D(t,v-o).r;c.g=texture2D(t,v).g;c.b=texture2D(t,v+o).b;
      if(slow>.01){vec3 s=texture2D(t,v-d*.02*slow).rgb+texture2D(t,v-d*.045*slow).rgb;c=mix(c,(c+s)/3.,slow*smoothstep(.06,.4,r));}
      c+=texture2D(b,v).rgb*(.3+slow*.1);
      c*=1.-r*(1.05+slow*.6);
      c=aces(c*1.45);float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,mix(vec3(l),c,.5)*vec3(1.03,1.,.9),slow*.75);
      c=mix(vec3(l),c,1.1);c=(c-.5)*1.05+.5;
      c=mix(c,vec3(.75,.05,.02)*(l+.25),clamp(hurt*smoothstep(.05,.5,r),0.,.85));
      c+=(h(v*vec2(asp,1.)*700.+fract(time)*9.)-.5)*(.012+slow*.02);
      gl_FragColor=vec4(pow(max(c*fade,0.),vec3(1./2.2)),1.);}`);
    this.rts=[];this.env();
  }
  env(){const s=new THREE.Scene(),b=(x,y,z,w,h,d,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m);};
    b(0,0,0,20,12,20,0x2a3038,1);for(const x of[-6,-2,2,6])b(x,5,0,1,.2,12,0xffffff,7);b(-9,1,0,.2,1,14,0xffa060,3);b(9,1,0,.2,1,14,0x60b0ff,3);b(0,-5.5,0,18,.1,18,0x11151a,1);b(0,2,9.5,12,.4,.1,0xffffff,4);
    const p=new THREE.PMREMGenerator(this.r);this.envTex=p.fromScene(s,.03).texture;p.dispose();}
  quality(name){this.q=QUALITY[name]||QUALITY.medium;this.qn=name;this.dyn=1;this.r.shadowMap.enabled=this.q.shadow>0;this.resize(true);}
  resize(force){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5),k=this.q.scale*this.dyn;
    const W=Math.max(320,Math.round(w*dpr*k)),H=Math.max(180,Math.round(h*dpr*k));
    if(!force&&W===this.W&&H===this.H)return;this.W=W;this.H=H;
    this.r.setPixelRatio(1);this.r.setSize(Math.round(w*Math.min(dpr,1.25)),Math.round(h*Math.min(dpr,1.25)),false);
    this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    for(const t of this.rts)t.dispose();this.rts=[];
    const rt=(a,b,s=0,dep=false)=>{const t=new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,samples:s,depthBuffer:dep});t.texture.generateMipmaps=false;this.rts.push(t);return t;};
    this.main=rt(W,H,this.q.msaa,true);this.d=[];this.u=[];let a=W>>1,b=H>>1;
    for(let i=0;i<5;i++){a=Math.max(2,a>>(i?1:1));b=Math.max(2,b>>1);this.d.push(rt(a,b));this.u.push(rt(a,b));}}
  pass(m,out){this.tris.material=m;this.r.setRenderTarget(out);this.r.render(this.fs,this.fc);}
  render(scene){const r=this.r;r.info.reset();r.setRenderTarget(this.main);r.render(scene,this.cam);this.stats={calls:r.info.render.calls,tris:r.info.render.triangles};
    let src=this.main;for(let i=0;i<5;i++){const u=this.mDown.uniforms;u.t.value=src.texture;u.p.value.set(1/src.width,1/src.height);u.k.value=i?0:1;this.pass(this.mDown,this.d[i]);src=this.d[i];}
    let up=this.d[4];for(let i=3;i>=0;i--){const u=this.mUp.uniforms;u.t.value=up.texture;u.h.value=this.d[i].texture;u.p.value.set(1/up.width,1/up.height);this.pass(this.mUp,this.u[i]);up=this.u[i];}
    const o=this.mOut.uniforms;o.t.value=this.main.texture;o.b.value=up.texture;o.asp.value=this.cam.aspect;this.pass(this.mOut,null);}
}
