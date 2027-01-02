// Last stand: three rings of wall, four transports, and an army that does not end. Nobody wins one. The count is what matters.
// Walls and guns are works from js/turrets.js, the army on the horizon is js/horde.js.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {rnd,pick,clamp,damp,smooth,seeded} from './util.js';
import {P} from './fx.js';
import {Works} from './turrets.js';
import {Crowd} from './crowd.js';
import {Horde} from './horde.js';
import {Progress} from './upgrades.js';
import {Spot} from './places/rooms.js';
import {outdoor,weather,horizon,far,fbm,BIOME} from './places/land.js';

const HP=Math.PI/2,TAU=Math.PI*2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],RB=[.05,.85,0],GL=g=>[0,.5,g],BK=0x1b1d1f,YL=0x9a7420,AR=0x59605c;
BIOME.night={top:0x04060c,mid:0x1d2638,sun:[0x9db8e8,2.1,[.5,.62,.6]],rock:[0x3c4048,0x1e2024],ground:[0x6a6c74,0x45474e],fog:.0085,moon:[.13,.62,.12],mat:'rock',amb:.9};
const PLACE={
  ridge:{biome:'desert',raid:{fighters:3},boss:'tyrant',hint:'Shoot the furnace in its chest',col:0xffb060,tint:0xa08868,dust:[.44,.35,.26]},
  bye:{raid:null,boss:'foreman',hint:'Hit the fuel tank on its back',col:0x70c8ff,tint:0x6a7880,dust:[.3,.3,.3]},
  light:{biome:'night',raid:{fighters:2},boss:'dread',hint:'Break both chest plates to reach the core',col:0xffa860,tint:0x707884,dust:[.2,.2,.23]}};
const conf=op=>PLACE[op.place]||PLACE.ridge,NAMES={ridge:'Rust Ridge',bye:'Long Goodbye',light:'Last Light'};
// half the width of each wall, how many 4 m pieces a side, health of a piece, and how many can go before the line is lost
const RING=[{r:26,n:13,hp:760,lose:5},{r:18,n:9,hp:980,lose:5},{r:10,n:5,hp:1250,lose:4}],PAD=13.4,GUN=[3,4,6,1,7,5,9,8];
const side=(i,o,a)=>i===0?[a,-o]:i===1?[o,a]:i===2?[-a,o]:[-o,-a];

// ---------- models ----------
const pieceG=()=>{const g=new Geo(.5);g.box(0,.5,0,3.96,1,.5,AR,MT,{b:.07}).box(0,1.08,0,4,.16,.62,BK,DK,{b:.04}).box(0,.1,0,4,.2,.86,BK,DK,{b:.05});for(const s of[-1,1]){for(const x of[-1.5,-.5,.5,1.5])g.box(x,.56,s*.27,.86,.62,.1,0x6a5a44,MT,{b:.03});for(const x of[-1.95,0,1.95])g.box(x,.5,s*.36,.14,.9,.14,0x8d9094,CH,{rx:-s*.28,b:.03});for(let i=0;i<14;i++)g.box(-1.85+i*.285,1.09,s*.305,.14,.13,.03,i%2?BK:YL,MT,{b:.005});}return g.build();};
// a squat transport, nose along +z
const shipG=()=>{const g=new Geo(.5),c=0xb9b2a2,d=0x34383b,o=0xc2622a;g.box(0,1.75,0,2.9,2.3,5,c,MT,{b:.35}).box(0,1.9,2.9,2.3,1.6,1.3,c,MT,{b:.4,t:[.7,.6]}).box(0,2.35,3.2,1.5,.5,.6,0x0b1820,[.6,.1,0],{b:.1,rx:-.3}).box(0,3,-.4,2.2,.4,3.6,d,DK,{b:.12}).box(0,1.7,0,2.96,.5,3.4,o,MT,{b:.05}).box(0,1,-2.6,2,1.7,.16,d,DK,{b:.04}).box(0,.3,-3.1,1.8,.1,1.5,d,DK,{rx:-.34,b:.02}).box(0,1.9,-2.7,1.2,.07,.05,0xffe0a0,GL(4),{b:.01});
  for(const s of[-1,1])for(const z of[-1.7,1.8]){g.box(s*1.75,2.3,z,.8,.4,.6,d,DK,{b:.08}).cyl(s*2.25,1.95,z,.56,.66,1.7,c,MT,{s:18}).cyl(s*2.25,2.85,z,.4,.56,.3,d,DK,{s:18}).cyl(s*2.25,1.02,z,.42,.54,.26,d,CH,{s:18}).cyl(s*2.25,.92,z,.38,.38,.05,0xff9040,GL(3.5),{s:16}).ring(s*2.25,2.1,z,.64,.06,o,MT,{rx:HP,s:20}).cyl(s*1.5,.5,z,.07,.07,1,d,CH,{s:8}).cyl(s*1.5,.05,z,.28,.32,.1,d,DK,{s:12});}
  g.ball(1.2,2.4,2.5,.08,0xff3020,GL(6)).ball(-1.2,2.4,2.5,.08,0x40ff70,GL(6));return g.build();};
