// Ground, sky and weather for missions on planets. outdoor() makes one large open room whose floor is land that rises
// into hills all round, under a painted sky with a real sun. The fighting ground itself stays level.
import * as THREE from '../../vendor/three.module.min.js';
import {seeded,smooth,clamp} from '../util.js';
import {Geo} from '../geo.js';
import {World,THEME} from '../world.js';
import {P} from '../fx.js';
import {rnd} from '../util.js';
import {wake} from './join.js';
// colours agreed with the galactic war map (its ground.js), so a place looks the same from both sides
export const BIOME={
  desert:{top:0x2b3340,mid:0xb89a80,sun:[0xffd6a8,6.5,[-.8,.5,.3]],rock:[0x8c6a4c,0x4a3628],ground:[0xc4a07a,0x94745a],fog:.0105,moon:[.3,.3,.13],mat:'sand',amb:.42},
  harbour:{top:0x243a58,mid:0xb88a6c,sun:[0xffc890,7,[-.66,.36,-.62]],rock:[0x5a564e,0x302e2c],ground:[0x6a6a58,0x484a40],fog:.02,moon:[.36,.44,.11],mat:'rock',amb:.3},
  ice:{top:0x1c3450,mid:0xa9bcc8,sun:[0xffe6c8,5.5,[-.7,.46,-.5]],rock:[0xc8d2d8,0x4c5a64],ground:[0xc6d0d8,0x8fa8b8],fog:.011,moon:[.34,.42,.1],mat:'snow',amb:.5},
  scrap:{top:0x20282c,mid:0x94928a,sun:[0xffe2b4,6,[-.7,.4,.45]],rock:[0x6e6354,0x332e2a],ground:[0x8c7e68,0x5c5248],fog:.0105,moon:[.62,.4,.06],mat:'sand',amb:.44},
  lava:{top:0x1c1316,mid:0x5c3426,sun:[0xffb488,6.5,[-.6,.4,.5]],rock:[0x3a3230,0x171414],ground:[0x6a5c56,0x3a3230],fog:.0115,moon:[.3,.3,.07],mat:'ash',amb:.85}};
const H=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q);},S3=t=>t*t*(3-2*t);
const N2=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=S3(x-i),v=S3(z-j);return(H(i,j)*(1-u)+H(i+1,j)*u)*(1-v)+(H(i,j+1)*(1-u)+H(i+1,j+1)*u)*v;};
export const fbm=(x,z,o=5)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*N2(x,z);x=x*2.03+17;z=z*2.03+9;a*=.5;}return s;};
THEME.land={wall:0x6c6c66,dark:0x2b2e30,acc:0xffcf9a,trim:0x80691f,floor:0x808080,shell(){}};

