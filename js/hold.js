// Hold: keep a control core running while waves come down the corridors. Turrets, barricades and charges are in js/turrets.js.
// Half way through they cut through the wall behind you, and one of the corridors is sealed for good.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {kit} from './levels.js';
import {rnd,pick,clamp,damp,smooth} from './util.js';
import {P} from './fx.js';
import {U} from './gfx.js';
import {Works} from './turrets.js';
import {Progress} from './upgrades.js';
import './places/rooms.js';

const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],TAU=Math.PI*2;
const DIR={E:[1,0],W:[-1,0],S:[0,1],N:[0,-1]},NAME={E:'East corridor',W:'West corridor',S:'South corridor',N:'North corridor'};
// a place `out` metres from the core towards a side, and `a` metres across
const at=(s,out,a=0)=>{const[x,z]=DIR[s];return x?[x*out,a]:[a,z*out];};
// sizes: half the hall, where the corridor ends, where the loading hall behind it ends
const HALL=18,LANE=32,END=44;
const PLACE={
  depot:{theme:'cargo',h:12,lanes:['N','W','E'],cut:['S'],shut:['E'],waves:5,twist:{1:'bomb',2:'dark'},breach:[3],boss:'marauder',max:8,col:0xffb060,hint:'Shoot off its cannons'},
  gate:{theme:'server',h:15,lanes:['N','E','W'],cut:['S'],shut:['W'],waves:6,twist:{1:'grav',2:'bomb',3:'dark'},breach:[4],boss:'foreman',max:9,col:0x60c8ff,hint:'Hit the fuel tank on its back'},
  bell:{theme:'turbine',h:17,lanes:['N','W','E'],cut:['S','W'],shut:['W','N'],waves:8,twist:{1:'bomb',2:'dark',3:'grav',5:'bomb',6:'dark'},breach:[4,7],boss:'dread',max:11,col:0xff8a50,hint:'Break both chest plates to reach the core'}};
const conf=op=>PLACE[op.place]||PLACE.depot;
const GUN=[2,3,4,1,6,7,5,8];

// ---------- a section of wall that they can cut through, and a bulkhead that can come down ----------
class Plug{
  constructor(w,r,s,o={}){this.w=w;this.s=s;this.r=r;const[dx,dz]=DIR[s],g=new Geo(.5),t=r.th;for(const a of[-3,-1,1,3]){const[x,z]=at(s,HALL,a);g.base=new THREE.Matrix4().makeRotationY(Math.atan2(-dx,-dz)).setPosition(x,0,z);w.wall(g,{...r,h:3.1},t,o.door?'shut':undefined,(a+3)/2%2,x,z,dx,dz);if(o.door)g.box(0,1.55,.12,1.94,2.9,.12,t.dark,DK,{b:.04}).box(0,1.1,.2,1.7,.5,.08,0x8a6a1c,MT,{b:.03}).box(0,2.1,.2,1.7,.5,.08,t.trim,MT,{b:.03});}g.base=null;
    this.g=g;this.on=false;this.y=o.door?3.15:0;}
  // called once the world has its materials
  make(){const w=this.w,m=this.m=new THREE.Mesh(this.g.build(),w.mHull);m.castShadow=m.receiveShadow=true;m.position.y=this.y;m.visible=!this.y;w.scene.add(m);this.g=null;
    const u=this.u={k:{value:0},t:{value:0},f:{value:1}},q=this.q=new THREE.Mesh(new THREE.PlaneGeometry(7.6,3),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // the cut runs up one side, across the top and down the other; the metal behind it heats from the edge inward
      fragmentShader:`varying vec2 u;uniform float k,t,f;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);return mix(mix(h(i),h(i+vec2(1,0)),g.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),g.x),g.y);}
        void main(){vec2 p=vec2((u.x-.5)*7.6,u.y*3.);float w=(n(p*5.)-.5)*.14,dl=p.x+3.3+w,dr=3.3-p.x+w,dt=2.65-p.y+w;float e=min(min(abs(dl),abs(dr)),abs(dt));float s=dt<abs(dl)&&dt<abs(dr)?2.65+p.x+3.3:abs(dl)<abs(dr)?p.y:2.65+6.6+2.65-p.y;if(dl<-.1||dr<-.1||dt<-.1)e+=.3;
        float a=s/11.9,on=smoothstep(a-.004,a+.004,k),age=clamp((k-a)*4.,0.,1.),c=on*(smoothstep(.1,.02,e)*(7.-4.*age)+smoothstep(.6+age*.9,0.,e)*(.5+age*.7));c+=exp(-abs(k-a)*130.)*smoothstep(.3,0.,e)*18.*step(k,.999);
        float in_=step(0.,dl)*step(0.,dr)*step(0.,dt);c+=in_*smoothstep(.55,1.,k)*(.5+.5*n(p*2.+t*.6))*smoothstep(0.,1.,k)*1.3;gl_FragColor=vec4(vec3(1.,.36,.09)*c*f+vec3(1.,.8,.5)*max(0.,c-3.)*.5,1.);}`}));const[dx,dz]=DIR[this.s],[x,z]=at(this.s,HALL-.42);q.position.set(x,1.5,z);q.rotation.y=Math.atan2(-dx,-dz);q.visible=false;q.renderOrder=6;w.scene.add(q);if(!this.y)this.solid();}
  solid(){if(this.on)return;this.on=true;const a=at(this.s,HALL-.2,-4),b=at(this.s,HALL+.2,4);this.c=this.w.solid(Math.min(a[0],b[0]),0,Math.min(a[1],b[1]),Math.max(a[0],b[0]),3.1,Math.max(a[1],b[1]),{wall:1});}
  // where the torch is now
  head(k){const s=k*11.9,[a,y]=s<2.65?[-3.3,s]:s<9.25?[s-2.65-3.3,2.65]:[3.3,11.9-s],f=this.q.rotation.y,[x,z]=at(this.s,HALL-.5);return[x+Math.cos(f)*a,y,z-Math.sin(f)*a];}
  glow(k,dt){this.q.visible=k>0;this.u.k.value=k;this.u.t.value+=dt;if(k>0&&k<1){const G=this.w.game,[x,y,z]=this.head(k),[dx,dz]=DIR[this.s];for(let i=0;i<2;i++)G.fx.sparks(x,y,z,-dx,.3,-dz,2,[1,.7,.3],6);if(Math.random()<dt*20)G.fx.light(x-dx*.5,y,z-dz*.5,0xff7020,30,.12,9);}}
  burst(quiet){if(!this.on)return;const G=this.w.game;this.on=false;this.w.remove(this.c);this.m.visible=false;this.q.visible=false;this.open=true;if(quiet)return;const[dx,dz]=DIR[this.s],[x,z]=at(this.s,HALL-.6);
    for(let i=0;i<46;i++){const a=rnd(-3.4,3.4),[X,Z]=at(this.s,HALL-.4,a);this.w.chunk(X,rnd(.2,2.9),Z,-dx*rnd(4,13)+rnd(-3,3),rnd(1,7),-dz*rnd(4,13)+rnd(-3,3),rnd(.15,.75),pick([0x3a3530,0x5c6062,0x2a2c2f]),i%3?i%2:1);}
    for(const a of[-2.6,0,2.6]){const[X,Z]=at(this.s,HALL,a);G.fx.blast(X,1.4,Z,3.6);}G.explode(x,1.4,z,4.6,90,undefined,null,false);G.sound('boomBig',{x,z},1.4);G.sound('wallFall',{x,z});G.shake(1);G.slowT=1.1;for(let i=0;i<16;i++)G.fx.smoke(x+rnd(-3,3),rnd(.3,2.6),z+rnd(-3,3),2,2.2,.25);}
  // the bulkhead comes down and stays down
  close(now){if(this.on)return;this.solid();this.m.visible=true;this.fall=now?0:1;this.m.position.y=now?0:3.15;this.sealed=true;if(!now)this.w.game.sound('shutter',{x:this.m.position.x,z:0},1.4);}
  step(dt){if(this.fall>0){const y=this.m.position.y-=dt*9;if(y<=0){this.m.position.y=0;this.fall=0;const G=this.w.game,[x,z]=at(this.s,HALL-.4);G.sound('boom',{x,z});G.shake(.5,{x,z});for(const a of[-3,-1,1,3]){const[X,Z]=at(this.s,HALL-.5,a);G.fx.smoke(X,.2,Z,3,1.1,.3);}}}}}

