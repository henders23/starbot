// Robots: detailed models on a shared set of joints, weapons, and procedural animation.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {SKIN} from './skins.js';
import {clamp,damp,lerp} from './util.js';

const HP=Math.PI/2,N=()=>new Geo(1.1);
// metal, roughness, glow. Weapon finishes: blued steel, worn steel, polymer, paint, brass
const GM=[.9,.42,0],ST=[.95,.3,0],PL=[.05,.62,0],PT=[.25,.55,0],DK=[.75,.5,0],GL=g=>[0,.5,g];
const C={gm:0x26282b,bk:0x151618,st:0x8d9094,pl:0x141517,od:0x3c4133,tn:0x6b604c,rd:0x6e2018,br:0xb08a45,wd:0x3a2416};
const bolts=(g,pts,r=.008,o={rx:HP})=>{for(const[x,y,z]of pts)g.cyl(x,y,z,r,r,.012,C.st,ST,{s:6,...o});return g;};
const spike=(g,x,y,z,r,h,col,o={})=>g.cyl(x,y,z,0,r,h,col,ST,{s:5,...o});
// barrel with a bored muzzle; slots along a barrel shroud; a toothed rail for sights
const bore=(g,x,y,z,r,len,col=C.gm)=>g.cyl(x,y,z,r,r*1.05,len,col,GM,{s:14}).cyl(x,y-len/2-.001,z,r*.62,r*.62,.004,0x030303,PL,{s:12});
const rail=(g,y0,y1,z,w=.032)=>{const n=Math.round(Math.abs(y1-y0)/.022);g.box(0,(y0+y1)/2,z,w*.7,Math.abs(y1-y0),.012,C.bk,GM,{b:.002});for(let i=0;i<n;i++)g.box(0,Math.min(y0,y1)+.011+i*.022,z+.009,w,.012,.01,C.bk,GM,{b:.002});return g;};
const red=(g,y,z)=>g.box(0,y,z,.036,.085,.012,C.bk,PL,{b:.003}).ring(0,y-.02,z+.032,.026,.006,C.bk,PL,{s:14,rx:HP}).cyl(0,y-.02,z+.032,.004,.004,.004,0xff2010,GL(5),{s:6});

