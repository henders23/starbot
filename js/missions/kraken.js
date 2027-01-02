// The Kraken: your ship stops for repairs, the windows go dark, and the dark opens an eye.
// Bridge, gun deck, hold, reactor, then outside to finish it. The machine itself is in js/kraken.js, and the ship is an escort.
//   checkpoints: 1 gun deck, 2 hold, 3 reactor, 4 outside, 5 the eye
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {clamp,damp,lerp,rnd,pick,smooth} from '../util.js';
import {P} from '../fx.js';
import {kit} from '../levels.js';
import {Ship,CUTS,shatterRoom} from '../breakup.js';
import {Target} from '../space.js';
import {Kraken} from '../kraken.js';
import {GUNS} from '../actors.js';
const HP=Math.PI/2,TAU=Math.PI*2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],L=620,X1=CUTS.guns*L,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};
const GZ=[-13,-4,5],FRONT=[226,2,0],WIN=[144,5,-43];

function map(w){
  w.size(-30,-22,196,44);w.cables=[];w.grid0=1;
  const R=w.room('Reactor',-28,-20,52,40,15,'reactor'),C=w.room('Hold',24,-18,52,36,13,'cargo'),A=w.room('Gun deck',76,-18,48,36,13,'hangar'),B=w.room('Bridge',124,-20,40,38,11,'bridge');
  w.areas=[R,C,A,B];for(const x of[24,76])row(z=>w.edge(x,z,'open'),-2,2);row(z=>w.edge(124,z,'open'),12,16);row(x=>w.edge(x,-20,'big'),126,162);B.view=true;
  w.begin();w.grid.void=true;const S=w.static.bind(w),{c,b,K,col,one,hang}=kit(w);
  // ---- bridge: a quiet room with a wall of glass ----
  S(B,144,0,-11,16,.5,9,0x2f353d,undefined,{b:.12});B.g.box(144,.52,-11,14.6,.03,7.6,0x86b8e0,GL(.16),{b:.005});for(const x of[138,142,146,150])one('console',x,-9.5,Math.PI);
  for(const s of[-1,1])for(let i=0;i<2;i++)B.g.box(135+i*17,7.6,17.2,9,3,.12,0x0c1c28,GL(.5)).box(133+i*17,7.8,17.1,3,2,.06,0x7fd8ff,GL(.8)).box(137+i*17,7.2,17.1,2.6,.4,.06,0xffb060,GL(1)).box(137+i*17,8.2,17.1,1.8,.3,.06,0xff5030,GL(1.1));
  for(let i=0;i<4;i++)B.g.box(130+i*9,10.2,-2,.5,.25,9,0xcfe4ff,GL(1.3));
  w.blocks(128,2,5,4,1);w.blocks(150,4,5,5,1);w.blocks(138,7,4,4,0);one('rack',160.5,-6,HP);one('rack',126,-8,HP);one('tank',159,13);one('coil',157,-15);one('ammobox',133,-15.5);one('ammobox',155,10);one('cell',128,11);c(146,12,2);c(140,1,1);c(157,2,2);b(131.5,8);b(132.4,8.6);b(152,13);
  B.dim=[[132,-8],[156,-8],[132,8],[156,8]].map(([x,z])=>w.lampAt(x,z,7.4,0xdce8ff,1.9,11));w.vio=w.light(144,-16,26,0x9a3cff,.01);w.signs.push(['CHEV',131,.02,14,9,1.5,'floor',Math.PI],['HAZ',125.4,.02,14,4,.8,'floor',HP]);
  // ---- gun deck: three great guns looking out through the bow ----
  for(const z of GZ){A.g.cyl(115,4.2,z,1.5,1.9,19,0x555b60,CH,{rz:HP,s:26}).cyl(109,4.2,z,2.3,2.3,3.4,0x2c3033,DK,{rz:HP,s:26}).cyl(118,4.2,z,2.1,2.1,1.2,0x80601f,MT,{rz:HP,s:26});for(let i=0;i<4;i++)A.g.ring(112+i*2.4,4.2,z,1.85,.1,0x6ad8ff,GL(1.1),{ry:HP,s:30});
    S(A,115,0,z,14,2.4,2.8,0x3a3f43,undefined,{b:.25});w.solid(106,2,z-2,123.8,6.4,z+2,{});w.grid.fill(108,z-1.6,123.8,z+1.6,1);}
  w.signs.push(['DNG',100,.02,-4,7,1.2,'floor',-HP],['DNG',98,6.4,17.5,9,1.6,Math.PI],['HAZ',77.4,.02,0,4,.8,'floor',HP],['CHEV',118,.02,14,8,1.3,'floor',0]);
  hang('container',88,6.4,8);hang('container',95,6,9,HP);hang('walk',100,7,-8,HP);w.blocks(85,5,5,5,1);w.blocks(88,-8,5,5,0);w.blocks(97,-1,4,4,1);w.blocks(98,10,4,4,0);w.blocks(81,-13,4,4,1);
  one('tank',83,15);one('tank',100,-16);one('rack',90,16.5);one('rack',106,16.5);one('coil',79,7);one('grav',93,13);one('cryo',102,-9.2);one('ammobox',80,-6);one('ammobox',92,3);one('ammobox',111,12);one('cell',104,2);one('cell',86,-15);K(79.5,13,1.1,HP);K(91,-14.5);
  for(const[x,z,n]of[[84,-1,2],[95,-7,2],[101,5,1],[90,10,2],[87,1.5,1]])c(x,z,n);for(const[x,z]of[[93,-3],[94,-2.4],[82,10],[99,14],[103.5,-3]])b(x,z);
  for(const x of[84,96,108])for(const z of[-9,9])w.lampAt(x,z,7.8,0xfff0e2,2.3,12.5,0);for(const z of GZ)w.light(111,z+3,8,0x50b0ff,1.3);w.edgeL=w.light(122,0,22,0xa860ff,.01);
  // ---- hold ----
  for(const[x,z,y,r]of[[28,-14,1.1,0],[34,-14,1.1,0],[28,-14,3.3,0],[70,13,1.1,0],[70,13,3.3,0],[64,14,1.1,0],[30,13,1.1,HP],[68,-13,1.1,HP],[40,14.5,1.1,0]])K(x,z,y,r);
  w.blocks(44,-10,5,5,1);w.blocks(52,8,5,5,0);w.blocks(60,-5,5,4,1);w.blocks(36,2,4,5,0);w.blocks(45,2,4,3,1);hang('container',42,6.5,5);hang('container',58,6.3,-10,HP);hang('walk',50,7.2,0);hang('container',34,6.5,-5);
  one('tank',26,7);one('tank',73,-5);one('rack',50,-16.5);one('rack',56,16.5);one('coil',38,-16);one('coil',63,5);one('cryo',47,13);one('ammobox',32,-8);one('ammobox',55,-14);one('ammobox',68,5);one('ammobox',42,10);one('cell',49,-5);one('cell',33,8);one('grav',66,-9);
  for(const[x,z,n]of[[40,-4,2],[55,2,2],[65,0,1],[30,0,2],[46,-15,2],[60,11,2],[37,9,1],[71,-9,2]])c(x,z,n);for(const[x,z]of[[42,-1],[54,-9],[62,-14],[35,-11],[58,6],[48,16]])b(x,z);
  for(const x of[33,50,67])for(const z of[-9,9])w.lampAt(x,z,7.8,0xffdcb0,2.2,12.5);w.signs.push(['DNG',50,.02,0,9,1.4,'floor'],['HAZ',74.5,.02,0,4,.8,'floor',HP],['DNG',50,6.4,-17.5,9,1.6,0]);
  // ---- reactor: the core stands in the middle of the floor ----
  const cx=-2;S(R,cx,0,0,7,.5,7,0x30353a,undefined,{b:.15});w.solid(cx-2,.5,-2,cx+2,15,2,{});w.grid.fill(cx-2,-2,cx+2,2,1);
  R.g.cyl(cx,7.5,0,1.5,1.5,13.5,0x58e8ff,GL(2.4),{s:28}).cyl(cx,1.2,0,2.1,2.8,1.6,0x23282c,DK,{s:28}).cyl(cx,13.3,0,4,2.2,2.6,0x23282c,DK,{s:28});for(let i=0;i<6;i++){const a=i*TAU/6;R.g.box(cx+Math.cos(a)*1.9,7.4,Math.sin(a)*1.9,.3,11.5,.3,0x6c757a,MT,{ry:-a,b:.06});}
  for(const[x,z]of[[-18,-13],[14,13],[14,-13],[-18,13]])col(x,z,6,0x6f7a80);w.blocks(-14,-15,5,5,1);w.blocks(4,11,5,5,1);w.blocks(-16,10,5,4,0);w.blocks(7,-13,5,4,0);w.blocks(14,-3,4,5,1);
  one('tank',-25,16);one('tank',20,-17);one('rack',-10,17.5);one('rack',2,-17.5);one('coil',-24,-7);one('coil',19,8);one('cryo',10,15);one('ammobox',-20,0,HP);one('ammobox',16,17);one('ammobox',-4,-16.5);one('ammobox',-4,15.5);one('cell',-24,9);one('cell',18,-8);one('grav',-22,-15);
  for(const[x,z,n]of[[-13,13,2],[8,-10,2],[-22,4,2],[17,4,1],[12,-16,2],[-16,-9,1]])c(x,z,n);for(const[x,z]of[[-12,-11],[6,8],[13,10],[-20,-11],[10,-17]])b(x,z);
  for(const[x,z]of[[cx,-4],[cx,4],[cx-4,0],[cx+4,0]])w.light(x,z,16,0x6adcf0,1.9);for(const[x,z]of[[-18,-14],[-18,14],[14,-14],[14,14]])w.lampAt(x,z,8,0xe2eefc,2.1,11);w.signs.push(['DNG',cx,.02,-7.5,7,1.2,'floor'],['DNG',cx,.02,7.5,7,1.2,'floor',Math.PI],['HAZ',22.4,.02,0,4,.8,'floor',HP],['DNG',cx,6.6,19.55,10,1.7,Math.PI]);
  w.dA=w.door(124,14,1,4,false,'bridge');w.dC=w.door(76,0,1,4,true,'cargo');w.dR=w.door(24,0,1,4,true,'reactor');
  w.drops=[[[-20,-5],[-20,8],[8,14],[8,-8],[-10,-13],[18,0],[-8,13]],[[30,-4],[44,8],[58,1],[66,8],[40,-9],[70,-1],[52,-12]],[[82,0],[92,-10],[88,12],[100,13],[97,-12],[82,-9]],[[132,4],[150,12]]];
  w.start={x:144,z:3,yaw:Math.PI};
  w.ready=()=>{const gone=new Set();for(const l of w.hash.values())for(const q of l)if(q.wall&&q.z0<-19.5&&q.z1>-20.5&&q.x0>125.5&&q.x1<162.5)gone.add(q);for(const q of gone)w.remove(q);
    const ship=w.ship=new Ship(w,'escort',{len:L,at:[0,10,0],keep:'aft',dense:['guns'],carve:[[-29.5,-1.5,-21.5,25,16,21.5],[22,-1.5,-19.5,78,14,19.5],[74,-1.5,-19.5,125.5,14,19.5],[122.5,-1.5,-21.5,165.5,12,19.5],[125,-60,-120,163,60,-20.5]]});
    ship.mesh.material.color.setScalar(2.4);
    [R,C,A,B].forEach((r,i)=>{r.S=shatterRoom(w,r,ship.root,i===3?5:4);ship.addRoom(r,r.S,r===B?'bow':'aft');if(r!==B)r.sh=null;});};}

