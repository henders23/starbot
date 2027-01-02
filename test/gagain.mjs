// David and Goliath twice in a row, won as a campaign mission, then other missions: nothing it changed may be left behind. node gagain.mjs
import {open} from './h.mjs';const p=await open({q:'low'});
const r=await p.evaluate(async()=>{const G=game,o=[];G.pause=()=>{};G.draw=()=>{};const {U}=await import('/js/gfx.js'),D=await import('/starmap/data.js'),run=s=>{for(let i=0;i<s*30;i++){G.player.hp=G.player.max;G.tick(1/30);}};
 const look=()=>{const c=G.sun.shadow.camera;return JSON.stringify([U.uDay.value,U.uAmb.value.toArray(),U.uFog.value.toArray(),G.sun.intensity,G.sun.color.getHex(),c.left,c.top,c.near,c.far,G.skyG.visible,G.sun.shadow.normalBias]);};
 await G.play('capture',{free:true});run(1);const a=look();
 const node=D.SECTORS.flatMap(s=>s.nodes).find(n=>n.id==='tall'),op=G.war.op(node,'goliath');o.push('tall plays '+(await import('/js/missions/index.js')).missionFor('tall','goliath'));
 for(let n=0;n<2;n++){await G.play('goliath',op);o.push('start '+n+' '+G.mission.S.ph+' geometries '+G.g.r.info.memory.geometries+' props '+G.world.props.length);run(8);G.mission.jump('awake');run(11);o.push(G.mission.S.ph);G.mission.jump('ride');run(1);G.mission.jump('leap');run(8);o.push('won '+G.won+' '+G.state);}
 await G.play('capture',{free:true});run(1);o.push(look()===a?'same look after':'LOOK CHANGED '+a+' '+look());await G.play('airraid',{free:true});run(3);o.push('airraid '+G.state);return o.join('\n');}).catch(e=>'FAILED '+e.message);
console.log(r);console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,4).join('\n')||'no errors');await p.done();
