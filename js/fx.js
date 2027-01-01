// Particles, tracers, decals and the small pool of real-time lights.
import * as THREE from '../vendor/three.module.min.js';
import {rnd,clamp,lerp} from './util.js';

export const P={GLOW:0,SMOKE:1,RING:2,SPARK:3};
export class Fx{
  constructor(scene,max){
    this.scene=scene;this.max=max;this.n=0;this.cap=max+700;
    this.d=[];for(let i=0;i<max;i++)this.d.push({l:0});this.at=0;
    const g=this.g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    const a=(n,s)=>{const t=new THREE.InstancedBufferAttribute(new Float32Array(this.cap*s),s);t.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t);return t;};
    this.aP=a('iP',4);this.aC=a('iC',4);this.aV=a('iV',4);
    this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
      vertexShader:`attribute vec4 iP,iC,iV;varying vec2 q;varying vec4 c;varying float ty;
        void main(){q=position.xy;c=iC;ty=iV.w;vec3 p=iP.xyz;
        if(ty>1.5&&ty<2.5){p+=vec3(position.x,0.,position.y)*iP.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);return;}
        vec4 m=viewMatrix*vec4(p,1.);
        float sl=length(iV.xyz);
        if(ty>2.5||sl>10.){vec3 v=(viewMatrix*vec4(iV.xyz,0.)).xyz;vec3 s=cross(v,m.xyz);s/=max(length(s),1e-4);m.xyz+=v*position.y*.5+s*position.x*iP.w;}
        else{float a=iV.x,cs=cos(a),sn=sin(a);m.xy+=mat2(cs,sn,-sn,cs)*position.xy*iP.w;}
        gl_Position=projectionMatrix*m;}`,
      fragmentShader:`varying vec2 q;varying vec4 c;varying float ty;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){float r=dot(q,q);if(r>1.&&ty<2.5)discard;
        if(ty<.5){float a=1.-r;a*=a;gl_FragColor=vec4(c.rgb*a*c.a,0.);}
        else if(ty<1.5){float a=(1.-r)*c.a*smoothstep(.15,.75,n(q*2.2+c.r*9.)*.65+n(q*5.+3.)*.35+.25*(1.-r));gl_FragColor=vec4(c.rgb*a,a);}
        else if(ty<2.5){float d=sqrt(r),a=smoothstep(.55,.93,d)*smoothstep(1.,.93,d)*c.a;gl_FragColor=vec4(c.rgb*a,0.);}
        else{float a=max(0.,1.-q.x*q.x)*max(0.,1.-q.y*q.y);gl_FragColor=vec4(c.rgb*(a+a*a*a*2.)*c.a,0.);}}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=10;scene.add(this.mesh);
    // decals
    const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
    let gr=x.createRadialGradient(64,64,2,64,64,40);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.25,'rgba(0,0,0,.9)');gr.addColorStop(.35,'rgba(150,140,130,.55)');gr.addColorStop(.6,'rgba(20,18,16,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
    for(let i=0;i<260;i++){const a=rnd(6.28),r=Math.pow(Math.random(),.7)*52,s=rnd(4,20)*(1-r/80);gr=x.createRadialGradient(192+Math.cos(a)*r,64+Math.sin(a)*r,0,192+Math.cos(a)*r,64+Math.sin(a)*r,s);gr.addColorStop(0,'rgba(4,3,3,.3)');gr.addColorStop(1,'rgba(4,3,3,0)');x.fillStyle=gr;x.fillRect(128,0,128,128);}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    this.ND=260;const dg=new THREE.PlaneGeometry(1,1);this.du=new THREE.InstancedBufferAttribute(new Float32Array(this.ND),1);dg.setAttribute('k',this.du);
    const dm=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    dm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float k;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2(vMapUv.x*.5+k*.5,vMapUv.y);');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 dq=texture2D(map,vMapUv);diffuseColor=vec4(dq.rgb*.12,dq.a);');};
    this.dec=new THREE.InstancedMesh(dg,dm,this.ND);this.dec.frustumCulled=false;this.dec.renderOrder=2;this.di=0;this.o=new THREE.Object3D();this.v=new THREE.Vector3();
    this.z=new THREE.Matrix4().makeScale(0,0,0);this.clear();scene.add(this.dec);
    this.lights=[];for(let i=0;i<3;i++){const l=new THREE.PointLight(0xffffff,0,14,1.6);l.t=0;l.d=1;l.p=0;scene.add(l);this.lights.push(l);}
  }
  clear(){for(let i=0;i<this.ND;i++)this.dec.setMatrixAt(i,this.z);this.dec.instanceMatrix.needsUpdate=true;for(const p of this.d)p.l=0;}
  limit(n){this.live=Math.min(n,this.max);}
  add(t,x,y,z,vx,vy,vz,life,s0,s1,r,g,b,a=1,grav=0,drag=0){
    const p=this.d[this.at];this.at=(this.at+1)%(this.live||this.max);
    p.t=t;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.l=p.L=life;p.s0=s0;p.s1=s1;p.r=r;p.g=g;p.b=b;p.a=a;p.gr=grav;p.dr=drag;p.ro=rnd(6.28);p.rs=rnd(-.8,.8);return p;}
  // one-frame streak used for bullets and beams
  streak(x,y,z,vx,vy,vz,s,r,g,b,a=1){if(this.im.length<690)this.im.push([x,y,z,vx,vy,vz,s,r,g,b,a]);}
  im=[];bolts=[];
  // jagged lightning that lasts a few frames
  bolt(x,y,z,X,Y,Z){const p=[[x,y,z]],d=Math.hypot(X-x,Y-y,Z-z),n=Math.max(3,Math.min(9,d*1.3|0)),j=Math.min(.45,d*.09);for(let i=1;i<n;i++){const k=i/n;p.push([x+(X-x)*k+rnd(-j,j),y+(Y-y)*k+rnd(-j,j),z+(Z-z)*k+rnd(-j,j)]);}p.push([X,Y,Z]);this.bolts.push({p,t:.07});if(this.bolts.length>24)this.bolts.shift();this.sparks(X,Y,Z,0,.5,0,2,[.5,.8,1],5);}
  light(x,y,z,c,i,life,dist=14){let b=this.lights[0];for(const l of this.lights)if(l.t/l.d*l.p<b.t/b.d*b.p)b=l;if(b.t>0&&b.t/b.d*b.p>i)return;b.position.set(x,y,z);b.color.set(c);b.p=i;b.t=b.d=life;b.distance=dist;}
  sparks(x,y,z,nx,ny,nz,n,c=[1,.6,.2],sp=7){for(let i=0;i<n;i++)this.add(P.SPARK,x,y,z,nx*sp*.6+rnd(-sp,sp)*.6,ny*sp*.6+rnd(-.2,1)*sp*.6,nz*sp*.6+rnd(-sp,sp)*.6,rnd(.15,.55),.018,.004,c[0]*9,c[1]*9,c[2]*9,1,14,1);}
  smoke(x,y,z,n,s=1,dark=.12){for(let i=0;i<n;i++)this.add(P.SMOKE,x+rnd(-.3,.3)*s,y+rnd(-.2,.3)*s,z+rnd(-.3,.3)*s,rnd(-.8,.8)*s,rnd(.3,1.4),rnd(-.8,.8)*s,rnd(.7,1.7),.25*s,1.1*s,dark,dark,dark*1.05,.5,-.3,1.5);}
  blast(x,y,z,r,c=[1,.5,.14]){
    this.add(P.GLOW,x,y,z,0,0,0,.14,r*.9,r*1.3,c[0]*10,c[1]*10,c[2]*10,1);
    this.add(P.RING,x,Math.max(.12,y-.3),z,0,0,0,.42,.4,r*1.9,c[0]*3,c[1]*3,c[2]*3,.8);
    for(let i=0;i<14;i++){const a=rnd(6.28),q=rnd(.3,1);this.add(P.GLOW,x,y,z,Math.cos(a)*q*r*1.9,rnd(0,r*1.5),Math.sin(a)*q*r*1.9,rnd(.2,.55),r*.34,r*.1,c[0]*5,c[1]*4,c[2]*4,.9,-1,3);}
    this.sparks(x,y,z,0,.6,0,26,c,r*3.4);
    for(let i=0;i<9;i++)this.add(P.SMOKE,x+rnd(-1,1)*r*.3,y+rnd(0,.5),z+rnd(-1,1)*r*.3,rnd(-2,2),rnd(.6,2.4),rnd(-2,2),rnd(1,2.3),r*.2,r*.55,.07,.065,.065,.62,-.4,1.6);
    this.light(x,y+.4,z,new THREE.Color(...c),110,.38,r*3.6);this.decal(x,.015,z,0,1,0,r*1.15,1);}
  decal(x,y,z,nx,ny,nz,s,k=0){const o=this.o;o.position.set(x+nx*.012,y+ny*.012,z+nz*.012);o.lookAt(this.v.set(x+nx,y+ny,z+nz));o.rotateZ(rnd(6.28));o.scale.set(s,s,1);o.updateMatrix();
    this.dec.setMatrixAt(this.di,o.matrix);this.du.setX(this.di,k);this.dec.instanceMatrix.needsUpdate=this.du.needsUpdate=true;this.di=(this.di+1)%this.ND;}
  update(dt,rdt,vents){
    let n=0;const A=this.aP.array,B=this.aC.array,D=this.aV.array;
    const put=(x,y,z,s,r,g,b,a,vx,vy,vz,t)=>{const i=n*4;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=s;B[i]=r;B[i+1]=g;B[i+2]=b;B[i+3]=a;D[i]=vx;D[i+1]=vy;D[i+2]=vz;D[i+3]=t;n++;};
    for(const p of this.d){if(p.l<=0)continue;p.l-=dt;if(p.l<=0)continue;
      for(const v of vents){const dx=v.x-p.x,dy=1.8-p.y,dz=v.z-p.z,q=Math.hypot(dx,dy,dz);if(q<14){const f=dt*90/(q+1);p.vx+=dx/q*f;p.vy+=dy/q*f;p.vz+=dz/q*f;}}
      const k=1-Math.min(1,p.dr*dt);p.vx*=k;p.vy=p.vy*k-p.gr*dt;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      if(p.y<.02&&p.t===P.SPARK){p.y=.02;p.vy*=-.4;p.vx*=.6;p.vz*=.6;}
      const f=p.l/p.L,s=lerp(p.s1,p.s0,f);
      if(p.t===P.SPARK)put(p.x,p.y,p.z,s+.006,p.r,p.g,p.b,f*p.a,p.vx*.035,p.vy*.035+.001,p.vz*.035,3);
      else if(p.t===P.SMOKE)put(p.x,p.y,p.z,s,p.r,p.g,p.b,p.a*Math.min(1,f*1.6)*Math.min(1,(1-f)*8+.2),p.ro+p.rs*(p.L-p.l),0,0,1);
      else put(p.x,p.y,p.z,s,p.r*f,p.g*f*f,p.b*f*f,p.a,p.ro,0,0,p.t);}
    for(let i=this.bolts.length-1;i>=0;i--){const b=this.bolts[i];for(let k=1;k<b.p.length;k++){const a=b.p[k-1],c=b.p[k];this.streak((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,(c[0]-a[0])*1.5,(c[1]-a[1])*1.5+.001,(c[2]-a[2])*1.5,.05,4,7,14);}if((b.t-=dt)<=0)this.bolts.splice(i,1);}
    for(const m of this.im)put(m[0],m[1],m[2],m[6],m[7],m[8],m[9],m[10],m[3],m[4],m[5],3);this.im.length=0;
    this.g.instanceCount=n;for(const a of[this.aP,this.aC,this.aV]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
    for(const l of this.lights){l.t=Math.max(0,l.t-dt);l.intensity=l.p*(l.t/l.d)**1.5;}
  }
}