// ---- things only this mission needs ----
// the emergency field that holds the air in once the bow has gone
const fieldMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:0},h:{value:V(0,0,9)}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,k;uniform vec3 h;float hx(vec2 q){q=abs(q);return max(dot(q,normalize(vec2(1.,1.732))),q.x);}
  void main(){vec2 s=vec2(1.,1.732),q=p*1.1,a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5,g=dot(a,a)<dot(b,b)?a:b;float e=smoothstep(.41,.5,hx(g));vec2 id=q-g;float n=fract(sin(dot(id,vec2(12.9,78.2)))*43758.);float d=length(p-h.xy),w=h.z;
  float r=smoothstep(1.6,0.,abs(d-w*16.))*exp(-w*2.5)*3.;float v=.05+.05*sin(t*1.7+n*6.28)+.12*smoothstep(4.5,6.5,abs(p.y))+.12*smoothstep(15.,18.,abs(p.x));gl_FragColor=vec4(vec3(.25,.7,1.)*(e*(v*2.2+r)+v*.25+r*.35)*k,1.);}`});
// the beam from the eye: a hot line inside a wide one
const beamMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:0}},vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=-normalize(m.xyz);n=normalize(normalMatrix*vec3(normal.x,0.,normal.z));gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec2 q;varying vec3 n,e;uniform float t,k;void main(){float f=abs(dot(normalize(n),normalize(e)));float w=.75+.25*sin(q.y*190.-t*46.+sin(q.x*12.566+t*9.));vec3 c=vec3(.55,.12,1.)*pow(f,1.5)*1.7*w+vec3(1.6,1.1,1.9)*pow(f,7.)*2.4;gl_FragColor=vec4(c*k*smoothstep(1.,.86,q.y),1.);}`});
const shutter=()=>{const g=new Geo(.4);for(let i=0;i<4;i++){g.box(-3.6+i*2.4,0,0,2.3,9,.5,i%2?0x565b5e:0x4c5154,MT,{b:.12});g.box(-3.6+i*2.4,0,.3,.3,8.4,.14,0x2a2c2e,DK,{b:.03});}for(const y of[-3.6,3.6])g.box(0,y,.34,9.4,.7,.16,0xb08a20,MT,{b:.03});for(let i=0;i<5;i++)g.box(-3.8+i*1.9,3.6,.44,.7,.5,.04,0x181614,DK,{rz:.5});g.box(0,-3.6,.45,3,.14,.06,0xff5020,GL(3));return g;};
const rim=()=>{const g=new Geo(.5);for(let i=0;i<13;i++){const a=i*TAU/13+rnd(-.1,.1),r=3.9+rnd(-.5,.7);g.box(Math.sin(a)*r,Math.cos(a)*r,.5,rnd(1.3,2.3),rnd(1.6,3),.16,pick([0x5c5f60,0x4a4d4f,0x6a6250]),[.6,.45,0],{rz:-a,rx:rnd(-.9,-.3),b:.03,t:[rnd(.1,.6),1]});}for(let i=0;i<5;i++){const a=rnd(TAU);g.cyl(Math.sin(a)*3.7,Math.cos(a)*3.7,.9,.09,.09,rnd(1.5,3),0xa8652a,CH,{rx:HP+rnd(-.5,.5),ry:rnd(-.5,.5),s:7});}return g;};
const button=()=>new Geo(.6).box(0,.55,0,1.3,1.1,1.1,0x343b43,MT,{b:.1}).box(0,1.18,0,1.5,.2,1.3,0xb08a20,MT,{b:.05}).cyl(0,1.38,0,.45,.45,.3,0xff3018,GL(3),{s:20}).ring(0,1.3,0,.58,.08,0x9aa0a4,CH,{rx:HP,s:22});