function tower(g,C,h){g.cyl(0,.12,0,4,4.3,.24,0x2c3033,DK,{s:36}).ring(0,.25,0,3.7,.05,C.col,GL(2),{rx:HP,s:50}).cyl(0,1,0,1.15,1.5,1.6,0x2a2e31,DK,{s:24}).ring(0,1.5,0,1.28,.06,C.col,GL(2.5),{rx:HP,s:30});for(let i=0;i<4;i++){const a=i*HP+HP/2,x=Math.cos(a),z=Math.sin(a);g.box(x*.8,h*.5+.6,z*.8,.22,h,.22,0x5c6368,MT,{rz:x*.055,rx:-z*.055,b:.04}).box(x*1.6,.6,z*1.6,.5,1.2,.5,YL,MT,{ry:-a,b:.06});}for(let y=2.2;y<h;y+=1.3){const r=1-.05*y;g.ring(0,y,0,Math.max(.45,r*1.05),.05,0x3a4045,MT,{rx:HP,s:4});}
  g.cyl(0,h+.9,0,.9,.6,.5,0x2a2e31,DK,{s:20}).cyl(0,h+1.25,0,1,1,.14,0x8d9094,CH,{s:20}).ball(0,h+1.9,0,.5,C.col,GL(6),{s:18,t:12});}

