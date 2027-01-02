// The Widowmaker: a mechanical spider tall enough to walk over the walls of the labyrinth. Model and movement.
// Each of its eight feet plants itself on whatever is under it, floor or wall top, and stays there until the body has moved on.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {clamp,damp,lerp} from '../util.js';
const HP=Math.PI/2,MT=[.55,.42,0],DK=[.75,.5,0],ST=[.95,.25,0],PL=[.1,.6,0],GL=g=>[0,.5,g];
const IR=0x33363a,BK=0x17191c,RU=0x5a2a1a,SV=0x8d9296,RED=0xff2a12,AM=0xff8a2c;
export const L1=5.3,L2=8.9,HIGH=6.6;
// angle from straight ahead, how far out the hip sits, how far out the foot rests, stepping group
const ANG=[.56,1.16,1.86,2.6];
export const LEGS=[];for(let i=0;i<8;i++){const s=i%2?-1:1,k=i>>1,a=ANG[k]*s;LEGS.push({a,s,k,hip:[Math.sin(a)*1.45,.05,Math.cos(a)*1.75],home:[Math.sin(a)*(k===0||k===3?7.2:6.7),Math.cos(a)*(k===0?8.4:k===3?8:7)],g:(k+(s>0?0:1))%2});}

// ---------- the model ----------
export function build(){const p={},J={},N=()=>new Geo(.6);let g;
  // thorax: layered plates over a dark frame
  g=p.body=N();g.box(0,0,0,2.5,1.15,3.3,BK,DK,{b:.25}).box(0,.62,.1,2.9,.5,3.1,IR,MT,{b:.18,t:[.74,.72]}).box(0,.95,-.35,1.5,.4,1.9,RU,MT,{b:.1,t:[.7,.8]}).box(0,-.62,0,1.7,.35,2.6,IR,MT,{b:.12,t:[1.2,1.1]});
  for(const s of[-1,1]){g.box(s*1.38,.12,.1,.34,.7,2.7,IR,MT,{b:.1,rz:s*.25}).box(s*.95,1.02,.75,.42,.22,.9,IR,MT,{b:.06,rz:-s*.2}).cyl(s*.72,1.14,-.9,.13,.16,.8,SV,ST,{rx:-.5,s:12}).cyl(s*.72,1.48,-1.1,.1,.1,.05,BK,PL,{rx:-.5,s:10});for(let i=0;i<4;i++)g.box(s*1.57,.14,-.8+i*.55,.05,.3,.2,AM,GL(1.1),{b:.01,rz:s*.25});}
  for(let i=0;i<5;i++)g.box(0,1.18,-1.05+i*.34,.9-i*.06,.12,.1,BK,DK,{b:.02});
  for(const[a]of LEGS.map(l=>[l.a]))g.ball(Math.sin(a)*1.42,.02,Math.cos(a)*1.72,.52,BK,DK,{s:12,t:8});
  J.body=['',0,HIGH,0];
  // heart: the furnace underneath
  g=p.heart=N();g.ring(0,0,0,.62,.14,SV,ST,{rx:HP,s:24}).ball(0,.04,0,.5,RED,GL(2.6),{s:16,t:10,sc:[1,.6,1]});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.cos(a)*.5,-.08,Math.sin(a)*.5,.34,.1,.1,BK,DK,{ry:-a,b:.02});}J.heart=['body',0,-.86,-.2];
  // abdomen, with the red hourglass that gives it its name
  g=p.abd=N();g.ball(0,.25,-1.9,1.75,IR,MT,{s:20,t:14,sc:[1,.86,1.28]}).box(0,.1,-.15,1.1,.8,.9,BK,DK,{b:.12});
  for(let i=0;i<5;i++){const z=-.5-i*.72,r=[1.25,1.62,1.74,1.6,1.15][i];g.ring(0,.25,z,r*.93,.13,i%2?BK:RU,MT,{s:24});}
  for(const s of[-1,1]){g.cyl(s*.95,1.35,-1.7,.16,.2,1.1,SV,ST,{rx:-.7,s:12}).cyl(s*.95,1.78,-2.06,.12,.12,.04,0x050505,PL,{rx:-.7,s:10});g.box(s*1.25,.35,-3,.2,.5,.9,BK,DK,{b:.05,ry:s*.45});}
  g.box(0,-1.02,-2.35,.95,.16,.55,RED,GL(2.4),{b:.02,t:[.25,1]}).box(0,-1.1,-1.65,.95,.16,.55,RED,GL(2.4),{b:.02,rx:Math.PI,t:[.25,1]});
  g.cyl(0,-.15,-4.15,.1,.38,.9,BK,DK,{rx:-HP+.35,s:10});J.abd=['body',0,.2,-1.75];
  g=p.mortar=N();g.cyl(0,.1,0,.62,.75,.45,BK,DK,{s:16}).box(0,.45,0,1.3,.5,1.1,IR,MT,{b:.1});for(let i=0;i<4;i++){const x=(i%2-.5)*.62,z=((i>>1)-.5)*.5;g.cyl(x,.95,z,.2,.22,.9,SV,ST,{s:12}).cyl(x,1.41,z,.15,.15,.02,0xff6018,GL(1.4),{s:10});}J.mortar=['abd',0,1.62,-1.75];
  // head: a wedge with eight lamps for eyes, and cutters beneath
  g=p.head=N();g.box(0,0,.45,1.5,.85,1.3,IR,MT,{b:.16,t:[.72,.7,0,-.12]}).box(0,-.35,.6,1.1,.4,1,BK,DK,{b:.08}).box(0,.42,.35,.8,.18,.9,RU,MT,{b:.05});for(const s of[-1,1])g.box(s*.78,.05,.35,.16,.55,.9,BK,DK,{b:.05}).cyl(s*.5,.65,.05,.015,.03,1,SV,ST,{rx:-.4,rz:-s*.3,s:5});J.head=['body',0,-.15,1.6];
  g=p.eye=N();for(const[x,y,r,z]of[[.24,.06,.2,1.1],[.58,.14,.13,1.02],[.3,.38,.11,.94],[.66,-.14,.09,1.03]])for(const s of[-1,1])g.cyl(s*x,y,z-.06,r*1.3,r*1.4,.14,BK,DK,{rx:HP,s:14}).ball(s*x,y,z,r,RED,GL(5),{s:12,t:8});J.eye=['head',0,0,0];
  const jaw=s=>{const q=N();q.cyl(0,0,0,.16,.16,.4,SV,ST,{s:10}).box(0,-.35,.3,.22,.75,.3,IR,MT,{b:.05,rx:-.7}).box(-s*.1,-.85,.62,.14,.8,.22,SV,ST,{b:.03,rx:-.25,rz:-s*.3,t:[1,1]}).cyl(-s*.24,-1.32,.7,.09,.01,.4,SV,ST,{rx:-.1,rz:-s*.3,s:6});return q;};p.jawL=jaw(1);p.jawR=jaw(-1);J.jawL=['head',.42,-.4,.85];J.jawR=['head',-.42,-.4,.85];
  // miniguns slung under the shoulders
  g=p.gunL=p.gunR=N();g.ball(0,0,0,.42,BK,DK,{s:12,t:8}).box(0,-.45,.2,.62,.66,1.5,IR,MT,{b:.1}).box(0,-.45,-.7,.5,.5,.5,RU,MT,{b:.08}).cyl(0,-.95,.1,.42,.42,.55,BK,DK,{rz:HP,s:16}).ring(0,-.45,1,.36,.07,SV,ST,{s:18});for(let i=0;i<3;i++)g.box(.33,-.3-i*.14,.3,.03,.06,.7,AM,GL(.8),{b:.005}).box(-.33,-.3-i*.14,.3,.03,.06,.7,AM,GL(.8),{b:.005});
  g=p.barL=p.barR=N();g.cyl(0,0,.1,.3,.3,.2,BK,DK,{rx:HP,s:16}).cyl(0,0,1,.07,.07,1.8,BK,DK,{rx:HP,s:8});for(let i=0;i<6;i++){const a=i*1.047;g.cyl(Math.cos(a)*.21,Math.sin(a)*.21,1.05,.055,.06,2,SV,ST,{rx:HP,s:8});}g.cyl(0,0,1.35,.29,.29,.1,BK,DK,{rx:HP,s:16}).cyl(0,0,2,.3,.28,.16,BK,DK,{rx:HP,s:16});
  J.gunL=['body',1.25,-.75,1.35];J.gunR=['body',-1.25,-.75,1.35];J.barL=['gunL',0,-.45,1];J.barR=['gunR',0,-.45,1];
  // legs: the same two pieces eight times over
  const u=N();u.cyl(0,0,0,.42,.42,.62,BK,DK,{rz:HP,s:14}).box(0,-L1*.48,-.02,.52,L1*.9,.66,IR,MT,{b:.1,t:[1.25,1.3]}).box(0,-L1*.42,.36,.34,L1*.62,.2,RU,MT,{b:.05}).cyl(.34,-L1*.36,0,.09,.09,L1*.5,SV,ST,{s:8}).cyl(.34,-L1*.68,0,.055,.055,L1*.4,SV,ST,{s:8}).cyl(-.34,-L1*.36,0,.09,.09,L1*.5,SV,ST,{s:8}).cyl(-.34,-L1*.68,0,.055,.055,L1*.4,SV,ST,{s:8}).box(0,-L1*.2,-.38,.3,.7,.14,BK,DK,{b:.03}).box(0,-L1*.45,.48,.07,L1*.4,.03,RED,GL(1),{b:.005});
  const l=N();l.cyl(0,0,0,.46,.46,.66,BK,DK,{rz:HP,s:14}).cyl(0,0,0,.15,.15,.74,AM,GL(.6),{rz:HP,s:12}).box(0,-L2*.22,0,.46,L2*.42,.54,IR,MT,{b:.09,t:[1.1,1.25]}).box(0,-L2*.22,.3,.24,L2*.3,.14,RU,MT,{b:.04}).box(0,-L2*.55,0,.3,L2*.3,.34,BK,DK,{b:.05,t:[1.3,1.4]}).cyl(0,-L2*.68,0,.2,.2,.3,SV,ST,{s:10}).cyl(0,-L2*.845,0,.17,.03,L2*.31,SV,ST,{s:8});for(let i=0;i<3;i++)l.box(0,-L2*.1-i*.55,-.33,.28,.1,.16,BK,DK,{b:.02,rx:.5});
  for(let i=0;i<8;i++){p['u'+i]=u;p['l'+i]=l;J['u'+i]=['body',...LEGS[i].hip];J['l'+i]=['u'+i,0,-L1,0];}
  return{p,J,kind:'dino',pose,turn:-.6};}

