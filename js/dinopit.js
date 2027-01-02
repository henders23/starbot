// The Pit: a test arena for the dinosaurs. Three rounds: a raptor pack, the Ram, the Tyrant.
import {rnd,pick,damp} from './util.js';
import {U} from './gfx.js';
const live=G=>G.enemies.filter(e=>!e.gone).length;
export function pit(w){
  w.size(-28,-28,56,56);w.cables=[];const A=w.room('The Pit',-24,-24,48,48,16,'foundry');w.areas=[A];
  for(let i=-15;i<=15;i+=2)w.edge(24,i,'big');w.begin();
  const P=(t,x,y,z,o)=>w.prop(t,x,y,z,o),hang=(t,x,y,z,ry=0)=>{const p=P(t,x,y,z,{hang:true,ry,tint:0x8a8378});if(p)w.cables.push([x,y+p.def.h[1],z,p]);},col=(x,z,n)=>{for(let i=0;i<n;i++)P('drum',x,.6+i*1.2,z,{tint:0x7c7264,jy:i*.3});};
  for(const x of[-15,0,15])for(const z of[-15,0,15])w.lampAt(x,z,10.5,(x+z)%30?0xffe6c8:0xdfeaff,x||z?2.5:3,15);w.light(24,0,24,0xffb070,3.2);w.light(-22,-20,10,0xff7a30,1.6);w.light(-22,20,10,0xff7a30,1.6);w.shafts.push([24,24,-15,15,13,-17,5,0xffb070]);
  w.signs.push(['DNG',0,.02,0,9,1.5,'floor'],['HAZ',0,.02,-21,16,1.2,'floor'],['HAZ',0,.02,21,16,1.2,'floor'],['DNG',0,7,-23.5,12,1.9,0]);
  w.start={x:-17,z:0,yaw:Math.PI/2};
  w.stock=()=>{const near=(x,z,r)=>{const p=w.game.player;let bad=p&&Math.hypot(p.x-x,p.z-z)<3;w.near(x,z,r,c=>{if(c.y1>.5&&c.y0<4&&c.x0<x+r&&c.x1>x-r&&c.z0<z+r&&c.z1>z-r)bad=true;});for(const e of w.game.enemies)if(Math.hypot(e.x-x,e.z-z)<e.rad+4)bad=true;return bad;},n=t=>w.props.filter(p=>p.t===t).length;
    if(!w.first){w.first=true;for(const[x,z]of[[-8,-8],[8,-8],[-8,8],[8,8]])col(x,z,6);w.blocks(-16,-5,4,5,1);w.blocks(-13,13,5,4,0);w.blocks(13,-14,5,4,1);w.blocks(3,-17,5,4,0);}
    for(const[t,x,y,z,r]of[['container',-8,11.5,3,0],['container',7,12,-2,1],['container',0,11.5,-12,0],['container',1,12,12,1],['walk',-13,11,-12,0],['walk',13,11,12,0],['ladle',14,11.5,-7,0],['ladle',-15,11.5,8,0]])if(!w.props.some(p=>p.hang&&Math.hypot(p.x-x,p.z-z)<2))hang(t,x,y,z,r?Math.PI/2:0);
    const put=(t,max,r)=>{const h=w.defH(t);for(let i=0;n(t)<max&&i<60;i++){const x=rnd(-21,21),z=rnd(-21,21);if(near(x,z,r))continue;const p=w.prop(t,x,h+6+rnd(2),z,{jy:rnd(-.08,.08),tint:['crate','container'].includes(t)?pick([0x74402c,0x43585c,0x7e6a3c,0x545c46]):0xffffff});if(p){p.vy=-1;p.drop=true;w.falling.add(p);}}};
    put('container',14,1.6);put('tank',4,1.9);put('coil',3,1);put('cryo',2,1);put('grav',1,1);put('rack',2,1.3);put('crate',18,1);put('barrel',14,.6);put('ammobox',6,.8);};}
const R=[
  {text:'Survive the raptor pack',sub:'They circle behind you, shriek, then leap'},
  {text:'Destroy the Ram',sub:'Dodge its charge so it hits a wall, then shoot the engine on its back',boss:'ram'},
  {text:'Destroy the Tyrant',sub:'Break its legs to drop it. Shoot its throat when it breathes fire',boss:'tyrant'}];