// o.size [w,d] of the fighting ground, o.hill(x,z,e) height beyond it (e metres outside), o.banks [[x,z,halfW,halfD,height]]
export function outdoor(w,biome,o){const B=BIOME[biome],[W,D]=o.size,hx=W/2,hz=D/2;w.size(-hx,-hz,W,D);wake(w);const r=w.room(o.name,-hx,-hz,W,D,60,'land');w.begin();
  const banks=o.banks||[];for(const[x,z,a,b,h]of banks)w.solid(x-a,0,z-b,x+a,h*.92,z+b,{});
  for(const[a,b,c,d]of[[-hx-1,-hz-1,hx+1,-hz+.6],[-hx-1,hz-.6,hx+1,hz+1],[-hx-1,-hz-1,-hx+.6,hz+1],[hx-.6,-hz-1,hx+1,hz+1]])w.solid(a,0,b,c,40,d,{wall:1});
  const hgt=(x,z)=>{const ex=Math.max(0,Math.abs(x)-hx+2),ez=Math.max(0,Math.abs(z)-hz+2),e=Math.hypot(ex,ez);let y=-.055+.05*fbm(x*.5,z*.5,2)-(fbm(x*.13+5,z*.13,2)>.5?.01:0);for(const[a,b,c,d,h]of banks){const q=Math.hypot(Math.max(0,Math.abs(x-a)-c*.55),Math.max(0,Math.abs(z-b)-d*(d>c?.94:.55)));if(q<1.7)y=Math.max(y,h*S3(1-q/1.7)*(.86+.3*fbm(x*.7,z*.7,2)));}return e?y+o.hill(x,z,e):y;};
  r.hgt=hgt;r.mat=w.mats[B.mat];const lo=w.gfx.qn==='low',n=lo?104:150,Rr=430,K=new Float32Array(n+1);for(let i=0;i<=n;i++){const t=i/n*2-1,a=Math.abs(t);K[i]=Math.sign(t)*(a*Math.max(hx,hz)*1.28+Math.pow(a,7)*(Rr-Math.max(hx,hz)*1.28));}
  const N=(n+1)**2,p=new Float32Array(N*3),uv=new Float32Array(N*2),c=new Float32Array(N*3),m=new Float32Array(N*3),id=[],hi=new THREE.Color(B.ground[0]),lw=new THREE.Color(B.ground[1]),rk=new THREE.Color(B.rock[1]).lerp(new THREE.Color(B.rock[0]),.5),C=new THREE.Color();
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const k=j*(n+1)+i,x=K[i],z=K[j];p[k*3]=x;p[k*3+1]=hgt(x,z);p[k*3+2]=z;uv[k*2]=x*.19;uv[k*2+1]=(z+p[k*3+1]*.9)*.19;m[k*3]=0;m[k*3+1]=.95;if(i<n&&j<n)id.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
  const g=new THREE.BufferGeometry(),F=(a,s)=>new THREE.BufferAttribute(a,s);g.setAttribute('position',F(p,3));g.setAttribute('uv',F(uv,2));g.setIndex(id);g.computeVertexNormals();const nn=g.attributes.normal;
  for(let k=0;k<N;k++){const x=p[k*3],z=p[k*3+2],s=smooth(.9,.66,nn.getY(k)),q=clamp(fbm(x*.045+3,z*.045,4)*1.5-.25+p[k*3+1]*.004,0,1);C.copy(lw).lerp(hi,q).lerp(rk,s*.85);c[k*3]=C.r;c[k*3+1]=C.g;c[k*3+2]=C.b;}
  // height of the drawn surface, which is coarser than hgt() far out. Stand distant scenery on this
  const at=v=>{let a=0,b=n-1;while(a<b){const q=(a+b+1)>>1;if(K[q]<=v)a=q;else b=q-1;}return[a,clamp((v-K[a])/(K[a+1]-K[a]),0,1)];},mesh=(x,z)=>{const[i,u]=at(x),[j,v]=at(z),k=j*(n+1)+i,y=q=>p[q*3+1];return u+v<1?y(k)+(y(k+1)-y(k))*u+(y(k+n+1)-y(k))*v:y(k+n+2)+(y(k+n+1)-y(k+n+2))*(1-u)+(y(k+1)-y(k+n+2))*(1-v);};
  g.setAttribute('color',F(c,3));g.setAttribute('aMat',F(m,3));g.computeBoundingSphere();r.f={build:()=>g};
  const d=new THREE.Vector3(...B.sun[2]).normalize(),mid=new THREE.Color(B.mid);w.scene.add(dome(w,B,d));
  w.look={amb:new THREE.Vector3(mid.r,mid.g,mid.b).multiplyScalar(B.amb).add(new THREE.Vector3(.05,.06,.075)),fog:new THREE.Vector4(mid.r*.8,mid.g*.8,mid.b*.8,B.fog*.62),sun:[d.x*26,d.y*26,d.z*26],sunC:B.sun[0],sunI:B.sun[1]*.72,day:.85};
  w.rockTint=B.rock[0];return{r,B,hgt,mesh,sun:d};}

// ---- sky, painted once into a picture ----
const NOISE='float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*ns(p);p=p*2.03+vec3(17.,9.,5.);a*=.5;}return s;}';
export function dome(w,B,d){const R=w.gfx.r,rt=new THREE.WebGLRenderTarget(2048,1024,{type:THREE.HalfFloatType,depthBuffer:false}),s=new THREE.Scene(),C=x=>({value:new THREE.Color(x)});rt.texture.wrapS=THREE.RepeatWrapping;
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,uniforms:{top:C(B.top),mid:C(B.mid),sunC:C(B.sun[0]),sunD:{value:d},moon:{value:new THREE.Vector3(...B.moon)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:NOISE+`varying vec2 u;uniform vec3 top,mid,sunC,sunD,moon;void main(){float t=u.x*6.28318,q=(u.y-.5)*3.14159;vec3 d=vec3(cos(t)*cos(q),sin(q),sin(t)*cos(q));float y=max(d.y,0.);vec3 k=mix(mid,top,pow(smoothstep(0.,.75,y),.6));float s=max(0.,dot(d,sunD));
      k+=sunC*(pow(s,6.)*.2+pow(s,60.)*.5+pow(s,1800.)*9.);
      float a=moon.x*6.28318;vec3 m=vec3(cos(a)*cos(moon.y),sin(moon.y),sin(a)*cos(moon.y));float r=length(d-m)/moon.z;if(r<1.&&dot(d,m)>0.){vec3 nn=normalize((d-m)/moon.z+m*-sqrt(max(0.,1.-r*r)));float l=max(0.,dot(nn,sunD));k=mix(k,k+(sunC*.5+.3)*(.35+.65*fb(d*22.))*l*.8,smoothstep(1.,.97,r));}
      vec2 c=d.xz/(y+.13);float f=fb(vec3(c*.55,2.))*.6+fb(vec3(c*1.7+4.,5.))*.4,n=smoothstep(.46,.74,f)*smoothstep(.0,.12,y);vec3 lit=mix(mid*.7,sunC*1.,smoothstep(.78,.45,f)*.7+pow(s,4.)*.4);k=mix(k,lit,n*.7);if(d.y<0.)k=mix(k,mid*.35,smoothstep(0.,-.15,d.y));gl_FragColor=vec4(k*.85,1.);}`})));
  const o=R.getRenderTarget();R.setRenderTarget(rt);R.render(s,new THREE.Camera());R.setRenderTarget(o);s.children[0].geometry.dispose();s.children[0].material.dispose();(w.off||=[]).push(()=>rt.dispose());
  const m=new THREE.Mesh(new THREE.SphereGeometry(500,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:rt.texture}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*mat3(modelMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:'varying vec3 d;uniform sampler2D t;void main(){vec3 v=normalize(d);float a=atan(v.z,v.x)/6.28318;vec2 u=vec2(a,asin(clamp(v.y,-1.,1.))/3.14159+.5);gl_FragColor=vec4(texture2DLodEXT(t,u,0.).rgb,1.);}'.replace('texture2DLodEXT','textureLod')}));m.frustumCulled=false;m.renderOrder=-5;return m;}

