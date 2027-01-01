import {open} from './h.mjs';const p=await open({q:'high'});
const shot=async n=>{await p.evaluate(()=>game.g.render(game.scene));await p.screenshot({path:`/tmp/${n}.png`});};
await p.evaluate(()=>{for(let i=0;i<5;i++)game.tick(.016);});await shot('menu');
await p.evaluate(()=>{game.begin('capture');game.enemies.length=0;});
const V=[['hangar',5,-1,1.57,-.05],['hall',28,0,1.57,0],['cargo',41.5,0,1.45,0],['reactor',80,5,1.9,.05],['gallery',105.5,0,1.57,0],['bridge',120,2,1.6,0]];
for(const[n,x,z,y,pi]of V){await p.evaluate(([x,z,y,pi])=>{const q=game.player;q.x=x;q.z=z;q.yaw=y;q.pitch=pi;game.camP.set(0,0,0);game.mission.update=()=>{};$say.className='';for(let i=0;i<12;i++)game.tick(.016);},[x,z,y,pi].map(a=>a)).catch(async e=>{await p.evaluate(()=>{window.$say=document.getElementById('say');});await p.evaluate(([x,z,y,pi])=>{const q=game.player;q.x=x;q.z=z;q.yaw=y;q.pitch=pi;game.camP.set(0,0,0);game.mission.update=()=>{};$say.className='';for(let i=0;i<12;i++)game.tick(.016);},[x,z,y,pi]);});await shot(n);console.log(n,await p.evaluate(()=>JSON.stringify(game.g.stats)));}
console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,6).join('\n---\n'));await p.done();
