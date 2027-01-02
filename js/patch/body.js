// A body made of other robots. Any part of any robot can be bolted to its bones, one at a time, and come off again.
//   const r=G.bots.make('patch')            bones only: pelvis, torso, head, heart, two legs, six arms (even ones on its left)
//   const b=new Body(G,r)                   b.arm(i,'blade'), b.leg(i,'trooper'), b.lump('hunter') and so on fill it with parts
//   b.draw(flash)                           after pose(); parts still flying in are drawn on their way
// The patch kind also has a few parts of its own, torn from a ship: girder, claw, hull plate, foot, ribs, heart.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {SKIN} from '../skins.js';
import {KIND,addKind} from '../robots.js';
import {clamp,damp,rnd,pick} from '../util.js';
import {P} from '../fx.js';
const HP=Math.PI/2,MT=[.45,.5,0],DK=[.75,.45,0],CH=[.95,.28,0],GL=g=>[0,.5,g],RED=0x7a2a1c,STEEL=0x565b5e,BK=0x1d1f21,YEL=0x92701e;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),a=V(),b=V(),c=V(),T=V(),D1=V(),D2=V(),PO=V(),s1=V(),t1=V(),p1=V(),z1=V(),mt=new THREE.Matrix4(),m2=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),e1=new THREE.Euler(),ONE=V(1,1,1);
export const ARMS=6,L1=1.05,L2=1.05,LEG=1.42;