// ---------- the map ----------
export function holdMap(w,op){const C=conf(op);w.cfg=C;w.size(-END-2,-END-2,END*2+4,END*2+4);w.cables=[];const H=w.room('Core hall',-HALL,-HALL,HALL*2,HALL*2,C.h,C.theme),all=[...C.lanes,...C.cut.filter(s=>!C.lanes.includes(s))],R={};
  const box=(s,a,b,half)=>{const p=at(s,a,-half),q=at(s,b,half);return[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1])];};
  for(const s of all){const lane=C.lanes.includes(s);R[s]={lane:w.room(NAME[s],...box(s,HALL,LANE,4),lane?5:4,lane?'hall':'foundry'),end:w.room('Loading hall',...box(s,LANE,END,lane?8:6),lane?9:8,lane?'hangar':'foundry')};
    for(const a of[-3,-1,1,3]){w.edge(...at(s,HALL,a),'open');w.edge(...at(s,LANE,a),'open');}
    if(lane)for(const o of[23,27])for(const a of[-4,4])w.edge(...at(s,o,a),'window');if(lane)for(let a=-7;a<8;a+=2)w.edge(...at(s,END,a),'big');
    for(const a of[-15,-13,-11,11,13,15])if(C.lanes.indexOf(s)!==1)w.edge(...at(s,HALL,a),'big');}
  w.areas=w.rooms;w.begin();const k=kit(w),{c,b,K,col,one,hang}=k,g=H.g,f=H.f,lite=w.gfx.qn==='low';
  // the core stands on a low round deck with guide lines out to every corridor
  w.solid(-4.5,0,-4.5,4.5,.2,4.5);g.cyl(0,.1,0,5.2,5.5,.2,0x2c3033,DK,{s:40}).ring(0,.2,0,4.7,.05,C.col,GL(1.6),{rx:HP,s:60}).cyl(0,.55,0,2.1,2.5,.75,0x23272a,DK,{s:32}).cyl(0,1.05,0,1.75,2,.3,0x8a6a1c,MT,{s:32}).cyl(0,7.1,0,2,1.6,.7,0x23272a,DK,{s:32}).cyl(0,(C.h+7.3)/2,0,1.1,1.3,C.h-7.3,0x3a4045,MT,{s:24});
  for(let i=0;i<8;i++){const a=i*TAU/8+.39,x=Math.cos(a),z=Math.sin(a);g.box(x*1.75,4,z*1.75,.24,6.2,.3,0x5c6368,MT,{ry:-a,b:.06}).cyl(x*3.3,.34,z*3.3,.16,.2,.3,0x1b1d1f,DK,{s:10}).cyl(x*3.3,.52,z*3.3,.09,.09,.06,C.col,GL(3),{s:10});for(let j=0;j<3;j++)g.box(x*(1.3+j*.2),C.h-1.2-j*.5,z*(1.3+j*.2),.22,1.4,.22,0x2b2f33,DK,{ry:-a,b:.04});}
  for(const s of all)for(const a of[-3.8,3.8])for(let o=7;o<HALL;o+=2.2){const[x,z]=at(s,o,a);f.box(x,.006,z,DIR[s][0]?1.3:.16,.02,DIR[s][0]?.16:1.3,0x94761e,[.2,.6,0],{b:.001});}
  for(const s of all){const[x,z]=at(s,12.5);w.signs.push(['HAZ',x,.02,z,7,.9,'floor',DIR[s][0]?HP:0]);}
  // the four corners: cover, things that blow up, room for turrets between them
  for(const sx of[-1,1])for(const sz of[-1,1]){const X=x=>sx*x,Z=z=>sz*z,i=(sx+1)/2+(sz+1);K(X(15.4),Z(15.2));if(i%3)K(X(15.4),Z(15.2),3.3);K(X(12.4),Z(16));one('tank',X(15.6),Z(11),HP);one('ammobox',X(8.6),Z(16.9));one('cell',X(16.9),Z(8.2));b(X(10.1),Z(13.8));b(X(10.8),Z(14.2));c(X(13.4),Z(12.6),2);c(X(7.2),Z(14.6),1);col(X(12),Z(8.9),lite?5:7,0x757168);w.blocks(sx>0?6.4:-9.4,Z(8.4),3,3,0);w.blocks(X(8.6),sz>0?5.6:-8.6,3,3,1);if(i%2)one('rack',X(16.6),Z(13.4),sx>0?-HP:HP);else one('coil',X(9),Z(10.8));}
  if(C===PLACE.depot)for(const s of all){const[x,z]=at(s,13.4);hang('container',x,6.4,z,DIR[s][0]?HP:0);}else for(const[x,z]of[[9,9],[-9,-9]])hang('walk',x,6.8,z,HP);
  // corridors and loading halls
  for(const s of all){const lane=C.lanes.includes(s),p=(t,o,a,ry=0)=>{const[x,z]=at(s,o,a);one(t,x,z,DIR[s][0]?ry:ry+HP);};if(lane){p('ammobox',29.5,-3.3);p('pipe',20.6,3.4,HP);w.blocks(...at(s,26,-3.6),2,3,DIR[s][0]?1:0);for(const o of[21.5,28.5]){const[x,z]=at(s,o);w.lampAt(x,z,4.5,0xe8f4ff,1.5,8);}const[x,z]=at(s,38.5);w.lampAt(x,z,7.4,0xffe0c0,2,12);w.light(...at(s,END-1),15,0xb8d0f0,2);for(const a of[-6.4,6.4]){const[x,z]=at(s,41,a);K(x,z,1.1,DIR[s][0]?0:HP);const[u,v]=at(s,35.4,a);b(u,v);}}
    else for(const o of[22,28,38]){const[x,z]=at(s,o);w.light(x,z,10,0xff5a28,1.7);}}
  // light
  for(const[x,z]of[[-11,-11],[11,-11],[-11,11],[11,11],[0,-12],[0,12],[-12,0],[12,0]])w.lampAt(x,z,Math.min(9,C.h-3),C.theme==='server'?0xd0e8ff:0xffeedd,2.5,12);for(const[x,z]of[[3,3],[-3,3],[3,-3],[-3,-3]])w.light(x,z,11,C.col,1.6);
  if(C===PLACE.gate)ring(w,H);
  w.plug={};for(const s of all)w.plug[s]=new Plug(w,H,s,{door:C.lanes.includes(s)});
  w.start={x:0,z:9.5,yaw:Math.PI};w.drops=[all.map(s=>at(s,38))];w.lanes=all;
  w.ready=()=>{for(const s of all)w.plug[s].make();};
  w.anim.push(dt=>{for(const s of all)w.plug[s].step(dt);});}
