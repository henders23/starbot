// The specialists (js/elites.js). node elites.mjs look [folder] [quality]   a picture of each, front and back, and of each at work
//                                node elites.mjs rules                     checks that the wrong answer fails and the right one works
import {open} from './h.mjs';import fs from 'fs';
const what=process.argv[2]||'rules',dir=process.argv[3]||'/tmp/elites',p=await open({q:process.argv[4]||(what==='look'?'medium':'low')});fs.mkdirSync(dir,{recursive:true});
await p.evaluate(()=>{game.pause=()=>{};window.H=Math.PI/2;window.T=(n,f)=>{for(let i=0;i<n;i++){f?.(i);game.tick(1/60);}};
  // an empty launch bay with the player at 20,2 looking along +x
  window.room=(x=18,z=2.5)=>{game.begin('capture',0);T(2);game.enemies=[];game.mission.update=()=>{};game.orders.clear();for(const q of[...game.world.props])if(q.x>8&&q.x<50&&q.t!=='window'){game.world.remove(q.c);q.alive=false;q.x=q.z=900;game.world.place(q);}game.world.props=game.world.props.filter(q=>q.alive);T(30);game.enemies=[];if(game.world.zones)game.world.zones.length=0;game.hz=new game.hz.constructor(game);game.fx.clear();game.calm=false;const P=game.player;Object.assign(P,{x,z,yaw:H,pitch:0,vx:0,vz:0,hp:100,calm:0});game.edge.n=0;game.camP.set(0,0,0);return P;};
  window.foe=(n,x,z,o={})=>{const e=game.spawn(n,x,z,{yaw:-H,plain:true,...o});e.state='fight';return e;};
  window.shoot=(e,d,y=1.2)=>{const P=game.player,dx=e.x-P.x,dz=e.z-P.z,dy=e.y+y-P.y-1.4,l=Math.hypot(dx,dy,dz);game.shot({x:P.x+dx/l,y:P.y+1.4+dy/l,z:P.z+dz/l,dx:dx/l,dy:dy/l,dz:dz/l,v:60,dmg:d,mine:true,col:[1,1,1],len:1,push:1.2});};
  window.eye=(e,dx,y,dz,ty=1.3)=>{const c=game.cam;c.fov=46;c.position.set(e.x+dx,y,e.z+dz);c.up.set(0,1,0);c.lookAt(e.x,e.y+ty,e.z);c.updateProjectionMatrix();game.world.cull(c.position.x,c.position.z);game.el.draw();game.g.render(game.scene,[]);};});
