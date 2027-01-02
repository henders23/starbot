// Puts the story on the screen: a name, and one line at a time. Two looks: a small caption under a fight or the war map,
// and a large one for scenes. Used by js/story/index.js.
//   tell(lines,{film,each,done})   lines come from js/story/script.js as {id,who,text}. A new call replaces what was being said
//   next()  skip to the next line.  stop()  say nothing more
// Recorded voices: if the sound bank has an entry called vo.<line id>, it plays and the words stay up for as long as it lasts.
import {NAMES} from './script.js';
const CSS=`#tell{position:fixed;z-index:6;left:50%;bottom:calc(5vh + 28px);width:max-content;max-width:min(600px,42vw);transform:translate(-50%,6px);opacity:0;pointer-events:none;transition:opacity .22s,transform .22s;text-align:center;color:#f4eee1;
  font:600 clamp(20px,1.75vw,27px)/1.22 Rajdhani,"Arial Black",sans-serif;text-wrap:balance;text-shadow:0 1px 2px #000,0 0 7px #000,0 0 18px #000c}
#tell.cut{transition:none}#tell.on{opacity:1;transform:translate(-50%,0)}#tell b{display:block;margin-bottom:3px;font:600 13px/1.3 "IBM Plex Mono",monospace;color:#ffb05a}#tell.sterling b{color:#cfe6ff}
#tell::before{content:"";position:absolute;inset:-16px -70px -18px;z-index:-1;background:radial-gradient(closest-side,#05080ab8,#05080a70 60%,#05080a00)}
#tell.map{bottom:164px;max-width:min(620px,70vw)}#tell.map.side{left:calc(50% - 205px);bottom:60px;max-width:calc(92vw - 430px)}
#tell.film{bottom:calc(11vh + 34px);max-width:min(23em,84vw);font-size:clamp(28px,3vw,46px);line-height:1.12}#tell.film b{font-size:15px;margin-bottom:7px}
@media(prefers-reduced-motion:reduce){#tell{transition:none}}`;
// how long a line stays up when nobody is reading it aloud: a beat to find it, then about 15 letters a second
export const reading=t=>t.length<3?1.9:Math.max(2.3,1.15+t.length*.066);
export class Teller{
  constructor(G){this.G=G;this.q=null;const s=document.createElement('style');s.textContent=CSS;document.head.append(s);
    const e=this.e=document.createElement('div');e.id='tell';e.setAttribute('role','status');e.append(this.nm=document.createElement('b'),this.tx=document.createElement('span'));document.body.append(e);}
  get on(){return!!this.q;}
  get line(){return this.q&&this.i>=0?this.q[this.i]:null;}
  tell(lines,o={}){if(!lines.length)return;this.voice?.stop(.1);this.q=lines;this.o=o;this.i=-1;this.gap=o.wait||0;this.t=this.d=0;this.e.classList.remove('on','cut');}
  next(){if(!this.q)return;this.t=this.d;this.gap=0;}
  stop(){this.e.classList.toggle("cut",!!this.o?.film);this.voice?.stop(.15);this.voice=null;this.q=null;this.e.classList.remove('on');}
  // seconds into the line, and how long it lasts
  tick(dt){if(!this.q)return;if(this.i>=0&&this.t<this.d){this.t+=dt;if(this.t<this.d)return;this.e.classList.remove('on');this.voice=null;if(this.i<this.q.length-1)this.gap=Math.min(this.gap||.22,.22);else this.gap=.2;return;}
    if((this.gap-=dt)>0)return;if(this.i>=this.q.length-1){const f=this.o.done;this.q=null;f?.();return;}
    const l=this.q[++this.i],o=this.o,e=this.e;this.t=0;this.gap=0;this.d=reading(l.text);const n='vo.'+l.id,B=this.G.snd.bank,v=B.entries[n];if(v){this.voice=B.play(n);const b=v.buffers?.[v.last??0];if(this.voice&&b)this.d=b.duration+.35;}
    this.nm.textContent=NAMES[l.who];this.tx.textContent=l.text;e.className=`${l.who}${o.film?' film':o.map?' map':''}${o.side?' side':''} on`;o.each?.(l,this.i);}
}
