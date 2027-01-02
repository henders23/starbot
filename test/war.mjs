// The whole war in one sitting: launches every place from the map, plays five seconds, wins, and goes back, to the end of act three.
// Watches for errors and for memory that is never given back. Takes several minutes. node war.mjs [low|medium] [0|1: which approach first] [stop after n missions]
import {open} from './h.mjs';const[,,q='low',way=0,lim=99]=process.argv;const p=await open({q});let bad=0;
const E=(f,a)=>p.evaluate(f,a),ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x));};
await E(()=>{game.pause=()=>{};window.T=(s,d=1/30)=>{for(let i=0;i<s/d;i++)game.tick(d);};window.W=game.war;});
const wait=async f=>{for(let i=0;i<200;i++){if(await p.evaluate(f))return;await p.waitForTimeout(150);}throw new Error('waited too long: '+f+' '+p.errs.slice(-3));};
const settle=async()=>{for(let i=0;i<100;i++){await E(()=>T(.5,.1));await p.waitForTimeout(100);if(await E(()=>W.map.idle()&&!W.map.state.sel))return true;}return false;};
const fly=async(id,t)=>{await E(([id,t])=>{W.map.pick(W.map.NODE[id]);T(3);if(t)W.map.root.querySelector(`[data-t=${t}]`)?.click();},[id,t]);const go=await E(()=>!!W.map.root.getElementById('bGo'));if(!go)return false;
  await E(()=>W.map.root.getElementById('bGo').click());for(let i=0;i<400&&await E(()=>game.state!=='play');i++){await E(()=>T(.2));await p.waitForTimeout(15);}return E(()=>game.state==='play');};
const end=async won=>{await E(won=>{if(won){game.stats.kills=40;game.win();}else{game.player.mod.god=false;game.player.hp=0;game.player.alive=false;game.die();}for(let i=0;i<200&&game.state!=='over';i++)game.tick(1/30);},won);};
const S=()=>E(()=>W.S),btn=i=>E(i=>{if(game.start.intro)game.start.skip();document.getElementById(i).click();if(game.start.on)T(1);},i);
await btn('bWar');await wait(()=>game.war.on);await E(()=>T(1));let n=0;const t0=Date.now();
for(;n<+lim;n++){const g=await E(async way=>{const D=await import('/starmap/data.js'),S=W.S,l=Object.values(D.NODE).filter(q=>['open','raid'].includes(D.status(S,q)));const q=l.find(q=>!S.seen[q.id]&&!q.flag)||l.find(q=>!S.seen[q.id]);if(!q)return null;const ty=q.types.filter(t=>D.canPlay(S,q,t));return{id:q.id,raid:!!S.raid[q.id],t:S.raid[q.id]?null:ty[+way%ty.length]};},way);if(!g)break;
 if(!await fly(g.id,g.t)){ok('launch '+g.id,false,g);break;}
 const m=await E(()=>{T(5);game.draw();const i=game.g.r.info.memory;return{mode:game.mode,order:(game.orders.cur?.o||game.orders.cur)?.text,geo:i.geometries,tex:i.textures,mb:Math.round((performance.memory?.usedJSHeapSize||0)/1e6)};});const e=p.errs.filter(e=>!/GPU stall|404/.test(e)).splice(0);
 await end(true);const won=await E(()=>game.state==='over'&&game.won);await btn('bHome');await wait(()=>game.war.on);const back=await settle();ok(`${n+1} ${g.id} ${g.raid?'raid':g.t}`,won&&back&&!e.length,{won,back,e:e.slice(0,3)});console.log('    ',Math.round((Date.now()-t0)/1000)+'s',JSON.stringify(m));if(!back||e.length)break;}
const f=await E(async()=>{const D=await import('/starmap/data.js');return{left:Object.values(D.NODE).filter(q=>!W.S.seen[q.id]).map(q=>q.id),xp:JSON.parse(localStorage.sb5_bot).xp};});if(+lim>90)ok('every place is won',!f.left.length,f.left);console.log(n+' missions',f.xp+' experience');await p.done();process.exit(bad?1:0);
