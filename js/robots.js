// Robot models (built from code) and their procedural animation.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {SKIN} from './skins.js';
import {clamp,damp,lerp} from './util.js';

const MT=[.4,.42,0],DK=[.75,.42,0],CH=[.95,.22,0],GL=g=>[0,.5,g],HP=Math.PI/2;
const N=()=>new Geo(1.1);
// ---- detail helpers ----
const piston=(g,x,y,z,len,r,o={})=>g.cyl(x,y,z,r,r,len,0x2a2e32,DK,{s:8,...o}).cyl(x,y,z,r*.55,r*.55,len*1.5,0xc4c9cc,CH,{s:8,...o});
const bolts=(g,pts,r=.014)=>{for(const[x,y,z]of pts)g.cyl(x,y,z,r,r,.02,0x9aa0a4,CH,{s:6,rx:HP});return g;};
const vents=(g,x,y,z,w,n,step=.035,col=0x121416)=>{for(let i=0;i<n;i++)g.box(x,y-i*step,z,w,step*.45,.03,col,DK,{b:.004,rx:.4});return g;};
const hose=(g,pts,r,col=0x17191b)=>Geo.lod&&r<.05?g:g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),8,r,6),0,0,0,col,[.2,.6,0]);
const spike=(g,x,y,z,r,h,col,o={})=>g.cyl(x,y,z,0,r,h,col,CH,{s:5,...o});
const bullets=(g,x,y,z,n,dx,dy,dz=0)=>{if(!Geo.lod)for(let i=0;i<n;i++)g.cyl(x+dx*i,y+dy*i,z+dz*i,.011,.013,.075,0xd8a23c,[.9,.25,0],{s:6,rx:HP});return g;};

/* Humanoids. Limbs hang along -Y from their pivot; +Z is forward.
   style: hero | trooper | hunter | reaper | heavy | foreman */
