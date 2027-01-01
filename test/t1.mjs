import {open} from './h.mjs';const p=await open({q:'high'});
const shot=async n=>{await p.evaluate(()=>game.g.render(game.scene));await p.screenshot({path:`/tmp/${n}.png`});};
await p.evaluate(()=>{for(let i=0;i<5;i++)game.tick(.016);});await shot('menu');
await p.evaluate(()=>{game.begin('capture');for(let i=0;i<30;i++)game.tick(.016);});await shot('hangar');
console.log(await p.evaluate(()=>JSON.stringify(game.g.stats)));console.log(p.errs.slice(0,6).join('\n---\n'));await p.done();
