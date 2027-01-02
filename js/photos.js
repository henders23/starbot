// War photos: the game keeps an eye out for its best moments and shows the top three on the results screen.
// G.photos.want(score, caption, delay) asks for one from anywhere; the picture is a small copy of the finished frame, without the display on top.
import {report,Highlights} from './debrief.js';
const W=640,H=360,KEEP=7,$=i=>document.getElementById(i);
const CSS=`#over nav{display:flex;flex-wrap:wrap;justify-content:center;width:auto!important;max-width:1000px}#over nav button{min-width:210px}body:has(#over:not([hidden])) #hud{opacity:0}#over h2{font-size:clamp(40px,5.4vw,66px)}
#shots{display:flex;gap:22px;justify-content:center;margin:0}#shots[hidden]{display:none}
#shots figure{margin:0;width:min(25vw,330px);background:#e9e4d6;padding:9px 9px 0;color:#1a1d1e;box-shadow:0 14px 34px #000b;animation:pin .45s backwards cubic-bezier(.2,1.5,.5,1)}
#shots figure:nth-child(1){rotate:-2.4deg}#shots figure:nth-child(2){rotate:1.1deg;animation-delay:.16s}#shots figure:nth-child(3){rotate:-.8deg;animation-delay:.32s}@keyframes pin{0%{opacity:0;transform:translateY(-50px) scale(1.35)}}
#shots canvas{filter:brightness(1.35) saturate(1.15);display:block;width:100%;aspect-ratio:16/9}#shots figcaption{display:flex;justify-content:space-between;gap:10px;font:700 18px/1.1 Rajdhani,"Arial Black",sans-serif;padding:8px 2px 10px}#shots figcaption span{font:500 13px/1.4 "IBM Plex Mono",monospace;color:#55595a}
@media(max-height:760px){#shots figure{width:min(21vw,250px)}#shots figcaption{font-size:16px}}@media(max-height:600px){#shots{display:none}}@media(prefers-reduced-motion:reduce){#shots figure{animation:none}}`;
export class Photos{
  constructor(G){this.G=G;this.reel=new Highlights();
    const b=document.createElement('button');b.textContent='After action';b.id='report';b.className='thin';
    b.onclick=()=>report(G,this.reel,this.selected);$('bHome').before(b);
    this.a=[];this.w=null;this.t=0;const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const d=document.createElement('div');d.id='shots';d.hidden=true;$('overT').after(d);}
  resetClip(){this.reel.clear();}
  clear(){this.resetClip();this.selected=[];this.a=[];this.w=null;this.t=0;}
  want(score,cap,delay=.1){const G=this.G;if(G.state!=='play'&&G.state!=='won')return;if(this.w&&this.w.score>=score)return;if(performance.now()<this.t&&!(score>this.sc+2))return;
    if(this.a.length>=KEEP&&score<=Math.min(...this.a.map(q=>q.score)))return;this.w={score,cap,at:performance.now()+delay*1000,s:G.stats.t};}
  // straight after the frame is drawn, while it can still be copied
  frame(){const q=this.w,ready=q&&performance.now()>=q.at;
    this.reel.sample(this.G,ready?q:null);
    if(!ready)return;this.w=null;this.t=performance.now()+3000;this.sc=q.score;const c=document.createElement('canvas');c.width=W;c.height=H;const v=$('view'),x=c.getContext('2d'),k=Math.min(v.width/W,v.height/H),w=W*k,h=H*k;
    x.drawImage(v,(v.width-w)/2,(v.height-h)/2,w,h,0,0,W,H);this.a.push({...q,c});if(this.a.length>KEEP)this.a.splice(this.a.indexOf(this.a.reduce((a,b)=>b.score<a.score?b:a)),1);}
  // the three best, no two with the same caption while there is a choice, in the order they happened
  show(){const d=$('shots'),L=[...this.a].sort((a,b)=>b.score-a.score),P=[];for(const q of L)if(P.length<3&&!P.some(o=>o.cap===q.cap))P.push(q);for(const q of L)if(P.length<3&&!P.includes(q))P.push(q);P.sort((a,b)=>a.s-b.s);this.selected=P;
    d.hidden=!P.length;d.replaceChildren(...P.map(q=>{const f=document.createElement('figure'),c=document.createElement('figcaption'),t=document.createElement('span');c.append(q.cap,t);t.textContent=`${Math.floor(q.s/60)}:${String(Math.floor(q.s%60)).padStart(2,'0')}`;q.c.setAttribute('role','img');q.c.setAttribute('aria-label',q.cap);f.append(q.c,c);return f;}));}
}