function humanoid(o){
  const{A,B,D,E,W=1,style}=o,p={},hero=style==='hero',big=style==='heavy'||style==='foreman',reap=style==='reaper',hunt=style==='hunter';
  // ---- hips ----
  const q=p.pelvis=N();
  q.box(0,0,0,.32*W,.18,.24,D,DK).cyl(0,.13,0,.1*W,.13*W,.16,D,DK,{s:12}).ring(0,.17,0,.105*W,.014,0x8c9296,CH,{rx:HP,s:14});
  q.box(0,-.05,.13,.15*W,.24,.07,A,MT,{t:[1.25,1],b:.025}).box(0,-.03,.17,.07*W,.15,.03,B,MT,{b:.012});
  for(const s of[-1,1]){q.box(s*.2*W,-.02,0,.08,.27,.25,A,MT,{t:[.8,.8],b:.03}).box(s*.235*W,-.05,0,.03,.15,.15,B,MT,{b:.012}).box(s*.13*W,-.08,.13,.09*W,.17,.05,A,MT,{rz:s*.16,b:.02});piston(q,s*.1*W,.1,-.1,.16,.022,{rz:s*.35});}
  q.box(0,-.05,-.13,.22*W,.2,.06,A,MT,{b:.02});
  if(hero||style==='trooper')for(const s of[-1,1]){q.box(s*.245*W,-.02,.06,.05,.13,.07,0x2b2f2a,DK,{b:.012}).box(s*.245*W,-.02,-.05,.05,.13,.07,0x2b2f2a,DK,{b:.012}).box(s*.247*W,.05,.06,.045,.02,.05,0xd8a23c,CH);}
  // ---- torso ----
  const t=p.torso=N();
  for(let i=0;i<3;i++)t.box(0,.03+i*.07,.02,(.25+i*.025)*W,.06,.2+i*.015,i%2?0x2f3337:D,DK,{b:.016});
  for(const s of[-1,1]){piston(t,s*.14*W,.12,.03,.17,.02,{rz:s*-.18});hose(t,[[s*.09*W,.0,-.1],[s*.2*W,.1,-.13],[s*.17*W,.25,-.12]],.016);
    // chest plates, angled back from the centre
    t.box(s*.145*W,.43,.13,.255*W,.27,.13,A,MT,{b:.04,ry:s*.26,t:[1.06,.8]}).box(s*.17*W,.475,.2,.16*W,.045,.03,B,MT,{b:.01,ry:s*.26}).box(s*.15*W,.28,.13,.2*W,.1,.1,A,MT,{b:.025,ry:s*.2});vents(t,s*.17*W,.41,.203,.11*W,3,.03);
    t.box(s*.26*W,.42,0,.1*W,.32,.28,D,DK,{b:.03}).box(s*.255*W,.58,0,.16*W,.07,.3,A,MT,{b:.025,rz:s*-.12});
    bolts(t,[[s*.24*W,.52,.175],[s*.05*W,.53,.2]]);}
  t.box(0,.38,0,.44*W,.38,.24,D,DK,{b:.05}).box(0,.6,.1,.2*W,.07,.14,A,MT,{b:.025}).cyl(0,.63,0,.1*W,.13*W,.07,0x2f3337,DK,{s:12});
  // chest light
  t.cyl(0,.42,.205,.052,.06,.05,0x2f3337,DK,{rx:HP,s:12}).cyl(0,.42,.225,.036,.036,.03,E,GL(hero?5:3.5),{rx:HP,s:12}).ring(0,.42,.235,.052,.01,0xb4babd,CH,{s:14});
  // back
  t.box(0,.38,-.19,.34*W,.38,.14,D,DK,{b:.04});for(let i=0;i<5;i++)t.box(0,.1+i*.1,-.13-Math.sin(i*.8)*.03,.07,.07,.08,0x8c9296,CH,{b:.02});
  if(hero){for(const s of[-1,1]){t.box(s*.12,.42,-.3,.14,.3,.13,A,MT,{b:.04,t:[.8,.8]}).box(s*.12,.5,-.37,.08,.12,.02,B,MT).cyl(s*.12,.23,-.31,.05,.065,.1,0x2a2e32,DK,{s:12}).cyl(s*.12,.18,-.31,.045,.045,.02,E,GL(4),{s:12});t.box(s*.27,.66,-.18,.04,.27,.1,A,MT,{rz:s*-.28,rx:-.15,b:.015}).box(s*.29,.73,-.2,.045,.05,.07,B,MT,{rz:s*-.28,rx:-.15});}
    t.cyl(0,.25,-.33,.095,.095,.2,0x3c4338,DK,{rz:HP,s:14}).ring(.1,.25,-.33,.08,.012,0xd8a23c,CH,{ry:HP}).ring(-.1,.25,-.33,.08,.012,0xd8a23c,CH,{ry:HP});bullets(t,.12,.27,-.27,9,.02,.012,.033);bullets(t,-.12,.27,-.27,9,-.02,.012,.033);
    for(let i=0;i<8;i++)bullets(t,-.2+i*.055,.3+i*.033,.235,1,0,0);}
  else if(big){t.box(0,.74,-.06,.5*W,.2,.34,A,MT,{b:.06,t:[.8,.7]}).box(0,.24,.2,.32*W,.16,.1,B,MT,{b:.03});for(const s of[-1,1]){t.cyl(s*.2*W,.76,-.3,.06,.085,.5,0x4a4f52,DK,{s:12}).cyl(s*.2*W,1.02,-.3,.07,.07,.05,0x15171a,DK,{s:12}).cyl(s*.2*W,1.045,-.3,.045,.045,.01,0xff5a1c,GL(3),{s:12});hose(t,[[s*.12*W,.2,.18],[s*.3*W,.24,.2],[s*.33*W,.45,.1]],.024);for(let i=0;i<3;i++)spike(t,s*(.12+i*.07)*W,.88-i*.03,0,.035,.15,0xb4babd,{rz:s*-.25});}
    if(style==='foreman'){t.cyl(0,.42,-.42,.17,.17,.5,0xc8641c,[.3,.4,0],{s:16});for(const y of[.25,.42,.6])t.ring(0,y,-.42,.175,.018,0x2a2e32,DK,{rx:HP,s:16});t.cyl(0,.42,-.42,.174,.174,.07,0xffc030,GL(2.4),{s:16});}}
  else{t.box(0,.42,-.29,.24*W,.28,.1,A,MT,{b:.03,t:[.8,.8]});vents(t,0,.5,-.345,.14,4);if(hunt)for(const s of[-1,1])t.cyl(s*.1,.4,-.36,.05,.05,.3,0xb4541c,MT,{s:10}).cyl(s*.1,.56,-.36,.025,.04,.05,0x8c9296,CH,{s:8});
    if(reap)for(const s of[-1,1])for(let i=0;i<3;i++)spike(t,s*(.1+i*.05),.62+i*.02-.05,-.26,.022,.34-i*.06,0xb4babd,{rx:-.7,rz:s*-(.25+i*.22)});
    if(style==='trooper')t.cyl(.15,.78,-.24,.006,.01,.36,D,DK,{s:5}).box(-.13,.62,-.25,.07,.12,.07,B,MT);}
  // ---- head ----
  const h=p.head=N();h.cyl(0,.01,0,.05,.07,.1,D,DK).cyl(.045,.02,-.03,.012,.012,.12,0xc4c9cc,CH,{s:6}).cyl(-.045,.02,-.03,.012,.012,.12,0xc4c9cc,CH,{s:6});
  if(hero){h.box(0,.17,-.01,.2,.2,.25,A,MT,{b:.055,t:[.78,.8]}).box(0,.155,.11,.185,.075,.06,0x0a0c0f,[.3,.12,0],{b:.02}).box(0,.157,.142,.165,.026,.012,E,GL(10)).box(0,.205,.115,.19,.03,.07,A,MT,{b:.01,rx:.25}).box(0,.065,.1,.12,.08,.1,0x2f3337,DK,{b:.02,t:[1.15,1]});vents(h,0,.085,.155,.07,3,.022);
    for(const s of[-1,1])h.box(s*.085,.08,.07,.03,.1,.14,A,MT,{b:.012,rz:s*-.1}).cyl(s*.11,.16,-.02,.05,.05,.035,B,MT,{rz:HP,s:12}).cyl(s*.132,.16,-.02,.025,.025,.01,0x2f3337,DK,{rz:HP,s:10});h.box(.0,.285,-.03,.035,.07,.22,B,MT,{b:.012,t:[.6,.7,0,-.02]}).cyl(.12,.3,-.06,.004,.007,.26,D,DK,{s:5});}
  else if(style==='trooper'){ // skull-like: brow, two slit eyes, grille teeth
    h.box(0,.16,-.02,.18,.19,.23,A,MT,{b:.05,t:[.72,.72]}).box(0,.17,.095,.17,.035,.05,A,MT,{b:.01,rx:.35}).box(0,.13,.085,.15,.05,.04,0x08090a,DK).box(0,.055,.07,.11,.08,.1,0x35393d,DK,{b:.015});
    for(const s of[-1,1])h.box(s*.042,.135,.11,.05,.016,.012,E,GL(12),{rz:s*.28}).box(s*.1,.12,-.01,.025,.13,.12,B,MT,{b:.01}).box(s*.08,.07,.06,.02,.09,.08,A,MT,{b:.006});for(let i=0;i<5;i++)h.box(-.036+i*.018,.05,.124,.008,.05,.01,0xc4c9cc,CH);h.box(0,.27,-.05,.03,.03,.16,B,MT);}
  else if(hunt){h.box(0,.15,0,.2,.17,.26,A,MT,{b:.05,t:[.6,.6,0,-.03]}).box(0,.1,.1,.17,.08,.1,0x24272b,DK,{b:.03});for(const[x,y,r]of[[0,.16,.034],[.055,.125,.022],[-.055,.125,.022]])h.cyl(x,y,.125,r,r*1.2,.05,0x2f3337,DK,{rx:HP,s:10}).cyl(x,y,.152,r*.75,r*.75,.008,E,GL(10),{rx:HP,s:10});for(const s of[-1,1])h.cyl(s*.05,.04,.13,.025,.03,.09,0x6a7074,MT,{rx:HP,s:8}),hose(h,[[s*.06,.03,.15],[s*.12,-.03,.08],[s*.08,-.06,-.05]],.014);h.box(0,.24,-.08,.05,.1,.16,B,MT,{rx:-.3,b:.012});}
  else if(reap){h.box(0,.15,-.01,.15,.2,.25,A,MT,{b:.04,t:[.6,.55,0,-.05]}).box(0,.16,.09,.14,.018,.07,E,GL(12),{rx:.1}).box(0,.065,.09,.09,.1,.07,0xb4babd,CH,{b:.02,t:[1.5,1]});for(const s of[-1,1])spike(h,s*.1,.27,-.08,.028,.3,0xc4c9cc,{rx:-.75,rz:s*-.35}),spike(h,s*.035,.01,.12,.013,.07,0xc4c9cc,{rx:Math.PI});h.box(0,.27,-.06,.02,.06,.22,B,MT,{rx:-.2});}
  else{h.box(0,.07,.03,.28,.2,.28,A,MT,{b:.06,t:[.8,.8]}).box(0,.085,.17,.22,.05,.04,0x08090a,DK).box(0,-.02,.14,.2,.08,.12,0x35393d,DK,{b:.02}).box(0,.13,.16,.26,.035,.08,B,MT,{rx:.3,b:.01});for(const s of[-1,1]){h.box(s*.055,.085,.194,.07,.02,.01,E,GL(11),{rz:s*.25});spike(h,s*.16,.1,.1,.035,.26,0xd8d2c2,{rx:.9,rz:s*-.9});}for(let i=0;i<5;i++)h.box(-.06+i*.03,-.02,.205,.014,.06,.012,0xc4c9cc,CH);}
  // ---- limbs ----
  for(const[n,s]of[['L',1],['R',-1]]){
    const u=p['ua'+n]=N();u.ball(0,0,0,.085*W,0x2f3337,DK).cyl(0,-.17,0,.045*W,.05*W,.26,D,DK,{s:10});piston(u,-s*.03*W,-.18,-.05*W,.14,.016);
    // layered shoulder armour
    const sc=big?1.15:hero?1.05:.95;u.box(s*.05*sc,.045,0,.2*W*sc,.14,.27*W*sc,A,MT,{b:.05,t:[.72,.74],rz:s*-.14}).box(s*.09*sc,-.04,0,.13*W*sc,.11,.25*W*sc,A,MT,{b:.03,rz:s*-.08}).box(s*.11*sc,-.11,0,.09*W*sc,.08,.2*W*sc,hero?B:D,MT,{b:.025}).box(s*.1*sc,.06,0,.1*W*sc,.03,.29*W*sc,B,MT,{b:.01,rz:s*-.14});
    if(!hero)for(let i=-1;i<2;i++)spike(u,s*(.08+.03*W),.14*sc,i*.075*W,.024*W,(big?.18:reap?.2:.12),0xb4babd,{rz:s*-.45});else u.box(s*.165,.02,0,.012,.08,.1,E,GL(1.6));
    u.box(0,-.21,.03,.1*W,.14,.09*W,A,MT,{b:.025});
    const f=p['fa'+n]=N();f.cyl(0,0,0,.055*W,.055*W,.13*W,0x2f3337,DK,{rz:HP,s:12}).cyl(0,0,0,.03*W,.03*W,.145*W,0xb4babd,CH,{rz:HP,s:10}).box(0,-.16,0,.1*W,.2,.11*W,D,DK,{b:.02}).box(s*.05*W,-.15,0,.05*W,.24,.15*W,A,MT,{b:.022,t:[.8,1.15]}).box(0,-.15,-.06*W,.11*W,.22,.035,A,MT,{b:.014}).box(s*.078*W,-.13,0,.012,.13,.05,B,MT);piston(f,-s*.045*W,-.15,.045*W,.15,.013);
    f.box(0,-.3,0,.075*W,.09,.09*W,0x2a2e32,DK,{b:.018});for(let i=0;i<3;i++)f.box((i-1)*.024*W,-.345,.045*W,.019*W,.05,.05*W,0x8c9296,CH,{b:.006});
    if(hero){ /* weapons are separate parts, see heroGuns */ }
    else if(style==='heavy'&&n==='R'){f.cyl(0,-.42,.05,.11,.13,.2,0x2a2e32,DK,{s:14}).ring(0,-.34,.05,.125,.018,B,MT,{rx:HP,s:16});for(let i=0;i<6;i++)f.cyl(Math.cos(i*1.047)*.066,-.79,.05+Math.sin(i*1.047)*.066,.021,.021,.56,0x3a3f44,CH,{s:7});for(const y of[-.6,-.8,-1.02])f.cyl(0,y,.05,.098,.098,.035,0x22262a,DK,{s:14});f.cyl(0,-1.05,.05,.03,.03,.04,E,GL(1.5));hose(f,[[0,-.4,-.06],[s*.14,-.2,-.16],[s*.06,.05,-.14]],.03,0x8a6a24);}
    else if(style==='heavy'){f.box(0,-.55,.05,.28,.36,.28,A,MT,{b:.04}).box(0,-.55,.05,.3,.08,.3,B,MT,{b:.02});for(const a of[-.07,.07])for(const b of[-.07,.07])f.cyl(a,-.735,.05+b,.055,.055,.03,0x15171a,DK).cyl(a,-.74,.05+b,.035,.01,.07,0xd83a1c,GL(1));}
    else if(style==='foreman'&&n==='L'){ // circular saw
      f.box(0,-.46,0,.2,.32,.2,A,MT,{b:.04}).cyl(0,-.72,0,.4,.4,.03,0xc4c9cc,CH,{rz:HP,s:28});for(let i=0;i<18;i++){const a=i*.349;spike(f,0,-.72+Math.sin(a)*.43,Math.cos(a)*.43,.05,.12,0xe0e4e6,{rx:HP-a});}f.cyl(0,-.72,0,.14,.14,.08,0xff6a1c,GL(1.6),{rz:HP,s:16}).box(s*.1,-.62,0,.05,.5,.16,B,MT,{b:.02});}
    else if(style==='foreman'){f.cyl(0,-.62,.02,.13,.15,.62,0x3a3f44,DK,{s:14}).cyl(0,-.95,.02,.17,.15,.14,A,MT,{s:14}).cyl(0,-1.03,.02,.11,.11,.02,0xff6a1c,GL(4),{s:14});for(const y of[-.45,-.62,-.8])f.ring(0,y,.02,.155,.022,B,MT,{rx:HP,s:16});}
    else if(reap){ // forearm blade
      f.box(s*.05,-.28,-.02,.05,.3,.1,0x2a2e32,DK,{b:.012}).box(s*.055,-.66,.0,.022,.72,.13,0xc9ced2,CH,{b:.01,t:[1,1]}).box(s*.055,-.66,.072,.012,.7,.02,E,GL(3.5),{b:.003}).cyl(s*.055,-1.07,-.0,.07,.0,.12,0xc9ced2,CH,{s:4});for(let i=0;i<3;i++)spike(f,0,-.345-.05,(i-1)*.03,.014,.14,0xc4c9cc,{rx:Math.PI});}
    else if(n==='R'){const S=hunt;f.box(0,-.44,.06,S?.09:.065,.3,S?.13:.1,0x23262b,CH,{b:.015}).cyl(0,S?-.68:-.68,.085,S?.032:.02,S?.036:.022,S?.3:.28,0x3a3f44,CH,{s:10}).box(0,-.38,-.05,.045,.09,.17,0x15171a,DK).box(0,-.5,.125,.035,.22,.025,B,MT).cyl(0,-.45,.15,.022,.022,.14,0x15171a,DK,{s:8}).cyl(0,-.53,.15,.015,.015,.01,E,GL(4),{s:8});if(S)f.cyl(0,-.68,.03,.032,.036,.3,0x3a3f44,CH,{s:10}).cyl(0,-.52,.0,.06,.06,.08,0x5a3a1c,MT,{s:12});else f.box(0,-.44,-.02,.04,.09,.12,0xd8a23c,CH,{b:.008,rx:.3});f.cyl(0,S?-.84:-.83,.085,S?.042:.03,S?.042:.03,.05,0x15171a,DK,{s:10});}
    // ---- legs ----
    const th=p['th'+n]=N();th.ball(0,0,0,.085*W,0x2f3337,DK).cyl(0,-.22,0,.055*W,.05*W,.4,D,DK,{s:10}).box(s*.015*W,-.18,.055*W,.15*W,.3,.09*W,A,MT,{b:.035,t:[1.15,1.1]}).box(s*.075*W,-.18,0,.06*W,.27,.17*W,A,MT,{b:.028,t:[1.1,1.1]}).box(s*.108*W,-.16,0,.016,.15,.08,B,MT).box(0,-.33,.06*W,.1*W,.05,.06*W,0x2f3337,DK,{b:.012});piston(th,-s*.03*W,-.24,-.07*W,.2,.018);bolts(th,[[s*.05*W,-.07,.105*W],[-s*.03*W,-.07,.105*W]]);
    const sh=p['sh'+n]=N();sh.cyl(0,0,0,.062*W,.062*W,.14*W,0x2f3337,DK,{rz:HP,s:12}).cyl(0,0,0,.032*W,.032*W,.155*W,0xb4babd,CH,{rz:HP,s:10}).box(0,.01,.07*W,.11*W,.15,.06,hero?B:A,MT,{b:.025,t:[.75,1]}).cyl(0,-.2,0,.04*W,.045*W,.36,D,DK,{s:10}).box(0,-.23,.045*W,.12*W,.29,.08*W,A,MT,{b:.03,t:[1.2,1.25]}).box(0,-.2,.09*W,.035*W,.22,.02,B,MT,{b:.006});
    for(const k of[-1,1])sh.box(k*.055*W,-.22,-.005,.035*W,.25,.13*W,A,MT,{b:.014,t:[1,1.15]});piston(sh,0,-.2,-.065*W,.2,.02);if(!hero)spike(sh,0,.03,.125*W,.035*W,reap||big?.2:.12,0xb4babd,{rx:HP});else sh.box(0,-.3,-.09,.06,.08,.03,E,GL(1));
    const ft=p['ft'+n]=N();ft.cyl(0,-.005,0,.045*W,.045*W,.13*W,0x2f3337,DK,{rz:HP,s:10}).box(0,-.03,.03,.14*W,.07,.22,A,MT,{b:.025,t:[.75,.75,0,-.03]});for(const k of[-1,1])ft.box(k*.042*W,-.06,.185,.06*W,.05,.13,reap?0xb4babd:B,MT,{b:.016,t:[.8,.6,0,-.02]});ft.box(0,-.06,-.1,.09*W,.055,.1,0x2f3337,DK,{b:.014}).box(0,-.085,.03,.13*W,.02,.3,0x15171a,DK);
  }
  const J={pelvis:['',0,0,0],torso:['pelvis',0,.16,0],head:['torso',0,big?.74:.66,big?.17:.02],
    uaL:['torso',.37*W,.5,0],faL:['uaL',0,-.33,0],uaR:['torso',-.37*W,.5,0],faR:['uaR',0,-.33,0],
    thL:['pelvis',.14*W,-.04,0],shL:['thL',0,-.44,0],ftL:['shL',0,-.44,0],thR:['pelvis',-.14*W,-.04,0],shR:['thR',0,-.44,0],ftR:['shR',0,-.44,0]};
  if(hero)heroGuns(p,J,B,E);
  return{p,J,kind:'biped',big,style};
}
function heroGuns(p,J,B,E){const K=[.85,.28,0];
  const g=Array.from({length:10},N);
  // Twin Hornets: machine pistols with visible magazines
  g[0].box(0,-.44,.06,.085,.32,.13,0x2b2f34,K,{b:.02}).cyl(0,-.7,.085,.024,.028,.26,0x3a3f44,CH,{s:10}).cyl(0,-.8,.085,.036,.036,.08,0x15171a,DK,{s:10}).cyl(0,-.66,.03,.018,.018,.16,0x8d9296,CH,{s:8}).box(0,-.42,-.07,.05,.11,.22,0x24272b,DK,{b:.01,rx:.15}).box(0,-.46,.14,.045,.24,.025,B,MT).box(.047,-.44,.06,.008,.2,.035,E,GL(4)).box(-.047,-.44,.06,.008,.2,.035,E,GL(4));bullets(g[0],0,-.44,-.16,3,0,.022);
  // Breaker: double-barrelled hand cannon
  g[1].box(0,-.44,.06,.13,.3,.15,0x2b2f34,K,{b:.025});for(const s of[-1,1])g[1].cyl(s*.036,-.76,.085,.036,.04,.38,0x54595d,CH,{s:12}).cyl(s*.036,-.945,.085,.043,.043,.03,0x15171a,DK,{s:12}).cyl(s*.036,-.965,.085,.026,.026,.004,0xff8a30,GL(1),{s:10});g[1].box(0,-.66,.03,.11,.18,.06,0x7a4a24,[.1,.6,0],{b:.02}).box(0,-.44,.145,.08,.2,.03,B,MT);for(let i=0;i<4;i++)g[1].cyl(.08,-.36-i*.045,.06,.016,.016,.06,0xd8401c,[.1,.5,0],{rz:0,rx:HP,s:8});
  // Thresher: minigun, barrels are a separate spinning part
  g[2].cyl(0,-.4,.06,.1,.115,.24,0x2b2f34,K,{s:14}).ring(0,-.3,.06,.105,.014,B,MT,{rx:HP,s:16}).cyl(0,-.44,-.1,.07,.07,.13,0x3c4338,DK,{rz:HP,s:14}).cyl(0,-.52,.06,.115,.115,.02,E,GL(3),{s:16}).box(0,-.4,.19,.05,.2,.05,B,MT,{b:.012});bullets(g[2],0,-.4,-.06,6,0,-.012,.012);
  const sp={2:N(),5:N(),7:N(),9:N()};for(let i=0;i<6;i++)sp[2].cyl(Math.cos(i*1.047)*.058,-.78,Math.sin(i*1.047)*.058,.018,.018,.52,0x7a8186,CH,{s:7});for(const y of[-.6,-.82,-1.0])sp[2].cyl(0,y,0,.083,.083,.03,0x22262a,DK,{s:12});
  // Sunlance: rocket tube
  g[3].cyl(0,-.5,.08,.095,.095,.62,0x4c5a4a,[.3,.5,0],{s:16}).cyl(0,-.83,.08,.115,.1,.08,0x2b2f34,K,{s:16}).cyl(0,-.865,.08,.07,.0,.1,0xd8401c,GL(1.4),{s:12}).cyl(0,-.17,.08,.08,.11,.08,0x2b2f34,K,{s:16}).box(0,-.45,.2,.05,.22,.06,0x15171a,DK,{b:.012}).box(0,-.56,.2,.035,.01,.035,E,GL(6));for(const y of[-.35,-.65])g[3].ring(0,y,.08,.098,.012,B,MT,{rx:HP,s:18});
  // Skewer: railgun, two long rails with a charged gap
  for(const q of[-1,1])g[4].box(q*.045,-.72,.08,.035,.86,.1,0x3a4046,K,{b:.012}).box(q*.045,-1.1,.08,.045,.1,.12,B,MT,{b:.012});g[4].box(0,-.74,.08,.022,.8,.04,0x50d0ff,GL(7)).box(0,-.36,.08,.15,.24,.17,0x2b2f34,K,{b:.03});for(let i=0;i<4;i++)g[4].ring(0,-.52-i*.14,.08,.085,.013,0xc9ced2,CH,{rx:HP,s:14});
  // Buzzkill: saw blade launcher
  g[5].box(0,-.42,.05,.13,.34,.12,0xd8a21a,MT,{b:.025}).box(0,-.44,.1,.3,.16,.035,0x2b2f34,K,{b:.012});for(const q of[-1,1])g[5].box(q*.15,-.6,.08,.03,.34,.05,0x2b2f34,K,{b:.01}).box(q*.07,-.4,.12,.03,.2,.01,0x15171a,DK);
  sp[5].cyl(0,0,0,.14,.14,.014,0xc9ced2,CH,{rx:HP,s:20}).cyl(0,0,0,.05,.05,.03,0xd8401c,MT,{rx:HP,s:12}).ring(0,0,0,.115,.008,0xff8a30,GL(3),{s:20});for(let i=0;i<12;i++){const a=i*.5236;sp[5].box(Math.cos(a)*.15,Math.sin(a)*.15,0,.045,.045,.01,0xe4e8ea,CH,{rz:a+.5,b:.001});}
  // Yoink: gravity gun with three claws
  g[6].cyl(0,-.42,.07,.09,.11,.3,0x4a3a66,[.5,.4,0],{s:14}).ball(0,-.66,.07,.07,0xa860ff,GL(6),{s:12}).ring(0,-.56,.07,.1,.016,0xc9ced2,CH,{rx:HP,s:16});for(let i=0;i<3;i++){const a=i*2.094;g[6].box(Math.cos(a)*.11,-.68,.07+Math.sin(a)*.11,.03,.26,.04,0x2b2f34,K,{b:.01,ry:-a}).box(Math.cos(a)*.08,-.82,.07+Math.sin(a)*.08,.025,.1,.03,0xc9ced2,CH,{b:.006,ry:-a});}
  // Event Horizon: black hole launcher
  g[7].cyl(0,-.42,.09,.13,.13,.34,0x23262b,K,{s:18}).cyl(0,-.7,.09,.17,.14,.16,0x3a4046,K,{s:18}).cyl(0,-.785,.09,.14,.14,.01,0x000000,DK,{s:18}).box(0,-.4,.24,.07,.26,.05,B,MT,{b:.015});for(const y of[-.3,-.52])g[7].ring(0,y,.09,.135,.015,0xff7a20,GL(3),{rx:HP,s:20});
  sp[7].ring(0,-.8,0,.15,.018,0xffa040,GL(6),{rx:HP,s:22}).ball(.15,-.8,0,.03,0xffffff,GL(8),{s:8});
  // Turncoat: hacking dart gun with an antenna
  g[8].box(0,-.4,.06,.1,.3,.13,0x2f4a38,MT,{b:.025}).cyl(0,-.7,.08,.02,.026,.34,0x3a3f44,CH,{s:10}).cyl(0,-.88,.08,.03,.02,.04,0x40ff80,GL(5),{s:10}).box(0,-.4,.13,.06,.16,.01,0x40ff80,GL(3)).cyl(.06,-.3,.17,.006,.006,.16,0xc9ced2,CH,{rx:HP,s:6}).cyl(.06,-.3,.26,.05,.01,.03,0xc9ced2,CH,{rx:HP,s:12});
  // Disco Fever: party bomb launcher with a mirror ball
  g[9].cyl(0,-.44,.08,.1,.1,.44,0xd83a9a,[.3,.35,0],{s:16}).cyl(0,-.67,.08,.13,.1,.05,0xe8c050,CH,{s:16});for(let i=0;i<5;i++)g[9].ring(0,-.28-i*.085,.08,.104,.009,[0xff5ac8,0x50e0ff,0xffd040,0x60ff80,0xb070ff][i],GL(4),{rx:HP,s:16});
  sp[9].add(new THREE.IcosahedronGeometry(.1,2),0,0,0,0xdfe6ee,[1,.12,0]);for(let i=0;i<26;i++){const y=1-i/12.5,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.4;sp[9].ball(Math.cos(a)*r*.095,y*.095,Math.sin(a)*r*.095,.013,[0xff5ac8,0x50e0ff,0xffd040,0x60ff80][i%4],GL(3),{s:5,t:4});}
  for(let i=0;i<10;i++)for(const n of['L','R']){p['g'+i+n]=g[i];J['g'+i+n]=['fa'+n,0,0,0];}
  for(const[i,y,z]of[[2,0,.06],[5,-.74,.08],[7,0,.09],[9,-.74,.08]])for(const n of['L','R']){p['b'+i+n]=sp[i];J['b'+i+n]=['g'+i+n,0,y,z];}}