// ---------- the map ----------
export function standMap(w,op){const C=w.cfg=conf(op),lite=w.gfx.qn==='low',R=seeded(11);let r,hgt=()=>0,F=44;
  if(C.biome){const o=outdoor(w,C.biome,{name:NAMES[op.place]||'Rust Ridge',size:[88,88],hill:(x,z,e)=>{const k=clamp(e/70,0,1),q=1-Math.abs(fbm(x*.03+2,z*.03+7,4)*2-1),f=clamp((e-95)/170,0,1);return k*9+smooth(0,26,e)*q*2.2+smooth(66,96,e)*(3+4*q)+Math.pow(f,1.3)*(12+70*Math.pow(1-Math.abs(fbm(x*.008,z*.008+3,5)*2-1),2.2));}});r=o.r;hgt=o.hgt;w.sunD=o.sun;if(C===PLACE.light){w.look.day=.3;w.look.fog.set(.03,.042,.07,.0062);}}
  else{F=36;w.size(-F-2,-F-2,F*2+4,F*2+4);w.cables=[];r=w.room('Grand concourse',-F,-F,F*2,F*2,17,'hangar');for(let a=-F+1;a<F;a+=2)for(let i=0;i<4;i++)if(Math.abs((a+F-1)/2%8-3.5)<3)w.edge(...side(i,F,a),'big');w.areas=w.rooms;w.begin();}
  w.F=F;const s=new Spot(w,r,{R}),g=r.g,f=r.f?.box?r.f:null,T=C.tint;const tg=new Geo(.5);tower(tg,C,C.biome?9:11);w.towerH=C.biome?10.9:12.9;
  // pads, and lamps at the corners of every ring
  for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*PAD,z=sz*PAD;g.cyl(x,.03,z,3.5,3.6,.07,0x3a3d40,[.2,.8,0],{s:36}).ring(x,.07,z,3.1,.07,C.col,GL(1.1),{rx:HP,s:44});for(let i=0;i<8;i++){const a=i*TAU/8;g.cyl(x+Math.cos(a)*3.35,.12,z+Math.sin(a)*3.35,.07,.09,.12,0xffd080,GL(4),{s:8});}
    if(!C.biome)g.cyl(x,16.4,z,3.5,3.5,1.1,0x050607,RB,{s:32}).ring(x,15.8,z,3.6,.28,YL,MT,{rx:HP,s:36}).ring(x,15.7,z,3.3,.06,C.col,GL(2.5),{rx:HP,s:36});
    for(const q of[10,18,26]){const X=sx*(q+.1),Z=sz*(q+.1);g.cyl(X,.75,Z,.46,.56,1.5,AR,MT,{s:12}).cyl(X,1.55,Z,.5,.5,.12,BK,DK,{s:12});w.solid(X-.45,0,Z-.45,X+.45,1.55,Z+.45);
      if(q!==18&&(C===PLACE.light||q===26)){g.cyl(X,3.3,Z,.07,.1,3.6,0x2a2e31,DK,{s:8}).box(X,5.1,Z,.9,.4,.3,BK,DK,{ry:sx*sz>0?-HP/2:HP/2,b:.05}).box(X-sx*.1,5.08,Z-sz*.1,.74,.26,.2,0xfff0d0,GL(5),{ry:sx*sz>0?-HP/2:HP/2,b:.03});}
      if(C===PLACE.light||!C.biome)w.light(X-sx*3,Z-sz*3,C===PLACE.light?13:10,C===PLACE.light?0xffc890:0xd8ecff,C===PLACE.light?2.6:1.4);}
    if(C===PLACE.light)w.light(x,z,8,C.col,1.6);}
  if(!C.biome)for(let x=-27;x<28;x+=18)for(let z=-27;z<28;z+=18)w.lampAt(x,z,10,0xf4f2ea,3.9,17);w.light(0,0,C===PLACE.light?15:10,C.col,C===PLACE.light?2.2:1.4);
  // things to hide behind and things to set off, kept off the straight ways in
  for(let i=0;i<4;i++){const at=(o,a)=>side(i,o,a),ry=i%2?HP:0,one=(t,o,a,b=0,q)=>{const[x,z]=at(o,a);return s.one(t,x,z,ry+b,q);},pl=(o,a,n,t)=>{const[x,z]=at(o,a);s.pile(x,z,n,t);};
    one('ammobox',8.2,-4);pl(6.4,6.4,1);one('ammobox',15.6,6.6);pl(15.2,-6.8,2);pl(14,-6.4,1);one('barrel',11.4,4.6);one('tank',22.2,i%2?8:-9,HP);one('barrel',20.4,4.4);one('barrel',21,5);one('gas',20.2,-3.9);pl(22,-20,2);pl(23.3,-20.4,1);one('cell',20.4,15);pl(21.8,14,1);
    if(C.biome){const bx=[[32,-16],[35,8],[30.5,20],[38,-28],[37,-4]];bx.forEach(([o,a],j)=>{const[x,z]=at(o,a+(i*3%5)-2);s.one(j%2?'boulder':'rock',x,z,R()<.5?0:HP,{tint:BIOME[C.biome].rock[0]});});one('container',29.8,i%2?6:-7);one(i%2?'buggy':'flak',32,i%2?-7:14,R()*3);one('scrap',36,18);}
    else{one('container',29.6,8);one('container',29.6,-9);one('container',33,18,HP);pl(31,-16,2);one('tank',32,0);one('barrel',29.6,15);one('coil',33,-22);}}
  const H=w.horde=new Horde(w,{half:F+(C.biome?3:9),hgt,n:lite?700:1500,lite,back:C.biome?74:60,deep:C.biome?46:80,space:!C.biome,fog:w.look?.fog||new THREE.Vector4(0,0,0,.004),sun:w.sunD||new THREE.Vector3(.3,.8,.4).normalize(),sunC:w.look?.sunC??0xbfd4ff,sunI:w.look?.sunI??1.4,amb:w.look?.amb||new THREE.Vector3(.16,.19,.24),skip:C===PLACE.light?a=>Math.cos(a)<-.72:null});
  if(C===PLACE.ridge){far(w,'rock',hgt,30,150,240,[5,17],BIOME.desert.rock[0],.42,4);weather(w,{n:420,box:[34,14,34],wind:[5,.1,1.6],col:0xe8c090,size:.02,alpha:.5,gust:5});horizon(w);}
  if(C===PLACE.light){city(w,hgt,lite);weather(w,{n:360,box:[30,16,30],wind:[1.2,.9,1.5],col:0xff9048,size:.022,alpha:.9,gust:2});horizon(w,22,300,0xff8050);}
  w.start={x:0,z:5.6,yaw:0};w.drops=[[[0,F-6]]];
  w.ready=()=>{const tm=w.towerM=new THREE.Mesh(tg.build(),w.mHull);tm.castShadow=tm.receiveShadow=true;w.scene.add(tm);const L=w.segM=new THREE.InstancedMesh(pieceG(),w.mProp,4*27);L.setColorAt(0,new THREE.Color(1,1,1));L.castShadow=L.receiveShadow=true;L.frustumCulled=false;L.count=0;w.scene.add(L);
    w.ships=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([sx,sz],i)=>{const m=new THREE.Mesh(w.shipG||=shipG(),w.mHull);m.castShadow=m.receiveShadow=true;m.position.set(sx*PAD,.06,sz*PAD);m.rotation.y=Math.atan2(sx,sz);w.scene.add(m);return{i,m,x:sx*PAD,z:sz*PAD,st:'wait',t:0,c:w.solid(sx*PAD-2.2,0,sz*PAD-2.2,sx*PAD+2.2,3,sz*PAD+2.2)};});};}
