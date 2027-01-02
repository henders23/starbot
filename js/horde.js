// An army on the horizon: hundreds of robots, moved entirely by the graphics card, one draw call.
//   const H=new Horde(w,{half:44,hgt,n:900,fog,sun,sunC,amb,space:false})    half: the field they stand round. hgt(x,z): height of the land
//   H.back=60      metres from the edge of the field to the front rank. Change it and they march to the new line
//   H.eyes=1       their eyes, 0 to 1.   H.boom=r  everything nearer the centre than r is gone
//   H.space=true   they drift in from space instead of walking
import * as THREE from '../vendor/three.module.min.js';
import {rnd,damp} from './util.js';
// x,y,z centre, w,h,d size, part: 0 body, 1 and 2 legs, 3 and 4 arms, 5 eyes. Then how wide it is at the foot (six-sided if given), and 1 for parts left out on low
const BOX=[[0,1.42,0,.84,.64,.52,0,.55],[0,1.02,0,.46,.22,.36,0,1.1,1],[0,1.93,.02,.32,.34,.36,0,.8],[0,1.52,-.3,.5,.46,.26,0,.7],[-.17,.5,0,.24,.86,.28,1,.7],[.17,.5,0,.24,.86,.28,2,.7],[-.17,.07,.06,.24,.14,.42,1,0,1],[.17,.07,.06,.24,.14,.42,2,0,1],[-.53,1.26,.08,.2,.78,.24,3,.8],[.53,1.26,.08,.2,.78,.24,4,.8],[-.53,1.66,0,.34,.22,.4,3,1.25,1],[.53,1.66,0,.34,.22,.4,4,1.25,1],[.53,1.1,.45,.11,.14,.85,4,0],[0,1.95,.2,.24,.06,.05,5,0]];
const STEP=22;
export class Horde{
  constructor(w,o){this.w=w;this.back=this.at=o.back??60;this.eyes=0;const n=o.n,g=new THREE.InstancedBufferGeometry(),P=[],N=[],K=[],I=[];
    for(const[x,y,z,a,b,c,k,w6]of o.lite?BOX.filter(q=>!q[8]):BOX){const q=w6?new THREE.CylinderGeometry(.5,.5*w6,1,6,1).scale(a,b,c).toNonIndexed():new THREE.BoxGeometry(a,b,c);if(w6)q.computeVertexNormals();const p=q.attributes.position,m=q.attributes.normal,f=P.length/3;for(let i=0;i<p.count;i++){P.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);N.push(m.getX(i),m.getY(i),m.getZ(i));K.push(k);}if(q.index)for(const i of q.index.array)I.push(i+f);else for(let i=0;i<p.count;i++)I.push(i+f);}
    const F=(a,s)=>new THREE.Float32BufferAttribute(a,s);g.setAttribute('position',F(P,3));g.setAttribute('normal',F(N,3));g.setAttribute('k',F(K,1));g.setIndex(I);
    const A=new Float32Array(n*4),h0=new Float32Array(n*4),h1=new Float32Array(n*4),skip=o.skip;
    for(let i=0;i<n;i++){let a;do a=i%3?rnd(Math.PI*2):rnd(-.62,.62)+(o.face||0);while(skip?.(a));const rank=Math.pow(Math.random(),1.35)*(o.deep||78);A.set([a,rank,Math.random(),Math.random()<.04?rnd(2.3,3.2):rnd(1.15,1.6)],i*4);const s=Math.sin(a),c=Math.cos(a),e=o.half/Math.max(Math.abs(s),Math.abs(c));
      for(let j=0;j<8;j++){const d=e+j*STEP,y=o.space?(Math.sin(i*7.3)*.5+.5)*34-9:o.hgt(s*d,c*d);(j<4?h0:h1)[i*4+j%4]=y;}}
    const J=(a,s)=>new THREE.InstancedBufferAttribute(a,s);g.setAttribute('a',J(A,4));g.setAttribute('h0',J(h0,4));g.setAttribute('h1',J(h1,4));g.instanceCount=n;
    const V=x=>({value:x}),u=this.u={t:V(0),bk:V(this.back),go:V(0),ey:V(0),bm:V(0),hf:V(o.half),sp:V(o.space?1:0),fog:V(o.fog),sun:V(o.sun),sc:V(new THREE.Color(o.sunC).multiplyScalar(o.sunI??1)),amb:V(o.amb)};
    const m=this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:`attribute float k;attribute vec4 a,h0,h1;uniform float t,bk,go,ey,bm,hf,sp;varying vec3 n_,c_;varying float d_,e_;
      vec3 rx(vec3 p,float y,float a){float s=sin(a),c=cos(a);p.y-=y;return vec3(p.x,p.y*c-p.z*s+y,p.y*s+p.z*c);}
      void main(){float s=sin(a.x),c=cos(a.x),E=hf/max(abs(s),abs(c)),off=min(bk+a.y*(1.-.45*step(bk,0.)),${(STEP*7-1).toFixed(1)}),q=max(off,0.)/${STEP.toFixed(1)},i=floor(q),f=q-i;
        vec4 W=vec4(equal(vec4(i),vec4(0.,1.,2.,3.))),X=vec4(equal(vec4(i+1.),vec4(0.,1.,2.,3.))),Y=vec4(equal(vec4(i),vec4(4.,5.,6.,7.))),Z=vec4(equal(vec4(i+1.),vec4(4.,5.,6.,7.)));
        float y=mix(dot(W,h0)+dot(Y,h1),dot(X,h0)+dot(Z,h1),f);if(off<0.)y=mix(y,0.,min(1.,-off*.2));
        float ph=t*(7.+a.z*2.)+a.z*40.,w=go*.62;vec3 p=position,N=normal;
        if(k>.5&&k<2.5)p=rx(p,.92,sin(ph+(k>1.5?3.14:0.))*w);else if(k>2.5&&k<4.5)p=rx(p,1.6,-.35+sin(ph+(k>3.5?0.:3.14))*w*.5);
        p.y+=abs(cos(ph))*go*.07+(1.-go)*sin(t*1.7+a.z*50.)*.02;if(sp>.5){p=rx(p,1.,.9);p.y+=sin(t*.6+a.z*30.)*1.2;}
        p*=a.w;float r=E+off;p.z=-p.z;p.x=-p.x;N.z=-N.z;N.x=-N.x;
        // local +z looks outward along the ray, so the flip above turns them to face the middle
        vec3 wp=vec3(s*(r+p.z)+c*p.x,y+p.y,c*(r+p.z)-s*p.x);n_=vec3(s*N.z+c*N.x,N.y,c*N.z-s*N.x);
        e_=step(4.5,k)*ey*(.7+.3*sin(t*3.+a.z*60.));c_=mix(vec3(.1,.085,.08),vec3(.2,.15,.12),a.z)*(.6+.4*fract(a.z*17.));
        vec4 v=viewMatrix*vec4(wp,1.);d_=length(v.xyz);if(e_>0.){v.xy+=normalize(vec2(position.x,position.y-1.93)+1e-4)*d_*.0016;}gl_Position=projectionMatrix*v;if(r<bm||d_<9.)gl_Position=vec4(9.,9.,9.,1.);}`,
      fragmentShader:'uniform vec4 fog;uniform vec3 sun,sc,amb;varying vec3 n_,c_;varying float d_,e_;void main(){vec3 n=normalize(n_);vec3 c=c_*(amb*(1.1+.5*n.y)*1.6+sc*max(0.,dot(n,sun))*.34);c=mix(fog.rgb,c,exp(-d_*fog.w*.5));c+=vec3(6.,.55,.16)*e_*exp(-d_*fog.w*.4);gl_FragColor=vec4(c,1.);}'}));
    m.frustumCulled=false;w.scene.add(m);}
  // rate: metres a second they cover when told to move
  step(dt,rate=5){const u=this.u;u.t.value+=dt;const d=this.back-this.at;this.at+=Math.sign(d)*Math.min(Math.abs(d),rate*dt);u.bk.value=this.at;u.go.value=damp(u.go.value,Math.abs(d)>.2?1:.12,2.5,dt);u.ey.value=damp(u.ey.value,this.eyes,1.6,dt);u.bm.value=this.boom||0;}
}
