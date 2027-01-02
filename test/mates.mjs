// Friendly robots and scrap arms. node mates.mjs [low|medium] [picture folder]
import {open} from './h.mjs';const[,,q='low',dir]=process.argv;const p=await open({q,ctx:{viewport:{width:1280,height:720}}});let bad=0;const E=(f,a)=>p.evaluate(f,a),ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v&&!x?'':JSON.stringify(x));};
const shot=async n=>{if(!dir)return;await E(()=>{game.tick(1/60);game.draw();});await p.screenshot({path:`${dir}/${n}.png`});};
await E(async()=>{game.pause=()=>{};game.start.skip?.();const D=window.D=await import('/starmap/data.js');game.war.S=D.fresh();game.war.S.ships.hive=1;window.T=(s,f)=>{for(let i=0;i<s*30;i++){f?.();game.tick(1/30);}};const q=D.NODE.dog;await game.play('capture',game.war.op(q,'capture'));game.player.mod.god=true;window.live=()=>game.enemies.filter(e=>e.alive);
  window.face=()=>{const e=live()[0];if(e){const P=game.player;P.yaw=Math.atan2(e.x-P.x,e.z-P.z);}};});
await E(()=>T(11.2));ok('the crew joins',await E(()=>game.mates.list.length===2));await shot('mates1');
const k0=await E(()=>{const n=game.stats.kills;game.alertAll();T(3,()=>{});return n;});await shot('mates2');await E(()=>T(9));ok('and fights on its own',await E(n=>game.stats.kills>n,k0),await E(()=>[game.stats.kills,live().length,game.mates.list.map(e=>[e.x,e.z,e.hp,e.downT].map(x=>+x.toFixed(1)))]));
ok('it stays close',await E(()=>game.mates.list.every(e=>Math.hypot(e.x-game.player.x,e.z-game.player.z)<15)));
await E(()=>{game.mates.list[0].hurt(9999);T(1);});ok('it falls over',await E(()=>game.mates.list[0].tilt>.8));await E(()=>T(7));ok('and gets up again',await E(()=>game.mates.list[0].tilt<.2&&game.mates.list[0].hp>0));
ok('scrap arms are on in the last act',await E(()=>game.worns.on));
await E(()=>{for(const e of live())game.kill(e,0,0,0,'gun');T(1);const P=game.player;P.hp=P.max;const r=game.world.rooms[0];for(const o of [[0,0],[4,0],[-4,3],[6,4],[8,0]]){const x=P.x+2+o[0],z=P.z+6+o[1];if(game.world.free(x,z)){P.x=x;P.z=z;break;}}T(.5);for(const d of[3,-3]){const e=game.spawn('heavy',P.x+d,P.z+4);e.lose(e.parts.gun,0,0,0);game.kill(e,0,0,0,'gun');}T(.3);});ok('a heavy drops its gun',await E(()=>game.worns.loose.length>=2));await shot('scrap0');
await E(()=>{const P=game.player;for(const o of game.worns.loose){o.x=P.x;o.z=P.z;}T(1.5);});ok('you wear both',await E(()=>game.worns.worn.every(Boolean)));await E(()=>{const P=game.player;game.enemies.forEach(e=>e.alive&&game.kill(e,0,0,0,'gun'));P.hp=P.max;P.yaw+=2;T(1.5);});await shot('scrap1');
await E(()=>{for(let i=0;i<4;i++)game.spawn('trooper',game.player.x+Math.sin(game.player.yaw)*9+i*1.5-2,game.player.z+Math.cos(game.player.yaw)*9);T(.5,()=>{game.I.fire=true;});});await shot('scrap2');
await E(()=>T(18,()=>{game.I.fire=true;game.player.ammo.forEach(a=>{a.m=Math.max(a.m,5);});}));ok('until they run dry',await E(()=>game.worns.worn.every(o=>!o)),await E(()=>game.worns.worn.map(o=>o?.n)));
await E(()=>{game.begin('capture',0);});ok('a fresh start clears them',await E(()=>!game.mates.list.length&&!game.worns.loose.length));
ok('no errors',!p.errs.filter(e=>!/ReadPixels|ERR_FAILED|404/.test(e)).length,p.errs.slice(0,4));await p.done();process.exit(bad?1:0);