// the free city: towers to the north whose windows go out as the night goes on
function city(w,hgt,lite){const n=lite?70:130,R=seeded(23),g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),u=w.cityU={on:{value:1},t:{value:0},fog:{value:w.look.fog}},m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 p,n;varying float h,d;void main(){vec4 q=instanceMatrix*vec4(position,1.);vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));p=position*s;n=normal;h=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5);vec4 v=viewMatrix*q;d=length(v.xyz);gl_Position=projectionMatrix*v;}',
    fragmentShader:`uniform vec4 fog;uniform float on,t;varying vec3 p,n;varying float h,d;float r(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5);}void main(){vec3 c=vec3(.016,.019,.027)*(1.+.8*max(0.,n.y)+.4*n.x);if(abs(n.y)<.5){vec2 q=abs(n.x)>.5?p.zy:p.xy;q=vec2(q.x*.62,q.y*.5);vec2 i=floor(q),f=fract(q);float k=r(i+h*91.),lit=step(.56,k)*step(h*.85+k*.15,on);vec2 e=smoothstep(.0,.06,f-vec2(.16,.24))*smoothstep(.0,.06,vec2(.84,.8)-f);c+=mix(vec3(1.5,.86,.4),vec3(.7,.95,1.3),step(.9,k))*lit*e.x*e.y*(.5+k);}
      // burning at the foot once it has gone dark
      c+=vec3(1.6,.42,.08)*step(on,h*.85)*exp(-p.y*.3)*(.2+.1*sin(t*5.+h*60.)+.07*sin(t*13.+h*20.))*(.25+.75*r(floor(vec2(p.x+p.z,p.y)*.55)+h*31.));gl_FragColor=vec4(mix(fog.rgb,c,exp(-d*fog.w*.7)),1.);}`}),n),o=new THREE.Object3D();
  for(let i=0;i<n;i++){const a=Math.PI+(R()-.5)*1.35,d=62+R()*78,x=Math.sin(a)*d,z=Math.cos(a)*d,b=5+R()*8;o.position.set(x,Math.min(hgt(x-b/2,z-b/2),hgt(x+b/2,z+b/2))-3,z);o.rotation.y=0;o.scale.set(b,10+R()*R()*(24+d*.42),5+R()*8);o.updateMatrix();m.setMatrixAt(i,o.matrix);}m.frustumCulled=false;w.scene.add(m);w.anim.push(dt=>{u.t.value+=dt;});}

