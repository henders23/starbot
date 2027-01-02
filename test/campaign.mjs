// Plays the whole campaign loop: title, map, launch, mission, result, map, repair yard. node campaign.mjs [medium|low] [picture folder]
// Fights are not played: each mission is started for real and then won, lost or left.
import {open} from './h.mjs';const[,,q='low',dir]=process.argv;const p=await open({q});let bad=0;
const E=(f,a)=>p.evaluate(f,a),ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x));};
await E(()=>{game.pause=()=>{};window.T=(s,d=1/30)=>{for(let i=0;i<s/d;i++)game.tick(d);};window.W=game.war;});
const shot=async n=>{if(!dir)return;await E(()=>{game.tick(1/60);game.draw();});await p.waitForTimeout(60);await E(()=>game.draw());await p.screenshot({path:`${dir}/${n}.png`});};
const wait=async f=>{for(let i=0;i<200;i++){if(await p.evaluate(f))return;await p.waitForTimeout(150);}throw new Error('waited too long: '+f+' '+p.errs.slice(-3));};
const settle=async()=>{for(let i=0;i<60;i++){await E(()=>T(.5));if(await E(()=>W.map.idle()&&!W.map.state.sel))return true;}return false;};
const fly=async(id,t)=>{await E(([id,t])=>{W.map.pick(W.map.NODE[id]);T(3);if(t)W.map.root.querySelector(`[data-t=${t}]`)?.click();},[id,t]);await shot(id+'-panel');const go=await E(()=>!!W.map.root.getElementById('bGo'));if(!go)return false;
  await E(()=>W.map.root.getElementById('bGo').click());for(let i=0;i<400&&await E(()=>game.state!=='play');i++){await E(()=>T(.2));await p.waitForTimeout(15);}return E(()=>game.state==='play');};
const end=async won=>{await E(won=>{if(won){game.stats.kills=40;game.win();}else{game.player.mod.god=false;game.player.hp=0;game.player.alive=false;game.die();}for(let i=0;i<200&&game.state!=='over';i++)game.tick(1/30);},won);};
const S=()=>E(()=>W.S),btn=i=>E(i=>{if(game.start.intro)game.start.skip();document.getElementById(i).click();if(game.start.on)T(1);},i);

