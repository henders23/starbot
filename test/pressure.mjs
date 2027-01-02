import {open} from './h.mjs';
import assert from 'node:assert/strict';
const p=await open({q:'low'});
try{
  const r=await p.evaluate(async()=>{
    const {NODE}=await import('/starmap/data.js'),{loadMission}=await import('/js/missions/index.js');
    const {secondWind}=await import('/js/pressure.js'),G=game,W=G.war;
    G.pause=()=>{};G.begin('capture');G.player.mod.god=true;
    const phases=[];
    for(const n of ['marauder','foreman','dread']){
      const e=G.boss=G.spawn(n,24,2);e.los=true;
      for(const k of ['gunL','gunR','tank','leg0','leg1'])if(e.parts[k])e.lose(e.parts[k],0,0,0);
      e.stun=0;e.hp=e.max*.3;
      for(let i=0;i<85;i++)secondWind(G,.04);
      phases.push(!!e.phase2);e.alive=false;e.gone=true;
    }
    G.boss=null;
    const a=G.grudge;G.calm=false;
    const foe=G.spawn('trooper',17,0,{plain:true});
    a.last=foe;G.stats.uses={1:5};a.lost();a.load();a.update(7);
    a.e.hp=1;const gun=a.e.guardGun;a.update(4);
    const flee=a.r.foe.escaped;
    await loadMission('franken',G);
    const run=()=>{
      const op=W.op(NODE.knife,'franken');G.begin('franken',1,op);G.player.mod.god=true;
      for(let i=0;i<140;i++)G.tick(1/30);
      const e=G.boss,h=e.hp;e.hurt(55,1,1,1);
      return [e.relayShield,h-e.hp];
    };
    const before=run();W.S.seen.gate=1;const after=run();
    return {before,after,phases,gun,flee};
  });
  console.log(r,p.errs);
  assert.ok(r.phases.every(Boolean)&&r.gun===1&&r.flee);
  assert.ok(r.before[0]>0&&!r.before[1]&&!r.after[0]&&r.after[1]>0);
  assert.ok(!p.errs.some(s=>s.startsWith('PAGE')));
}finally{await p.done();}
