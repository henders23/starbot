// Today's job: one fight a day, the same for everybody, with a strange twist. Your best score of the day and your run of days are kept (sb5_day).
// A twist is {name, line, start(G), spawn(e,G), kill(e,G,how), tick(G,dt), ts}. G.twist is the one in play; it travels in op.twist, so a retry keeps it.
import {FREE} from './war.js';import {GUNS} from './actors.js';
const KEY='sb5_day',$=i=>document.getElementById(i),num=n=>Math.round(n).toLocaleString('en-GB');
export const TWISTS=[
  {name:'Bubbleheads',line:'Every robot has an enormous head, and it pops',spawn(e){const o=e.r.o.head;if(!o||!e.hs||e.boss)return;o.scale.setScalar(3.8);for(const h of e.hs)if(h.head)h.r*=3;},kill(e,G,how){if(how==='head')G.dly.push({t:.06,f:()=>G.explode(e.x,e.y+e.h,e.z,3.4,90,[1,.5,.9])});}},
  {name:'Handle with care',line:'Every robot is packed with explosives',kill(e,G,how){if(how!=='space')G.dly.push({t:.28,f:()=>G.explode(e.x,(e.y||0)+1,e.z,4.4,120)});}},
  {name:'Steel toecaps',line:'Kicks do four times the harm, and the guns are nearly empty',boot:4,start(G){for(const a of G.player.ammo){a.r=0;}},tick(G){for(const[i,a]of G.player.ammo.entries())a.r=Math.min(a.r,GUNS[i].mag);}},
  {name:'Gun roulette',line:'A different gun every ten seconds, ready or not',start(G){this.t=10;},tick(G,dt){if((this.t-=dt)>0)return;this.t=10;const p=G.player;if(!p.alive||G.ars.held)return;let i;do i=Math.floor(Math.random()*GUNS.length);while(i===p.gun);p.own[i]=true;const a=p.ammo[i];a.m=GUNS[i].mag;a.r=Math.max(a.r,GUNS[i].mag);p.rel=0;p.swap(i);G.say(GUNS[i].n);}},
  {name:'Glass cannons',line:'Everything does triple damage, and so do they',start(G){G.player.mod.dmg*=3;G.diff={...G.diff,taken:G.diff.taken*3};G.player.mod.leech=(G.player.mod.leech||0)+12;}},
  {name:'Double time',line:'The whole fight runs a third faster',ts:1.33}];
const WHERE=[['remix','on a ship you have never seen'],['survive','in the survival arena'],['remix','on a ship you have never seen'],['capture','on the Dreadnought']];
const dayOf=(d=new Date())=>Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);
export class Daily{
  constructor(G){this.G=G;try{this.s=JSON.parse(localStorage.getItem(KEY));}catch{}this.s={day:0,best:0,run:0,...this.s};const b=this.b=document.createElement('button');b.id='bDay';b.textContent="Today's job";b.append(this.sm=document.createElement('small'));$('bQck').before(b);b.addEventListener('click',()=>this.play());this.label();
    const o=document.createElement('p');o.id='dayT';o.style.cssText='margin:0;font:600 24px/1.25 Rajdhani,sans-serif;color:#8fe3ff;text-align:center';o.hidden=true;$('overT').after(o);this.line=o;}
  get(d=dayOf()){return{d,T:TWISTS[d%TWISTS.length],W:WHERE[Math.floor(d/TWISTS.length+d)%WHERE.length]};}
  label(){const q=this.get(),s=this.s,now=s.day===q.d;this.b.firstChild.textContent=`Today's job: ${q.T.name}`;this.sm.textContent=`${q.T.line}.`+(now?` Best today: ${num(s.best)}.`:s.day===q.d-1&&s.run>1?` ${s.run} days running.`:'');}
  play(d){const q=this.get(d);return this.G.play(q.W[0],{...FREE,seed:q.d,twist:q.T,day:q.d});}
  // fitted to each level as it loads
  load(){const G=this.G,T=G.twist=G.op.twist||null;this.seen=new WeakSet();if(T?.start)G.dly.push({t:.01,f:()=>T.start(G)});if(T)G.dly.push({t:1.2,f:()=>G.say(T.name)});}
  update(dt){const G=this.G,T=G.twist;if(!T)return;if(T.spawn)for(const e of G.enemies)if(!this.seen.has(e)){this.seen.add(e);T.spawn(e,G);}T.tick?.(G,dt);}
  score(won){const s=this.G.stats;return s.kills*100+s.bestCombo*50+s.heads*50+(won?5000+Math.max(0,900-s.t)*10:0);}
  // the results screen; the first finish of the day pays a bonus
  settle(won){const G=this.G,d=G.op.day;this.line.hidden=!d;if(!d)return;const s=this.s,n=this.score(won),first=s.day!==d;if(first){s.run=s.day===d-1?s.run+1:1;s.day=d;s.best=0;G.stats.daily=400+100*Math.min(6,s.run-1);}const top=n>s.best;if(top)s.best=n;const M=[10000,20000,35000].find(q=>q>s.best);try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}this.label();
    this.line.textContent=`${G.twist.name}: ${num(n)} points. ${first?'':top?'Your best today. ':`Your best today is ${num(s.best)}. `}${(s.run>1?s.run+' days running.':first?'Come back tomorrow for a new twist.':'')}${M?` Next medal at ${num(M)}.`:' Gold medal.'}`;}
}