// ---------- the mission ----------
const MIX=[['trooper',60,0],['hunter',14,0],['reaper',14,1],['grinder',8,2],['crusher',7,2],['wasp',6,3],['heavy',4,4]];
export function stand(G,op){const W=G.world,C=W.cfg,F=W.F,lite=G.g.qn==='low',D=new Works(G,{earn:0,max:99}),H=W.horde,hard=(.88+.05*(op.threat||3))*(op.foes||1);
  const S={wave:0,ph:'fight',t:0,ring:0,ringT:0,q:[],sp:0,away:0,lost:0,next:38,mile:50,raidT:0,shellT:0,total:4,rest:0,lull:0},Q=[],later=(t,f)=>Q.push({t,f}),rings=[];let loop=null,boss=null;
  // ---- the walls ----
  const ringUp=(k)=>{const q=RING[k],L=rings[k]||(rings[k]=[]);for(let i=0;i<4;i++)for(let j=0;j<q.n;j++){const gate=k>0&&j===(q.n-1)/2;if(L.some(b=>b.i===i&&b.j===j))continue;if(gate&&k!==S.ring)continue;const[x,z]=side(i,q.r,(j-(q.n-1)/2)*4),t=i%2;
      const b=D.target({x,z,hx:t?.34:1.99,hz:t?1.99:.34,h:1.16,hp:q.hp,aim:.7,soft:true,i,j,row:k,gate,up:gate?0:1,onDie(){fell(b);}});L.push(b);}};
  const fell=b=>{G.sound('wallFall',b,.8);G.fx.smoke(b.x,.6,b.z,8,1.6,.25);for(let i=0;i<12;i++){const a=rnd(-1.8,1.8);W.chunk(b.x+(b.i%2?0:a),rnd(.2,1.1),b.z+(b.i%2?a:0),rnd(-4,4),rnd(2,6),rnd(-4,4),rnd(.14,.5),pick([AR,BK,YL]),i%2);}if(b.row===S.ring&&!S.back)S.gone=(S.gone||0)+1;if(b.row===S.ring&&S.gone===1)G.say('They are through the wall');};
  for(let k=0;k<3;k++)ringUp(k);
  // ---- the guns ----
  const up=Math.min(2,Progress.perks.turrets|0),gun=(k,i,o,a,l=0)=>{const[x,z]=side(i,o,a);const b=D.place(k,x,z,{free:true,quiet:true,force:true,level:Math.min(2,l+up)});b.ring=o>19?0:o>11?1:2;return b;};
  for(let i=0;i<4;i++){gun('gun',i,23.6,9);gun(i%2?'flak':'gun',i,23.6,-12);gun('flak',i,15.9,4.4,1);gun(i%2?'rocket':'arc',i,7.4,2.6,1);}
  D.core=D.target({x:0,z:0,hx:1.3,hz:1.3,h:C.biome?9:11,hp:7500,aim:1.6,onHurt(){if(!(S.warn>0)&&D.core.hp<D.core.max*.5){S.warn=20;G.say('The tower is going');}},onDie(){if(S.ph==='fight'&&!S.fin)end();}});
  const kills=()=>G.stats.kills,line=()=>['Hold the outer wall','Hold the second wall','Make them pay'][S.ring];
  const give=(o={})=>G.orders.give({icon:S.ring===2?'kill':'defend',head:`Wave ${S.wave}`,text:S.wave===1&&op.order||line(),sub:S.ring===2?'This is the last wall':'Transports leave while it stands',trail:false,...o});
  const supply=n=>{const r=RING[S.ring].r-3,G2=()=>{for(let i=0;i<20;i++){const x=rnd(-r,r),z=rnd(-r,r);if(Math.hypot(x,z)>3.5&&W.free(x,z))return[x,z];}return[0,4];};for(let i=0;i<n;i++)G.pickup(['ammo','hp','ammo','nade'][i%4],...G2());const g=GUN.find(g=>!G.player.own[g]);if(g!==undefined)G.pickup('gun',0,4.6,g);};
  const wave=()=>{const i=S.wave++;S.q=[];const n=Math.round((11+i*6)*hard),L=MIX.filter(m=>m[2]<=i),tot=L.reduce((a,m)=>a+m[1],0);for(let j=0;j<n;j++){let k=Math.random()*tot;S.q.push(L.find(m=>(k-=m[1])<0)[0]);}S.sides=[i%4,(i+2+(i%3?1:0))%4];if(i>3)S.sides.push((i+1)%4);S.sp=0;G.calm=false;G.sound('waveStart');give();if(i===1)horizonMoves();
    if(C.raid&&i>1&&i%2===0&&G.air.left<1){const r=S.raid=G.air.raid({...C.raid,bombs:true,hp:.8,gap:C.raid.fighters===2?.4:1.2});G.orders.bonus({text:C.raid.fighters===2?'Bring down the pair':'Shoot down the fighters',kill:r.marks});}};
  const spawn=k=>{const i=Math.random()<.8?pick(S.sides):Math.random()*4|0,a=rnd(-F*.72,F*.72),[x,z]=side(i,F-2.4,a);let e;if(C.biome){e=G.spawn(k,x,z,{yaw:Math.atan2(-x,-z)});for(let j=0;j<2;j++)G.fx.smoke(x,.3,z,1,1.2,.2);}else e=G.spawn(k,...side(i,F-rnd(3,7),a),{drop:10+rnd(4)});D.recruit(e,{reaper:.7,wasp:.7,hunter:.4,trooper:.4}[k]??.3);e.alert();return e;};
  // ---- the horizon moves, and then you see that the horizon is them ----
  const horizonMoves=()=>{if(op.skipAwe)return;S.awe=true;G.sound('rumble');let t=0;const h=W.towerH+1.5;G.orders.give({icon:'warn',text:C.biome?'The horizon is moving':'Look outside',trail:false});later(2.6,()=>{H.eyes=1;H.back=C.biome?30:26;G.sound('alarm');G.shake(.35);});
    G.cin=(c,rdt)=>{t+=rdt;const k=smooth(0,6.4,t),a=.5-k*.42,z=smooth(1.8,5.6,t);const r=(C.biome?3:12)+k*10;c.fov=62-z*(C.biome?27:12);c.position.set(Math.sin(a)*r,C.biome?h-k*5:5.5,Math.cos(a)*r);c.lookAt(Math.sin(a)*80,C.biome?4.5+z*2:6,Math.cos(a)*80);if(t>6.4||!G.player.alive){G.cin=null;G.camP.set(0,0,0);give({quiet:true});}};};
  // ---- one line back ----
  const fallBack=()=>{S.back={t:13,k:S.ring};const n=S.ring+1;G.alarm=true;G.sound('alarm');H.back=[0,C.biome?15:14,C.biome?3:5][n];W.cityU&&(S.city=1-n*.36);
    G.orders.give({icon:'escape',urgent:true,head:S.ring?'The second wall is going':'The outer wall is going',text:'Fall back',sub:'The charges go off behind you',at:()=>{const p=G.player,i=Math.abs(p.x)>Math.abs(p.z)?(p.x>0?1:3):(p.z>0?2:0),[x,z]=side(i,RING[n].r,0);return[x,1,z];},label:'Gate',trail:true,time:13});};
  const blow=()=>{const k=S.back.k,q=RING[k];S.back=null;S.ring=k+1;S.ringT=0;S.gone=0;S.shellT=0;S.lull=7;G.alarm=false;G.slowT=.8;G.sound('boomBig',null,1.4);G.shake(1);const c0=kills(),n=lite?16:24;
    for(let i=0;i<n;i++){const a=i/n*TAU,m=q.r/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))),x=Math.sin(a)*m,z=Math.cos(a)*m;G.dly.push({t:(i%(n/4))*.07,f:()=>{G.explode(x,.8,z,6.4,240,undefined,null,Math.max(Math.abs(G.player.x),Math.abs(G.player.z))<RING[k+1].r+.5);}});}
    for(const b of[...rings[k]])if(b.alive)G.dly.push({t:rnd(.1,.6),f:()=>{if(b.alive){D.gone(b);fell(b);}}});for(const b of[...D.list])if(b.ring===k)D.gone(b),G.fx.fire(b.x,.6,b.z,1,8,1);
    later(1.6,()=>{const c=kills()-c0;if(c>2)G.say(`The charges took ${c} of them`);ringUp(k+1);G.sound('barrier');supply(6);give({urgent:S.ring===2});G.offerPerk();S.perk=G.dly[G.dly.length-1];});
    if(S.ring===2){for(const s of W.ships)if(s.st==='wait'){s.st='gone';S.lost++;G.dly.push({t:rnd(1,2),f:()=>{s.m.visible=false;W.remove(s.c);G.explode(s.x,1.5,s.z,5,90,undefined,null,true);G.fx.fire(s.x,.5,s.z,2,12,2);}});}if(S.lost)later(3.5,()=>G.say(S.lost>1?S.lost+' transports lost':'A transport was lost'));later(22,()=>bossIn());}};
  const bossIn=()=>{if(boss||S.fin)return;const[x,z]=side(pick([0,1,2,3]),C.biome?33:28,0);boss=G.boss=G.spawn(C.boss,x,z,{drop:13,hp:(op.bossHp||1)*(C.boss==='tyrant'?1:1.5)});if(C.boss!=='tyrant')D.recruit(boss,.5);G.intro(boss);later(2.6,()=>boss.alive&&!S.fin&&give({urgent:true,text:'Destroy the '+boss.t.boss.replace('The ',''),sub:C.hint,at:boss}));};
  // a shell from beyond the hills, aimed at the wall
  const shell=b=>{const x=b.x,z=b.z;G.fx.add(P.RING,x,.15,z,0,0,0,1.3,3.4,.4,5,1,.3,1);G.sound('flak',b,.8);later(1.3,()=>{if(S.fin)return;for(let i=0;i<5;i++)G.fx.streak(x+i*.9,2+i*3,z+i*.4,.9,3,.4,.16,7,3,1);G.explode(x,.7,z,3.2,45,undefined,null,false);if(b.alive)D.hit(b,b.max*.8/G.diff.taken);});};
  // ---- the people you are doing this for: they wait under the tower, and run for the ramp of the next transport ----
  const folk=new Crowd(G,{friend:true,max:28,mix:{trooper:1}}),per=lite?4:6;folk.eye=.2;for(const s of W.ships)for(let i=0;i<per;i++){const a=Math.atan2(s.x,s.z)+rnd(-.5,.5),r=rnd(2.7,4.6);folk.add(Math.sin(a)*r,Math.cos(a)*r,{yaw:a+rnd(-.8,.8),ship:s,tone:rnd(1.5,2.2)});}
  const board=s=>{s.brd=1;let i=0;const l=Math.hypot(s.x,s.z),k=1-3.6/l;for(const m of folk.a)if(m.ship===s)later(i++*.55,()=>{m.fast=rnd(4,5);m.to=[s.x*k+rnd(-.5,.5),s.z*k+rnd(-.5,.5)];m.go=1;});if(!S.brd){S.brd=1;G.say('They are boarding. Cover them');}};
  const boarding=dt=>{folk.update(dt);const s=W.ships.find(s=>s.st==='wait');if(s&&!s.brd&&S.next<11&&!S.back)board(s);if(s?.brd&&(s.pt=(s.pt||0)-dt)<0){s.pt=.9;G.fx.add(P.RING,s.x,.16,s.z,0,0,0,.9,3.3,1.4,.6,4,1.3,.7);}
    for(const m of[...folk.a])if(m.go&&(!m.to||m.ship.st!=='wait'&&m.ship.st!=='warm'||m.ship.t>1))folk.remove(m);};
  // ---- transports ----
  const launch=s=>{s.st='warm';s.t=0;S.away++;G.sound('transportGo',s,1.4);G.say(S.away<4?`Transport ${S.away} away`:'The last transport is away');if(W.cityU)S.city=Math.min(S.city??1,1-S.away*.12);};
  const ships=dt=>{for(const s of W.ships){if(s.st!=='warm')continue;s.t+=dt;const k=s.t-1.3,m=s.m;for(let i=0;i<(lite?1:3);i++){const a=rnd(TAU);if(m.position.y<7)G.fx.add(P.SMOKE,s.x+Math.cos(a)*2,.3,s.z+Math.sin(a)*2,Math.cos(a)*rnd(5,9),rnd(.3,1),Math.sin(a)*rnd(5,9),rnd(.8,1.6),.7,3,...C.dust,.35,0,1.4);}
      const c=Math.cos(m.rotation.y),n=Math.sin(m.rotation.y);for(const[x,z]of[[-2.25,-1.7],[2.25,-1.7],[-2.25,1.8],[2.25,1.8]]){const X=m.position.x+x*c+z*n,Z=m.position.z-x*n+z*c,l=1+Math.min(3,Math.max(0,k)+.5)*rnd(.7,1);G.fx.streak(X,m.position.y+.8-l/2,Z,0,-l,0,.24,6,3,1.1);}
      if(k>0){if(s.c){W.remove(s.c);s.c=null;D.dirty=true;}const up=C.biome?k*k*1.5:k*k*2.2;m.position.y=.06+up;if(C.biome&&k>2){const q=(k-2)*(k-2)*3.2;m.position.x=s.x+Math.sin(m.rotation.y)*q;m.position.z=s.z+Math.cos(m.rotation.y)*q;m.rotation.x=-Math.min(.35,(k-2)*.16);}if(C.biome?k>10:m.position.y>15){m.visible=false;s.st='away';if(!C.biome)G.fx.smoke(s.x,15,s.z,8,2,.3);}}}};
  // ---- the end: the camera pulls out, they pour over the wall, and the tower goes up ----
  const end=()=>{const p=G.player;S.fin=.001;G.dly=G.dly.filter(q=>q!==S.perk);S.ph='end';S.c0=kills();G.orders.clear();document.body.classList.add('cin');G.alarm=false;G.boss=null;G.slowT=1.4;G.sound('playerDie');p.alive=false;p.hp=Math.max(p.hp,0);p.tx??=0;p.tz??=1;H.eyes=1;H.back=-(F-8);for(const e of G.enemies)e.hunter=false;let t=0;const a0=Math.atan2(p.x,p.z);
    G.cin=(c,rdt)=>{t+=rdt;const k=smooth(0,5,t),a=a0+.3+k*1.1,r=6+k*(C.biome?34:20);c.fov=60;c.position.set(Math.sin(a)*r+p.x*(1-k),2.2+k*(C.biome?21:11),Math.cos(a)*r+p.z*(1-k));c.lookAt(p.x*(1-k),1+k*3,p.z*(1-k));};};
  const finale=dt=>{const f=S.fin+=dt;if(f>3.6&&!S.bang){S.bang=true;folk.clear();G.slowT=1.2;G.sound('boomBig',null,1.8);G.shake(1);G.g.flash?.(1);S.boom=.1;W.towerM.visible=false;for(let i=0;i<60;i++){const a=rnd(TAU),v=rnd(3,16);W.chunk(Math.sin(a),rnd(.5,10),Math.cos(a),Math.sin(a)*v,rnd(4,16),Math.cos(a)*v,rnd(.2,.9),pick([0x5c6368,BK,YL,AR]),i%2);}G.fx.fire(0,.6,0,3,12,2);if(D.core.alive)D.gone(D.core);for(let i=0;i<14;i++)G.dly.push({t:i*.05,f:()=>{const a=rnd(TAU),r=rnd(0,3+i*1.5);G.fx.blast(Math.sin(a)*r,rnd(.5,7),Math.cos(a)*r,rnd(4,8));}});for(let i=0;i<4;i++)G.dly.push({t:i*.1,f:()=>G.fx.add(P.RING,0,.6+i,0,0,0,0,1.5,2,70,6,3,1.2,1)});}
    if(S.boom){S.boom+=dt*46;H.boom=S.boom;for(const e of[...G.enemies])if(e.alive&&!e.craft&&Math.hypot(e.x,e.z)<S.boom){const l=Math.hypot(e.x,e.z)||1;G.kill(e,e.x/l*40,14,e.z/l*40,'boom');}for(let i=0;i<(lite?2:5);i++){const a=rnd(TAU);G.fx.fire(Math.sin(a)*S.boom,rnd(.3,2),Math.cos(a)*S.boom,1.6,3,2);}}
    if(f>6&&G.state==='play'){const n=kills();S.count=n;if(!op.free)G.op={...G.op,pay0:op.pay0??op.pay,pay:Math.round((op.pay0??op.pay)*(.5+Math.min(1,n/600)))};G.sound('countUp');G.win();}};
  // the player going down is not a failure here, once somebody has got away
  G.die=function(){if(S.fin)return;if(S.away||kills()>=150)end();else Object.getPrototypeOf(G).die.call(G);};
  G.orders.gauge(S.ring===2?'Last wall':'Wall',()=>Math.max(0,1-(S.gone||0)/RING[S.ring].lose));
  const M=new THREE.Matrix4(),O=new THREE.Object3D(),col=new THREE.Color();
  return{S,D,end,skip(k){while(S.ring<k){if(!S.back)fallBack();blow();}},
    start(){const p=G.player;p.give(2);p.swap(2);if(!op.free)G.arrive({outdoor:!!C.biome,dust:C.dust});wave();supply(3);},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();S.warn=(S.warn||0)-dt;D.update(dt);ships(dt);boarding(dt);if(S.fin){finale(dt);return;}if(G.cin)return;
      const foes=G.enemies.reduce((n,e)=>n+(e.gone||e.craft?0:1),0),cap=(lite?17:24)+S.ring*2;S.ringT+=dt;S.raidT-=dt;
      if((S.lull-=dt)<0){S.sp-=dt;if(S.q.length&&S.sp<0&&foes<cap){const g=Math.min(S.q.length,cap-foes,3+(S.wave>3)+(Math.random()*2|0));for(let i=0;i<g;i++)spawn(S.q.pop());S.sp=rnd(.9,2)/G.diff.agg;}
        // no long waits: the next wave starts while the last few are still walking in
        if(!S.q.length&&(foes<4||(S.rest+=dt)>16)){S.rest=0;S.lull=S.wave<2?3:4.5;supply(4);if(S.ring===2&&boss&&!boss.alive)boss=null,later(40,()=>bossIn());wave();}}
      // transports
      if(S.away+S.lost<4&&(S.next-=dt)<=0&&!S.back){S.next=42;const s=W.ships.find(s=>s.st==='wait');if(s)launch(s);}
      // the longer a wall stands, the more they throw at it
      if(!S.back&&S.ringT>(S.ring<2?48:45)){S.shellT-=dt;if(S.shellT<0){S.shellT=Math.max(1.6,8-(S.ringT-60)*.06);const L=rings[S.ring].filter(b=>b.alive);if(L.length)shell(pick(L));}}
      if(S.ring<2&&!S.back&&(S.gone||0)>=RING[S.ring].lose)fallBack();
      if(S.back){const p=G.player,inn=Math.max(Math.abs(p.x),Math.abs(p.z))<RING[S.ring+1].r-.6;S.back.t-=dt;if(S.back.t<=0||inn&&(S.back.in=(S.back.in||0)+dt)>.9)blow();}
      if(boss?.alive&&boss.n==='tyrant')for(const b of[...D.T])if(b.soft&&Math.hypot(b.x-boss.x,b.z-boss.z)<4.2)D.hit(b,1e5);
      const k=kills();if(k>=S.mile){G.say(`${S.mile} scrapped`);G.sound('countUp');S.mile+=50;}
      const L=S.away+S.lost<4?`${k} scrapped, next away ${Math.max(0,Math.ceil(S.next))} s`:`${k} scrapped`;if(L!==S.txt){S.txt=L;G.orders.cur?.set({count:S.back?Math.ceil(S.back.t)+' s':L});}},
    present(dt){D.present(dt);folk.present();const m=W.segM;let n=0;for(const L of rings)if(L)for(const b of L){if(!b.alive)continue;b.up=Math.min(1,b.up+dt*2.5);b.hot=Math.max(0,(b.hot||0)-dt*5);O.position.set(b.x,(b.up-1)*1.2,b.z);O.rotation.set(0,b.i%2?HP:0,b.hp<b.max*.5?((b.j%2)*2-1)*.05:0);O.updateMatrix();m.setMatrixAt(n,O.matrix);const w=(1-.55*(1-b.hp/b.max))*(1+b.hot*1.4);m.setColorAt(n,col.setRGB(w,w,w));n++;}m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
      H.step(dt,S.fin?15:S.awe&&H.at>32?8:5);if(W.cityU)W.cityU.on.value=damp(W.cityU.on.value,S.fin?0:S.city??1,.7,dt);
      if(!loop&&S.awe){loop=G.snd.ctx&&G.snd.bank.play('hordeLoop',0,0)||null;}loop?.set(G.state==='play'?.35+.2*S.ring:0);},
    dispose(){delete G.die;document.body.classList.remove('cin');D.dispose();folk.dispose();loop?.stop(.2);G.cin=null;G.alarm=false;}};}
