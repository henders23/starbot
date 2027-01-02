// Two places on planets. The desert outpost has three rings of cover round a radio mast, for last stands.
// The ice field has trenches and a flak line that lead to one enormous gun, for landings.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {rnd,pick,clamp,seeded} from '../util.js';
import {P} from '../fx.js';
import {Spot} from './rooms.js';
import {outdoor,weather,horizon,far,fbm} from './land.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],RB=[.05,.85,0],GL=g=>[0,.5,g],BK=0x24272a,GR=0x6a7074;
// a wall of sandbags, n long and h high, along x or z
const bags=(s,x,z,n,h,ax,tint)=>{for(let j=0;j<h;j++)for(let i=0;i<n-(j%2);i++){const q=(i-(n-1)/2+(j%2)*.5)*.98;s.one('sand',ax?x:x+q,ax?z+q:z,ax?HP:0,{y:.27+j*.46,jy:rnd(-.09,.09),tint,any:1});}};

// a warship that came down long ago, half under the sand
function wreck(g,x,y,z,ry,rz){g.base=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(.1,ry,rz)),new THREE.Vector3(1,1,1));const c=0x5d5048,d=0x2c2623;
  g.box(0,0,0,70,15,20,c,MT,{b:2}).box(-46,1,0,26,11,15,c,MT,{b:2.5}).box(-64,1.5,0,14,7,9,c,MT,{b:2}).box(8,12,0,26,10,12,c,MT,{b:1.5}).box(14,20,0,12,7,8,d,DK,{b:1}).box(44,0,0,20,18,24,d,DK,{b:2});for(const s of[-1,1]){for(let i=0;i<12;i++)g.box(-30+i*5.4,0,s*10.3,3.6,11,.8,i%4===1?d:c,MT,{b:.2});g.box(0,5,s*10.8,66,1,.6,0x7a3a24,MT,{b:.1}).cyl(56,2,s*6,4,5,8,d,DK,{rz:HP,s:20}).box(-20,13,s*5,10,3,3,d,DK,{b:.4}).cyl(-29,13.5,s*5,.5,.6,12,d,CH,{rz:HP+.1,s:10});}
  for(let i=0;i<7;i++)g.ring(26+i*2.6,0,0,9.6-i*.1,.5,d,DK,{ry:HP,s:18});for(let i=0;i<5;i++)g.box(18,23+i*2,-2+i,.3,5,.3,d,DK,{rz:.2*i,b:.05});g.base=null;}