// ---- things in the air: n flakes or grains that wrap round the camera, so a few hundred fill any space ----
export function weather(w,o){const n=w.gfx.qn==='low'?o.n>>1:o.n,a=new Float32Array(n*3);for(let i=0;i<a.length;i++)a[i]=Math.random();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
  const u={t:{value:0},B:{value:new THREE.Vector3(...o.box)},V:{value:new THREE.Vector3(...o.wind)},c:{value:new THREE.Color(o.col)},k:{value:o.size},al:{value:o.alpha}};
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'uniform vec3 B,V;uniform float t,k;varying float f;void main(){vec3 p=position*B+V*t*(.7+.6*fract(position.x*37.))+vec3(sin(t*1.3+position.y*40.),0.,cos(t*1.1+position.x*40.))*.5;p=mod(p-cameraPosition,B)-B*.5+cameraPosition;vec4 q=viewMatrix*vec4(p,1.);f=smoothstep(.6,2.,-q.z)*smoothstep(B.x*.5,B.x*.3,-q.z);gl_PointSize=min(14.,k*(.5+fract(position.z*53.))*600./max(-q.z,.3));gl_Position=projectionMatrix*q;}',fragmentShader:'uniform vec3 c;uniform float al;varying float f;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,al*f*smoothstep(.5,.1,d));}'}));
  m.frustumCulled=false;m.renderOrder=7;w.scene.add(m);w.anim.push((dt,t)=>{u.t.value+=dt;});
  // low sheets of blown sand or snow
  w.anim.push(dt=>{const p=w.game?.player;if(!p||Math.random()>dt*o.gust)return;const q=new THREE.Color(o.col);w.fx.add(P.SMOKE,p.x+rnd(-20,20)-o.wind[0],rnd(.1,.5),p.z+rnd(-20,20)-o.wind[2],o.wind[0]*1.4,.1,o.wind[2]*1.4,rnd(2,3.5),.9,3.2,q.r,q.g,q.b,.1,0,0);});}
// ---- the rest of the war: flashes along the horizon ----
export function horizon(w,n=26,R=330,col=0xffb070){const a=new Float32Array(n*4);for(let i=0;i<n;i++){const t=Math.random()*6.283;a.set([Math.cos(t)*R,14+Math.random()*26,Math.sin(t)*R,Math.random()],i*4);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('a',new THREE.BufferAttribute(a,4));const u={t:{value:0},c:{value:new THREE.Color(col)}};
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'attribute vec4 a;uniform float t;varying float k;void main(){float T=t*.23+a.w*9.,c=floor(T),f=fract(T);float r=fract(sin(c*12.9+a.w*78.)*43758.5);vec3 p=a.xyz+vec3(r-.5,0.,fract(r*7.)-.5)*60.;k=smoothstep(0.,.01,f)*exp(-f*26.)*(.4+r);vec4 q=viewMatrix*vec4(p,1.);gl_PointSize=(50.+r*90.);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform vec3 c;varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*k*exp(-d*d*5.)*2.5*smoothstep(1.,.7,d),1.);}'}));m.frustumCulled=false;w.scene.add(m);w.anim.push(dt=>{u.t.value+=dt;});}
// rocks or ice too far away to reach: one draw call
export function far(w,t,hgt,n,near,out,size,tint,sink=.25,seed=4,gap){const R=seeded(seed),g=World.G[t],im=new THREE.InstancedMesh(g,w.mats[t==='spire'||t==='icerock'?'ice':'rock'],n),o=new THREE.Object3D(),c=new THREE.Color();im.userData.keep=true;im.frustumCulled=false;
  for(let i=0;i<n;i++){const a=i/n*6.283+R()*.3,q=near+(out-near)*R()*R(),x0=gap!==undefined&&Math.cos(a-gap)>.86,x=Math.cos(x0?a+1.3:a)*q,z=Math.sin(x0?a+1.3:a)*q,s=size[0]+(size[1]-size[0])*Math.pow(R(),1.5)*(.35+.65*(q-near)/(out-near));const b=s*1.2;o.position.set(x,Math.min(hgt(x-b,z),hgt(x+b,z),hgt(x,z-b),hgt(x,z+b),hgt(x,z))+s*(1-sink*1.6),z);o.rotation.set((R()-.5)*.25,R()*6.28,(R()-.5)*.25);o.scale.set(s*(1+R()*.7),s*(1+R()*.8),s*(1+R()*.5));o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(tint).multiplyScalar(.75+R()*.35));}w.scene.add(im);return im;}