// ---------- weapons ----------
// Built on the forearm: -Y is down the barrel, +Z is the top of the gun. g: body, b: moving part, x: part taken from a scanned-looking model
function guns(p,J){
  const g=Array.from({length:10},N),X=(n,q)=>SKIN[n].geo['x_'+q];
  // Breaker: drum-fed automatic shotgun
  let w=g[1];w.box(0,-.46,.055,.085,.34,.115,C.gm,GM,{b:.014}).box(0,-.44,.118,.06,.3,.02,C.bk,GM,{b:.005}).box(0,-.74,.04,.074,.24,.075,C.pl,PL,{b:.018}).cyl(0,-.42,-.075,.098,.098,.082,C.bk,DK,{rx:0,rz:HP,s:22}).cyl(0,-.42,-.075,.06,.06,.09,C.gm,GM,{rz:HP,s:16}).box(0,-.42,.0,.07,.1,.08,C.bk,DK,{b:.008});
  for(let i=0;i<7;i++)for(const q of[-1,1])w.box(q*.038,-.66-i*.027,.04,.006,.012,.05,0x08090a,PL,{b:.001});bore(w,0,-.84,.085,.024,.34);w.cyl(0,-.76,.04,.016,.016,.26,C.gm,GM,{s:10}).cyl(0,-1.0,.085,.036,.034,.085,C.bk,GM,{s:14});for(let i=0;i<4;i++)w.box(0,-.975-i*.018,.085,.078,.007,.03,0x060606,PL,{b:.001});
  rail(w,-.32,-.62,.13);red(w,-.44,.148);w.box(.046,-.5,.07,.006,.1,.035,0x0a0a0b,PL,{b:.001}).box(.05,-.475,.07,.008,.06,.022,C.st,ST,{b:.003}).box(0,-.3,-.01,.045,.06,.12,C.pl,PL,{b:.01});bolts(w,[[.045,-.34,.03],[.045,-.34,.09],[-.045,-.34,.03],[-.045,-.34,.09]],.007,{rz:HP});
  // Thresher: rotary cannon. The barrel cluster turns
  w=g[2];w.cyl(0,-.36,.03,.088,.1,.2,C.gm,GM,{s:22}).cyl(0,-.46,.03,.1,.094,.035,C.bk,DK,{s:22}).cyl(0,-.25,.03,.055,.08,.06,C.bk,DK,{s:18}).box(0,-.36,.135,.05,.22,.05,C.pl,PL,{b:.012}).box(.105,-.35,.02,.07,.13,.12,C.bk,DK,{b:.012}).cyl(-.105,-.34,.0,.05,.05,.15,C.gm,GM,{s:16}).cyl(-.105,-.43,.0,.03,.05,.04,C.st,ST,{s:12});
  for(let i=0;i<10;i++){const a=i/9*2.1;w.cyl(.14+Math.sin(a)*.035,-.35,-.02-i*.02,.0075,.009,.085,C.br,ST,{s:7});}for(let i=0;i<10;i++){const a=i*.628;w.cyl(Math.cos(a)*.088,-.475,.03+Math.sin(a)*.088,.006,.006,.012,C.st,ST,{s:6});}w.box(0,-.72,.118,.03,.5,.018,C.bk,GM,{b:.004}).ring(0,-.9,.03,.098,.012,C.bk,GM,{rx:HP,s:22});
  // Sunlance: twin-tube rocket launcher (x3) on a firing grip
  w=g[3];w.box(0,-.4,.0,.07,.34,.1,C.bk,DK,{b:.014}).box(0,-.52,.215,.032,.14,.04,C.pl,PL,{b:.008}).box(0,-.52,.245,.05,.1,.03,C.bk,DK,{b:.006}).cyl(0,-.575,.245,.014,.014,.006,0xff5020,GL(1.6),{rx:0,s:10});rail(w,-.38,-.66,.195);
  // Skewer: a marauder's main gun (x4) fed by a capacitor bank
  w=g[4];w.box(0,-.36,.06,.1,.3,.13,C.gm,GM,{b:.016}).box(0,-.36,.135,.07,.26,.03,C.bk,DK,{b:.008});for(const q of[-1,1]){for(let i=0;i<3;i++)w.cyl(q*.07,-.27-i*.07,.03,.026,.026,.06,C.br,ST,{rx:HP,s:14}).cyl(q*.07,-.27-i*.07,.065,.02,.02,.008,0x5ab0ff,GL(.9),{rx:HP,s:12});w.box(q*.04,-.66,.08,.014,.36,.04,C.st,ST,{b:.004});}for(let i=0;i<5;i++)w.ring(0,-.54-i*.07,.08,.055,.009,C.br,ST,{rx:HP,s:18});rail(w,-.26,-.48,.155);w.cyl(0,-.36,.195,.024,.024,.16,C.bk,DK,{s:14}).cyl(0,-.443,.195,.028,.022,.03,C.bk,DK,{s:14}).cyl(0,-.459,.195,.02,.02,.003,0x1c3c58,[.2,.08,0],{s:14});
  // Buzzkill: saw launcher. The blade (b5) is the Foreman's
  w=g[5];w.box(0,-.4,.02,.09,.3,.1,C.gm,GM,{b:.014}).box(0,-.5,-.03,.34,.1,.03,C.bk,DK,{b:.008}).box(0,-.36,.08,.055,.2,.03,C.pl,PL,{b:.008});for(const q of[-1,1])w.box(q*.165,-.64,-.0,.024,.34,.06,C.gm,GM,{b:.006}).box(q*.15,-.64,.0,.016,.3,.022,C.st,ST,{b:.003}).cyl(q*.09,-.46,.055,.016,.016,.2,C.st,ST,{rz:q*.7,s:10}).box(q*.165,-.815,0,.034,.03,.075,0xa5801c,PT,{b:.006});w.cyl(0,-.36,-.06,.045,.045,.16,C.rd,PT,{s:16}).cyl(0,-.45,-.06,.02,.03,.03,C.st,ST,{s:12});rail(w,-.28,-.46,.098);
  // Yoink: field projector with three jaws
  w=g[6];w.cyl(0,-.38,.05,.07,.085,.26,C.gm,GM,{s:20}).cyl(0,-.53,.05,.098,.08,.05,C.bk,DK,{s:22}).cyl(0,-.557,.05,.06,.06,.006,0x7a50c8,GL(1.5),{s:18}).cyl(0,-.58,.05,.034,.044,.05,C.st,ST,{s:16});for(let i=0;i<5;i++)w.ring(0,-.29-i*.035,.05,.086,.009,C.br,ST,{rx:HP,s:22});for(let i=0;i<3;i++){const a=i*2.094+.52,q=Math.cos(a),r=Math.sin(a);w.box(q*.1,-.63,.05+r*.1,.03,.2,.045,C.gm,GM,{b:.008,ry:-a}).box(q*.092,-.77,.05+r*.092,.022,.12,.032,C.st,ST,{b:.006,ry:-a}).cyl(q*.112,-.72,.05+r*.112,.018,.018,.05,C.bk,DK,{rx:HP,ry:0,s:10});}w.box(0,-.36,.14,.05,.2,.04,C.pl,PL,{b:.01});
  // Event Horizon: the Foreman's mortar (x7) inside a containment cage (b7)
  w=g[7];w.box(0,-.34,.02,.1,.2,.1,C.bk,DK,{b:.014}).box(0,-.44,.25,.05,.2,.04,C.pl,PL,{b:.01});rail(w,-.36,-.54,.275);
  // Turncoat: dart rifle with a folding dish
  w=g[8];w.box(0,-.42,.05,.062,.34,.1,C.od,PT,{b:.012}).box(0,-.42,.108,.045,.28,.018,C.bk,GM,{b:.004}).box(0,-.37,-.035,.04,.09,.09,C.bk,DK,{b:.008});bore(w,0,-.76,.07,.014,.36);w.cyl(0,-.93,.07,.026,.026,.13,C.bk,DK,{s:14}).cyl(0,-.63,.03,.012,.012,.2,C.gm,GM,{s:8}).box(-.05,-.42,.05,.04,.14,.07,C.bk,PL,{b:.008}).box(-.072,-.42,.05,.004,.1,.045,0x2a8a50,GL(.9),{b:.001}).cyl(.055,-.3,.12,.005,.005,.14,C.st,ST,{rx:HP,s:6}).cyl(.055,-.32,.19,.055,.012,.025,C.st,ST,{s:16}).cyl(.055,-.345,.19,.004,.004,.05,C.st,ST,{s:5});rail(w,-.3,-.56,.118);w.cyl(0,-.44,.16,.02,.02,.13,C.bk,DK,{s:12}).cyl(0,-.507,.16,.016,.016,.003,0x1c4a30,[.2,.08,0],{s:12});
  // Disco Fever: revolving grenade launcher. The cylinder (b9) turns
  w=g[9];w.box(0,-.3,.05,.085,.1,.13,C.gm,GM,{b:.014}).box(0,-.42,.145,.05,.34,.022,C.gm,GM,{b:.006}).box(0,-.58,.05,.1,.03,.16,C.gm,GM,{b:.012}).box(0,-.66,-.01,.06,.16,.05,C.pl,PL,{b:.014});bore(w,0,-.72,.085,.046,.26);w.cyl(0,-.86,.085,.054,.054,.03,C.bk,DK,{s:18});rail(w,-.28,-.56,.16);red(w,-.4,.178);
  const b={2:null,5:N(),7:N(),9:N()};
  b[7].ring(0,-.6,0,.21,.012,C.gm,GM,{rx:HP,s:30}).ring(0,-.78,0,.2,.01,C.gm,GM,{rx:HP,s:30});for(let i=0;i<4;i++){const a=i*1.571;b[7].box(Math.cos(a)*.205,-.69,Math.sin(a)*.205,.02,.19,.03,C.st,ST,{b:.004,ry:-a}).box(Math.cos(a)*.205,-.69,Math.sin(a)*.205,.024,.06,.034,0xff8030,GL(1.2),{b:.004,ry:-a});}
  b[9].cyl(0,0,0,.092,.092,.17,C.gm,GM,{s:24});for(let i=0;i<6;i++){const a=i*1.047;b[9].cyl(Math.cos(a)*.056,-.087,Math.sin(a)*.056,.024,.024,.004,0x050505,PL,{s:12}).cyl(Math.cos(a)*.056,.088,Math.sin(a)*.056,.022,.022,.008,C.br,ST,{s:12}).box(Math.cos(a+.52)*.088,0,Math.sin(a+.52)*.088,.012,.13,.02,0x0c0c0d,DK,{b:.003,ry:-a-.52});}
  const x={0:X('smg','smg'),3:X('heavy','launcher'),4:X('marauder','cannon'),7:X('foreman','mortar')};b[2]=X('wasp','barrel');b[5]=X('foreman','blade');
  for(const n of['L','R']){for(let i=0;i<10;i++){if(i){p['g'+i+n]=g[i];}else p['g0'+n]=x[0];J['g'+i+n]=['fa'+n,0,GUNY,GUNZ];if(i&&x[i]){p['x'+i+n]=x[i];J['x'+i+n]=['g'+i+n,0,0,0];}}
    for(const[i,y,z]of[[2,-.33,.03],[5,-.66,0],[7,0,.085],[9,-.455,.05]]){p['b'+i+n]=b[i];J['b'+i+n]=['g'+i+n,0,y,z];}}
  return g;}
