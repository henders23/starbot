// The Kraken: staged pictures, one act at a time. kbot.mjs plays it through.
// node kraken.mjs [quality] [letters of the pictures wanted, or all] [folder]
import {open} from './h.mjs';const[,,q='medium',only='all',out='/tmp']=process.argv;const p=await open({q,ctx:{deviceScaleFactor:+process.env.DSF||1}});
const t0=Date.now();await p.evaluate(async()=>{game.pause=()=>{};await game.play('kraken');window.T=(n,f)=>{for(let i=0;i<n;i++){if(!game.player.alive)break;f?.(i);game.player.hp=100;game.tick(1/60);}};window.CP=n=>{game.begin('kraken',n);};window.at=(x,y,z,tx,ty,tz)=>{const P=game.player;Object.assign(P,{x,y,z,vx:0,vy:0,vz:0});P.yaw=Math.atan2(tx-x,tz-z);P.pitch=Math.atan2(ty-y-1.5,Math.hypot(tx-x,tz-z));game.camP.set(0,0,0);};window.until=(f,n=900)=>{for(let i=0;i<n&&!f();i++)T(1);};});
const S={
 a:()=>{T(60);},b:()=>{until(()=>game.mission.S.ph==='dark');T(200);},c:()=>{until(()=>game.mission.S.ph==='stare');T(200);},d:()=>{until(()=>game.mission.S.ph==='flee');T(45);},
 e:()=>{T(60);game.player.x=118;game.player.z=14;until(()=>game.mission.S.ph==='rip');T(70);},f:()=>{T(95);},g:()=>{T(110);},h:()=>{until(()=>game.mission.S.ph==='guns');at(84,0,2,124,5,0);T(20);},
 i:()=>{CP(1);at(80,0,4,94,5,-16);until(()=>game.mission.S.f.g1);T(22);},j:()=>{T(110);},k:()=>{const a=game.mission.K.live()[0];T(40);a.cut();T(14);},l:()=>{T(120);},
 m:()=>{until(()=>game.mission.S.f.g2);at(86,0,0,118,6,8);T(90);},n:()=>{game.mission.K.live()[0].cut();until(()=>game.mission.S.ph==='fire');at(103,0,-2,140,5,-4);T(52);},
 o:()=>{CP(2);at(70,0,2,50,4,0);until(()=>game.mission.S.f.c1);T(70);},p:()=>{game.mission.K.live()[0].cut();until(()=>game.mission.S.f.c2);at(52,0,10,42,7,-6);T(150);},
 q:()=>{CP(3);at(19,0,0,-2,6,0);T(40);},r:()=>{T(130);at(13,0,9,-2,6,0);T(200);},s:()=>{for(const a of game.mission.K.live())a.cut();until(()=>game.mission.S.ph==='drag');T(110);},t:()=>{T(50);},
 u:()=>{CP(4);T(60);},v:()=>{at(200,70,120,120,0,0);T(10);},w:()=>{at(140,10,0,226,2,0);until(()=>game.mission.S.ph==='arms'&&game.mission.K.pw>.95);T(50);},
 x:()=>{for(const a of game.mission.K.live())a.cut();T(50);},y:()=>{until(()=>game.mission.S.ph==='eye');at(165,8,10,226,4,0);T(70);},
 z:()=>{const e=game.mission.K.eye;e.lidA=1;e.hurt(1e5,0,0,0);T(330);at(40,30,-110,20,45,-205);T(20);},
 A:()=>{const e=game.mission.K.eye;until(()=>e.lidA>.6);e.hurt(1e5,0,0,0);T(420);until(()=>e.lidA>.6);e.hurt(1e5,0,0,0);T(60);const k=game.mission.K;at(k.pos.x+k.face.x*38,k.pos.y+4,k.pos.z+k.face.z*38,k.pos.x,k.pos.y,k.pos.z);T(20);},
 B:()=>{game.mission.K.eye.hurt(1e6,0,0,0);T(150);},C:()=>{T(110);},D:()=>{T(110);},E:()=>{T(220);}};
const G={abcdefgh:0,ijklmn:0,op:0,qrst:0,uvwxyzABCDE:0};
for(const g in G){if(only!=='all'&&![...only].some(c=>g.includes(c)))continue;const last=only==='all'?g.at(-1):[...g].filter(c=>only.includes(c)).at(-1);
 for(const k of g){await p.evaluate(S[k]);if(only==='all'||only.includes(k)){await p.evaluate(()=>{document.getElementById('say').className='';game.draw();});await p.screenshot({path:`${out}/k_${k>'Z'?k:'z'+k}.png`});console.log(k,await p.evaluate(()=>JSON.stringify({...game.g.stats,ph:game.mission.S.ph,hull:+game.mission.S.hull.toFixed(2),on:game.space.on,at:[game.player.x,game.player.y,game.player.z].map(Math.round),en:game.enemies.length,st:game.state})));}if(k===last||p.errs.some(e=>/PAGE/.test(e)))break;}if(p.errs.some(e=>/PAGE/.test(e)))break;}
console.log((Date.now()-t0)/1000|0,'s');console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,6).join('\n---\n'));await p.done();
