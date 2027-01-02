// The Old Girl, leader of the raptor pack in the kennels: a raptor nearly twice the size that leaps straight through wall panels.
//   loadAlpha(G)  once, after loadDinos.   e.floor: health she can't be shot below, so only the mission finishes her
import {KIND,SCALE,CAP} from '../robots.js';
import {TYPE,HS,PART} from '../actors.js';
import {rnd,pick} from '../util.js';
KIND.alpha=()=>({...KIND.raptor(),turn:-.35});SCALE.alpha=1.95;CAP.alpha=1;
export function loadAlpha(G){if(G.cls.alpha)return;TYPE.alpha={...TYPE.raptor,hp:3600,sp:6.4,rad:.95,h:4.4,dmg:16,cool:[1.5,2.4],melee:3.7,pts:22000,boss:'The Old Girl',col:[1,.25,.1]};HS.alpha=HS.raptor;
  PART.alpha={armL:{hp:420,j:['uaL','faL'],nm:'Left claw'},armR:{hp:420,j:['uaR','faR'],nm:'Right claw'},tail:{hp:460,j:['tail2','tail3','tail4'],nm:'Tail'}};
  G.cls.alpha=class extends G.cls.raptor{
    constructor(...a){super(...a);this.half=true;this.floor=0;}
    hurt(d,ix,iy,iz,head,part,m=1){const f=this.floor;if(this.hp<=f+1){d=.01;this.G.tough?.();}else if(this.hp-d*Math.max(m,1)<f)d=(this.hp-f)/Math.max(m,1);super.hurt(d,ix*.15,iy,iz*.15,head,part,m);if(this.alive&&f)this.hp=Math.max(this.hp,f);}
    lose(pt,x,y,z){super.lose(pt,x,y,z);if(this.floor)this.hp=Math.max(this.hp,this.floor);}
    // walls are only in the way of smaller robots
    update(dt){super.update(dt);const W=this.G.world;if(!this.alive||this.held)return;const fast=this.air||this.q>0;this.wt=(this.wt||0)-dt;if(!fast&&this.wt>0)return;
      for(const q of[...W.props])if(q.t==='mwall'&&q.alive&&Math.abs(q.x-this.x)<q.h[0]+(this.air?1.5:.9)&&Math.abs(q.z-this.z)<q.h[2]+(this.air?1.5:.9)&&(this.air||this.pushy)){W.hurt(q,999,this.vx*.9+rnd(-2,2),3,this.vz*.9+rnd(-2,2));this.G.shake(.5,this);this.G.sound('wallFall',this,.8);this.wt=pick([2.5,4]);break;}}
  };
  G.bots.kind('alpha');G.ui.bossScan('alpha',G.ui.bossParts(Object.fromEntries(Object.entries(PART.alpha).map(([k,q])=>[k,{...q,k,max:1}]))));}