// Legged machines: body on n two-segment legs, with a turret that turns on its own.
function walker(o){const{A,B,D,E,n,L1,L2,H,boss}=o,p={},J={},legs=[];
  const b=p.body=N(),t=p.turret=N();
  if(!boss){ // war spider
    b.ball(0,0,-.05,.5,D,DK,{sc:[1,.45,1.15],s:16}).cyl(0,.16,0,.36,.42,.1,0x2f3337,DK,{s:18}).ring(0,.2,0,.37,.025,0x9aa0a4,CH,{rx:HP,s:22}).box(0,-.02,.45,.42,.2,.26,A,MT,{b:.05,t:[.7,.7]}).box(0,-.2,0,.4,.1,.6,A,MT,{b:.03});
    for(const s of[-1,1]){b.box(s*.3,.06,.1,.3,.14,.6,A,MT,{b:.05,rz:s*-.25,t:[.8,.8]}).box(s*.36,.14,.1,.1,.04,.5,B,MT,{b:.012,rz:s*-.25});spike(b,s*.13,-.14,.64,.045,.34,0xc9ced2,{rx:2.2,rz:s*.25});b.box(s*.1,.0,.585,.07,.03,.02,E,GL(10),{rz:s*.3}).box(s*.17,.06,.55,.04,.025,.02,E,GL(10)).box(s*.05,.06,.59,.03,.025,.02,E,GL(10));}
    // abdomen with glowing reactor
    b.ball(0,.14,-.78,.46,A,MT,{sc:[1,.78,1.2],s:18,t:12}).ball(0,.2,-.78,.43,0x15171a,DK,{sc:[1,.8,1.1]});for(let i=0;i<4;i++)b.add(new THREE.TorusGeometry(.43-Math.abs(i-1.3)*.05,.035,6,18,Math.PI),0,.14,-.48-i*.2,i%2?B:0x2f3337,MT);b.ball(0,.3,-1.16,.16,E,GL(4)).cyl(0,.05,-1.34,.02,.1,.2,0xc9ced2,CH,{rx:-HP-.3,s:8});
    for(const s of[-1,1])hose(b,[[s*.2,.1,-.3],[s*.35,.35,-.55],[s*.2,.42,-.85]],.03);
    t.cyl(0,.08,0,.28,.33,.16,A,MT,{s:16}).box(0,.24,.02,.42,.22,.48,A,MT,{b:.06,t:[.7,.75]}).box(0,.24,.28,.14,.1,.06,0x0a0c0f,DK).cyl(0,.24,.32,.035,.035,.02,E,GL(10),{rx:HP}).box(0,.37,-.05,.1,.05,.34,B,MT,{b:.015});
    for(const s of[-1,1]){t.box(s*.3,.24,.08,.15,.18,.42,0x2b2f34,DK,{b:.03}).cyl(s*.3,.24,.58,.04,.05,.62,0x54595d,CH,{rx:HP,s:12}).cyl(s*.3,.24,.9,.06,.06,.1,0x15171a,DK,{rx:HP,s:12}).cyl(s*.3,.24,.955,.035,.035,.01,0xff5a1c,GL(2),{rx:HP,s:10}).box(s*.385,.24,.05,.02,.1,.3,B,MT);}
    J.body=['',0,0,0];J.turret=['body',0,.2,0];
  }else{ // Dreadnought: a walking battleship
    b.cyl(0,.1,0,.85,1,.4,D,DK,{s:20}).cyl(0,.36,0,.62,.75,.2,0x2f3337,DK,{s:20}).ring(0,.42,0,.68,.05,0x9aa0a4,CH,{rx:HP,s:28}).box(0,-.16,0,1.3,.24,1.5,A,MT,{b:.08}).box(0,-.1,.82,.7,.3,.2,B,MT,{b:.05});for(const s of[-1,1]){b.box(s*.75,.08,0,.34,.34,1.1,A,MT,{b:.08,t:[.7,.9]});for(let i=-1;i<2;i++)b.box(s*.93,.08,i*.3,.03,.1,.16,E,GL(2));hose(b,[[s*.3,.1,-.9],[s*.5,.6,-.8],[s*.4,1,-.4]],.07);}
    for(let i=0;i<5;i++)t.cyl(0,.05+i*.1,0,.42-i%2*.05,.42-i%2*.05,.09,i%2?0x2f3337:D,DK,{s:18});
    t.box(0,1.0,-.05,1.5,.95,1.05,D,DK,{b:.12,t:[1.1,.9]}).box(0,.68,.5,.9,.28,.24,A,MT,{b:.07}).box(0,1.58,-.1,1.3,.22,.95,A,MT,{b:.08,t:[.8,.8]}).box(0,1.52,.44,.8,.14,.14,B,MT,{b:.04});
    // core cavity, seen once the plates are gone
    t.cyl(0,1.12,.48,.34,.4,.14,0x2f3337,CH,{rx:HP,s:24}).ring(0,1.12,.56,.35,.05,0xc9ced2,CH,{s:28});for(let i=0;i<8;i++){const a=i*.785;t.box(Math.cos(a)*.44,1.12+Math.sin(a)*.44,.5,.1,.06,.1,0xd8a21a,MT,{rz:a});}
    for(const s of[-1,1]){t.box(s*.72,1.2,-.05,.3,.6,.8,A,MT,{b:.08}).cyl(s*.42,1.95,-.5,.13,.18,.9,0x3a3f44,DK,{s:14}).cyl(s*.42,2.42,-.5,.16,.16,.08,0x15171a,DK,{s:14}).cyl(s*.42,2.47,-.5,.11,.11,.01,0xff5a1c,GL(4),{s:14});for(let i=0;i<4;i++)spike(t,s*(.2+i*.14),1.78-i*.03,-.1,.06,.32,0xc9ced2,{rz:s*-.3});vents(t,s*.45,1.5,-.6,.35,5,.08);}
    t.box(0,1.05,-.62,1.1,.8,.3,A,MT,{b:.08}).cyl(0,1.05,-.78,.28,.28,.1,E,GL(1.6),{rx:HP,s:20}).ring(0,1.05,-.8,.3,.05,0x2f3337,DK,{s:22});
    const c=p.core=N();c.ball(0,0,0,.28,0xff3050,GL(6),{s:18,t:12}).ring(0,0,0,.33,.03,0xc9ced2,CH,{rx:.6,s:24}).ring(0,0,0,.33,.03,0xc9ced2,CH,{rx:-.6,s:24});
    for(const[k,s]of[['plL',1],['plR',-1]]){const g=p[k]=N();g.box(0,0,0,.72,1.0,.2,A,MT,{b:.07,ry:s*.25,t:[1.05,1]}).box(s*.03,.08,.12,.46,.5,.08,A,MT,{b:.04,ry:s*.25}).box(s*.04,.08,.17,.3,.1,.05,B,MT,{b:.02,ry:s*.25}).box(s*.02,-.34,.13,.5,.12,.06,B,MT,{b:.02,ry:s*.25}).box(s*.16,.3,.12,.16,.04,.06,E,GL(3),{ry:s*.25});bolts(g,[[-.26,.42,.12],[.26,.42,.12],[-.26,-.42,.12],[.26,-.42,.12]],.035);for(let i=0;i<3;i++)spike(g,s*(.1+i*.12),.55,.02,.05,.24,0xc9ced2);}
    const h=p.head=N();h.cyl(0,-.05,-.05,.16,.22,.2,0x2f3337,DK,{s:14}).box(0,.2,.05,.5,.36,.56,A,MT,{b:.1,t:[.7,.7]}).box(0,.24,.32,.44,.09,.08,A,MT,{b:.02,rx:.35}).box(0,.15,.33,.38,.1,.05,0x08090a,DK).box(0,.0,.28,.3,.16,.2,0x35393d,DK,{b:.04,t:[1.2,1]}).cyl(0,.14,.36,.06,.07,.08,0x2f3337,CH,{rx:HP,s:14}).cyl(0,.14,.405,.045,.045,.01,E,GL(14),{rx:HP,s:14});for(const s of[-1,1]){h.box(s*.13,.16,.365,.1,.035,.02,E,GL(12),{rz:s*.3});spike(h,s*.3,.34,.0,.09,.62,0xd8d2c2,{rz:s*-.75,rx:-.2});h.box(s*.27,.12,.02,.1,.26,.36,B,MT,{b:.03});}for(let i=0;i<7;i++)spike(h,-.12+i*.04,-.06,.39,.018,.1,0xd8d2c2,{rx:Math.PI});
    const shoulder=(g,s)=>g.ball(0,0,0,.34,0x2f3337,DK,{s:16}).box(s*.12,.2,0,.72,.36,.86,A,MT,{b:.1,t:[.7,.7]}).box(s*.16,.08,0,.6,.12,.92,B,MT,{b:.03}).box(s*.05,-.34,0,.3,.5,.34,D,DK,{b:.06});
    const r=p.gunR=shoulder(N(),-1);r.box(-.02,-.62,.1,.5,.42,.7,A,MT,{b:.08}).cyl(0,-.62,.52,.24,.26,.3,0x2b2f34,DK,{rx:HP,s:18});for(let i=0;i<8;i++)r.cyl(Math.cos(i*.785)*.15,-.62+Math.sin(i*.785)*.15,1.15,.045,.045,1.2,0x6a7074,CH,{rx:HP,s:8});for(const z of[.8,1.2,1.62])r.cyl(0,-.62,z,.21,.21,.07,0x22262a,DK,{rx:HP,s:18});r.cyl(-.3,-.66,.0,.24,.24,.3,0x3c4338,DK,{rz:HP,s:18});bullets(r,-.1,-.45,.1,10,-.015,.02,-.03);
    const l=p.gunL=shoulder(N(),1);l.box(.02,-.62,.25,.74,.68,1,A,MT,{b:.08}).box(.02,-.62,.28,.78,.16,.9,B,MT,{b:.03});for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)l.cyl(.02+i*.21,-.62+j*.19,.76,.082,.082,.06,0x15171a,DK,{rx:HP,s:12}).cyl(.02+i*.21,-.62+j*.19,.79,.0,.06,.12,0xd83a1c,GL(1.4),{rx:HP,s:10});
    Object.assign(J,{body:['',0,0,0],turret:['body',0,.42,0],core:['turret',0,1.12,.56],plL:['turret',.37,1.12,.68],plR:['turret',-.37,1.12,.68],head:['turret',0,1.72,.3],gunL:['turret',1.16,1.35,0],gunR:['turret',-1.16,1.35,0]});
  }
  const ug=N(),lg=N(),w=boss?2.1:1;
  ug.ball(0,0,0,.13*w,0x2f3337,DK).box(0,-L1*.5,0,.13*w,L1*.9,.17*w,D,DK,{b:.03}).box(0,-L1*.48,-.07*w,.19*w,L1*.78,.1*w,A,MT,{b:.035,t:[.8,1]}).box(0,-L1*.5,-.13*w,.07*w,L1*.5,.03*w,B,MT,{b:.01});piston(ug,0,-L1*.5,.1*w,L1*.45,.028*w);spike(ug,0,-L1*.95,-.16*w,.05*w,.26*w,0xc9ced2,{rx:-1.9});
  lg.cyl(0,0,0,.11*w,.11*w,.2*w,0x2f3337,DK,{rz:HP,s:14}).cyl(0,0,0,.06*w,.06*w,.22*w,0xb4babd,CH,{rz:HP,s:10}).box(0,-L2*.35,0,.12*w,L2*.62,.14*w,A,MT,{b:.03,t:[1.35,1.35]}).box(0,-L2*.3,-.09*w,.06*w,L2*.35,.03*w,B,MT,{b:.008}).box(.0,-L2*.25,.085*w,.04*w,L2*.3,.02*w,E,GL(1.6));
  if(boss)lg.cyl(0,-L2*.8,0,.13,.2,L2*.3,D,DK,{s:12}).cyl(0,-L2+.08,0,.3,.4,.18,A,MT,{s:12}).cyl(0,-L2+.02,0,.42,.42,.06,0x15171a,DK,{s:12});else lg.cyl(0,-L2*.8,0,.055,.012,L2*.42,0xc9ced2,CH,{s:6});
  for(let i=0;i<n;i++){const s=i%2?-1:1,k=Math.floor(i/2),m=n/2,f=m>1?k/(m-1)*2-1:0;const a=s*(HP-f*(boss?.78:.72));legs.push({a,s,hip:[Math.sin(a)*(boss?.8:.4),boss?0:0,Math.cos(a)*(boss?.8:.45)],home:[Math.sin(a)*o.R,Math.cos(a)*o.R],grp:(k+(s>0?0:1))%2});p['u'+i]=ug;p['l'+i]=lg;J['u'+i]=['',...legs[i].hip];J['l'+i]=['u'+i,0,-L1,0];}
  return{p,J,kind:'walker',legs,L1,L2,H,boss};}

