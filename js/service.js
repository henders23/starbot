import {Progress,SYSTEMS} from './upgrades.js';
import {Geo} from './geo.js';

const KEY='sb5_service';
const prizes={marauder:'Cannon crowns',foreman:'Forge wheel',dread:'Siege plates',tyrant:'Furnace fangs',ram:'Broken horn'};
let data={kills:0,scars:0,trophies:[],slots:[],show:true,on:''};
try{Object.assign(data,JSON.parse(localStorage.getItem(KEY)));}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}};
const finish=[.68,.45,0],gold=0xe2a649,steel=0xa3abae;
export function serviceKey(){
  return [Math.min(20,Math.floor(data.kills/10)),data.show?data.scars:0,data.on].join('-');
}
export function logBattle(G){
  const s=G.stats;
  if(G.player.mod.inf||G.mode==='tour')return;
  data.kills+=Math.max(0,s.kills-(s.reported||0));s.reported=s.kills;
  if(s.damageTaken>=60){data.scars=Math.min(9,data.scars+1);s.damageTaken=0;}
  for(const id of s.trophies||[])if(prizes[id]&&!data.trophies.includes(id)){
    data.trophies.push(id);data.on=id;
  }
  save();G.garage.gear.set(Progress.up);
}
// Shoulder service plate. Its marks are milled in the same joint space as the armour upgrades.
export function insignia(parts){
  const n=Math.min(20,Math.floor(data.kills/10)),scars=data.show?data.scars:0;
  if(!n&&!scars&&!data.on)return;
  const g=parts.torso??=new Geo(2.2);
  g.box(-.45,.37,-.205,.275,.162,.045,0x303438,finish,{b:.017});
  for(let j=0;j<n;j++){
    const i=j%10;
    g.box(-.344-i*.022,.409-Math.floor(j/10)*.072,-.23,.009,.054,.007,
      i%5===4?gold:steel,finish,{rz:i%5===4?-.38:.12});
  }
  if(scars){
    const a=parts.thR??=new Geo(2.2);
    a.box(0,-.22,.151,.24,.29,.038,0x3c4143,finish,{b:.015});
    for(let j=0;j<scars;j++){
      const x=.05*Math.sin(j*2),y=-.12-j*.024;
      a.box(x,y,.172,.1,.017,.006,0x171619,finish,{rz:-.25})
       .box(x,y-.009,.175,.089,.006,.005,steel,finish,{rz:-.25});
    }
  }
  if(!data.on)return;
  const x=.45,y=.54;
  g.box(x,y,0,.28,.08,.33,0x252b30,finish,{b:.018});
  if(data.on==='foreman')g.ring(x,y+.1,0,.121,.036,gold,finish,{s:16});
  else for(const s of [-1,1]){
    if(data.on==='dread')g.box(x+s*.075,y+.08,0,.16,.22,.3,gold,finish,{b:.03,rz:s*-.35});
    else if(data.on==='marauder')g.cyl(x+s*.073,y+.08,0,.059,.063,.42,steel,finish,{rx:Math.PI/2,s:12})
      .ring(x+s*.073,y+.08,-.21,.06,.012,gold,finish,{s:12});
    else g.cyl(x+s*.074,y+.14,0,.009,.061,data.on==='ram'?.36:.25,gold,finish,{rz:-s*.32,s:10});
  }
}
export function element(tag,txt,click){
  const e=document.createElement(tag);e.textContent=txt;
  if(click)e.onclick=click;return e;
}
export function panel(title){
  const d=element('dialog','');d.className='fieldRecord';
  d.setAttribute('aria-label',title);
  const x=element('button','Close',()=>d.close());d.append(x,element('h2',title));
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
}
function allocation(slot){
  if(!slot)return null;
  let price=0;const up={};
  for(const s of SYSTEMS){
    const n=slot[s.id];if(!Number.isInteger(n)||n<0||n>s.ups.length)return null;
    price+=n*(n+1)/2;up[s.id]=n;
  }
  return price<=Progress.points+Progress.spent?up:null;
}
export function service(yard){
  yard.finish();
  const d=panel('Service record'),body=element('article','');
  d.append(body);
  function refresh(){
    yard.ui();save();
    body.replaceChildren(element('p',data.kills.toLocaleString()+' scrapped   /   '+data.scars+' armour repairs   /   One tally per ten kills'));
    const badges=element('div','');
    badges.append(element('button',data.show?'Hide scars':'Show scars',()=>{data.show=!data.show;refresh();}));
    for(const id of data.trophies)if(prizes[id]){
      const b=element('button',prizes[id],()=>{data.on=data.on===id?'':id;refresh();});
      b.setAttribute('aria-pressed',String(id===data.on));badges.append(b);
    }
    body.append(badges,element('p',data.trophies.length?'Select a trophy to mount or remove it.':'Defeat a boarding or dinosaur boss to salvage a trophy.'),element('h3','Saved builds'));
    for(let i=0;i<3;i++){
      const a=allocation(data.slots[i]),row=element('section','');
      row.append(element('span',(i+1)+'   /   '+(a?SYSTEMS.filter(s=>a[s.id]).map(s=>s.n+' '+a[s.id]).join(' · ')||'Bare chassis':'Empty')));
      const use=element('button','Fit',()=>{Object.assign(Progress.up,a);Progress.save();yard.G.sound('partIn');refresh();});
      use.disabled=!a;
      row.append(use,element('button',a?'Replace':'Save',()=>{data.slots[i]={...Progress.up};refresh();}));body.append(row);
    }
  }
  refresh();
}
