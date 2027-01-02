// A score to settle. The robot that scraps you gets a name, and it comes for you again: in the retry, or in the next mission.
// It is tougher each time it wins. Scrap it and you collect its bounty. Kept in the browser as sb5_grudge, so it follows you through the campaign.
import {GUNS} from './actors.js';
import {clamp} from './util.js';import {P} from './fx.js';
import * as THREE from '../vendor/three.module.min.js';
const KEY='sb5_grudge',KIND=['trooper','hunter','reaper','heavy','crusher','grinder'],GOLD=[3.2,1.9,.25],v=new THREE.Vector3(),$=i=>document.getElementById(i);
const NAMES=['Kevin','Brenda','Nigel','Doris','Gary','Maureen','Trevor','Sandra','Clive','Pam','Keith','Barbara','Derek','Janet','Colin','Sheila','Norman','Glenda','Roger','Beryl'];
const CSS=`#foe{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;color:#ffd27a;font:700 24px/1 Rajdhani,sans-serif;text-shadow:0 0 4px #000,0 1px 8px #000;will-change:transform}#foe[hidden]{display:none}#foe small{display:block;font:500 12px/1.5 "IBM Plex Mono",monospace;color:#f2e6cc}
#foe i{display:block;height:5px;width:92px;margin:3px auto 0;background:#000a;outline:1px solid #ffd27a88}#foe i b{display:block;height:100%;background:#ffb52e;transform-origin:0 0}#foeT{margin:0;font:600 24px/1.25 Rajdhani,sans-serif;color:#ffd27a;text-align:center}#foeT[hidden]{display:none}`;
const times=k=>k===1?'once':k===2?'twice':k+' times';
export class Grudge{
  constructor(G){this.G=G;try{this.r=JSON.parse(localStorage.getItem(KEY));}catch{}if(!this.r||typeof this.r!=='object')this.r={};
    const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const d=document.createElement('div');d.id='foe';d.hidden=true;d.append(this.nm=document.createElement('span'),this.sub=document.createElement('small'),this.bar=document.createElement('i'));this.bar.append(this.fill=document.createElement('b'));$('marks').after(d);this.tag=d;
    const o=document.createElement('p');o.id='foeT';o.hidden=true;$('overT').after(o);this.line=o;this.load();}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.r));}catch{}}
  // a new level: whoever you owe one turns up a few seconds into the fight
  load(){this.e=null;this.last=null;this.w=0;this.t=6;this.note='';this.tag.hidden=true;}
  ok(e){return e.alive&&!e.out&&!e.boss&&!e.u&&!e.drop&&!e.hack&&KIND.includes(e.n)&&!this.G.cls?.[e.n];}
  // the blow that puts you down, from (x,z)
  hit(x,z){const p=this.G.player,A=Math.atan2(x-p.x,z-p.z);let b=null,d=1.6;for(const e of this.G.enemies)if(this.ok(e)){const q=Math.hypot(e.x-x,e.z-z),l=Math.hypot(e.x-p.x,e.z-p.z);let a=Math.abs(Math.atan2(e.x-p.x,e.z-p.z)-A);if(a>Math.PI)a=2*Math.PI-a;const k=q<2?q*.1:a*4+l*.02;if(k<d){d=k;b=e;}}this.last=b;}
  // it won
  lost(){const e=this.last;if(!e||this.G.def.edge===false)return;const same=e===this.e,f=same?this.r.foe:null;let n=f?.name;if(!n){const u=this.r.used||[],free=NAMES.filter(q=>!u.includes(q)&&q!==this.r.foe?.name),L=free.length?free:NAMES;n=L[Math.floor(Math.random()*L.length)];this.r.used=[...(free.length?u:[]),n];}
    const k=(f?.k||0)+1;const stats=this.G.stats,top=Object.entries(stats.uses||{}).filter(([n])=>[0,1,2,4,5].includes(+n)).sort((a,b)=>b[1]-a[1])[0];
    const gun=!top||(stats.kicks||0)*1.5>=top[1]?-1:Number(top[0]);
    this.r.foe={name:n,k,n:e.n,gun};this.save();this.note=k>1?`${n} has now scrapped you ${times(k)}. The bounty is up to ${this.pay(k)}.`:`Scrapped by ${n}. You will meet again.`;}
  pay(k){return 60+60*Math.min(k,6);}
  // the results screen
  show(){this.line.hidden=!this.note;this.line.textContent=this.note;this.tag.hidden=true;}
  kill(e){if(e!==this.e)return;const G=this.G,f=this.r.foe,pay=this.pay(f.k);this.e=null;this.tag.hidden=true;this.r.foe=null;this.r.won=(this.r.won||0)+1;this.save();G.stats.bounty=(G.stats.bounty||0)+pay;this.note=`You settled the score with ${f.name}. Bounty: ${pay} experience.`;
    G.say('Score settled with '+f.name);G.sound('secondLife');G.photos.want(15,'Score settled: '+f.name,.12);G.freeze(.12,true);G.player.focus=1;G.edge.n=99;G.drop(e.x+.5,e.z,'hp',.5);G.drop(e.x-.5,e.z,'ammo',.5);G.fx.add(P.RING,e.x,e.y+.2,e.z,0,0,0,.7,.5,9,4,2.8,.7,1);G.fx.sparks(e.x,e.y+1.2,e.z,0,1,0,60,[1,.75,.2],11);}
  manoeuvre(e,f,dt){
    const G=this.G;
    if(f.k>=2&&(e.rally-=dt)<=0){
      e.rally=7;
      for(const a of G.enemies)if(a!==e&&this.ok(a)&&Math.hypot(e.x-a.x,e.z-a.z)<12){
        a.alert();a.cd=Math.min(a.cd,.35);
        G.fx.bolt(e.x,e.cy,e.z,a.x,a.cy,a.z);
      }
    }
    if(G.mode!=='capture'||G.boss||G.cin||G.space.on||f.escaped||e.hp>e.max*.24||e.ice>0||e.down>0||e.held||e.hack>0)return;
    if(e.evac==null){e.evac=3;G.say(f.name+' is escaping');G.sound('tele',e);}
    this.sub.textContent='Evacuation in '+Math.ceil(e.evac);
    G.fx.add(P.RING,e.x,e.y+3-e.evac,e.z,0,.6,0,.16,1.6,.8,3,1.2,.2);
    if((e.evac-=dt)>0)return;
    if(e.gq)e.unhand();
    G.sq.release(e);e.gone=true;e.alive=false;
    this.e=null;if(this.last===e)this.last=null;this.tag.hidden=true;f.escaped=true;this.save();
    this.note=f.name+' escaped. Bounty carried forward.';G.say(this.note);G.sound('tele',e);
  }
  update(dt){const G=this.G,f=this.r.foe,p=G.player;if(this.e){const e=this.e,t=e.r.tint;if(!e.alive||e.gone){this.e=null;return;}this.manoeuvre(e,f,dt);if(!e.alive)return;if(!t||t[0]===2.1)e.r.tint=GOLD;if(Math.random()<dt*12)G.fx.light(e.x,e.y+1.4,e.z,0xffb030,26,.2,6);if(Math.random()<dt*8)G.fx.sparks(e.x,e.y+e.h*.8,e.z,0,.5,0,2,[1,.7,.2],4);return;}
    if(!f||this.note||G.calm||G.state!=='play'||G.boss||(this.t-=dt)>0)return;this.t=.5;this.w=(this.w||0)+.5;let b=null,d=45;for(const e of G.enemies)if(this.ok(e)&&!e.lead&&(e.n===f.n||this.w>15)){const q=Math.hypot(e.x-p.x,e.z-p.z);if(q>7&&q<d){d=q;b=e;}}if(!b)return;
    this.w=0;this.e=b;const m=(KIND.indexOf(b.n)>2?1.3:2.1)+.3*Math.min(f.k-1,3);b.hp=b.max=b.max*m;b.r.root.scale.multiplyScalar(1.2);b.alert();b.rally=1;b.braced=f.gun===-1;
    if(GUNS[f.gun])b.guardGun=f.gun;
    this.nm.textContent=(f.k>=2?'Capt. ':'')+f.name;
    this.sub.textContent=b.braced?'Kick brace':b.guardGun!=null?GUNS[f.gun].n+' armour • Aim high':'Scrapped you '+times(f.k);G.say(f.name+' is back');G.sound('alert',b);G.fx.light(b.x,b.y+1.5,b.z,0xffb030,140,.6,14);G.fx.add(P.RING,b.x,b.y+.2,b.z,0,0,0,.6,.5,6,4,2.8,.7,1);}
  // the name over its head, just before the picture is drawn
  draw(){const e=this.e,T=this.tag,G=this.G;if(!e||G.state!=='play'||G.ui.off){T.hidden=true;return;}v.set(e.x,e.y+e.h*1.12+.35,e.z).project(G.cam);const on=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1;T.hidden=!on;if(!on)return;
    T.style.transform=`translate(${((v.x*.5+.5)*innerWidth).toFixed(1)}px,${((.5-v.y*.5)*innerHeight).toFixed(1)}px) translate(-50%,-100%)`;this.fill.style.transform=`scaleX(${clamp(e.hp/e.max,0,1)})`;}
}
