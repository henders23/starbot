// Pictures of the three Planetfall maps. node planetlook.mjs <prefix> [quality] [place,...]
import {open} from './h.mjs';const[,,pic,q='low',L='ugly,comfort,ember']=process.argv;const p=await open({q});
for(const id of L.split(',')){const t=Date.now();console.log(id,await p.evaluate(async id=>{const t=performance.now();game.pause=()=>{};await game.play('planetfall',{free:true,threat:3,planet:id,cp:0});game.mission.update=()=>{};for(let i=0;i<20;i++)game.tick(1/60);return Math.round(performance.now()-t)+' ms';},id));
  const V=[[-62,3,-6,0,8,0],[-30,45,-60,20,0,0],[10,9,-14,50,14,0],[62,T(14),-9,50,18,0]];
  for(let i=0;i<V.length;i++){console.log(await p.evaluate(v=>{game.cin=c=>{c.fov=62;c.position.set(v[0],v[1],v[2]);c.lookAt(v[3],v[4],v[5]);};game.player.hidden=true;game.tick(1/60);game.draw();const r=game.g.r.info.render;return r.calls+' '+r.triangles;},V[i]));await p.screenshot({path:`${pic}_${id}${i}.png`});}}
function T(y){return y;}
console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,8).join('\n')||'no errors');await p.done();