export const PLANETS={
  desert:{name:'Desert outpost',what:'Three rings of cover round a 12 m radio mast that comes down like a hammer',level(w){
    const banks=[[-30,-16,1.1,6,1.7],[-30,16,1.1,6,1.7],[30,-16,1.1,6,1.7],[30,16,1.1,6,1.7],[-16,-30,6,1.1,1.7],[16,-30,6,1.1,1.7],[-16,30,6,1.1,1.7],[16,30,6,1.1,1.7]];
    const{r,B,hgt,sun}=outdoor(w,'desert',{name:'Desert outpost',size:[88,88],banks,hill:(x,z,e)=>{const k=clamp(e/16,0,1),q=1-Math.abs(fbm(x*.02+2,z*.02+7,4)*2-1),v=1-.8*Math.exp(-(((x-62)/46)**2+((z+78)/34)**2));return k*k*(3-2*k)*(2+q*q*13)*v+Math.pow(clamp((e-50)/200,0,1),1.3)*(14+60*Math.pow(1-Math.abs(fbm(x*.008,z*.008+3,5)*2-1),2.4));}});
    const s=new Spot(w,r,{R:seeded(5)}),g=r.g,T=B.rock[0];
    let mast;const wires=new Geo(1);
    // the centre: mast on a concrete pad
    g.box(0,.1,0,7,.24,7,0x8f8574,[.1,.8,0],{b:.06});w.solid(-3.5,0,-3.5,3.5,.22,3.5);g.box(0,.235,0,6.4,.02,.2,0x8a3424,MT,{b:.002}).box(0,.235,0,.2,.02,6.4,0x8a3424,MT,{b:.002});mast=s.one('mast',0,0,0,{y:6.22});s.many('console',[[-2.4,2.2],[2.4,-2.2,Math.PI]],0,{y:.22+.88});s.many('breaker',[[2.6,1.4,HP]],0,{y:1.27});
    for(const[x,z]of[[3.4,3.4],[-3.4,-3.4],[3.4,-3.4],[-3.4,3.4]])wires.cyl(x*.72,3.9,z*.72,.03,.03,9.2,BK,RB,{rz:x>0?.46:-.46,rx:z>0?-.46:.46,s:5});
    {const m=s.mesh(wires.build());w.anim.push(()=>{m.userData.off=!mast.alive||!!mast.busy||!!mast.spent;});}
    // ring one: sandbags
    for(const k of[-1,1]){bags(s,-4.2,k*8,5,3,0);bags(s,4.2,k*8,5,3,0);bags(s,k*8,-4.2,5,3,1);bags(s,k*8,4.2,5,3,1);}s.many('ammobox',[[-6.6,6.6],[6.6,-6.6],[6.6,6.6],[-6.6,-6.6]]);
    // ring two: the camp
    s.many('hut',[[-16,-9],[-17,7,HP],[15,10,Math.PI],[13,-17,HP]]);s.many('silo',[[-9,17],[-5.6,17.4],[18,-5]]);s.many('container',[[16.5,1.5,HP],[-12,14.5],[3,-17],[5.9,-17]]);s.pile(3.1,-17,1,'container');for(const[x,z,n]of[[8,15,2],[9.3,15.2,1],[-15.5,1,2],[-3,-15.5,2],[14,-11.5,1],[-11,-14,2]])s.pile(x,z,n);s.many('barrel',[[6,17.5],[6.8,18],[-13,-5.6],[17.6,-9],[-18,2],[11,8]]);s.many('reel',[[-1,15],[13,6,HP]]);s.many('tank',[[-15,-15.5]]);s.many('trafo',[[9,-14.5]]);s.many('pallet',[[-12.4,6],[-13.6,9.6],[12,13.6],[15.6,-13]]);s.many('coil',[[-10,-11]]);s.many('gas',[[16,6.4],[16.5,6.9],[-14,-12],[-7.2,15.4]]);s.many('drum',[]);w.blocks(-1.5,-12.5,3,3,0,0xb09878);w.blocks(-12.5,-2,4,3,1,0xb09878);w.blocks(11.5,-2.5,4,3,1,0xb09878);
    // ring three: guns, buggies and rocks behind low banks
    s.many('flak',[[-25,-25,Math.PI],[26,24]]);s.many('buggy',[[-26,2,HP],[24,-14],[8,26,.2],[-8,-26,Math.PI]]);s.many('rock',[[-24,13],[22,17,HP],[-13,24],[25,4],[-22,-15,HP],[6,-25],[20,-25],[-25,25],[-35,0,HP],[35,-5],[2,36],[-5,-36,HP],[36,30],[-36,-32,HP]],0,{tint:T});s.many('boulder',[[-20,20],[19,-20],[28,11],[-29,-7],[15,25],[-15,-22],[33,-26],[-32,28],[-3,25]],0,{tint:T});for(const[x,z,ax]of[[-21,-3,1],[21,8,1],[-2,21,0],[3,-22,0]])bags(s,x,z,5,2,ax);s.many('scrap',[[28,-28],[-30,33]]);s.many('ammobox',[[-24,-11],[24,-8],[11,24]]);
    w.start={x:0,z:20,yaw:Math.PI};s.drop(...Array.from({length:14},(_,i)=>[Math.sin(i*.449)*(i%2?33:25),Math.cos(i*.449)*(i%2?33:25)]));
    wreck(g,74,13,-104,.55,.2);far(w,'rock',hgt,34,66,230,[3,17],T,.42,4,-.952);far(w,'rock',hgt,40,50,90,[.5,2],T,.35,9,-.952);
    weather(w,{n:420,box:[34,14,34],wind:[5,.1,1.6],col:0xe8c090,size:.02,alpha:.5,gust:5});horizon(w);}},

  ice:{name:'Ice field',what:'Trenches, geysers and ice spires on the way to an enormous gun. Cut its three power units',level(w){
    const banks=[];for(const[x,L]of[[-34,[[-24,-9],[-3,10],[16,28]]],[-16,[[-28,-14],[-8,4],[10,26]]],[2,[[-24,-6],[0,14],[20,30]]]])for(const[a,b]of L)for(const q of[0,5.4])banks.push([x+q,(a+b)/2,.85,(b-a)/2,1.45]);
    const{r,B,hgt}=outdoor(w,'ice',{name:'Ice field',size:[128,76],banks,hill:(x,z,e)=>{const k=clamp(e/20,0,1),q=1-Math.abs(fbm(x*.03+2,z*.03+7,4)*2-1);return k*k*(3-2*k)*(2.5+q*q*12)+Math.pow(clamp((e-40)/170,0,1),1.2)*(10+110*Math.pow(1-Math.abs(fbm(x*.009+4,z*.009+3,6)*2-1),2.6));}});
    const s=new Spot(w,r,{R:seeded(7)}),g=r.g,T=0xd8ecf6;
    s.many('flak',[[-25,-20,Math.PI],[-25,7,Math.PI],[-7,20,Math.PI],[-7,-11,Math.PI],[12,-15,Math.PI]]);s.many('drill',[[-22,26],[14,24]]);s.many('spire',[[-44,-16],[-40,20],[-10,31],[-27,-32],[10,-30],[18,4],[24,30],[27,-24],[-48,32],[34,33]],0,{tint:T});s.many('icerock',[[-47,3,HP],[-42,-27],[-24,16],[-24,-4,HP],[-20,-27],[-6,6],[-8,-22,HP],[12,8],[14,-4,HP],[20,-12],[22,16],[10,32],[-45,13],[-10,-33],[28,-5,HP],[30,20]],0,{tint:T});
    s.many('hut',[[-10,13.5],[20,-30,HP]]);s.many('container',[[-6,1,HP],[13,16],[16,-22,HP],[-23,-12]]);s.many('buggy',[[-26,1,HP],[11,2]]);s.many('tank',[[-22,-16,HP],[20,10,HP]]);s.many('silo',[[24,-15]]);for(const[x,z,n]of[[-31.3,-20,1],[-31.3,4,2],[-13.3,-2,1],[-13.3,20,2],[4.7,-12,1],[4.7,8,2],[-26,12,2],[17,20,2]])s.pile(x,z,n);s.many('barrel',[[-31,-14],[-13,-20],[4.6,24],[12,-18],[-24,10],[19,-9]]);s.many('ammobox',[[-31.3,0],[-13.3,-24],[4.7,-20],[18,0],[-31.3,22]]);s.many('gas',[[-13.5,12],[4.5,2],[4.8,2.6],[-24.5,-9.5]]);s.many('cryo',[[-20,3],[16,11]]);
    for(const[x,z]of[[-20,-8],[-6,26],[15,-9],[21,22],[-38,8],[-22,20]]){w.chaos.geyser(x,z,rnd(6,10));r.f0=1;g.ring(x,.02,z,1.45,.22,0xa9c4d2,[0,.3,0],{rx:HP,s:26}).cyl(x,-.03,z,1.3,1.3,.08,0x0e2a38,[0,.1,.1],{s:24});}
    // an arch of ice across the middle, hung with icicles
    for(const[x,z]of[[-15,-36],[-15,36],[14,-36]])for(let i=0;i<4;i++)s.one('icicle',x+i*1.1,z*.9,0,{y:.9+i*.1,tint:T,fixed:true});
    gun(w,s);w.start={x:-58,z:0,yaw:HP};s.drop([-28,-26],[-28,0],[-28,26],[-11,-28],[-11,7],[-11,28],[9,-10],[9,18],[22,0],[28,10],[30,-10],[30,28],[22,-26]);
    far(w,'spire',hgt,60,76,200,[2.5,11],0xd2e6f0,.18,3);far(w,'icerock',hgt,46,72,130,[1.5,6],0xd2e6f0,.25,8);weather(w,{n:900,box:[30,16,30],wind:[-2.6,-1.5,1.4],col:0xffffff,size:.03,alpha:.85,gust:4});horizon(w,20,330,0xa0d0ff);}}};