const GUNY=-.04,GUNZ=.06;

// ---------- robots ----------
const skinned=(n,kind,o={})=>()=>({p:{...(Geo.lod?SKIN[n].far:SKIN[n].geo)},J:{...SKIN[n].J},kind,rig:SKIN[n].rig,spin:SKIN[n].spin||{},...o});
export const KIND={
  hero(){const d=skinned('hero','biped')();d.rig={hip:1.08,w:.209,th:.45,sh:.56,ank:.2,ua:.24,fa:.42,st:.03};guns(d.p,d.J);return d;},
  trooper(){const d=skinned('trooper','biped',{two:1})();d.p.gun=(Geo.lod?SKIN.smg.far:SKIN.smg.geo).x_smg;d.J.gun=['faR',0,0,.05];return d;},
  hunter(){const d=skinned('hunter','biped',{two:1})();d.p.gun=guns({},{})[1];d.J.gun=['faR',0,-.04,.06];return d;},
  reaper:skinned('reaper','biped',{blades:1}),heavy:skinned('heavy','biped',{big:1}),crusher:skinned('crusher','biped',{big:1,fists:1}),foreman:skinned('foreman','biped',{big:1,saw:1}),
  marauder:skinned('marauder','biped',{mech:1}),wasp:skinned('wasp','drone'),
  dread(){const d=skinned('dread','walker',{L1:1.25,L2:1.75,H:1.75,boss:true,legs:[]})(),c=d.p.core=N();c.ball(0,0,0,.28,0xff3820,GL(3.2),{s:20,t:14});for(const r of[.6,-.6])c.ring(0,0,0,.33,.03,C.st,ST,{rx:r,s:28});
    for(let i=0;i<4;i++){const s=i%2?-1:1,f=i>>1?1:-1,a=s*(HP-f*.78);d.legs.push({a,s,hip:[Math.sin(a)*.8,0,Math.cos(a)*.8],home:[Math.sin(a)*1.9,Math.cos(a)*1.9],grp:((i>>1)+(s>0?0:1))%2});d.p['u'+i]=d.p.u;d.p['l'+i]=d.p.l;d.J['u'+i]=['',...d.legs[i].hip];d.J['l'+i]=['u'+i,0,-1.25,0];}return d;},
  // Grinder: an armoured wheel with a gun pod either side
  grinder(){const p={},w=p.wheel=N(),A=0x4a4c48,Y=0x8f6c1c,K=0x1a1b1d;
    w.add(new THREE.CylinderGeometry(1.0,1.0,.34,40,1,true),0,0,0,0x17181a,[.1,.85,0],0,0,HP);for(const s of[-1,1])w.add(new THREE.TorusGeometry(.93,.085,10,40),s*.17,0,0,0x1c1d1f,[.1,.85,0],0,HP,0).cyl(s*.15,0,0,.84,.84,.05,0x3a3c3e,[.8,.5,0],{rz:HP,s:36}).ring(s*.185,0,0,.7,.035,C.st,ST,{ry:HP,s:36}).cyl(s*.2,0,0,.3,.34,.1,K,DK,{rz:HP,s:24}).cyl(s*.26,0,0,.16,.16,.08,C.st,ST,{rz:HP,s:18});
    for(let i=0;i<26;i++){const a=i*Math.PI/13;w.box(0,Math.sin(a)*1.05,Math.cos(a)*1.05,.42,.1,.09,0x242527,DK,{rx:-a+HP,b:.018});if(i%2)for(const s of[-1,1])spike(w,s*.13,Math.sin(a)*1.14,Math.cos(a)*1.14,.045,.17,C.st,{rx:HP-a});}
    for(const s of[-1,1])for(let i=0;i<8;i++){const a=i*.785;w.box(s*.19,Math.sin(a)*.5,Math.cos(a)*.5,.035,.09,.34,A,PT,{rx:-a,b:.014}).cyl(s*.2,Math.sin(a+.39)*.58,Math.cos(a+.39)*.58,.05,.05,.03,0x08090a,PL,{rz:HP,s:10});bolts(w,[[s*.255,Math.sin(a)*.24,Math.cos(a)*.24]],.022,{rz:HP});}
    const b=p.body=N();for(const s of[-1,1]){b.box(s*.4,.02,0,.13,.44,1.0,A,PT,{b:.04,t:[.8,.8]}).box(s*.47,.06,-.05,.03,.2,.62,K,DK,{b:.01}).cyl(s*.42,0,0,.2,.2,.14,C.gm,GM,{rz:HP,s:22}).cyl(s*.5,0,0,.1,.1,.05,C.st,ST,{rz:HP,s:16}).box(s*.37,.68,-.16,.1,.98,.3,A,PT,{b:.03,rz:s*.14,t:[.9,.75]}).cyl(s*.42,.62,-.36,.03,.03,.7,C.st,ST,{rz:s*.14,s:10}).cyl(s*.44,.42,-.36,.045,.045,.4,K,DK,{rz:s*.14,s:12});
      b.box(s*.53,-.02,.36,.14,.2,.4,C.gm,GM,{b:.02}).box(s*.53,.12,.3,.07,.1,.24,K,DK,{b:.015});for(const k of[-.035,.035])b.cyl(s*.53+k,-.02,.78,.026,.03,.5,C.gm,GM,{rx:HP,s:12}).cyl(s*.53+k,-.02,1.04,.034,.034,.07,K,DK,{rx:HP,s:12}).cyl(s*.53+k,-.02,1.077,.02,.02,.004,0x030303,PL,{rx:HP,s:10});b.cyl(s*.53,-.17,.33,.09,.09,.13,C.od,PT,{rz:HP,s:16});bolts(b,[[s*.472,.18,.34],[s*.472,.18,-.34],[s*.472,-.12,.34],[s*.472,-.12,-.34]],.018,{rz:HP});}
    b.box(0,1.3,-.1,.62,.3,.66,A,PT,{b:.06,t:[.74,.74]}).box(0,1.2,.2,.5,.16,.2,K,DK,{b:.02}).box(0,1.43,.12,.5,.05,.24,A,PT,{b:.012,rx:.3}).box(-.13,1.47,-.15,.18,.05,.3,Y,PT,{b:.01}).cyl(0,1.27,.28,.085,.1,.1,K,DK,{rx:HP,s:20}).cyl(0,1.27,.333,.055,.055,.006,0xff3414,GL(3),{rx:HP,s:18});for(const s of[-1,1])b.cyl(s*.17,1.27,.28,.045,.055,.08,K,DK,{rx:HP,s:16}).cyl(s*.17,1.27,.322,.03,.03,.005,0x3a1008,[.2,.1,0],{rx:HP,s:14}).cyl(s*.2,1.5,-.34,.05,.06,.3,C.gm,GM,{rx:-.35,s:14}).cyl(s*.2,1.64,-.392,.04,.04,.01,0x050505,PL,{rx:-.35,s:12}).cyl(s*.26,1.6,-.02,.005,.008,.42,C.bk,PL,{s:5});for(let i=0;i<5;i++)b.box(0,1.2+i*.05,-.45,.4,.018,.05,K,DK,{b:.003,rx:.4});
    return{p,J:{body:['',0,0,0],wheel:['body',0,0,0]},kind:'wheel',spin:{}};}};
