// Green terminal screen, after the "ASCII / CRT terminal" scene in github.com/henders23/animation: VT323 characters on a
// grid, green phosphor, scanlines, glow, afterglow, typed text and a block cursor. This file is only the look; js/orders.js decides what it says.
import font from './vt323.js';
export const GLASS='#010803',LV=[null,'#12803a','#22cc55','#96ffae','#ff4a30'];   // 1 dim, 2 normal, 3 bold, 4 red for urgent
const calm=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
let ready=false;{const f=new FontFace('VT323',Uint8Array.from(atob(font),c=>c.charCodeAt(0)));document.fonts.add(f);f.load().then(()=>{ready=true;},()=>{ready=true;});}
export const wrap=(s,n)=>{const L=[];let a='';for(const q of String(s).split(/\s+/)){const b=a?a+' '+q:q;if(a&&b.length>n){L.push(a);a=q;}else a=b;}if(a)L.push(a);return L;};

export class GreenScreen{
  constructor(cv){this.cv=cv;this.c=cv.getContext('2d');const mk=()=>{const e=document.createElement('canvas');return[e,e.getContext('2d')];};[this.S,this.s]=mk();[this.G,this.g]=mk();this.items=[];this.acc=1;this.left=0;this.t=0;}
  // u is the width of one character in CSS pixels; a character is twice as tall as it is wide
  size(cols,rows,u){const k=u*Math.min(2,devicePixelRatio||1),W=Math.round(cols*k),H=Math.round(rows*k*2);if(W===this.cv.width&&H===this.cv.height&&u===this.u)return;this.k=k;this.u=u;this.cols=cols;this.rows=rows;
    for(const e of[this.cv,this.S]){e.width=W;e.height=H;}this.G.width=Math.ceil(W/5);this.G.height=Math.ceil(H/5);this.cv.style.width=cols*u+'px';this.cv.style.height=rows*u*2+'px';
    const p=document.createElement('canvas'),n=Math.max(3,Math.round(k/3));p.width=1;p.height=n;const q=p.getContext('2d');q.fillStyle='rgba(0,8,3,.42)';q.fillRect(0,n-Math.max(1,n>>1),1,Math.max(1,n>>1));this.scan=this.c.createPattern(p,'repeat');
    const v=this.vig=this.c.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)*.56);v.addColorStop(0,'rgba(0,4,1,0)');v.addColorStop(1,'rgba(0,4,1,.5)');this.s.fillStyle=GLASS;this.s.fillRect(0,0,W,H);this.left=1;}
  // items: {x,y,text,s:size,lv:level,at:when typing starts,cps:seconds per character,inv:inverse video,cur:show a cursor}
  show(items,restart){this.items=items;if(restart)this.t=0;this.left=1;}
  // how long the typing takes
  get end(){return this.items.reduce((m,i)=>Math.max(m,(i.at||0)+(i.cps||0)*i.text.length),0);}
  // repaints at 24 frames a second while something moves, and not at all once the picture has settled
  tick(dt){this.t+=dt;if(!ready||!this.k)return;const typing=!calm?.matches&&this.t<this.end+.5;if(typing||this.live)this.left=Math.max(this.left,.3);if(this.left<=0)return;this.acc+=dt;if(this.acc<1/24)return;this.left-=this.acc;this.acc=0;this.paint();}
  paint(){const{s,c,g,S,G,k,t}=this,W=S.width,H=S.height,still=calm?.matches;
    s.globalAlpha=still||this.left<=0?1:.62;s.fillStyle=GLASS;s.fillRect(0,0,W,H);s.globalAlpha=1;s.textBaseline='alphabetic';
    for(const i of this.items){const z=(i.s||1)*k,n=still||!i.cps?i.text.length:Math.min(i.text.length,Math.floor((t-(i.at||0))/i.cps)+1),x=i.x*k,y=i.y*k*2;if(!still&&t<(i.at||0)||n<=0)continue;const str=i.text.slice(0,n);
      s.font=`${z*2.5}px VT323,monospace`;s.fillStyle=LV[i.lv||2];if(i.inv){s.fillRect(x,y,str.length*z,z*2);s.fillStyle='#010503';}
      for(let j=0;j<n;j++)if(str[j]!==' ')s.fillText(str[j],x+j*z,y+z*1.625);
      if(i.cur&&(n<i.text.length||i.cur===2)&&!still){s.fillStyle=LV[i.lv||2];s.fillRect(x+n*z+z*.12,y+z*.25,z*.9,z*1.6);}}
    c.globalCompositeOperation='copy';c.drawImage(S,0,0);c.globalCompositeOperation='source-over';c.fillStyle=this.scan;c.fillRect(0,0,W,H);
    g.globalCompositeOperation='copy';g.imageSmoothingQuality='high';g.drawImage(S,0,0,G.width,G.height);c.globalCompositeOperation='lighter';c.globalAlpha=.55;c.imageSmoothingQuality='high';c.drawImage(G,0,0,W,H);c.globalAlpha=1;
    c.globalCompositeOperation='source-over';c.fillStyle=this.vig;c.fillRect(0,0,W,H);}
}

// Animated pictures made of characters, 7 wide and 3 high, one per kind of order
export const ICONS={
  go:['\\      \n >     \n/      ','\\ \\    \n > >   \n/ /    ','\\ \\ \\  \n > > > \n/ / /  ','  \\ \\  \n   > > \n  / /  ','    \\  \n     > \n    /  '],
  kill:['   |   \n --+-- \n   |   ','+-   -+\n   +   \n+-   -+',' + | + \n --+-- \n + | + ','+-   -+\n   +   \n+-   -+'],
  hold:['/=====\\\n|     |\n \\___/ ','/=====\\\n|#####|\n \\___/ '],
  defend:['/=====\\\n|  !  |\n \\___/ ','/=====\\\n|     |\n \\___/ '],
  break:['+-----+\n|#####|\n+-----+','+--/--+\n|##\\##|\n+--/--+','+-  --+\n|#  ##|\n+--  -+','+-   -+\n #   # \n+-   -+'],
  grab:['   |   \n   V   \n[_____]','       \n   |   \n[__V__]'],
  escape:['[  |   \n[  >   \n[  |   ','[   |  \n[  ->  \n[   |  ','[    | \n[  --> \n[    | ','[     |\n[  --->\n[     |'],
  time:[' .---. \n(  |  )\n \'---\' ',' .---. \n(  /  )\n \'---\' ',' .---. \n(  -  )\n \'---\' ',' .---. \n(  \\  )\n \'---\' '],
  warn:['   ^   \n  /!\\  \n /___\\ ','   ^   \n  / \\  \n /___\\ '],
  done:['     / \n\\   /  \n \\_/   ']};