// ---------- its own parts ----------
const girder=(g,L,w=.17)=>{for(const x of[-1,1])g.box(x*w,-L/2,0,.07,L+.1,w*1.9,RED,MT,{b:.015});for(let i=0;i<4;i++)g.box(0,-(i+.5)*L/4,0,w*2.1,.06,w*1.1,STEEL,DK,{b:.01,rz:i%2?.6:-.6});g.cyl(0,0,0,.19,.19,.5,BK,DK,{rz:HP,s:16}).cyl(0,0,0,.1,.1,.58,STEEL,CH,{rz:HP,s:12}).cyl(w*.2,-L*.45,-.2,.05,.05,L*.8,0xa9adb0,CH,{s:10}).cyl(w*.2,-L*.3,-.2,.075,.075,L*.5,BK,DK,{s:12});return g;};
const PARTS={
  girder:g=>girder(g,1.05),shin:g=>girder(g,1.42,.15),
  // a cargo grab: three hooked fingers on a winch block
  claw(g){girder(g,.7,.14);g.box(0,-.78,0,.52,.34,.5,YEL,MT,{b:.06}).cyl(0,-.66,0,.3,.34,.14,BK,DK,{s:18});for(let i=0;i<3;i++){const k=i*2.094+.5,X=Math.sin(k),Z=Math.cos(k);g.box(X*.34,-1.1,Z*.34,.15,.56,.13,RED,MT,{b:.03,ry:k,rx:-.42}).box(X*.4,-1.5,Z*.4,.13,.48,.11,STEEL,CH,{b:.025,ry:k,rx:.35,t:[.9,.9]}).cyl(X*.33,-.93,Z*.33,.08,.08,.22,BK,DK,{ry:k,rz:HP,s:10});}},
  foot(g){g.box(0,.02,.12,.5,.2,.95,RED,MT,{b:.05,t:[.8,.8]}).box(0,-.1,.14,.6,.12,1.1,BK,DK,{b:.03}).cyl(0,.12,0,.17,.17,.5,STEEL,CH,{rz:HP,s:14});for(const x of[-.18,.18])g.box(x,-.08,.72,.14,.13,.22,STEEL,CH,{b:.02});},
  // spine and ribs, open at the front so the heart shows
  ribs(g){g.box(0,.55,-.34,.26,1.6,.24,BK,DK,{b:.05});for(let i=0;i<7;i++)g.box(0,-.1+i*.22,-.46,.34,.12,.14,STEEL,CH,{b:.02});for(let i=0;i<4;i++){const y=.1+i*.3,R=.52+.1*Math.sin(i*1.1);for(const s of[-1,1])for(let k=0;k<5;k++){const t=-2.5+k*.5;g.box(s*-Math.sin(t)*R,y-k*.03,Math.cos(t)*R*.85,.3,.09,.07,i%2?0x3f4346:0x54392e,DK,{b:.015,ry:s*-t});}}
    g.box(0,1.28,-.1,1.5,.16,.26,RED,MT,{b:.04}).cyl(0,1.28,-.1,.12,.12,2.2,STEEL,CH,{rz:HP,s:12}).cyl(0,-.22,-.05,.38,.3,.26,BK,DK,{s:18});for(const s of[-1,1])g.add(new THREE.TorusGeometry(.42,.045,6,14,3.4),s*.6,1.1,-.12,0x141517,[.05,.7,0],.3,s*.6,0).add(new THREE.TorusGeometry(.34,.035,6,12,3.6),s*.35,.1,-.3,0x5a1c14,[.05,.7,0],1.1,s*.4,.5);},
  heart(g){g.ball(0,0,0,.25,0xff5a1c,GL(4.5),{s:20,t:14});for(const r of[0,1.05,2.1])g.ring(0,0,0,.3,.03,STEEL,CH,{ry:r,s:24});g.ring(0,0,0,.33,.045,BK,DK,{rx:HP,s:26}).cyl(0,.33,0,.08,.12,.14,BK,DK,{s:12}).cyl(0,-.33,0,.12,.08,.14,BK,DK,{s:12});for(let i=0;i<4;i++){const k=i*1.571+.4;g.cyl(Math.cos(k)*.3,0,Math.sin(k)*.3,.03,.03,.5,0x8a3a20,CH,{s:8});}},
  // armour over the heart, cut out of a bulkhead
  plate(g){g.box(0,0,0,.95,.9,.1,STEEL,MT,{b:.03,t:[.85,1]}).box(0,0,.06,.6,.55,.05,RED,MT,{b:.02});for(const x of[-1,1])for(const y of[-1,1])g.cyl(x*.38,y*.35,.06,.045,.045,.05,0x9a9da0,CH,{rx:HP,s:8});g.box(.05,0,.095,.5,.09,.01,YEL,MT,{b:.002,rz:.5}).box(-.12,-.06,.095,.4,.09,.01,YEL,MT,{b:.002,rz:.5});},
  hull(g){g.box(0,0,0,1.35,1.5,.16,0x4b5154,MT,{b:.04,t:[.8,1,.1,0]}).box(.1,.2,.1,.9,.5,.08,0x363b3e,MT,{b:.02}).box(-.2,-.45,.1,.6,.35,.06,RED,MT,{b:.02});for(let i=0;i<5;i++)g.box(-.5+i*.24,.74,0,.1,.18+.1*(i%3),.1,0x2a2d2f,DK,{b:.01,rz:(i%2-.5)*.5});g.box(.45,-.3,.1,.08,.8,.05,0xff9a4a,GL(.8),{b:.01});},
  tube:g=>g.add(new THREE.TorusGeometry(.5,.05,7,16,3.3),0,0,0,0x17181a,[.05,.65,0]).cyl(.5,-.02,0,.08,.08,.12,STEEL,CH,{s:10}).cyl(-.48,-.1,0,.08,.08,.12,STEEL,CH,{s:10})};