// Grinder: a spiked wheel with a grudge
function wheel(){const p={},A=0x3e4548,B=0xe0a81c,E=0xff3010,w=p.wheel=N();
  w.add(new THREE.TorusGeometry(.92,.2,10,30),0,0,0,0x22262a,[.3,.6,0],0,HP,0).add(new THREE.TorusGeometry(.72,.07,8,30),.13,0,0,0x9aa0a4,CH,0,HP,0).add(new THREE.TorusGeometry(.72,.07,8,30),-.13,0,0,0x9aa0a4,CH,0,HP,0);
  for(let i=0;i<14;i++){const a=i*.4488;for(const s of[-1,1])spike(w,s*.1,Math.sin(a+s*.11)*1.16,Math.cos(a+s*.11)*1.16,.07,.3,0xd6dadd,{rx:HP-(a+s*.11)});}
  for(let i=0;i<6;i++)w.box(0,Math.sin(i*1.047)*.4,Math.cos(i*1.047)*.4,.12,.1,.66,B,MT,{rx:-i*1.047,b:.02});w.cyl(0,0,0,.2,.2,.42,0x2f3337,DK,{rz:HP,s:16}).cyl(0,0,0,.13,.13,.46,E,GL(3),{rz:HP,s:16});
  const b=p.body=N();for(const s of[-1,1]){b.box(s*.38,.1,0,.16,.5,1.2,A,MT,{b:.06,t:[.7,.8]}).box(s*.47,.1,0,.04,.16,.9,B,MT,{b:.012}).cyl(s*.38,0,0,.22,.22,.24,0x2f3337,DK,{rz:HP,s:16}).box(s*.34,.75,-.12,.12,1.0,.26,A,MT,{b:.04,rz:s*.2}).cyl(s*.48,.1,.72,.05,.06,.5,0x54595d,CH,{rx:HP,s:10}).cyl(s*.48,.1,.98,.07,.07,.08,0x15171a,DK,{rx:HP,s:10});spike(b,s*.5,.36,.35,.07,.5,0xd6dadd,{rx:1.1,rz:s*-.4});}
  b.box(0,1.34,-.05,.6,.36,.62,A,MT,{b:.08,t:[.7,.7]}).box(0,1.36,.25,.46,.12,.08,0x08090a,DK).box(0,1.48,.24,.54,.06,.14,B,MT,{rx:.4,b:.015});for(const s of[-1,1]){b.box(s*.1,1.36,.3,.14,.04,.02,E,GL(12),{rz:s*.3});spike(b,s*.34,1.5,0,.08,.5,0xd8d2c2,{rz:s*-.8});}for(let i=0;i<6;i++)spike(b,-.15+i*.06,1.22,.27,.025,.12,0xd8d2c2,{rx:Math.PI});b.cyl(0,1.55,-.32,.06,.09,.4,0x3a3f44,DK,{rx:-.5,s:10}).cyl(0,1.72,-.42,.05,.05,.02,0xff6a1c,GL(4),{rx:-.5,s:10});
  return{p,J:{body:['',0,0,0],wheel:['body',0,0,0]},kind:'wheel'};}

