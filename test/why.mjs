// The reason for each mission: every place has one, and it shows on the map and during the launch. node why.mjs [picture folder]
import {open} from './h.mjs';const dir=process.argv[2];const p=await open({q:'medium',ctx:{viewport:{width:1440,height:810}}});let bad=0;const E=(f,a)=>p.evaluate(f,a),ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x));};
const shot=async n=>{if(!dir)return;await E(()=>game.draw());await p.screenshot({path:`${dir}/${n}.png`});};
ok('every place and approach has a reason',!(await E(async()=>{const{WHY}=await import('/starmap/why.js'),{NODE}=await import('/starmap/data.js');return Object.values(NODE).flatMap(q=>q.types.filter(t=>!WHY[q.id]?.[t]).map(t=>q.id+' '+t));})).length);
await E(()=>{game.pause=()=>{};window.T=(s,d=1/20)=>{for(let i=0;i<s/d;i++)game.tick(d);};game.start.skip?.();game.war.open();});for(let i=0;i<200&&!await E(()=>game.war.on);i++)await p.waitForTimeout(150);
await E(()=>T(3));ok('the story opens the map',await E(()=>game.war.map.state.act));await shot('w0');await E(()=>T(6));ok('then it makes way',await E(()=>!game.war.map.state.act&&game.war.map.state.foc===0));
await E(()=>{game.war.map.pick(game.war.map.NODE.tin);T(3);});ok('the panel gives the reason',await E(()=>/You have no ship/.test(game.war.map.root.getElementById('why')?.textContent)));await shot('w1');
await E(()=>game.war.map.root.getElementById('bGo').click());for(let i=0;i<100&&!await E(()=>game.war.map.state.launch>0);i++){await E(()=>T(.05));await p.waitForTimeout(50);}
await E(()=>T(1.5));ok('and so does the launch',await E(()=>game.war.map.state.act));await shot('w2');await E(()=>T(2.6));await shot('w3');
ok('no errors',!p.errs.filter(e=>!/ReadPixels|ERR_FAILED|404/.test(e)).length,p.errs.slice(0,4));await p.done();process.exit(bad?1:0);
