// Only the most recent lead-in and the best action are retained. No upload or audio capture.
import {element,panel} from './service.js';
const money=n=>n.toLocaleString('en-US')+' cr';
const type=t=>/glass|window|lamp|console/.test(t)?'Fixtures':
  /tank|cryo|gen|link|coil|pipe|regulator/.test(t)?'Engineering':
  /fighter|flak|ammo|gun|turret/.test(t)?'Ordnance & aircraft':'Cargo & fittings';

export function bill(G,p){
  const s=G.stats,price=p.def.pts;
  if(!price||!s||G.state!=='play')return;
  const group=type(p.o?.kind||p.t),items=s.items??={};
  items[group]=(items[group]||0)+price;
  if(price>(s.biggest?.price||0))s.biggest={price,name:p.n||p.t};
}
export function download(q,i){
  const a=element('a','');a.download='Hullbreaker-'+(i+1)+'.png';
  a.href=q.c.toDataURL('image/png');a.click();
}
export class Highlights{
  constructor(){this.clear();}
  clear(){this.frames=[];this.clip=[];this.peak=-1;this.next=0;this.tail=0;this.caption='';}
  sample(G,event){
    if(!G.opt.replay||G.state!=='play'||G.cin&&!event)return;
    const t=performance.now();
    if(t<this.next&&!event)return;
    this.next=t+(G.ft>27?200:125);
    const v=document.getElementById('view'),k=Math.min(v.width/384,v.height/216);
    if(!k)return;
    const reusable=this.frames.length>=17?this.frames.shift():null;
    const c=reusable&&!this.clip.includes(reusable)?reusable.c:element('canvas','');
    if(c.width!==384){c.width=384;c.height=216;}
    c.getContext('2d').drawImage(v,(v.width-384*k)/2,(v.height-216*k)/2,384*k,216*k,0,0,384,216);
    this.frames.push({c,t});
    while(this.frames.length>17||t-this.frames[0].t>1950)this.frames.shift();
    if(event&&event.score>=this.peak){
      this.peak=event.score;this.caption=event.cap;this.clip=this.frames.slice();this.tail=t+800;
    }else if(t<this.tail&&this.clip.length<25)this.clip.push({c,t});
  }
  play(d){
    const frames=this.clip.length?this.clip:this.frames;
    if(frames.length<2)return;
    const c=element('canvas',''),pause=element('button','Pause',()=>{held=!held;pause.textContent=held?'Play':'Pause';});
    c.width=384;c.height=216;d.append(c,pause,element('span','   '+(this.caption||'Last transmission')));
    let i=0,held=false;
    const advance=()=>{
      if(!d.open)return;
      c.getContext('2d').drawImage(frames[i].c,0,0);
      const delay=i===frames.length-1?580:Math.max(65,Math.min(410,(frames[i+1].t-frames[i].t)*2));
      if(!held)i=(i+1)%frames.length;
      setTimeout(advance,held?90:delay);
    };
    advance();
  }
}
export function report(G,reel,shots){
  const d=panel('After action'),s=G.stats;
  reel.play(d);
  if(shots.length){
    d.append(element('h3','Download photographs'));
    shots.forEach((q,i)=>d.append(element('button',q.cap,()=>download(q,i))));
  }
  d.append(element('h3','Flight recorder'),element('p',
    'Longest airborne dive  '+(s.flight||0).toFixed(2)+' s  /  Boot chain  ×'+(s.strike||0)+'  /  Stunts  '+(s.stunts||0)));
  d.append(element('h3','Property loss claim'));
  const items=Object.entries(s.items||{}),total=G.world.damage;
  const other=total-items.reduce((n,[,v])=>n+v,0);
  if(other)items.push(['Hull & infrastructure',other]);
  for(const [name,n] of [...items,['Total',total]]){
    const row=element('section','');row.append(element('span',name),element('strong',money(n)));d.append(row);
  }
  if(s.biggest)d.append(element('p','Largest itemised loss   /   '+s.biggest.name+'   '+money(s.biggest.price)));
  d.append(element('p',total?'Warranty void. Evidence attached.':'No claim submitted.'));
}
export function roll(G){
  const d=panel('Hullbreaker'),o=G.op;
  d.append(element('h3','Crown of Scrap   /   Transmission ended'),
    element('p','The last furnace is cold.'),element('h3','Roll of honour'));
  for(const name of o.fleet||[])d.append(element('p',name));
  d.append(element('p',(o.rescues||0)+' evacuation transports returned'),
    element('p','Theatres secured   '+Object.keys(G.war.S.seen).length+'   /   Robots scrapped   '+(G.war.S.scrapped||0).toLocaleString()),
    element('h3','Kiln   •   Sterling   •   Warbot'),
    element('p','Hullbreaker   /   henders23 and contributors'),element('button','Mission report',()=>d.close()));
  const timer=setTimeout(()=>d.close(),12000);
  d.addEventListener('close',()=>clearTimeout(timer));
}
