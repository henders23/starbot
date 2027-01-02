// Overdrive: every 20th robot in one unbroken combo sets your guns alight. For a few seconds they need no ammunition, hit harder and fire faster,
// each robot you scrap bursts and harms its neighbours, and the combo cannot lapse. Every kill buys a little more time.
import {P} from './fx.js';
const AT=20,TIME=6.5,MORE=.35,RATE=1.35,DMG=1.5,SPEED=1.18,HOT=[.42,.78,1.25],$=i=>document.getElementById(i);
export class Over{
  constructor(G){this.G=G;this.t=0;if(!$('odT')){const s=document.createElement('style');s.textContent='#odT{font:700 18px/1 Rajdhani,sans-serif;color:#ffd27a;margin-top:6px;text-align:right}#combo.od #comboN,#combo.od #odT{color:#8fe0ff;text-shadow:0 0 14px #2aa8ff,0 0 3px #000}#combo.od #odT{font-size:26px}#combo.od #comboT{background:#8fe0ff!important}';document.head.append(s);const d=document.createElement('div');d.id='odT';$('comboS').after(d);}this.txt='';this.show();}
  get on(){return this.t>0;}
  set(k){const m=this.G.player.mod,f=k?1:-1;m.rate*=RATE**f;m.dmg*=DMG**f;m.speed*=SPEED**f;}
  kill(e){const G=this.G,p=G.player;if(G.space.on||!p.alive)return;if(e.boss&&this.on)G.stats.odBoss=1;
    if(this.on){this.t=Math.min(TIME+1,this.t+MORE);if(!e.boss&&!e.craft)G.dly.push({t:.05,f:()=>{G.fx.burst?.(e.x,(e.y||0)+1,e.z,1.5,HOT,.35);G.fx.light(e.x,(e.y||0)+1.2,e.z,0x60b8ff,90,.3,10);for(const q of G.enemies)if(q.alive&&!q.out&&q!==e){const x=q.x-e.x,z=q.z-e.z,d=Math.hypot(x,z)||1;if(d<4)q.hurt(45,x/d*18,3,z/d*18);}}});}
    else if(G.combo>=AT&&G.combo%AT===0){this.t=TIME;this.set(true);const a=p.ammo[p.gun];p.rel=0;G.freeze(.12,true);G.shake(.45);G.say('Overdrive');G.sound('comboUp',null,1,3);G.sound('slowon');G.photos.want(10,'Overdrive',.5);G.fx.add(P.RING,p.x,p.y+.2,p.z,0,0,0,.5,.5,9,1.4,3,5,1);G.fx.light(p.x,p.y+1.4,p.z,0x60b8ff,220,.5,18);}}
  // shots fired meanwhile burn blue
  shot(s){if(this.on&&s.mine){s.col=HOT;s.len=(s.len||1)*1.5;}}
  update(dt){const G=this.G,p=G.player;if(this.on){G.comboT=3.4;const a=p.ammo[p.gun],m=p.magOf(p.gun);if(a.m<m)a.m=m;p.heat=Math.max(p.heat||0,.9);if(Math.random()<dt*26)G.fx.sparks(p.x+(Math.random()-.5),p.y+1+Math.random(),p.z+(Math.random()-.5),0,.9,0,2,[.4,.8,1.4],4);if(Math.random()<dt*14)G.fx.light(p.x,p.y+1.6,p.z,0x50b0ff,40,.14,9);
      if((this.t-=dt)<=0){this.t=0;this.set(false);G.sound('slowoff');}}this.show();}
  show(){const G=this.G,n=AT-(G.combo||0)%AT,t=this.on?'Overdrive':G.combo>=AT/2&&n<=AT/2?`Overdrive in ${n}`:'';if(t!==this.txt){this.txt=t;$('odT').textContent=t;$('combo').classList.toggle('od',this.on);}if(this.on)$('comboT').style.transform=`scaleX(${Math.min(1,this.t/TIME)})`;}
}