export function dinos(G){const W=G.world,S={i:0,ph:'wait',t:2.5,sp:0,left:0};
  const supply=()=>{const p=G.player;G.pickup('hp',-3,0);G.pickup('ammo',-3,3);G.pickup('ammo',-3,-3);G.pickup('nade',-5,0);};
  const go=()=>{const r=R[S.i];if(r.boss&&!S.omen){omen(r);return;}S.omen=0;S.ph='fight';S.sp=6;G.orders.give({icon:'kill',urgent:!!r.boss,head:`Round ${S.i+1} of 3`,text:r.text,sub:r.sub});G.sound('alarm');
    if(!r.boss){S.left=9;for(let i=0;i<4;i++)rap();}else{const p=G.player,x=p.x>0?-15:15,z=p.z>0?-7:7,b=G.boss=G.spawn(r.boss,x,z,{drop:13,yaw:Math.atan2(p.x-x,p.z-z)});G.alarm=true;G.intro(b);}};
  // before a big one: the lights fail and something heavy walks about overhead, closer with every step
  const omen=r=>{S.ph='omen';S.omen=1;S.t=4.6;G.sound('shutdown');G.calm=true;G.orders.give({icon:'warn',urgent:true,head:`Round ${S.i+1} of 3`,text:'Something is above you',sub:'Get your back to a wall'});
    for(let k=0;k<5;k++)G.dly.push({t:.9+k*.8,f:()=>{const q=G.player,a=rnd(6.28),x=Math.max(-20,Math.min(20,q.x+Math.cos(a)*(12-k*2))),z=Math.max(-20,Math.min(20,q.z+Math.sin(a)*(12-k*2)));S.dim=.12;G.sound(k<4?'rexStep':'ramHit',{x,z},1+k*.2);G.shake(.15+k*.13);for(let i=0;i<7;i++)G.fx.smoke(x+rnd(-2,2),15-rnd(3),z+rnd(-2,2),1,1.6,.3);for(let i=0;i<6;i++)W.chunk(x+rnd(-2,2),14.5,z+rnd(-2,2),rnd(-1,1),0,rnd(-1,1),rnd(.08,.25),0x5a4a3c,i%2);}});};
  const rap=()=>{S.left--;const a=rnd(6.28),q=G.spawn('raptor',Math.cos(a)*15,Math.sin(a)*15,{drop:12});q.alert();};
  return{S,title:'Pit cleared',start(n=0){S.i=n;W.stock();const p=G.player;for(const g of[2,3,4])p.give(g);p.swap(2);G.calm=false;G.orders.give({icon:'warn',text:'Something is coming',sub:`Round ${n+1} of 3`});},
    present(dt){S.dim=damp(S.dim??1,S.ph==='omen'?.3:1,S.ph==='omen'?4:2,dt);S.lt=(S.lt??1)+(S.dim-(S.lt??1))*.5;if(S.lt<.985)U.uTint.value.multiplyScalar(S.lt);},
    update(dt){const n=live(G),b=G.boss;if(S.ph==='wait'||S.ph==='omen'){if((S.t-=dt)<0)go();return;}
      if(S.ph==='fight'){const r=R[S.i];S.sp-=dt;if(!r.boss){if(S.left>0&&n<5&&S.sp<5){S.sp=6;rap();}G.orders.cur?.set({count:`${S.left+n} left`});if(!S.left&&!n)end();}
        else{if(S.sp<0&&b.alive){S.sp=rnd(7,11);if(Math.random()<.6)G.pickup(G.player.hp<50?'hp':'ammo',rnd(-15,15),rnd(-15,15));W.stock();}if(!b.alive){for(const e of G.enemies)if(e!==b&&e.alive)G.kill(e,rnd(-9,9),6,rnd(-9,9),'hack');if(b.gone&&!G.enemies.some(e=>e.alive))end();}}}
      function end(){G.alarm=false;G.boss=null;S.i++;if(S.i>2){S.ph='won';G.slowT=1.2;G.calm=true;G.orders.give({icon:'done',text:'Pit cleared',sub:'Three extinctions in one day'});for(let i=0;i<8;i++)G.dly.push({t:.3+i*.3,f:()=>{const x=rnd(-14,14),z=rnd(-14,14);G.fx.sparks(x,13,z,0,-.2,0,30,[1,.75,.3],9);G.fx.light(x,11,z,0xffc070,60,.4,16);}});G.dly.push({t:3.4,f:()=>G.win()});return;}G.checkpoint(S.i);S.ph='wait';S.t=6;W.stock();supply();G.orders.give({icon:'grab',text:'Grab supplies',sub:'The next one is bigger'});}}};}