function script(G){
  const W=G.world,S={ph:'calm',stage:0,t:0,sp:0,hull:1,made:0},Q=[],later=(t,f)=>Q.push({t,f}),p=()=>G.player,sc=()=>G.space,ship=()=>W.ship,[R,C,A,B]=W.areas,K=new Kraken(G),u=V(),v=V(),H={},T=[];
  const near=()=>G.enemies.filter(e=>e.alive&&!e.craft).length,foes=G.op.foes||1,hard={easy:.7,normal:1,hard:1.25}[G.opt.diff]||1;
  K.eye.hp=K.eye.max*=.72*(G.op.bossHp||1);K.eye.mark.max=K.eye.max;K.carry=0;K.wave.fill(1);K.shown=false;K.place(WIN,[0,0,1]);
  const save=()=>{G.stats.krak={hull:S.hull,arms:G.stats.arms||0};},go=ph=>{S.ph=ph;S.t=0;S.f={};S.sp=0;S.made=0;},once=(k,f)=>{if(!S.f[k]){S.f[k]=1;f();}};S.f={};
  const quake=(k,x,y,z,r)=>{G.shake(k);G.sound('boom',null,k*1.3);if(r)G.fx.blast(x,y,z,r);};
  const wound=n=>{if(/end|heart|won|dead/.test(S.ph))return;const was=S.hull;S.hull=clamp(S.hull-(n>0?n*hard:n),0,1);for(const[k,t]of[[.6,'The hull is buckling'],[.3,'The ship cannot take much more']])if(was>k&&S.hull<=k){G.say(t);G.sound('hullGroan');G.shake(.6);}};
  const spawnIn=(i,k,o={})=>{const q=W.drops[i].filter(([x,z])=>Math.hypot(x-p().x,z-p().z)>6),[x,z]=pick(q.length?q:W.drops[i]);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{drop:8+rnd(2),...o});};
  // ---- camera moves ----
  const cin=(dur,f,done)=>{document.body.classList.add('cin');let t=0;G.slowOn=false;G.cin=(c,rdt)=>{t+=rdt;f(c,Math.min(1,t/dur),t);if(t>dur){uncin();done?.();}};},uncin=()=>{G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);};
  const face=(x,y,z)=>{const q=p();q.yaw=Math.atan2(x-q.x,z-q.z);q.pitch=clamp(Math.atan2(y-q.y-1.5,Math.hypot(x-q.x,z-q.z)),-1.2,1.1);};
  // ---- the body swims from place to place ----
  let sw=null;const base=V(...WIN),dirn=V(0,0,1),swim=(to,f,d)=>{sw={a:base.clone(),b:V(...to),fa:dirn.clone(),fb:V(...f).normalize(),t:0,d};},put=(to,f)=>{sw=null;base.set(...to);dirn.set(...f).normalize();};
  // ---- holes ----
  const hm=[],holeG=rim(),shutG=shutter();let holeB=null,shutB=null;
  const ori=(m,at,n)=>{m.position.set(...at);m.quaternion.setFromUnitVectors(V(0,0,1),V(...n));};
  const hole=(r,at,n,quiet)=>{r.sh=r.S;const d=V(...at),N=V(...n);if(!n[1]||n[1]<0)for(const b of r.S.b){if(b.free)continue;const l=b.c.distanceTo(d);if(l<4.6){if(quiet){b.sc=0;r.S.write(b);r.S.free(b,0,0,0,0).l=0;}else{const k=rnd(9,22);r.S.free(b,N.x*k+rnd(-5,5),N.y*k+rnd(0,7),N.z*k+rnd(-5,5),4,{g:16,floor:.35,l:rnd(6,11),heat:1.2});}}else if(l<9){b.heat=.8;r.S.write(b);}}
    const m=new THREE.Mesh(holeB||=holeG.build(),W.mProp);ori(m,at,n);W.scene.add(m);hm.push(m);if(n[1]>0){const k=new THREE.Mesh(new THREE.CircleGeometry(3.9,22),new THREE.MeshBasicMaterial({color:0x020103}));ori(k,[at[0],.03,at[2]],n);W.scene.add(k);m.userData.k=k;G.fx.decal(at[0],.02,at[2],0,1,0,7,1);}
    if(quiet)return m;const X=at[0]+n[0]*2,Y=Math.max(.5,at[1]+n[1]*2),Z=at[2]+n[2]*2;G.sound('krakArm',null,1.4);quake(1,X,Y,Z,7);G.freeze(.12,1);G.slowT=.55;G.chaos=.6;G.fx.sparks(X,Y,Z,...n,90,[1,.7,.35],24);for(let i=0;i<46;i++)W.chunk(X+rnd(-2,2),Y+rnd(-1,2),Z+rnd(-2,2),n[0]*rnd(4,20)+rnd(-6,6),n[1]*rnd(4,14)+rnd(1,7),n[2]*rnd(4,20)+rnd(-6,6),rnd(.15,.8),pick([0x5c5f60,0x3a3c3e,0x6a6250]),i%2);
    for(const e of G.enemies)if(e.alive&&!e.craft&&Math.hypot(e.x-X,e.z-Z)<5)e.hurt(300,n[0]*30,12,n[2]*30);for(const q of[...W.props])if(q.alive&&!q.armor&&q.t!=='key'&&Math.hypot(q.x-X,q.z-Z)<5)W.hurt(q,300,n[0]*14,5,n[2]*14);
    const q=p(),l=Math.hypot(q.x-X,q.z-Z);if(l<11&&q.alive){q.vx+=(q.x-X)/l*9;q.vz+=(q.z-Z)/l*9;q.vy=Math.max(q.vy,3);}wound(.03);return m;};
  // an emergency shutter slams over the hole once the arm is out of it
  const seal=(at,n,t=3.4)=>{later(t,()=>{const m=new THREE.Mesh(shutB||=shutG.build(),W.mProp);ori(m,[at[0]+n[0]*.5,at[1]+n[1]*.25,at[2]+n[2]*.5],n);W.scene.add(m);hm.push(m);let k=0;const f=dt=>{k=Math.min(1,k+dt*4.5);m.scale.set(1,Math.max(.02,k*k),1);if(k>=1){W.anim.splice(W.anim.indexOf(f),1);G.sound('slam',null,.8);G.shake(.35);G.fx.sparks(at[0]+n[0],Math.max(.3,at[1]),at[2]+n[2],...n,30,[1,.8,.4],9);}};W.anim.push(f);});};
  const armIn=(r,name,at,n,o={})=>{hole(r,at,n);const a=K.arm({name,root:[at[0]-n[0]*1.5,at[1]-n[1]*1.5,at[2]-n[2]*1.5],dir:n,room:r,...o,dead:x=>{seal(at,n);wound(-.04);const h=p();h.hp=Math.min(h.max,h.hp+20);o.dead?.(x);}});return a;};
  // ---- the field over the torn end of the gun deck ----
  const fm=fieldMat(),field=new THREE.Mesh(new THREE.PlaneGeometry(36,13),fm);field.rotation.y=-HP;field.position.set(124,6.5,0);field.visible=false;field.renderOrder=6;W.scene.add(field);(W.off||=[]).push(()=>{fm.dispose();bm.dispose();});
  const ripple=(x,y)=>fm.uniforms.h.value.set(x,y,0);
  const bm=beamMat(),beam=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,20,1,true).translate(0,.5,0).rotateX(HP),bm);beam.visible=false;beam.frustumCulled=false;beam.renderOrder=7;W.scene.add(beam);
  const tearEnd=quiet=>{A.sh=A.S;for(const b of A.S.b)if(Math.abs(b.c.x-X1)<2||Math.abs(b.c.x-X1)<4&&Math.random()<.3){if(quiet){b.sc=0;A.S.write(b);A.S.free(b,0,0,0,0).l=0;}else A.S.free(b,rnd(9,34),(b.c.y-5)*rnd(.2,1),b.c.z*rnd(.1,.6),1.1,{heat:1.3});}else if(Math.abs(b.c.x-X1)<7){b.heat=.9;A.S.write(b);}
    const g=new Set();for(const l of W.hash.values())for(const c of l)if((c.wall||c.door===W.dA)&&Math.abs((c.x0+c.x1)/2-X1)<.6&&c.x1-c.x0<1)g.add(c);for(const c of g)W.remove(c);W.dA.gone=true;for(const m of W.dA.m)m.position.y=-500;W.dA.lm.visible=false;W.doors.splice(W.doors.indexOf(W.dA),1);W.grid.set(W.edgeL,2.2);};
  const bowOff=quiet=>{const b=ship().snap('guns',{keep:'aft',quiet,thrust:[11,7,7]});tearEnd(quiet);if(quiet){b.p.x+=170;b.p.y+=120;b.p.z+=150;b.v.set(2,1,2);b.w.set(.01,.02,.03);}S.bow=b;field.visible=true;S.fk=quiet?1:0;};
  // ---- text on the green screen ----
  const ICON={'Get off the bridge':'escape','Fire the main guns':'go','Kill the eye':'kill','Get outside':'go'};
  const goal=(text,sub='',at=null,prog,hot)=>{const O=G.orders;if(!text){if(O.cur)O.clear();return;}if(O.cur?.text!==text){const g=O.meter;O.give({text,icon:ICON[text]||(hot?'warn':'break'),urgent:!!hot});O.meter=g;}const c=O.cur;G.marks=at?[].concat(Array.isArray(at)?at:[at]):[];c.at=G.marks.length?G.marks:null;let m=null,d=1e9;for(const k of G.marks){const l=Math.hypot(k.x-p().x,k.y-p().y,k.z-p().z);if(l<d){d=l;m=k;}}c.label=m?m.n+(m.max?' '+Math.ceil(m.hp/m.max*100)+'%':''):undefined;if(c.count!==sub||Math.abs((c.progress??-1)-(prog??-1))>.01){c.count=sub;c.progress=prog;O.dirty=true;}};
  const pt=(n,x,y,z)=>({n,x,y,z,up:0});
  // ---- the eye's beam ----
  const bd=V(1,0,0);let bt=0,bo=0,bcd=4,bhit=0;
  const beaming=dt=>{const q=p(),e=K.eye,F=K.pos;bcd-=dt;if(bt<=0){K.pw=damp(K.pw,0,4,dt);beam.visible=false;if(bcd<0&&q.alive&&!G.cin&&S.ph==='arms'&&S.stun<=0&&K.live(a=>a.wound).length||bcd<0&&S.ph==='eye'&&e.lidA>.8&&q.alive&&!G.cin){bt=4.3;bo=0;bd.set(q.x-F.x,q.y+1-F.y,q.z-F.z).normalize();G.sound('krakEye',null,.9);e.lid=1;}return;}
    bt-=dt;const a=4.3-bt,ch=a<1.5;u.set(q.x-F.x,q.y+1-F.y,q.z-F.z).normalize();bd.lerp(u,1-Math.exp(-dt*(ch?3:.8))).normalize();K.stare=v.copy(F).addScaledVector(bd,200).clone();K.slow=14;K.wantPup=ch?.34:.13;K.pw=damp(K.pw,ch?a/1.5:1,8,dt);e.heat=ch?a/1.5:1;
    H.t=420;H.c=null;ship().ray(F.x+bd.x*16,F.y+bd.y*16,F.z+bd.z*16,bd.x,bd.y,bd.z,H);const len=H.t;beam.visible=true;beam.position.copy(F).addScaledVector(bd,13);beam.lookAt(v.copy(F).addScaledVector(bd,300));const r=ch?.12+.1*Math.sin(a*60):lerp(.4,3.4,smooth(1.5,1.75,a))*smooth(4.3,4,a)*(1+.08*Math.sin(a*50));beam.scale.set(r,r,len+3);bm.uniforms.k.value=ch?.5:1;bm.uniforms.t.value=a;
    if(!ch){if(!bo){bo=1;G.sound('reactorLoop',null,.8);G.sound('finalBlast',null,.35);G.shake(.6);}G.shake(dt*1.2);u.set(q.x,q.y+1,q.z).sub(F);const d=u.dot(bd),off=u.addScaledVector(bd,-d).length();bhit-=dt;if(d>0&&d<len+4&&off<r+1.3&&bhit<=0&&!(sc().bt>0)){bhit=.22;q.hurt(5,F.x,F.z);}
      if(H.c&&(S.bn=(S.bn||0)-dt)<0){S.bn=.16;const x=F.x+bd.x*(len+16),y=F.y+bd.y*(len+16),z=F.z+bd.z*(len+16);sc().blast(x,y,z,rnd(5,9),{safe:1});ship().punch(x,y,z,8,22);wound(.004);}
      for(const k of G.enemies)if(k.alive&&k.void&&!k.craft){u.set(k.x,k.cy,k.z).sub(F);const d=u.dot(bd);if(d>0&&d<len&&u.addScaledVector(bd,-d).length()<r+1)k.hurt(400,bd.x*40,0,bd.z*40);}}
    if(bt<=0){K.stare=null;K.slow=0;K.wantPup=undefined;e.heat=S.ph==='eye'?.5:.15;if(S.ph==='arms')e.lid=.35;bcd=rnd(6,8.5)/G.diff.agg;}};
  // a ring of force out of the eye, flying outside
  const rings=[];const pulse=()=>{G.sound('krakRoar',null,1.3);G.sound('shock',null,1.4);G.shake(1);sc().flash=.3;rings.push({r:16,at:K.pos.clone(),hit:0});for(let i=0;i<3;i++)G.fx.add(P.RING,K.pos.x,K.pos.y,K.pos.z,0,0,0,1.3+i*.25,20,200-i*30,3,1,6,.8);};
  const ringing=dt=>{for(let i=rings.length-1;i>=0;i--){const g=rings[i],q=p();g.r+=dt*85;const d=Math.hypot(q.x-g.at.x,q.y-g.at.y,q.z-g.at.z);if(!g.hit&&g.r>d){g.hit=1;const f=clamp(1.3-d/190,.15,1);q.vx+=(q.x-g.at.x)/d*52*f;q.vy+=(q.y-g.at.y)/d*52*f;q.vz+=(q.z-g.at.z)/d*52*f;if(!(sc().bt>0))q.hurt(13*f,g.at.x,g.at.z);G.shake(.5);}if(g.r>260)rings.splice(i,1);}};
  const air=(n,k)=>{const q=p();for(let i=0;i<n;i++){const a=rnd(TAU);sc().spawn(pick(k),q.x+Math.cos(a)*rnd(26,44),q.y+rnd(-14,22),q.z+Math.sin(a)*rnd(26,44));}};
  // ---- panes of the great window ----
  const glass=W.mGlass.clone();glass.opacity=.05;glass.envMapIntensity=.2;
  const panes=()=>{const g=()=>new Geo(1).box(0,0,0,3.9,8.9,.08,0xffffff,[0,.1,0],{b:.01});for(let i=0;i<9;i++)T.push(new Target(G,{kind:'pane',raw:1,n:'Window',at:[128+i*4,5.1,-20],h:[2,4.5,.12],hp:60,glass:1,geo:g(),mat:glass,pts:45000}));};
  const BT=[];const buttons=()=>{for(const z of GZ){const m=new THREE.Mesh(button().build(),W.mProp);m.position.set(103.6,0,z);m.castShadow=true;W.scene.add(m);BT.push({z,m,used:false,c:W.solid(103,0,z-.6,104.2,1.1,z+.6,{})});}};
  // ---- a main gun goes off ----
  const fire=g=>{g.used=true;const n=BT.filter(b=>b.used).length,z=g.z;G.sound('tele',null,1.5);G.sound('coreOpen');g.m.position.y=-.35;for(let i=0;i<5;i++)later(i*.14,()=>{G.fx.add(P.GLOW,124,4.2,z,0,0,0,.16,.5+i*.5,3,2+i*2,5+i*2,9);G.fx.light(122,4.5,z,0x50b0ff,70+i*50,.2,22);});
    later(.75,()=>{const a=V(125,4.2,z),b=K.pos.clone().addScaledVector(K.face,13);b.y+=rnd(-4,4);b.z+=(z+4)*.4;const d=b.clone().sub(a);ripple(z,-2.3);G.freeze(.1,1);G.slowT=.9;G.shake(1);G.kick=1;G.sound('finalBlast',null,.7);G.sound('rail',null,1.6);for(let i=0;i<9;i++)G.fx.streak(a.x+d.x/2,a.y+d.y/2,a.z+d.z/2,d.x,d.y,d.z,.9-i*.09,2+i,5+i,9,.9);later(.02,()=>{for(let i=0;i<9;i++)G.fx.streak(a.x+d.x/2,a.y+d.y/2,a.z+d.z/2,d.x,d.y,d.z,.5-i*.05,2,5,9,.8);});
      G.fx.burst(125,4.2,z,5,[.3,.7,1],.6);G.fx.light(120,5,z,0x80d0ff,400,.5,40);G.fx.smoke(112,2,z,14,2.4,.5);G.fx.burst(b.x,b.y,b.z,26,[.5,.7,1],1);G.fx.burst(b.x,b.y,b.z,17,undefined,1);K.eye.r.flash=3;K.eye.hp=K.eye.max*(1-n*.05);for(let i=0;i<5;i++)later(.1+i*.12,()=>G.fx.burst(b.x+rnd(-14,14),b.y+rnd(-14,14),b.z+rnd(-14,14),rnd(7,15),undefined,.7));
      for(const e of G.enemies)if(e.alive&&!e.craft&&e.x>98&&Math.abs(e.z-z)<6)e.hurt(500,-40,10,0);G.sound('krakRoar',null,1.5);K.eye.lid=0;later(1,()=>{if(S.ph==='fire')K.eye.lid=1;});base.x+=5;K.tally.aG=.33-n*.11;G.say(['','Direct hit','Again','It is letting go'][n]);});};
  // ---- the crush: a ring of force across the reactor floor ----
  const waves=[];const crush=()=>{if(S.ph!=='core'||!p().alive)return;G.sound('krakCrush',null,1.3);G.shake(.8);wound(.022);waves.push({r:3.5,hit:0});G.fx.light(-2,5,0,0xff5020,220,.5,34);G.fx.sparks(-2,6,0,0,0,0,50,[.6,.9,1],16);for(let i=0;i<8;i++){const a=rnd(TAU),l=rnd(8,16);G.fx.bolt(-2,rnd(3,10),0,-2+Math.cos(a)*l,rnd(0,9),Math.sin(a)*l);}};
  const waving=dt=>{const q=p();for(let i=waves.length-1;i>=0;i--){const g=waves[i];g.r+=dt*13;for(let k=0;k<3;k++)G.fx.add(P.RING,-2,.12+k*.22,0,0,0,0,.05,g.r-k*.15,g.r-k*.15,3.5,1.4,.4,.8);for(let k=0;k<3;k++){const a=rnd(TAU);G.fx.add(P.FIRE,-2+Math.cos(a)*g.r,.3,Math.sin(a)*g.r,0,1.5,0,.35,.5,1.1,2.4,2.4,2.4,.8);}const d=Math.hypot(q.x+2,q.z);if(!g.hit&&Math.abs(d-g.r)<.9){if(q.y<.7&&!q.dive){g.hit=1;q.hurt(15,-2,0);q.vx+=(q.x+2)/d*9;q.vz+=q.z/d*9;q.vy=4;}}if(g.r>27)waves.splice(i,1);}};
  const coil=(s,r,y1,turns)=>{const L=[[-2+s*13,18,s*9],[-2+s*10,12.6,s*7]];for(let i=0;i<=26;i++){const k=i/26,a=s*.6+k*turns*TAU*s;L.push([-2+Math.cos(a)*r*(s>0?1:-1)*1,lerp(11.6,y1,k),Math.sin(a)*r]);}return L;};
  const coreArms=()=>{for(const[s,r,n]of[[1,4.2,'Upper arm'],[-1,6.9,'Outer arm']]){const path=coil(s,r,s>0?4.2:2.6,s>0?1.7:1.35);K.arm({name:n,path,hint:q=>V(-2-q.x,0,-q.z).normalize(),r0:1.45,r1:.8,jointAt:s>0?22:27,grow:2.6,beat:s>0?5.5:7,hp:850,plate:430,span:24,sway:.14,crush,dead:()=>{wound(-.05);K.tally.aC=K.live(a=>a.wound).length*.5;const at=[path[1][0],15,path[1][2]];seal([at[0],14.8,at[2]],[0,-1,0],2.5);}});}};
  // the four arms round the hull. Their lines are worked out while loading, and the plating under them bends (Ship.grip)
  const X=[[1,1.15,'Arm one'],[4,.95,'Arm two'],[7,1.05,'Arm three'],[10,.9,'Arm four']];K.place(FRONT,[-1,0,0]);const PATH=X.map(([i,turns],n)=>K.wrap(ship(),i,{x0:112,x1:-150+n*36,turns:n%2?-turns:turns,r:5.5})),DENT=PATH.map(L=>L.filter(q=>q[0]<=112).map(q=>V(...q)));let bend=0;ship().gripPrep?.(DENT.map(L=>[L,4]));K.place(WIN,[0,0,1]);
  const wraps=()=>{X.forEach(([i,turns,name],n)=>{const path=PATH[n];let s=0,j=0;const c=new THREE.CatmullRomCurve3(path.map(q=>V(...q)),false,'centripetal'),Lq=c.getPoints(260);for(let k=1;k<Lq.length;k++){s+=Lq[k].distanceTo(Lq[k-1]);if(!j&&Lq[k].x<158+n*5)j=s;}
      K.wave[i]=0;const a=K.arm({name,path,hint:q=>V(0,-4-q.y,-q.z).normalize(),r0:4.6,r1:2.3,jointAt:j,air:true,span:60,rad:5,axis:V(0,-4,0),beat:6+n,grow:.01,hp:1500,plate:900,sway:.3,base:o=>K.socket(i,o),crush:()=>{wound(.012);if(Math.random()<.6){const q=a.pt[clamp(a.N*.55+rnd(-9,9)|0,0,a.N-1)];sc().blast(q.x,q.y,q.z,rnd(6,11),{safe:1});ship().punch(q.x,q.y,q.z,10,12);}G.sound('krakCrush',null,.6);},dead:()=>{wound(-.04);armOff(i);}});});};
  // nothing to pick up out there, so the ship's gunners throw the player magazines
  const resupply=(k,say)=>{const q=p();GUNS.forEach((g,j)=>{if(q.own[j])q.ammo[j].r=Math.min(g.max,q.ammo[j].r+Math.ceil(g.res*k));});if(say){G.say('Magazines from the gun crew');G.sound('pickup');}};
  const feed=dt=>{S.fd2=(S.fd2??10)-dt;if(S.fd2<0){S.fd2=10;resupply(.14);}if((S.dry=(S.dry||0)-dt)<0&&p().own.every((o,i)=>!o||p().ammo[i].m+p().ammo[i].r<GUNS[i].mag*.5)){S.dry=8;resupply(.6,1);}};
  const armOff=()=>{resupply(.35);const n=K.live(a=>a.wound).length;K.tally.aO=n/4;G.say(['It has let go','One arm left','Two arms left','Three arms left'][n]);S.stun=3;const h=p();h.hp=Math.min(h.max,h.hp+25);bt=Math.min(bt,.01);K.eye.lid=0;later(2.5,()=>{if(S.ph==='arms')K.eye.lid=.35;});
    if(n===2)later(1.8,()=>{G.sound('wingTear');G.say('It tore the left side off');ship().breakOff('podL');G.shake(1);G.slowT=.8;wound(.06);});if(n)air(Math.round(2*foes),['trooper','hunter','wasp']);};
  // ---- getting pulled out of the ship ----
  const drag=()=>{go('drag');G.sound('bowTear');G.sound('airRush',null,1.5);G.say('The field is down');field.visible=false;for(const d of[W.dR,W.dC]){d.locked=false;d.hold=true;}S.dx=p().x;S.dz=p().z;S.dv=3;const q=p();q.dive=null;q.held=null;document.body.classList.add('cin');G.slowOn=false;
    put(FRONT,[-1,0,0]);K.shown=true;K.eye.lid=1;K.eye.heat=.4;K.reach=1;for(const r of[R,C,A])r.grav=false;for(const e of G.enemies)if(e.alive&&!e.craft)sc().swept(e,rnd(12,26),rnd(1,4),0);
    G.cin=(c,rdt)=>{const k=smooth(0,1.2,S.t),x=q.x-lerp(2.5,7.5,k);c.position.set(x,clamp(q.y+2.2+Math.sin(S.t*23)*.05,1.2,9),clamp(q.z*.8+Math.sin(S.t*2)*.6,...[24,76].some(g=>Math.abs(x-g)<4)?[-1.2,1.2]:[-15,15]));c.lookAt(q.x+14,q.y+1.2+Math.sin(S.t*17)*.15,q.z*.6);c.fov=lerp(62,86,k);};};
  // ---- the end of it ----
  const die=()=>{go('end');K.loose.length=0;K.reach=-.5;K.heart.visible=true;G.marks=[];goal('');G.boss=null;rings.length=0;bt=0;beam.visible=false;sc().on=true;for(const e of G.enemies)if(e.alive&&!e.craft)later(rnd(.2,2),()=>e.alive&&G.kill(e,0,0,0,'hack'));G.sound('krakDie',null,1.6);G.sound('musLose',null,0);const q=p(),F=K.pos.clone(),f=K.face.clone(),side=V(-f.z,0,f.x);q.inv=99;
    document.body.classList.add('cin');G.slowOn=false;G.slowT=1;q.x=F.x+f.x*70+side.x*20;q.y=F.y+14;q.z=F.z+f.z*70+side.z*20;q.vx=q.vy=q.vz=0;S.out=f.clone().multiplyScalar(16).add(side.clone().multiplyScalar(9));
    G.cin=(c,rdt)=>{const k=S.t,a=smooth(0,7,k);c.position.set(q.x+f.x*(7+a*3)+side.x*6,q.y+3.6+a*1.5,q.z+f.z*(7+a*3)+side.z*6);c.lookAt(F.x-f.x*70*a,F.y+4-a*3,F.z-f.z*70*a);c.fov=64-a*8;q.yaw=Math.atan2(f.x,f.z)+.3;};
    for(let i=0;i<22;i++)later(.2+i*.155,()=>{const l=rnd(0,170),a=rnd(TAU),r=rnd(20,44);v.set(Math.sin(a)*r,Math.cos(a)*r,-l).applyMatrix4(K.g.matrixWorld);sc().blast(v.x,v.y,v.z,rnd(12,30),{safe:1});});
    later(3.7,()=>{v.set(0,0,-60).applyMatrix4(K.g.matrixWorld);sc().flash=1;G.slowT=1.8;G.shake(1);G.sound('finalBlast');sc().blast(v.x,v.y,v.z,150,{safe:1});sc().blast(F.x,F.y,F.z,80,{safe:1});K.burst();W.damage+=9e6;for(let i=0;i<5;i++)G.fx.add(P.RING,v.x,v.y,v.z,0,0,0,2.4+i*.3,30,420-i*40,4,1.6,7-i,.8);later(.5,()=>{v.set(0,0,-130).applyMatrix4(K.g.matrixWorld);sc().blast(v.x,v.y,v.z,90,{safe:1});});});};
  const lose=()=>{go('dead');G.say('The ship is lost');G.marks=[];sc().flash=1;G.sound('shipSnap');quake(1,p().x,1,p().z,9);ship().snap('reactor',{keep:'aft'});later(1.1,()=>{const q=p();sc().flash=1;q.inv=0;q.mod.god=false;q.hp=.01;q.hurt(999,q.x+1,q.z);});};
  // guns found so far, for a retry
  const arm=cp=>{const q=p();for(const i of[[],[2],[2,4],[2,4,5,1],[2,4,5,1,3,7]][Math.min(cp,4)])q.give(i);};
  const open2=()=>{go('guns');if(!p().own[2])G.pickup('gun',101,13,2);G.pickup('hp',79,-16);G.pickup('hp',108,15.5);G.pickup('ammo',86,13);S.stage=1;S.sp=1;G.calm=false;G.alarm=true;K.shown=true;put([204,4,0],[-1,0,0]);K.eye.lid=1;K.reach=1;};

  return{S,T,K,start(cp=0){S.stage=cp;G.calm=!cp;G.boss=K.boss;K.boss.alive=false;G.ui.bossScan('kraken',Object.values(K.boss.parts)); /* now, not in the middle of the action */const sv=G.stats.krak;if(cp&&sv){S.hull=Math.max(.6,sv.hull);}buttons();arm(cp);const q=p();
      if(!cp){panes();G.pickup('gun',139,-3,2);G.orders.give({text:'Wait for repairs',sub:'Forty minutes, they said',icon:'time',quiet:true});}
      else{G.orders.gauge('Your ship',()=>S.hull);K.boss.alive=true;bowOff(true);ship().lose(B);
        if(cp===1){q.x=84;q.z=3;q.yaw=HP;open2();}
        if(cp>=2){K.tally.aG=0;W.dC.locked=false;}if(cp===2){q.x=80;q.z=0;q.yaw=-HP;go('toHold');}
        if(cp>=3){K.tally.aH=0;W.dR.locked=false;}if(cp===3){q.x=30;q.z=0;q.yaw=-HP;go('toCore');}
        if(cp>=4){K.tally.aC=0;q.x=139;q.y=6;q.z=0;q.yaw=HP;q.pitch=0;field.visible=false;outside(cp);}}},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const q=p(),n=near(),ph=S.ph,fx=G.fx;S.sp-=dt;S.stun=Math.max(0,(S.stun||0)-dt);
      if(sw){sw.t+=dt;const k=smooth(0,sw.d,sw.t);base.lerpVectors(sw.a,sw.b,k);if(sw.mid)base.addScaledVector(sw.mid,Math.sin(k*Math.PI));dirn.lerpVectors(sw.fa,sw.fb,k).normalize();if(sw.t>=sw.d)sw=null;}
      const jig=(S.stun>0||/end|heart/.test(ph))?1:0;u.copy(base);u.x+=Math.sin(G.time*.7)*1.2+jig*Math.sin(G.time*31);u.y+=Math.sin(G.time*.9)*2+jig*Math.cos(G.time*27);u.z+=Math.cos(G.time*.6)*1.4;v.copy(dirn);v.y+=Math.sin(G.time*.5)*.03;K.place(u,v);K.update(dt);
      fm.uniforms.t.value=G.time;fm.uniforms.h.value.z+=dt;S.fk=Math.min(1,(S.fk||0)+dt*1.5);fm.uniforms.k.value=S.fk*(.85+.15*Math.sin(G.time*13)*Math.sin(G.time*3.1));
      if(S.ph!=='dead'&&S.hull<=0&&S.stage>0)return lose();
      // the fights stay in their own room: an arm can shove hard enough to push someone through a wall
      const box=q.alive&&!sc().suck&&{guns:A,fire:A,hold:C,core:R}[S.ph];if(box){q.x=clamp(q.x,box.x+.6,box.x+box.w-.6);q.z=clamp(q.z,box.z+.6,box.z+box.d-.6);q.y=clamp(q.y,0,box.h-2);if(sc().on)sc().land();
        // never leave someone facing an arm with empty guns
        if((S.am=(S.am||4)-dt)<0){S.am=9;if(!G.pick.some(k=>k.t==='ammo'&&!k.small)&&q.own.reduce((n,o,i)=>n+(o&&i!==6?q.ammo[i].r/GUNS[i].res:0),0)<.8){const[x,z]=pick(W.drops[W.areas.indexOf(box)]);G.pickup('ammo',x,z);}}}
      if(q.alive&&!sc().on&&q.x>76){if(S.bow)q.x=Math.min(q.x,122.8);else if(q.x>124.5)q.z=Math.max(q.z,-18.9);}
      if(K.shown&&S.ph!=='end'&&Math.random()<dt*9)fx.light(/calm|dark|stare|flee/.test(ph)?144:118,6,/calm|dark|stare|flee/.test(ph)?-16:0,K.eye.heat>.5?0xff5030:0x9a4cff,30+60*K.eye.lidA,.22,26);
      // ---- bridge ----
      if(ph==='calm'){goal('Wait for repairs','Forty minutes, they said');if(Math.random()<dt*2.4)fx.sparks(151,9.5,6,0,-1,0,10,[1,.8,.5],5);
        if(S.t>6)once('a',()=>G.say('Something is out there'));if(S.t>7.2||T.filter(t=>t.alive).length<8){go('dark');K.shown=true;K.reach=0;put([330,5,-62],[0,0,1]);swim(WIN,[0,0,1],3.6);G.sound('hullGroan',null,1.2);}}
      else if(ph==='dark'){goal('Wait for repairs','The stars are going out');if(S.t>1)once('l',()=>{B.dim.forEach((l,i)=>later(i*.35,()=>{W.grid.set(l,.12);G.sound('spark',{x:l.x,z:l.z},1);fx.sparks(l.x,7.4,l.z,0,-1,0,16);}));G.sound('musStop');});G.shake(dt*.35);
        if(S.t>4.3){go('stare');G.sound('krakEye',null,1.6);W.grid.set(W.vio,3.2);K.eye.lid=1;K.wantPup=.52;const s=V(q.x,q.y+1.6,Math.max(q.z,-6));q.x=clamp(q.x,134,154);face(144,5,-43);
          cin(4.6,(c,k,t)=>{c.position.set(lerp(q.x+4.5,q.x+1.6,k),lerp(4.4,2.4,k),lerp(Math.min(15,q.z+11),q.z+5.2,smooth(0,1,k)));c.lookAt(lerp(q.x,144,.7),lerp(4,5,k),-43);c.fov=lerp(74,58,k);},()=>face(144,5,-43));}}
      else if(ph==='stare'){goal('');if(S.t>2.1)once('p',()=>{K.wantPup=.16;G.sound('krakRoar',null,1.2);G.shake(.7);});
        if(S.t>4.4){go('flee');K.wantPup=undefined;K.boss.alive=true;G.calm=false;G.alarm=true;G.sound('alarm');G.sound('krakWrap',null,1.4);G.orders.gauge('Your ship',()=>S.hull);S.left=30;
          for(const t of[...T])later(rnd(0,.25),()=>t.kill(0,0,16));G.freeze(.12,1);G.slowT=.8;quake(1,144,4,-18,7);const a=K.arm({name:'The Kraken',root:[144,5,-27],dir:[0,0,1],room:B,ext:11,r0:2.3,r1:1.15,far:3.6,jointAt:9.5,hp:3200,plate:1700,tough:1,cd:.8,reach:24});S.a0=a;wound(.05);for(let i=0;i<60;i++)W.chunk(rnd(128,160),rnd(1,9),-19,rnd(-3,3),rnd(0,5),rnd(8,26),rnd(.1,.4),0xbfefff,2);}}
      else if(ph==='flee'){S.left-=dt;goal('Get off the bridge',`The bow is tearing off: ${Math.max(0,Math.ceil(S.left))} s`,pt('Gun deck',124,1.4,14),clamp(S.left/30,0,1),1);if((S.al=(S.al||0)-dt)<0){S.al=1.7;G.sound('alarm');}
        for(let i=0;i<2;i++)fx.add(P.SMOKE,rnd(128,160),rnd(1,8),rnd(-12,10),rnd(-3,3),rnd(-1,1),-rnd(18,32),.8,.5,1.8,.5,.52,.55,.22);if((S.n=(S.n||0)-dt)<0){S.n=rnd(.35,.9);const x=q.x+rnd(-9,9),z=q.z+rnd(-9,9);if(x>126&&x<162&&z>-17&&z<16)quake(.35,x,rnd(.5,7),z,rnd(2,4));}
        if(q.x<121.5&&q.alive){S.a0&&(S.a0.shy=true);S.a0?.release?.();ripped();}else if(S.left<=0&&q.alive){sc().flash=1;q.inv=0;q.mod.god=false;q.hp=.01;q.hurt(999,q.x+1,q.z);}}
      // ---- the bow goes ----
      else if(ph==='rip'){goal('The bow is going','Hold on',null,undefined,1);q.inv=.5;const b=S.bow;if(!b){if((S.n=(S.n||0)-dt)<0){S.n=.13;const a=rnd(TAU),y=Math.sin(a)*120,z=Math.cos(a)*120;H.t=130;H.c=null;ship().ray(X1+rnd(-4,4),y-10,z,0,-Math.sin(a),-Math.cos(a),H);if(H.c)sc().blast(X1,y-10-Math.sin(a)*H.t,z-Math.cos(a)*H.t,rnd(6,13),{safe:1});}
          if(S.t>1.7){ship().lose(B);bowOff();G.sound('bowTear',null,1.3);G.sound('shipSnap');sc().flash=.35;G.shake(1);G.slowT=1.1;S.b0=b0();wound(.07);}}
        else{const d=v.copy(S.bow.p).sub(S.b0);base.set(S.kp[0]+d.x,S.kp[1]+d.y,S.kp[2]+d.z);for(const a of S.grab)a.off=(a.off||V()).copy(d);}
        if(S.t>6.6){for(const a of S.grab){a.hide=true;a.cut(true);a.gone=true;}S.grab=[];K.loose.length=0;K.wave.fill(1);uncin();q.x=Math.min(q.x,110);q.yaw=HP;q.pitch=.05;G.slowT=0;open2();G.checkpoint(1);save();G.pickup('gun',98,13,4);S.cdG=1.6;}}
      // ---- gun deck ----
      else if(ph==='guns'){const a=K.live()[0];if(!S.f.g1){goal('Save your ship','Something is on the hull');if(S.t>2)once('k',()=>{G.sound('krakWrap',null,1.1);G.shake(.5);for(let i=0;i<9;i++)fx.sparks(rnd(88,100),rnd(4,8),-17,0,0,1,8);});if(S.t>3.6)once('g1',()=>{K.carry=Math.round(4*foes);K.crew=['trooper','trooper','hunter'];armIn(A,'First arm',[94,6,-18],[0,0,1],{cd:1.2,hp:560,plate:300,dead:()=>{K.tally.aG=.66;S.g2=S.t+3.5;}});});}
        else if(S.g2&&!S.f.g2){goal('Save your ship','It is not finished',null);if(S.t>S.g2)once('g2',()=>{ripple(3,1);K.eye.lid=1;G.sound('krakArm',null,1.4);G.shake(.8);K.carry=Math.round(6*foes);K.crew=['trooper','hunter','reaper'];G.say('It is reaching in');K.wave[2]=0;K.arm({name:'Second arm',root:[123,9.6,11],dir:[-1,-.12,0],room:A,ext:82,r0:2,r1:.9,far:4.4,jointAt:8,away:V(0,22,18),reach:34,cd:1,hp:620,plate:340,out:V(190,30,20),dead:()=>{K.tally.aG=.33;S.g3=S.t+2.5;K.wave[2]=.3;}});});}
        else if(S.g3){if(S.t>S.g3){go('fire');S.sp=3;K.eye.lid=1;G.say('The guns still work');}}
        else if(a){goal('Blow its arm off','Shoot the orange joint',a.mark,1-a.mark.hp/a.mark.max);if(S.sp<0&&n<5&&S.made<8*foes){S.sp=rnd(3,5);S.made++;spawnIn(2,pick(['trooper','hunter']));}}}
      else if(ph==='fire'){const l=BT.filter(b=>!b.used);goal('Fire the main guns',`${l.length} gun${l.length===1?'':'s'} loaded`,l.map(b=>pt('Fire',103.6,1.8,b.z)),1-l.length/3);S.rl=(S.rl||0)-dt;for(const b of l){if(S.rl<0&&q.alive&&Math.hypot(q.x-103.6,q.z-b.z)<2){S.rl=1.5;fire(b);}if(Math.random()<dt*6)fx.add(P.GLOW,103.6+rnd(-.4,.4),1.5,b.z+rnd(-.4,.4),0,1.4,0,.7,.1,.03,8,2,1);}
        if(S.sp<0&&n<7&&l.length){S.sp=rnd(1.6,2.8);S.made++;if(S.made<16*foes)spawnIn(2,pick(['trooper','hunter','reaper','trooper','crusher']));}
        if(!l.length)S.fd=(S.fd||0)+dt;if(S.fd>2.6){go('toHold');swim([300,-90,-40],[-.9,.4,.2],5);K.eye.lid=0;K.tally.aG=0;wound(-.08);W.dC.locked=false;G.sound('goal');G.checkpoint(2);save();G.alarm=false;}}
      // ---- hold ----
      else if(ph==='toHold'){goal('Get to the hold',S.t>1.5?'It is under the ship':'It is moving',pt('Hold',76,1.4,0));if(S.t>2)once('b',()=>{G.sound('hullGroan');G.shake(.5);});if(S.t>7)K.shown=false;if(q.x<72){go('hold');G.calm=false;G.alarm=true;W.dC.locked=true;G.pickup('hp',27,-9);G.pickup('hp',72,8);G.pickup('ammo',60,15);G.pickup('gun',50,14,5);G.pickup('gun',34,-2,1);}}
      else if(ph==='hold'){const a=K.live();if(!S.f.c1){goal('Listen','It is pulling the floor out from under you',null);if((S.n=(S.n||0)-dt)<0){S.n=.55;G.shake(.3);G.sound('slam',{x:50,z:0},.9);fx.smoke(50+rnd(-3,3),.2,rnd(-3,3),4,1.4,.3);for(let i=0;i<5;i++)W.chunk(50+rnd(-3,3),.2,rnd(-3,3),0,rnd(3,7),0,rnd(.2,.5),0x5c5f60);}
          if(S.t>2.8)once('c1',()=>{K.carry=Math.round(6*foes);K.crew=['trooper','reaper','hunter'];armIn(C,'Third arm',[50,0,0],[0,1,0],{cd:1,hp:760,plate:430,reach:24,dead:()=>{S.c2=S.t+3;K.tally.aH=.66;}});});}
        else if(S.c2&&!S.f.c2){goal('Listen','Above you now');if(S.t>S.c2)once('c2',()=>{K.carry=Math.round(5*foes);K.crew=['hunter','crusher','trooper'];armIn(C,'Fourth arm',[38,13,-7],[0,-1,0],{cd:1.2,hp:640,plate:380,reach:26,dead:()=>K.tally.aH-=.33});later(1.2,()=>armIn(C,'Fifth arm',[64,7,18],[0,0,-1],{cd:2.6,hp:640,plate:380,reach:26,dead:()=>K.tally.aH-=.33}));S.gr=5;});}
        else if(a.length){goal(a.length>1?'Blow both arms off':'Blow its arm off','Shoot the orange joint',a.map(x=>x.mark),1-a.reduce((s,x)=>s+x.mark.hp/x.mark.max,0)/a.length);if(S.f.c2&&(S.gr-=dt)<0){S.gr=17;G.hazard('grav',{x:50,z:0});}if(S.sp<0&&n<6&&S.made<14*foes){S.sp=rnd(2.6,4.6);S.made++;spawnIn(1,pick(['trooper','hunter','reaper','trooper','grinder']));}}
        else if(S.f.c2&&S.t>S.c2+3){K.tally.aH=0;go('toCore');wound(-.06);W.dR.locked=false;G.sound('goal');G.checkpoint(3);save();G.alarm=false;}}
      // ---- reactor ----
      else if(ph==='toCore'){goal('Get to the reactor','It has hold of the core',pt('Reactor',24,1.4,0));if(q.x<20){go('core');G.calm=false;G.alarm=true;W.dR.locked=true;G.pickup('hp',21,16);G.pickup('hp',-25,-17);G.pickup('hp',-25,12);G.pickup('ammo',20,-14);G.pickup('gun',-20,-3,3);G.pickup('gun',10,4,7);for(const s of[1,-1]){const at=coil(s,4,4,1)[1];later(s>0?0:.7,()=>hole(R,[at[0],15,at[2]],[0,-1,0]));}coreArms();S.sp=3;cin(2.6,(c,k)=>{c.position.set(lerp(15,11,k),lerp(2.2,3.4,k),lerp(9,11,k));c.lookAt(-2,lerp(11,6,k),0);c.fov=66;});}}
      else if(ph==='core'){const a=K.live(x=>x.wound);waving(dt);if(a.length){goal('Save the reactor','Dive through the shock rings',a.map(x=>x.mark),1-a.reduce((s,x)=>s+x.mark.hp/x.mark.max,0)/2);wound(dt*.0035*a.length);if(S.sp<0&&n<9&&S.made<26*foes){S.sp=n<4?rnd(.8,1.4):rnd(1.8,3);S.made++;spawnIn(0,pick(['trooper','hunter','reaper','crusher','trooper','heavy','grinder']));}S.ca=0;}
        else{S.ca=(S.ca||0)+dt;goal('The reactor is free','Wait',null);if(S.ca>1.2)once('r',()=>{G.sound('krakRoar',null,1.6);G.shake(1);G.say('You made it angry');wound(-.08);});if(S.ca>3)drag();}}
      else if(ph==='drag'){goal('Hold on','',null,undefined,1);q.inv=.5;q.held=null;S.dv=Math.min(46,S.dv+dt*(S.dv<8?7:22));let x=q.x+S.dv*dt;const gate=q.x<24?24:q.x<76?76:124,left=Math.max(.1,gate-x),k=Math.min(1,S.dv*dt/left*1.6);q.x=x;q.z+=(0-q.z)*(gate===124?dt*1.5:k);q.y=damp(q.y,gate===124?3.4:left<14?.7:2+Math.sin(S.t*3),3,dt);q.vx=S.dv;q.vy=q.vz=0;q.tx=1;q.tz=0;q.tilt=.9;q.yaw=HP;q.pitch=0;G.shake(dt*1.6);
        for(let i=0;i<4;i++)fx.add(P.SMOKE,q.x+rnd(-12,25),rnd(.5,10),q.z+rnd(-9,9),rnd(35,60),0,0,.6,.5,1.6,.5,.52,.55,.25);for(let i=0;i<3;i++)fx.add(P.SPARK,q.x+rnd(-6,25),rnd(.5,9),q.z+rnd(-8,8),rnd(40,70),0,0,.5,.03,.01,5,5.5,6,.6);if((S.n=(S.n||0)-dt)<0){S.n=.07;for(const o of W.props)if(o.alive&&!o.fixed&&!o.hurt&&o.x>q.x-6&&o.x<q.x+26&&Math.random()<.35){W.kill(o,40,6,rnd(-5,5));break;}W.chunk(q.x+rnd(3,18),rnd(1,8),q.z+rnd(-7,7),rnd(30,55),rnd(-2,3),rnd(-3,3),rnd(.2,.9),0x5c5f60,1);}
        if(q.x>134){uncin();outside();q.vx=14;face(FRONT[0],6,0);G.checkpoint(4);save();}}
      // ---- outside ----
      else if(ph==='arms'){if(bend<4){bend=Math.min(4,bend+dt*.8);for(const L of DENT)ship().grip?.(L,4,bend);}if(!sc().on)sc().enter();const a=K.live(x=>x.wound);goal('Cut it off the ship',bt>0?'It is firing. Dive to get clear':`${a.length} arm${a.length===1?'':'s'} holding on. Dive to boost`,a.map(x=>x.mark),1-a.reduce((s,x)=>s+x.mark.hp/x.mark.max,0)/4);wound(dt*.0012*a.length);feed(dt);beaming(dt);ringing(dt);if(S.sp<0&&n<Math.round(3*foes)){S.sp=rnd(7,10);air(2,['trooper','hunter','trooper','wasp']);}
        if(!a.length){S.ca=(S.ca||0)+dt;if(S.ca>2.4)openEye();}}
      else if(ph==='eye'){const e=K.eye;if(!sc().on)sc().enter();goal('Kill the eye',bt>0?'It is firing. Dive to get clear':e.lidA>.5?'It is open. Fire everything':'It is hiding. Wait for it',K.eye.mark,1-e.hp/e.max);feed(dt);beaming(dt);ringing(dt);S.blink=(S.blink||0)-dt;
        if(!sw&&S.blink<0&&bt<=0){if(e.lid>0){if(S.t>9+rnd(4)&&bcd>2){e.lid=0;S.blink=2;}}else{e.lid=1;S.t=0;S.blink=5;}}
        if(e.alive&&e.hp<=e.floor*e.max+1&&S.third<2){S.third++;e.floor=[.33,0][S.third-1];e.lid=0;bt=Math.min(bt,.01);S.blink=5.6;S.t=0;bcd=6.5;q.hp=Math.min(q.max,q.hp+40);G.freeze(.15,1);G.slowT=.8;for(let i=0;i<8;i++)later(i*.1,()=>G.fx.burst(K.pos.x+K.face.x*14+rnd(-12,12),K.pos.y+rnd(-12,12),K.pos.z+K.face.z*14+rnd(-12,12),rnd(8,16)));pulse();G.say(['','It is going round','It is coming for you'][S.third]);
          later(1.4,()=>{if(S.ph!=='eye')return;if(S.third===1){swim([20,45,-205],[0,-.15,1],4.6);sw.mid=V(60,20,-70);}else{swim([205,30,40],[-1,-.1,-.15],4.4);sw.mid=V(50,-10,-60);later(3.2,()=>S.ph==='eye'&&pulse());}air(Math.round((S.third+1)*foes),['hunter','trooper','wasp']);});for(const i of S.third===1?[0,5]:[2,8])K.shed(i);}
        if(S.sp<0&&n<Math.round(3*foes)){S.sp=rnd(8,12);air(2,['trooper','hunter','wasp']);}}
      else if(ph==='heart'){ringing(dt);goal('Break its heart','',pt('The heart '+Math.ceil(K.eye.hp/K.eye.max*100)+'%',K.pos.x,K.pos.y,K.pos.z),1-K.eye.hp/K.eye.max,1);if(Math.random()<dt*9)fx.burst(K.pos.x+K.face.x*12+rnd(-14,14),K.pos.y+rnd(-14,14),K.pos.z+K.face.z*12+rnd(-14,14),rnd(4,10));if((S.pu=(S.pu??5)-dt)<0){S.pu=5;pulse();}}
      else if(ph==='end'){q.vx=S.out.x*(S.t>3.7?1.6:.2);q.vy=1;q.vz=S.out.z*(S.t>3.7?1.6:.2);goal('');if(S.t>6.2)once('s',()=>{G.say(S.hull>.5?'Ship saved':'Ship saved, most of it');G.stats.ship=S.hull;
            G.cin=(c,rdt)=>{const a=Math.min(1,(S.t-6.2)/5);c.position.set(lerp(330,380,a),lerp(60,105,a),lerp(-210,-280,a));c.lookAt(20,0,0);c.fov=56;};});if(S.t>11&&!S.won){S.won=1;G.win();}}
    },
    draw(BB,dt){K.draw(dt);},
    dispose(){for(const m of hm)m.userData.k?.material.dispose();}};
  // ---- bits of story that the two paths share ----
  function b0(){return S.bow.p.clone();}
  function ripped(){go('rip');S.bow=null;W.dA.locked=true;G.slowOn=false;const q=p();q.x=Math.min(q.x,116);S.a0.cut(true);S.a0.gone=true;S.a0.hide=true;K.loose.length=0;S.kp=[212,62,112];put(S.kp,[-.25,-.5,-.85]);K.eye.lid=1;K.reach=1;K.wantPup=.2;G.sound('krakWrap',null,1.3);G.sound('krakRoar');
    S.grab=[[5,158,1],[7,186,1],[4,232,1]].map(([i,x,s])=>{K.wave[i]=0;const a=K.socket(i).toArray(),L=[a,K.socket(i,V(),22).toArray()],a0=.95;for(let k=0;k<=20;k++){const q=a0-k/20*TAU*.95,rz=lerp(60,40,clamp((x-150)/90,0,1)),ry=lerp(44,30,clamp((x-150)/90,0,1));L.push([x+k*1.2,-14+Math.cos(q)*ry,Math.sin(q)*rz]);}return K.arm({name:'',path:L,hint:q=>V(0,-14-q.y,-q.z).normalize(),r0:4.4,r1:2.4,air:true,span:10,rad:5,grow:.01,k:1,sway:.2,beat:1.2});});for(const a of S.grab)a.shy=true;
    cin(6.5,(c,k,t)=>{const a=smooth(0,1,k);c.position.set(lerp(95,20,a),lerp(50,88,a),-lerp(178,262,a));c.lookAt(lerp(168,186,a),lerp(18,30,a),40);c.fov=lerp(56,62,a);});}
  function outside(cp=4){go('arms');S.stage=cp;G.calm=false;G.alarm=true;const q=p();sc().enter();put(FRONT,[-1,0,0]);K.place(FRONT,[-1,0,0]);K.shown=true;K.eye.lid=.35;K.eye.heat=.15;K.reach=.4;K.wave.fill(.85);K.carry=0;K.tally.aO=1;for(const r of[R,C,A]){r.grav=undefined;}A.grav=false;if(cp>4){K.tally.aO=0;bend=4;for(const L of DENT)ship().grip?.(L,4,4);ship().breakOff('podL',{quiet:true});p().x=148;openEye();return;}wraps();bcd=6;S.sp=6;G.say('Get it off the ship');G.sound('krakRoar',null,1.2);
    G.orders.bonus({text:'Save more than half the ship'});}
  function openEye(){go('eye');{const q=p();q.hp=Math.min(q.max,q.hp+30);}if(S.stage<5){S.stage=5;G.checkpoint(5);save();}S.third=0;const e=K.eye;e.hp=Math.min(e.hp,e.max);e.floor=.66;e.join();e.lid=1;e.heat=.5;K.reach=1;S.blink=6;bcd=3;S.sp=5;pulse();G.say('Everything into the eye');G.sound('krakEye',null,1.5);
    e.onDead=()=>{go('heart');bt=0;beam.visible=false;K.pw=0;K.stare=null;G.freeze(.2,1);G.slowT=1.4;sc().flash=.6;G.shake(1);G.sound('glass',null,1.6);G.sound('krakRoar',null,1.6);K.ball.visible=false;K.heart.visible=true;e.alive=true;e.max=e.hp=e.max*.16;e.floor=0;e.lid=1;K.tally.aO=0;for(let i=0;i<110;i++){const a=rnd(TAU),r=rnd(0,13);v.set(Math.cos(a)*r,Math.sin(a)*r,10).applyMatrix4(K.g.matrixWorld);W.chunk(v.x,v.y,v.z,K.face.x*rnd(8,40)+rnd(-12,12),rnd(-14,14),K.face.z*rnd(8,40)+rnd(-12,12),rnd(.4,1.6),0xb080ff,2);}for(let i=0;i<6;i++)G.fx.burst(K.pos.x+K.face.x*13+rnd(-9,9),K.pos.y+rnd(-9,9),K.pos.z+rnd(-9,9),rnd(12,24),[.7,.4,1]);G.say('There is a heart in there');e.onDead=die;};}
}

export default {
  map,script,same:true,load:async G=>{if(!await G.hull('escort'))throw new Error('The ship did not load');},
  sounds:/^(krak|loaderGo|bowTear|airRush|wingTear|shipSnap|tailTear|podBreak|turretFire|lockGo|hullGroan|airBack|coolantGo|reactorLoop|windowDive|finalBlast|ambSpace|thrust|hullStep|hullHit|clampOn|crateBurst|rexJaw)/,
  won:'Kraken destroyed',lost:G=>G.mission?.S.hull<=0?'Your ship was crushed':'Scrapped',pay:['Kraken destroyed',1500],
  feat:G=>[`${Math.round((G.stats.ship??0)*100)}% of your ship left`,clamp(G.stats.ship??0,0,1)],
};
