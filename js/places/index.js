// The new places, how each one is lit, and the walkthrough that lets you visit and wreck them.
// PLACE_MODES plugs into main.js: a mode has level(world), script(game) and an opening line.
import {scan} from './parts.js';
import {U} from '../gfx.js';
import {rnd,pick} from '../util.js';
import {ROOMS} from './rooms.js';
import {alone} from './join.js';
import {PLANETS} from './planets.js';
import {remix} from './remix.js';
export const PLACES=[...Object.entries(ROOMS).map(([id,r])=>({id,name:r.name,what:r.what,level:w=>alone(w,id)})),...Object.entries(PLANETS).map(([id,p])=>({id,name:p.name,what:p.what,level:p.level}))];
let at=0;export const visit=(G,i)=>{at=(i+PLACES.length)%PLACES.length;G.begin('tour');};

// ---- light and sky: w.look={amb,fog,sun:[x,y,z],sunC,sunI,sky:false}. A level without one gets the ship's own light ----
const BASE={amb:U.uAmb.value.clone(),fog:U.uFog.value.clone()};
export function look(G,w){const l=w.look,s=G.sun,c=s.shadow.camera,k=l?24:14;U.uAmb.value.copy(l?.amb||BASE.amb);U.uFog.value.copy(l?.fog||BASE.fog);s.color.set(l?.sunC??0xffffff);s.intensity=l?.sunI??.0001;G.skyG.visible=!l;U.uDay.value=l?.day||0;
  if(c.right!==k){Object.assign(c,{left:-k,right:k,top:k,bottom:-k,far:l?60:34});c.updateProjectionMatrix();}if(l)w.floors=[];}

// ---- the walkthrough: every gun, endless ammo, nothing can kill you. N and B change place, T sends robots, V puts it all back ----
const tour={say:'',level:w=>PLACES[at].level(w),
  script(G){G.hurtA=0;const W=G.world,P=PLACES[at],S={n:0},spots=()=>Object.values(W.dropsBy||{})[0]||[[0,0]];
    const wave=()=>{const p=G.player,L=spots().filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>6),K=['trooper','hunter','trooper','reaper','trooper','crusher','trooper','grinder'];S.n++;for(let i=0;i<8&&G.enemies.length<20;i++){const[x,z]=pick(L.length?L:spots());G.spawn(S.n%3===0&&i===0?'heavy':K[i],x+rnd(-1.5,1.5),z+rnd(-1.5,1.5),{drop:9+rnd(4)}).alert?.();}G.say('Robots inbound');};
    return{S,wave,start(){const p=G.player;p.own.fill(true);p.mod.inf=p.mod.god=true;p.mod.armor=.3;p.ammo.forEach((a,i)=>a.m=p.magOf(i));p.swap(2);G.orders.give({icon:'break',head:`Place ${at+1} of ${PLACES.length}`,text:P.name,sub:P.what});bar(G);},
      update(dt){const p=G.player;if(p.hp<p.max)p.hp=Math.min(p.max,p.hp+dt*15);if(p.nades<3)p.nades=3;}};}};
export const PLACE_MODES={tour,remix:remix()};

const DO={KeyN:['Next place',G=>visit(G,at+1)],KeyB:['Previous',G=>visit(G,at-1)],KeyT:['Send robots',G=>G.mission.wave()],KeyV:['Rebuild',G=>visit(G,at)]};
let el=null;
function bar(G){if(el)return;el=document.createElement('div');el.id='tour';for(const k in DO){const b=document.createElement('button'),q=document.createElement('kbd');q.textContent=k[3];b.append(q,DO[k][0]);b.addEventListener('click',()=>DO[k][1](G));el.append(b);}document.getElementById('hud').append(el);
  const st=document.createElement('style');st.textContent='#tour{position:absolute;right:14px;top:76px;display:none;flex-direction:column;align-items:flex-end;gap:5px;pointer-events:auto}#tour button{all:unset;cursor:pointer;font:600 14px/.9 Rajdhani,sans-serif;color:#e8e4da;background:rgba(10,12,13,.62);padding:9px 11px;border-radius:3px;white-space:nowrap}#tour kbd{font:inherit;color:#ffb347;margin-right:7px}#tour button:focus-visible{outline:2px solid #ffb347}body.touch #tour{top:110px}body.touch #tour kbd{display:none}';document.head.append(st);setTimeout(()=>['sand','snow','rock','ice'].forEach(k=>scan(k,!G.g.q.detail)),1500);
  const f=()=>{el.style.display=G.mode==='tour'&&G.state==='play'?'flex':'none';requestAnimationFrame(f);};f();}
// title screen buttons and keys
export function menu(G){const a=document.getElementById('bRng');if(!a)return;const st=document.createElement('style');st.textContent='@media(max-height:820px){#menu nav button small{display:none}}@media(max-height:520px){#menu nav{display:grid;grid-template-columns:1fr 1fr;max-width:620px;width:100%}}';document.head.append(st);setTimeout(()=>['sand','snow','rock','ice'].forEach(k=>scan(k,!G.g.q.detail)),1500);for(const[t,s,f]of[['Remixed mission','Three rooms, a new layout each time',()=>G.begin('remix')],['Walk the new places','Visit all nine and wreck them',()=>visit(G,0)]]){const b=document.createElement('button'),m=document.createElement('small');b.textContent=t;m.textContent=s;b.append(m);b.addEventListener('click',f);a.after(b);}
  addEventListener('keydown',e=>{if(G.mode==='tour'&&G.state==='play'&&DO[e.code]&&!e.repeat&&!e.ctrlKey&&!e.metaKey){e.preventDefault();DO[e.code][1](G);}});}
