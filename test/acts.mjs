// The three galaxies and the jumps between acts. node acts.mjs [low|medium] [picture folder]
import {open} from './h.mjs';const[,,q='low',dir]=process.argv;const p=await open({q,ctx:{viewport:{width:1440,height:810}}});let bad=0;const E=(f,a)=>p.evaluate(f,a),ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x));};
const shot=async n=>{if(!dir)return;await E(()=>game.draw());await p.screenshot({path:`${dir}/${n}.png`});};
await E(()=>{game.pause=()=>{};window.T=(s,d=1/20)=>{for(let i=0;i<s/d;i++)game.tick(d);};window.W=game.war;game.start.skip?.();W.open();});for(let i=0;i<200&&!await E(()=>W.on);i++)await p.waitForTimeout(150);
await E(()=>T(.4));ok('opens on all three galaxies',await E(()=>W.map.state.foc===-1));await shot('g0');await E(()=>T(9));ok('then flies to the act you are in',await E(()=>W.map.state.foc===0));await shot('g1');
const D='/starmap/data.js',win=async(ids,last)=>E(async([ids,last,D])=>{const d=await import(D);for(const i of ids){W.S=d.win(W.S,d.NODE[i],d.NODE[i].types.includes('capture')?'capture':d.NODE[i].types[0]).S;}const prev=W.S,q=d.NODE[last],r=d.win(W.S,q,q.types[0]);W.S=r.S;W.map.show({q,type:q.types[0],won:true,prev,msg:r.msg});},[ids,last,D]);
const until=async(f,n=80)=>{for(let i=0;i<n;i++){if(await E(f))return true;await E(()=>T(.25));}return false;};
for(const[act,ids,flag]of[[0,['tin','depot','mule','margin','gift'],'iron'],[1,['cold','nurse','hive','deep'],'knife']]){await win(ids,flag);
  ok(`act ${act+1}: the jump starts`,await until(()=>W.map.state.jump!=null),await E(()=>W.map.state));
  for(const[i,t]of[[1,2],[2,1.6],[3,1.4],[4,3.2]]){await E(t=>T(t),t);await shot(`j${act}${i}`);}
  ok('and ends in the next galaxy',await until(()=>W.map.state.jump==null)&&await E(a=>W.map.state.foc===a+1,act));await p.waitForTimeout(600);await E(()=>T(1.2));await shot(`j${act}5`);await p.waitForTimeout(5800);await E(()=>T(3));await shot(`g${act+2}`);
  ok('ships of a finished act are safe',await E(async([a,D])=>{const d=await import(D);return!Object.keys(W.S.raid).some(i=>d.NODE[i].sec===a);},[act,D]),await E(()=>W.S.raid));}
await win(['dog','twin','vault','bell','tall'],'crown');ok('the end of the war is shown',await until(()=>W.map.state.act));await E(()=>T(5));await p.waitForTimeout(3300);await shot('end');await E(()=>W.map.root.getElementById('bFin').click());await E(()=>T(2));ok('and lets you carry on',await E(()=>!W.map.state.act&&W.map.idle()));await shot('after');
ok('no errors',!p.errs.filter(e=>!/ReadPixels|ERR_FAILED|404/.test(e)).length,p.errs.slice(0,4));await p.done();process.exit(bad?1:0);
