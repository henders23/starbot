// Renderer, materials, baked light grid and post-processing.
// Low-end strategy: all room lighting is baked into one small floor-plan texture,
// so dozens of coloured lights cost the GPU three texture reads per pixel.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,lerp,seeded} from './util.js';

export const QUALITY={
  low:{scale:.62,msaa:0,shadow:0,refl:0,ao:0,lod:6,bloom:1,parts:500,debris:190,cones:false,detail:false},
  medium:{scale:.85,msaa:2,shadow:1024,refl:.3,ao:7,lod:11,bloom:1,parts:900,debris:360,cones:true,detail:true},
  high:{scale:1,msaa:4,shadow:2048,refl:.5,ao:12,lod:20,bloom:1,parts:1500,debris:600,cones:true,detail:true}};

export const LG=.25; // light grid texel size in metres
export const U={uLG:{value:null},uLGR:{value:new THREE.Vector4(0,0,1,1)},uTint:{value:new THREE.Vector3(1,1,1)},uAmb:{value:new THREE.Vector3(.165,.175,.188)},uTime:{value:0},uDay:{value:0},uClr:{value:1},uNr:{value:0},uAim:{value:0},uFog:{value:new THREE.Vector4(.024,.027,.031,.012)},uRef:{value:null},uRefM:{value:new THREE.Matrix4()},uRefK:{value:0},uPud:{value:.755},uProbe:{value:new THREE.Vector4(0,0,0,0)},uBx0:{value:new THREE.Vector3()},uBx1:{value:new THREE.Vector3()},uGr:{value:null},uRu:{value:null},uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color(0,0,0)}};

// ---------- scanned surfaces ----------
// Real metal and paint, photographed (CC0, see README). Colour maps are neutral and take their tint from the model;
// the m map holds bare metal in red and roughness in green.
export const SURF={};
export async function loadSurfaces(img,small){const base=new URL('../tex/',import.meta.url).href,z=small?512:1024;
  await Promise.all(['hull','armor','floor','rust'].map(async n=>{const[c,m,nr]=await Promise.all(['c','m','n'].map(k=>img(base+n+'_'+k+'.webp',z)));
    const t=(i,s)=>{const q=new THREE.Texture(i);q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8;if(s)q.colorSpace=THREE.SRGBColorSpace;q.needsUpdate=true;return q;};SURF[n]={map:t(c,true),rough:t(m),normal:t(nr)};}));}