// Halfway Gate: the jump ring itself runs through the hall
function ring(w,H){const g=new Geo(.8),R=12.6;g.ring(0,0,0,R,.7,0x3a4249,MT,{s:72}).ring(0,0,.5,R-.55,.1,0x70d0ff,GL(2.4),{s:72}).ring(0,0,-.5,R-.55,.1,0x70d0ff,GL(2.4),{s:72});for(let i=0;i<18;i++){const a=i*TAU/18;g.box(Math.cos(a)*R,Math.sin(a)*R,0,1.9,1.2,1.9,i%3?0x525b62:0x8a6a1c,MT,{rz:a,b:.14}).box(Math.cos(a)*(R+.9),Math.sin(a)*(R+.9),0,.3,.5,1.2,0x70d0ff,GL(1.5),{rz:a});}
  const m=new THREE.Mesh(g.build(),w.mHull);m.castShadow=true;m.position.y=1.2;m.rotation.y=Math.PI/4;w.scene.add(m);w.anim.push((dt,t)=>{m.rotation.z+=dt*.06;m.visible=H.fm.visible;});}

// ---------- the core itself: a column of plasma that goes from calm to red ----------
function coreMesh(w,C){const grp=new THREE.Group(),u={t:{value:0},k:{value:1},h:{value:0},c:{value:new THREE.Color(C.col)}},m=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,5.6,28,1,true),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec2 u;varying vec3 n,e;uniform float t,k,h;uniform vec3 c;float r(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);i.x=mod(i.x,8.);float j=mod(i.x+1.,8.);return mix(mix(r(i),r(vec2(j,i.y)),f.x),mix(r(i+vec2(0,1)),r(vec2(j,i.y+1.)),f.x),f.y);}
      void main(){float s=mix(3.2,.8,k),a=N(vec2(u.x*8.,u.y*5.-t*s)),b=N(vec2(u.x*8.+a*2.,u.y*11.+t*s*.6));float f=abs(dot(normalize(n),normalize(e)));vec3 q=mix(vec3(1.,.08,.03),c,smoothstep(.15,.6,k));float v=pow(a*.6+b*.5,2.)*3.2*(.35+f)+h*3.;v*=k>.3?1.:.55+.45*step(.35,fract(t*2.3));gl_FragColor=vec4(q*v+vec3(1.)*max(0.,v-1.7)*.35,1.);}`}));m.position.y=4;m.renderOrder=5;
  const rg=[];for(const[y,R,sp]of[[2.4,2.35,.7],[4,2.6,-.5],[5.6,2.35,.9]]){const g=new Geo(.9).ring(0,0,0,R,.11,0x8d9094,CH,{rx:HP,s:44}).ring(0,.1,0,R,.035,C.col,GL(2),{rx:HP,s:44});for(let i=0;i<5;i++){const a=i*TAU/5;g.box(Math.cos(a)*R,0,Math.sin(a)*R,.42,.36,.5,0x8a6a1c,MT,{ry:-a,b:.06});}const q=new THREE.Mesh(g.build(),w.mHull);q.castShadow=true;q.position.y=y;q.userData.sp=sp;grp.add(q);rg.push(q);}
  grp.add(m);w.scene.add(grp);return{u,rg,grp};}

// ---------- Last Bell: shoot it and everything on its feet is knocked silly ----------
function bell(G,w,C){const g=new Geo(.7),pr=[[.12,2.1],[.5,2.05],[.75,1.7],[.86,1],[1.05,.45],[1.45,.1],[1.55,0]].map(([r,y])=>new THREE.Vector2(r,y)),L=new THREE.LatheGeometry(pr,40);L.deleteAttribute('uv');g.add(L,0,-2.1,0,0xb07a34,[.95,.3,0]).add(new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(p.x*.93,p.y*.98)).reverse(),40),0,-2.1,0,0x5a3c1a,[.9,.5,0]).ring(0,-1.98,0,1.47,.07,0xd09a4a,CH,{rx:HP,s:40}).ring(0,-.95,0,.9,.04,0xd09a4a,CH,{rx:HP,s:40}).cyl(0,-1.5,0,.06,.06,1.3,0x2a2c2e,DK,{s:10}).ball(0,-2.15,0,.24,0x2a2c2e,DK,{s:14,t:10}).cyl(0,.3,0,.14,.14,.7,0x2a2c2e,DK,{s:12});
  const S=2.1,y=C.h-1.5,pos=[8.5,-8.5],m=new THREE.Mesh(g.build(),w.mHull);m.scale.setScalar(S);m.position.set(pos[0],y,pos[1]);m.castShadow=true;w.scene.add(m);const B={m,sw:0,sv:0,cd:0,n:0,x:pos[0],z:pos[1]},h=[2.6,2.2,2.6],yc=y-2.5;
  const p={t:'works',def:{h,hp:999,pts:0},x:pos[0],y:yc,z:pos[1],h,ry:0,jy:0,alive:true,fixed:true,vy:0,tint:new THREE.Color(),hurt(d,ix,iy,iz){B.ring(ix,iz);}};p.c=w.solid(pos[0]-2.6,yc-2.2,pos[1]-2.6,pos[0]+2.6,yc+2.2,pos[1]+2.6,{prop:p,nonav:true});w.props.push(p);
  B.ring=(ix=1,iz=0)=>{B.sv+=clamp(ix,-9,9)*.02;if(B.cd>0)return;B.cd=11;B.n++;B.sv+=ix>=0?1.5:-1.5;G.sound('shock',B,1.1);for(let i=0;i<3;i++)G.dly.push({t:i*.16,f:()=>G.fx.add(P.RING,B.x,1+i*.4,B.z,0,0,0,.9,1,24,4,2.6,1,.9)});for(const t of[1,2,3])G.sound('bonk',B,1.3);G.shake(.45);let n=0;for(const e of G.enemies)if(e.alive&&!e.out&&!e.drop&&Math.hypot(e.x-B.x,e.z-B.z)<26){e.hurt(e.boss?60:24,0,2,0);if(e.alive)e.stun=Math.max(e.stun,e.boss?.9:2.6);n++;}if(n>2)G.say(`The bell stuns ${n} of them`);};
  B.step=dt=>{B.cd-=dt;B.sv+=(-B.sw*5-B.sv*.5)*dt;B.sw=clamp(B.sw+B.sv*dt,-.55,.55);m.rotation.z=B.sw;const k=B.cd>0?0:.5+.5*Math.sin(G.time*3);if(B.cd<=0&&Math.random()<dt*5*k)G.fx.add(P.GLOW,B.x+rnd(-2.6,2.6),y-4.3,B.z+rnd(-2.6,2.6),0,-.6,0,.9,.06,.02,4,2.4,.8);};return B;}

// what makes a wave different. next: the warning while you build, head: when it starts, tint and amb: the light
const TWIST={
  dark:{next:'They will cut the power next',head:'Lights out',tint:[.2,.23,.34],amb:.5,mix:{hunter:1.6,reaper:1.5}},
  grav:{next:'They are shooting at the gravity plant',head:'The gravity comes and goes',tint:[.74,.87,1.22],amb:1,every:13},
  bomb:{next:'They are bringing bombs for the core',head:'Stop the bomb carriers',tint:[1.16,.86,.66],amb:1}};
const bombG=()=>{const g=new Geo(.25);g.cyl(0,0,0,.34,.34,1.1,0xc8961c,MT,{s:18,rz:HP});for(const x of[-.4,0,.4])g.ring(x,0,0,.35,.05,0x1b1d1f,DK,{ry:HP,s:18});g.box(0,.42,0,.5,.16,.3,0x1b1d1f,DK,{b:.03}).ball(0,.56,0,.11,0xff2a10,GL(8),{s:10,t:8});return g.build();};

// ---------- the mission ----------
const mix=(o,m)=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]*m);i++)L.push(k);return L.sort(()=>Math.random()-.5);};
const WAVE=[{trooper:10,hunter:2},{trooper:11,hunter:3,reaper:4},{trooper:12,hunter:4,reaper:3,grinder:2,crusher:1},{trooper:13,hunter:5,reaper:5,wasp:2,crusher:2},{trooper:14,hunter:6,reaper:5,heavy:2,grinder:3,crusher:2},{trooper:15,hunter:7,reaper:7,wasp:3,heavy:2,crusher:3},{trooper:16,hunter:8,reaper:8,grinder:4,heavy:3,crusher:3,wasp:2},{trooper:18,hunter:9,reaper:9,heavy:4,crusher:4,grinder:4,wasp:3}];

export function hold(G,op){const W=G.world,C=W.cfg,lite=G.g.qn==='low',rail=op.free||!!G.war?.S.ships.dog,D=new Works(G,{scrap:330,earn:.7,max:C.max+Progress.perks.turrets,rail});
  const S={wave:0,of:C.waves,ph:'build',t:0,q:[],sp:0,cuts:0,core:1,lanes:[...C.lanes]},cm=coreMesh(W,C),lit={},Q=[],later=(t,f)=>Q.push({t,f}),loops={},amb0=U.uAmb.value.clone(),T=[1,1,1];let B=null,am=1,torch=0;S.bombs=[];
  const core=D.core=D.target({x:0,z:0,hx:1.85,hz:1.85,h:7.4,hp:Math.round(5200*(1.1-.02*(op.threat||3))),aim:1.9,onHurt(d){cm.u.h.value=Math.min(.5,cm.u.h.value+.1);S.hitT=0;S.took=(S.took||0)+d;if(S.took>core.max*.1&&!(S.warn>0)){S.took=0;S.warn=14;G.say(core.hp<core.max*.35?'The core is failing':'The core is under attack');}},onDie(){lose();}});
  D.ban=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>LANE-1;
  // a bar of lamps over every way in: red when the next wave uses it
  for(const s of W.lanes){const m=new THREE.Mesh(new THREE.BoxGeometry(...(DIR[s][0]?[.16,.34,6.4]:[6.4,.34,.16])),new THREE.MeshBasicMaterial({color:0}));const[x,z]=at(s,HALL-.75);m.position.set(x,3.95,z);W.scene.add(m);lit[s]=m;}
  const loop=(n,on,g=1)=>{const h=loops[n];if(on&&!h){const q=G.snd.ctx&&G.snd.bank.play(n,0,0);if(q)loops[n]=q;}else if(!on&&h){h.stop(.3);delete loops[n];}if(loops[n])loops[n].set(G.state==='play'?g:0);};
  const ways=i=>{const L=S.lanes,n=i===0?1:i===1?2:L.length;const first=i%L.length;return Array.from({length:Math.min(n,L.length)},(_,k)=>L[(first+k)%L.length]);};
  const supply=()=>{const p=[[6.2,6.2],[-6.2,6.2],[6.2,-6.2],[-6.2,-6.2],[0,6.8]];G.pickup('hp',...p[0]);G.pickup('ammo',...p[1]);G.pickup('ammo',...p[2]);G.pickup(S.wave%2?'nade':'hp',...p[3]);const g=GUN.find(g=>!G.player.own[g]);if(g!==undefined&&S.wave<GUN.length)G.pickup('gun',...p[4],g);};
  const save=()=>{G.stats.hold={wave:S.wave,scrap:D.scrap,works:D.save(),core:core.hp/core.max,cuts:S.cuts};G.checkpoint(S.wave);};
  const name=s=>W.plug[s].open?'Breach':NAME[s];
  const rest=(t)=>{S.ph='build';S.tw=C.twist[S.wave];S.left=t;S.next=ways(S.wave);const cut=C.breach.indexOf(S.wave);S.cut=cut>=0&&cut>=S.cuts?C.cut[cut]:null;if(S.cut){S.next=S.next.filter(s=>s!==C.shut[cut]);if(!S.next.length)S.next=S.lanes.filter(s=>s!==C.shut[cut]).slice(0,1);}G.alarm=false;supply();
    G.orders.give({icon:'defend',head:`Wave ${S.wave+1} of ${S.of} is coming`,text:S.wave?'Build and repair':op.order||'Build your defences',sub:S.cut?'The plans have changed':TWIST[S.tw]?TWIST[S.tw].next:S.wave?'N sends them in early, for scrap':'B opens the building menu',at:S.next.map(s=>{const[x,z]=at(s,HALL+1);return[x,1.6,z];}),label:'They come this way',trail:false});};
  // the moment the plan stops working: the wall behind you starts to glow
  const glow=()=>{S.cutting=0;const s=S.cut,[x,z]=at(s,HALL),[dx,dz]=DIR[s],p=G.player;G.orders.give({icon:'warn',urgent:true,head:'This wall will not hold',text:'They are cutting through',sub:'Move your turrets',at:[x,1.6,z],label:'Breach',trail:false});if(D.open)D.show(false);
    let t=0;const c0=at(s,5.5,-5),c1=at(s,8.5,-3);G.cin=(c,rdt)=>{t+=rdt;const k=smooth(0,2.8,t);c.fov=damp(c.fov,52,4,rdt);c.position.set(c0[0]+(c1[0]-c0[0])*k,2.3-.4*k,c0[1]+(c1[1]-c0[1])*k);c.lookAt(x,1.5,z);if(t>2.8||!p.alive){G.cin=null;G.camP.set(0,0,0);p.yaw=Math.atan2(x-p.x,z-p.z);p.pitch=0;}};};
  const cutIn=quiet=>{const i=S.cuts++,s=C.cut[i],sh=C.shut[i],P=W.plug[s];P.sealed=false;P.burst(quiet);if(!S.lanes.includes(s))S.lanes.unshift(s);if(sh&&sh!==s){S.lanes=S.lanes.filter(q=>q!==sh);seal(sh,quiet);}D.dirty=true;};
  const seal=(s,quiet)=>{const P=W.plug[s],[x,z]=DIR[s],p=G.player;
    // nothing the player paid for is lost behind the bulkhead
    let back=0;for(const b of[...D.list])if(b.x*x+b.z*z>HALL-1){back+=b.paid;b.paid=0;D.sell(b);}D.scrap+=back;if(p.x*x+p.z*z>HALL-1.5){const a=x?p.z:p.x;[p.x,p.z]=at(s,HALL-2.2,clamp(a,-3,3));G.camP.set(0,0,0);}P.close(quiet);if(!quiet)G.dly.push({t:2.4,f:()=>G.say(`${NAME[s]} sealed${back?`. ${back} scrap back`:''}`)});};
  const begin=()=>{const i=S.wave,w=WAVE[Math.min(i,WAVE.length-1)];S.ph='fight';S.use=S.next;if(S.cut){W.plug[S.cut].glow(0,0);cutIn(false);S.use=[S.cut,...S.next.filter(s=>s!==S.cut)];S.cutting=undefined;S.cut=null;G.say('They are through the wall');}
    const K=TWIST[S.tw];S.on=K?S.tw:null;S.bn=0;S.gt=2.5;S.q=mix(K?.mix?Object.fromEntries(Object.entries(w).map(([k,n])=>[k,n*(K.mix[k]||.85)])):w,(1.15+.13*(op.threat||3))*(op.foes||1));S.tot=S.q.length;S.sp=0;S.last=i===S.of-1;S.boss=S.last;S.quiet=0;G.calm=false;G.sound('waveStart');if(B&&i)later(.5,()=>B.ring());if(S.on==='dark'){G.sound('shutdown');G.shake(.35);}
    G.orders.give({icon:'kill',urgent:S.last,head:`Wave ${i+1} of ${S.of}`,text:S.last?'Break the last wave':K?K.head:'Hold the core',sub:S.use.map(name).join(', ')});};
  const spawn=(k,s)=>{const[x,z]=at(s,rnd(35,41),rnd(-4,4));const e=G.spawn(k,x,z,{drop:6+rnd(1.5)});D.recruit(e,{reaper:.6,wasp:.6,hunter:.35,trooper:.25}[k]??.15);e.alert();return e;};
  // ---- twists: a robot with a bomb on its back that only wants the core, gravity that fails, and the dark ----
  let bg=null;const bomber=()=>{const s=S.use[S.bn++%S.use.length],e=spawn('crusher',s);e.hunter=false;D.recruit(e,0);e.hp*=1.15;e.max=e.hp;const m=new THREE.Mesh(bg||=bombG(),W.mProp);m.castShadow=true;W.scene.add(m);S.bombs.push({e,m,t:0});if(!G.orders.side?.on)G.orders.bonus({text:'Stop the bomb carrier',sub:'Shoot it while the others are close to it',kill:[e]});else G.say('Another bomb carrier');G.sound('tele',e,1.2);};
  const bombing=dt=>{for(let i=S.bombs.length-1;i>=0;i--){const b=S.bombs[i],e=b.e,d=Math.hypot(e.x,e.z);if(e.alive){b.m.position.set(e.x-Math.sin(e.yaw)*.75,e.y+e.h*.72,e.z-Math.cos(e.yaw)*.75);b.m.rotation.y=e.yaw;if((b.t-=dt)<0){b.t=clamp(d/30,.12,.9);G.fx.add(P.GLOW,b.m.position.x,b.m.position.y+.6,b.m.position.z,0,0,0,.16,1.5,.5,12,1.6,.5);G.fx.light(e.x,e.y+2.4,e.z,0xff3010,24,.12,8);}
        if(d>4.3||e.drop)continue;if(G.orders.side?.on)G.orders.side.fail();D.hit(core,core.max*.13);G.say('A bomb reached the core');G.kill(e,0,4,0,'boom');}
      W.scene.remove(b.m);S.bombs.splice(i,1);G.sound('boomBig',e,1.1);G.explode(e.x,1.3,e.z,6.6,260,undefined,null,false);G.fx.add(P.RING,e.x,.5,e.z,0,0,0,.5,2,15,7,3,1,.9);}};
  const twist=dt=>{if(S.on==='bomb'&&S.bn<(op.threat>3?4:3)&&S.q.length<S.tot*(.92-S.bn*.24))bomber();if(S.on==='grav'&&(S.gt-=dt)<0&&G.enemies.length){S.gt=TWIST.grav.every;const p=G.player;G.hz.add('grav',{x:p.x,y:1,z:p.z});}};
  const light=dt=>{const K=S.ph==='fight'&&TWIST[S.on],N=!K&&S.ph==='build'&&S.left<2.5&&TWIST[S.tw],k=K?1:N?.4:0,q=K||N,f=K&&S.on==='dark'&&S.ft<1.2&&Math.random()<.5?2.4:1;for(let i=0;i<3;i++)T[i]=damp(T[i],q?1+(q.tint[i]-1)*k:1,S.on==='dark'?5:2.4,dt);am=damp(am,q?1+(q.amb-1)*k:1,3,dt);U.uAmb.value.copy(amb0).multiplyScalar(am);if(Math.abs(T[0]-1)+Math.abs(T[1]-1)+Math.abs(T[2]-1)<.02)return;const a=G.alarm?.5+.5*Math.sin(performance.now()*.005):0;U.uTint.value.set(T[0]*f*(1+a*.3),T[1]*f*(1-a*.25),T[2]*f*(1-a*.25));
    if(dt&&K&&S.on==='dark'){S.ft+=dt;if((torch-=dt)<0){torch=.07;const p=G.player;G.fx.light(p.x+Math.sin(p.yaw)*4.5,1.9,p.z+Math.cos(p.yaw)*4.5,0xdfeaff,15,.14,9);}}};
  // ---- the way in: along the corridor they will use, round the core, to where you stand ----
  const film=()=>{S.ph='intro';document.body.classList.add('cin');const s=S.lanes[0],p=G.player,q=(o,y,a=0)=>{const[x,z]=at(s,o,a);return new THREE.Vector3(x,y,z);},V=new THREE.CatmullRomCurve3([q(37,1.9,-1),q(25,1.9,-1),q(15.5,2.1,-1),q(11,3.6,1.5),new THREE.Vector3(8.5,5.2,-3),new THREE.Vector3(6.5,3.6,9),new THREE.Vector3(p.x+.9,p.y+2,p.z+4)]),c1=new THREE.Vector3(),l=new THREE.Vector3(0,3.6,0),e=new THREE.Vector3(0,1.8,0);let t=0;
    const stop=S.skip=()=>{if(S.ph!=='intro')return;S.skip=null;G.cin=null;document.body.classList.remove('cin');rest(45);};
    G.cin=(c,rdt)=>{t+=rdt;document.body.classList.add('cin');const k=smooth(0,6.6,t)*.35+Math.min(1,t/6.6)*.65;V.getPoint(Math.min(1,k),c1);c.position.copy(c1);c.fov=66;c.lookAt(c1.copy(l).lerp(e,smooth(.6,1,k)));if(t>=6.6)stop();};};
  const lose=()=>{if(S.ph==='lost'||S.ph==='won')return;S.ph='lost';S.dark=true;G.slowT=2;G.sound('boomBig',null,1.5);G.shake(1);for(let i=0;i<9;i++)G.dly.push({t:i*.13,f:()=>{const a=rnd(6.28),r=rnd(0,4+i);G.fx.blast(Math.sin(a)*r,rnd(1,6),Math.cos(a)*r,rnd(2.5,5));G.shake(.5);}});cm.grp.visible=false;G.say('The core is gone');G.dly.push({t:1.6,f:()=>{const p=G.player;if(G.state!=='play')return;G.explode(0,2,0,16,10,undefined,null,true);p.hp=0;p.alive=false;p.tx=p.x;p.tz=p.z;p.vx=p.x*.6;p.vz=p.z*.6;p.vy=4;G.die();}});};
  const won=()=>{S.ph='won';G.alarm=false;G.boss=null;G.orders.give({icon:'done',text:'The core is still running'});G.sound('waveDone');D.ui&&D.open&&D.show(false);
    // the core answers: it gathers itself, and a wave of light runs out through every corridor
    later(1.1,()=>{const p=G.player,f=G.cam.position.clone(),a0=Math.atan2(p.x,p.z)+.5;let t=0;p.inv=20;p.held=true;document.body.classList.add('cin');G.cin=(c,rdt)=>{t+=rdt;const k=smooth(0,1.6,t),a=a0+t*.13,r=12-smooth(0,1.7,t)*2.5+smooth(1.8,3,t)*2.5;c.position.lerpVectors(f,new THREE.Vector3(Math.sin(a)*r,3.1+t*.1,Math.cos(a)*r),k);c.fov=damp(c.fov,62,3,rdt);c.lookAt(0,4,0);};G.sound('bigGunTurn');S.charge=.01;});
    later(3.1,()=>{S.charge=0;S.pulse=.01;G.sound('shock',null,1.3);G.sound('goal');G.shake(.8);G.space.flash=.12;const c=new THREE.Color(C.col);for(let i=0;i<5;i++)G.fx.add(P.RING,0,.5+i*1.4,0,0,0,0,1.1+i*.12,3,64,c.r*6+1,c.g*6+1,c.b*6+1,.85);G.say('The core holds');});
    later(6.2,()=>G.win());};
  G.orders.gauge('Core',()=>core.hp/core.max);
  return{S,D,begin:()=>{S.left=0;},
    film,start(cp=0){const p=G.player,h=cp&&G.stats.hold;G.calm=false;D.menu();if(C===PLACE.bell)B=S.bell=bell(G,W,C);if(h){S.wave=h.wave;D.scrap=h.scrap;core.hp=core.max*Math.max(.5,h.core);for(let i=0;i<h.cuts;i++)cutIn(true);D.load(h.works);for(let i=0;i<h.wave;i++)p.give(GUN[i]);}else if(op.free)p.give(2);p.swap(p.own[2]?2:0);
      /* on the war map you burst in by torpedo, which is opening enough */if(cp)rest(24);else if(op.free)film();else rest(50);if(!cp)G.dly.push({t:9,f:()=>G.state==='play'&&S.ph==='build'&&G.say('Press B to build')});if(B&&!cp)G.orders.bonus({text:'Shoot the great bell',sub:'It stuns every robot in the hall',until:()=>B.n>0});},
    key(c){if(S.ph==='intro'){if(c==='Space'||c==='Enter')S.skip?.();return true;}if(S.ph==='won')return true;if(c==='KeyN'&&S.ph==='build'&&!G.cin&&!(S.cutting>=0)){const q=Math.round(Math.max(0,S.left)*1.5/5)*5;if(q){D.scrap+=q;G.say(`${q} scrap for starting early`);}if(S.cut)S.left=Math.min(S.left,12.5);else S.left=0;return true;}return D.key(c);},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();S.warn=(S.warn||0)-dt;S.hitT=(S.hitT||0)+dt;if(S.pulse)S.pulse+=dt;G.space.flash=Math.max(0,G.space.flash-dt*1.6);if(S.ph==='lost')return;bombing(dt);
      if(S.ph==='intro'&&((S.it=(S.it||0)+dt)>.6&&G.I.fire||S.it>9))S.skip?.();D.update(dt);B?.step(dt);S.core=core.hp/core.max;const X=document.getElementById('wkX');if(X){X.hidden=S.ph!=='build';if(!X.firstChild)X.innerHTML='<kbd>N</kbd>Start the wave';}
      const foes=G.enemies.filter(e=>!e.gone&&!e.craft),n=foes.length;
      if(S.ph==='build'){S.left-=dt;if(core.hp<core.max)core.hp=Math.min(core.max,core.hp+dt*core.max*.006);G.orders.cur?.set({count:S.left>0?Math.ceil(S.left)+' s':''});if(S.cut){if(S.cutting===undefined&&S.left<12.5)glow();if(S.cutting>=0){S.cutting+=dt;W.plug[S.cut].glow(clamp(S.cutting/11.5,0,1),dt);}}
        if(S.left<=0&&!G.cin)begin();}
      else if(S.ph==='fight'){twist(dt);S.sp-=dt;const cap=lite?19:25;if(S.q.length&&S.sp<0&&n<cap){const s=S.use[(S.use.length>1&&W.plug[S.use[0]].open&&Math.random()<.35)?0:Math.random()*S.use.length|0];const g=Math.min(S.q.length,cap-n,3+(S.wave>2)+(Math.random()*2|0));for(let i=0;i<g;i++)spawn(S.q.pop(),s);S.sp=n<7?rnd(.8,1.5):rnd(2,3.4)/G.diff.agg;}
        if(S.boss&&S.q.length<S.tot*.45){S.boss=false;G.alarm=true;const a=at(S.lanes[S.lanes.length-1],11,rnd(-2,2)),e=G.boss=S.b=G.spawn(C.boss,a[0],a[1],{drop:C.h-2,hp:(op.bossHp||1)*1.7});D.recruit(e,.35);G.intro(e);later(2.3,()=>e.alive&&G.orders.give({icon:'kill',urgent:true,head:`Wave ${S.wave+1} of ${S.of}`,text:'Destroy the '+e.t.boss.replace('The ',''),sub:C.hint,at:e}));}
        const left=S.q.length+n;G.orders.cur?.set({count:left+' left',progress:1-left/Math.max(1,S.tot)});
        // stragglers that lost their way come looking for the player, and give up after a while
        if(!S.q.length&&n&&n<4&&!S.b?.alive){S.quiet+=dt;if(S.quiet>14)for(const e of foes)e.hunter=true;if(S.quiet>42)for(const e of foes)if(e.alive)G.kill(e,0,4,0,'hack');}else S.quiet=0;
        if(!S.q.length&&!n&&!S.boss){S.wave++;S.on=null;G.slowT=Math.max(G.slowT,.6);G.stats.wave=S.wave;if(S.last){won();}else{const pay=50+S.wave*20;D.scrap+=pay;G.sound('waveDone');G.say(`Wave ${S.wave} broken. ${pay} scrap`);rest(S.wave>1?24:28);save();if(S.wave===2||S.wave===5)G.offerPerk();}}}
      },
    present(dt){D.present(dt);light(dt);const t=G.time;if(S.charge){S.charge=Math.min(1,S.charge+dt*.55);cm.u.h.value=Math.max(cm.u.h.value,S.charge*.9);for(let i=0;i<2;i++){const a=rnd(TAU),r=rnd(3,7);G.fx.add(P.GLOW,Math.cos(a)*r,rnd(1,7),Math.sin(a)*r,-Math.cos(a)*r*2.4,0,-Math.sin(a)*r*2.4,.4,.05,.22,3,3,3,.8);}}if(S.pulse){const R=S.pulse*26;if(R<46)for(const s of W.lanes){const[x,z]=at(s,Math.min(R,43));G.fx.light(x,2.2,z,C.col,60,.14,12);}}cm.u.t.value+=dt;cm.u.k.value=damp(cm.u.k.value,core.hp/core.max,3,dt);cm.u.h.value=damp(cm.u.h.value,0,6,dt);for(const q of cm.rg)q.rotation.y+=dt*q.userData.sp*(.4+.6*core.hp/core.max);const nx=S.ph==='build'?S.next:S.ph==='fight'?S.use:[];for(const s in lit){const on=nx?.includes(s)||S.cut===s&&S.cutting>=0,k=on?(S.ph==='build'?.5+.5*Math.sin(t*6):1)*3.2:.0;lit[s].material.color.setRGB(W.plug[s].sealed?.05:.06+k,W.plug[s].sealed?.05:on?.06+k*.1:S.lanes.includes(s)?.5:.04,W.plug[s].sealed?.06:on?.03:.12);if(S.pulse&&!W.plug[s].sealed)lit[s].material.color.setRGB(.3,3.4,1);}
      if(core.hp<core.max*.5&&core.alive&&Math.random()<dt*8){const a=rnd(6.28);G.fx.sparks(Math.sin(a)*1.9,rnd(1,6),Math.cos(a)*1.9,Math.sin(a),.2,Math.cos(a),5,[1,.6,.3],5);G.fx.smoke(Math.sin(a)*1.9,rnd(1,6),Math.cos(a)*1.9,1,1,.08);}
      loop('coreLow',core.alive&&core.hp<core.max*.3&&G.state==='play',.8);loop('wallCut',S.cutting>=0&&G.state==='play',.9);},
    dispose(){D.dispose();bg?.dispose();U.uAmb.value.copy(amb0);document.body.classList.remove('cin');for(const n in loops)loops[n].stop(.1);G.cin=null;G.alarm=false;}};}