const SHOULDER=[[1.12,1.12,-.02],[-1.12,1.12,-.02],[1.2,.42,-.12],[-1.2,.42,-.12],[.62,1.5,-.42],[-.62,1.5,-.42]];
const J={pelvis:['',0,2.95,0],torso:['pelvis',0,.3,0],head:['torso',0,1.42,.28],heart:['torso',0,.62,.3],plate:['torso',0,.6,.74]};
for(let i=0;i<2;i++){const s=i?-1:1;J['th'+i]=['pelvis',s*.5,-.05,0];J['sh'+i]=['th'+i,0,-LEG,0];J['ft'+i]=['sh'+i,0,-LEG,0];}
for(let i=0;i<ARMS;i++){J['ua'+i]=['torso',...SHOULDER[i]];J['fa'+i]=['ua'+i,0,-L1,0];}
// one more entry for each extra part, so that Bots builds it
for(const q of['hull','tube','claw','foot','shin'])J['x_'+q]=['',0,-500,0];
// mat: the robots' shared armour, for parts that are not cut from a skinned model
export function addPatch(mat){if(KIND.patch)return;addKind('patch',()=>{const g={},p={};for(const k in PARTS){const q=new Geo(1.1);PARTS[k](q);g[k]=q.build();}
    // the limbs here are only for the small scan on the boss bar, borrowed from a big robot. In play the body is drawn part by part
    const S=SKIN.crusher,skin=(q,s)=>{const r=S.far[q].toNonIndexed();r.scale(s,s,s);r.userData.mat=S.mat;return r;};
    Object.assign(p,{pelvis:skin('pelvis',2.7),torso:g.ribs,head:skin('head',2.7),heart:g.heart,plate:g.plate});
    for(let i=0;i<2;i++){const n=i?'R':'L';p['th'+i]=skin('th'+n,3.3);p['sh'+i]=skin('sh'+n,3.1);p['ft'+i]=skin('ft'+n,2.6);}
    for(let i=0;i<ARMS;i++){p['ua'+i]=g.girder;p['fa'+i]=skin(i%2?'faR':'faL',i<2?2.7:2.1);}
    for(const q of['hull','tube','claw','foot','shin'])p['x_'+q]=g[q];
    for(const q in p)p[q].userData.mat??=mat;return{p,J,kind:'craft',pose};},7);}

// ---------- which robot gives which weapon ----------
// kind of robot -> the arm it becomes. saw: robots cut up with the Buzzkill
export const WEAPON={trooper:'gun',hunter:'shot',reaper:'blade',heavy:'rocket',crusher:'fist',grinder:'wheel',wasp:'gat',saw:'saw',ship:'claw',foreman:'saw',marauder:'rocket'};
export const NAME={gun:'Gun arm',shot:'Shotgun arm',blade:'Blade arm',rocket:'Rocket arm',fist:'Fist',wheel:'Wheel arm',gat:'Gatling arm',saw:'Saw arm',claw:'Crane claw'};
const BIPED=/trooper|hunter|reaper|heavy|crusher/,donor=k=>BIPED.test(k)?k:k==='foreman'||k==='saw'?'reaper':'crusher';
const LUMPS=[['torso',.46,.18,.34,.1,.35,-.35,1.75],['torso',-.48,.14,.32,.15,-.3,.4,1.7],['torso',.05,.25,-.5,0,3.1,.2,1.9],['torso',.78,.98,-.1,.2,.5,-1,1.5],['torso',-.8,.94,-.12,.1,-.6,.95,1.55],['pelvis2',.1,-.05,.16,3.0,.2,.1,1.6],['torso',.36,.8,-.5,-.2,2.6,-.5,1.5],['torso',-.4,.7,-.52,-.1,3.5,.6,1.55],['pelvis2',.4,-.3,-.12,.3,1.2,-1.3,1.3],['pelvis2',-.42,-.3,-.1,.2,-1.3,1.2,1.35]];
const HEADS=[[.82,1.42,.1,.1,.5,-.4],[-.86,1.36,.12,.2,-.5,.5],[.62,.02,.62,.5,.4,-.9],[-.6,.1,.6,.3,-.4,1],[.1,1.25,-.66,-.3,3.1,0],[.98,.3,.1,.1,1.3,-1.2],[-.98,.25,.1,.1,-1.3,1.2]];
const HUE=[[1,1,1],[1.12,.94,.84],[.82,.9,.98],[1.15,1.02,.78],[.86,.96,.84],[1.2,.8,.72]];