// ---------- movement ----------
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),UP=V().set(0,1,0),a=V(),b=V(),c=V(),H=V(),F=V(),T=V(),D1=V(),D2=V(),PO=V(),Z=V(),q1=Q(),bq=Q(),P=Q(),mt=new THREE.Matrix4(),im=new THREE.Matrix4();
function bone(o,dir,pole,P){b.copy(dir).negate().normalize();c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();a.crossVectors(b,c);mt.makeBasis(a,b,c);q1.setFromRotationMatrix(mt);o.quaternion.copy(P).invert().multiply(q1);P.copy(q1);}
function two(s,t,l1,l2,pole){T.subVectors(t,s);const L=clamp(T.length(),l2-l1+.05,(l1+l2)*.998);T.normalize();const k=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),h=Math.sqrt(1-k*k);PO.copy(pole).addScaledVector(T,-pole.dot(T)).normalize();D1.copy(T).multiplyScalar(k).addScaledVector(PO,h);D2.copy(T).multiplyScalar(L).addScaledVector(D1,-l1).normalize();}
/* st.dn says what it is doing: y body height, hy/hp head turn, mand cutters, spin guns firing, gy/gp gun aim, pitch, roll, curl 0..1 legs folding in,
   hang legs dangling, leg {i:[x,y,z]} feet that are somewhere particular, heat, out eyes dark. st.gnd(x,z) is the height of whatever is underfoot */