export const SCALE={hero:1.08,trooper:1,hunter:1.05,reaper:1.14,heavy:1.42,crusher:1.5,foreman:2.25,marauder:2.5,dread:1.35,grinder:1,wasp:1};
export const CAP={hero:16,foreman:2,marauder:2,dread:2,crusher:10,grinder:10,wasp:10,heavy:14};
// other modules add their own machines; kind:'craft' is posed by its owner
export const addKind=(n,build,cap,scale=1)=>{KIND[n]=build;CAP[n]=cap;SCALE[n]=scale;};

// One InstancedMesh per body part, shared by every robot of that kind and by blown-off parts.
export class Bots{
  constructor(scene,mat){this.scene=scene;this.mat=mat;this.k={};}
  kind(n){if(this.k[n])return this.k[n];const d=KIND[n](),cap=CAP[n]||46;Geo.lod=1;const far=KIND[n]();Geo.lod=0;
    const k={J:d.J,kind:d.kind,d,names:Object.keys(d.J),mesh:[{},{}],list:[]};
    [d,far].forEach((D,l)=>{const built=new Map();for(const q of k.names){const src=D.p[q];if(!src&&d.base)continue;let e=built.get(src);if(!e){const copies=k.names.filter(x=>D.p[x]===src).length,gs=src.isBufferGeometry,m=new THREE.InstancedMesh(gs?src:src.build(),gs?src.userData.mat||SKIN[n].mat:this.mat,cap*copies);m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.scene.add(m);built.set(src,e=m);k.list.push(m);}k.mesh[l][q]=e;}});
    // a robot built on another one's body draws that body with its meshes, in its own paint
    if(d.base){const b=this.kind(d.base);k.paint=d.paint;k.own={...k.mesh[0]};for(const q of k.names)if(!k.mesh[0][q])for(const l of[0,1])k.mesh[l][q]=b.mesh[l][q];}
    return this.k[n]=k;}
  make(n){const k=this.kind(n),r={n,k,root:new THREE.Object3D(),o:{},flash:0,ph:Math.random()*6,hide:{},tint:null};
    r.root.scale.setScalar(SCALE[n]);r.root.rotation.order='YXZ';
    for(const q of k.names){const[j,x,y,z]=k.J[q],o=new THREE.Object3D();o.position.set(x,y,z);(j?r.o[j]:r.root).add(o);r.o[q]=o;}
    return r;}
  begin(){for(const n in this.k)for(const m of this.k[n].list)m.count=0;}
  put(n,q,mat,f=1,g=f,b=f,l=1){const k=this.k[n],m=k.mesh[l][q];if(!m)return;if(k.paint&&!k.own[q]){f*=k.paint[0];g*=k.paint[1];b*=k.paint[2];}if(m.count>=m.instanceMatrix.count)return;m.setMatrixAt(m.count,mat);const c=m.instanceColor.array,i=m.count*3;c[i]=f;c[i+1]=g;c[i+2]=b;m.count++;}
  draw(r){r.root.updateMatrixWorld(true);const f=1+r.flash*4,t=r.tint,H=r.hot;for(const q of r.k.names)if(!r.hide[q]){const g=H&&H[q]!==undefined?f*H[q]:f;this.put(r.n,q,r.o[q].matrixWorld,g*(t?t[0]:1),g*(t?t[1]:1),g*(t?t[2]:1),r.far?1:0);}}
  end(){for(const n in this.k)for(const m of this.k[n].list){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}}
}