export class Body{
  constructor(G,r){this.G=G;this.r=r;this.a=[];this.arms=[];this.nl=0;this.nh=0;this.sa=0;this.far=false;this.seams=[];r.R=this;}
  // n,p: whose part. bone: where it goes. The rest is its place on that bone. from: {x,y,z} makes it fly in from there
  add(n,p,bone,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,o={}){if(!this.G.bots.kind(n).mesh[0][p])return null;const q={n,p,b:bone,m:new THREE.Matrix4().compose(a.set(x,y,z),q1.setFromEuler(e1.set(rx,ry,rz)),b.set(s,s,s)),s,c:pick(HUE),k:1,...o};
    if(o.from){q.k=0;q.d=o.wait||0;q.q0=new THREE.Quaternion().setFromEuler(e1.set(rnd(6),rnd(6),rnd(6)));q.T=rnd(.55,.85);q.s0=this.G.bots.kind(n).s0||1.2;}this.a.push(q);return q;}
  core(o){this.add('patch','torso','torso',0,0,0,0,0,0,1,o);this.add('patch','heart','heart',0,0,0,0,0,0,1,{...o,heart:1,c:[1,1,1]});this.add('patch','x_tube','torso',.55,.9,-.3,.6,.3,-.4,.9,o);this.add('patch','x_tube','torso',-.5,.85,-.35,.4,-.4,.5,.9,o);this.add('patch','x_tube','torso',0,.1,.25,1.2,0,3.1,.8,o);}
  chest(o){this.add('patch','plate','plate',0,0,0,0,0,0,1,{...o,plate:1});}
  leg(i,k,o={}){const n=i?'R':'L';if(k==='ship'){this.add('patch','x_shin','th'+i,0,0,0,0,0,0,1,o);this.add('patch','x_shin','sh'+i,0,0,0,0,0,0,1,o);this.add('patch','x_foot','ft'+i,0,0,0,0,0,0,1,o);return;}
    const d=donor(k),R=SKIN[d].rig;this.add(d,'th'+n,'th'+i,0,0,0,0,0,0,LEG/R.th*.94,o);this.add(d,'sh'+n,'sh'+i,0,0,0,0,0,0,LEG/R.sh*.98,o);this.add(d,'ft'+n,'ft'+i,0,0,.02,0,0,0,2.7,o);this.add(d,'pelvis','pelvis',(i?-1:1)*.16,-.02,0,0,i?-.3:.3,0,2.5,o);}
  head(k,o={}){const d=SKIN[k]?.geo.head?k:'hunter';this.drop(q=>q.face);this.add(d,'head','head',0,0,0,0,0,0,2.75,{...o,face:1});}
  // another body welded on
  lump(k,o={}){const L=LUMPS[this.nl++];if(!L)return false;const d=donor(k);if(k==='grinder'&&this.nl>2)this.add('grinder','body','torso',L[1],L[2],L[3]*1.3,.4,L[5],L[6],.55,o);else if(k==='wasp')this.add('wasp','body','torso',L[1],L[2]+.2,L[3]*1.2,L[4],L[5],L[6],.5,o);else this.add(d,'torso',L[0]==='torso'?'torso':'pelvis',...L.slice(1,4),...L.slice(4,7),L[7],o);
    const h=HEADS[this.nh++];if(h&&SKIN[k]?.geo.head)this.add(k,'head','torso',...h,1.9,{...o,wait:(o.wait||0)+.15});return true;}
  // patched with the ship's own hull
  hull(i,o={}){const L=[[.95,.95,.1,.1,1.1,-.5],[-.98,.9,.05,.1,-1.2,.5],[0,.7,-.72,.1,3.1,.1],[.5,-.1,-.45,.2,2.4,.3]][i%4];this.add('patch','x_hull','torso',...L,.72,o);}
  wings(o={}){for(const s of[1,-1]){const n=s>0?'L':'R';this.add('wasp','w'+n,'torso',s*.75,1.25,-.62,.5,s*.4,s*.5,.95,{...o,wing:1});this.add('wasp','r'+n,'torso',s*.95,1.0,-.75,.5,s*.4,s*.5,.95,{...o,wing:1,spin:[0,.982,.186,s*26]});}}
  arm(i,w,o={}){const n=i%2?'R':'L',sd=i%2?-1:1,A={arm:i,...o},u='ua'+i,f='fa'+i,up=(k,x=1)=>this.add(k,'ua'+n,u,0,0,0,0,0,0,L1/SKIN[k].rig.ua*.94*x,A),fo=(k,s)=>this.add(k,'fa'+n,f,0,0,0,0,0,0,s,A);this.drop(q=>q.arm===i);
    if(w==='blade'){up('reaper');fo('reaper',2.5);}
    else if(w==='saw'){up('reaper');this.add('foreman','faL',f,0,0,0,0,0,0,2.1,A);this.add('foreman','saw',f,-.008,-1.61,-.008,0,0,0,2.5,{...A,spin:[.7752,-.0362,-.6306,22]});}
    else if(w==='gun'){up('trooper');fo('trooper',2.6);for(let k=0;k<3;k++){const t=k*2.094;this.add('trooper','gun',f,Math.sin(t)*.17,-.12-k*.06,.14+Math.cos(t)*.17,0,t,0,2.1,A);}}
    else if(w==='shot'){up('hunter');fo('hunter',2.5);for(const k of[-1,1])this.add('hunter','gun',f,k*.14,-.1,.12,0,k*.3,0,2,A);}
    else if(w==='rocket'){up('heavy',.9);this.add('heavy','faR',f,0,0,0,0,0,0,2.1,A);}
    else if(w==='fist'){up('crusher');fo('crusher',2.9);}
    else if(w==='wheel'){up('heavy',.9);fo('crusher',2);this.add('grinder','wheel',f,sd*.1,-1.5,0,0,0,0,.95,{...A,wheel:1,spin:[1,0,0,14]});}
    else if(w==='gat'){up('trooper');fo('trooper',2.6);this.add('wasp','gat',f,0,-.95,.1,HP,0,0,2,{...A,spin:[0,0,1,9]});this.add('wasp','wL',f,sd*.16,-.45,-.1,1.2,0,sd*1.5,.4,A);}
    else{this.add('patch','ua0',u,0,0,0,0,0,0,1,A);this.add('patch','x_claw',f,0,0,0,0,0,0,1.15,A);}
    return this.arms[i]={i,w,cur:this.arms[i]?.cur||V(sd*1.4,0,.6),t:V(sd*1.3,.1,.7),k:9,aim:0,rec:0,on:true};}
  drop(f){const L=this.a.filter(f);if(L.length)this.a=this.a.filter(q=>!f(q));return L;}
  where(q,o){return o.multiplyMatrices(this.r.o[q.b].matrixWorld,q.m);}
  // turn bolted-on parts back into loose wreckage
  shed(L,x,y,z,sp=6,life){const G=this.G;for(const q of L){if(q.k<.3)continue;this.where(q,mt).decompose(a,q1,b);const d=c.set(a.x-x,(a.y-y)*.6+1,a.z-z).normalize();G.parts.push({n:q.n,p:q.p,x:a.x,y:Math.max(.3,a.y),z:a.z,vx:d.x*sp*rnd(.5,1.2),vy:d.y*sp*rnd(.6,1.3)+2,vz:d.z*sp*rnd(.5,1.2),w:V(rnd(-7,7),rnd(-7,7),rnd(-7,7)),q:q1.clone(),s:b.x,r:.16/Math.max(.6,b.x/2),l:life||rnd(8,13),clk:1});}}
  draw(dt,fl=0,hot=1){const G=this.G,B=G.bots,fx=G.fx,o=this.r.o,l=this.far?1:0,T=this.time=(this.time||0)+dt;
    for(const q of this.a){this.where(q,mt);if(q.spin){q.w=(q.w||0)+dt*q.spin[3]*(q.fast||1);mt.multiply(m2.makeRotationFromQuaternion(q2.setFromAxisAngle(a.set(q.spin[0],q.spin[1],q.spin[2]),q.w)));}
      if(q.k<1){if(q.d>0){q.d-=dt;}else q.k=Math.min(1,q.k+dt/q.T);const k=q.k*q.k*(3-2*q.k),h=1-k;mt.decompose(a,q1,b);const S=b.x;if(q.k===0)continue;
        a.lerp(c.set(q.from.x,q.from.y,q.from.z),h);a.y+=Math.sin(k*3.14)*1.6;const w=h*5;a.x+=Math.sin(k*7+q.T*40)*w*.12;a.z+=Math.cos(k*7+q.T*40)*w*.12;q1.slerp(q.q0,h);const s=q.s0+(S-q.s0)*k;mt.compose(a,q1,b.set(s,s,s));
        if(dt){fx.add(P.GLOW,a.x,a.y,a.z,0,0,0,.14,.5*s*.5,.05,5,1.8,.5);if(Math.random()<dt*14){t1.setFromMatrixPosition(o.heart.matrixWorld);fx.bolt(t1.x,t1.y,t1.z,a.x,a.y,a.z);}}
        if(q.k>=1){this.where(q,m2);a.setFromMatrixPosition(m2);fx.sparks(a.x,a.y,a.z,0,.3,0,9,[1,.6,.2],6);fx.add(P.FLASH,a.x,a.y,a.z,0,0,0,.06,.9,.5,6,3.4,1.4);this.weld=(this.weld||0)+1;q.wt=1.2;}}
      const g=(.92+(q.wt>0?(q.wt-=dt*.8)*1.6:0))*(1+fl*3.2);if(q.heart){const h=hot*(.75+.35*Math.sin(T*6));B.put(q.n,q.p,mt,h,h,h,l);}else B.put(q.n,q.p,mt,q.c[0]*g*(q.t?.[0]||1),q.c[1]*g*(q.t?.[1]||1),q.c[2]*g*(q.t?.[2]||1),l);}}
}

