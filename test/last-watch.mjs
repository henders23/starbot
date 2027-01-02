// Deterministic story checkpoint test. Fast-forward attacks and walk the last step to the helm.
import {open} from './h.mjs';
import assert from 'node:assert/strict';
const p=await open({q:'low',story:true});
try{
  await p.evaluate(async()=>{
    const {NODE}=await import('/starmap/data.js'),G=game;
    G.pause=()=>{};G.story.off=false;G.story.S.seen.passenger=1;
    G.war.S.ships.tin=1;G.war.S.rescues={ridge:2};
    const op=G.war.op(NODE.crown,'capture');
    await (await import('/js/missions/index.js')).loadMission('capture',G,op);
    await G.story.load();
    G.begin('capture',3,op);G.player.mod.god=true;
    for(let i=0;i<60;i++)G.tick(1/30);
  });
  const result=await p.evaluate(()=>{
    const G=game,S=G.mission.S;
    for(let i=0;i<2100&&G.state!=='over';i++){
      const f=G.story.foe;
      if(f?.alive&&i%8===0)f.hurt(f.max);
      if(S.ph==='helm')Object.assign(G.player,{x:G.world.helm[0]-.6,z:0});
      G.tick(1/30);
    }
    return {duel:G.story.S.met.f4,phase:S.ph,won:G.won,prize:S.prize?.end,film:S.prize?.ok,credits:document.querySelector('dialog')?.textContent};
  });
  console.log(result,p.errs);
  assert.ok(result.duel&&result.won&&result.credits.includes('Tin Whistle'));
  assert.equal(result.prize,'silence');assert.ok(result.film);
  assert.ok(!p.errs.some(s=>s.startsWith('PAGE')));
}finally{await p.done();}