// ---- the gun: 40 m of barrel that fires over your head until its three power units are gone ----
function gun(w,s){const X=46,g=s.r.g,c=0x6b7276,d=0x2b3034;
  g.cyl(X,1.2,0,11,12,2.6,d,DK,{s:36}).cyl(X,3.4,0,8.6,9.4,2,c,MT,{s:36}).ring(X,2.6,0,10.9,.3,0x8a6a1c,MT,{rx:HP,s:48});for(let i=0;i<16;i++){const a=i*.3927;g.box(X+Math.cos(a)*10.9,1.3,Math.sin(a)*10.9,1,2.2,1.5,c,MT,{ry:-a,b:.12}).box(X+Math.cos(a)*9.1,3.4,Math.sin(a)*9.1,.5,1.5,1,d,DK,{ry:-a,b:.08});}
  for(const k of[-1,1])g.box(X+2,8.6,k*4.4,9,9.4,1.9,c,MT,{b:.4,t:[.55,.9,-1,0]}).box(X+2,8,k*5.45,5.5,5,.4,d,DK,{b:.1}).cyl(X,11.4,k*5.2,2,2,1.2,d,DK,{rx:HP,s:26}).box(X-1,5,k*5.5,.2,.5,.1,0xff5a30,GL(4),{b:.02}).box(X+5,5.6,k*5.5,1.6,.14,.1,0xffd8a0,GL(3),{b:.02});
  for(const[a,b,e,f]of[[X-8.4,-8.4,X+8.4,8.4],[X-11.4,-4.4,X+11.4,4.4],[X-4.4,-11.4,X+4.4,11.4]])w.solid(a,0,b,e,4.3,f);for(const k of[-1,1])w.solid(X-2,4,k*4.4-1,X+6.5,13,k*4.4+1);
  const b=new Geo(.4),T=(y,r0,r1,h,col,m=MT)=>b.cyl(0,y,0,r1,r0,h,col,m,{s:30});T(-4,2.9,3.1,7,d,DK);T(3,2.5,2.4,8,c);T(14,1.9,1.55,16,c);T(29,1.5,1.2,15,c);T(37.4,1.75,1.75,3.4,d,DK);T(39.2,1.5,1.5,.6,0x141618,RB);for(let i=0;i<9;i++)T(1+i*3.6,2.75-i*.16,2.75-i*.16,.5,i%3?d:0x8a6a1c);for(const k of[-1,1])b.cyl(0,9,k*2.4,.34,.34,15,GR,CH,{s:12}).box(0,-3,k*2.9,3,4,.6,c,MT,{b:.15}).box(k*1.5,18,0,.08,20,.3,0xff7a30,GL(1.1),{b:.02});for(let i=0;i<4;i++)b.box(0,36.6+i*.55,1.72,1.7,.2,.2,BK,DK).box(0,36.6+i*.55,-1.72,1.7,.2,.2,BK,DK);
  const m=s.mesh(b.build(),w.mHull),UP=.62,piv=[X,11.4,0];m.position.set(...piv);
  const feeds=[];for(const[x,z,a]of[[X-15,-7,0],[X-15,7,0],[X,-16,HP]]){const p=s.one('trafo',x,z,a,{tag:'gun',hp:260,any:1});if(p)feeds.push(p);const q=new THREE.CatmullRomCurve3([[x,.3,z],[(x*2+X)/3,.14,z*.9+.6],[X-(x<X?10:0),.5,z*.62],[X-(x<X?8.4:0),3.4,z*.52]].map(v=>new THREE.Vector3(...v)));for(const o of[-.18,.18])g.add(new THREE.TubeGeometry(q,22,.13,7),0,0,o,BK,RB);}w.gunFeeds=feeds;
  // the raised barrel is solid too, so shots land on it and aircraft fly round it
  const up=[];for(let k=4;k<41;k+=4){const x=X-Math.cos(UP)*k,y=piv[1]+Math.sin(UP)*k;up.push(w.solid(x-2.2,y-2.6,-2,x+2.2,y+2.6,2));}
  const S={t:5,a:UP,rec:0,dead:0,n:0};w.gun=S;w.anim.push((dt,t)=>{const G=w.game,fx=w.fx;if(!G?.player)return;const tip=k=>[piv[0]-Math.cos(S.a)*k,piv[1]+Math.sin(S.a)*k,piv[2]];
    if(!S.dead){const live=feeds.filter(p=>p.alive).length;if(!live&&feeds.length){S.dead=1;S.t=0;S.n=0;for(const c of up)w.remove(c);G.say('The gun is going');G.sound('alarm');}else{S.t-=dt;S.rec=Math.max(0,S.rec-dt*.9);if(S.t<1.6&&S.t>0&&Math.random()<dt*30){const[x,y,z]=tip(40);fx.add(P.GLOW,x+rnd(-2,2),y+rnd(-2,2),z+rnd(-2,2),0,0,0,.3,1,.1,4,1.6,.5);}
        if(S.t<0){S.t=rnd(9,13);S.rec=1;const[x,y,z]=tip(42),q=tip(60);for(let i=0;i<4;i++)fx.add(P.FLASH,x,y,z,0,0,0,.16,6+i*3,8+i*3,9,6,3);for(let i=0;i<26;i++){const k=rnd(4,26);fx.add(P.SMOKE,x,y,z,-Math.cos(S.a)*k+rnd(-5,5),Math.sin(S.a)*k+rnd(-5,5),rnd(-7,7),rnd(1.4,3),1.4,7,.5,.52,.55,.5,0,2);}fx.streak?.(q[0]-60,q[1]+40,q[2],-120,84,0,.7,7,6,5);fx.light(piv[0]-14,6,0,0xffc890,500,.3,50);G.sound('boom',{x:X,z:0},2);G.sound('boom',null,.5);G.shake(.5);for(let i=0;i<20;i++){const a=rnd(6.28);fx.add(P.SMOKE,X+Math.cos(a)*13,.4,Math.sin(a)*13,Math.cos(a)*9,.6,Math.sin(a)*9,rnd(1,2),.6,3.4,.85,.9,.95,.35,0,1.5);}}}}
    else if(S.dead===1){S.t+=dt;S.n-=dt;if(S.n<0){S.n=rnd(.16,.4);const k=rnd(-3,S.t<2?8:30),[x,y,z]=tip(k);G.explode(x,y+1,z+rnd(-2,2),4.5,60);}S.v=(S.v||0)+dt*.16*(S.t>1.4?1:0);S.a=Math.max(-.245,S.a-S.v*dt);if(S.a<=-.245){S.dead=2;G.say('Gun destroyed');G.shake(1);G.sound('boom',null,1.6);for(let i=0;i<7;i++){const[x,y,z]=tip(12+i*4.4);fx.blast(x,Math.max(1,y),z,4);for(let j=0;j<6;j++)fx.add(P.SMOKE,x,.6,z,rnd(-4,4),rnd(1,4),rnd(-9,9),rnd(2,4),1.2,5,.85,.9,.95,.5,0,1);}
          for(let i=0;i<9;i++){const[x,y,z]=tip(10+i*3.4);w.solid(x-1.8,Math.max(0,y-1.7),z-1.6,x+1.8,y+1.5,z+1.6);}for(const e of G.enemies)if(e.alive&&!e.out&&Math.abs(e.z)<2.6&&e.x<X-9&&e.x>X-42)e.hurt(900,0,-5,9);const p=G.player;if(Math.abs(p.z)<2.2&&p.x<X-9&&p.x>X-42){p.hurt(34,X,0);p.vz=p.z>=0?14:-14;p.z+=p.z>=0?1.4:-1.4;}}}
    else if(Math.random()<dt*9){const[x,y,z]=tip(rnd(-2,10));fx.smoke(x,y+1.5,z,1,2.6,.08);}
    m.rotation.z=HP-S.a;const k=S.rec*S.rec*3.4;m.position.set(piv[0]+Math.cos(S.a)*k,piv[1]-Math.sin(S.a)*k,piv[2]);});}
