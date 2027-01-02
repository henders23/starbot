// A city to the horizon at dusk or by night: about a thousand towers in one draw call, with lit windows, streets and traffic.
//   const c=new City(w,{hole:[74,58],seed:3})   hole: half sizes of the clear ground in the middle, where the fighting is
//   c.crush(x,z,r,dx,dz)                        knocks down every tower within r; they topple towards dx,dz and sink. Returns how many
//   c.group                                     move or tilt the whole city (the dome turns with c.tilt)
// It is scenery only: nothing in it can be walked on or shot. Places inside the group are metres from the middle of the hole.
import * as THREE from '../vendor/three.module.min.js';
import {dome} from './places/land.js';
import {seeded} from './util.js';
export const DUSK={top:0x1e1c2e,mid:0xa87460,sun:[0xffbc8c,6,[-.8,.24,.35]],fog:.0062,moon:[.3,.36,.16]};
const SKY='uniform vec3 mid,sunC,sunD,eye;uniform float fogK;vec3 haze(vec3 c,vec3 w,float d){vec3 v=normalize(w-cameraPosition);float s=pow(max(0.,dot(v,sunD)),5.);return mix(c,mid*.74+sunC*s*.3,(1.-exp(-d*fogK))*(1.-.35*smoothstep(0.,160.,w.y-cameraPosition.y)));}';
const HASH='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
export class City{
  constructor(w,o={}){const B=this.B=o.biome||DUSK,R=seeded(o.seed||3),H=o.hole||[70,60],far=w.gfx.qn==='low'?330:520,lot=27,group=this.group=new THREE.Group();this.w=w;this.t=0;w.scene.add(group);
    const C=x=>new THREE.Color(x),d=this.sun=new THREE.Vector3(...B.sun[2]).normalize(),u=this.u={uT:{value:0},mid:{value:C(B.mid)},sunC:{value:C(B.sun[0])},sunD:{value:d.clone()},fogK:{value:B.fog*.62},hole:{value:new THREE.Vector2(...H)},lit:{value:o.lit??.34}};
    // a tower is a shaft, a narrower top and a box of machinery on the roof
    const P=[],N=[],T=[],I=[];for(let k=0;k<3;k++){const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),b=P.length/3;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(let i=0;i<24;i++)T.push(k);for(let i=0;i<36;i++)if(Math.floor(i/6)!==3)I.push(b+g.index.array[i]);}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('part',new THREE.Float32BufferAttribute(T,1));g.setIndex(I);
    const L=this.list=[],n=Math.ceil(far/lot);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const sx=Math.floor(i/2)*16,sz=Math.floor(j/3)*16,x=i*lot+sx+13,z=j*lot+sz+13,q=Math.hypot(x,z);if(q>far||Math.abs(x)<H[0]+16&&Math.abs(z)<H[1]+16||R()<.07)continue;const near=Math.max(Math.abs(x)-H[0],Math.abs(z)-H[1]),mid=Math.exp(-(((q-230)/130)**2)),h=near<45?18+R()*26:20+R()*R()*(50+mid*130)+(R()<.05?50:0);
      L.push({x:x+(R()-.5)*3,z:z+(R()-.5)*3,w:16+R()*9,d:16+R()*9,h,s:R(),y:R(),f:1e9,dx:0,dz:0});}
    const c=L.length,a=new Float32Array(c*4),b=new Float32Array(c*4);this.F=new Float32Array(c*3);L.forEach((t,i)=>{a.set([t.x,t.z,t.w,t.d],i*4);b.set([t.h,t.s,t.y,0],i*4);this.F.set([1e9,0,0],i*3);});
    g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(b,4));this.fa=new THREE.InstancedBufferAttribute(this.F,3);g.setAttribute('iF',this.fa);g.instanceCount=c;
    const m=this.towers=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:`attribute float part;attribute vec4 iA,iB;attribute vec3 iF;uniform float uT;varying vec3 wp,nn;varying vec2 q;varying vec4 k;
      void main(){float st=step(.42,iB.z),hs=mix(1.,.55+.3*fract(iB.y*7.),st)*iB.x;vec3 s=part<.5?vec3(iA.z,hs,iA.w):part<1.5?vec3(iA.z*.7,(iB.x-hs),iA.w*.7):vec3(iA.z*.3,3.+5.*fract(iB.y*13.),iA.w*.34);float y0=part<.5?0.:part<1.5?hs:iB.x;
        vec3 p=position*s+vec3(part>1.5?iA.z*.1:0.,y0,0.);q=abs(normal.x)>.5?vec2(p.z,p.y):vec2(p.x,p.y);if(abs(normal.y)>.5)q=vec2(0.,-9.);k=vec4(iB.y,part,iB.x,0.);nn=normal;
        float t=clamp((uT-iF.x)/3.4,0.,1.);if(t>0.){float e=t*t,an=e*.62;vec3 dr=vec3(iF.y,0.,iF.z);float al=dot(p,dr);p+=dr*(sin(an)*p.y+(cos(an)-1.)*al);p.y=p.y*cos(an)-al*sin(an)-e*iB.x*.93;k.w=t;}
        vec4 w=modelMatrix*vec4(p+vec3(iA.x,0.,iA.y),1.);nn=mat3(modelMatrix)*nn;wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:HASH+SKY+`uniform float lit,uT;varying vec3 wp,nn;varying vec2 q;varying vec4 k;void main(){float d=length(wp-cameraPosition);vec3 n=normalize(nn);float s=k.x;
        vec3 wall=mix(vec3(.16,.15,.15),vec3(.07,.08,.1),step(.55,s))*(.7+.6*fract(s*31.));float sn=max(0.,dot(n,sunD));vec3 c=wall*(mid*.55+.05+sunC*sn*2.4);
        if(q.y>-5.){vec2 z=vec2(2.6+2.*fract(s*17.),3.5),g=q/z,id=floor(g),f=fract(g),aa=fwidth(g)*1.2;float w=smoothstep(0.,aa.x+.02,f.x-.16)*smoothstep(0.,aa.x+.02,.84-f.x)*smoothstep(0.,aa.y+.02,f.y-.3)*smoothstep(0.,aa.y+.02,.84-f.y),fl=max(aa.x,aa.y);
          w=mix(w,.38,smoothstep(.5,1.4,fl));vec3 v=normalize(wp-cameraPosition),r=reflect(v,n);float fr=.12+.7*pow(1.-max(0.,-dot(v,n)),4.);vec3 gl=mix(vec3(.02),mid*.8+sunC*pow(max(0.,dot(r,sunD)),40.)*9.,fr);
          float on=step(1.-lit*(.5+fract(s*5.)),h1(id+s*90.)*.8+.2*h1(vec2(id.y,s)));on=mix(on,lit*.55,smoothstep(.6,2.2,fl));on*=1.-step(.02,k.w);vec3 wc=mix(vec3(1.,.62,.3),vec3(.75,.85,1.),step(.8,h1(id.yx+s)));c=mix(c,gl+wc*on*(1.1+1.2*h1(id+3.)),w);
          if(k.y<.5&&q.y<6.)c+=vec3(1.,.5,.2)*.35*exp(-q.y*.5)*step(.3,fract(s*3.));}
        if(k.y>1.5&&fract(s*9.)>.5)c+=vec3(1.6,.1,.05)*step(.5,fract(uT*.6+s))*.6;gl_FragColor=vec4(haze(c,wp,d),1.);}`}));m.frustumCulled=false;group.add(m);
    // streets, lamps and moving traffic
    const gr=this.ground=new THREE.Mesh(new THREE.PlaneGeometry(far*2.6,far*2.6).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 wp;varying vec2 l;void main(){l=position.xz;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:HASH+SKY+`uniform vec2 hole;uniform float uT;varying vec3 wp;varying vec2 l;float road(float a,float per){float m=mod(a+8.,per);return m<16.?m-8.:99.;}
        vec3 cars(float off,float along,float id){vec3 c=vec3(0.);for(int i=0;i<2;i++){float sd=i==0?1.:-1.,sp=14.+6.*h1(vec2(id,sd)),a=along*sd+uT*sp,ci=floor(a/22.),f=fract(a/22.)*22.;if(h1(vec2(ci,id*3.+sd))>.45){float g=exp(-pow((f-11.)*.45,2.))*exp(-pow((off-sd*3.2)*.8,2.));c+=(sd>0.?vec3(1.5,1.2,.9):vec3(1.5,.12,.05))*g;}}return c;}
        void main(){if(abs(l.x)<hole.x&&abs(l.y)<hole.y)discard;float d=length(wp-cameraPosition),a=road(l.x,70.),b=road(l.y,97.);float r=min(abs(a),abs(b));vec3 c=mix(vec3(.05,.048,.05),vec3(.028,.027,.03),step(r,8.))*(mid*1.2+.2);c+=vec3(.5,.45,.35)*.06*step(abs(r-7.),.2);
          vec2 lp=vec2(abs(a)<8.?fract(l.y/24.)*24.-12.:99.,0.);if(abs(a)<8.)c+=vec3(1.,.55,.22)*exp(-length(vec2(lp.x,abs(a)-7.))*.35)*.8+cars(a,l.y,floor((l.x+8.)/70.));if(abs(b)<8.)c+=vec3(1.,.55,.22)*exp(-length(vec2(fract(l.x/24.)*24.-12.,abs(b)-7.))*.35)*.8+cars(b,l.x,floor((l.y+8.)/97.)+40.);gl_FragColor=vec4(haze(c,wp,d),1.);}`}));gr.position.y=-.14;gr.frustumCulled=false;group.add(gr);
    this.dome=dome(w,B,d);w.scene.add(this.dome);w.anim.push(dt=>{this.t+=dt;u.uT.value=this.t;});(w.off||=[]).push(()=>{this.dome.geometry.dispose();this.dome.material.dispose();});}
  crush(x,z,r,dx=0,dz=0,each){let n=0;this.list.forEach((t,i)=>{if(t.f<1e8||Math.hypot(t.x-x,t.z-z)>r+t.w*.4)return;let a=dx,b=dz;const l=Math.hypot(a,b);if(l<.01){const q=Math.hypot(t.x-x,t.z-z)||1;a=(t.x-x)/q;b=(t.z-z)/q;}else{a/=l;b/=l;}t.f=this.t;this.F.set([this.t,a,b],i*3);n++;each?.(t);});if(n)this.fa.needsUpdate=true;return n;}
  // lean and lift the city, its sky and its sun together, as seen from something that moves
  tilt(pos,quat){this.group.position.copy(pos);this.group.quaternion.copy(quat);this.dome.quaternion.copy(quat);this.u.sunD.value.copy(this.sun).applyQuaternion(quat);}
  show(on){this.group.visible=on;this.dome.visible=on;}
}
