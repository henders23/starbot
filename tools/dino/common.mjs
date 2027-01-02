// Shapes the dinosaurs share.
import {Kit,Loft,Geo,V,HP,lerp,rr} from './lib.mjs';
export const FR=0x1c1e20,FD=[.75,.5,0],ST=[1,.24,0],GM=[.9,.4,0],RB=[.05,.75,0],PT=[.35,.5,0],STEEL=0x8f9396,GLOW=k=>[0,.5,k];
// rows of overlapping scales, like a lizard's back. u runs forward, so the raised rear edge covers the scale behind
export function scales(g,L,u0,u1,rows,v,cols,pal,o={}){for(let r=0;r<rows;r++){const a=lerp(u0,u1,r/rows),b=lerp(u0,u1,(r+1)/rows),d=(b-a);for(let c=0;c<cols;c++){const w=(v[1]-v[0])/cols,p=v[0]+c*w,q=p+w,mid=(c+.5-cols/2)/(cols/2||1),ch=o.chev??.22,lo=t=>a-d*(o.lap??.12)-d*ch*(1-Math.abs(lerp(p,q,t))/Math.max(.01,Math.max(Math.abs(v[0]),Math.abs(v[1]))));
    const k=pal[(r*7+c*3)%pal.length],gap=w*.035;g.plate(L,[p+gap,q-gap],lo,t=>b-d*.02,k[0],k[1]||PT,{h:[(o.h??.05)+(o.rise??.07),(o.h??.05)],t:o.t??.07,b:o.b??.02,crown:o.crown??.02,bolts:o.bolts&&(r+c)%2===0?o.bolts:0,seg:o.seg});}}}
// flank panels with a mix of plain armour, vents and hatches
export function flank(g,L,u0,u1,n,v0,v1,pal,o={}){for(let i=0;i<n;i++){const a=lerp(u0,u1,i/n),b=lerp(u0,u1,(i+1)/n),d=b-a,k=pal[i%pal.length],sl=o.slant??.25;for(const s of[1,-1]){const v=s>0?[v0,v1]:[-v1,-v0],U=x=>t=>x+(s>0?t:1-t)*sl*d;
    g.plate(L,v,U(a+d*.03),U(b-d*.04),k[0],k[1]||PT,{h:o.h??.06,t:o.t??.08,b:o.b??.022,bolts:.3,crown:.015});
    if(!Geo.lod){const vm=x=>s*lerp(v0,v1,x),um=x=>lerp(a,b,x)+sl*d*.5;if(i%3===1)for(let j=0;j<5;j++){const y=.2+j*.13;g.plate(L,s>0?[vm(y),vm(y+.07)]:[vm(y+.07),vm(y)],um(.2),um(.72),0x0c0d0e,[.5,.7,0],{h:(o.h??.06)+.012,t:.03,b:.006});}
      else if(i%3===2)g.plate(L,s>0?[vm(.2),vm(.62)]:[vm(.62),vm(.2)],um(.22),um(.78),(pal[(i+1)%pal.length])[0],PT,{h:(o.h??.06)+.03,t:.04,b:.012,bolts:.18});}}}}
// shared piston halves: a barrel and a bright rod, 1 m each along -Y, scaled and aimed in the game
export function pistonParts(){const c=new Kit(),r=new Kit();c.cyl(0,-.33,0,.1,.1,.62,0x17191b,[.8,.42,0],{s:16}).cyl(0,-.63,0,.125,.125,.07,0x55585b,GM,{s:16}).cyl(0,-.05,0,.125,.125,.09,0x55585b,GM,{s:16}).cyl(0,0,0,.09,.09,.24,0x3a3d40,GM,{rz:HP,s:14}).ring(0,-.2,0,.1,.014,0x8a6420,PT,{rx:HP,s:16});
  c.tube([[.1,-.1,0],[.17,-.25,.02],[.16,-.5,.02],[.1,-.6,0]],.024,0x0b0c0d,RB,{s:6,n:8});r.cyl(0,-.4,0,.058,.058,.8,0xc4c8cc,[1,.14,0],{s:14}).cyl(0,0,0,.085,.085,.22,0x3a3d40,GM,{rz:HP,s:14}).cyl(0,-.06,0,.085,.07,.08,0x55585b,GM,{s:14});return[c,r];}
export const lay=(J,parts,name,at,links)=>{const[c,r]=at;for(const[i,[ja,a,jb,b,s]]of links.entries()){parts['pc'+i]=c;parts['pr'+i]=r;J['pc'+i]=[ja,...a];J['pr'+i]=[jb,...b];}};
// toes ending in curved claws. L: list of [angle, length, radius]
export function foot(toes,o){const g=new Kit(),h=o.h;g.ball(0,-h*.35,.02,o.r,FR,FD,{sc:[1,.72,1.1],s:20,t:12}).hinge(0,0,0,o.r*.62,o.r*1.5);
  for(const[a,l,r,c]of toes){const s=Math.sin(a),k=Math.cos(a),P=(d,y,x=0)=>[s*d+k*x,y,k*d-s*x];g.rod(P(o.r*.3,-h*.4),P(l*.5,-h*.42),r*1.05,r*.95,0x2a2d30,GM).rod(P(l*.5,-h*.42),P(l*.92,-h*.62),r*.9,r*.72,0x2a2d30,GM);for(const d of[.5,.92])g.rod(P(l*d,-h*(d<.6?.42:.62),-r*1.15),P(l*d,-h*(d<.6?.42:.62),r*1.15),r*.8,r*.8,0x55585b,GM);
    g.tube([P(o.r*.5,-h*.05),P(l*.3,-h*.02),P(l*.5,-h*.08)],[r*1.05,r*1.2,r*.9],o.col,PT,{s:8,n:4}).tube([P(l*.58,-h*.1),P(l*.75,-h*.16),P(l*.9,-h*.36)],[r*1.0,r*1.08,r*.8],o.col2??o.col,PT,{s:8,n:4});
    for(const d of[.28,.7])g.rod(P(l*d-r*.8,-h*.93),P(l*d+r*.9,-h*.93),r*.8,r*.8,0x101112,RB,{s:10});
    g.horn([P(l*.92,-h*.5),P(l*.92+c*.45,-h*.38),P(l*.92+c*.85,-h*.66),P(l*.92+c,-h*.98)],r*.82,0xa9adb0,ST,{f:.8,s:10,n:9});
    if(!Geo.lod)g.tube([P(0,h*.12,r*.9),P(l*.28,h*.1,r*1.1),P(l*.5,-h*.1,r*1.0)],r*.14,0x0b0c0d,RB,{s:5,n:8}).tube([P(0,h*.12,-r*.9),P(l*.28,h*.1,-r*1.1),P(l*.5,-h*.1,-r*1.0)],r*.14,0x0b0c0d,RB,{s:5,n:8});}
  return g;}