// ---------- animation ----------
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),mt=new THREE.Matrix4(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
// orient a limb so that -Y points along dir, with +Z turned toward pole
function limb(o,dir,pole,pq){b.copy(dir).negate().normalize();c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();a.crossVectors(b,c);mt.makeBasis(a,b,c);o.quaternion.setFromRotationMatrix(mt);if(pq)o.quaternion.premultiply(qb.copy(pq).invert());}
const T=new THREE.Vector3(),D1=new THREE.Vector3(),D2=new THREE.Vector3(),PO=new THREE.Vector3();
// two-bone IK in the parent's space; the joint bends toward pole
export function ik(o1,o2,s,t,l1,l2,pole,zref){T.subVectors(t,s);let L=clamp(T.length(),Math.abs(l1-l2)+.05,(l1+l2)*.998);T.normalize();
  const k=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),h=Math.sqrt(Math.max(0,1-k*k));PO.copy(pole).addScaledVector(T,-pole.dot(T)).normalize();
  D1.copy(T).multiplyScalar(k).addScaledVector(PO,h);D2.copy(T).multiplyScalar(L).addScaledVector(D1,-l1).normalize();
  limb(o1,D1,zref);limb(o2,D2,zref,o1.quaternion);}
const s1=new THREE.Vector3(),t1=new THREE.Vector3(),p1=new THREE.Vector3(),z1=new THREE.Vector3(),aimL=new THREE.Vector3(),iq=new THREE.Quaternion();

