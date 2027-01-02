// The Tyrant: a nine metre tyrannosaur. node tyrant.mjs
import {Kit,Loft,Geo,V,HP,lerp,save} from './lib.mjs';
import {FR,FD,ST,GM,RB,PT,STEEL,GLOW,scales,flank,pistonParts,lay,foot} from './common.mjs';
const A=0x54575a,A2=0x46494c,RD=0x7a2c1a,RD2=0x66261a,BN=0x8d8b84,HOT=0xff4208;
const pal=[[A],[A2],[A],[RD],[A2]],palR=[[RD],[RD2],[RD]],palD=[[A2],[A],[A2]];
// whole body, tail to neck, in world space at rest
const B=new Loft('z',[[-9.3,5.35,.07,.08,.08],[-8.2,5.2,.15,.18,.18],[-7,5.06,.23,.27,.29],[-5.7,4.95,.34,.38,.42],[-4.35,4.88,.48,.5,.58],[-3,4.86,.66,.66,.76],[-1.5,4.92,.86,.84,.98],[0,5.0,1.0,1.0,1.06],[1.3,5.06,1.04,1.06,1.2],[2.3,5.2,1.06,1.1,1.28,-.12],[3.05,5.5,.9,.92,1.12,-.38],[3.6,5.95,.66,.68,.78,-.7],[4.05,6.42,.55,.56,.6,-.75],[4.5,6.82,.5,.5,.52,-.5]],2.35);
const JW={body:[0,4.9,0],chest:[0,5.05,1.6],neck1:[0,5.6,3.05],neck2:[0,6.15,3.7],head:[0,6.75,4.35],tail1:[0,4.95,-1.3],tail2:[0,4.9,-2.65],tail3:[0,4.9,-4],tail4:[0,4.95,-5.3],tail5:[0,5.05,-6.6],tail6:[0,5.2,-7.8]};
const PAR={body:'',chest:'body',neck1:'chest',neck2:'neck1',head:'neck2',tail1:'body',tail2:'tail1',tail3:'tail2',tail4:'tail3',tail5:'tail4',tail6:'tail5'};
// station number at a given z
const at=z=>{let a=0,b=B.N;for(let i=0;i<30;i++){const m=(a+b)/2;B.s(m)[0]<z?a=m:b=m;}return(a+b)/2;};
function fin(g,z,h,w,lean=.35){const{p}=B.at(at(z),0,.06);for(const s of[-1,1])g.raw([V(s*.045,p.y-.1,z+w/2),V(s*.045,p.y-.1,z-w/2),V(s*.02,p.y+h,z-w*.5-h*lean),V(s*.03,p.y+h*.62,z+w*.1-h*lean*.5)],[V(s,0,0),V(s,0,0),V(s,0,0),V(s,0,0)],[0,1,2,0,2,3],A2,[.7,.42,0]);
  g.raw([V(.045,p.y-.1,z+w/2),V(-.045,p.y-.1,z+w/2),V(-.03,p.y+h*.62,z+w*.1-h*lean*.5),V(.03,p.y+h*.62,z+w*.1-h*lean*.5),V(.02,p.y+h,z-w*.5-h*lean),V(-.02,p.y+h,z-w*.5-h*lean)],[V(.3,.2,.9),V(-.3,.2,.9),V(-.3,.5,.7),V(.3,.5,.7),V(.3,.8,.2),V(-.3,.8,.2)],[0,1,2,0,2,3,3,2,5,3,5,4],STEEL,ST).raw([V(.045,p.y-.1,z-w/2),V(-.045,p.y-.1,z-w/2),V(-.02,p.y+h,z-w*.5-h*lean),V(.02,p.y+h,z-w*.5-h*lean)],[V(0,.2,-1),V(0,.2,-1),V(0,.2,-1),V(0,.2,-1)],[0,1,2,0,2,3],A2,GM);}