// Wasp: a heavy gunship
function wasp(){const p={},A=0x3b454a,B=0xe0a81c,E=0xff3010,D=0x24282b,b=p.body=N();
  b.box(0,0,.05,.62,.52,1.5,A,MT,{b:.14,t:[.6,.8]}).box(0,-.1,.85,.44,.34,.5,A,MT,{b:.1,t:[.6,.5,0,-.1]}).box(0,.06,.98,.34,.1,.3,0x0a0c0f,[.3,.12,0],{b:.03,rx:.5}).box(0,.3,-.1,.2,.14,1.1,B,MT,{b:.04}).box(0,0,-1.1,.24,.24,1.1,A,MT,{b:.06,t:[.7,1]}).box(0,.3,-1.5,.06,.6,.36,B,MT,{b:.02,rx:-.4}).cyl(0,-.02,-.72,.16,.2,.2,0x2f3337,DK,{rx:HP,s:14}).ball(0,-.02,-.8,.14,0xff6a1c,GL(3));
  for(const s of[-1,1]){b.box(s*.13,-.06,1.1,.12,.05,.03,E,GL(12),{rz:s*.35}).box(s*.6,.06,0,.8,.1,.34,D,DK,{b:.03,rz:s*.12}).box(s*.55,.12,0,.5,.05,.26,B,MT,{b:.012,rz:s*.12}).box(s*.42,-.26,.1,.2,.2,.7,A,MT,{b:.04}).box(s*.35,.02,-1.35,.5,.05,.24,A,MT,{b:.015});for(const[i,j]of[[-.05,-.05],[.05,-.05],[-.05,.05],[.05,.05]])b.cyl(s*.42+i,-.26+j,.46,.035,.035,.04,0xd83a1c,GL(1.2),{rx:HP,s:8});spike(b,s*.16,-.24,1.05,.04,.4,0xc9ced2,{rx:1.9,rz:s*.15});}
  b.cyl(0,-.34,.6,.11,.13,.16,0x2f3337,DK,{s:12});for(let i=0;i<4;i++)b.cyl(Math.cos(i*1.571)*.05,-.42+Math.sin(i*1.571)*.05,.95,.02,.02,.6,0x6a7074,CH,{rx:HP,s:7});b.cyl(0,-.42,1.1,.075,.075,.05,0x22262a,DK,{rx:HP,s:12});
  for(const[n,s]of[['L',1],['R',-1]]){const w=p['w'+n]=N();w.add(new THREE.TorusGeometry(.52,.07,8,26),0,0,0,A,MT,HP,0,0).add(new THREE.TorusGeometry(.52,.03,6,26),0,.08,0,B,MT,HP,0,0).cyl(0,0,0,.1,.12,.2,0x2f3337,DK,{s:12});for(let i=0;i<3;i++)w.box(Math.cos(i*2.094)*.27,.02,Math.sin(i*2.094)*.27,.5,.02,.1,0x15171a,DK,{ry:-i*2.094,rx:.25});w.cyl(0,-.06,0,.44,.44,.01,0xff7a28,GL(.9),{s:24});}
  return{p,J:{body:['',0,0,0],wL:['body',1.15,.16,0],wR:['body',-1.15,.16,0]},kind:'drone'};}