/* st: {x,y,z,yaw,vx,vz,aim,tilt 0..1,tx,tz (tilt direction),air,recoil,crouch,flail,swing,spin,roll,curl,sink} */
export function pose(r,st,dt){
  if(r.k.d.pose)return r.k.d.pose(r,st,dt);r.flash=Math.max(0,r.flash-dt*9);const k=r.k.kind;if(k==='craft')return;
  if(k==='walker')return poseWalker(r,st,dt);if(k==='wheel')return poseWheel(r,st,dt);if(k==='drone')return poseDrone(r,st,dt);
  const o=r.o,sc=SCALE[r.n],d=r.k.d,hero=r.n==='hero'||d.hero,big=d.big,reap=d.blades,mech=d.mech;
  const sy=Math.sin(st.yaw),cy=Math.cos(st.yaw),lf=(st.vx*sy+st.vz*cy)/sc,ls=(st.vx*cy-st.vz*sy)/sc,sp=Math.hypot(lf,ls),tilt=st.tilt||0;
  r.sp=damp(r.sp||0,sp,12,dt);const run=clamp(r.sp/5.5,0,1),mv=clamp(r.sp/1.2,0,1);
  const stride=.16+run*.3;r.ph+=dt*(r.sp/(stride*2)*Math.PI*.62+.001);{const g=Math.sin(r.ph)>0;if(g!==r.sg){r.sg=g;if(mv>.6)r.stepped=true;}}
  const crouch=(st.crouch||0),bob=Math.sin(r.ph*2)*.03*mv,R=d.rig,hip=R.hip-crouch*.3-run*.05+bob;
  qa.setFromAxisAngle(UP,st.yaw+(st.spin||0));
  if(tilt>.001){a.set(st.tz||0,0,-(st.tx||0));if(a.lengthSq()<.01)a.set(1,0,0);a.normalize();qb.setFromAxisAngle(a,tilt*1.45);qa.premultiply(qb);}
  r.root.quaternion.copy(qa);r.root.position.set(st.x,st.y+tilt*(st.prone?.2:.34)*sc-(st.sink||0),st.z);
  if(tilt>.001){a.set(0,-.55*sc*tilt,0).applyQuaternion(qa);r.root.position.x+=a.x;r.root.position.z+=a.z;}
  o.pelvis.position.set(0,hip,0);
  const ld=sp>.1?clamp(lf*.03,-.16,.2):0;o.pelvis.rotation.set(ld*(1-tilt)+(reap?.18:0),0,clamp(-ls*.03,-.14,.14)*(1-tilt));
  iq.copy(qa).invert();aimL.copy(st.aim).applyQuaternion(iq).normalize();
  const pit=Math.asin(clamp(aimL.y,-1,1)),yw=Math.atan2(aimL.x,aimL.z);
  const ty=clamp(yw,-1.1,1.1)*.55,tp=clamp(-pit*.5,-.7,.7),br=Math.sin((r.br=(r.br||0)+dt*2.1))*.012;
  o.torso.rotation.set(tp+br+Math.sin(r.ph*2+.6)*.02*mv-(st.recoil||0)*.08+(reap?.12:0),ty+Math.sin(r.ph)*.09*mv+(st.twist||0),0);o.torso.position.y=r.k.J.torso[2]+br*.4;
  if(o.head)o.head.rotation.set(clamp(-pit*.5,-.8,.8)-(reap?.25:0),clamp(yw-ty,-.9,.9)*.8+(st.flail?Math.sin(r.ph*9)*.5:0),st.flail?Math.sin(r.ph*13)*.4:0);
  const kn=st.kn;if(kn&&!st.flail){o.torso.rotation.x+=kn.p;o.torso.rotation.y+=kn.y;o.torso.rotation.z+=kn.r;o.pelvis.rotation.x+=kn.p*.35;o.pelvis.rotation.z+=kn.r*.4;o.pelvis.position.y-=Math.abs(kn.p)*.1;if(o.head){o.head.rotation.x-=kn.pv*.03;o.head.rotation.z-=kn.rv*.03;}}
  if(st.crawl&&o.head)o.head.rotation.x-=.8;
  const inv=1/Math.max(sp,.01),dx=ls*inv,dz=lf*inv;
  for(let i=0;i<2;i++){const sd=i?-1:1,n=i?'R':'L',ph=r.ph+i*Math.PI,w=R.w,f=w+(R.st||0),jt=r.k.J['th'+n];
    s1.set(sd*w,jt[2],0);
    if(st.flail&&st.air){t1.set(sd*(f+.1),-.62+.16*Math.sin(r.ph*14+i*3),.1+.3*Math.sin(r.ph*11+i*2));r.ph+=dt*.5;}
    else if(tilt>.3){t1.set(sd*(f+.05),-.78-.06*Math.sin(r.ph+i*2),-.12+(i?.22:-.1)*tilt);}
    else{const c0=Math.cos(ph)*stride*mv,l=Math.max(0,-Math.sin(ph))*(.1+run*.2)*mv;t1.set(sd*f+dx*c0,-hip+R.ank+l+(st.air?.12:0),dz*c0+.02+(mv<.5?(i?-.12:.1)*(1-mv):0));}
    p1.set(sd*.12,0,mech?-1:1);z1.set(0,0,1);ik(o['th'+n],o['sh'+n],s1,t1,R.th,R.sh,p1,z1);
    o['ft'+n].quaternion.copy(o['th'+n].quaternion).multiply(o['sh'+n].quaternion).invert();if(tilt>.3)o['ft'+n].rotateX(.9);else o['ft'+n].rotateX(Math.max(0,-Math.sin(ph))*.5*mv);}
  if(d.spin.saw)o.saw.quaternion.setFromAxisAngle(a.set(...d.spin.saw),r.sa=(r.sa||0)+dt*(6+30*(st.swing||0)));
  if(mech){const k=clamp(-pit*.5,-.6,.6);o.gunL.rotation.x=k;o.gunR.rotation.x=k;o.gunL.position.z=r.k.J.gunL[3]-(st.recL||0)*.12;o.gunR.position.z=r.k.J.gunR[3]-(st.recR||0)*.12;o.pack.rotation.x=-.12+k*.3;return;}
  const AL=(R.ua+Math.min(R.fa,.45))/.67;
  qb.copy(o.pelvis.quaternion).multiply(o.torso.quaternion).invert();aimL.applyQuaternion(qb);
  for(let i=0;i<2;i++){const sd=i?-1:1,n=i?'R':'L',rc=(i?st.recR:st.recL)||0;
    const J=r.k.J['ua'+n];s1.set(J[1],J[2],J[3]);
    const single=!hero&&!big&&!reap;let free=false;
    if(st.flail){t1.copy(s1).add(p1.set(sd*.34+.16*Math.sin(r.ph*12+i*2),.3+.25*Math.sin(r.ph*15+i*3),.1+.3*Math.cos(r.ph*10+i)));free=true;}
    else if(st.lift){t1.copy(s1).add(p1.set(sd*.12,.62,.16));free=true;}
    else if(st.crawl&&(!i||st.club||reap||d.fists)){t1.copy(s1).add(p1.set(sd*.14,.34+.2*Math.sin(r.ph*2+i*3.1),.3));free=true;}
    else if(st.reach&&!st.crawl){const k=st.swing||0,w=Math.sin(r.ph*.9+i*2.2);t1.copy(s1).add(p1.set(sd*(.03-.14*k)+w*.04,-.05+.1*w+(i?.07:-.05)+.5*Math.sin(k*3.1),.5+.12*Math.sin(k*3.1)));free=true;} // arms held out in front
    else if(st.club){const k=st.swing||0;t1.copy(s1).add(p1.set(sd*(.12-.1*k),-.15+.75*Math.sin(k*3.1),.3+.2*Math.sin(k*3.1)));free=true;}
    else if(reap){const sw=st.swing||0,k=i?sw:sw>.5?sw-.3:0;t1.copy(s1).add(p1.set(sd*(.3-k*.75),-.12+.55*Math.sin(k*3.1),.2+.38*Math.sin(k*3.1)));free=true;}
    else if(d.fists){const k=st.swing||0,s=Math.sin(k*3.1);t1.copy(s1).add(p1.set(sd*(.08-.14*s),st.air?.45:-.5+.9*s*(k<.5?1.2:1),.26+.3*s));free=true;}
    else if(d.saw&&!i){const k=st.swing||0;t1.copy(s1).add(p1.set(.12-k*.35,-.15+.5*Math.sin(k*3.1),.34+.2*k));free=k>0;}
    else if(single&&!i)t1.copy(s1).addScaledVector(aimL,.42*AL).add(p1.set(-.3,-.1,0));
    else t1.copy(s1).addScaledVector(aimL,((big?.5:.57)-rc*(hero?.2:.13))*AL).add(p1.set(-sd*(hero?.02:big?0:.16),-.06+rc*.05,0));
    if(kn&&!st.flail){const q=Math.min(1,Math.abs(kn.p)+Math.abs(kn.y)*.6);t1.add(p1.set(sd*.3*q,.16*q,-.12*q));}
    if(st.relaxed){t1.copy(s1).add(p1.set(sd*.06,-.52,.22));free=true;}
    p1.set(sd*(d.fists?.25:.7),d.fists?-.3:-1,d.fists?-1:-.2);z1.set(0,1,.01).addScaledVector(aimL,-aimL.y);if(z1.lengthSq()<.02)z1.set(0,0,-1);
    ik(o['ua'+n],o['fa'+n],s1,t1,R.ua,Math.min(R.fa,.45),p1,z1);
    if(!free&&!(single&&!i)){limb(o['fa'+n],aimL,z1,o['ua'+n].quaternion);if(rc)o['fa'+n].rotateX(-rc*(hero?.38:.3));}
    if(reap&&!st.flail){z1.set(0,.3,1);D1.set(sd*-.1,-.25-.3*(st.swing||0),1).normalize();limb(o['fa'+n],D1,z1,o['ua'+n].quaternion);}}
}
const wv=new THREE.Vector3();
function poseWalker(r,st,dt){const d=r.k.d,sc=SCALE[r.n],o=r.o,H=d.H;
  const sp=Math.hypot(st.vx,st.vz);r.by=r.by??st.yaw;let dy=Math.atan2(Math.sin(st.yaw-r.by),Math.cos(st.yaw-r.by));r.by+=clamp(dy,-dt*1.6,dt*1.6);
  const lost=r.lost||0,nl=d.legs.length,low=clamp(lost/nl,0,1);r.hh=damp(r.hh??H,lerp(H,.34,low*low)*(st.crouchW||1),5,dt);r.ph+=dt*(1+sp);
  const fl=st.curl||0;
  r.root.position.set(st.x,st.y+r.hh*sc+Math.sin(r.ph*2.2)*.03*sc+fl*.1,st.z);r.root.rotation.set((r.lp||0)*.16,r.by+(st.spin||0),(r.lr||0)*.16+fl*Math.PI);
  r.root.updateMatrixWorld(true);r.feet??=d.legs.map(()=>({x:1e9,z:0,t:1}));
  const s=Math.sin(r.by),q=Math.cos(r.by);let busy=[0,0];r.feet.forEach((f,i)=>{if(f.t<1)busy[d.legs[i].grp]++;});let lr=0,lp=0;
  d.legs.forEach((L,i)=>{const f=r.feet[i],ld=clamp(sp,0,6)*.16,hx=st.x+(L.home[0]*q+L.home[1]*s)*sc+st.vx*ld,hz=st.z+(-L.home[0]*s+L.home[1]*q)*sc+st.vz*ld;if(r.hide['u'+i]){lr+=L.s;lp+=Math.cos(L.a);return;}
    if(f.x>1e8||Math.hypot(f.x-hx,f.z-hz)>4*sc){f.x=hx;f.z=hz;f.t=1;}
    const e=Math.hypot(f.x-hx,f.z-hz);if(f.t>=1&&e>(d.boss?.6:.5)*sc&&!busy[1-L.grp]){f.t=0;f.ax=f.x;f.az=f.z;busy[L.grp]++;}
    let lift=0;if(f.t<1){f.t=Math.min(1,f.t+dt/(d.boss?.34:.17));const k=f.t;f.x=lerp(f.ax,hx,k);f.z=lerp(f.az,hz,k);lift=Math.sin(k*Math.PI)*(d.boss?.5:.45)*sc;if(f.t>=1)r.stepped=true;}
    if(fl>.02){t1.set(...L.hip).multiplyScalar(1+.5*(1-fl)).add(wv.set(0,-.55-.12*Math.sin(r.ph*9+i*2),0));}
    else if(st.air)t1.set(L.home[0]*.8,-r.hh*1.05+.1*Math.sin(r.ph*6+i),L.home[1]*.8);
    else{t1.set(f.x,st.y+lift,f.z);r.root.worldToLocal(t1);}
    s1.set(...L.hip);p1.set(Math.sin(L.a)*.5,1,Math.cos(L.a)*.5);z1.set(-Math.sin(L.a),0,-Math.cos(L.a));ik(o['u'+i],o['l'+i],s1,t1,d.L1,d.L2,p1,z1);});
  r.lr=damp(r.lr||0,-lr*.9,3,dt);r.lp=damp(r.lp||0,lp*.9,3,dt);
  const ay=Math.atan2(st.aim.x,st.aim.z)-r.by,ap=-Math.asin(clamp(st.aim.y,-1,1));
  {o.turret.rotation.set(0,Math.atan2(Math.sin(ay),Math.cos(ay)),0);o.gunR.rotation.x=ap-(st.recR||0)*.06;o.gunL.rotation.x=ap*.8-(st.recL||0)*.1;o.head.rotation.set(ap*.9,0,st.flail?Math.sin(r.ph*9)*.4:0);o.core.rotation.set(r.ph*.7,r.ph,0);o.core.scale.setScalar(1+.08*Math.sin(r.ph*5));}
}
function poseWheel(r,st,dt){const v=st.vx*Math.sin(st.yaw)+st.vz*Math.cos(st.yaw);r.ph+=dt*v/1.15;const ls=st.vx*Math.cos(st.yaw)-st.vz*Math.sin(st.yaw);r.ln=damp(r.ln||0,clamp(-ls*.09,-.45,.45),5,dt);
  r.root.position.set(st.x,st.y+1.18,st.z);r.root.rotation.set(0,st.yaw+(st.spin||0),r.ln+(st.tilt||0)*1.5);r.o.body.rotation.x=clamp(v*.02,-.2,.25)+(st.rev||0)*Math.sin(performance.now()*.09)*.06;r.o.wheel.rotation.x=r.ph+(r.rv=(r.rv||0)+(st.rev||0)*dt*22)-r.o.body.rotation.x;}
