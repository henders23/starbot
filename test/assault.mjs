import {open} from './h.mjs';
import assert from 'node:assert/strict';
const page=await open({q:'low'});
try{
  const result=await page.evaluate(async()=>{
    const {NODE,GUNS}=await import('/starmap/data.js'),a=await import('/js/actors.js');
    const G=game,w=G.war;
    G.pause=()=>{};
    const step=n=>{for(let i=0;i<n;i++)G.tick(1/30);};
    const start=(id,cp=0)=>{
      G.begin('capture',cp,w.op(NODE[id],'capture'));G.player.mod.god=true;
      step(180);return G.mission.S;
    };
    const tin=start('tin');
    const count=tin.q.length+G.enemies.length;
    w.S.ships.tin=true;w.S.rescues={ridge:3};
    const s=start('crown');
    G.draw();
    const hp=s.cells[0].hp;
    s.cells.forEach(c=>c.kill());
    step(40);
    const stage=s.stage;
    G.player.x=61;G.player.z=0;
    step(210);
    const poured=s.pour>0&&s.pour<2.5;
    const shields=start('crown',2).gens?.length;
    const relay=Object.values(NODE).find(n=>n.sec===NODE.crown.sec&&n.cut==='shields');
    if(relay){w.S.did[relay.id]=relay.types?.[0]||'capture';w.S.seen[relay.id]=1;}
    const cut=start('crown',2).gens?.length||0;
    return {count,hp,stage,poured,shields,cut,relay:relay?.id,match:a.GUNS.every((g,i)=>g.n===GUNS[i])};
  });
  console.log(result,page.errs);
  assert.ok(result.match&&result.count<20&&result.hp<620&&result.stage===1&&result.poured);
  if(result.relay){assert.equal(result.shields,2);assert.equal(result.cut,0);}
  assert.ok(!page.errs.some(s=>s.startsWith('PAGE')));
}finally{await page.done();}