export const KIND={
  hero:()=>humanoid({A:0xe2ddd0,B:0xe0421c,D:0x2a2e33,E:0x50e0ff,style:'hero'}),
  trooper:()=>humanoid({A:0x465056,B:0xe8ae1c,D:0x2a2d30,E:0xff2a10,style:'trooper'}),
  hunter:()=>humanoid({A:0x7e1e12,B:0x34373c,D:0x26282c,E:0xffb020,W:1.02,style:'hunter'}),
  reaper:()=>humanoid({A:0x202328,B:0x9a1c2c,D:0x1c1e21,E:0xff1838,W:.94,style:'reaper'}),
  heavy:()=>humanoid({A:0x4a5344,B:0xe8ae1c,D:0x2a2d30,E:0xff3010,W:1.5,style:'heavy'}),
  foreman:()=>humanoid({A:0xa8560f,B:0x2c3034,D:0x24272b,E:0xff3a10,W:1.55,style:'foreman'}),
  spider:()=>walker({A:0x3a4146,B:0xe0a81c,D:0x24282b,E:0xff3010,n:6,L1:.95,L2:1.45,H:1.15,R:1.75}),
  widow:()=>walker({A:0x1e2025,B:0xc21c34,D:0x1a1c1f,E:0xff1c50,n:8,L1:.95,L2:1.45,H:1.15,R:1.75}),
  dread:()=>walker({A:0x3a4049,B:0xd42c1c,D:0x24272d,E:0xff2440,n:4,L1:1.25,L2:1.75,H:1.75,R:1.9,boss:true}),
  grinder:wheel,wasp};