const ROT=new THREE.Vector3(0,.982,.186);
function poseDrone(r,st,dt){r.ph+=dt*3;const s=Math.sin(st.yaw),q=Math.cos(st.yaw),vf=st.vx*s+st.vz*q,vs=st.vx*q-st.vz*s;r.lf=damp(r.lf||0,vf,4,dt);r.ls=damp(r.ls||0,vs,4,dt);
  r.root.position.set(st.x,st.y+Math.sin(r.ph)*.1,st.z);r.root.rotation.set(clamp(r.lf*.05,-.4,.4)+(st.tilt||0)*.9,st.yaw+(st.spin||0),clamp(-r.ls*.07,-.5,.5));const tl=clamp(r.lf*.06,-.3,.45);r.o.wL.rotation.x=r.o.wR.rotation.x=tl;
  for(const q of['rL','rR'])r.o[q].quaternion.setFromAxisAngle(ROT,(q==='rL'?1:-1)*r.ph*11);r.gs=damp(r.gs||0,st.recR>.05?1:0,3,dt);r.o.gat.quaternion.setFromAxisAngle(a.set(...r.k.d.spin.gat),r.ga=(r.ga||0)+dt*r.gs*34);}

const mz=new THREE.Vector3();
// where each gun's shots leave, in the space of the part named
const MUZ=[[0,-1.05,.0],[0,-1.06,.085],[0,-.99,.03],[0,-.91,.07],[0,-1.2,.09],[0,-.84,0],[0,-.84,.05],[0,-.86,.085],[0,-1.01,.07],[0,-.89,.085]];
export const MZ={trooper:['gun',0,-1.04,0],hunter:['gun',0,-1.06,.085],heavy:['faR',0,-1.02,0],heavyL:['faL',.03,-.96,.08],foreman:['faR',0,-.93,.05],marauder:['gunR',-.03,0,.96],marauderL:['gunL',.03,0,.96],marauderP:['pack',0,.1,.26],dread:['gunR',0,-.3,2.4],dreadL:['gunL',.18,-.4,2.1],dreadH:['head',0,-.02,.4],wasp:['gat',0,0,.46],waspL:['body',.42,-.5,.5],grinder:['body',-.53,-.02,1.1],grinderL:['body',.53,-.02,1.1],reaper:['faR',0,-.9,0],crusher:['faR',0,-.8,0]};
export function muzzle(r,side,out){let m;if(r.n==='hero'||r.k.d.hero)m=['g'+(r.gun||0)+side,...MUZ[r.gun||0]];else{m=MZ[r.n+side]||MZ[r.n];}const j=r.o[m[0]];
  j.updateWorldMatrix(true,false);return out.set(m[1],m[2],m[3]).applyMatrix4(j.matrixWorld);}
export const jointPos=(r,j,x,y,z,out)=>out.set(x,y,z).applyMatrix4(r.o[j].matrixWorld);
