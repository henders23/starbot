// Honours: ten feats, each with its own paint for the robot. Earned in any mission, shown on the results screen, worn from the repair yard. Kept as sb5_paint.
// test(G, s, won) runs when a mission ends; s is G.stats. Counters come from boot.js, edge.js, over.js, actors.js and grudge.js.
import {SKIN} from './skins.js';
const KEY='sb5_paint',$=i=>document.getElementById(i);
export const HONOURS=[
  {id:'strike',n:'Strike',how:'Flatten five robots with one kick',paint:'Bowling green',c:[.42,1.05,.5],rim:[.12,.5,.2],now:(G,s)=>Math.min(5,s.strike||0)/5},
  {id:'phoenix',n:'Out of the scrapheap',how:'Get back up three times in one mission',paint:'Ash',c:[.34,.34,.37],rim:[.5,.3,.14],now:(G,s)=>(s.back||0)/3},
  {id:'chain',n:'Forty winks',how:'Reach a 40-robot combo',paint:'Hazard yellow',c:[1.75,1.2,.2],rim:[.55,.42,.1],now:(G,s)=>s.bestCombo/40},
  {id:'scores',n:'No hard feelings',how:'Settle three scores',paint:'Blood red',c:[1.5,.2,.16],rim:[.6,.14,.12],now:G=>(G.grudge.r.won||0)/3},
  {id:'space',n:'Fresh air',how:'Send ten robots into space in one mission',paint:'Deep space',c:[.26,.4,1.15],rim:[.16,.3,.75],now:(G,s)=>s.space/10},
  {id:'bill',n:'Send me the bill',how:'Do 100 million in damage in one mission',paint:'Gold plate',c:[2.1,1.45,.42],rim:[.7,.48,.16],now:G=>G.world.damage/1e8},
  {id:'heads',n:'Nothing personal',how:'Take 25 heads off in one mission',paint:'Bone',c:[1.9,1.75,1.45],rim:[.42,.4,.34],now:(G,s)=>s.heads/25},
  {id:'snap',n:'Quick hands',how:'Ten reloads on the mark in one mission',paint:'Ember',c:[1.7,.62,.16],rim:[.65,.3,.08],now:(G,s)=>(s.snaps||0)/10},
  {id:'daily',n:'Creature of habit',how:"Do today's job three days running",paint:'Ice',c:[1.05,1.6,1.9],rim:[.3,.5,.62],now:G=>G.daily.s.run/3},
  {id:'boss',n:'Overkill',how:'Finish a boss in overdrive',paint:'Electric violet',c:[1.0,.34,1.75],rim:[.45,.2,.8],now:(G,s)=>s.odBoss?1:0}];
const CSS=`#honT{margin:0;display:grid;gap:4px;justify-items:center}#honT p{margin:0;display:flex;align-items:center;gap:10px;font:700 22px/1.2 Rajdhani,sans-serif;color:#f2e6cc}#honT p span{font:500 14px/1.3 "IBM Plex Mono",monospace;color:#c9d6d8}
.sw1{width:22px;height:22px;flex:none;border-radius:50%;box-shadow:inset -4px -5px 7px #0008,0 0 0 2px #fff3}
#yard .paints{margin-top:18px}#yard .paints h3{font:700 22px/1.1 Rajdhani,sans-serif;margin:0 0 8px}#yard .paints div{display:flex;flex-wrap:wrap;gap:9px}#yard .paints button{width:38px;height:38px;min-height:0;padding:0;border-radius:50%;clip-path:none;box-shadow:inset -6px -8px 11px #0009,0 0 0 2px #fff3;cursor:pointer}
#yard .paints button[aria-pressed=true]{box-shadow:inset -6px -8px 11px #0009,0 0 0 3px #ffb52e}#yard .paints button:disabled{opacity:.3;cursor:help}#yard .paints button:focus-visible{outline:3px solid #fff;outline-offset:4px}#yard .paints p{min-height:3.2em;margin:10px 0 0}`;
const css=c=>`rgb(${c.map(q=>Math.round(255*Math.min(1,Math.pow(q*.34,1/2.2)))).join()})`;
export class Honours{
  constructor(G){this.G=G;try{this.s=JSON.parse(localStorage.getItem(KEY));}catch{}this.s={got:[],on:'',...this.s};if(!Array.isArray(this.s.got))this.s.got=[];
    const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const d=this.box=document.createElement('div');d.id='honT';$('tally').before(d);this.wear(this.s.on,true);}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}}
  // put a paint on; '' is bare metal. Brushed-on colour over the robot's own worn metal, with an edge light to match
  wear(id,quiet){const h=HONOURS.find(q=>q.id===id&&this.s.got.includes(id)),S=SKIN.hero;this.s.on=h?h.id:'';if(!S)return;const r=S.u.uRim.value;this.r0??=r.clone();if(h){S.mat.color.setRGB(...h.c);r.set(...h.rim,.1);}else{S.mat.color.setRGB(1,1,1);r.copy(this.r0);}if(!quiet){this.save();this.G.sound('partIn');}}
  // the results screen
  settle(won){const G=this.G,s=G.stats,L=[];if(!G.player.mod.inf)for(const h of HONOURS)if(!this.s.got.includes(h.id)&&h.now(G,s)>=1){this.s.got.push(h.id);L.push(h);}if(L.length){this.save();G.sound('rankUp');}this.fresh=L;
    let near=null;if(!L.length&&!G.player.mod.inf)for(const h of HONOURS)if(!this.s.got.includes(h.id)){const k=Math.min(.99,h.now(G,s)||0);if(k>.45&&(!near||k>near.k))near={h,k};}
    this.box.replaceChildren(...(L.length?L.slice(0,2):near?[near.h]:[]).map(h=>{const p=document.createElement('p'),i=document.createElement('i'),t=document.createElement('span');i.className='sw1';i.style.background=css(h.c);if(near)i.style.opacity=.45;t.textContent=near?`${Math.floor(near.k*100)}% of the way to ${h.paint.toLowerCase()} paint`:`New paint: ${h.paint}, in the repair yard`;p.append(i,near?h.how:`Honour: ${h.n}`,t);return p;}));this.box.hidden=!this.box.children.length;}
  // the row of paints in the repair yard
  panel(){const w=document.createElement('section'),h=document.createElement('h3'),d=document.createElement('div'),p=document.createElement('p');w.className='paints';h.textContent='Paint';const on=()=>HONOURS.find(q=>q.id===this.s.on),tell=q=>{p.textContent=!q?'Bare metal.':this.s.got.includes(q.id)?`${q.paint}. Earned: ${q.how.toLowerCase()}.`:`${q.paint}. To earn it: ${q.how[0].toLowerCase()+q.how.slice(1)}.`;};
    for(const q of[null,...HONOURS]){const b=document.createElement('button'),got=!q||this.s.got.includes(q.id);b.style.background=q?css(q.c):'#8b9194';b.setAttribute('aria-label',q?q.paint+(got?'':', locked'):'Bare metal');b.setAttribute('aria-pressed',(this.s.on||'')===(q?.id||''));b.style.opacity=got?1:.28;b.setAttribute('aria-disabled',!got);b.onpointerenter=b.onfocus=()=>tell(q);b.onpointerleave=()=>tell(on());b.onclick=()=>{if(!got)return tell(q);this.wear(q?.id||'');for(const o of d.children)o.setAttribute('aria-pressed',o===b);tell(q);};d.append(b);}
    tell(on());w.append(h,d,p);return w;}
}
