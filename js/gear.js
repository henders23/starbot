// The parts that upgrades bolt onto the robot. Shown in the repair yard and in play.
// Most are salvaged from enemy models (same scanned look), with small code-built fittings and lights.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {SKIN} from './skins.js';
import {serviceKey,insignia} from './service.js';
import {SYSTEMS} from './upgrades.js';
const HP=Math.PI/2,MT=[.55,.5,0],DK=[.75,.45,0],CH=[.95,.25,0],GL=g=>[0,.5,g],IV=0x5b5e60,RD=0x8e1f14,K=0x1d2023,ICE=0x58d8ff,HOT=0xff7a24;
const LR=f=>[1,-1].flatMap(f);
// [joint, 'robot.part', position of its centre, rotation, scale, brightness] or [joint, builder]
const PARTS={
  head1:[['head',g=>g.cyl(-.075,.07,.165,.042,.05,.07,K,DK,{rx:HP,s:18}).ring(-.075,.07,.2,.04,.008,0xb0b4b6,CH,{s:22}).cyl(-.075,.07,.198,.032,.032,.01,ICE,GL(2.1),{rx:HP,s:18}).box(-.125,.075,.06,.02,.05,.17,K,DK,{b:.006}).cyl(-.135,.07,-.02,.035,.035,.03,IV,MT,{rz:HP,s:14})]],
  head2:[['head',g=>{g.cyl(.14,.06,-.03,.05,.05,.05,K,DK,{rz:HP,s:16}).cyl(.17,.2,-.05,.008,.011,.3,0xb0b4b6,CH,{s:6}).cyl(.19,.16,-.07,.006,.008,.2,0xb0b4b6,CH,{s:6}).ball(.17,.36,-.05,.014,0xff3a1c,GL(4.0));g.add(new THREE.SphereGeometry(.085,18,8,0,6.283,0,1.15),.15,.19,-.09,IV,MT,-HP*.7,0,-.5).cyl(.15,.2,-.05,.005,.005,.1,K,DK,{rx:.5,s:6});}]],
  head3:[['head',g=>{for(const s of[-1,1]){g.box(s*.115,.17,-.01,.022,.16,.2,RD,MT,{t:[.6,.45,0,-.05],b:.008,rz:s*-.25}).box(s*.05,.155,.135,.045,.03,.05,K,DK,{b:.008}).ball(s*.05,.155,.162,.014,0xff3018,GL(4.5),{s:10});}g.box(0,.22,.03,.05,.05,.24,K,DK,{b:.012,rx:-.12}).ball(0,.2,.15,.018,0xff3018,GL(4.5),{s:10});}]],
  core1:[['torso','foreman.tank',[0,.27,-.37],[0,0,0],.72,1.1]],
  core2:[['torso',g=>{g.box(0,.0,-.31,.3,.2,.16,K,DK,{b:.03});for(let i=0;i<5;i++)g.box(0,-.06+i*.032,-.392,.22,.014,.02,i%2?0xff5a18:HOT,GL(2.7),{b:.003});for(const s of[-1,1])g.cyl(s*.17,.24,-.36,.032,.038,.52,0x6a6660,CH,{s:12,rz:s*-.14}).cyl(s*.205,.5,-.36,.045,.036,.07,K,DK,{s:12}).cyl(s*.208,.535,-.36,.033,.033,.01,HOT,GL(2.4),{s:12}).ring(s*.165,.12,-.36,.045,.01,IV,MT,{rx:HP,s:14});}]],
  core3:[['torso',g=>{g.ring(0,.2,.245,.125,.018,0xb0b4b6,CH,{s:32}).ring(0,.2,.255,.1,.012,0x40ffd0,GL(2.52),{s:32});for(let i=0;i<6;i++){const a=i*1.047+.52;g.box(Math.cos(a)*.128,.2+Math.sin(a)*.128,.25,.05,.028,.045,i%2?RD:IV,MT,{rz:a,b:.006});}for(const s of[-1,1])g.cyl(s*.2,.2,.2,.012,.012,.16,0x40ffd0,GL(1.26),{rz:HP,ry:s*.55,s:8});}]],
  armour1:[...LR(s=>[['torso','dread.pl'+(s>0?'L':'R'),[s*.165,.37,.245],[.12,s*-.25,s*-.2],.27,1.05]]),['torso',g=>{g.box(0,.03,.2,.2,.13,.07,IV,MT,{t:[1.25,1],b:.02}).box(0,.03,.238,.1,.03,.01,RD,MT,{b:.004});for(const s of[-1,1])for(const y of[-.02,.08])g.cyl(s*.085,y,.235,.01,.01,.015,0xb0b4b6,CH,{rx:HP,s:8});}]],
  armour2:[['torso',g=>{for(const s of[-1,1]){g.box(s*.47,.475,-.03,.27,.055,.37,IV,MT,{b:.022,rz:s*-.3}).box(s*.5,.505,-.03,.1,.03,.38,RD,MT,{b:.01,rz:s*-.3}).box(s*.605,.345,-.03,.05,.2,.33,IV,MT,{b:.02,rz:s*.14}).box(s*.628,.3,-.03,.035,.2,.24,K,DK,{b:.012,rz:s*.14}).box(s*.655,.3,-.03,.012,.03,.18,0xb07a22,MT,{b:.004,rz:s*.14}).box(s*.36,.5,-.03,.06,.12,.2,K,DK,{b:.015}).box(s*.47,.42,.155,.2,.1,.04,0x43464a,MT,{b:.014,rz:s*-.3}).box(s*.47,.42,-.215,.2,.1,.04,0x43464a,MT,{b:.014,rz:s*-.3});for(const z of[-.16,.1])for(const x of[.4,.55])g.cyl(s*x,.53-(x-.4)*.3,z,.014,.014,.025,0xb0b4b6,CH,{rz:s*-.3,s:8});}}]],
  armour3:LR(s=>{const n=s>0?'L':'R';return[['th'+n,g=>{for(let i=0;i<3;i++)g.box(s*.085,-.1-i*.11,.165-i*.012,.13,.095,.05,i%2?IV:0x43464a,MT,{b:.012,rx:.1}).box(s*.085,-.1-i*.11,.193-i*.012,.07,.014,.008,HOT,GL(2.4),{b:.002});}],['ua'+n,g=>{for(let i=0;i<2;i++)g.box(s*.03,.255,.07-i*.14,.13,.05,.11,IV,MT,{b:.012}).box(s*.03,.283,.07-i*.14,.08,.008,.016,HOT,GL(2.4),{b:.002});}]];}),
  arms1:LR(s=>[['fa'+(s>0?'L':'R'),'foreman.x_mortar',[s*.125,-.27,0],[0,0,0],.5,1.05]]),
  arms2:LR(s=>{const n=s>0?'L':'R';return[['fa'+n,g=>{g.cyl(s*.1,-.14,-.15,.105,.105,.1,K,DK,{rz:HP,s:22}).cyl(s*.155,-.14,-.15,.075,.085,.02,RD,MT,{rz:HP,s:22}).cyl(s*.168,-.14,-.15,.02,.02,.02,0xb0b4b6,CH,{rz:HP,s:10});for(let i=0;i<9;i++){const k=i/8,a=k*1.9;g.box(s*.1,-.14-.0-Math.sin(a)*.12-k*.06,-.15+(1-Math.cos(a))*.13,.07,.018,.03,i%2?0xb07a22:0x8a5c16,CH,{rx:a,b:.005});}}]];}),
  arms3:LR(s=>{const n=s>0?'L':'R';return[['fa'+n,g=>{for(let i=0;i<4;i++)g.ring(s*.035,-.22-i*.07,.0,.125-i*.007,.016,0x8a4a22,CH,{rx:HP,s:26}).ring(s*.035,-.255-i*.07,.0,.118-i*.007,.008,ICE,GL(2.1),{rx:HP,s:26});for(const a of[.6,2.2,3.8,5.4])g.box(s*.035+Math.cos(a)*.125,-.33,Math.sin(a)*.125,.022,.28,.022,K,DK,{b:.005});}]];}),
  pods1:[['torso','marauder.pack',[.33,.63,-.15],[-.06,0,0],.62,1.05],['torso',g=>g.box(.31,.5,-.18,.15,.2,.13,K,DK,{b:.02}).cyl(.31,.55,-.18,.05,.045,.15,0xb0b4b6,CH,{rz:HP,s:14})]],
  pods2:[['torso','marauder.pack',[-.33,.63,-.15],[-.06,0,0],.62,1.05],['torso',g=>g.box(-.31,.5,-.18,.15,.2,.13,K,DK,{b:.02}).cyl(-.31,.55,-.18,.05,.045,.15,0xb0b4b6,CH,{rz:HP,s:14})]],
  pods3:LR(s=>[['torso','marauder.pack',[s*.33,.77,-.18],[-.06,0,0],.62,1.05],['torso',g=>{g.box(s*.33,.7,-.07,.3,.02,.18,RD,MT,{b:.006}).box(s*.49,.75,-.12,.025,.2,.16,K,DK,{b:.008}).box(s*.505,.75,-.12,.008,.14,.02,0xff3a1c,GL(2.5),{b:.002});}]]),
  legs1:LR(s=>{const n=s>0?'L':'R';return[['sh'+n,'wasp.w'+n,[s*.03,-.2,-.215],[.35,0,0],.24,1.1],['sh'+n,g=>g.cyl(s*.03,-.225,-.205,.07,.07,.012,0x5ac8ff,GL(1.43),{rx:.35,s:20}).box(s*.03,-.16,-.14,.06,.12,.08,K,DK,{b:.015})]];}),
  legs2:LR(s=>{const n=s>0?'L':'R';return[['sh'+n,g=>{g.cyl(s*.14,-.28,.03,.022,.022,.3,0xb0b4b6,CH,{s:10}).cyl(s*.14,-.16,.03,.034,.034,.2,K,DK,{s:12}).cyl(s*.14,-.41,.03,.04,.03,.06,K,DK,{s:12});}],['ft'+n,g=>{g.box(0,-.15,.05,.3,.07,.42,K,DK,{b:.02}).box(0,-.13,.27,.26,.05,.05,0xb07a22,MT,{b:.012});for(const x of[-1,1])g.box(x*.152,-.145,.04,.012,.028,.3,HOT,GL(2.4),{b:.003});for(let i=0;i<4;i++)g.cyl(-.09+i*.06,-.13,.3,0,.02,.07,0xb0b4b6,CH,{rx:HP,s:8});}]];}),
  legs3:LR(s=>{const n=s>0?'L':'R';return[['sh'+n,g=>{for(let i=0;i<3;i++)g.box(s*(.17+i*.012),-.1-i*.12,-.04,.018,.11,.2-i*.03,IV,MT,{b:.006,rx:.5,rz:s*.25}).box(s*(.183+i*.012),-.1-i*.12,-.04,.006,.016,.17-i*.03,ICE,GL(2.1),{b:.002,rx:.5,rz:s*.25});}],['pelvis','wasp.w'+n,[s*.25,.02,-.12],[.5,0,s*.35],.24,1.1],['pelvis',g=>g.cyl(s*.25,.0,-.12,.07,.07,.012,0x5ac8ff,GL(1.43),{rx:.5,rz:s*.35,s:20})]];})};

