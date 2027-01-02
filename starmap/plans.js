// Small looping deck plans that show how each mission type plays. t runs 0 to 1, in four beats.
const C={line:'#8fa3a8',dim:'#31444a',floor:'#17262b',me:'#6fe3ff',bad:'#ff5226',hot:'#ffb02e',bone:'#efe9dc'};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,R=i=>{const x=Math.sin(i*127.1+3.7)*43758.5;return x-Math.floor(x);};
let g;
const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
const ring=(x,y,r,c,w=1.5,a=0,b=6.283)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke();};
const ln=(x,y,X,Y,c,w=1.5)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();};
const poly=(p,f,s,w=2)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(f){g.fillStyle=f;g.fill();}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke();}};
const boom=(x,y,k,r)=>{if(k<=0||k>=1)return;g.globalAlpha=1-k;dot(x,y,r*Math.sqrt(k),C.hot);dot(x,y,r*.55*Math.sqrt(k),'#fff3d0');g.globalAlpha=1;};
const me=(x,y,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.shadowColor=C.me;g.shadowBlur=10;poly([[8,0],[-5,-5.5],[-2.5,0],[-5,5.5]],C.me);g.restore();};
const path=(P,k)=>{let L=0;const D=P.slice(1).map((p,i)=>{const d=Math.hypot(p[0]-P[i][0],p[1]-P[i][1]);L+=d;return d;});let s=k*L;for(let i=0;i<D.length;i++){if(s<=D[i]||i===D.length-1){const q=D[i]?cl(s/D[i]):0;return[mix(P[i][0],P[i+1][0],q),mix(P[i][1],P[i+1][1],q),Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0])];}s-=D[i];}};
const HULL=[[22,70],[44,46],[262,40],[318,70],[338,95],[318,120],[262,150],[44,144],[22,120]];
const rooms=(f=C.floor)=>{for(const[x,w]of[[48,78],[136,82],[228,72]]){g.fillStyle=f;g.fillRect(x,56,w,78);g.strokeStyle=C.line;g.lineWidth=1.5;g.strokeRect(x,56,w,78);}for(const x of[126,218]){g.fillStyle=f;g.fillRect(x-1,87,12,16);}};
const stars=(off=0)=>{for(let i=0;i<46;i++){const x=(R(i)*380-off*(.3+R(i+90))*400)%380;g.fillStyle=i%5?'#3d535a':'#9fb4b9';g.fillRect((x+380)%380-10,R(i+50)*190,1.6,1.6);}};
const tag=(s,x,y,c=C.bone,a='left')=>{g.fillStyle=c;g.font='700 16px Rajdhani,sans-serif';g.textAlign=a;g.fillText(s,x,y);};
const P={
  range(t){
    for(let i=0;i<10;i++){
      const x=30+i*33;g.fillStyle=C.dim;g.fillRect(x-11,147,23,15);
      if(i===Math.floor(t*10))g.fillStyle=C.hot;else g.fillStyle=C.bone;
      g.fillRect(x-6,152,12,4);
    }
    const x=30+Math.floor(t*10)*33;
    me(x,125,-1.57);
    for(let i=0;i<10;i++){
      const a=30+i*33,y=48+14*Math.sin(6.28*t+i*.7);
      ring(a,y,10,C.bad);dot(a,y,3,C.bad);
      if(x===a){const k=t*10%1;ln(x,118,x,mix(118,y,Math.min(1,k*2)),C.hot,2);boom(a,y,seg(k,.45,1),17);}
    }
  },
  airraid(t){
    for(let i=0;i<16;i++)ln(0,134+i*4,360,136+i*4,i%3?C.floor:C.dim);
    for(let i=0;i<4;i++){
      const k=(t+i*.25)%1,x=k*440-40,y=64+Math.sin(i*2+k*5)*30;
      poly([[x-18,y-9],[x+15,y],[x-18,y+9],[x-8,y]],C.bad);
      if(k>.37&&k<.62){ln(180,133,x,y,C.hot,2);boom(x,y,seg(k,.48,.62),24);}
    }
    me(180,134,-1.57);ring(180,135,26,C.me,1.5,Math.PI,2*Math.PI);
  },
  tour(t){
    stars(t);
    for(let i=0;i<9;i++){
      const a=i*.698,x=180+122*Math.sin(a),y=95-68*Math.cos(a);
      ln(180,95,x,y,C.dim);ring(x,y,12,C.line);dot(x,y,7,i<t*9?C.hot:C.floor);
    }
    me(180+122*Math.sin(t*6.283),95-68*Math.cos(t*6.283),t*6.283);
  },
  dinos(t){
    ring(180,95,84,C.dim,4);ring(180,95,76,C.line);
    const x=180+Math.sin(t*6.28)*38,y=95+Math.cos(t*6.28)*38;
    for(let i=0;i<7;i++){
      const a=i*.897+t*6.28,r=44+Math.sin(t*12.56+i)*16;
      const X=180+r*Math.sin(a),Y=95+r*Math.cos(a);
      ln(X,Y,X+(X-x)*.26,Y+(Y-y)*.26,C.bad,2);dot(X,Y,i?4:9,C.bad);
      if(Math.floor(t*7)===i)ln(x,y,X,Y,C.hot);
    }
    me(x,y,-t*6.28);
  },
  stand(t){const gr=g.createLinearGradient(0,0,0,190);gr.addColorStop(0,'#2a1c18');gr.addColorStop(1,'#17110f');g.fillStyle=gr;g.fillRect(0,0,360,190);const r=t<.5?62:t<.74?40:22,cx=180,cy=98;let n=0;
    for(const[q,a,b]of[[62,0,.5],[40,.5,.74],[22,.74,1.1]]){g.globalAlpha=t<a?.35:t>b?.15:1;for(let i=0;i<16;i++){const w=i*.3927;if(i%5!==2)ring(cx,cy,q,t>b?C.dim:C.bone,4,w,w+.3);}g.globalAlpha=1;}
    for(let i=0;i<120;i++){const a=R(i)*6.283,s=R(i+200)*.9,k=seg(t,s,s+.22),d=mix(210,r+6,k),die=s+.1+R(i+90)*.12,x=cx+Math.cos(a)*d*1.2,y=cy+Math.sin(a)*d;if(t<s)continue;if(t<die)dot(x,y,3.2,C.bad);else{n++;boom(x,y,(t-die)*13,12);}if(t>die-.02&&t<die)ln(cx,cy,x,y,C.me,1.5);}
    const up=seg(t,.72,.92);if(up<1){const y=70-up*120;poly([[cx-44,y],[cx-28,y-7],[cx-28,y+7]].map(([a,b])=>[a+up*30,b]),C.hot);}const w=t*9;me(cx+Math.cos(w)*r*.45,cy+Math.sin(w)*r*.4,w*1.7);tag(String(Math.round(n*3.2)),348,30,C.hot,'right');},
  ram(t){const go=Math.pow(seg(t,.42,.9),2),hit=t>.9;stars(go*1.4);const sx=go*92,S=.52,bx=312;
    if(!hit||t<.92){for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;ln(bx,92,bx+Math.cos(a)*40,92+Math.sin(a)*40,C.line,7);dot(bx+Math.cos(a)*40,92+Math.sin(a)*40,7,C.bad);}ring(bx,92,27,C.line,5);dot(bx,92,11,C.bad);}
    if(!hit||t<.915){g.save();g.translate(6+sx,45);g.scale(S,S);if(t>.42){g.globalAlpha=.9;const f=36+Math.sin(t*300)*9;poly([[20,80],[20,112],[20-f*(.5+go),96]],C.hot);g.globalAlpha=1;}poly(HULL,'#1b2b31',C.line,3);rooms();dot(262,95,7,t<.4?C.hot:t<.56?C.me:C.bad);boom(262,95,seg(t,.54,.64),34);g.restore();}
    const P0=[[54,95],[150,95],[254,95]],P1=[[254,95],[190,95],[190,38]];let m;if(t<.34)m=path(P0,seg(t,.04,.34));else if(t<.62)m=[254,95,0];else if(t<.76)m=path(P1,seg(t,.62,.76));const k=seg(t,.76,.9);if(m)me(6+sx+m[0]*S,45+m[1]*S,m[2]);else me(6+Math.pow(seg(.76,.42,.9),2)*92+190*S-k*16,45+38*S-k*34,-1.9+k*2.2);
    for(let i=0;i<7;i++){const X=92+i*25,d=.07+i*.036;if(t<d)dot(6+X*S,45+(95+(i%3-1)*18)*S,3,C.bad);else if(t<.42)boom(6+X*S,45+(95+(i%3-1)*18)*S,(t-d)*12,10);}
    if(t>.44&&t<.9)tag(`${Math.ceil((.9-t)*100)} s`,348,24,C.hot,'right');
    for(let i=0;i<16;i++)boom(bx-52+R(i)*96,92+(R(i+20)-.5)*92,seg(t,.895+R(i+40)*.05,1),46);if(hit)ring(bx-10,92,seg(t,.9,1)*190,C.hot,3);},
  drop(t){const gr=g.createLinearGradient(0,0,0,190);gr.addColorStop(0,'#0d1c28');gr.addColorStop(1,'#3a2a20');g.fillStyle=gr;g.fillRect(0,0,360,190);for(let i=0;i<4;i++){const x=30+i*62,y=18+R(i)*26;poly([[x-20,y],[x+16,y-5],[x+24,y],[x+16,y+5]],C.line);}
    g.fillStyle='#1a1512';g.beginPath();g.moveTo(0,190);g.lineTo(0,160);g.lineTo(150,158);g.lineTo(212,120);g.lineTo(330,118);g.lineTo(360,150);g.lineTo(360,190);g.fill();const tu=seg(t,.74,.84),a=-2.3+tu*.75;g.save();g.translate(270,116);g.rotate(a);g.fillStyle='#5a4a40';g.fillRect(0,-11,92,22);g.fillStyle=C.line;g.fillRect(80,-14,14,28);g.restore();dot(270,118,22,'#3a302a');ring(270,118,22,C.line,2);
    const mx=270+Math.cos(a)*96,my=116+Math.sin(a)*96;for(const s of[.1,.32,.52])if(t>s&&t<s+.035)ln(mx,my,mx+Math.cos(a)*200,my+Math.sin(a)*200,C.hot,7);if(t>.86&&t<.9)ln(mx,my,mx+Math.cos(a)*200,my+Math.sin(a)*200,C.me,9);
    for(let i=0;i<14;i++)boom(20+R(i)*200,20+R(i+8)*100,(t*2.4+R(i+4))%1*1.4,13);const[x,y,b]=t<.26?[70+t*70,-10+seg(t,0,.26)*166,1.3]:path([[88,156],[150,154],[212,118],[250,112],[270,98]],seg(t,.32,.72));if(t<.26)for(let i=1;i<5;i++)dot(x-i*2,y-i*9,4-i*.7,C.hot);for(let i=0;i<7;i++){const X=124+i*20,d=.34+i*.045,Y=i<4?152-i*6:126-i*2;if(t<d)dot(X,Y,3.6,C.bad);else boom(X,Y,(t-d)*13,13);}
    const f=seg(t,.9,1);poly([[120,24],[186,14],[206,24],[186,34]].map(([p,q])=>[p-f*20,q+f*f*130]),C.bad);if(t>.9)boom(160,24+f*f*130,f*.8,50);me(x,y,b);},
  capture(t){stars();const own=seg(t,.84,.92);poly(HULL,own?`rgba(111,227,255,${own*.28})`:'#0e1a1e',own?C.me:C.line);rooms();
    const[x,y,a]=path([[8,95],[70,95],[92,80],[108,108],[128,95],[150,95],[178,76],[196,112],[220,95],[244,95],[262,84]],t<.18?seg(t,0,.18)*.22:t<.58?mix(.22,.86,seg(t,.18,.58)):mix(.86,1,seg(t,.58,.66)));
    for(let i=0;i<15;i++){const r=i%3,X=[62,150,238][r]+R(i)*50,Y=64+R(i+30)*62,die=[.2,.38,.56][r]+R(i+9)*.12;if(t<die)dot(X+Math.sin(t*50+i)*2,Y,3.4,C.bad);else boom(X,Y,(t-die)*16,13);if(t>die-.03&&t<die)ln(x,y,X,Y,C.me,1);}
    if(t>.5){const hp=1-seg(t,.62,.82);if(hp>0){dot(282,95,10,C.bad);ring(282,95,15,C.bone,3,-1.57,-1.57+6.283*hp);if((t*60|0)%3)ln(x,y,282+Math.sin(t*90)*6,95,C.me,1.5);}else boom(282,95,seg(t,.82,.92),46);}
    me(x,y,t>.6?0:a);if(own)tag('Yours',180,174,C.me,'center');},
  defend(t){g.fillStyle=C.floor;const arms=[[0,82,120,26],[240,82,120,26],[167,0,26,50],[167,140,26,50]];for(const q of arms)g.fillRect(...q);g.fillRect(118,48,124,94);g.strokeStyle=C.line;g.lineWidth=1.5;g.strokeRect(118,48,124,94);for(const q of arms){g.fillRect(q[0]?q[0]===240?237:q[0]+1:114,q[1]?q[1]===140?137:q[1]+1:46,q[0]===167?24:8,q[0]===167?8:24);}
    const br=seg(t,.5,.53);if(br){g.fillStyle=C.floor;g.beginPath();g.moveTo(237,126);g.lineTo(330,176);g.lineTo(306,190);g.lineTo(222,139);g.fill();boom(238,134,seg(t,.5,.58),40);}
    dot(180,95,8,C.me);ring(180,95,13,C.me,1.5);
    const T=[[132,95,.04],[228,95,.09],[180,60,.14],[180,130,.19],[214,122,.6]],E=[];
    const from=[[[0,95],[170,95]],[[360,95],[190,95]],[[180,0],[180,84]],[[180,190],[180,106]],[[324,184],[236,133],[190,102]]];
    for(let i=0;i<46;i++){const l=i%5,s=.26+i*.0145+(l===4?.0:0);if(l===4&&s<.52)continue;const k=(t-s)*(4.2),[x,y]=path(from[l],cl(k)),die=.62+R(i)*.3;if(k<0)continue;if(k<die){dot(x,y+Math.sin(i)*5,3.4,C.bad);E.push([x,y]);}else boom(...path(from[l],die).slice(0,2),(k-die)*4,11);}
    if(t>.76){const k=seg(t,.76,.9),hp=1-seg(t,.84,.95),[x,y]=path(from[1],k*.62);if(hp>0){dot(x,y,10,C.bad);ring(x,y,15,C.bone,3,-1.57,-1.57+6.283*hp);E.push([x,y]);}else boom(x,y,seg(t,.95,1),44);}
    const a=t*9,mx=180+Math.cos(a)*30,my=95+Math.sin(a*1.3)*24;const near=(x,y,r)=>E.reduce((b,e)=>{const d=Math.hypot(e[0]-x,e[1]-y);return d<(b?b[2]:r)?[...e,d]:b;},null);
    for(const[x,y,s]of T){const k=seg(t,s,s+.05);if(!k)continue;g.save();g.translate(x,y-(1-k)*20);g.globalAlpha=k;poly([[-7,-7],[7,-7],[7,7],[-7,7]],'#22363c',C.hot,2);dot(0,0,3,C.hot);g.restore();const e=near(x,y,64);if(e&&(t*120+x|0)%3)ln(x,y,e[0],e[1],C.hot,1.5);}
    const e=near(mx,my,90);if(e&&(t*100|0)%2)ln(mx,my,e[0],e[1],C.me,1.5);me(mx,my,e?Math.atan2(e[1]-my,e[0]-mx):a);},
  wreck(t){stars();const end=seg(t,.9,1);if(t<.93){const sh=t>.5?(t-.5)*5:0;g.save();g.translate(Math.sin(t*300)*sh,Math.cos(t*260)*sh);const red=t>.5&&Math.sin(t*80)>0;poly(HULL,red?'#3a140b':'#0e1a1e',t>.5?C.bad:C.line);rooms(red?'#4a1a0e':C.floor);
      for(let i=0;i<30;i++){const s=.04+i*.028,X=56+(i/30*.7+R(i)*.3)*236,Y=62+R(i+20)*66;if(t>s){if(R(i+3)>.3){g.globalAlpha=.5;dot(X,Y,7+R(i)*7,'#070c0e');g.globalAlpha=1;}boom(X,Y,(t-s)*14,26);}else{g.fillStyle='#4a5f66';g.fillRect(X-4,Y-4,8,8);}}g.restore();}
    const esc=seg(t,.78,.96);const[x,y,a]=t<.5?path([[60,95],[110,76],[130,95],[170,112],[206,92],[240,95],[276,80]],seg(t,0,.5)):t<.78?path([[276,80],[236,95],[214,95],[190,70]],seg(t,.5,.78)):[190+esc*120,70-esc*62,-.48];
    if(t>.78&&t<.86)for(let i=0;i<9;i++)ln(188+R(i)*14,56-seg(t,.78,.86)*40*R(i+4),192+R(i)*14,52-seg(t,.78,.86)*46*R(i+4),'#bfefff',2);
    if(t>.8){const q=g.createLinearGradient(x,y,x-34,y+18);q.addColorStop(0,C.hot);q.addColorStop(1,'#ff522600');g.strokeStyle=q;g.lineWidth=5;g.beginPath();g.moveTo(x,y);g.lineTo(x-34,y+18);g.stroke();}
    if(end){boom(180,95,end*.9,150);}if(t<.97)me(x,y,a);
    const bill=Math.round(seg(t,.02,.5)*250)*1000;if(t<.9){tag('Damage $'+bill.toLocaleString('en-US'),14,22,C.hot);if(t>.5)tag('Reactor: '+Math.ceil(90*(1-seg(t,.5,.9)))+' s',346,22,C.bad,'right');}},
  infiltrate(t){const far=seg(t,0,.27);stars(t<.27?t*2:.54);const k=mix(.34,1,far*far),ox=mix(300,0,far),oy=mix(60,0,far);g.save();g.translate(ox,oy);g.scale(k,k);poly(HULL,'#0e1a1e',C.line);if(t>.25)rooms();
    if(t<.27){for(const y of[74,95,116]){const f=g.createLinearGradient(22,y,-44,y);f.addColorStop(0,C.bad);f.addColorStop(1,'#ff522600');g.fillStyle=f;g.fillRect(-44,y-5,66,10);}}
    const inn=t>.5;if(t>.27){const c=seg(t,.3,.47);ring(172,56,12,C.hot,3,-1.57,-1.57+c*6.283);if(c<1&&c>0){const a=-1.57+c*6.283;for(let i=0;i<5;i++)ln(172+Math.cos(a)*12,56+Math.sin(a)*12,172+Math.cos(a)*12+(R(i+t*99|0)-.5)*22,56+Math.sin(a)*12-R(i*3+t*77|0)*18,C.hot,1.5);}if(inn){dot(172,56,11,'#050a0c');ring(172,56,11,C.hot,2);}
      const al=t>.72;for(let i=0;i<6;i++){const X=[70,104,156,204,250,284][i],Y=78+R(i)*36+Math.sin(t*14+i)*8,a=Math.sin(t*9+i*2)*1.4+(i%2?0:3.1),die=al?.76+R(i)*.12:i===3?.57:9;if(t<die){if(!al){g.globalAlpha=.22;g.fillStyle=C.hot;g.beginPath();g.moveTo(X,Y);g.arc(X,Y,34,a-.42,a+.42);g.fill();g.globalAlpha=1;}dot(X,Y,3.6,C.bad);}else boom(X,Y,(t-die)*14,13);}
      const job=seg(t,.62,.72);g.fillStyle=job<1?C.hot:'#4a5f66';g.fillRect(286,88,10,14);if(job>0&&job<1)ring(291,95,14,C.me,3,-1.57,-1.57+job*6.283);if(job===1)boom(291,95,seg(t,.72,.79),34);}
    g.restore();
    for(let i=0;i<7&&t<.27;i++){const x=(R(i+7)*420-t*(900+R(i)*500))%420;poly([[0,-7],[8,-2],[5,7],[-6,5],[-8,-3]].map(([a,b])=>[(x+420)%420+a,20+R(i+2)*150+b]),'#4a5f66');}
    if(t<.27)for(let i=0;i<3;i++){const q=(t*9+i/3)%1;dot(mix(300,40,q),mix(90,60+i*40,q),2.4,C.bad);}
    const[x,y,a]=t<.27?path([[20,120],[80,70],[140,110],[172,44]],far):t<.5?[172,44,1.57]:t<.62?path([[172,50],[172,84],[196,95],[224,95],[272,95]],seg(t,.5,.62)):t<.74?[272,95,0]:t<.9?path([[272,95],[224,95],[196,95],[172,84],[172,44]],seg(t,.74,.9)):path([[172,44],[250,-20]],seg(t,.9,1));
    if(t<.27||t>.9){g.strokeStyle=C.me+'88';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.lineTo(x-Math.cos(a)*24,y-Math.sin(a)*24);g.stroke();}me(x,y,a);
    if(t<.27)tag('Distance '+Math.ceil(4.2*(1-far)*10)/10+' km',14,22,C.hot);else if(t>.72&&t<.9)tag('Alarm',346,22,C.bad,'right');},
  maze(t){g.save();const W=[];for(let x=0;x<9;x++)for(let y=0;y<5;y++){if(R(x*7+y*13)>.42&&x)W.push([x*40,y*38,0]);if(R(x*11+y*5+2)>.5&&y)W.push([x*40,y*38,1]);}
      const A=[[20,19],[60,19],[60,57],[140,57],[140,19],[220,19],[220,95],[100,95],[100,133],[180,133],[180,171],[300,171],[300,95]],mk=seg(t,.06,.8),[x,y,a]=path(A,mk),[sx,sy,sa]=path(A,seg(t,.2,.87)),trap=seg(t,.84,.9),dead=seg(t,.9,1);
      for(const[X,Y,h]of W){const cx=X+(h?20:0),cy=Y+(h?0:19),near=Math.hypot(cx-sx,cy-sy)<23,on=A.some((p,i)=>i&&Math.hypot((p[0]+A[i-1][0])/2-cx,(p[1]+A[i-1][1])/2-cy)<4);if(near&&t>.2){for(let i=0;i<3;i++){g.fillStyle=C.line;g.fillRect(cx+(R(i+X)-.5)*30,cy+(R(i+Y)-.5)*30,4,4);}}else if(!on)h?ln(X,Y,X+40,Y,C.dim,4):ln(X,Y,X,Y+38,C.dim,4);}
      const dk=g.createRadialGradient(x,y,20,x,y,120);dk.addColorStop(0,'#0a121500');dk.addColorStop(1,'#060b0dd0');g.fillStyle=dk;g.fillRect(0,0,360,190);
      poly([[282,77],[318,77],[318,113],[282,113]],null,C.hot,2);if(trap>0){g.fillStyle=C.hot;g.globalAlpha=.35+trap*.5;const q=36*(2.2-1.2*trap);g.fillRect(300-q/2,95-q/2,q,q);g.globalAlpha=1;}
      if(t>.16&&dead<.25){const r=15;for(let i=0;i<8;i++){const b=sa+.5+i*.72+(i>3?.5:0),w=Math.sin(t*160+i*2)*.22,kx=sx+Math.cos(b+w)*r,ky=sy+Math.sin(b+w)*r;ln(sx,sy,kx,ky,C.bad,2.5);ln(kx,ky,sx+Math.cos(b+w*1.6)*r*1.75,sy+Math.sin(b+w*1.6)*r*1.75,C.bad,2);}dot(sx,sy,8.5,C.bad);dot(sx+Math.cos(sa)*5,sy+Math.sin(sa)*5,3,'#fff3d0');if(t<.84&&(t*220|0)%3)for(const o of[-5,5])ln(sx+Math.sin(sa)*o,sy-Math.cos(sa)*o,x+Math.sin(t*700+o)*9,y+Math.cos(t*600+o)*9,C.hot,1.2);}
      const esc=seg(t,.8,.86);me(x+esc*38,y,t>.8?0:a);boom(300,95,dead,70);if(dead>.3)tag('Crushed',300,176,C.hot,'center');g.restore();},
  trojan(t){const B=seg(t,.5,.56);g.fillStyle=C.floor;g.fillRect(14,22,332,146);g.strokeStyle=C.line;g.lineWidth=2;g.strokeRect(14,22,332,146);for(const x of[60,120,240,300])poly([[x-16,40],[x+14,48],[x-16,56]],'#22363c',C.dim,1.5);g.fillStyle='#22363c';g.fillRect(14,118,332,20);const x=mix(-10,180,seg(t,0,.34));for(let i=-3;i<4;i++)if(i||t<.5){g.fillStyle=i?'#5b4a30':'#8a6a38';g.fillRect(x+i*46-12,104,24,24);g.strokeStyle=C.hot;g.lineWidth=1;g.strokeRect(x+i*46-12,104,24,24);}
    for(let i=0;i<44;i++){const X=36+R(i)*290,Y=i%2?62+R(i+9)*34:146+R(i+9)*16,die=.58+Math.hypot(X-180,Y-116)*.0021+R(i)*.05;if(t<die){const k=B?1:0;dot(X+(180-X)*.12*seg(t,.5,.8)+Math.sin(t*(B?90:12)+i)*1.5,Y,3.3,k?C.bad:'#a8442a');}else boom(X,Y,(t-die)*12,13);}
    if(t<.5){const q=170+Math.sin(t*24)*70;g.globalAlpha=.3;poly([[q,86],[q-16,130],[q+16,130]],C.me);g.globalAlpha=1;if(t>.3)tag('Hold still',180,16,C.hot,'center');dot(x-3,114,1.6,C.me);dot(x+4,114,1.6,C.me);}else{boom(180,116,seg(t,.5,.6),90);for(let i=0;i<8;i++){const a=i*.785+t*3,r=seg(t,.5,.62)*70;if(r<69){g.fillStyle='#8a6a38';g.fillRect(180+Math.cos(a)*r,116+Math.sin(a)*r,8,5);}}const a=t*26,X=180+Math.sin(t*14)*54,Y=112+Math.cos(t*17)*26;for(const o of[0,2.1])ln(X,Y,X+Math.cos(a+o)*60,Y+Math.sin(a+o)*50,C.me,1.5);me(X,Y,a);}},
  train(t){const sp=t>.9?6:1;for(let i=0;i<60;i++){const X=380-((t*900*sp*(1+R(i))+R(i)*380)%400);g.fillStyle=i%4?'#3d535a':'#9fb4b9';g.fillRect(X,R(i+50)*190,t>.9?90:10+R(i)*12,1.5);}const lost=seg(t,.46,.7);for(let i=0;i<6;i++){const d=i<2?lost*lost*300*(i?1:1.3):0,X=8+i*58-d,sh=Math.sin(t*120+i)*1;if(X<-70)continue;poly([[X,78+sh],[X+50,78+sh],[X+50,126+sh],[X,126+sh]],i===5?'#3a1a10':['#22363c','#2f4a3a','#4a3a22'][i%3],i===5?C.bad:C.line,1.5);ln(X+50,102,X+58,102,C.line,3);for(let j=0;j<4;j++){const x=X+8+j*11,y=88+R(i*5+j)*28,die=.1+i*.14+R(i*3+j)*.1;if(d>4||t<die)dot(x,y,3.2,C.bad);else{const k=(t-die)*9;if(k<1)dot(x-k*160,y+(y>102?1:-1)*k*70,3.2*(1-k*.5),C.bad);}}}
    const k=seg(t,.03,.86),x=mix(20,330,k),y=102-Math.abs(Math.sin(k*17))*13;const f=g.createLinearGradient(358,0,390,0);me(x,y,0);if((t*90|0)%3&&t<.86)ln(x+8,y,x+44,y+Math.sin(t*99)*14,C.me,1.5);const gx=380-((t*3)%1)*420;poly([[gx,20],[gx+8,20],[gx+8,172],[gx,172]],'#8fa3a855');if(t>.45&&t<.66)tag('Uncoupled',60,62,C.hot,'center');if(t>.9){g.globalAlpha=seg(t,.9,1);g.fillStyle='#dff8ff';g.fillRect(0,0,360,190);g.globalAlpha=1;}},
  zombie(t){g.fillStyle=C.floor;g.fillRect(20,20,320,150);g.strokeStyle=C.line;g.lineWidth=2;g.strokeRect(20,20,320,150);const[x,y,a]=path([[40,95],[130,60],[220,120],[300,95]],seg(t,.05,.9));const burn=seg(t,.84,.97);for(let i=0;i<34;i++){const X=60+R(i)*260,Y=36+R(i+40)*118,d=.08+R(i)*.35,up=d+.14+R(i+7)*.06,D=up+.22+R(i)*.16;if(t<d)dot(X,Y,3.5,C.bad);else if(t<up){boom(X,Y,(t-d)*16,11);g.fillStyle='#6a3020';g.fillRect(X-4,Y-1,8,3);}else{const k=cl((t-up)*1.7,0,.8),Q=mix(X,x,k),W=mix(Y,y,k)+Math.sin(t*30+i)*3;if(burn*330>Math.hypot(Q-300,W-95)){g.fillStyle='#3a2a24';g.fillRect(Q-3,W,6,2);}else{dot(Q,W,3.8,'#8dff5a');ln(Q,W,Q+Math.cos(i)*7,W+Math.sin(i)*7,'#8dff5a',1.5);}}}
    dot(300,95,9+Math.sin(t*40)*1.5,burn?C.hot:'#8dff5a');if(burn&&burn<1)ring(300,95,burn*330,C.hot,5);me(x-(t>.8?20:0),y,t>.5&&t<.84?a+3.14:a);if(t>.24&&t<.42)tag('They get back up',180,14,'#8dff5a','center');},
  kraken(t){stars();const q=seg(t,.04,.26);g.save();g.translate(Math.sin(t*90)*1.5*q,0);poly(HULL,'#0e1a1e',C.me);rooms();const A=[[90,0],[180,0],[270,0],[110,1],[200,1],[290,1]];const out=seg(t,.74,.8);A.forEach(([x,b],i)=>{const cut=.34+i*.06,k=q*(t>cut?1-seg(t,cut,cut+.05)*.72:1),Y=b?200:-10,d=b?-1:1;g.strokeStyle='#8a4bd0';g.lineCap='round';g.lineWidth=11;g.beginPath();g.moveTo(x-30,Y);const tx=x+Math.sin(t*14+i)*10,ty=Y+d*112*k;g.bezierCurveTo(x+40,Y+d*40*k,x-30,Y+d*70*k,tx,ty);g.stroke();g.lineWidth=3;g.strokeStyle='#d9a8ff';g.setLineDash([2,8]);g.stroke();g.setLineDash([]);g.lineCap='butt';boom(x,b?136:58,seg(t,cut,cut+.1),30);});g.restore();
    const e=seg(t,.02,.1)*(1-seg(t,.94,1));if(t>.66){const k=seg(t,.66,.74);g.fillStyle='#1a0b28';g.beginPath();g.ellipse(326,34,34,22*k,0,0,7);g.fill();g.strokeStyle='#d9a8ff';g.lineWidth=2;g.stroke();dot(326,34,12*k,C.hot);g.fillStyle='#000';g.fillRect(323.5,34-10*k,5,20*k);boom(326,34,seg(t,.92,1),90);}
    const[x,y,a]=t<.72?path([[180,95],[92,80],[120,112],[180,76],[204,112],[262,80],[284,110]],seg(t,.24,.7)):path([[284,110],[276,40],[250,26],[262,48],[240,34]],seg(t,.72,.92));if(t>.3)ln(x,y,t>.76?326:x+Math.sin(t*80)*30,t>.76?34:y<95?52:140,C.me,1.5);me(x,y,a);},
  arena(t){const rd=t*4|0;for(let r=0;r<3;r++)for(let i=0;i<64;i++){const a=i*.0982+r*.05,j=Math.abs(Math.sin(t*50+i*1.7+r))*3;dot(180+Math.cos(a)*(100+r*13+j)*1.5,95+Math.sin(a)*(76+r*8+j),2.2,i%7?'#5a4a44':C.hot);}g.fillStyle=rd===2?'#1a2238':'#2a2018';g.beginPath();g.ellipse(180,95,136,72,0,0,7);g.fill();g.strokeStyle=C.line;g.lineWidth=3;g.stroke();
    if(rd===0)for(let i=0;i<3;i++){const x=110+i*70,a=t*60;for(let j=0;j<4;j++)ln(x,95,x+Math.cos(a+j*1.57)*20,95+Math.sin(a+j*1.57)*20,C.line,3);}if(rd===1)for(let i=0;i<5;i++)dot(90+i*45,70+R(i)*52,13+Math.sin(t*30+i)*3,'#ff522699');
    const mx=180+Math.cos(t*21)*70,my=95+Math.sin(t*16)*38;if(rd<3)for(let i=0;i<12;i++){const s=rd*.25+.02+R(i)*.05,die=s+.06+R(i+3)*.12,a=i*.52,k=seg(t,s,s+.3);const X=mix(180+Math.cos(a)*126,mx,k*.7),Y=mix(95+Math.sin(a)*64,my,k*.7)-(rd===2?Math.sin(t*20+i)*9:0);if(t>s&&t<die)dot(X,Y,3.6,C.bad);else if(t>die)boom(X,Y,(t-die)*14,14);}else{const hp=1-seg(t,.8,.96),X=180-Math.cos(t*13)*46,Y=95-Math.sin(t*15)*24;if(hp>0){dot(X,Y,13,C.bad);ring(X,Y,19,C.bone,3,-1.57,-1.57+6.283*hp);ln(mx,my,X,Y,C.me,1.5);}else boom(X,Y,seg(t,.96,1),60);}
    const th=(t*6)%1,ga=(t*6|0)*2.3;g.save();g.translate(mix(180+Math.cos(ga)*190,mx,th),mix(95+Math.sin(ga)*95,my,th)-Math.sin(th*3.14)*24);g.rotate(t*40);g.fillStyle=C.hot;g.fillRect(-7,-2,14,4);g.restore();me(mx,my,t*30);tag(['Blades','Lava','No gravity','The champion'][rd],180,14,C.hot,'center');},
  franken(t){g.fillStyle=C.floor;g.fillRect(20,20,320,150);g.strokeStyle=C.line;g.lineWidth=2;g.strokeRect(20,20,320,150);const x=220+Math.sin(t*9)*16,y=95+Math.cos(t*11)*12,st=t<.2?0:t<.52?1:t<.84?2:3,g1=seg(t,.22,.4),g2=seg(t,.5,.68),die=seg(t,.9,1);for(let i=0;i<26;i++){const X=50+R(i)*270,Y=34+R(i+30)*122,w=i<13?g1:g2;if(st===3){if(R(i+2)>.3)boom(X,Y,seg(t,.8+R(i)*.06,.9+R(i)*.06),16);continue;}const k=w*w;if(k<1){g.save();g.translate(mix(X,x,k),mix(Y,y,k));g.rotate(i+k*9);g.fillStyle=k?C.hot:'#7a8b90';g.fillRect(-6,-2,12,4);g.restore();}}
    if(t>.14&&t<.2){boom(x,y,seg(t,.13,.2),30);}else if(!die){const r=8+g1*6+g2*8,n=2+Math.round(g1*3+g2*4);for(let i=0;i<n;i++){const a=i*6.283/n+Math.sin(t*20+i)*.3+t*2,L=r*2.1;ln(x,y,x+Math.cos(a)*L,y+Math.sin(a)*L,i%3?'#a8b4b8':C.hot,4);if(i%2)for(let j=0;j<4;j++)ln(x+Math.cos(a)*L,y+Math.sin(a)*L,x+Math.cos(a)*L+Math.cos(t*60+j*1.57)*7,y+Math.sin(a)*L+Math.sin(t*60+j*1.57)*7,C.bone,1.5);}dot(x,y,r,C.bad);dot(x,y,3,'#fff3d0');ring(x,y,r*2.5,C.bone,3,-1.57,-1.57+6.283*(t<.14?1-t/.14:t<.5?1-seg(t,.4,.5):1-seg(t,.68,.9)));}else boom(x,y,die,95);
    const X=90+Math.sin(t*16)*30,Y=95+Math.cos(t*13)*44;if((t*100|0)%3&&die===0)ln(X,Y,x,y,C.me,1.5);me(X,Y,Math.atan2(y-Y,x-X));if(t>.2&&t<.4)tag('It gets up',220,14,C.hot,'center');if(t>.52&&t<.7)tag('Bigger',220,14,C.bad,'center');},
  heist(t){poly(HULL,'#0e1a1e',C.line);rooms();const op=seg(t,.34,.42),car=t>.48,[x,y,a]=t<.34?path([[30,95],[80,70],[100,116],[170,95],[196,70],[228,95]],seg(t,0,.32)):t<.48?path([[228,95],[262,95]],seg(t,.38,.46)):path([[262,95],[216,95],[176,80],[120,95],[80,95],[-10,95]],seg(t,.52,1));const sx=car?x+6:268,sy=car?y-4:95;if(op){const L=g.createRadialGradient(sx,sy,3,sx,sy,40+op*90);L.addColorStop(0,'#fff3d0');L.addColorStop(.12,'#ffcf5acc');L.addColorStop(1,'#ffb02e00');g.fillStyle=L;g.fillRect(0,0,360,190);}
    for(let i=0;i<3;i++){const on=t>.1+i*.09;ring(236,72+i*22,6,on?C.me:C.bad,3);}if(!car){poly([[268-2,60],[272,60],[272,mix(95,62,op)],[266,mix(95,62,op)]],C.line);poly([[266,mix(95,128,op)],[272,mix(95,128,op)],[272,130],[266,130]],C.line);}
    for(let i=0;i<26;i++){const s=i<11?.02+R(i)*.2:.5+R(i)*.34,X=56+R(i+4)*220,Y=64+R(i+14)*62,d=Math.hypot(X-sx,Y-sy);if(t<s)continue;const die=i<11?s+.1:null;if(die?t<die:!(car&&d<34||o(i,t,X)))dot(X+Math.sin(t*40+i),Y,3.4,C.bad);else if(die)boom(X,Y,(t-die)*14,12);else if(d<46)boom(X,Y,.3+R(i)*.3,9);}function o(i,t,X){return car&&X>x+30;}
    if(op)dot(sx,sy,9+Math.sin(t*60),'#fff8e0');me(x-(car?8:0),y,car?3.14:a);if(car)tag('Heavy',x<40?40:x,y+32,C.hot,'center');},
  goliath(t){const f=seg(t,.84,1),kn=seg(t,.24,.32);const gr=g.createLinearGradient(0,0,0,190);gr.addColorStop(0,'#1a0d10');gr.addColorStop(1,'#4a1f16');g.fillStyle=gr;g.fillRect(0,0,360,190);for(let i=0;i<14;i++){const h=14+R(i)*34,x=i*27;const hit=Math.abs(x-130-t*90)<40&&t<.3;g.fillStyle='#0e1517';g.fillRect(x,172-(hit?h*.3:h),22,h);for(let j=0;j<3;j++){g.fillStyle=C.hot;if(!hit&&R(i*3+j)>.5)g.fillRect(x+4+j*6,176-h+j*5,2,2);}}g.fillStyle='#0a0f10';g.fillRect(0,172,360,18);
    g.save();g.translate(180,172);g.rotate(f*f*1.35);g.translate(0,kn*16);const s=Math.sin(t*(t<.24?26:5))*10*(1-kn);for(const[d,k]of[[-1,1],[1,-1]]){ln(d*16,-78,d*24+s*k,-40,'#33464c',13);ln(d*24+s*k,-40,d*26+s*k*1.6,-kn*16,'#4a5f66',10);}poly([[-32,-78],[32,-78],[42,-132],[-42,-132]],'#2a3c42',C.line,2);poly([[-12,-132],[12,-132],[9,-152],[-9,-152]],'#2a3c42',C.line,2);g.fillStyle=C.bad;g.fillRect(-7,-145,14,4);for(const d of[-1,1])ln(d*42,-122,d*(54+Math.sin(t*9+d)*6),-70,'#4a5f66',9);const open=seg(t,.56,.62);if(open){g.fillStyle='#0a1215';g.fillRect(-24,-126,48,44);for(let i=0;i<8;i++){const X=-18+R(i)*36,Y=-120+R(i+5)*32,d=.62+R(i)*.14;if(t<d)dot(X,Y,2.4,C.bad);else boom(X,Y,(t-d)*12,9);}dot(0,-92,5+Math.sin(t*60)*1.5,C.hot);boom(0,-92,seg(t,.8,.9),60);}
    const[x,y,a]=t<.24?[-90+t*200,-4,0]:t<.56?path([[-42,-4],[-24,-40],[-38,-80],[-46,-120],[-26,-132]],seg(t,.3,.54)):t<.82?path([[-26,-132],[-12,-112],[14,-104],[0,-98]],seg(t,.58,.78)):[-44,-132,0];if(t<.24&&(t*90|0)%2)ln(x,y,-26+s,-30,C.me,1.5);me(x,y,a);g.restore();if(f>.85){g.globalAlpha=(f-.85)*4;g.fillStyle='#6a4a3a';g.fillRect(150,140,210,40);g.globalAlpha=1;}},
  kaiju(t){stars();const X=90+seg(t,.05,.7)*130,Y=108;for(let i=0;i<16;i++){const x=116+i*15,h=24+R(i)*58,d=seg(X+34,x,x+14);g.save();g.translate(x,186);g.rotate(d*.9*(i%2?1:-1));g.fillStyle='#22363c';g.fillRect(0,-h*(1-d*.55),13,h);g.restore();for(let j=0;j<6;j++)if(!d&&R(i*7+j)>.4){g.fillStyle=C.hot;g.fillRect(x+3+j%2*5,186-h+6+(j>>1)*9,2,3);}boom(x+6,170,seg(X+34,x,x+34),30);}
    const sw=Math.sin(t*38);g.lineCap='round';for(const d of[-1,1])ln(X+d*10,Y+28,X+d*14+sw*d*8,190,'#cfcabd',15);poly([[X-24,Y-34],[X+24,Y-34],[X+17,Y+32],[X-17,Y+32]],C.bone,'#8f8a7e',2);dot(X,Y-8,7,C.me);poly([[X-10,Y-36],[X+10,Y-36],[X+9,Y-56],[X-9,Y-56]],C.bone);g.fillStyle=C.me;g.fillRect(X-1,Y-49,11,4);const ax=X+46+sw*16,ay=Y-40-sw*26;ln(X+24,Y-28,ax,ay,C.bone,12);ln(X-24,Y-28,X-42-sw*9,Y+6,C.bone,12);g.lineCap='butt';
    for(let i=0;i<9;i++){const s=.05+i*.07,k=(t-s)*5,x=mix(370,ax,cl(k)),y=mix(18+R(i)*80,ay,cl(k));if(k<0)continue;if(k<1){poly([[x-9,y],[x+6,y-3],[x+6,y+3]],C.bad);if((t*70+i|0)%2)ln(x-9,y,x-34,y+6,C.hot,1);}else boom(ax,ay,(k-1)*.8,26);}
    const r=seg(t,.74,.86);if(r){const x=312,y=190-r*104;poly([[x-28,y-30],[x+28,y-30],[x+22,y+60],[x-22,y+60]],'#3a1a10',C.bad,2.5);poly([[x-12,y-32],[x+12,y-32],[x+6,y-56],[x-6,y-56]],'#3a1a10',C.bad,2);g.fillStyle=C.hot;g.fillRect(x-9,y-48,12,4);tag('Something your own size',180,16,C.bad,'center');}}};
// draws one frame; w is the css width of the canvas
export function plan(cv,type,t){const w=cv.clientWidth||360,d=Math.min(devicePixelRatio||1,2),s=w/360,W=Math.round(w*d),H=Math.round(190*s*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}g=cv.getContext('2d');g.setTransform(s*d,0,0,s*d,0,0);g.fillStyle='#0a1215';g.fillRect(0,0,360,190);g.save();g.beginPath();g.rect(0,0,360,190);g.clip();P[type](t);g.restore();}