function build(){const P={},J={},K=n=>P[n]=new Kit();for(const n in JW){const p=PAR[n],a=JW[n],b=p?JW[p]:[0,0,0];J[n]=[p,a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  const done=n=>P[n].move(-JW[n][0],-JW[n][1],-JW[n][2]);
  // tail: ribbed core, three rings of scales each, spines, cables
  const Z=[-1.3,-2.65,-4,-5.3,-6.6,-7.8,-9.25];
  for(let i=0;i<6;i++){const g=K('tail'+(i+1)),a=at(Z[i+1]),b=at(Z[i]),d=b-a,s=1-i*.13;g.skin(B,a+d*.02,b+d*.04,.8,FR,FD,{nu:i>4?8:14,nv:16,rib:.1});
    scales(g,B,a+d*.06,b-d*.02,2,[-1.25,1.25],i<3?3:i<5?2:1,i===2||i===4?palR:pal,{h:.03*s,rise:.09*s,t:.06,b:.018*s+.004,seg:.25});
    flank(g,B,a+d*.1,b-d*.05,i<3?2:1,1.42,2.25,palD,{h:.03*s,t:.06,slant:-.2});
    if(i<5){fin(g,lerp(Z[i],Z[i+1],.3),.42*s,.34*s);fin(g,lerp(Z[i],Z[i+1],.78),.36*s,.3*s);}
    for(const q of[-1,1]){const pt=(u,v,h)=>{const r=B.at(u,v*q,h).p;return[r.x,r.y,r.z];};g.tube([pt(a+d*.03,2.5,-.02),pt(a+d*.5,2.62,.05),pt(b-d*.02,2.5,0)],.045*s,0x0b0c0d,RB,{rib:1,s:7});g.tube([pt(a+d*.03,2.85,-.03),pt(a+d*.5,2.9,.02),pt(b-d*.02,2.85,-.02)],.035*s,0x5a2014,[.1,.6,0],{s:6});}
    if(i===5){for(const[z,l,an]of[[-8.1,.75,.2],[-8.5,.9,.1],[-8.9,.8,0]])for(const q of[-1,1])g.horn([[q*.06,5.25,z],[q*l*.5,5.25+an*.5,z-.22],[q*l,5.22+an,z-.75]],.1,0xa9adb0,ST,{f:.9,s:8});g.horn([[0,5.3,-9],[0,5.38,-9.6],[0,5.3,-10.4]],.11,0xa9adb0,ST,{s:8});}
    done('tail'+(i+1));}
  // pelvis and belly
  let g=K('body');g.skin(B,at(-1.5),at(1.75),.8,FR,FD,{nu:22,nv:24,rib:.05});scales(g,B,at(-1.25),at(1.5),4,[-1.05,1.05],4,pal,{h:.07,rise:.11,bolts:.3});
  flank(g,B,at(.55),at(1.55),2,1.12,1.95,pal,{h:.06,slant:-.3});scales(g,B,at(-1.1),at(1.4),4,[Math.PI-.62,Math.PI+.62],1,palD,{h:.02,rise:.05,chev:0,lap:.02});
  for(const z of[-.9,-.25,.4,1.05])fin(g,z,.62-Math.abs(z)*.08,.42);
  g.both(k=>{k.hinge(1.0,4.8,.1,.66,.3);for(let i=0;i<4;i++)k.tube([[.9,4.5-.1*i,1.1+.12*i],[1.05,4.15-.06*i,.8],[.85,3.98-.04*i,.1],[.5,4.1,-.7]],.045,i%2?0x5a2014:0x0b0c0d,RB,{s:6,rib:i%2?0:1});
    k.box(.72,4.02,.25,.3,.26,1.1,0x2a2d30,GM,{b:.05}).cyl(.6,3.92,.9,.16,.16,.5,0x3a3d40,GM,{rx:HP,s:16}).cyl(.6,3.92,1.17,.11,.11,.05,0x8a6420,PT,{rx:HP,s:16});});done('body');
  // chest: open ribs at the side so the machinery shows, heavy shoulders, reactor bay underneath
  g=K('chest');g.skin(B,at(1.55),at(3.2),.74,FR,FD,{nu:12,nv:24,rib:.05});scales(g,B,at(1.52),at(3.1),3,[-1.1,1.1],4,pal,{h:.09,rise:.12,bolts:.3});
  for(let i=0;i<6;i++){const z=1.68+i*.27,u=at(z);for(const q of[-1,1]){const pt=v=>{const r=B.at(u+Math.abs(v-1.15)*.16,v*q,-.02).p;return[r.x,r.y,r.z];};g.tube([1.12,1.45,1.8,2.15,2.45].map(pt),[.06,.075,.075,.065,.04],0x777a7d,ST,{s:8,n:12});}}
  for(const z of[1.8,2.35,2.85])fin(g,z,.55,.4);
  g.both(k=>{k.hinge(.86,4.62,2.95,.27,.3);k.tube([[.7,5.1,1.7],[.95,4.95,2.1],[.9,4.75,2.6],[.8,4.7,2.9]],.06,0x0b0c0d,RB,{rib:1,s:8}).tube([[.66,4.9,1.7],[.88,4.7,2.2],[.7,4.4,2.7]],.045,0x5a2014,RB,{s:7});k.box(.9,6.02,1.98,.5,.16,.7,0x2a2d30,GM,{b:.04}).cyl(.92,6.12,1.98,.2,.24,.14,0x55585b,GM,{s:18});
    k.cyl(.52,4.12,2.55,.13,.13,.7,0x3a3d40,GM,{rx:HP-.3,s:14}).cyl(.52,4.0,2.9,.09,.11,.12,STEEL,ST,{rx:HP-.3,s:14});});
  for(const[r,t,c]of[[.42,.07,0x55585b],[.5,.05,0x8a6420]])g.ring(0,4.5,3.02,r,t,c,GM,{rx:-.72,s:28});for(let i=0;i<8;i++){const a=i*.785+.39;g.box(Math.sin(a)*.54,4.5+Math.cos(a)*.54*Math.cos(.72),3.02-Math.cos(a)*.54*Math.sin(.72)*-1,.12,.14,.18,0x3a3d40,GM,{b:.02,rx:-.72});}done('chest');
  J.core=['chest',0,4.52-5.05,3.0-1.6];g=K('core');g.ball(0,0,0,.31,HOT,GLOW(5),{s:22,t:14});for(const r of[0,1.05,2.1])g.ring(0,0,0,.33,.028,STEEL,ST,{rz:r,rx:.3,s:26});
  J.plC=['chest',0,0,0];g=K('plC');scales(g,B,at(2.05),at(3.62),3,[Math.PI-.95,Math.PI+.95],2,palR,{h:.16,rise:.07,t:.14,bolts:.25,chev:.1,b:.03});g.plate(B,[Math.PI-.14,Math.PI+.14],at(2.0),at(3.66),A2,PT,{h:.3,t:.14,b:.04,bolts:.3});g.move(...JW.chest.map(x=>-x));
  // glowing vents under the spines
  J.ventB=['body',0,0,0];g=K('ventB');for(const z of[-.57,.08,.73])for(const q of[-1,1]){const r=B.at(at(z),q*.16,.15).p;g.box(r.x,r.y,r.z,.16,.05,.3,HOT,GLOW(3.5),{b:.01,rz:-q*.2});}P.ventB.move(...JW.body.map(x=>-x));
  J.ventC=['chest',0,0,0];g=K('ventC');for(const z of[2.08,2.6])for(const q of[-1,1]){const r=B.at(at(z),q*.17,.17).p;g.box(r.x,r.y,r.z,.16,.05,.26,HOT,GLOW(3.5),{b:.01,rz:-q*.2});}P.ventC.move(...JW.chest.map(x=>-x));
  // neck
  for(const[n,z0,z1]of[['neck1',3.0,3.75],['neck2',3.62,4.5]]){g=K(n);const a=at(z0),b=at(z1);g.skin(B,a,b,.72,FR,FD,{nu:14,nv:20,rib:.14});scales(g,B,a+.06,b-.05,2,[-1.3,1.3],3,n==='neck1'?palR:pal,{h:.03,rise:.11,seg:.16});
    for(const q of[-1,1])for(const[v,r,c,rb]of[[1.75,.055,0x0b0c0d,1],[2.1,.045,0x5a2014,0],[2.4,.055,0x0b0c0d,1],[2.75,.045,0x3a3d40,0]]){const pt=(u,h)=>{const s=B.at(u,v*q,h).p;return[s.x,s.y,s.z];};g.tube([pt(a,-.1),pt((a+b)/2,.02),pt(b,-.08)],r,c,RB,{rib:rb,s:7});}fin(g,lerp(z0,z1,.45),.34,.26,.5);done(n);}
  // skull
  const H=new Loft('z',[[-.45,.02,.5,.55,.26],[.1,.06,.8,.78,.3],[.75,.1,.82,.86,.3],[1.35,.06,.6,.74,.28],[2.05,0,.5,.62,.25],[2.7,-.03,.44,.5,.24],[3.05,-.06,.32,.3,.2]],3);
  g=K('head');g.skin(H,0,6,.84,FR,FD,{nu:16,nv:22});
  for(let i=0;i<4;i++){const a=[1.75,2.75,3.75,4.7][i],b=[2.8,3.8,4.75,5.7][i];g.plate(H,[-.42,.42],t=>a+.12*Math.abs(2*t-1),b-.06,i%2?A2:A,PT,{h:[.13,.07],t:.1,b:.025,crown:.04,bolts:.24});}
  g.plate(H,[-.55,.55],.15,t=>1.62+.1*Math.abs(2*t-1),RD,PT,{h:[.12,.1],t:.1,b:.025,crown:.04,bolts:.24});
  for(const q of[-1,1]){const v=(a,b)=>q>0?[a,b]:[-b,-a],f=(x,y)=>t=>q>0?lerp(x,y,t):lerp(y,x,t);
    g.plate(H,v(.52,1.02),f(1.75,1.5),f(3.0,2.75),RD,PT,{h:[.16,.24],t:.2,b:.035,crown:.03,bolts:.2}); // brow
    g.plate(H,v(.62,1.2),f(.25,.15),f(1.66,1.45),A,PT,{h:.1,t:.1,b:.025,bolts:.2});g.plate(H,v(.5,1.05),f(3.05,2.85),f(4.3,4.1),A2,PT,{h:.07,t:.08,b:.02,bolts:.2});g.plate(H,v(.5,1.05),f(4.36,4.2),f(5.55,5.45),A,PT,{h:.07,t:.08,b:.02,bolts:.2});
    g.plate(H,v(1.28,1.72),f(2.9,2.55),5.75,BN,ST,{h:.07,t:.1,b:.03,bolts:.16});g.plate(H,v(1.28,1.72),f(.3,.5),f(1.35,1.2),A2,PT,{h:.09,t:.1,b:.02}); // steel lip, cheek root
    for(let i=0;i<3;i++)g.plate(H,v(1.08+i*.07,1.11+i*.07),3.2+i*.05,4.15,0x0b0c0d,RB,{h:.1,t:.05,b:.005});
    g.cyl(q*.77,.34,.84,.19,.22,.2,0x141618,GM,{rz:HP,s:22}).ring(q*.88,.34,.84,.19,.025,STEEL,ST,{ry:HP,s:24}).hinge(q*.66,-.24,.3,.25,.2).box(q*.2,.18,2.98,.14,.07,.16,0x050506,RB,{b:.02});
    const T=13;for(let i=0;i<T;i++){const k=i/(T-1),z=lerp(1.0,2.86,k),s=H.s(lerp(2.45,5.72,k)),l=[.2,.26,.3,.24,.36,.42,.34,.44,.38,.3,.36,.3,.24][i];const x=q*(s[2]*.93),y=s[1]-s[4]*.72;g.horn([[x,y,z],[x*1.03,y-l*.55,z+.015],[x*.97,y-l,z-.06]],.055+l*.05,0xb9bcb8,[1,.22,0],{s:7,n:5});}
    g.horn([[q*.55,.78,.1],[q*.68,1.02,-.28],[q*.7,1.12,-.85]],.11,0x8f9396,ST,{s:9}).horn([[q*.66,.38,.0],[q*.88,.46,-.3],[q*.95,.46,-.66]],.09,0x8f9396,ST,{s:9});}
  for(const x of[-.2,-.07,.07,.2])g.horn([[x,-.22,2.99],[x,-.4,3.03],[x,-.52,2.97]],.06,0xb9bcb8,[1,.22,0],{s:7,n:5});
  g.ball(0,.06,2.9,.4,A2,PT,{sc:[.9,.9,.72],s:20,t:12}).box(0,.27,3.1,.3,.1,.1,RD,PT,{b:.03,rx:-.5}).box(0,-.2,3.05,.5,.12,.2,BN,ST,{b:.04});for(const q of[-1,1])g.cyl(q*.13,.14,3.16,.055,.065,.06,0x050506,RB,{rx:HP-.3,rz:-q*.4,s:12}).ring(q*.13,.145,3.18,.065,.014,STEEL,ST,{rx:-.3,ry:q*.4,s:14});
  for(let i=0;i<3;i++)g.horn([[0,.9-i*.13,.75+i*.55],[0,1.1-i*.13,.62+i*.55],[0,1.18-i*.15,.34+i*.55]],.09,0x8f9396,ST,{f:.6,s:8});
  J.eye=['head',0,0,0];g=K('eye');for(const q of[-1,1])g.ball(q*.87,.34,.84,.1,0xff2a08,GLOW(9),{sc:[.5,1,1.25],s:14,t:8}).box(q*.8,.34,1.14,.03,.035,.3,0xff2a08,GLOW(4),{b:.006,ry:q*.3});
  J.furn=['head',0,-.1,.2];g=K('furn');g.ball(0,0,-.02,.34,HOT,GLOW(4),{sc:[1.3,.75,.6],s:18,t:10});for(let i=0;i<3;i++)g.ring(0,0,.16+i*.14,.4-i*.04,.035,0x2a2d30,GM,{s:24});for(let i=0;i<4;i++)g.cyl(-.24+i*.16,-.02,.5,.035,.045,.5,0x8a8d90,ST,{rx:HP,s:8});
  // lower jaw
  J.jaw=['head',0,-.3,.3];g=K('jaw');const Q=new Loft('z',[[-.35,-.04,.5,.14,.3],[.2,-.14,.62,.1,.38],[.9,-.2,.49,.07,.42],[1.55,-.17,.4,.07,.37],[2.15,-.13,.34,.07,.33],[2.6,-.06,.24,.06,.24]],3.1);
  g.skin(Q,0,5,.86,FR,FD,{nu:14,nv:20});for(const q of[-1,1]){const v=(a,b)=>q>0?[a,b]:[-b,-a],f=(x,y)=>t=>q>0?lerp(x,y,t):lerp(y,x,t);g.plate(Q,v(1.45,2.3),f(.35,.6),f(2.05,2.25),RD,PT,{h:.07,t:.09,b:.025,bolts:.2,crown:.02});g.plate(Q,v(1.35,2.3),f(2.12,2.35),f(3.5,3.6),A,PT,{h:.06,t:.08,b:.022,bolts:.2});g.plate(Q,v(1.35,2.3),f(3.57,3.68),4.85,BN,ST,{h:.07,t:.1,b:.03,bolts:.16});
    for(let i=0;i<12;i++){const k=i/11,s=Q.s(lerp(1.75,4.75,k)),l=[.16,.2,.25,.2,.28,.3,.26,.34,.26,.3,.24,.3][i],x=q*s[2]*.78,y=s[1]+s[3]*.5;g.horn([[x,y,s[0]],[x*1.02,y+l*.55,s[0]+.01],[x*.96,y+l,s[0]-.05]],.045+l*.05,0xb9bcb8,[1,.22,0],{s:7,n:5});}}
  g.plate(Q,[Math.PI-.7,Math.PI+.7],.6,2.4,A2,PT,{h:.05,t:.07,bolts:.25}).plate(Q,[Math.PI-.7,Math.PI+.7],2.46,4.7,A2,PT,{h:.05,t:.07,bolts:.25});for(const x of[-.13,0,.13])g.horn([[x,-.05,2.5],[x,.1,2.55],[x,.2,2.5]],.05,0xb9bcb8,ST,{s:7,n:5});
  g.ball(0,-.14,2.42,.31,BN,ST,{sc:[1,.72,.8],s:18,t:10});
  g.tube([[-.18,-.08,.3],[-.2,-.06,1.2],[-.1,-.03,2.1]],.05,0x2a2d30,GM,{rib:1}).tube([[.18,-.08,.3],[.2,-.06,1.2],[.1,-.03,2.1]],.05,0x2a2d30,GM,{rib:1});
  // back launchers: six tubes each
  for(const[n,s]of[['L',1],['R',-1]]){J['rk'+n]=['chest',s*.94,1.14,.38];g=K('rk'+n);g.box(s*.12,.36,.05,.66,.5,1.15,A,PT,{b:.06,t:[.86,.94]}).box(s*.12,.64,-.02,.5,.08,.9,RD,PT,{b:.03}).box(s*.12,.36,.64,.6,.44,.06,0x1a1c1e,GM,{b:.02}).box(s*.47,.34,.0,.06,.34,.8,A2,PT,{b:.02}).cyl(0,.05,0,.17,.2,.16,0x3a3d40,GM,{s:18});for(let i=0;i<6;i++){const x=s*.12+(i%3-1)*.185,y=.26+(i/3|0)*.2;g.cyl(x,y,.68,.08,.08,.1,0x55585b,GM,{rx:HP,s:16}).cyl(x,y,.735,.06,.06,.012,0x030303,RB,{rx:HP,s:14}).cyl(x,y,.71,0,.05,.09,RD,PT,{rx:HP,s:12});}for(let i=0;i<4;i++)g.box(s*.12,.24+i*.09,-.56,.46,.035,.06,0x0b0c0d,RB,{b:.005});
    g.tube([[s*.1,.1,-.5],[s*.05,-.08,-.62],[-s*.15,-.12,-.5]],.05,0x0b0c0d,RB,{rib:1,s:7});
    // little arms that are really rotary cannons
    J['ar'+n]=['chest',s*1.06,-.45,1.36];g=K('ar'+n);g.ball(0,0,0,.23,0x2a2d30,GM,{s:18,t:12}).box(s*.05,-.02,.22,.26,.34,.5,RD,PT,{b:.06}).box(s*.05,.17,.24,.18,.05,.4,A,PT,{b:.015}).cyl(s*.05,-.03,.52,.17,.17,.12,0x3a3d40,GM,{rx:HP,s:22}).cyl(s*.05,-.24,.2,.12,.12,.16,0x4a3a1c,GM,{rz:HP,s:18});
    for(const[y,x0]of[[-.05,-.1],[-.05,.2]])g.horn([[x0*s,y-.14,.42],[x0*s*1.2,y-.22,.66],[x0*s*1.1,y-.34,.86]],.05,0xa9adb0,ST,{s:8});
    J['ba'+n]=['ar'+n,s*.05,-.03,.56];g=K('ba'+n);for(let i=0;i<6;i++){const a=i*1.047;g.cyl(Math.cos(a)*.085,Math.sin(a)*.085,.36,.027,.03,.74,0x33363a,GM,{rx:HP,s:10}).cyl(Math.cos(a)*.085,Math.sin(a)*.085,.735,.017,.017,.004,0x030303,RB,{rx:HP,s:8});}for(const z of[.16,.45,.68])g.cyl(0,0,z,.13,.13,.035,0x55585b,GM,{rx:HP,s:22});
    // legs
    const T=new Loft('y',[[-.4,-.0,.42,.6,.6],[.0,0,.56,.88,.82],[.5,.1,.63,1.02,.9],[1.1,.1,.55,.84,.72],[1.75,.03,.38,.46,.44],[2.1,0,.3,.34,.34]].map(q=>[-q[0],...q.slice(1)]),2.5);
    J['th'+n]=['body',s*1.1,-.1,.1,-.6];g=K('th'+n);g.skin(T,0,5,.68,FR,FD,{nu:16,nv:18,rib:.08}).hinge(0,-2.1,0,.42,.68);for(let i=0;i<3;i++)g.tube([[s*.25,-.3,-.35+i*.1],[s*.34,-1,-.42+i*.12],[s*.2,-1.7,-.25+i*.06]],.05,i%2?0x5a2014:0x0b0c0d,RB,{rib:i%2?0:1,s:7});g.rod([0,-.1,0],[0,-2.1,0],.2,.17,0x3a3d40,GM);
    g.plate(T,[-2.4,-.9].map(x=>s<0?x:-x).sort((a,b)=>a-b),1.5,3.8,A2,PT,{h:-.02,t:.08,bolts:.3});
    J['at'+n]=['th'+n,0,0,0];g=K('at'+n);{const v=(a,b)=>s>0?[a,b]:[-b,-a];g.plate(T,v(.25,2.0),.55,t=>2.0+.25*Math.sin(t*3.1),RD,PT,{h:.1,t:.14,b:.035,bolts:.3,crown:.05,seg:.18}).plate(T,v(.3,1.9),t=>2.06+.25*Math.sin(t*3.1),t=>3.1+.2*Math.sin(t*3.1),A,PT,{h:.07,t:.12,b:.03,bolts:.3,crown:.04,seg:.18}).plate(T,v(.35,1.75),t=>3.16+.2*Math.sin(t*3.1),4.2,A2,PT,{h:.07,t:.1,b:.025,bolts:.25}).plate(T,[-.72,.2].map(x=>s>0?x:-x).sort((a,b)=>a-b),.9,3.6,A,PT,{h:.08,t:.12,b:.03,bolts:.3});
      g.plate(T,v(.8,1.5),.95,1.7,A2,PT,{h:.19,t:.1,b:.025,bolts:.16});for(let i=0;i<4;i++)g.plate(T,v(.85+i*.14,.92+i*.14),2.3,2.9,0x0b0c0d,RB,{h:.12,t:.05,b:.006});}
    const S=new Loft('y',[[0,0,.32,.36,.38],[.45,-.04,.44,.42,.62],[1.0,-.02,.37,.37,.5],[1.6,0,.28,.3,.32],[2.1,0,.25,.28,.28]].map(q=>[-q[0],...q.slice(1)]),2.6);
    J['sh'+n]=['th'+n,0,-2.1,0,1.3];g=K('sh'+n);g.skin(S,0,4,.72,FR,FD,{nu:14,nv:16,rib:.06}).hinge(0,-2.1,0,.34,.58).plate(S,[-1.05,1.05],.35,t=>2.1+.3*Math.sin(t*3.1),RD,PT,{h:.08,t:.11,b:.03,bolts:.25,crown:.05}).plate(S,[-.95,.95],t=>2.16+.3*Math.sin(t*3.1),3.6,A,PT,{h:.07,t:.1,b:.025,bolts:.25,crown:.04});
    for(const q of[-1,1])g.plate(S,q>0?[1.15,2.3]:[-2.3,-1.15],.6,1.9,A2,PT,{h:.04,t:.07,b:.02,bolts:.25});g.horn([[0,-.05,.4],[0,.14,.64],[0,.42,.74]],.17,STEEL,ST,{s:9});
    for(let i=0;i<2;i++)g.tube([[s*.2,-.3,-.3],[s*(.3+i*.05),-1,-.36],[s*.2,-1.9,-.16]],.04,i?0x5a2014:0x0b0c0d,RB,{rib:!i,s:7});
    const M=new Loft('y',[[0,0,.27,.28,.3],[.35,0,.33,.31,.36],[.95,0,.31,.29,.32],[1.35,0,.32,.33,.32]].map(q=>[-q[0],...q.slice(1)]),3);
    J['mt'+n]=['sh'+n,0,-2.1,0,-.96];g=K('mt'+n);g.skin(M,0,3,.78,FR,FD,{nu:10,nv:16,rib:.05}).plate(M,[-1.1,1.1],.5,t=>2.5+.3*Math.sin(t*3.1),A,PT,{h:.06,t:.09,b:.025,bolts:.2,crown:.04});for(const q of[-1,1])g.tube([[q*.2,-.15,-.15],[q*.27,-.6,-.2],[q*.2,-1.2,-.1]],.04,0x0b0c0d,RB,{rib:1,s:7});
    J['ft'+n]=['mt'+n,0,-1.35,0,.26];P['ft'+n]=foot([[0,1.3,.2,.62],[s*.56,1.15,.19,.56],[-s*.54,1.1,.19,.56],[Math.PI-s*.3,.6,.14,.42]],{h:.38,r:.4,col:A,col2:RD});}
  lay(J,P,'',pistonParts(),L);return{J,parts:P};}
// pistons between joints: [joint, point, joint, point]
const L=[];for(const[n,s]of[['L',1],['R',-1]])L.push(['head',[s*.6,.02,-.02],'jaw',[s*.57,-.12,.62]],['body',[s*.72,-.55,-.75],'th'+n,[-s*.1,-1.2,-.42]],['th'+n,[-s*.12,-1.0,-.5],'sh'+n,[-s*.05,-.55,-.4]],['sh'+n,[0,-.75,-.42],'mt'+n,[0,-.25,-.3]],['chest',[s*.55,.62,1.1],'neck2',[s*.42,.06,.02]],['body',[s*.62,-.3,-1.05],'tail2',[s*.5,-.08,.35]]);
save('tyrant',build,{links:L,reach:1});