export const SCALE={hero:1.08,trooper:1.04,hunter:1.08,reaper:1.12,heavy:1.28,foreman:1.95,spider:1,widow:1.75,dread:1.35,grinder:1,wasp:1};
const CAP={hero:14,foreman:2,widow:2,dread:2,spider:10,grinder:10,wasp:10,heavy:14};

// put a detailed model on the code-built rig: same joints, different lengths and offsets
function fit(d,sk,n){for(const q in sk.geo)if(q==='u'||q==='l')for(let i=0;i<4;i++)d.p[q+i]=sk.geo[q];else d.p[q]=sk.geo[q];
  for(const q in sk.J)d.J[q]=sk.J[q];
  if(n==='hero'){d.rig={hip:1.08,w:.2,th:.45,sh:.56,ank:.2,ua:.24,fa:.42};for(const q in d.J)if(/^g\d/.test(q))d.J[q]=[d.J[q][0],0,GUNY,GUNZ];}
  return d.J;}
const GUNY=-.06,GUNZ=.09;
// One InstancedMesh per body part, shared by every robot of that kind and by blown-off parts.
export class Bots{
  constructor(scene,mat){this.scene=scene;this.mat=mat;this.k={};}
  kind(n){if(this.k[n])return this.k[n];const d=KIND[n](),sk=SKIN[n],cap=CAP[n]||46,k={J:sk?fit(d,sk,n):d.J,kind:d.kind,d,names:Object.keys(d.J),mesh:[{},{}],list:[]};
    Geo.lod=1;const far=KIND[n]();Geo.lod=0;if(sk)fit(far,sk,n);
    [d,far].forEach((D,l)=>{const built=new Map();for(const q of k.names){const src=D.p[q];let e=built.get(src);if(!e){const copies=k.names.filter(x=>D.p[x]===src).length;const gs=src.isBufferGeometry,m=new THREE.InstancedMesh(gs?src:src.build(),gs?sk.mat:this.mat,cap*copies);m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.scene.add(m);built.set(src,e=m);k.list.push(m);}k.mesh[l][q]=e;}});
    return this.k[n]=k;}
  make(n){const k=this.kind(n),r={n,k,root:new THREE.Object3D(),o:{},flash:0,ph:Math.random()*6,hide:{},tint:null};
    r.root.scale.setScalar(SCALE[n]);r.root.rotation.order='YXZ';
    for(const q of k.names){const[j,x,y,z]=k.J[q],o=new THREE.Object3D();o.position.set(x,y,z);(j?r.o[j]:r.root).add(o);r.o[q]=o;}
    return r;}
  begin(){for(const n in this.k)for(const m of this.k[n].list)m.count=0;}
  put(n,q,mat,f=1,g=f,b=f,l=1){const m=this.k[n].mesh[l][q];if(!m)return;if(m.count>=m.instanceMatrix.count)return;m.setMatrixAt(m.count,mat);const c=m.instanceColor.array,i=m.count*3;c[i]=f;c[i+1]=g;c[i+2]=b;m.count++;}
  draw(r){r.root.updateMatrixWorld(true);const f=1+r.flash*4,t=r.tint;for(const q of r.k.names)if(!r.hide[q])this.put(r.n,q,r.o[q].matrixWorld,f*(t?t[0]:1),f*(t?t[1]:1),f*(t?t[2]:1),r.far?1:0);}
  end(){for(const n in this.k)for(const m of this.k[n].list){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}}
}

// ---------- animation ----------
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),mt=new THREE.Matrix4(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
// orient a limb so that -Y points along dir, with +Z turned toward pole
function limb(o,dir,pole,pq){b.copy(dir).negate().normalize();c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();a.crossVectors(b,c);mt.makeBasis(a,b,c);o.quaternion.setFromRotationMatrix(mt);if(pq)o.quaternion.premultiply(qb.copy(pq).invert());}
const T=new THREE.Vector3(),D1=new THREE.Vector3(),D2=new THREE.Vector3(),PO=new THREE.Vector3();
// two-bone IK in the parent's space; the joint bends toward pole
function ik(o1,o2,s,t,l1,l2,pole,zref){T.subVectors(t,s);let L=clamp(T.length(),Math.abs(l1-l2)+.05,(l1+l2)*.998);T.normalize();
  const k=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),h=Math.sqrt(Math.max(0,1-k*k));PO.copy(pole).addScaledVector(T,-pole.dot(T)).normalize();
  D1.copy(T).multiplyScalar(k).addScaledVector(PO,h);D2.copy(T).multiplyScalar(L).addScaledVector(D1,-l1).normalize();
  limb(o1,D1,zref);limb(o2,D2,zref,o1.quaternion);}
const s1=new THREE.Vector3(),t1=new THREE.Vector3(),p1=new THREE.Vector3(),z1=new THREE.Vector3(),aimL=new THREE.Vector3(),iq=new THREE.Quaternion();

