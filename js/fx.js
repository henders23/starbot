// Particles, tracers, decals and the small pool of real-time lights.
import * as THREE from '../vendor/three.module.min.js';
import {rnd,clamp,lerp} from './util.js';
import {U} from './gfx.js';

export const P={GLOW:0,SMOKE:1,RING:2,SPARK:3,FIRE:4,FLASH:5,BOIL:6};
const HOT=`vec3 hot(float t){vec3 k=mix(vec3(0.),vec3(1.1,.13,.012),smoothstep(0.,.3,t));k=mix(k,vec3(2.7,.85,.16),smoothstep(.25,.62,t));return mix(k,vec3(4.2,3.,1.7),smoothstep(.6,1.,t));}`; // glowing metal and fire: dull red to orange to near white
export class Fx{
  constructor(scene,max){
    this.scene=scene;this.max=max;this.n=0;this.cap=max+700;
    this.d=[];for(let i=0;i<max;i++)this.d.push({l:0});this.at=0;
    const g=this.g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    const a=(n,s)=>{const t=new THREE.InstancedBufferAttribute(new Float32Array(this.cap*s),s);t.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t);return t;};
    this.aP=a('iP',4);this.aC=a('iC',4);this.aV=a('iV',4);
    this.mat=new THREE.ShaderMaterial({uniforms:{uLG:U.uLG,uLGR:U.uLGR,uDay:U.uDay,uClr:U.uClr,uAim:U.uAim},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
      vertexShader:`attribute vec4 iP,iC,iV;varying vec2 q;varying vec4 c;varying float ty;varying vec2 e;varying vec3 lt;uniform sampler2D uLG;uniform vec4 uLGR;uniform float uDay,uClr,uAim;
        void main(){q=position.xy;c=iC;ty=iV.w;e=iV.yz;lt=vec3(1.);vec3 p=iP.xyz;
        if(ty>1.5&&ty<2.5){p+=vec3(position.x,0.,position.y)*iP.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);return;}
        // smoke takes its brightness from the baked room light
        if(ty>.5&&ty<1.5){c.a*=smoothstep(.6,5.5,-(viewMatrix*vec4(p,1.)).z);}if(ty>5.5)c.a*=smoothstep(.5,4.,-(viewMatrix*vec4(p,1.)).z);if(ty>.5&&ty<1.5||ty>5.5)lt=min(texture2D(uLG,(p.xz-uLGR.xy)*uLGR.zw).rgb*mix(1.,.45,smoothstep(3.,12.,p.y)),vec3(5.))*.55+.16+uDay;
        vec4 m=viewMatrix*vec4(p,1.);
        // whatever burns or smokes between you and your target thins out, most of all in the middle of the view
        if(ty>.5&&ty<1.5||ty>3.5&&ty<4.5||ty>5.5){vec4 sp=projectionMatrix*m;float mid=smoothstep(.75,.1,length(sp.xy/max(sp.w,.1)*vec2(1.,.8))),near=1.-smoothstep(5.,17.,-m.z);c.a*=1.-uClr*near*(.35+.4*mid);if(ty>3.5&&ty<4.5)c.rgb*=1.-uClr*near*.3;c*=1.-uAim*.45;}
        if(ty<1.5||ty>2.5){vec4 clip=projectionMatrix*m;float radius=length(clip.xy/max(.1,clip.w));c.a*=mix(1.,.4+.6*smoothstep(.015,.2,radius),uAim);}
        if(ty>2.5&&ty<3.5){c.a*=mix(1.,smoothstep(.8,3.4,-m.z),uClr);vec3 v=(viewMatrix*vec4(iV.xyz,0.)).xyz;vec3 s=cross(v,m.xyz);s/=max(length(s),1e-4);m.xyz+=v*position.y*.5+s*position.x*iP.w;}
        else{float a=iV.x,cs=cos(a),sn=sin(a),z=iP.w;
          // pull smoke and fireballs a little towards the eye at the same size on screen, so floors and crates do not slice through them
          if(ty>.5&&ty<1.5||ty>5.5){float f=1.-min(.4,z*.55/max(-m.z,.1));m.xyz*=f;z*=f;}
          m.xy+=mat2(cs,sn,-sn,cs)*position.xy*z;}
        gl_Position=projectionMatrix*m;}`,
      fragmentShader:`${HOT}varying vec2 q;varying vec4 c;varying float ty;varying vec2 e;varying vec3 lt;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){return n(p)*.55+n(p*2.3+5.)*.3+n(p*5.1+9.)*.15;}
        void main(){float r=dot(q,q);if(r>1.&&(ty<2.5||ty>3.5))discard;
        if(ty<.5){float a=1.-r;a*=a*a;gl_FragColor=vec4(c.rgb*a*c.a,0.);}
        else if(ty<1.5){ // smoke: billows lit from above, thinning as they age
          vec2 u=q*1.5+e.y*23.;float d=fb(u),a=smoothstep(.22+e.x*.3,.8,d+(1.-r)*.55-.12)*smoothstep(1.,.35,r)*c.a;float s=clamp(.62+(d-fb(u+vec2(-.12,.22)))*3.2,.25,1.5);gl_FragColor=vec4(c.rgb*lt*s*a,a);}
        else if(ty<2.5){float d=sqrt(r),a=smoothstep(.55,.93,d)*smoothstep(1.,.93,d)*c.a;gl_FragColor=vec4(c.rgb*a,0.);}
        else if(ty<3.5){float a=max(0.,1.-q.x*q.x)*max(0.,1.-q.y*q.y);gl_FragColor=vec4(c.rgb*(a+a*a*a*2.)*c.a,0.);}
        else if(ty<4.5){ // fire: burns away from the edges in, white-hot to red to soot
          vec2 u=q*1.35+e.y*29.;float d=fb(u+fb(u*1.3+e.x*.9)*.7),b=d+(1.-r)*.62-e.x*1.05;float a=smoothstep(.18,.42,b)*smoothstep(1.,.55,r);float t=clamp((b-.2)*1.5*(1.-e.x*.55),0.,1.);
          vec3 k=mix(vec3(.055,.01,.003),vec3(1.,.2,.025),smoothstep(.02,.35,t));k=mix(k,vec3(2.1,1.,.28),smoothstep(.3,.66,t));k=mix(k,vec3(3.,2.3,1.35),smoothstep(.62,1.,t));gl_FragColor=vec4(k*c.rgb*a*c.a,a*.72*c.a);}
        else if(ty>5.5){ // fireball: a rolling lump that burns inside, then cools into its own black smoke
          vec2 u=q*1.9+e.y*31.;vec2 w=vec2(n(u*1.3+e.x*1.3),n(u*1.3+7.-e.x*1.1))-.5;float d=fb(u+w*.6),d2=fb(u+w*.6+vec2(-.13,.22));
          float dome=sqrt(max(0.,1.-r)),b=d*.95+dome*.75-.42;float a=smoothstep(.1,.3+e.x*.35,b)*smoothstep(1.,.5,r)*c.a*smoothstep(1.,.55,e.x);
          float sh=clamp(.5+(d-d2)*4.2+dome*.25,.12,1.6);              // lit from above, dark in the folds
          float t=(d*1.7+dome*.3)-e.x*(2.3+.6*e.y)-.14;               // heat left, hottest in the thick of it
          vec3 k=hot(clamp(t,0.,1.))*(.5+.75*sh)*c.rgb;gl_FragColor=vec4((k+vec3(.06,.056,.052)*lt*sh)*a,a);}
        else{ // muzzle flash: ragged star with a hot core
          float R=sqrt(r),A=atan(q.y,q.x),s=n(vec2(cos(A)*2.3+e.y*40.,sin(A)*2.3+e.y*17.));s=.16+.95*s*s*s*1.6;float k=max(0.,1.-R/s);gl_FragColor=vec4(c.rgb*(k*k*1.3+exp(-r*26.)*1.6)*c.a,0.);}}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=10;scene.add(this.mesh);
    // decals
    const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
    let gr=x.createRadialGradient(64,64,2,64,64,40);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.25,'rgba(0,0,0,.9)');gr.addColorStop(.35,'rgba(150,140,130,.55)');gr.addColorStop(.6,'rgba(20,18,16,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
    for(let i=0;i<260;i++){const a=rnd(6.28),r=Math.pow(Math.random(),.7)*52,s=rnd(4,20)*(1-r/80);gr=x.createRadialGradient(192+Math.cos(a)*r,64+Math.sin(a)*r,0,192+Math.cos(a)*r,64+Math.sin(a)*r,s);gr.addColorStop(0,'rgba(4,3,3,.3)');gr.addColorStop(1,'rgba(4,3,3,0)');x.fillStyle=gr;x.fillRect(128,0,128,128);}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    this.ND=260;const dg=new THREE.PlaneGeometry(1,1);this.du=new THREE.InstancedBufferAttribute(new Float32Array(this.ND),1);dg.setAttribute('k',this.du);this.db=new THREE.InstancedBufferAttribute(new Float32Array(this.ND).fill(-99),1);dg.setAttribute('b',this.db);this.time=0;this.uT={value:0};this.trails=[];this.shocks=[];
    const dm=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    dm.onBeforeCompile=s=>{s.uniforms.uT=this.uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float k,b;uniform float uT;varying vec4 vH;').replace('#include <uv_vertex>','#include <uv_vertex>\nvH=vec4(uv*2.-1.,k,uT-b);vMapUv=vec2(vMapUv.x*.5+k*.5,vMapUv.y);');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 dq=texture2D(map,vMapUv);diffuseColor=vec4(dq.rgb*.12,dq.a);
        float hr=dot(vH.xy,vH.xy);if(vH.z<.5){float t=.95*exp(-vH.w*1.5)*smoothstep(.3,.02,hr);diffuseColor.rgb+=hot(t)*1.6;} // a fresh bullet hole glows, then cools
        else{vec2 u=vH.xy*4.;float m=1.-abs(hn(u*1.7)*2.-1.),f=hn(u*6.5),t=1.1*exp(-vH.w*.45)*smoothstep(.62,.02,hr)*smoothstep(.72,1.,m*.72+f*.4)*(.55+.6*f)-.04;diffuseColor.rgb+=hot(clamp(t,0.,1.))*1.3;} // embers creep along the cracks of a scorch mark`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vH;'+HOT+'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}');};
    this.dec=new THREE.InstancedMesh(dg,dm,this.ND);this.dec.frustumCulled=false;this.dec.renderOrder=2;this.di=0;this.o=new THREE.Object3D();this.v=new THREE.Vector3();
    this.z=new THREE.Matrix4().makeScale(0,0,0);this.clear();scene.add(this.dec);
    this.lights=[];for(let i=0;i<3;i++){const l=new THREE.PointLight(0xffffff,0,14,1.6);l.t=0;l.d=1;l.p=0;scene.add(l);this.lights.push(l);}
  }
  clear(){for(let i=0;i<this.ND;i++)this.dec.setMatrixAt(i,this.z);this.dec.instanceMatrix.needsUpdate=true;for(const p of this.d)p.l=0;if(this.trails)this.trails.length=this.shocks.length=0;}
  limit(n){this.live=Math.min(n,this.max);}
  add(t,x,y,z,vx,vy,vz,life,s0,s1,r,g,b,a=1,grav=0,drag=0){
    const N=this.live||this.max;let p=this.d[this.at];for(let i=0;i<6&&t!==P.BOIL&&p.t===P.BOIL&&p.l>.25;i++){this.at=(this.at+1)%N;p=this.d[this.at];}this.at=(this.at+1)%N; // sparks do not push out a fireball that is still burning
    if(this.opt?.flashes===false&&(t===P.FLASH||t===P.GLOW))a*=.24;p.t=t;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.l=p.L=life;p.s0=s0;p.s1=s1;p.r=r;p.g=g;p.b=b;p.a=a;p.gr=grav;p.dr=drag;p.ro=rnd(6.28);p.sd=Math.random();p.rs=rnd(-.8,.8);return p;}
  // one-frame streak used for bullets and beams
  streak(x,y,z,vx,vy,vz,s,r,g,b,a=1){if(this.im.length<690)this.im.push([x,y,z,vx,vy,vz,s,r,g,b,a]);}
  im=[];bolts=[];
  // jagged lightning that lasts a few frames
  bolt(x,y,z,X,Y,Z){const p=[[x,y,z]],d=Math.hypot(X-x,Y-y,Z-z),n=Math.max(3,Math.min(9,d*1.3|0)),j=Math.min(.45,d*.09);for(let i=1;i<n;i++){const k=i/n;p.push([x+(X-x)*k+rnd(-j,j),y+(Y-y)*k+rnd(-j,j),z+(Z-z)*k+rnd(-j,j)]);}p.push([X,Y,Z]);this.bolts.push({p,t:.07});if(this.bolts.length>24)this.bolts.shift();this.sparks(X,Y,Z,0,.5,0,2,[.5,.8,1],5);}
  light(x,y,z,c,i,life,dist=14){if(this.opt?.flashes===false)i*=.18;let b=this.lights[0];for(const l of this.lights)if(l.t/l.d*l.p<b.t/b.d*b.p)b=l;if(b.t>0&&b.t/b.d*b.p>i)return;b.position.set(x,y,z);b.color.set(c);b.p=i;b.t=b.d=life;b.distance=dist;}
  sparks(x,y,z,nx,ny,nz,n,c=[1,.6,.2],sp=7){for(let i=0;i<n;i++){const k=rnd(.35,1.25);this.add(P.SPARK,x,y,z,(nx*sp*.6+rnd(-sp,sp)*.6)*k,(ny*sp*.6+rnd(-.2,1)*sp*.6)*k,(nz*sp*.6+rnd(-sp,sp)*.6)*k,rnd(.12,.7),.011,.003,c[0]*14,c[1]*14,c[2]*14,1,14,.8);}}
  smoke(x,y,z,n,s=1,dark=.12){const d=dark*1.5+.03;for(let i=0;i<n;i++)this.add(P.SMOKE,x+rnd(-.3,.3)*s,y+rnd(-.2,.3)*s,z+rnd(-.3,.3)*s,rnd(-.8,.8)*s,rnd(.3,1.4),rnd(-.8,.8)*s,rnd(1,2.4),.3*s,1.35*s,d,d,d*1.03,.5,-.3,1.5);}
  fire(x,y,z,s,n=1,up=1.6){for(let i=0;i<n;i++)this.add(P.FIRE,x+rnd(-.3,.3)*s,y+rnd(-.1,.3)*s,z+rnd(-.3,.3)*s,rnd(-.4,.4)*s,rnd(.5,1.3)*up,rnd(-.4,.4)*s,rnd(.4,.85),s*.55,s*.95,3,3,3,1,-.6,1);}
  // muzzle flash: a ragged burst at the barrel and a shorter one ahead of it
  muzzle(x,y,z,dx,dy,dz,s,c=[1,.75,.4]){const r=c[0]*13,g=c[1]*11,b=c[2]*9;this.add(P.FLASH,x+dx*s*.25,y+dy*s*.25,z+dz*s*.25,0,0,0,.045,s*1.15,s*.8,r,g,b);this.add(P.FLASH,x+dx*s*.75,y+dy*s*.75,z+dz*s*.75,0,0,0,.04,s*.75,s*.5,r,g,b);if(Math.random()<.35)this.add(P.SMOKE,x+dx*.2,y+dy*.2,z+dz*.2,dx*1.4,dy*1.4+.5,dz*1.4,rnd(.5,1),.07,.42*s+.1,.3,.3,.31,.2,-.2,2.5);}
  // an explosion with no floor and no air: a clean expanding ball, a shock ring and sparks that never fall
  burst(x,y,z,r,c=[1,.5,.14],k=1){this.add(P.GLOW,x,y,z,0,0,0,.16,r*1.1,r*2,c[0]*9,c[1]*9,c[2]*9);this.add(P.RING,x,y,z,0,0,0,.9,r*.2,r*2.1,c[0]*3,c[1]*3,c[2]*3,.7);
    for(let i=0;i<16*k;i++){const a=rnd(6.28),u=rnd(-1,1),w=Math.sqrt(1-u*u),q=rnd(.35,1),X=Math.cos(a)*w*q,Y=u*q,Z=Math.sin(a)*w*q;this.add(P.FIRE,x+X*r*.15,y+Y*r*.15,z+Z*r*.15,X*r*1.7,Y*r*1.7,Z*r*1.7,rnd(.5,1.4),r*rnd(.18,.34),r*rnd(.45,.8),3,3,3,1,0,2.2);}
    for(let i=0;i<7*k;i++)this.add(P.SMOKE,x+rnd(-.3,.3)*r,y+rnd(-.3,.3)*r,z+rnd(-.3,.3)*r,rnd(-.3,.3)*r,rnd(-.3,.3)*r,rnd(-.3,.3)*r,rnd(1.6,3.2),r*.3,r,.07,.065,.06,.7,0,.6);
    for(let i=0;i<30*k;i++){const a=rnd(6.28),u=rnd(-1,1),w=Math.sqrt(1-u*u),q=rnd(1,4.5)*r;this.add(P.SPARK,x,y,z,Math.cos(a)*w*q,u*q,Math.sin(a)*w*q,rnd(.5,1.8),.012*r+.01,.003,c[0]*12,c[1]*12,c[2]*12,1,0,.5);}}
  blast(x,y,z,r,c=[1,.5,.14]){if(this.zero){this.burst(x,y,z,r*.8,c,.6);this.light(x,y,z,new THREE.Color(...c),130,.42,r*3.8);return;}const odd=c[2]>.5||c[1]>.8,t=odd?c.map(v=>v*6):[2.9,2.9,2.9],gy=Math.max(.1,y-.3);
    this.add(P.GLOW,x,y,z,0,0,0,.11,r*.8,r*1.5,c[0]*9,c[1]*9,c[2]*9,1);
    this.shocks.push({x,y,z,r,t:0});if(this.shocks.length>3)this.shocks.shift();
    // the fireball: big lumps thrown out fast and stopped by the air, which then climb and turn to smoke
    for(let i=0;i<15;i++){const a=rnd(6.28),q=Math.sqrt(Math.random()),u=rnd(-.1,1),k=rnd(.75,1.25),inn=i<5;this.add(P.BOIL,x+Math.cos(a)*q*r*.14,y+u*r*.1,z+Math.sin(a)*q*r*.14,Math.cos(a)*q*r*(inn?1.3:2.9)*k,(u*r*(inn?2:1.9)+.4)*k,Math.sin(a)*q*r*(inn?1.3:2.9)*k,inn?rnd(1.5,2.6):rnd(.8,1.7),r*rnd(.12,.2),r*(inn?rnd(.5,.68):rnd(.32,.5)),odd?c[0]*1.6:1,odd?c[1]*1.6:1,odd?c[2]*1.6:1,1,-1.3,3.6);}
    // burning pieces that arc away on trails of fire and smoke
    if(r>2.4)for(let i=0;i<Math.min(7,2+r*.7|0);i++){const a=rnd(6.28),k=rnd(.8,1.5);this.trail(x,y+.2,z,Math.cos(a)*r*1.5*k,rnd(.9,2)*r*.9+1.5,Math.sin(a)*r*1.5*k,rnd(.7,1.5),rnd(.09,.16)*Math.sqrt(r),odd?c:null);}
    this.sparks(x,y,z,0,.6,0,34,c,r*3.6);
    for(let i=0;i<9;i++)this.add(P.SPARK,x,y,z,rnd(-1,1)*r*1.3,rnd(.6,2)*r,rnd(-1,1)*r*1.3,rnd(.9,1.9),.02,.006,c[0]*12,c[1]*9,c[2]*8,1,7,.4); // embers
    for(let i=0;i<4;i++){const d=rnd(.05,.09);this.add(P.SMOKE,x+rnd(-1,1)*r*.3,y+rnd(0,.5),z+rnd(-1,1)*r*.3,rnd(-1.2,1.2),rnd(.8,2.2),rnd(-1.2,1.2),rnd(2.6,4.6),r*.24,r*rnd(.8,1.05),d,d*.96,d*.94,.6,-.4,1.3);}
    for(let i=0;i<8;i++){const a=i*.785+rnd(.5);this.add(P.SMOKE,x+Math.cos(a)*r*.25,gy+.1,z+Math.sin(a)*r*.25,Math.cos(a)*r*2.6,.25,Math.sin(a)*r*2.6,rnd(.6,1.1),r*.14,r*.42,.34,.32,.3,.3,-.1,3.4);} // dust thrown along the floor
    this.light(x,y+.4,z,new THREE.Color(...c),150,.75,r*4);const fl=this.ground?this.ground(x,y,z):0;if(y-fl<r)this.decal(x,fl+.015,z,0,1,0,r*1.15,1);}
  trail(x,y,z,vx,vy,vz,T,s,c){if(this.trails.length<26)this.trails.push({x,y,z,vx,vy,vz,t:T,T,s,c,n:0});}
  decal(x,y,z,nx,ny,nz,s,k=0){const o=this.o;o.position.set(x+nx*.012,y+ny*.012,z+nz*.012);o.lookAt(this.v.set(x+nx,y+ny,z+nz));o.rotateZ(rnd(6.28));o.scale.set(s,s,1);o.updateMatrix();
    this.dec.setMatrixAt(this.di,o.matrix);this.du.setX(this.di,k);this.db.setX(this.di,this.time);this.dec.instanceMatrix.needsUpdate=this.du.needsUpdate=this.db.needsUpdate=true;this.di=(this.di+1)%this.ND;}
  update(dt,rdt,vents){
    this.time+=dt;this.uT.value=this.time;
    for(let i=this.trails.length-1;i>=0;i--){const q=this.trails[i],c=q.c;q.t-=dt;if(q.t<=0){this.trails.splice(i,1);continue;}if(!this.zero)q.vy-=10*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<.08&&!this.zero){q.y=.08;q.vy*=-.35;q.vx*=.5;q.vz*=.5;}
      const k=q.t/q.T;this.streak(q.x,q.y,q.z,q.vx*.04,q.vy*.04+.001,q.vz*.04,q.s*.3,...(c?c.map(v=>v*9*k):[13*k,7*k,2.5*k]));
      for(q.n+=dt*44;q.n>1;q.n--)this.add(P.BOIL,q.x-q.vx*dt*q.n*.5,q.y,q.z-q.vz*dt*q.n*.5,q.vx*.12+rnd(-.2,.2),q.vy*.1+.3,q.vz*.12+rnd(-.2,.2),rnd(.5,1.3)*(.4+.6*k),q.s*.9,q.s*rnd(1.6,2.9),c?c[0]:k,c?c[1]:k,c?c[2]:k,.85,-.5,1.5);}
    for(let i=this.shocks.length-1;i>=0;i--)if((this.shocks[i].t+=dt)>.38)this.shocks.splice(i,1);
    let n=0;const A=this.aP.array,B=this.aC.array,D=this.aV.array;
    const put=(x,y,z,s,r,g,b,a,vx,vy,vz,t)=>{const i=n*4;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=s;B[i]=r;B[i+1]=g;B[i+2]=b;B[i+3]=a;D[i]=vx;D[i+1]=vy;D[i+2]=vz;D[i+3]=t;n++;};
    for(const p of this.d){if(p.l<=0)continue;p.l-=dt;if(p.l<=0)continue;
      for(const v of vents){const dx=v.x-p.x,dy=1.8-p.y,dz=v.z-p.z,q=Math.hypot(dx,dy,dz);if(q<14){const f=dt*90/(q+1);p.vx+=dx/q*f;p.vy+=dy/q*f;p.vz+=dz/q*f;}}
      const k=1-Math.min(1,p.dr*dt);p.vx*=k;p.vy=p.vy*k-(this.zero?0:p.gr*dt);p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      if(p.y<.02&&p.t===P.SPARK&&!this.zero){p.y=.02;p.vy*=-.4;p.vx*=.6;p.vz*=.6;}
      const f=p.l/p.L,s=lerp(p.s1,p.s0,f);
      if(p.t===P.SPARK)put(p.x,p.y,p.z,s+.005,p.r,p.g*(.35+.65*f),p.b*f,Math.min(1,f*1.8)*p.a,p.vx*.035,p.vy*.035+.001,p.vz*.035,3);
      else if(p.t===P.SMOKE)put(p.x,p.y,p.z,s,p.r,p.g,p.b,p.a*Math.min(1,f*1.6)*Math.min(1,(1-f)*8+.2),p.ro+p.rs*(p.L-p.l)*.5,1-f,p.sd,1);
      else if(p.t===P.FIRE)put(p.x,p.y,p.z,s,p.r,p.g,p.b,p.a*Math.min(1,(1-f)*12+.3),p.ro+p.rs*(p.L-p.l),1-f,p.sd,4);
      else if(p.t===P.BOIL)put(p.x,p.y,p.z,lerp(p.s0,p.s1,1-f*f*f),p.r,p.g,p.b,p.a*Math.min(1,(1-f)*16+.4),p.ro+p.rs*(p.L-p.l)*.7,1-f,p.sd,6);
      else if(p.t===P.FLASH)put(p.x,p.y,p.z,s,p.r,p.g,p.b,p.a*(.4+.6*f),p.ro,0,p.sd,5);
      else put(p.x,p.y,p.z,s,p.r*f,p.g*f*f,p.b*f*f,p.a,p.ro,0,0,p.t);}
    for(let i=this.bolts.length-1;i>=0;i--){const b=this.bolts[i];for(let k=1;k<b.p.length;k++){const a=b.p[k-1],c=b.p[k];this.streak((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,(c[0]-a[0])*1.5,(c[1]-a[1])*1.5+.001,(c[2]-a[2])*1.5,.05,4,7,14);}if((b.t-=dt)<=0)this.bolts.splice(i,1);}
    for(const m of this.im)put(m[0],m[1],m[2],m[6],m[7],m[8],m[9],m[10],m[3],m[4],m[5],3);this.im.length=0;
    this.g.instanceCount=n;for(const a of[this.aP,this.aC,this.aV]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
    for(const l of this.lights){l.t=Math.max(0,l.t-dt);l.intensity=l.p*(l.t/l.d)**1.5;}
  }
}