const E=new THREE.Euler(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),M=new THREE.Matrix4();
export class Gear{
  constructor(scene,mat){this.scene=scene;this.mat=mat;this.list=[];this.geo={};this.key='';}
  parts(id){return PARTS[id].filter(p=>typeof p[1]==='function'||SKIN[p[1].split('.')[0]]?.geo[p[1].split('.')[1]]);}
  piece(j,geo,mat,L,tint,id){const m=new THREE.InstancedMesh(geo,mat,1);m.setColorAt(0,new THREE.Color(tint,tint,tint));m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.visible=false;this.scene.add(m);this.list.push({j,m,L,id});return m;}
  // up: {head:2,...}. `fly` keeps one upgrade as separate pieces so it can be animated into place.
  set(up,fly=null){const key=JSON.stringify(up)+fly+serviceKey();if(key===this.key)return;this.key=key;this.clear();const G={};
    for(const s of SYSTEMS)for(let t=1;t<=(up[s.id]||0);t++){const id=s.id+t;for(const p of this.parts(id)){const[j,src,pos,rot,sc,br]=p;
        if(typeof src==='function'){const k=id===fly?j+'!':j;src(G[k]||(G[k]=new Geo(2.2)));}
        else{const[a,b]=src.split('.'),g=SKIN[a].geo[b];if(!g.boundingBox)g.computeBoundingBox();const L=new THREE.Matrix4().compose(V.set(...pos),Q.setFromEuler(E.set(...rot)),S.setScalar(sc)).multiply(M.makeTranslation(...g.boundingBox.getCenter(new THREE.Vector3()).negate()));this.piece(j,g,SKIN[a].w&&g.userData.mat||SKIN[a].mat,L,br||1,id);}}}
    insignia(G);
    for(const k in G){const m=this.piece(k.replace('!',''),G[k].build(),this.mat,null,1,k.endsWith('!')?fly:null);m.userData.own=true;}}
  clear(){for(const p of this.list){this.scene.remove(p.m);if(p.m.userData.own)p.m.geometry.dispose();p.m.dispose();}this.list=[];}
  move(scene){if(scene===this.scene)return;this.scene=scene;for(const p of this.list)scene.add(p.m);}
  // off: world-space offset for the pieces of upgrade `id` while they are being fitted
  draw(r,show=true,id=null,off=null){for(const p of this.list){p.m.visible=show&&!r.hide[p.j];if(!p.m.visible)continue;M.copy(r.o[p.j].matrixWorld);if(p.L)M.multiply(p.L);if(off&&p.id===id){M.elements[12]+=off.x;M.elements[13]+=off.y;M.elements[14]+=off.z;}p.m.setMatrixAt(0,M);p.m.instanceMatrix.needsUpdate=true;}}
}
// where the welders aim, per upgrade: a joint and a local point
export const SEAM=(()=>{const o={};for(const id in PARTS){const L=PARTS[id].map(p=>{if(typeof p[1]!=='function')return[p[0],...p[2]];const g=new Geo();p[1](g);const n=g.p.length/3;let x=0,y=0,z=0;for(let i=0;i<n;i++){x+=g.p[i*3];y+=g.p[i*3+1];z+=g.p[i*3+2];}return[p[0],x/n,y/n,z/n];});o[id]=L;}return o;})();
