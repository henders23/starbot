// The Long Knife's breaking hall. Robots it has beaten ride past on hooks to be cut up for parts, and the captain's hall is at the
// end of the line, with a black hole outside the window.
//   room 1  the Hook Line, 44 x 24       room 2  a short passage       room 3  the captain's hall, 56 x 52, with the scrap well in the middle
// w.hooks: bodies on the line. Shoot one and it drops as scrap. w.well: the grate the last body comes up through.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {THEME} from '../world.js';
import {kit} from '../levels.js';
import {SKIN} from '../skins.js';
import {SCALE} from '../robots.js';
import {rnd,pick,seeded} from '../util.js';
import {P} from '../fx.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
THEME.hooks={wall:0x565b58,dark:0x1f2322,acc:0xc8e6d8,trim:0x6e2a1c,floor:0x484a47};
THEME.knife={wall:0x4d4f52,dark:0x1a1b1e,acc:0xff8442,trim:0x7a2618,floor:0x3d3c3c};
export const WX=79,WZ=0; // the scrap well
export const WELL=5.4;

export function hall(w){
  w.size(-4,-30,118,60);w.cables=[];const A=w.room('The Hook Line',0,-12,44,24,10,'hooks'),c=w.room('Passage',44,-4,8,8,4,'hall'),B=w.room("The captain's hall",52,-26,56,52,17,'knife');w.areas=[A,c,B];
  for(const x of[44,52])for(const z of[-1,1])w.edge(x,z,'open');for(let z=-25;z<26;z+=2)w.edge(108,z,'big');for(let x=97;x<108;x+=2){w.edge(x,-26,'big');w.edge(x,26,'big');}
  w.begin();const S=w.static.bind(w),{c:crate,b,K,col,one,hang}=kit(w),low=w.gfx.qn==='low';
  // ---- room 1: a cutting line down the middle, racks either side ----
  for(const z of[-6.4,6.4]){A.g.box(22,8.1,z,42,.34,.3,0x3a3d3e,DK,{b:.05}).box(22,7.86,z,42,.1,.5,0x7a2618,MT,{b:.02});for(let i=0;i<11;i++)A.g.box(2+i*4,9.05,z,.16,1.7,.16,0x2a2c2d,DK,{b:.02});}
  for(const x of[12,24,36]){S(A,x,0,0,3.4,.95,1.5,0x3c4042,undefined,{b:.06});A.g.box(x,1.0,0,3.1,.1,1.2,0x8d9094,CH,{b:.02}).box(x-1.2,1.5,0,.14,1,.14,0x7a2618,MT).cyl(x-1.2,2.05,0,.06,.06,1.4,0x8d9094,CH,{rz:1.1,s:10}).cyl(x-.55,1.75,0,.42,.42,.04,0xa4a8ab,CH,{rx:HP,s:24}).box(x+.6,1.07,0,1.3,.02,.9,0x1a0e0a,[.2,.3,0]);}
  for(let i=0;i<6;i++)for(const s of[-1,1])A.f.box(4+i*7,.006,s*6.4,5,.02,.5,0x15100e,[.1,.25,0],{b:.001});
  for(const x of[7,22,37])for(const z of[-3.4,3.4])w.lampAt(x,z,7.4,z>0?0xd8ffec:0xeafff6,2.3,10);w.light(41,0,10,0xff7a3a,2);w.light(2,0,9,0x9ad8c0,1.4);
  w.signs.push(['DNG',22,.02,-10.3,9,1.1,'floor'],['HAZ',43,.02,0,6,.9,'floor',HP],['HAZ',22,.02,10.3,12,1,'floor'],['DNG',20,6.6,-11.55,10,1.5,0],['DNG',20,6.6,11.55,10,1.5,Math.PI]);
  for(const[x,z]of[[6,-10.6],[17,10.6],[31,-10.6],[40,10.4]])one('pipe',x,z);one('rack',28,10,Math.PI);one('coil',33,-4);one('cryo',17,-10.2);one('cryo',41,-7);one('tank',9,9.6);one('ammobox',15,4);one('ammobox',30,-9.8);one('ammobox',39,4,HP);
  w.blocks(8.5,-5,4,4,1);w.blocks(18,2.5,4,4,1);w.blocks(29,-4.6,4,5,1);w.blocks(33,5,4,4,0);for(const[x,z,n]of[[14,-5,2],[15.3,-5.2,1],[20,8,2],[26,3.6,1],[36.5,-9,3],[37.8,-8.7,1],[5,6,2]])crate(x,z,n);for(const[x,z]of[[25,-7],[25.7,-7.5],[13,8.2],[34.5,1.8],[39.6,-3]])b(x,z);K(38,9.6);K(24,-10.4);
  // ---- passage ----
  one('ammobox',48,3.2);
  // ---- room 3: the captain's hall ----
  const cx=WX,cz=WZ;
  w.pool(B,62,-23.5,78,-19.5);w.pool(B,62,19.5,78,23.5);
  // the well: a grate over a shaft full of old scrap, lit from below
  for(let i=0;i<28;i++){const k=i*Math.PI/14;B.g.box(cx+Math.cos(k)*(WELL+.3),.1,cz+Math.sin(k)*(WELL+.3),.62,.22,1.3,i%2?0x92701e:0x2a2c2e,MT,{ry:-k,b:.04});}
  {const g=new Geo(.9);for(let i=-7;i<=7;i++){const L=2*Math.sqrt(Math.max(.2,WELL*WELL-(i*.7)**2));g.box(i*.7,.07,0,.16,.14,L,0x2c2f31,DK,{b:.02});if(i%2)g.box(0,.06,i*.7,L,.1,.16,0x242729,DK,{b:.02});}const m=w.grate=new THREE.Mesh(g.build(),w.mHull);m.position.set(cx,0,cz);m.receiveShadow=true;w.scene.add(m);
    const q=w.pit=new THREE.Mesh(new THREE.CircleGeometry(WELL+.1,40).rotateX(-HP),new THREE.ShaderMaterial({uniforms:{t:{value:0},k:{value:.5}},vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(p)/${(WELL+.1).toFixed(2)};float a=n(p*1.1+vec2(t*.2,-t*.13)),b=n(p*3.1-vec2(t*.1,a*1.5));float e=smoothstep(.55,.9,a*.6+b*.5);vec3 c=mix(vec3(.012,.008,.007),vec3(2.6,.55,.08),e*(1.-r*r*.7));gl_FragColor=vec4(c*(k+.3*sin(t*1.3)*k),1.);}`}));q.position.set(cx,.02,cz);w.scene.add(q);w.anim.push(dt=>{q.material.uniforms.t.value+=dt;if(B.vis!==false&&Math.random()<dt*(4+q.material.uniforms.k.value*10)){const a=rnd(6.28),l=rnd(WELL);w.fx.add(P.SPARK,cx+Math.sin(a)*l,.1,cz+Math.cos(a)*l,rnd(-.3,.3),rnd(1,3.4),rnd(-.3,.3),rnd(.7,1.6),.018,.005,9,3,.6,1,-.3);}});}
  w.signs.push(['HAZ',cx,.03,-8.4,10,.9,'floor'],['HAZ',cx,.03,8.4,10,.9,'floor'],['DNG',69,.02,-17.6,9,1.1,'floor'],['DNG',69,.02,17.6,9,1.1,'floor'],['DNG',66,7.4,-25.5,12,1.9,0],['DNG',66,7.4,25.5,12,1.9,Math.PI]);
  // a throne of dead robots on a low stand, in front of the window
  S(B,102,0,0,9,.3,15,0x35373b,undefined,{b:.08});S(B,103,.3,0,6.5,.3,11,0x3e4145,undefined,{b:.08});for(const[x,d,y]of[[97.48,15,.18],[99.73,11,.48]])B.g.box(x,y,0,.05,.05,d,0xff8a48,GL(1.5),{b:.005});
  S(B,105,.6,0,1.6,1.3,2.4,0x26282b,undefined,{b:.15});B.g.box(105.9,3,0,.4,4.6,2.8,0x26282b,DK,{b:.1,t:[1,.7]}).box(105.66,3.1,0,.1,3.4,1.5,0x6e2018,MT,{b:.03});for(const s of[-1,1])B.g.box(105,2.1,s*1.35,1.6,.3,.35,0x3a3d40,MT,{b:.05}).cyl(105.9,5.4,s*.9,.02,.12,2.4,0x8d9094,CH,{rx:s*.25,s:8});
  w.throne=[102.6,0];
  for(const s of[-1,1]){S(B,100.6,.3,s*4.6,1.5,.85,1.5,0x2b2e32,undefined,{b:.12});B.g.box(100.2,1.18,s*4.6,.7,.05,1.2,0xff9a5a,GL(.9),{b:.01,rz:.3});}
  // columns, gantries and what hangs from them
  for(const[x,z]of[[62,-12],[62,12],[92,-15],[92,15]]){S(B,x,0,z,1.6,13,1.6,0x3b3e42,undefined,{b:.18});B.g.box(x,1,z,2.1,2,2.1,0x26282b,DK,{b:.12});for(const a of[-1,1])B.g.box(x+a*.84,6.5,z,.05,9,.24,0xff8a48,GL(.9),{b:.01});w.grid.fill(x-.8,z-.8,x+.8,z+.8,1);}
  for(const z of[-12.5,12.5]){B.g.box(80,13.6,z,54,.5,.5,0x35383b,DK,{b:.06}).box(80,13.2,z,54,.12,.8,0x7a2618,MT,{b:.02});for(let i=0;i<12;i++)B.g.box(56+i*4.6,15.3,z,.2,3,.2,0x2a2c2d,DK,{b:.02});}
  for(const x of[66,92])B.g.box(x,14.2,0,1.1,.9,50,0x8e6a1c,MT,{b:.1}).box(x,13.7,0,.5,.2,50,0x26282b,DK);
  for(const[x,z]of[[60,-16],[60,0],[60,16],[74,-13],[74,13],[88,-20],[88,20],[97,-10],[97,10]])w.lampAt(x,z,11.5,x<70?0xffe2c0:0xffd0a0,2.5,14);w.light(104,0,17,0x7aa2ff,2.2);w.light(106,-18,15,0x6a90ff,1.7);w.light(106,18,15,0x6a90ff,1.7);w.wellL=w.light(cx,cz,9,0xff6a24,1.6);
  w.shafts.push([108,108,-20,20,14,-18,6,0x6a90ff]);
  for(const[x,y,z,r]of[[70,10.4,-6,0],[86,10.6,7,0],[87,10.2,-8,1],[71,10.5,8,1],[96,10.4,0,1]])hang('container',x,y,z,r?HP:0);hang('walk',78,10.6,-14);hang('walk',80,10.6,14);hang('ladle',66,10.4,0);hang('ladle',92,10.6,-6);
  for(const[t,x,z,r]of[['tank',57,-22,0],['tank',90,22.5,0],['rack',55.5,8,-HP],['rack',98,-22,Math.PI],['coil',70,-15.5],['coil',88,13],['cryo',56,-10],['cryo',95,18],['grav',72,15]])one(t,x,z,r);
  w.stock=()=>{const n=t=>w.props.filter(p=>p.t===t).length,g=w.game,far=(x,z,r)=>Math.hypot(x-WX,z-WZ)>WELL+2.2&&!g.enemies.some(e=>Math.hypot(e.x-x,e.z-z)<e.rad+3)&&Math.hypot(g.player.x-x,g.player.z-z)>3&&w.free(x,z)&&!w.inPool(x,z);
    const put=(t,max,r)=>{const h=w.defH(t);for(let i=0;n(t)<max&&i<50;i++){const x=rnd(56,98),z=rnd(-17.5,17.5);if(!far(x,z,r))continue;const p=w.prop(t,x,h+9+rnd(2),z,{jy:rnd(-.1,.1),tint:['crate','container'].includes(t)?pick([0x74402c,0x43585c,0x7e6a3c,0x545c46]):0xffffff});if(p){p.vy=-1;p.drop=true;w.falling.add(p);}}};
    put('barrel',16,.6);put('crate',14,1);put('container',9,1.6);put('tank',3,2);put('ammobox',4,.8);put('coil',3,1);put('cryo',3,1);};
  w.fill=()=>{w.blocks(58,-7,5,5,1);w.blocks(68,10,5,5,0);w.blocks(87,-11,5,5,1);w.blocks(86,5,4,4,1);w.blocks(67,-9.5,4,4,0);for(const[x,z,n]of[[65,5,2],[66.3,5.3,1],[84,-15.5,2],[95,7,2],[73,-9.6,1],[90,1,2]])crate(x,z,n);for(const[x,z]of[[61,6],[61.7,6.6],[69,-12],[85,11],[85.7,11.5],[94,-9],[76,10.5],[90,-13]])b(x,z);K(56,16);K(56,16,3.3);K(95,-15);K(74,17,1.1,HP);};w.fill();
  w.drops=[[[18,-8],[18,8],[26,0],[32,-8],[32,8],[40,0],[28,8]],[],[[60,-9],[60,9],[72,-16],[72,16],[86,-16],[86,17],[95,-12],[95,12],[70,0],[90,-3]]];
  w.gate=[w.door(44,0,1,4,true,'hooks'),w.door(52,0,1,4,false,'hall')];w.start={x:3.6,z:0,yaw:HP};
  w.hooks=new Hooks(w,low);hole(w);}

// ---------- robots on hooks, going round for ever ----------
const LOOPS=[{x0:-3,x1:47,z:6.4,y:7.9,v:.9},{x0:-3,x1:47,z:-6.4,y:7.9,v:-.9},{x0:50,x1:110,z:12.5,y:13.2,v:1.3},{x0:50,x1:110,z:-12.5,y:13.2,v:-1.3}],KINDS=['trooper','hunter','reaper','crusher'];
const bake={};
// one robot, limp, as a single mesh: cheap enough to hang dozens
function limp(G,n){if(bake[n])return bake[n];const r=G.bots.make(n),o=r.o,t=new THREE.Vector3(),N=new THREE.Matrix3();r.root.rotation.set(0,0,0);o.head.rotation.set(.75,.2,.15);o.torso.rotation.x=.12;if(o.uaL)o.uaL.rotation.set(-.12,0,.1);if(o.uaR)o.uaR.rotation.set(.1,0,-.16);if(o.shL)o.shL.rotation.x=.35;if(o.ftL)o.ftL.rotation.x=.6;if(o.ftR)o.ftR.rotation.x=.5;r.root.updateMatrixWorld(true);
  const A={position:[],normal:[],uv:[],aPl:[]};for(const q of r.k.names){if(q==='gun'||q==='pack')continue;const g=SKIN[n].far[q];if(!g)continue;const ix=g.index.array,a=g.attributes,M=o[q].matrixWorld;N.getNormalMatrix(M);for(const i of ix){t.fromBufferAttribute(a.position,i).applyMatrix4(M);A.position.push(t.x,t.y,t.z);t.fromBufferAttribute(a.normal,i).applyMatrix3(N).normalize();A.normal.push(t.x,t.y,t.z);A.uv.push(a.uv.getX(i),a.uv.getY(i));A.aPl.push(0);}}
  const g=new THREE.BufferGeometry();for(const k in A)g.setAttribute(k,new THREE.Float32BufferAttribute(A[k],k==='uv'?2:k==='aPl'?1:3));g.userData.top=1.72*SCALE[n];return bake[n]=g;}
export class Hooks{
  constructor(w,low){this.w=w;this.L=[];this.low=low;const R=seeded(5);LOOPS.forEach((l,i)=>{const n=low?8:i<2?13:15;for(let k=0;k<n;k++)this.L.push({l:i,s:(k+R()*.25)/n,n:KINDS[R()*(low?2.2:3.99)|0],a:R()*6.28,ph:R()*6,x:0,y:0,z:0,on:true,sw:0});});
    const g=new Geo(1);g.cyl(0,-1.5,0,.028,.028,3.1,0x9a9da0,CH,{s:6}).ring(0,-3.1,0,.13,.035,0x9a9da0,CH,{s:12}).box(0,.02,0,.34,.16,.22,0x2a2c2d,DK,{b:.03});this.hk=new THREE.InstancedMesh(g.build(),w.mProp,this.L.length);this.hk.frustumCulled=false;w.scene.add(this.hk);this.im={};this.o=new THREE.Object3D();this.v=1;w.anim.push((dt,t)=>this.update(dt,t));}
  build(G){for(const n of new Set(this.L.map(q=>q.n))){const m=this.im[n]=new THREE.InstancedMesh(limp(G,n),SKIN[n].mat,this.L.filter(q=>q.n===n).length);m.frustumCulled=false;m.castShadow=!this.low;m.userData.keep=true;/* a shade darker than a live robot, which keeps the enemy outline off them (js/gfx.js) */const c=new THREE.Color(.84,.84,.84);for(let i=0;i<m.count;i++)m.setColorAt(i,c);this.w.scene.add(m);}}
  update(dt,t){const w=this.w,G=w.game,o=this.o;if(!G?.player)return;if(!this.im.trooper)this.build(G);const c=G.cam.position,vis=i=>w.rooms[i<2?0:2].vis!==false,N={};let h=0;
    for(const q of this.L){const l=LOOPS[q.l];q.s=(q.s+l.v*this.v*dt/(l.x1-l.x0)+1)%1;q.x=l.x0+q.s*(l.x1-l.x0);q.z=l.z;q.y=l.y;q.sw*=1-dt;if(!q.on){if((q.back=(q.back||0)-dt)<0&&(q.s<.02||q.s>.98))q.on=true;}const room=w.roomAt(q.x,q.z);if(!room||!vis(q.l))continue;const sx=Math.sin(t*1.3+q.ph)*(.05+q.sw),sz=Math.cos(t*1.1+q.ph)*.04;
      o.rotation.set(sx,q.a,sz);o.position.set(q.x,q.y,q.z);o.scale.setScalar(1);o.updateMatrix();this.hk.setMatrixAt(h++,o.matrix);if(!q.on)continue;const g=bake[q.n],T=g.userData.top;o.position.y=q.y-3.03;o.translateY(-T);o.updateMatrix();const m=this.im[q.n],i=N[q.n]=(N[q.n]??-1)+1;m.setMatrixAt(i,o.matrix);q.by=q.y-3.1-T*.5;
      // shots knock them down
      for(const s of G.shots)if(s.mine&&Math.abs(s.x-q.x)<1.2&&Math.abs(s.z-q.z)<1.2&&Math.abs(s.y-q.by)<1.1){this.fall(q,s.dx*5,s.dz*5);break;}}
    this.hk.count=h;this.hk.visible=h>0;this.hk.instanceMatrix.needsUpdate=true;for(const n in this.im){const m=this.im[n];m.count=(N[n]??-1)+1;m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;}}
  // comes off its hook in pieces, which become a heap
  fall(q,vx=0,vz=0){const G=this.w.game;if(!q.on)return;q.on=false;q.back=12;q.sw=.5;const r=G.bots.make(q.n);r.root.position.set(q.x,q.y-3.1-bake[q.n].userData.top,q.z);r.root.rotation.y=q.a;r.root.updateMatrixWorld(true);r.hide.gun=r.hide.pack=true;G.sound('limbOff',q);G.fx.sparks(q.x,q.y-3.1,q.z,0,-.3,0,14,[1,.7,.35],6);const e={n:q.n,r,ice:0,x:q.x,z:q.z,t:{},y:q.y-5,vx,vz,vy:0};G.shatter(e);}
  near(x,z){let b=null,d=1e9;for(const q of this.L)if(q.on&&this.w.roomAt(q.x,q.z)){const k=Math.hypot(q.x-x,q.z-z);if(k<d){d=k;b=q;}}return b;}
}

// ---------- what the ship is falling toward ----------
function hole(w){const m=w.hole=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    vec3 heat(float k){return mix(vec3(.5,.07,.01),mix(vec3(2.2,.75,.18),vec3(2.9,1.9,1.1),smoothstep(.55,1.,k)),smoothstep(.1,.6,k));}
    float band(float r,float a){float s=a+5./(r+.12)-t*.22;return n(vec2(r*26.,s*3.))*.6+n(vec2(r*60.,s*7.))*.4;}
    void main(){vec2 p=mat2(.94,.34,-.34,.94)*v*1.05;float R=length(p);vec3 c=vec3(0.);float al=0.;float H=.235;
      // the far side of the disk, bent up and over the hole
      float q=abs(R-H*1.32);float ring=exp(-q*q*900.);c+=heat(.9)*ring*1.3;float hb=smoothstep(H*1.05,H*1.3,R)*smoothstep(H*2.3,H*1.25,R);float a0=atan(p.y,p.x);c+=heat(hb)*hb*band(R,a0)*.9;
      float dark=smoothstep(H*1.1,H*1.02,R);c*=1.-dark;al=max(dark,clamp(hb+ring,0.,1.));
      // the near side, edge on, across the front
      vec2 d=vec2(p.x,p.y*6.2+.015);float r=length(d),a=atan(d.y,d.x);float e=smoothstep(.28,.4,r)*smoothstep(.97,.45,r);float f=step(p.y,.0)+step(H*1.02,R);f=clamp(f,0.,1.);float k=band(r,a)*e;float dop=1.+.75*(-p.x);vec3 dc=heat(clamp(k*1.5*(1.15-r*.75),0.,1.))*k*2.4*dop;c=mix(c,dc,clamp(k*1.6,0.,1.)*f);c+=dc*.35*f;al=max(al,clamp(k*1.6,0.,1.)*f);
      c+=vec3(1.,.42,.12)*exp(-R*4.2)*.22*(1.-dark);al=max(al,exp(-R*4.)*.4);al*=smoothstep(1.,.8,length(v));gl_FragColor=vec4(c*.5,al);}`}));m.frustumCulled=false;m.renderOrder=-1;m.scale.setScalar(620);w.scene.add(m);
  w.anim.push(dt=>{const c=w.game?.cam?.position;if(!c)return;m.material.uniforms.t.value+=dt;m.position.set(c.x+500,c.y+105,c.z-70);m.lookAt(c.x,c.y,c.z);});}