const RIG={hip:.9,w:.14,th:.44,sh:.44,ank:.1,ua:.33,fa:.34};
/* st: {x,y,z,yaw,vx,vz,aim,tilt 0..1,tx,tz (tilt direction),air,recoil,crouch,flail,swing,spin,roll,curl,sink} */
export function pose(r,st,dt){
  r.flash=Math.max(0,r.flash-dt*9);const k=r.k.kind;
  if(k==='walker')return poseWalker(r,st,dt);if(k==='wheel')return poseWheel(r,st,dt);if(k==='drone')return poseDrone(r,st,dt);
  const o=r.o,sc=SCALE[r.n],hero=r.n==='hero',big=r.k.d.big,reap=r.n==='reaper';
  const sy=Math.sin(st.yaw),cy=Math.cos(st.yaw),lf=(st.vx*sy+st.vz*cy)/sc,ls=(st.vx*cy-st.vz*sy)/sc,sp=Math.hypot(lf,ls),tilt=st.tilt||0;
  r.sp=damp(r.sp||0,sp,12,dt);const run=clamp(r.sp/5.5,0,1),mv=clamp(r.sp/1.2,0,1);
  const stride=.16+run*.3;r.ph+=dt*(r.sp/(stride*2)*Math.PI*.62+.001);
  const crouch=(st.crouch||0),bob=Math.sin(r.ph*2)*.03*mv,R=r.k.d.rig||RIG,hip=R.hip-crouch*.3-run*.05+bob;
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
  o.head.rotation.set(clamp(-pit*.5,-.8,.8)-(reap?.25:0),clamp(yw-ty,-.9,.9)*.8+(st.flail?Math.sin(r.ph*9)*.5:0),st.flail?Math.sin(r.ph*13)*.4:0);
  const inv=1/Math.max(sp,.01),dx=ls*inv,dz=lf*inv;
  for(let i=0;i<2;i++){const sd=i?-1:1,n=i?'R':'L',ph=r.ph+i*Math.PI,w=R.w*(big?1.5:1),jt=r.k.J['th'+n];
    s1.set(sd*w,R===RIG?-.04:jt[2],0);
    if(st.flail&&st.air){t1.set(sd*(w+.1),-.62+.16*Math.sin(r.ph*14+i*3),.1+.3*Math.sin(r.ph*11+i*2));r.ph+=dt*.5;}
    else if(tilt>.3){t1.set(sd*(w+.05),-.78-.06*Math.sin(r.ph+i*2),-.12+(i?.22:-.1)*tilt);}
    else{const c0=Math.cos(ph)*stride*mv,l=Math.max(0,-Math.sin(ph))*(.1+run*.2)*mv;t1.set(sd*(w+.03+(big?.06:0))+dx*c0,-hip+R.ank+l+(st.air?.12:0),dz*c0+.02+(mv<.5?(i?-.12:.1)*(1-mv):0));}
    p1.set(sd*.12,0,1);z1.set(0,0,1);ik(o['th'+n],o['sh'+n],s1,t1,R.th,R.sh,p1,z1);
    o['ft'+n].quaternion.copy(o['th'+n].quaternion).multiply(o['sh'+n].quaternion).invert();if(tilt>.3)o['ft'+n].rotateX(.9);else o['ft'+n].rotateX(Math.max(0,-Math.sin(ph))*.5*mv);}
  qb.copy(o.pelvis.quaternion).multiply(o.torso.quaternion).invert();aimL.applyQuaternion(qb);
  for(let i=0;i<2;i++){const sd=i?-1:1,n=i?'R':'L',rc=(i?st.recR:st.recL)||0;
    const J=r.k.J['ua'+n];s1.set(J[1],J[2],J[3]);
    const single=!hero&&!big&&!reap;let free=false;
    if(st.flail){t1.copy(s1).add(p1.set(sd*.34+.16*Math.sin(r.ph*12+i*2),.3+.25*Math.sin(r.ph*15+i*3),.1+.3*Math.cos(r.ph*10+i)));free=true;}
    else if(reap){const sw=st.swing||0,k=i?sw:sw>.5?sw-.3:0;t1.copy(s1).add(p1.set(sd*(.3-k*.75),-.12+.55*Math.sin(k*3.1),.2+.38*Math.sin(k*3.1)));free=true;}
    else if(r.n==='foreman'&&!i){const k=st.swing||0;t1.copy(s1).add(p1.set(.12-k*.35,-.15+.5*Math.sin(k*3.1),.34+.2*k));free=k>0;}
    else if(single&&!i)t1.copy(s1).addScaledVector(aimL,.42).add(p1.set(-.3,-.1,0));
    else t1.copy(s1).addScaledVector(aimL,(big?.5:.57)-rc*.13).add(p1.set(-sd*(hero?.02:big?0:.16),-.06+rc*.05,0));
    if(st.relaxed){t1.copy(s1).add(p1.set(sd*.06,-.52,.22));free=true;}
    p1.set(sd*.7,-1,-.2);z1.set(0,1,.01).addScaledVector(aimL,-aimL.y);if(z1.lengthSq()<.02)z1.set(0,0,-1);
    ik(o['ua'+n],o['fa'+n],s1,t1,R.ua,R.fa,p1,z1);
    if(!free&&!(single&&!i)){limb(o['fa'+n],aimL,z1,o['ua'+n].quaternion);if(rc)o['fa'+n].rotateX(-rc*.3);}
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
  if(d.boss){o.turret.rotation.set(0,Math.atan2(Math.sin(ay),Math.cos(ay)),0);o.gunR.rotation.x=ap-(st.recR||0)*.06;o.gunL.rotation.x=ap*.8-(st.recL||0)*.1;o.head.rotation.set(ap*.9,0,st.flail?Math.sin(r.ph*9)*.4:0);o.core.rotation.set(r.ph*.7,r.ph,0);o.core.scale.setScalar(1+.08*Math.sin(r.ph*5));}
  else{o.turret.rotation.set(ap*.9-(st.recR||0)*.08,Math.atan2(Math.sin(ay),Math.cos(ay))+(st.flail?r.ph*6:0),0);o.body.position.y=Math.sin(r.ph*3)*.02;}}
function poseWheel(r,st,dt){const v=st.vx*Math.sin(st.yaw)+st.vz*Math.cos(st.yaw);r.ph+=dt*v/1.15;const ls=st.vx*Math.cos(st.yaw)-st.vz*Math.sin(st.yaw);r.ln=damp(r.ln||0,clamp(-ls*.09,-.45,.45),5,dt);
  r.root.position.set(st.x,st.y+1.18,st.z);r.root.rotation.set(0,st.yaw+(st.spin||0),r.ln+(st.tilt||0)*1.5);r.o.body.rotation.x=clamp(v*.02,-.2,.25)+(st.rev||0)*Math.sin(performance.now()*.09)*.06;r.o.wheel.rotation.x=r.ph+(r.rv=(r.rv||0)+(st.rev||0)*dt*22)-r.o.body.rotation.x;}
function poseDrone(r,st,dt){r.ph+=dt*3;const s=Math.sin(st.yaw),q=Math.cos(st.yaw),vf=st.vx*s+st.vz*q,vs=st.vx*q-st.vz*s;r.lf=damp(r.lf||0,vf,4,dt);r.ls=damp(r.ls||0,vs,4,dt);
  r.root.position.set(st.x,st.y+Math.sin(r.ph)*.1,st.z);r.root.rotation.set(clamp(r.lf*.05,-.4,.4)+(st.tilt||0)*.9,st.yaw+(st.spin||0),clamp(-r.ls*.07,-.5,.5));r.o.wL.rotation.set(r.lf*.05,r.ph*9,0);r.o.wR.rotation.set(r.lf*.05,-r.ph*9,0);}

const mz=new THREE.Vector3();
const MUZ={1:-.96,2:-1.05,4:-1.16,5:-.9,6:-.86,7:-.84,8:-.92,9:-.8};
const MZ={hero:[0,-.86,.085],trooper:[0,-.86,.085],hunter:[0,-.87,.06],heavy:[0,-1.08,.05],foreman:[0,-1.06,.02],reaper:[0,-.8,0]};
export function muzzle(r,side,out){const k=r.k.kind,o=r.o;let j,m;if(k==='biped'){j=o['fa'+side]||o.faR;m=r.n==='hero'?[0,(MUZ[r.gun]||-.86)+(r.k.d.rig?GUNY:0),.085+(r.k.d.rig?GUNZ:0)]:MZ[r.n];}else if(k==='walker'&&r.k.d.boss){j=side==='L'?o.gunL:side==='H'?o.head:o.gunR;m=SKIN.dread&&r.n==='dread'?(side==='L'?[.18,-.4,2.1]:side==='H'?[0,-.02,.4]:[0,-.3,2.4]):side==='L'?[0,-.6,.95]:side==='H'?[0,.14,.45]:[0,-.62,1.85];}else if(k==='walker'){j=o.turret;m=[side==='L'?.3:-.3,.24,1];}else if(k==='wheel'){j=o.body;m=[side==='L'?.48:-.48,.1,1.05];}else{j=o.body;m=[0,-.42,1.3];}
  j.updateWorldMatrix(true,false);return out.set(...m).applyMatrix4(j.matrixWorld);}
export const jointPos=(r,j,x,y,z,out)=>out.set(x,y,z).applyMatrix4(r.o[j].matrixWorld);
