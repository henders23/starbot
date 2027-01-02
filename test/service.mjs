// Exercise the full Quick Battle catalogue, loadout round-trip and a post-battle report.
import {open} from './h.mjs';
import assert from 'node:assert/strict';
const p=await open({q:'low',ctx:{viewport:{width:1100,height:670}}});
const snap=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'});};
try{
  const n=await p.evaluate(()=>{
    const G=game;G.pause=()=>{};
    document.getElementById('bQck').click();
    const b=G.start.list();
    for(let i=0;i<b.length;i++)G.start.select(i);
    G.start.select(0);G.tick(.1);
    return b.length-1;
  });
  assert.ok(n>=24);await snap('sorties');
  await p.setViewportSize({width:390,height:730});await snap('narrow');
  await p.setViewportSize({width:1100,height:670});
  await p.evaluate(()=>{
    const G=game;document.getElementById('bQbk').click();G.begin('capture');
    G.player.mod.god=true;
    for(let j=0;j<50;j++)G.tick(1/30);
    const target=G.world.props.find(x=>x.t==='crate');G.world.hurt(target,1000,1,1,1);
    G.stats.trophies=['foreman'];G.stats.damageTaken=78;G.stats.kills=111;
    G.draw();G.photos.want(50,'Boarding action',0);G.draw();
    G.win();G.over();document.getElementById('report').click();
  });
  await snap('report');assert.match(await p.locator('dialog').innerText(),/Boarding action/);
  await p.keyboard.press('Escape');
  const r=await p.evaluate(async()=>{
    const G=game,{Progress:P}=await import('/js/upgrades.js');
    G.garage.open(()=>{});P.buy('head');G.garage.ui();
    document.getElementById('service').click();
    document.querySelector('dialog section button:last-child').click();P.reset();
    document.querySelector('dialog section button').click();
    G.tick(.03);G.draw();
    return {head:P.up.head,info:document.querySelector('dialog').textContent};
  });
  await snap('record');assert.equal(r.head,1);assert.match(r.info,/Forge wheel/);
  await p.keyboard.press('Escape');
  assert.ok(await p.evaluate(()=>game.garage.on));await snap('yard');
  console.log(n,'missions, report, trophy and build passed',p.errs);
  assert.ok(!p.errs.some(s=>s.startsWith('PAGE')));
}finally{await p.done();}
