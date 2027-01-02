// Pictures of Ramming Speed from the torpedo to the jump. node rams.mjs [quality] [parts, a-h] [hull]
import {open} from './h.mjs';const[,,q='medium',parts='abcdefgh',hull]=process.argv,p=await open({q});
const shot=async n=>{await p.evaluate(()=>game.draw());await p.screenshot({path:`/tmp/w_r${n}.png`});},E=(f,a)=>p.evaluate(f,a),run=s=>E(s=>{for(let i=0;i<s*30;i++)game.tick(1/30);},s),has=c=>parts.includes(c);
await E(async h=>{game.pause=()=>{};if(h)await game.hull('raider');window.op=h?{...game.op,hull:h}:undefined;await game.play('ram',op);game.player.mod.god=true;window.st=()=>game.mission.S;window.calm=()=>{for(const e of game.enemies)e.gone=e.alive=!(e.alive=false)&&true;game.enemies=[];};},hull);
if(has('a')){await run(3.6);await shot('a');}
if(has('b')){await E(()=>{game.begin('ram',1,op||game.op);game.player.mod.god=true;const q=game.player;q.x=-116;q.z=3;q.yaw=1.57;});await run(.6);await shot('b');await E(()=>{const q=game.player;q.x=-92;q.z=0;});await run(5);await shot('c');}
if(/[defgh]/.test(parts)){await E(()=>{game.begin('ram',2,op||game.op);game.player.mod.god=true;const q=game.player;q.x=-98;q.z=2;q.yaw=1.5;});await run(1.2);if(has('d'))await shot('d');
 await E(()=>{game.enemies=[];st().cap=1;st().left=26;for(const t of game.mission.T)if(t.o.kind==='ctl'&&t.alive)t.kill();});await run(1);if(has('e'))await shot('e');
 await E(()=>{const t=game.mission.T.find(t=>t.o.kind==='pane'&&t.z===0);t.kill(5,0,0);});for(const[n,s]of[['f0',1.2],['f1',1],['f2',1],['f3',1],['f4',1],['f5',1],['f6',1]]){await run(s);if(has('f')){await shot(n);console.log(n,await E(()=>JSON.stringify([st().ph,st().t.toFixed(1),game.player.x|0,game.player.y|0,game.player.z|0,game.g.r.info.render.triangles])));}}}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,4).join('\n'));await p.done();