function pose(r,st,dt){st.gnd??=()=>0;const o=r.o,dn=st.dn||{},s=Math.sin(st.yaw),q=Math.cos(st.yaw),sp=Math.hypot(st.vx,st.vz);r.flash=Math.max(0,r.flash-dt*9);r.land??=[];r.bt=(r.bt||0)+dt;
  r.ft??=LEGS.map(()=>({x:1e9,y:0,z:0,t:1}));const busy=[0,0];r.ft.forEach((f,i)=>{if(f.t<1)busy[LEGS[i].g]++;});const dur=clamp(1.5/Math.max(sp,1),.13,.34),hang=dn.hang||0,curl=dn.curl||0;let avg=0;
  LEGS.forEach((L,i)=>{const f=r.ft[i],hx=st.x+L.home[0]*q+L.home[1]*s+st.vx*dur*1.6,hz=st.z-L.home[0]*s+L.home[1]*q+st.vz*dur*1.6,set=dn.leg?.[i];if(f.x>1e8||hang>.5){f.x=hx;f.z=hz;f.y=st.gnd(hx,hz);f.t=1;}
    const e=Math.hypot(f.x-hx,f.z-hz);if(e>16){f.x=hx;f.z=hz;}
    if(set){f.w=Math.min(1,(f.w||0)+dt*(dn.quick||6));f.sx=damp(f.sx??f.x,set[0],dn.quick?30:11,dt);f.sy=damp(f.sy??f.y,set[1],dn.quick?30:11,dt);f.sz=damp(f.sz??f.z,set[2],dn.quick?30:11,dt);}
    else if(f.w>0){if(f.w===1){f.x=f.sx;f.z=f.sz;}f.w=0;f.t=0;f.ax=f.sx;f.ay=f.sy;f.az=f.sz;f.sx=undefined;f.sy=undefined;f.sz=undefined;}
    else if(f.t>=1&&e>(sp>.5?1.9:1.2)&&(!busy[1-L.g]||e>5)&&!hang&&!dn.fix){f.t=0;f.ax=f.x;f.ay=f.y;f.az=f.z;busy[L.g]++;}
    if(f.t<1){f.t=Math.min(1,f.t+dt/dur);const k=f.t,w=k*k*(3-2*k),g=st.gnd(hx,hz);f.x=lerp(f.ax,hx,w);f.z=lerp(f.az,hz,w);f.y=lerp(f.ay,g,w)+Math.sin(k*Math.PI)*(1.5+Math.abs(g-f.ay)*.4);if(f.t>=1){f.y=g;r.land.push({x:f.x,y:g,z:f.z,i});}}
    else if(!f.w)f.y=damp(f.y,st.gnd(f.x,f.z),14,dt);avg+=f.y/8;});
  r.root.position.set(st.x,st.y,st.z);r.root.quaternion.setFromAxisAngle(UP,st.yaw);r.root.updateMatrixWorld(true);im.copy(r.root.matrixWorld).invert();
  const sw=r.ft.reduce((n,f,i)=>n+(f.t<1?Math.sin(f.t*3.14)*LEGS[i].s:0),0);r.sw=damp(r.sw||0,sw,8,dt);r.by=damp(r.by??HIGH,(dn.y??HIGH)+avg*.3*(1-curl),dn.fast?12:5,dt);
  o.body.position.set(-r.sw*.06,r.by+Math.sin(r.bt*1.3)*.09,0);r.pt=damp(r.pt||0,dn.pitch||0,7,dt);r.rl=damp(r.rl||0,dn.roll||0,6,dt);o.body.rotation.set(r.pt+Math.sin(r.bt*.9)*.02,0,r.rl+r.sw*.025);bq.copy(o.body.quaternion);
  LEGS.forEach((L,i)=>{const f=r.ft[i],U=o['u'+i],lo=o['l'+i],w=f.w||0;H.fromArray(L.hip).applyQuaternion(bq).add(o.body.position);
    if(w>0)F.set(lerp(f.x,f.sx,w),lerp(f.y,f.sy,w),lerp(f.z,f.sz,w)).applyMatrix4(im);else F.set(f.x,f.y,f.z).applyMatrix4(im);
    if(hang){const k=Math.sin(r.bt*2.3+i*1.7)*.5+(dn.kick?Math.sin(r.bt*17+i*2.1)*1.4:0);a.set(L.home[0]*.62+k*.4,r.by-5.2+k,L.home[1]*.62);F.lerp(a,hang);}
    if(curl){a.set(Math.sin(L.a)*1.9,r.by-2.1+(i%3)*.3,Math.cos(L.a)*2.1);F.lerp(a,curl);}
    Z.set(Math.sin(L.a)*.35,1,Math.cos(L.a)*.35);two(H,F,L1,L2,Z);Z.set(Math.sin(L.a),.35,Math.cos(L.a));P.copy(bq);const d2=T.copy(D2).clone();bone(U,D1,Z,P);bone(lo,d2,Z,P);});
  const fl=dn.flail?Math.sin(r.bt*19)*.3:0;r.hy=damp(r.hy||0,clamp(dn.hy||0,-1.1,1.1),8,dt);r.hp=damp(r.hp||0,clamp(dn.hp||0,-.4,1),8,dt);o.head.rotation.set(r.hp,r.hy+fl,(dn.cock||0)+fl*.5);r.md=damp(r.md||0,dn.mand||0,16,dt);const m=r.md*.55+.05*Math.sin(r.bt*3.1);o.jawL.rotation.set(-m*.6,0,m);o.jawR.rotation.set(-m*.6,0,-m);
  o.abd.rotation.set(-.12+Math.sin(r.bt*1.1)*.03+(dn.abd||0),-r.sw*.03+fl*.4,0);r.gs=damp(r.gs||0,dn.spin||0,3.5,dt);r.ga=(r.ga||0)+dt*r.gs*34;o.barL.rotation.z=r.ga;o.barR.rotation.z=-r.ga;for(const n of['L','R'])o['gun'+n].rotation.set(dn.gp||0,clamp(dn.gy||0,-1.3,1.3),0);
  const hot=r.hot??={},k=dn.heat||0;hot.eye=dn.out?.05:1+k*.8;hot.heart=.7+.3*Math.sin(r.bt*4)+k*2;r.root.updateMatrixWorld(true);}