// ---------- movement ----------
function limb(o,dir,pole,pq){b.copy(dir).negate().normalize();c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();if(c.lengthSq()<.5)c.set(1,0,0).addScaledVector(b,-b.x).normalize();a.crossVectors(b,c);m2.makeBasis(a,b,c);o.quaternion.setFromRotationMatrix(m2);if(pq)o.quaternion.premultiply(q3.copy(pq).invert());}
function ik(o1,o2,s,t,l1,l2,pole,zref){T.subVectors(t,s);let L=clamp(T.length(),Math.abs(l1-l2)+.12,(l1+l2)*.996);if(T.lengthSq()<1e-6)T.set(0,-1,0);T.normalize();const k=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),h=Math.sqrt(Math.max(0,1-k*k));PO.copy(pole).addScaledVector(T,-pole.dot(T)).normalize();
  D1.copy(T).multiplyScalar(k).addScaledVector(PO,h);D2.copy(T).multiplyScalar(L).addScaledVector(D1,-l1).normalize();limb(o1,D1,zref);limb(o2,D2,zref,o1.quaternion);}
// st: x y z yaw vx vz aim, hip (height), lean, roll, twist, drag (0 to 1: on the floor), still
export function pose(r,st,dt){const o=r.o,R=r.R,s=r.root.scale.x,sy=Math.sin(st.yaw),cy=Math.cos(st.yaw),lf=(st.vx*sy+st.vz*cy)/s,ls=(st.vx*cy-st.vz*sy)/s,sp=Math.hypot(lf,ls),dn=st.dn||{};r.root.rotation.set(0,st.yaw,0);r.root.position.set(st.x,st.y,st.z);r.pt=(r.pt||0)+dt;
  const H=(dn.hip??2.95),dr=dn.drag||0;r.bob=damp(r.bob||0,0,7,dt);
  o.pelvis.position.set(0,H*(1-dr*.66)+(r.bob||0)+Math.sin(r.pt*1.7)*.025,dr*-.3);o.pelvis.rotation.set(clamp(lf*.045,-.2,.25)+(dn.lean||0)*.4+dr*.5,0,clamp(-ls*.04,-.15,.15)+(dn.roll||0)*.5);
  const ay=Math.atan2(st.aim.x,st.aim.z)-st.yaw,yw=Math.atan2(Math.sin(ay),Math.cos(ay)),pt=Math.asin(clamp(st.aim.y,-1,1));
  o.torso.rotation.set((dn.lean||0)*.6-pt*.35+Math.sin(r.pt*1.7)*.02+dr*.35,clamp(yw,-1,1)*.6+(dn.twist||0),(dn.roll||0)*.5+Math.sin(r.pt*.9)*.02);
  o.head.rotation.set(clamp(-pt*.5,-.6,.7)+(dn.nod||0),clamp(yw,-1.2,1.2)*.4+(dn.shake?Math.sin(r.pt*31)*.4*dn.shake:0),dn.tilt||0);o.heart.rotation.y=r.pt*1.3;const hb=1+.07*Math.sin(r.pt*6)+(dn.beat||0)*.5;o.heart.scale.setScalar(hb);
  r.root.updateMatrixWorld(true);
  // feet stay planted until the body has moved far enough away
  const F=r.feet||(r.feet=[0,1].map(i=>({x:1e9,z:0,t:1,i})));o.pelvis.getWorldQuaternion(q2);
  for(const f of F){const sd=f.i?-1:1,w=.62*s,ld=.24,hx=st.x+cy*sd*w+st.vx*ld,hz=st.z-sy*sd*w+st.vz*ld,ot=F[1-f.i];if(f.x>1e8||Math.hypot(f.x-hx,f.z-hz)>5*s){f.x=hx;f.z=hz;f.t=1;}
    const e=Math.hypot(f.x-hx,f.z-hz);if(f.t>=1&&ot.t>=1&&e>(.34+sp*.1)*s&&!dn.plant&&!st.air){f.t=0;f.ax=f.x;f.az=f.z;}
    let lift=0;if(f.t<1){f.t=Math.min(1,f.t+dt/clamp(.52-sp*.05,.2,.5));const k=f.t*f.t*(3-2*f.t);f.x=f.ax+(hx-f.ax)*k;f.z=f.az+(hz-f.az)*k;lift=Math.sin(f.t*Math.PI)*.55*s;if(f.t>=1){r.stepped=true;r.fx=f.x;r.fz=f.z;r.bob=-.1;}}
    if(st.air){f.x=st.x+cy*sd*w*.9-sy*.5*s;f.z=st.z-sy*sd*w*.9-cy*.5*s;f.t=1;lift=(f.i?.5:.15)*s;}
    const th=o['th'+f.i],sh=o['sh'+f.i],ft=o['ft'+f.i];t1.set(f.x,(st.air?st.y:dn.fy??st.y)+lift+.3*s,f.z);o.pelvis.worldToLocal(t1);s1.copy(th.position);p1.set(sd*.25,0,1);z1.set(0,0,1);ik(th,sh,s1,t1,LEG,LEG,p1,z1);
    ft.quaternion.copy(q2).multiply(th.quaternion).multiply(sh.quaternion).invert().multiply(q1.setFromAxisAngle(a.set(0,1,0),st.yaw+sd*.18));if(f.t<1)ft.rotateX(Math.sin(f.t*Math.PI)*.5);}
  // arms: each reaches for its own target, in the space of the torso
  o.torso.getWorldQuaternion(q2);PO.set(0,0,0);const A=D1.copy(st.aim).applyQuaternion(q1.copy(q2).invert()).clone();
  for(let i=0;i<ARMS;i++){const sd=i%2?-1:1,w=R?.arms[i],u=o['ua'+i],f=o['fa'+i];if(R&&!w)continue;s1.copy(u.position);
    if(!w){t1.set(sd*(1.5+(i>>1)*.15),.1-(i>>1)*.5+(i>3?2:0),.7);p1.set(sd,-.5,-.5);z1.set(0,0,1);ik(u,f,s1,t1,L1,L2,p1,z1);continue;}
    const n=Math.sin(r.pt*1.6+i*1.7)*.05;w.cur.lerp(w.t,1-Math.exp(-w.k*dt));w.rec=damp(w.rec,0,11,dt);t1.copy(w.cur);t1.y+=n;if(w.aim>.5)t1.copy(s1).add(p1.set(sd*.3,-.42,.1)).addScaledVector(A,1.15-w.rec*.35);
    p1.set(sd*.9,i>3?.6:-.5,-.45);z1.set(0,1,.01).addScaledVector(A,-A.y);ik(u,f,s1,t1,L1,L2,p1,z1);if(w.aim>.5){limb(f,A,z1,u.quaternion);f.rotateX(-w.rec*.25);}}
  r.root.updateMatrixWorld(true);}
// where an arm's far end is, in the world. d: how far along the forearm
export const tip=(r,i,d,out)=>out.set(0,-d,0).applyMatrix4(r.o['fa'+i].matrixWorld);