// ---------- uber material ----------
export function uber(tex,o={}){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,map:tex.map,roughnessMap:tex.rough,normalMap:o.detail===false?null:tex.normal,envMapIntensity:1,...(o.mat||{})});
  if(m.normalMap)m.normalScale.set(o.ns||1,o.ns||1);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.u||{});const sk=!!o.skin;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aMat;varying vec3 vMat;varying vec3 vWP;'+(sk?'attribute float aPl;varying float vPl;uniform float uPl[8];':''))
      .replace('#include <begin_vertex>',sk?'#include <begin_vertex>\nvPl=uPl[int(aPl+.5)];transformed-=objectNormal*vPl*.014;':'#include <begin_vertex>')
      .replace('#include <project_vertex>',`#include <project_vertex>
        ${o.skin?'vMat=vec3(0.);':'vMat=aMat;'}vec4 wpq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wpq=instanceMatrix*wpq;
        #endif
        vWP=(modelMatrix*wpq).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 vMat;varying vec3 vWP;uniform sampler2D uLG;uniform vec4 uLGR;uniform vec3 uTint,uAmb;uniform vec4 uFog;uniform sampler2D uGr,uRu;uniform vec4 uProbe;uniform vec3 uBx0,uBx1,uSunD,uSunC;float pud=0.;${sk?'varying float vPl;uniform float uDmg,uTime;uniform vec4 uRim;':''}${o.refl?'uniform sampler2D uRef;uniform mat4 uRefM;uniform float uRefK,uPud;':''}
        float lgl(vec3 c){return dot(c,vec3(.34,.5,.16));}`)
      // reflections come from a picture of this very room, bent so that walls, lamps and windows sit where they really are
      .replace('#include <envmap_physical_pars_fragment>',THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );','reflectVec = inverseTransformDirection( reflectVec, viewMatrix );if(uProbe.w>0.){vec3 q=clamp(vWP,uBx0+.05,uBx1-.05),rv=reflectVec+vec3(1e-5),m=max((uBx1-q)/rv,(uBx0-q)/rv);reflectVec=normalize(q+rv*min(min(m.x,m.y),m.z)-uProbe.xyz);}'))
      // whatever comes right up against the camera turns to a fine mesh you can see through (robots and loose things, never walls)
      .replace('void main() {',`uniform float uNr,uAim;
        void main() {
        ${sk||o.loose?'':'#if 0'}
        if(uNr>0.){float nd=length(vViewPosition),nn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));${sk?'vec2 nr=uRim.b>=uRim.r?vec2(.55,1.25):vec2(.9,max(2.,uNr));':'vec2 nr=vec2(.5*uNr,uNr);'}
          float centre=1.-smoothstep(.06,.32,length(vViewPosition.xy)/max(.1,nd));
          nr.y+=centre*uAim*.55;
          if(smoothstep(nr.x,nr.y,nd)<nn*.97+.01)discard;}
        ${sk||o.loose?'':'#endif'}`)
      .replace('#include <roughnessmap_fragment>',sk?`
        // painted model: packed map holds glow, roughness and metal. Damage burns the paint off; a lost plate shows the frame.
        vec3 mrp=texture2D(roughnessMap,vRoughnessMapUv).rgb;float dn=texture2D(uGr,vMapUv*1.7).g*.65+texture2D(uGr,vMapUv*6.3).g*.35;dn=clamp((dn-.78)*2.2+.5,0.,1.);
        float so=smoothstep(.95-uDmg*.5,1.05-uDmg*.45,dn)*min(1.,uDmg*3.);float fr=clamp(vPl,0.,1.);
        float ed=so*(1.-so)*4.*uDmg;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.032,.03)*(.6+dn),so*.9);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.048,.046)*(.5+dn*1.2),fr);
        float roughnessFactor=clamp(mix(mrp.g*.84,.75,max(so,fr*.6))+(dn-.5)*.16,.08,1.);`:`
        // scanned paint over metal: chips and bevel edges show bare steel, low spots collect grime and rust
        vec3 mk=texture2D(roughnessMap,vRoughnessMapUv).rgb;float gr=texture2D(uGr,vWP.xz*.083+vWP.y*.061).g,lit=step(vMat.z,.01);
        float ew=smoothstep(.1,.24,1.-length(vNormal))*smoothstep(.3,.62,gr)*lit;
        float mm=max(smoothstep(.25,.8,mk.r)*${o.refl?'.45':o.rim?'.55':o.chip||'.7'}*smoothstep(.2,.5,gr+${o.refl?'.3':'.05'}),ew*${o.rim?'.3':'.45'}*(.35+mk.r))*lit;
        vec3 tx=sampledDiffuseColor.rgb;diffuseColor.rgb=mix(${o.hot?'min(vColor,vec3(1.))':'vColor'}*tx*${o.refl?'2.6':'1.35'},tx*${o.refl?'mix(vec3(.9),vColor*3.,.6)*.7':o.rim?'.4':'.5'},mm);
        float dirt=smoothstep(.55,.9,gr)*(1.-ew)*${o.rim?'.2':'.7'};
        ${o.detail===false?'diffuseColor.rgb*=1.-dirt*.35;':`float ru=smoothstep(.62,.9,texture2D(uGr,vWP.zx*.31+vWP.y*.27).g*.55+gr*.55);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-dirt*.35),texture2D(uRu,vMapUv*.8).rgb*vec3(.3,.2,.14),ru*lit*${o.refl?'.1':o.rim?'.12':'.32'});`}
        float roughnessFactor=clamp(mix(mix(.32,1.,mk.g)*vMat.y*1.5,mk.g*.55+.2,mm)*(${o.refl?'.22+gr*.95':'.8+gr*.4'})+dirt*.15,.07,1.);
        ${o.refl?`// standing water and oil in the low spots of the deck
        float pg=texture2D(uGr,vWP.xz*.027+.31).g*.7+texture2D(uGr,vWP.zx*.11).g*.3;pud=smoothstep(.0,.05,pg-uPud)*lit*(1.-smoothstep(.02,.2,abs(vWP.y)));float rim=smoothstep(-.05,.0,pg-uPud)*lit;
        diffuseColor.rgb*=1.-.45*rim-.25*pud;roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.7,rim),.05,pud);`:''}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${o.refl?'normal=normalize(mix(normal,normalize(vNormal),pud*.96));':''}`)
      .replace('#include <metalnessmap_fragment>',sk?'float metalnessFactor=mix(mrp.b*.85,.35,max(so,fr));':`float metalnessFactor=mix(vMat.x,.92,mm)*(1.-pud);`)
      .replace('#include <emissivemap_fragment>',sk?`totalEmissiveRadiance+=texture2D(map,vMapUv).rgb*mrp.r*${(+o.skin).toFixed(1)}*(1.-so)+vec3(1.,.22,.03)*(ed*ed*.35+fr*smoothstep(.8,.97,dn)*1.3)*(.6+.4*sin(uTime*9.+dn*30.));`:'totalEmissiveRadiance+=vColor*vMat.z;'+(o.hot?'totalEmissiveRadiance+=max(vColor-1.,0.);':'')+'diffuseColor.rgb*=1.-min(vMat.z,1.)*.8;')
      .replace('#include <lights_fragment_maps>',`
        vec3 wN=inverseTransformDirection(normal,viewMatrix);
        vec3 gN=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix);
        vec2 lp=vWP.xz+gN.xz*.34;
        vec4 lg=texture2D(uLG,(lp-uLGR.xy)*uLGR.zw);
        // in open space there is no room light: the sun takes over
        float sy=vWP.y,vd=0.;if(uSunC.r>0.)vd=max(1.-smoothstep(.02,.3,lg.a),max(step(24.,sy),step(sy,-1.2)));
        float l0=lgl(lg.rgb);
        float gx=lgl(texture2D(uLG,(lp+vec2(.8,0.)-uLGR.xy)*uLGR.zw).rgb)-l0;
        float gz=lgl(texture2D(uLG,(lp+vec2(0.,.8)-uLGR.xy)*uLGR.zw).rgb)-l0;
        vec3 bL=normalize(vec3(gx*3.5,l0*.9+.02,gz*3.5));
        vec3 bake=lg.rgb*uTint*mix(1.,.42,smoothstep(3.5,13.,sy))*(1.-vd);
        float sh=1.;
        #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
        sh=mix(.22,1.,getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]));
        sh=mix(1.,sh,smoothstep(-.1,.35,wN.y));
        #endif
        float nl=max(dot(wN,bL)*.62+.38,0.);
        float bounce=mix(.5,.3,wN.y*.5+.5);
        vec3 amb=uAmb*lg.a*(.7+.3*wN.y)*(1.-vd)${sk?'*1.5':''};
        reflectedLight.indirectDiffuse+=(bake*(nl*sh+bounce*.8)+amb)*diffuseColor.rgb*(1.-metalnessFactor*.75);
        vec3 wV=inverseTransformDirection(geometryViewDir,viewMatrix);
        vec3 bH=normalize(bL+wV+1e-4);
        float al=max(material.roughness*material.roughness,.03);
        reflectedLight.indirectSpecular+=bake*sh*material.specularColor*min(D_GGX(al,max(dot(wN,bH),0.)),${o.rim?'5.':'14.'})*max(dot(wN,bL),0.)*.55;
        if(vd>0.){float sn=max(dot(wN,uSunD),0.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uSunC*sn*1.15+vec3(.1,.11,.14)+vec3(.24,.12,.06)*max(dot(wN,vec3(.9,-.05,.42)),0.))*vd*(1.-metalnessFactor*.55);reflectedLight.indirectSpecular+=uSunC*material.specularColor*min(D_GGX(al,max(dot(wN,normalize(uSunD+wV)),0.)),8.)*sn*.35*vd;}
        #include <lights_fragment_maps>
        if(uProbe.w>0.){float lk=lgl(bake)*1.1+lgl(amb);radiance*=uProbe.w*${o.rim||sk?'1.9':'1.25'}*mix(1.,clamp(lk*1.1,.12,3.),smoothstep(.05,.5,material.roughness))*mix(sh,1.,.45);}else radiance*=(bake*1.1+amb)*mix(sh,1.,.45);iblIrradiance*=0.;${sk?`{ // an edge of light round every robot, so friend and foe read against a dark or smoky room: stronger further away
          float rv=1.-clamp(dot(wN,wV),0.,1.),rd=length(vViewPosition);vec3 rt=uRim.rgb;
          #ifdef USE_COLOR
          rt*=min(vColor,vec3(1.8))*smoothstep(.92,.99,max(vColor.r,max(vColor.g,vColor.b))); // loose wreckage is drawn a touch darker, and gets no edge
          #endif
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*uRim.w*(.55+.45*wN.y);reflectedLight.indirectSpecular+=rt*rv*rv*rv*mix(rv*.45,1.,smoothstep(4.,15.,rd));}`:''}${o.rim?'reflectedLight.indirectSpecular+=pow(1.-clamp(dot(gN,wV),0.,1.),5.)*(bake*.07+amb*.35)*(.55+.45*wN.y);':''}${o.refl?'if(uRefK<=0.)radiance*=1.+pud*4.;else{vec4 rp=uRefM*vec4(vWP,1.);vec2 ru=rp.xy/rp.w*.5+.5+(wN.xz-gN.xz)*.05;vec3 rc=min(texture2D(uRef,ru,material.roughness*4.).rgb,vec3(6.));float fr=.1+.9*pow(1.-clamp(dot(gN,wV),0.,1.),3.5);radiance*=.35;reflectedLight.indirectSpecular+=rc*fr*uRefK*(1.-smoothstep(.15,.8,material.roughness));}':''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float fd=length(vViewPosition);vec3 fc=uFog.rgb+lg.rgb*uTint*.035;outgoingLight=mix(outgoingLight,fc,1.-exp(-fd*uFog.w*(1.+.6*exp(-max(vWP.y,0.)*.5))));
      // while you aim, the room goes quiet: robots keep their colour, everything else loses most of it
      ${o.rim&&!sk?'':`${sk?'#ifdef USE_COLOR\n':''}if(uAim>0.){float al=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(outgoingLight,vec3(.62,.72,.86)*al*${o.loose?'.75':'.55'},uAim*${o.loose?'.4':'.8'}${sk?'*(1.-smoothstep(.92,.99,max(vColor.r,max(vColor.g,vColor.b))))':''});}${sk?'\n#endif\n':''}`}}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'uber'+(m.normalMap?1:0)+(o.rim?'r':'')+(o.refl?'f':'')+(o.chip||'')+(o.loose?'l':'')+(o.skin?'s'+o.skin:'');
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
  trace(l){const{nx,nz,occ}=this,cx=(l.x-this.x0)/LG,cz=(l.z-this.z0)/LG,R=l.r/LG;const J=l.r>12?[[1.5,.6],[-1.5,-.6]]:[[1.3,.5],[-1.3,-.5],[.5,-1.3],[-.5,1.3]];
    for(let j=0;j<l.n;j++)for(let i=0;i<l.n;i++){const x=l.ix+i,z=l.iz+j;let v=0;
      if(x>=0&&z>=0&&x<nx&&z<nz&&!this.solid[z*nx+x]){const d=Math.hypot(x+.5-cx,z+.5-cz)/R;
        if(d<1){let vis=0;for(const[a,b]of J){const sx=cx+a,sz=cz+b,dx=x+.5-sx,dz=z+.5-sz,n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz)));let ok=1;
            for(let k=1;k<n-1;k++){const px=sx+dx*k/n|0,pz=sz+dz*k/n|0;if(occ[pz*nx+px]){ok=0;break;}}vis+=ok;}
          const m=d*l.r,q=1-d*d;v=vis/J.length*q*q/(1+m*m*.1);}}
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
      const ao=this.ao[i];half[o]=h(Math.min(sum[s]*ao,60));half[o+1]=h(Math.min(sum[s+1]*ao,60));half[o+2]=h(Math.min(sum[s+2]*ao,60));half[o+3]=h(this.void&&this.solid[i]&&s===i*3?0:ao);}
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
    this.hull=SURF.hull;this.floor=SURF.floor;this.armor=SURF.armor;U.uGr.value=SURF.rust.rough;U.uRu.value=SURF.rust.map;this.rcam=new THREE.PerspectiveCamera();
    this.cam=new THREE.PerspectiveCamera(70,1,.08,900);
    this.q=QUALITY.medium;this.dyn=1;this.tris=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.tris.frustumCulled=false;
    this.fs=new THREE.Scene();this.fs.add(this.tris);this.fc=new THREE.Camera();
    const mk=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false});
    this.mDown=mk({t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}},`varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float k;
      void main(){vec3 c=min(texture2D(t,v+p*vec2(-1.,-1.)).rgb,vec3(20.))+min(texture2D(t,v+p*vec2(1.,-1.)).rgb,vec3(20.))+min(texture2D(t,v+p*vec2(-1.,1.)).rgb,vec3(20.))+min(texture2D(t,v+p).rgb,vec3(20.));c*=.25;if(any(isnan(c))||any(isinf(c)))c=vec3(0.); // one bad pixel must not spread through the bloom
      if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.1,3.4,l)*min(1.,6./max(l,.01));}gl_FragColor=vec4(c,1.);}`);
    this.mUp=mk({t:{value:null},h:{value:null},p:{value:new THREE.Vector2()}},`varying vec2 v;uniform sampler2D t,h;uniform vec2 p;
      void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+p*vec2(1,0)).rgb+texture2D(t,v-p*vec2(1,0)).rgb+texture2D(t,v+p*vec2(0,1)).rgb+texture2D(t,v-p*vec2(0,1)).rgb)*2.;
      c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+p*vec2(1,-1)).rgb+texture2D(t,v+p*vec2(-1,1)).rgb;gl_FragColor=vec4(c/16.*.85+texture2D(h,v).rgb,1.);}`);
    this.mOut=mk({t:{value:null},b:{value:null},slow:{value:0},hurt:{value:0},time:{value:0},asp:{value:1},fade:{value:1},kick:{value:0},fx:{value:0},clr:U.uClr,ao:{value:null},aok:{value:0},px:{value:new THREE.Vector2()},sw:{value:[0,1,2].map(()=>new THREE.Vector4())}},`varying vec2 v;uniform vec4 sw[3];uniform sampler2D t,b,ao;uniform float aok;uniform vec2 px;uniform float slow,hurt,time,asp,fade,kick,fx,clr;float lm(vec3 c){float l=dot(c,vec3(.3,.59,.11));return sqrt(l/(1.+l));}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      // AgX: bright fire and lamps roll off to white the way film does, instead of clipping to pure yellow or blue
      vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*max(v,1e-6);
        v=clamp((log2(v)+12.47393)/16.5,0.,1.);vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;
        v=pow(max(v,0.),vec3(1.5));v=mix(vec3(dot(v,vec3(.2126,.7152,.0722))),v,1.32);
        return pow(clamp(mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v,0.,1.),vec3(2.2));}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*(.0012+slow*.03+kick*.05);
      vec2 V=v;for(int i=0;i<3;i++)if(sw[i].w>0.){vec2 g=(v-sw[i].xy)*vec2(asp,1.);float l=length(g)+1e-4,e=(l-sw[i].z)/(sw[i].z*.22+.01);V-=g/l/vec2(asp,1.)*exp(-e*e)*sw[i].w;} // the air bends light as a blast wave passes
      vec3 c;c.r=texture2D(t,V-o).r;c.g=texture2D(t,V).g;c.b=texture2D(t,V+o).b;
      vec3 nE=texture2D(t,v+vec2(px.x,0.)).rgb,nW=texture2D(t,v-vec2(px.x,0.)).rgb,nN=texture2D(t,v+vec2(0.,px.y)).rgb,nS=texture2D(t,v-vec2(0.,px.y)).rgb,nb=nE+nW+nN+nS;
      if(fx>0.){ // no multisampling on this setting: find the edge and blend along it
        float e=lm(nE),w=lm(nW),n=lm(nN),s=lm(nS),o=lm(c),hi=max(max(max(e,w),max(n,s)),o),lo=min(min(min(e,w),min(n,s)),o),ct=hi-lo;
        if(ct>max(.07,hi*.22)){vec2 g=vec2(s-n,e-w);g/=max(max(abs(g.x),abs(g.y)),1e-4);g*=px;vec3 a=texture2D(t,v+g*.6).rgb+texture2D(t,v-g*.6).rgb,b=texture2D(t,v+g*1.7).rgb+texture2D(t,v-g*1.7).rgb;float k=.75*smoothstep(0.,.5,ct/hi);c=mix(c,(a+b)*.25,k);nb=mix(nb,c*4.,k);}}
      c=clamp(c+(c-nb*.25)*.13/(1.+c),0.,24.);if(any(isnan(c)))c=vec3(0.);
      if(aok>0.){vec2 q=px;float a=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)a+=texture2D(ao,v+q*vec2(i,j)*2.7).r;a/=9.;c*=mix(1.,a,smoothstep(2.2,.5,max(c.r,max(c.g,c.b))));}
      if(slow>.01){vec3 s=texture2D(t,v-d*.02*slow).rgb+texture2D(t,v-d*.045*slow).rgb;c=mix(c,(c+s)/3.,slow*smoothstep(.06,.4,r));}
      c+=texture2D(b,v).rgb*(.2+slow*.1);
      c*=1.-r*(.75+slow*.6);
      c=agx(c*4.1);float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,mix(vec3(l),c,.5)*vec3(1.03,1.,.9),slow*.75);
      c=max(mix(vec3(l),c,1.15),0.);c=c*c*(3.-2.*c)*.42+c*.58;c*=mix(vec3(.8,1.,1.2),vec3(1.05,1.,.93),smoothstep(.05,.42,l));/* cold shadows, warm light: fire and red robots stand off the steel */
      c=mix(c,vec3(.75,.05,.02)*(l+.25),clamp(hurt*smoothstep(mix(.05,.16,clr),mix(.5,.62,clr),r),0.,.85));
      c+=(h(v*vec2(asp,1.)*700.+fract(time)*9.)-.5)*(.008+slow*.02);
      gl_FragColor=vec4(pow(max(c*fade,0.),vec3(1./2.2)),1.);}`);
    // ambient occlusion from the depth buffer, at half size: contact shadows wherever things meet
    this.mAO=mk({z:{value:null},inv:{value:new THREE.Matrix4()},nf:{value:new THREE.Vector2()},pr:{value:1},N:{value:8},asp:{value:1}},`varying vec2 v;uniform highp sampler2D z;uniform mat4 inv;uniform vec2 nf;uniform float pr,asp;uniform int N;
      vec3 P(vec2 u){float d=texture2D(z,u).r;float e=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));vec4 q=inv*vec4(u*2.-1.,1.,1.);vec3 r=q.xyz/q.w;return r*(e/-r.z);}
      void main(){vec3 p=P(v);if(-p.z>45.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      vec2 g=mod(floor(gl_FragCoord.xy),4.);float a0=fract(52.9829189*fract(dot(g,vec2(.06711056,.00583715))*7.))*6.2832,R=.55,rs=min(R*pr/-p.z,.16),o=0.;
      for(int i=0;i<16;i++){if(i>=N)break;float k=(float(i)+.5)/float(N),a=a0+float(i)*2.39996;vec3 w=P(v+vec2(cos(a)/asp,sin(a))*rs*k)-p;float d=dot(w,w);o+=max(0.,dot(w,n)-.015+p.z*.0012)/(d+.02)*max(0.,1.-d/(R*R));}
      gl_FragColor=vec4(clamp(1.-o*.62/float(N)*1.15,0.,1.));}`);
    this.rts=[];this.env();
  }
  env(){const s=new THREE.Scene(),b=(x,y,z,w,h,d,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m);};
    b(0,0,0,20,12,20,0x2a2c2f,1);for(const x of[-6,-2,2,6])b(x,5,0,1,.2,12,0xffffff,7);b(-9,1,0,.2,1,14,0xffdcb8,2.4);b(9,1,0,.2,1,14,0xc8dcf0,2.4);b(0,-5.5,0,18,.1,18,0x11151a,1);b(0,2,9.5,12,.4,.1,0xffffff,4);
    const p=this.pm=new THREE.PMREMGenerator(this.r);this.envTex=p.fromScene(s,.03).texture;this.probes=[];}
  // one all-round picture per room, taken when the level loads
  capture(scene,rooms,hide){for(const q of this.probes)q?.rt.dispose();this.probes=[];U.uProbe.value.w=0;scene.environment=this.envTex;const c=this.cube??=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType}),cam=this.ccam??=new THREE.CubeCamera(.1,400,c),vis=hide.map(h=>h.visible),on=U.uRefK.value;hide.forEach(h=>h.visible=false);U.uRefK.value=0;
    for(const r of rooms){if(r.probe===false||r.w*r.d<300&&rooms.length>1)continue;cam.position.set(r.x+r.w/2,Math.min(3,r.h*.45),r.z+r.d/2);cam.update(this.r,scene);this.probes[r.id]={rt:this.pm.fromCubemap(c.texture),r,p:cam.position.clone()};}
    hide.forEach((h,i)=>h.visible=vis[i]);U.uRefK.value=on;this.at=null;}
  noProbe(){this.at=null;U.uProbe.value.w=0;}
  useProbe(scene,id){const q=this.probes[id];if(!q){if(this.at){this.noProbe();scene.environment=this.envTex;}return;}if(this.at===q)return;this.at=q;const r=q.r;scene.environment=q.rt.texture;U.uProbe.value.set(q.p.x,q.p.y,q.p.z,1);U.uBx0.value.set(r.x,0,r.z);U.uBx1.value.set(r.x+r.w,r.h,r.z+r.d);}
  quality(name){this.q=QUALITY[name]||QUALITY.medium;this.qn=name;this.dyn=1;this.r.shadowMap.enabled=this.q.shadow>0;this.resize(true);}
  resize(force){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5),k=this.q.scale*this.dyn;
    const W=Math.max(320,Math.round(w*dpr*k)),H=Math.max(180,Math.round(h*dpr*k));
    if(!force&&W===this.W&&H===this.H)return;this.W=W;this.H=H;
    this.r.setPixelRatio(1);this.r.setSize(Math.round(w*Math.min(dpr,1.25)),Math.round(h*Math.min(dpr,1.25)),false);
    this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    for(const t of this.rts)t.dispose();this.rts=[];
    const rt=(a,b,s=0,dep=false)=>{const t=new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,samples:s,depthBuffer:dep});t.texture.generateMipmaps=false;this.rts.push(t);return t;};
    this.main=rt(W,H,this.q.msaa,true);if(this.q.ao){const z=this.main.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);this.main.addEventListener('dispose',()=>z.dispose());this.aoT=rt(W>>1,H>>1);}else this.aoT=null;
    if(this.q.refl){const t=this.refl=rt(Math.max(64,W*this.q.refl|0),Math.max(64,H*this.q.refl|0),0,true);t.texture.generateMipmaps=true;t.texture.minFilter=THREE.LinearMipmapLinearFilter;U.uRef.value=t.texture;}else{this.refl=null;U.uRef.value=null;}this.d=[];this.u=[];let a=W>>1,b=H>>1;
    for(let i=0;i<5;i++){a=Math.max(2,a>>(i?1:1));b=Math.max(2,b>>1);this.d.push(rt(a,b));this.u.push(rt(a,b));}}
  pass(m,out){this.tris.material=m;this.r.setRenderTarget(out);this.r.render(this.fs,this.fc);}
  // floor reflections: draw the room again from under the floor, small, without the floor itself
  mirror(scene,hide){const c=this.cam,m=this.rcam;c.updateMatrixWorld();const p=new THREE.Vector3().setFromMatrixPosition(c.matrixWorld),d=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion),u=new THREE.Vector3(0,1,0).applyQuaternion(c.quaternion);
    m.position.set(p.x,-p.y,p.z);m.up.set(u.x,-u.y,u.z);m.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);m.projectionMatrix.copy(c.projectionMatrix);m.projectionMatrixInverse.copy(c.projectionMatrixInverse);m.updateMatrixWorld();
    U.uRefM.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);for(const h of hide)h.visible=false;const a=this.r.shadowMap.autoUpdate;this.r.shadowMap.autoUpdate=false;this.r.setRenderTarget(this.refl);this.r.render(scene,m);this.r.shadowMap.autoUpdate=a;for(const h of hide)h.visible=h.userData.on!==false;}
  render(scene,floors=[]){const r=this.r;r.info.reset();const on=this.refl&&floors.length;U.uRefK.value=on?1:0;if(on)this.mirror(scene,floors);r.setRenderTarget(this.main);r.render(scene,this.cam);this.stats={calls:r.info.render.calls,tris:r.info.render.triangles};
    let src=this.main;for(let i=0;i<5;i++){const u=this.mDown.uniforms;u.t.value=src.texture;u.p.value.set(1/src.width,1/src.height);u.k.value=i?0:1;this.pass(this.mDown,this.d[i]);src=this.d[i];}
    let up=this.d[4];for(let i=3;i>=0;i--){const u=this.mUp.uniforms;u.t.value=up.texture;u.h.value=this.d[i].texture;u.p.value.set(1/up.width,1/up.height);this.pass(this.mUp,this.u[i]);up=this.u[i];}
    if(this.aoT){const u=this.mAO.uniforms,c=this.cam;u.z.value=this.main.depthTexture;u.inv.value.copy(c.projectionMatrixInverse);u.nf.value.set(c.near,c.far);u.pr.value=c.projectionMatrix.elements[5]*.5;u.N.value=this.q.ao;u.asp.value=c.aspect;this.pass(this.mAO,this.aoT);}
    const o=this.mOut.uniforms;o.ao.value=this.aoT?.texture??null;o.aok.value=this.aoT?1:0;o.px.value.set(1/this.W,1/this.H);o.fx.value=this.q.msaa?0:1;o.t.value=this.main.texture;o.b.value=up.texture;o.asp.value=this.cam.aspect;this.pass(this.mOut,null);}
  // blast waves on screen: where each is, how wide and how strong
  shock(list){const v=this.sv??=new THREE.Vector3(),u=this.mOut.uniforms.sw.value,c=this.cam;for(let i=0;i<3;i++){const s=list[i];u[i].w=0;if(!s)continue;v.set(s.x,s.y,s.z).applyMatrix4(c.matrixWorldInverse);const d=-v.z;if(d<1)continue;v.applyMatrix4(c.projectionMatrix);const k=s.t/.38,R=s.r*(.3+2.6*Math.sqrt(k))/d/(2*Math.tan(c.fov*Math.PI/360));u[i].set(v.x*.5+.5,v.y*.5+.5,R,.03*(1-k)*(1-k)*Math.min(1,s.r/5)*Math.min(1,14/d));}}
}
