// The end of an act: you ride what is left of the flagship through the jump to the next galaxy, with your fleet beside you.
import * as T from '../vendor/three.module.min.js';
import {V,cl,seg,ss,spr,mat,TINT,NOISE,seeded} from './kit.js';
import {KINDS,SRC,mats} from './hulls.js';
import {NODE} from './data.js';
import {blackHole} from './galaxy.js';
export const LEN=[4.6,6.2];
const HUES=[[[.9,.3,.08],[.45,.25,1]],[[.4,.2,1],[1,.16,.08]]]; // the tunnel turns from the colour you leave to the colour you reach
export function makeJump(R,cam){const S=new T.Scene();S.background=new T.Color(0x010204);const rnd=seeded(23),key=new T.DirectionalLight(0xffe2c0,4),rim=new T.DirectionalLight(0x88a0ff,4);key.position.set(-3,5,6);rim.position.set(-4,2,-7);S.add(key,rim);
  const u={t:{value:0},o:{value:0},a:{value:V()},b:{value:V()}};const tube=new T.Mesh(new T.CylinderGeometry(15,15,420,48,1,true).rotateZ(Math.PI/2),new T.ShaderMaterial({uniforms:u,side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying vec3 p;uniform vec3 a,b;uniform float t,o;void main(){float A=atan(p.y,p.z)+p.x*.006;vec2 c=vec2(cos(A),sin(A));float f=n(vec3(c*9.,p.x*.014+t*2.6)),g=n(vec3(c*34.,p.x*.022+t*5.)),k=pow(f,3.)*1.2+pow(g,7.)*5.;vec3 q=mix(mix(a,b,clamp(f*1.4-.1,0.,1.)),vec3(1.,.97,.92),smoothstep(.5,1.5,k));float d=smoothstep(208.,30.,abs(p.x));gl_FragColor=vec4(q*k*d*o,1.);}'}));S.add(tube);
  const gate=spr(0xffffff,70,0);gate.position.x=190;S.add(gate);
  // stars, which stretch into streaks as the ship picks up speed
  const n=900,st=Array.from({length:n},()=>{const a=rnd()*6.283,r=4+rnd()*rnd()*46;return[rnd()*260-90,Math.cos(a)*r,Math.sin(a)*r];}),sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(new Array(n*6).fill(0),3));const stars=new T.LineSegments(sg,new T.LineBasicMaterial({color:0xcfe0ff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));stars.frustumCulled=false;S.add(stars);
  const neb=Array.from({length:7},(_,i)=>{const s=spr(0xffffff,90+rnd()*90,.1);s.position.set(rnd()*180-90,rnd()*70-35,(i%2?1:-1)*(75+rnd()*40));s.renderOrder=-8;S.add(s);return s;});
  const hole=blackHole(9);hole.position.set(-58,-9,-34);S.add(hole);
  let run=null,t=0,stuff=null,jets=[],bits=null,stern=null,bow=null,planes=null;
  const ship=(q,key,o)=>{const g=new T.Group();for(const p of KINDS[q.hull]){const m=new T.Mesh(SRC[p[0]].g,mat(p[0],TINT[q.id]||0xd8d4cc,key||q.id,o));m.applyMatrix4(mats(p));m.frustumCulled=false;g.add(m);}return g;};
  const jet=(g,x,s)=>{const j=spr(0x7fd8ff,s);j.position.set(x,0,0);j.userData.s=s;g.add(j);jets.push(j);};
  return{scene:S,get on(){return!!run;},get t(){return t;},
    // from: the act that just ended. fleet: the ids of the ships you hold
    // t: seconds to skip at the start, when a scene has just shown them
    start({from,q,fleet,env,t:skip=0}){run={from,q};t=skip;S.environment=env;stuff=new T.Group();jets=[];S.add(stuff);const torn=from===1,[a,b]=HUES[from];u.a.value.set(...a);u.b.value.set(...b);hole.visible=torn;bits=null;neb.forEach((s,i)=>s.material.color.setRGB(...(i%3?a:[.25,.4,.6])));
      const L=9;if(torn){planes=[new T.Plane(),new T.Plane()];const part=(s,i)=>{const g=ship(q,'j'+i,{clippingPlanes:[planes[i]],side:T.DoubleSide});g.scale.setScalar(L);const o=new T.Group();o.add(g);stuff.add(o);o.userData.g=g;return o;};bow=part(1,0);stern=part(-1,1);const f=spr(0xff7a28,4.5,.9);f.position.x=.3;bow.add(f);bow.userData.f=f;jet(stern,-.5*L,3);
        const B=140,im=bits=new T.InstancedMesh(new T.TetrahedronGeometry(.16),new T.MeshStandardMaterial({color:0x8a8078,metalness:.7,roughness:.45}),B);im.frustumCulled=false;im.userData=Array.from({length:B},()=>({v:V(-.4-rnd()*2.2,gs(rnd)*1.3,gs(rnd)*1.3),s:.4+rnd()*rnd()*3,w:rnd()*9}));stuff.add(im);}
      else{bow=ship(q);bow.scale.setScalar(L);stuff.add(bow);stern=null;jet(stuff,-.52*L,4.2);}
      // the ships you captured fly with you
      fleet.filter(i=>i!==q.id&&NODE[i]&&KINDS[NODE[i].hull]).slice(0,6).forEach((id,i)=>{const s=ship(NODE[id]),l=2.1+NODE[id].len/900,o=new T.Group();s.scale.setScalar(l);o.add(s);const k=i%2?1:-1,w=(i>>1)+1;o.userData={p:V(-1.5-w*2.6+k*.4,-.5-w*.5+k*1.1,k*(3.6+w*1.4)),k:i*2.1};jet(o,-.5*l,1.3);stuff.add(o);});},
    stop(){if(stuff){S.remove(stuff);if(bits){bits.geometry.dispose();bits.material.dispose();bits.dispose();}}stuff=bits=null;run=null;},
    skip(){t=Math.max(t,LEN[0]+LEN[1]-.25);},done:()=>t>=LEN[0]+LEN[1],
    // returns [white-out 0..1, colour]
    frame(dt){t+=dt;const[A,B]=LEN,go=seg(t,A-1.3,A+.5),w=seg(t,A,A+B),torn=run.from===1,sp=2+go*go*260;u.t.value+=dt*(.3+go*1.3);u.o.value=ss(seg(t,A-.2,A+.8))*1.5;tube.visible=u.o.value>.01;for(const s of neb)s.material.opacity=.11*(1-go);gate.material.opacity=ss(seg(w,.45,1));gate.scale.setScalar(20+w*w*110);
      const a=sg.attributes.position,len=.12+go*go*26;for(let i=0;i<n;i++){const s=st[i];s[0]-=sp*dt;if(s[0]<-90)s[0]+=260;a.setXYZ(i*2,...s);a.setXYZ(i*2+1,s[0]+len,s[1],s[2]);}a.needsUpdate=true;
      hole.visible=torn&&t<A+.3;hole.material.uniforms.t.value=t*2;hole.position.x=-46-go*120;for(const j of jets)j.scale.setScalar(j.userData.s*(.8+go*1.1)*(.9+Math.random()*.2));
      if(torn){const c=seg(t,.7,A),e=c*c;bow.position.set(c*1.6,Math.sin(t*9)*.05*(1-w),0);bow.rotation.set(Math.sin(t*.7)*.08+w*.5,0,c*.09*(1-w)+Math.sin(t*5)*.008);stern.position.set(-e*36,-e*6.5,-e*25);stern.rotation.set(e*2.2,-e*1.1,-c*.45);stern.scale.set(1+e*1.6,1-e*.75,1-e*.75);stern.visible=t<A;
        S.updateMatrixWorld();planes[0].set(V(.95,.22,.2).normalize(),.05).applyMatrix4(bow.userData.g.matrixWorld);planes[1].set(V(-.95,-.22,-.2).normalize(),-.05).applyMatrix4(stern.userData.g.matrixWorld);bow.userData.f.material.opacity=.7+Math.sin(t*23)*.14;
        bits.visible=t<A+.4;const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();bits.userData.forEach((p,i)=>{const k=Math.max(0,t-.7),x=p.v;bits.setMatrixAt(i,M.compose(V(x.x*k*(1+k*1.1),x.y*k-k*k*.25,x.z*k-k*k*.9),Q.setFromEuler(E.set(p.w*k,p.w*k*.7,0)),V(p.s,p.s*.6,p.s).multiplyScalar(k>0?1:0)));});bits.instanceMatrix.needsUpdate=true;}
      else{bow.position.y=Math.sin(t*.8)*.08;bow.rotation.x=Math.sin(t*.5)*.05;}
      for(const o of stuff.children)if(o.userData.p){const{p,k}=o.userData;o.position.set(p.x-(1-ss(seg(t,0,A-.6)))*16+go*(1-go)*-9,p.y+Math.sin(t*.9+k)*.12,p.z+Math.sin(t*.6+k)*.15);o.rotation.x=Math.sin(t*.7+k)*.07;}
      const shake=(torn?.06*seg(t,.5,1)*(1-seg(t,A,A+1)):0)+go*(1-w*.6)*.05,s1=ss(seg(t,0,A)),s2=ss(seg(w,0,1)),y=(torn?.55:2.2)-s1*(torn?-.35:.75)-s2*.75*(torn?-.9:1),d=15.5-s1*1.5+s2*3;
      cam.clearViewOffset();cam.fov=34+go*16;cam.near=.05;cam.updateProjectionMatrix();const c=V(Math.cos(y)*d*(torn?1:-1)*(torn?1:-1),3.4-s1*1.2+s2*.6,Math.sin(y)*d);cam.up.set(0,1,0);cam.position.copy(c).add(V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(shake));cam.lookAt(torn?-2.5*(1-go):0,.1,0);
      return Math.max(1-seg(t,0,.5),Math.pow(seg(t,A+B-.5,A+B),2),.5*seg(t,A-.12,A)*(1-seg(t,A,A+.35)));}};}
const gs=r=>(r()+r()+r()-1.5)/1.5;
