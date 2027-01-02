// The campaign's story: who speaks, and when. The words are in script.js, the captions in teller.js, the nemesis in
// sterling.js and the scenes between missions in starmap/scenes.js. Only the campaign has a story: a quick battle has none.
//   G.story.begin(cp)      a mission starts (Game.begin)      G.story.update(rdt)      while one is played
//   G.story.launch(q,t)    the torpedo is on its way          G.story.home(r)          back on the map: what to say, and the scene that is due
//   G.story.duel(done)     the last fight, on the Crown of Scrap
// What has been seen is kept in the browser as sb5_story and forgotten when the campaign starts over.
import {NODE,SECTORS,status} from '../../starmap/data.js';
import {SCENES,before,after,say,scene,fight} from './script.js';
import {Teller} from './teller.js';
import {rnd} from '../util.js';
const KEY='sb5_story',FRESH=()=>({seen:{},met:{},said:{},at:0,lost:0});
// places where Sterling can walk in: on foot, with room to fight
const WHERE=/^(capture|defend|stand|drop|wreck|infiltrate)$/;
export class Story{
  constructor(G){this.G=G;this.teller=new Teller(G);this.S=FRESH();this.off=false;try{const s=JSON.parse(localStorage.getItem(KEY));if(s)this.S={...FRESH(),...s};this.off=s?.off===true;}catch{}
    G.snd.bank.some(/^vo\./);this.foe=null;}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.S));}catch{}}
  reset(){this.S=FRESH();this.teller.stop();this.save();}
  // ---- on the map ----
  // wins in an act, not counting its flagship
  wins(W,a){return SECTORS[a].nodes.filter(q=>!q.flag&&W.seen[q.id]).length;}
  act(W){return W.seen.knife?2:W.seen.iron?1:0;}
  // the scene that is due, if any: at most one each time you come back with a new win
  due(W=this.G.war.S){if(this.off)return null;const s=this.S.seen,a=this.act(W),w=this.wins(W,a),all=Object.keys(W.seen).length;if(!s.passenger)return'passenger';if(W.seen.crown||all<=this.S.at)return null;
    const open=q=>status(W,NODE[q])==='open',L=[[['oneshort',w>=1],['gate',w>=3]],[['furnace',w>=(this.S.met.f2?2:3)],['offer',w>=4&&s.furnace]],[['last',w>=3],['degree',open('crown')]]][a];
    return L.find(([k,ok])=>ok&&!s[k])?.[0]||null;}
  // what Kiln says back on the map, and the scene after it. r is the mission just played, or nothing
  home(r){if(this.off)return{};const T=this.S;let line=null;if(r?.won)line=r.raid?say('kept',rnd(9)|0):after(r.q.id,r.type);else if(r?.lost){line=say('lost',T.lost++);this.save();}
    if(r?.won&&r.taken&&!line)line=say('taken',0);return{line:line?.text?line:null,scene:r&&!r.won?null:this.due()};}
  mark(k){this.S.seen[k]=1;if(k!=='passenger'&&!/^(chair|dark|deep|names|lights)$/.test(k))this.S.at=Object.keys(this.G.war.S.seen).length;this.save();}
  lines(k){return scene(k);}
  actOf(k){return SCENES[k].act;}
  // scenes seen so far, in order, for the Story list on the map
  list(){return Object.keys(SCENES).filter(k=>this.S.seen[k]).map(k=>({k,n:SCENES[k].n,act:SCENES[k].act}));}
  launch(q,t,raid){if(this.off)return;const l=raid?say('raid',rnd(9)|0):this.G.war.S.seen[q.id]?say('again',0):before(q.id,t);if(l)this.teller.tell([l],{map:true});}
  // ---- in a mission ----
  // what was being said on the way in is allowed to finish
  begin(cp){if(!this.teller.line?.id.startsWith('before.')||cp)this.teller.stop();else this.teller.e.classList.remove('map');this.foe=null;this.quiet=6;this.t=0;this.wait=rnd(38,60);this.live=!this.off&&!this.G.op.free;this.k0=0;this.next=null;if(!this.live)return;const G=this.G,a=G.op.sector,W=G.war.S,k=['f1','f2','f3'][a];
    if(k&&!this.S.met[k]&&this.S.seen.passenger&&!G.op.raid&&!G.op.flagship&&WHERE.test(G.op.type)&&this.wins(W,a)>=1){this.next=k;this.load();}if(G.op.place==='crown')this.load();}
  load(){if(this.M)this.M.ready(this.G);return this.code??=import('./sterling.js').then(m=>{this.M=m;m.ready(this.G);return m;}).catch(e=>{console.error(e);this.code=null;});}
  part(k,p){return fight(k,p);}
  tell(k,part,o){this.teller.tell(typeof k==='string'?fight(k,part):k,o);}
  // one of the remarks, each heard once in a campaign
  remark(k){const T=this.S.said,n=T[k]||0;if(n>=3||k==='calm'&&n>=2)return;T[k]=n+1;this.save();this.teller.tell([say(k,n)]);this.quiet=45;}
  busy(){const G=this.G,o=G.orders.cur;return G.cin||G.fin&&G.finalT>0||G.calm||G.boss?.alive||G.space.on||G.arr&&!G.arr.ctl||G.dark||o?.on&&(o.urgent||o.time!=null)||!G.player.alive;}
  update(rdt){if(!this.live)return;const G=this.G,p=G.player,T=this.teller;this.t+=rdt;if(this.foe){if(this.foe.gone){const f=this.foe;this.foe=null;this.quiet=30;if(f.last){this.done('f4',true);T.tell(fight('f4','go'),{done:f.end});}}return;}
    // the nemesis, once the fight is well under way
    if(this.next&&this.M&&this.t>this.wait&&!this.busy()&&p.hp>p.max*.45){this.look=(this.look||0)-rdt;if(this.look<0){this.look=.6;const near=G.enemies.filter(e=>e.alive&&!e.craft&&e.state!=='idle'&&Math.hypot(e.x-p.x,e.z-p.z)<32).length,at=near>1&&this.M.room(G);if(at){this.foe=this.M.enter(G,this.next,at);this.next=null;return;}}}
    if(T.on||(this.quiet-=rdt)>0||G.cin)return;const k=G.stats.kills;
    if(p.alive&&p.hp<p.max*.25)this.remark('low');else if(G.boss?.alive&&!this.big){this.big=G.boss;if(G.op.flagship||Math.random()<.5)this.remark('big');}else if(k>=100&&this.k0<100)this.remark('many');else if(G.calm&&k>12&&this.t>60&&!this.hush){this.hush=1;this.remark('calm');}this.k0=k;}
  // Sterling has gone, one way or another
  done(k,beaten){this.S.met[k]=beaten?2:1;this.save();}
  died(){if(this.foe&&!this.foe.gone)this.tell(this.foe.k,'down');else this.teller.stop();}
  // the Crown's empty chair. Calls done() when it is over, or at once if there is no story
  duel(done){if(!this.live||this.S.met.f4)return false;this.load().then(m=>m?m.duel(this.G,done):done());return true;}
}