if(what==='look'){const snap=async n=>p.screenshot({path:`${dir}/${n}.jpg`,type:'jpeg',quality:88});
  for(const n of['bulwark','warden','marksman','bombard','harpooner']){await p.evaluate(n=>{room();const e=foe(n,25,2.5);game.player.inv=99;e.cd=e.bcd=99;e.update=()=>{};e.aim.set(-1,0,0);T(40);window.E=e;eye(e,-4.6,2,2.4);},n);await snap(n+'_front');await p.evaluate(()=>eye(E,4,2.4,2.6));await snap(n+'_back');}
  const play=async(n,f)=>{await p.evaluate(f);await p.evaluate(()=>game.draw());await snap(n);};
  await play('at_warden',()=>{room();game.player.inv=99;foe('warden',33,3);foe('trooper',27,0);foe('hunter',27,5);foe('reaper',30,2);T(70);});
  await play('at_marksman',()=>{room();game.player.inv=99;const e=foe('marksman',34,1);e.cd=0;T(95);});
  await play('at_bombard',()=>{room();game.player.inv=99;const e=foe('bombard',33,1);e.cd=0;T(120);});
  await play('at_harpooner',()=>{room();const e=foe('harpooner',31,1);e.cd=0;T(200,()=>{game.player.hp=100;if(e.hk?.on)window.stop=1;});});
  await play('at_hook',()=>{room();const e=foe('harpooner',31,1);e.cd=0;for(let i=0;i<300&&!(e.hk?.on&&e.hk.t>.2);i++){game.player.hp=100;T(1);}});
  await play('at_bulwark',()=>{room();game.player.inv=99;foe('bulwark',26,2);foe('trooper',29,4);T(60,i=>{if(i%4===0)shoot(game.enemies[0],10);});});
  await play('crowd',()=>{room(14);game.player.inv=99;foe('bulwark',24,1);foe('warden',33,4);foe('marksman',36,-2);foe('bombard',30,7);foe('harpooner',27,-3);for(let i=0;i<9;i++)foe(['trooper','hunter','reaper'][i%3],23+i%4*3,-4+(i/3|0)*4);T(60);});
}else{const out=await p.evaluate(()=>{const R=[],ok=(n,a,x)=>R.push((a?'ok    ':'FAILED ')+n+(x===undefined?'':'  '+x));let e,P;
  P=room();P.inv=99;e=foe('bulwark',25,2.5);T(20);let h=e.hp;T(60,i=>{if(i%3===0)shoot(e,15,[.6,1.2,1.9][i%9/3]);});ok('bulwark: shots at its front do nothing',e.hp===h,h+' > '+e.hp);
  e.cd=99;P.x=e.x+5;e.yaw=-H;h=e.hp;T(20,i=>{e.yaw=-H;if(i%3===0)shoot(e,15,1.6);});ok('bulwark: shots at its back hurt',e.hp<h,h+' > '+e.hp);
  P=room();e=foe('bulwark',20.2,2.5);P.inv=99;T(3);game.boot.press();T(20);ok('bulwark: a kick opens its guard',!e.shut);h=e.hp;T(20,i=>{if(i%3===0)shoot(e,10,.7);});ok('bulwark: open, it can be shot from the front',e.hp<h,h+' > '+e.hp);
  P=room();P.inv=99;e=foe('bulwark',26,2.5);T(10);game.explode(e.x-1.5,1,e.z,5,165,undefined,null,true);ok('bulwark: a grenade opens its guard',e.open>0);
  P=room();P.inv=99;e=foe('bulwark',26,2.5);T(10);h=e.hp;P.yaw=H;{const V=e.aim.constructor;game.ars.rail(P,new V(P.x+1,1.3,P.z),new V(1,0,0),520);}ok('bulwark: the railgun goes through',e.hp<h,h+' > '+e.hp);
  P=room();P.inv=99;const w=foe('warden',32,3),t=foe('trooper',26,2.5);T(40);h=t.hp;T(20,i=>{if(i%3===0)shoot(t,20);});ok('warden: what it shields cannot be hurt',t.alive&&t.hp===h);game.kill(w,0,0,0,'gun');T(2);shoot(t,20);T(15);ok('warden: with it gone, they can',t.hp<h);
  const run=(n,x,f,c)=>{P=room();const e=foe(n,x,2.5);e.cd=0;let l=100;for(let i=0;i<420;i++){f?.(e,P,i);T(1);l=Math.min(l,P.hp);if(c?.(e,P,i))break;}return{e,P,l};};
  let r=run('marksman',34,(e,P)=>{P.hp=100;});ok('marksman: standing still gets you shot',r.l<80,r.l|0);
  r=run('marksman',34,(e,P,i)=>{if(e.ch>0&&!e.q){e.q=1;game.world.prop('container',P.x+3,1.3,P.z,{});}},e=>e.q&&!(e.ch>0));ok('marksman: cover stops the shot',r.l>99,r.l|0);
  r=run('marksman',30,(e,P)=>{if(e.ch>0&&e.ch<1.2&&!e.q){e.q=1;e.hh=e.hp;shoot(e,8,2.3);}},(e,P,i)=>e.q&&e.hp<e.hh-30);ok('marksman: a head shot while it charges backfires',r.e.q&&r.e.hp<r.e.hh-30&&!(r.e.ch>0));
  r=run('bombard',33,(e,P)=>{e.cd=Math.min(e.cd,.5);});ok('bombard: standing still gets you shelled',r.l<85,r.l|0);
  r=run('bombard',23,(e,P)=>{e.cd=0;e.bcd=9;e.swing=0;});ok('bombard: up close it never fires',!game.el.shells.length&&r.l>99,r.l|0);
  let hk=0;r=run('harpooner',31,(e,P)=>{if(e.hk?.on)hk=1;},e=>e.hk?.on&&e.hk.t>.5);ok('harpooner: it hooks you and drags you in',hk&&r.P.x>20,r.P.x.toFixed(1));r.e.hurt(99,5,1,0);ok('harpooner: enough damage snaps the cable',!r.e.hk);
  hk=0;r=run('harpooner',31,(e,P)=>{if(e.hk?.on)hk=1;P.dive=P.dive||{t:0};});ok('harpooner: diving dodges it',!hk);
  hk=0;let kicked=0;r=run('harpooner',31,(e,P)=>{if(e.hk?.on&&Math.hypot(e.x-P.x,e.z-P.z)<4.4&&!kicked){kicked=1;P.yaw=Math.atan2(e.x-P.x,e.z-P.z);game.boot.press();}},(e)=>kicked&&e.down>0);ok('harpooner: a kick on arrival floors it',r.e.down>0||!r.e.alive,(100-r.l|0)+' damage taken');
  P=room();e=foe('marksman',30,2.5);e.cd=0;P.hp=5;for(let i=0;i<900&&game.state!=='over';i++)T(1);{const q=document.getElementById('elT');ok('the results screen says who scrapped you and how to beat it',!q.hidden&&/^Marksman/.test(q.textContent),q.textContent);}
  for(const n of['bulwark','warden','marksman','bombard','harpooner'])for(const z of['legL','armR','armL']){room();P.inv=99;const e=foe(n,24,2.5),f=foe('trooper',27,0);T(20);e.zone=z;game.el.R=null;if(e.limb[z])e.limb[z]=1;e.slew=0;e.wardT=0;const S=e.constructor.prototype.__proto__.__proto__;S.hurt.call(e,30,5,1,0);T(200);game.kill(e,10,5,0,'gun');T(100);}ok('each survives losing each limb',true);
  return R;});console.log(out.join('\n'));}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,5).join('\n---\n'));await p.done();
