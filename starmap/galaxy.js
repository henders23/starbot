// The galactic war map: a spiral galaxy, who holds which part of it, and every mission in its place.
import * as T from '../vendor/three.module.min.js';
import {V,cl,NOISE,GLOW,pts,spr,flow,unflow,mat,TINT,hash,seeded,still} from './kit.js';
import {KINDS,SRC,mats} from './hulls.js';
import {SECTORS,NODE,status,onPlanet} from './data.js';
import {BIOME} from './ground.js';
export const LY=1100,R0=58;
// each sector follows an arm of the spiral inwards: you start on the rim, they live at the core
const ARC=[[2.62,.72,51,45,8.5],[.3,-1.75,40,31,8],[-2.15,-4.5,23,8,5.5]];
const where=q=>{const[a,b,r,s,w]=ARC[q.sec],u=(q.x+8.5)/17,k=a+(b-a)*u,d=r+(s-r)*u+q.z/3.4*w*(1-.35*u*(q.sec===2));return V(Math.cos(k)*d,(hash(q.id+'y')-.5)*(4+d*.24),Math.sin(k)*d);};
export const MINI=q=>onPlanet(q)?1.15:1.15+Math.pow(q.len/1000,.5)*.75;
export const COL={open:0xff5a2a,raid:0xffb02e,mine:0x6fe3ff,done:0x6fe3ff,soon:0x8a8478,locked:0x8a3a34,wrecked:0x8a7a70,fallen:0xb03a2a};
export function planetMat(b){const c=x=>{const k=new T.Color(x);return V(k.r,k.g,k.b);};return new T.ShaderMaterial({uniforms:{a:{value:c(b.hi)},b:{value:c(b.lo)},r:{value:c(b.air)},e:{value:b.hot||0},t:{value:0},L:{value:V(-.55,.55,.55).normalize()}},vertexShader:'varying vec3 N,P,W;void main(){N=normalize(mat3(modelMatrix)*normal);P=normalize(position);vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:NOISE+'varying vec3 N,P,W;uniform vec3 a,b,r,L;uniform float e,t;void main(){float f=fb(P*3.1+fb(P*2.)*1.4),g=fb(P*11.+f*2.),c=smoothstep(.52,.7,fb(P*4.+vec3(t,3.,0.)));vec3 k=mix(b,a,smoothstep(.36,.62,f))*(.55+.8*g);k=mix(k,r*.9+.25,c*.5*(1.-e));float q=dot(N,L),d=max(0.,q);float v=pow(1.-max(0.,dot(N,normalize(cameraPosition-W))),2.6);float cr=pow(1.-abs(fb(P*6.)*2.-1.),9.);float ct=step(.62,n(P*60.))*smoothstep(.5,.6,f)*(1.-smoothstep(-.1,.15,q));vec3 o=k*(pow(d,.8)*1.5+.03)+r*v*(d*1.9+.12)+vec3(1.,.3,.05)*cr*e*2.+vec3(1.,.6,.25)*ct*.5;gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});}
export function makeGalaxy(){const g=new T.Scene();g.background=new T.Color(0x010204);const rnd=seeded(41),gs=()=>(rnd()+rnd()+rnd()-1.5)/1.5;
  const sun=new T.DirectionalLight(0xfff0dd,5),rim=new T.DirectionalLight(0x6fb0ff,3);sun.position.set(-7,7,7);rim.position.set(6,1.5,-9);g.add(sun,rim);
  {const n=2400,p=[],c=[];for(let i=0;i<n;i++){const z=rnd()*2-1,a=rnd()*6.283,r=Math.sqrt(1-z*z),k=Math.pow(rnd(),5)*1.1+.1;p.push(r*Math.cos(a)*600,z*600,r*Math.sin(a)*600);c.push(k,k*.95,k*1.05);}const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('color',new T.Float32BufferAttribute(c,3));g.add(new T.Points(b,new T.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,depthWrite:false,toneMapped:false})));}
  // ---- the galaxy itself ----
  const disc=new T.Group();g.add(disc);
  const arm=(r,i,w)=>{const a=(i%4)*Math.PI/2+(i%2?.25:0)-3.1*Math.log(1+r/9);return[a+gs()*w/(1+r*.05),r];};
  const cloud=(n,size,op,w,f)=>{const p=[],c=[],k=new T.Color();for(let i=0;i<n;i++){let r=Math.pow(rnd(),.62)*(R0+4);const bulge=rnd()<.16;if(bulge)r=Math.pow(rnd(),1.6)*13;const[a,d]=bulge?[rnd()*6.283,r]:arm(r,i,w),y=gs()*(bulge?4.6*(1-r/16):.9+1.2*rnd());p.push(Math.cos(a)*d+gs()*1.2,y,Math.sin(a)*d+gs()*1.2);f(k,d,bulge);c.push(k.r,k.g,k.b);}const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Points(b,new T.PointsMaterial({map:GLOW,size,vertexColors:true,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));m.renderOrder=-5;disc.add(m);return m;};
  cloud(22000,.46,1,1.5,(k,d,b)=>{const v=.34+Math.pow(rnd(),3)*1.3;if(b||d<9)k.setRGB(1*v,.82*v,.58*v);else if(rnd()<.06)k.setRGB(1.1*v,.4*v,.42*v);else k.setRGB((.55+rnd()*.35)*v,.74*v,1.05*v);});
  cloud(900,15,.17,1.3,(k,d,b)=>{if(b||d<10)k.setRGB(1,.72,.42);else{const q=rnd();q<.22?k.setRGB(.9,.28,.34):q<.5?k.setRGB(.35,.38,.95):k.setRGB(.25,.55,.85);}});
  const core=spr(0xffe2b0,30,.75),c2=spr(0xffb060,64,.3);core.renderOrder=c2.renderOrder=-6;core.scale.y=18;disc.add(core,c2);
  // ---- who holds what: one texture, redrawn only when the war moves ----
  const N=160,F=new Float32Array(N*N),F0=new Float32Array(N*N),half=new Uint16Array(N*N),ft=new T.DataTexture(half,N,N,T.RedFormat,T.HalfFloatType);ft.minFilter=ft.magFilter=T.LinearFilter;
  const warM=new T.ShaderMaterial({uniforms:{f:{value:ft},t:{value:0},o:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;varying vec3 p;uniform sampler2D f;uniform float t,o;void main(){float r=length(p.xz),q=texture2D(f,u).r,w=fwidth(q)+1e-4,m=1.-smoothstep(54.,62.,r);float line=1.-smoothstep(w*1.2,w*2.4,abs(q)),near=exp(-abs(q)*7.);float h=smoothstep(.35,.5,abs(fract((p.x+p.z)*.55-t*.25)-.5));vec3 us=vec3(.1,.55,.8),en=vec3(.95,.14,.06);vec3 c=q>0.?us*(.1+.34*near):en*(.045+.07*h*near*2.+.2*near);c+=mix(vec3(1.,.55,.2),vec3(1.),.35)*line*(.75+.25*sin(t*3.+p.x));gl_FragColor=vec4(c*m*o,1.);}'});
  const war=new T.Mesh(new T.PlaneGeometry(128,128).rotateX(-Math.PI/2),warM);war.renderOrder=-4;g.add(war);
  const HOME=[[2.95,50],[3.25,46],[3.05,40],[3.5,52]].map(([a,r])=>[Math.cos(a)*r,Math.sin(a)*r]);
  let front=[],blend=1;
  function territory(S){F0.set(F);const us=[...HOME.map(p=>[...p,1.3])],en=[];for(const n of nodes){const st=status(S,n.q);(/mine|done|raid|wrecked/.test(st)?us:en).push([n.p.x,n.p.z,st==='raid'?.9:n.q.flag?1.5:1]);}
    front=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i/(N-1)-.5)*128,z=(.5-j/(N-1))*-128;let f=-.16;for(const[a,b,w]of us)f+=w*Math.exp(-((a-x)**2+(b-z)**2)/150);for(const[a,b,w]of en)f-=w*.8*Math.exp(-((a-x)**2+(b-z)**2)/120);f+=Math.sin(x*.31+z*.17)*.025+Math.sin(z*.43-x*.21)*.025;F[(N-1-j)*N+i]=f;}
    for(let k=0;k<N*N-N;k++){const i=k%N;if(i===N-1)continue;if(F[k]*F[k+1]<0||F[k]*F[k+N]<0){const x=(i/(N-1)-.5)*128,z=(.5-Math.floor(k/N)/(N-1))*128;if(Math.hypot(x,z)<55)front.push([x,z]);}}
    for(const f of fleet)aimFleet(f);}
  const upload=()=>{const k=blend;for(let i=0;i<N*N;i++)half[i]=T.DataUtils.toHalfFloat(F0[i]+(F[i]-F0[i])*k);ft.needsUpdate=true;};
  // ---- fleets on the move and battles along the front ----
  const fleet=Array.from({length:240},(_,i)=>({us:i%2,s:.03+rnd()*.05,k:rnd()})),fp=pts(new Array(240*3).fill(0),0xffffff,.55);fp.geometry.setAttribute('color',new T.Float32BufferAttribute(fleet.flatMap(f=>f.us?[.45,.9,1]:[1,.32,.14]),3));fp.material.vertexColors=true;fp.frustumCulled=false;g.add(fp);
  const aimFleet=f=>{const b=front.length?front[Math.random()*front.length|0]:[0,0],h=f.us?HOME[Math.random()*4|0]:[(Math.random()-.5)*16,(Math.random()-.5)*16],d=Math.hypot(b[0]-h[0],b[1]-h[1]),L=Math.min(1,(9+Math.random()*12)/(d||1));f.b=b;f.a=[b[0]+(h[0]-b[0])*L+(Math.random()-.5)*4,b[1]+(h[1]-b[1])*L+(Math.random()-.5)*4];f.y=(Math.random()-.5)*3;};
  const bang=Array.from({length:26},()=>{const s=spr(0xffc890,1,0);s.userData={t:Math.random()*2,d:1};g.add(s);return s;});
  // ---- missions ----
  const nodes=Object.values(NODE).map(q=>({q,p:where(q),size:MINI(q),yaw:.42+(hash(q.id)-.5)*.9,k:hash(q.id)*9}));const at=Object.fromEntries(nodes.map(n=>[n.q.id,n]));
  const ringG=new T.RingGeometry(.9,1,64).rotateX(-Math.PI/2),ballG=new T.SphereGeometry(1,48,32);
  for(const n of nodes){const G=n.g=new T.Group();G.position.copy(n.p);g.add(G);
    n.star=spr(0xffffff,3.4);n.ring=new T.Mesh(ringG,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));n.ping=new T.Mesh(ringG,n.ring.material.clone());n.ring.position.y=n.ping.position.y=-n.p.y;
    n.stem=new T.Line(new T.BufferGeometry().setFromPoints([V(0,0,0),V(0,-n.p.y,0)]),new T.LineBasicMaterial({transparent:true,opacity:.55,depthWrite:false,toneMapped:false}));G.add(n.star,n.ring,n.ping,n.stem);}
  function model(n){if(n.m||!SRC.raider)return;const m=n.m=new T.Group();m.scale.setScalar(n.size);if(onPlanet(n.q)){const b=new T.Mesh(ballG,planetMat(BIOME[n.q.biome]));b.scale.setScalar(.5);m.add(b);n.ball=b;}else{m.rotation.y=n.yaw;for(const p of KINDS[n.q.hull]){const e=new T.Mesh(SRC[p[0]].g,mat(p[0],TINT[n.q.id]||0xd8d4cc,n.q.id));e.applyMatrix4(mats(p));m.add(e);}}n.g.add(m);if(n.base)for(const p of KINDS.station){const e=new T.Mesh(SRC[p[0]].g,mat(p[0],0xe09078,'base'));e.applyMatrix4(mats(p));n.base.add(e);}}
  // enemy starbases that a stolen ship can be flown into
  for(const n of nodes)if(n.q.base){const b=n.base=new T.Group();b.position.copy(n.p).add(V(3.4,.9,-2.6));b.scale.setScalar(2.5);b.rotation.set(.25,.5,.1);b.visible=false;g.add(b);}
  let lines=[],S=null;
  function refresh(s,jump){S=s;for(const n of nodes){n.st=status(S,n.q);const c=COL[n.st];for(const m of[n.star,n.ring,n.ping,n.stem])m.material.color.set(c);n.star.material.opacity=/open|raid/.test(n.st)?1:/locked|soon/.test(n.st)?.4:.7;n.stem.material.opacity=/locked|soon/.test(n.st)?.25:.6;}
    for(const l of lines)unflow(l);lines=[];for(const n of nodes)for(const f of n.q.from){const a=at[f],d=!!S.seen[n.q.id]&&!!S.seen[f],on=!!S.seen[f]&&n.st!=='locked'&&!d,A=a.p,B=n.p,m=A.clone().lerp(B,.5);m.y+=1.5+A.distanceTo(B)*.1;const l=flow(null,on?.11:.055,d?0x3fb8d8:on?0xff6a30:0x45201e,d?.3:on?1:0,1.3,new T.QuadraticBezierCurve3(A,m,B));g.add(l);lines.push(l);}
    territory(S);blend=jump?1:0;upload();}
  function update(t,dt,foc,sel,fade){disc.rotation.y=t*.0035;warM.uniforms.t.value=t;warM.uniforms.o.value=fade;if(blend<1){blend=Math.min(1,blend+dt/2.2);upload();}
    const a=fp.geometry.attributes.position;fleet.forEach((f,i)=>{if(!f.b)return;f.k+=f.s*dt*2;if(f.k>1){f.k=0;aimFleet(f);}a.setXYZ(i,f.a[0]+(f.b[0]-f.a[0])*f.k,f.y*(1-f.k)+.3,f.a[1]+(f.b[1]-f.a[1])*f.k);});a.needsUpdate=true;fp.material.opacity=fade;
    for(const s of bang){const u=s.userData;u.t+=dt;if(u.t>u.d&&front.length){u.t=-Math.random()*1.6;u.d=.35+Math.random()*.4;const p=front[Math.random()*front.length|0];s.position.set(p[0]+(Math.random()-.5)*2,(Math.random()-.5)*2,p[1]+(Math.random()-.5)*2);u.s=1+Math.random()*2.6;s.material.color.set(Math.random()<.4?0x9fdcff:0xffb070);}const k=u.t/u.d;s.material.opacity=k<0?0:(1-k)*fade;s.scale.setScalar((u.s||1)*(.5+cl(k)));}
    for(const l of lines){l.material.uniforms.o.value=fade;l.visible=fade>.02;}
    for(const n of nodes){const hot=/open|raid/.test(n.st),near=foc===n.q.sec||n===sel;if(near)model(n);if(n.m)n.m.visible=near;if(n.base){n.base.visible=near&&!!n.m&&!S?.base?.[n.q.id];n.base.rotation.y=.5+t*.05;}if(n.ball)n.ball.rotation.y=t*.03;n.star.scale.setScalar((hot?4.4+Math.sin(t*4+n.k)*.7:n.q.flag?3.6:2.4)*(near?.75:1)*(n===sel?fade:1));const r=n.size*(near?1:.8);n.ring.scale.setScalar(r);n.ping.visible=hot;if(hot){const k=still?.4:(t*.55+n.k)%1;n.ping.scale.setScalar(r*(1+k*2.6));n.ping.material.opacity=(1-k)*fade;}n.ring.material.opacity=(hot?.95:.45)*fade;n.stem.visible=n.ring.visible=fade>.05;}}
  return{g,nodes,at,refresh,update,model};}
