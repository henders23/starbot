// The campaign: where the war stands, what a place on the map means for its mission, and the way between the two.
// The map itself is in starmap/ and its rules are in starmap/data.js. Missions read game.op (see js/missions/README.md).
import * as D from '../starmap/data.js';
import {WHY,RAID_WHY} from '../starmap/why.js';
import {missionFor,loadMission,peek} from './missions/index.js';
import {Progress} from './upgrades.js';
import {GUNS} from './actors.js';
import {clamp,rnd} from './util.js';

// what a mission gets when it is played from the title screen
export const FREE=Object.freeze({free:true,threat:3,guns:[0],cut:[],strikes:0});
const KEY='sb5_war',$=i=>document.getElementById(i);
const kind=(S,q,t)=>S.raid[q.id]?'raid':t;
D.setBuilt((q,t)=>!!missionFor(q.id,t));

export class War{
  constructor(G){this.G=G;this.on=false;this.S=D.fresh();try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.seen&&s.did&&s.ships&&s.raid&&Array.isArray(s.guns))this.S={...D.fresh(),...s};}catch{}}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.S));}catch{}}
  get begun(){return Object.keys(this.S.seen).length;}
  label(){const b=$('bWar');if(!b)return;const n=this.begun,i=D.SECTORS.findLastIndex((s,i)=>D.secOpen(this.S,i)),t=b.querySelector('small');b.firstChild.textContent=n?'Continue campaign':'Campaign';if(t)t.textContent=n?`${D.SECTORS[i].name}. ${n} ${n===1?'place':'places'} won, ${Object.keys(this.S.ships).length} ships in your fleet`:'Thirty places to fight for on a galactic war map';}
  // everything a mission needs to know about the place it is played at
  op(q,t){const S=this.S,cut=D.cuts(S,q.sec),open=Object.keys(D.DEF).filter(k=>{const n=D.SECTORS[q.sec].nodes.find(n=>n.cut===k);return n&&D.built(n)&&!cut.includes(k);}),up=q.flag?open:[],raid=!!S.raid[q.id],ship=id=>!!S.ships[id];
    const why=raid?RAID_WHY[q.id]||RAID_WHY.any:WHY[q.id]?.[t];return{free:false,why:why?.why||'',order:why?.order||'',place:q.id,name:q.name,type:t,raid,sector:q.sec,threat:q.threat,flagship:!!q.flag,seed:[...q.id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7),outdoor:D.onPlanet(q),biome:q.biome||null,hull:q.hull,replay:!!S.seen[q.id]&&!raid,
      pay:Math.round(D.xpFor(q,kind(S,q,t))*(S.seen[q.id]&&!raid?.5:1)),guns:[...S.guns],defences:up,
      fleet:Object.keys(S.ships).filter(id=>id!==q.id).map(id=>D.NODE[id]?.name||id),
      rescues:Object.values(S.rescues||{}).reduce((a,b)=>a+b,0),
      refit:S.did[q.id]==='lost',shortage:S.did.margin==='ram'||S.did.big==='kaiju',
      foes:q.flag?(up.includes('escorts')?1.4:.7):1,bossHp:1,strikes:(ship('tin')?1:0)+(ship('twin')?1:0),full:ship('margin'),crew:ship('hive'),scrap:q.sec===2};}
  // guns you have found, ships that help, and defences you left standing
  equip(p,op,cp){for(const g of op.guns)p.give(g);if(op.full){GUNS.forEach((g,i)=>{if(p.own[i])p.ammo[i]={m:p.magOf(i),r:g.max};});p.nades=6;}this.left=op.strikes;const G=this.G;
    if(!cp&&op.defences.includes('guns')){p.hp=p.max*.7;G.dly.push({t:3.6,f:()=>G.say('Their hull guns hit you on the way in')});}
    if(!cp&&op.defences.includes('alarm'))G.dly.push({t:3.4,f:()=>{G.alertAll();}});
    if(op.crew&&G.def.mates!==false&&/^(capture|wreck|defend|drop|stand|ram)$/.test(op.type))G.dly.push({t:cp?1.2:9,f:()=>{if(G.state==='play'&&!G.space.on)G.mates.join();}});G.worns.on=op.scrap;
    if(op.strikes)G.dly.push({t:7,f:()=>G.say('Your ship is ready to fire. Press T')});}
  // covering fire from a ship you captured: shells walk across whatever you are aiming at
  strike(){const G=this.G;if(G.state!=='play'||G.op.free||!(this.left>0)||G.cin)return;this.left--;const a=G.player.aimPt.clone();G.say('Covering fire');G.sound('alarm',null,.6);
    for(let i=0;i<8;i++)G.dly.push({t:.9+i*.17,f:()=>{if(G.state!=='play')return;const x=a.x+rnd(-5,5)*(i>0),z=a.z+rnd(-5,5)*(i>0),y=a.y;G.fx.streak?.(x,y+6,z,0,12,0,.3,12,7,3);G.explode(x,y+.3,z,4.6,210,[1,.6,.2],null,true);}});}
  // the result of the mission just played. Saved at once, so closing the page loses nothing
  settle(won,xp){const op=this.G.op,q=D.NODE[op.place];if(this.done)this.done.xp+=xp;else this.done={q,type:op.type,won:false,xp,prev:this.S};const d=this.done;d.lost=!won&&!d.won;if(!won||d.won)return;d.won=true;d.raid=op.raid;const r=D.win(this.S,q,op.type,this.G.stats.kills);d.msg=[`+${d.xp.toLocaleString('en-US')} XP.`,...r.msg.slice(1)];this.S=r.S;this.S.scrapped=(this.S.scrapped||0)+this.G.stats.kills;
    if(op.type==='stand'){
      const saved=this.S.rescues??={},n=this.G.mission.S.away||0;
      saved[q.id]=Math.max(saved[q.id]||0,n);
      if(n)d.msg.push(n+' transports returned to the fleet.');
    }
    if(op.type==='ram'&&q.id==='margin'||q.id==='big'&&op.type==='kaiju')d.msg.push('Lost production. Fewer heavy weapons aboard enemy ships.');
    this.save();}
  async open(result){const G=this.G;if(this.on||this.opening)return;this.opening=true;G.movie.close();G.start.close();G.state='map';document.exitPointerLock?.();for(const i of['menu','hud','over','pause','perks'])$(i).hidden=true;document.body.className='';
    try{if(!this.map){const w=document.createElement('div');w.id='boot';w.style.zIndex=9;w.textContent='Bringing the fleet in';document.body.append(w);try{const{makeMap}=await import('../starmap/map.js');this.map=await makeMap(this.host());}finally{w.remove();}}
      this.on=true;this.opening=false;G.snd.bank.scene('map');G.snd.slow(1,0);G.snd.start();this.map.show(result);}
    catch(e){console.error(e);this.opening=false;this.on=false;G.load('capture');G.title();const t=$('bWar')?.querySelector('small');if(t)t.textContent='The war map did not load. Press again to retry.';}}
  // from a mission, won, lost or abandoned, back to the map
  back(){const d=this.done;this.done=null;this.G.op=FREE;this.G.alarm=false;return this.open(d||{q:D.NODE[this.at],won:false,xp:0});}
  close(){this.on=false;this.map.hide();}
  // what the map may ask of the game
  host(){const W=this,G=this.G;return{r:G.g.r,canvas:$('view'),story:G.story,get S(){return W.S;},low:()=>G.g.qn==='low',xp:()=>Progress.xp,points:()=>Progress.points,mission:(q,t)=>missionFor(q.id,kind(W.S,q,t)),
    // the rooms of a mission, when it can name them: [[name, what you do there]]
    rooms:(q,t)=>peek(missionFor(q.id,t))?.rooms?.(W.op(q,t)),
    restart(){W.S=D.fresh();W.save();},sound:(n,k)=>G.sound(n,null,k),
    title(){W.close();G.load('capture');G.title();},yard(){W.close();G.garage.open(()=>W.open());},
    // called when the launch begins, so the mission loads during the flight
    ready:(q,t)=>loadMission(missionFor(q.id,kind(W.S,q,t)),G,W.op(q,t)),
    // called on the white flash
    land(q,t){const op=W.op(q,t);W.at=q.id;W.done=null;W.on=false;G.begin(missionFor(q.id,kind(W.S,q,t)),0,op);}};}
  tick(rdt){const s=this.G.snd;this.map.tick(rdt);s.calm=false;s.heat+=(.12-s.heat)*Math.min(1,rdt*1.5);s.slow(1,0);s.music(this.G);}
  draw(){this.map.draw();}
}