await shot('1-title');await btn('bWar');await wait(()=>game.war.on);await E(()=>T(1));await shot('2-map');
let m=await E(()=>({left:getComputedStyle(W.map.root.host).display,l:W.map.root.querySelectorAll('#labels .open').length,tone:game.g.r.toneMapping}));ok('map opens with one place ready and leaves the renderer alone',m.l===1&&m.tone===0,m);
ok('Tin Whistle launches',await fly('tin','wreck'));await shot('3-arrive');
m=await E(()=>({op:game.op,mode:game.mode,arr:!!game.arr,ship:!!game.world.ship}));ok('Wreck gets its place from the map',m.mode==='wreck'&&m.op.place==='tin'&&m.op.pay===1200&&m.arr&&m.ship,m);
await end(false);m=await E(()=>document.getElementById('overT').textContent+'|'+document.getElementById('again').hidden);ok('losing offers a retry',m.endsWith('|false'),m);await shot('4-lost');
await btn('again');ok('a retry keeps the place',await E(()=>game.state==='play'&&game.op.place==='tin'));await E(()=>T(4));await end(false);await btn('bHome');await wait(()=>game.war.on);ok('a loss costs nothing',!(await S()).seen.tin);
ok('Tin Whistle can be captured',await fly('tin','capture'));await E(()=>T(3.3));m=await E(()=>({a:game.arr?.ctl,s:game.state}));ok('the torpedo lets go of the robot',m.a!==false,m);await shot('5-capture');
await end(true);let s=await S();ok('winning is saved and the ship joins the fleet',s.seen.tin&&s.ships.tin&&s.raid.tin===2,s);await shot('6-won');
const xp=await E(()=>JSON.parse(localStorage.sb5_bot).xp);ok('experience is paid',xp>=1000,xp);
await btn('bHome');await wait(()=>game.war.on);ok('the map shows it and goes back to the galaxy',await settle());await shot('7-after');
m=await E(()=>Object.fromEntries([...Object.values(W.map.NODE)].map(q=>[q.id,[...W.map.root.querySelectorAll('#labels button')].find(b=>b.textContent.startsWith(q.name))?.className||'hidden'])));ok('only places you can start are on the map',m.depot==='open'&&m.ridge==='open'&&m.iron==='hidden'&&m.knife==='hidden'&&!Object.values(m).some(c=>/soon|locked/.test(c))&&m.tin==='raid',m);
// only while some place has no mission yet
if(await E(async()=>{const D=await import('./starmap/data.js'),q=Object.values(W.map.NODE).find(q=>!D.built(q));if(q){W.map.pick(q);T(3);}return!!q;})){await shot('8-unbuilt');ok('unbuilt places cannot be launched',await E(()=>!W.map.root.getElementById('bGo')));await E(()=>{W.map.root.getElementById('bOut').click();T(3);});}
ok('the counterattack launches',await fly('tin'));await E(()=>T(8));m=await E(()=>({r:game.op.raid,k:W.left}));ok('and brings covering fire',m.r&&m.k===1,m);await E(()=>{W.strike();T(3);});await shot('9-raid');await end(true);await btn('bHome');await wait(()=>game.war.on);await settle();s=await S();ok('the ship is safe for good',s.safe.tin&&!s.raid.tin,s);
await E(()=>W.map.root.getElementById('bYard').click());ok('the repair yard opens from the map',await E(()=>game.garage.on&&!W.on));await E(()=>{T(1);game.garage.close();});await wait(()=>game.war.on);ok('and returns to it',true);
for(const[id,n]of[['depot','Hold'],['ridge','Last stand']]){ok(n+' launches from the map',await fly(id));await E(()=>T(6));await shot('9-'+id);await end(true);await btn('bHome');await wait(()=>game.war.on);await settle();}
ok('Fat Margin',await fly('margin','capture'));await end(true);await btn('bHome');await wait(()=>game.war.on);await settle();
ok('Break-in opens from the map',await fly('mule','infiltrate')&&await E(()=>game.mode==='breakin'&&game.op.place==='mule'));await end(true);await btn('bHome');await wait(()=>game.war.on);await settle();
await E(()=>{for(const q of Object.values(W.map.NODE))if(q.sec===0&&!q.flag&&!W.S.seen[q.id]){W.S.seen[q.id]=1;W.S.did[q.id]='wreck';}W.map.show();T(1);});
m=await E(()=>W.op(W.map.NODE.iron,'capture'));ok('the flagship has only defences that can be removed',m.flagship&&!m.defences.includes('shields')&&!m.defences.includes('guns'),m);
ok('the flagship opens',await fly('iron'));await end(true);await btn('bHome');await wait(()=>game.war.on);ok('back on the map',await settle());await shot('10-sector2');
m=await E(async()=>{const D=await import('./starmap/data.js');D.win;let S=W.S,n=0,g=0;for(;g<40;g++){const q=Object.values(D.NODE).find(q=>['open','raid'].includes(D.status(S,q)));if(!q)break;S=D.win(S,q,S.raid[q.id]?'defend':q.types.find(t=>D.canPlay(S,q,t))).S;n++;}return{n,left:Object.values(D.NODE).filter(q=>D.built(q)&&!S.seen[q.id]).map(q=>q.id)};});ok('every built place can be reached',!m.left.length,m);
await E(()=>W.map.root.getElementById('bTitle').click());ok('title screen',await E(()=>game.state==='menu'&&!W.on));await shot('11-title');
console.log('errors',p.errs.filter(e=>!/GPU stall|404/.test(e)).slice(0,8));await p.done();process.exit(bad?1:0);
