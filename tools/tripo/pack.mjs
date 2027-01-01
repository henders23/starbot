// Turn a decoded model into rigid parts in joint space + game textures.  node pack.mjs hero|dread <game dir>
import fs from 'fs';import sharp from 'sharp';
const n=process.argv[2],dst=process.argv[3]+'/models';fs.mkdirSync(dst,{recursive:true});
const d=JSON.parse(fs.readFileSync(`out/${n}R.json`)),T=d.I.length/3,V3=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
if(n==='dread'){const A=-42*Math.PI/180,c=Math.cos(A),s=Math.sin(A);for(const[X,o]of[[d.P,1],[d.N,0]])for(let i=0;i<X.length;i+=3){const x=X[i]+.1*o,z=X[i+2]+.19*o;X[i]=x*c+z*s;X[i+2]=-x*s+z*c;}}
const P=i=>d.P.slice(i*3,i*3+3),ctr=t=>{const c=[0,0,0];for(let k=0;k<3;k++){const p=P(d.I[t*3+k]);for(let a=0;a<3;a++)c[a]+=p[a]/3;}return c;};
const comp=new Map();for(let t=0;t<T;t++){let o=comp.get(d.C[t]);if(!o)comp.set(d.C[t],o={t:[],c:[0,0,0]});o.t.push(t);ctr(t).forEach((v,a)=>o.c[a]+=v);}for(const o of comp.values())o.c=o.c.map(v=>v/o.t.length);
const CT=new Array(T);for(const o of comp.values())for(const t of o.t)CT[t]=o;
// joint frames: origin in model space, limb axis (maps to -Y), stretch along it
const F={},S=n==='hero'?2.2:4.6;
const frame=(o,end,len)=>{const ax=end?nrm(V3(end,o)):[0,-1,0],y=ax.map(v=>-v);let z=[0,0,1];z=nrm(z.map((v,i)=>v-dot([0,0,1],y)*y[i]));return{o,x:cr(y,z),y,z,k:end&&len?len/(Math.hypot(...V3(end,o))*S):1};};
const out={},emit=[];const add=(j,t,pl=0,xf)=>{(out[j]??=[]).push({t,pl,xf});};let meta={};
if(n==='hero'){
  F.pelvis=frame([0,.56,0]);F.torso=frame([0,.64,0]);F.head=frame([0,.9,-.015]);
  for(const[s,k]of[[1,'L'],[-1,'R']]){F['ua'+k]=frame([s*.165,.775,-.01],[s*.24,.712,-.01],.24);F['fa'+k]=frame([s*.24,.712,-.01],[s*.355,.56,.02],.42);F['th'+k]=frame([s*.095,.545,0],[s*.165,.35,0],.45);F['sh'+k]=frame([s*.165,.35,0],[s*.205,.095,-.02],.56);F['ft'+k]=frame([s*.205,.095,-.02]);}
  for(let t=0;t<T;t++){const c=ctr(t);let j=d.J[t];if(j==='torso'&&c[1]>.9&&Math.abs(c[0])<.07)j='head';if(j.startsWith('sh')&&c[1]<.1)j='ft'+j[2];if(j.startsWith('ft')&&c[1]>.1)j='sh'+j[2];
    let pl={uaL:1,uaR:2,thL:3,thR:4,shL:7,faR:0}[j]||0;if(j==='torso'){if(c[2]>0&&c[0]>.03&&c[1]>.72)pl=5;if(c[2]<0&&c[0]<-.02&&c[1]>.72)pl=6;}add(j,t,pl);}
  const J={pelvis:['',0,1.08,0]};const rel=(j,p)=>V3(F[j].o,F[p].o).map(v=>+(v*S).toFixed(4));J.torso=['pelvis',...rel('torso','pelvis')];J.head=['torso',...rel('head','torso')];
  for(const k of['L','R']){J['ua'+k]=['torso',...rel('ua'+k,'torso')];J['fa'+k]=['ua'+k,0,-.24,0];J['th'+k]=['pelvis',...rel('th'+k,'pelvis')];J['sh'+k]=['th'+k,0,-.45,0];J['ft'+k]=['sh'+k,0,-.56,0];}meta={J};
}else{
  const y0=.545;F.body=frame([0,y0-.42/S,0]);F.turret=frame([0,y0,0]);F.head=frame([0,.845,.03]);F.plL=frame([.105,.72,.1]);F.plR=frame([-.105,.72,.1]);
  // gatling arm is modelled pointing 13 degrees outward: turn it forward
  F.gunL=frame([.27,.73,0]);F.gunR=frame([-.27,.73,0]);{const a=+process.env.GA||-13*Math.PI/180,f=F.gunR;f.z=[Math.sin(a),0,Math.cos(a)];f.x=[Math.cos(a),0,-Math.sin(a)];}
  const u=[];for(const o of comp.values()){const c=o.c;let j;
    if(c[1]>.53){j=c[0]<-.24||(c[0]<-.19&&c[1]<.83&&c[2]>-.13)?'gunR':c[0]>.24||(c[0]>.19&&c[1]<.83&&c[2]>-.13)?'gunL':'turret';}else if(c[0]>.06&&c[2]>-.02&&c[1]<.53)j=c[1]<.3?'l':'leg';else j='rest';
    if(process.env.DBG&&o.t.length>60)console.log(j,o.t.length,c.map(v=>v.toFixed(2)).join());
    o.j=j;}
  const B=JSON.parse(process.env.LEG||'{"h":[0.07,0.46,0.06],"k":[0.27,0.35,0.21],"f":[0.34,0.03,0.33]}');
  F.u=frame(B.h,B.k,1.25);F.l=frame(B.k,B.f,1.75);
  for(const f of[F.u,F.l]){const out=nrm([B.f[0]-B.h[0],0,B.f[2]-B.h[2]]);const z=nrm(out.map((v,i)=>-v+dot(out,f.y)*f.y[i]));f.z=z;f.x=cr(f.y,z);}
  for(let t=0;t<T;t++){const o=CT[t],c=ctr(t);let j=o.j;
    if(j==='turret'&&o.t.length>3000){const r=Math.hypot(c[0],c[1]-.855,c[2]-.05);
      if(Math.abs(c[0])<.068&&c[1]>.79&&c[1]<.925&&c[2]>-.01&&r<.095)j='head';
      else if(Math.abs(c[0])>.035&&Math.abs(c[0])<.18&&c[1]<.875&&c[1]>.58&&c[2]>.05)j=c[0]>0?'plL':'plR';}
    if(j==='leg')j=c[1]>.36?'u':'l';
    if(j==='rest'){if(c[1]>.34&&Math.hypot(c[0],c[2])<.22)j='body';else continue;}
    add(j,t);if(j==='plL'||j==='plR')add('turret',t,1,p=>[p[0]*.93,(p[1]-.72)*.95+.72,p[2]-.035]);
    if(j==='head'||(Math.abs(c[0])<.05&&Math.abs(c[1]-.69)<.06&&j==='turret'&&c[2]>0))emit.push(t);}
  const rel=(j,p)=>V3(F[j].o,F[p].o).map(v=>+(v*S).toFixed(4));const J={body:['',0,0,0],turret:['body',0,.42,0],core:['turret',0,.667,.36]};for(const j of['head','plL','plR','gunL','gunR'])J[j]=['turret',...rel(j,'turret')];meta={J};
}
// pack
const parts={},pos=[],nor=[],uv=[],pl=[],idx=[];const bb={};
for(const j in out){const f=F[j],key=new Map(),v0=pos.length/3,i0=idx.length;const mn=[9,9,9],mx=[-9,-9,-9];
  for(const e of out[j])for(let k=0;k<3;k++){const i=d.I[e.t*3+k],q=i+'_'+e.pl;let v=key.get(q);if(v===undefined){v=key.size;key.set(q,v);let p=P(i);if(e.xf)p=e.xf(p);const r=V3(p,f.o),L=[dot(r,f.x)*S,dot(r,f.y)*S*f.k,dot(r,f.z)*S],N=d.N.slice(i*3,i*3+3);pos.push(...L);L.forEach((x,a)=>{mn[a]=Math.min(mn[a],x);mx[a]=Math.max(mx[a],x);});nor.push(...nrm([dot(N,f.x),dot(N,f.y),dot(N,f.z)]));uv.push(d.U[i*2],d.U[i*2+1]);pl.push(e.pl);}idx.push(v);}
  parts[j]=[v0,key.size,i0,idx.length-i0];bb[j]=[mn.map(v=>+v.toFixed(2)),mx.map(v=>+v.toFixed(2)),out[j].length];}
console.log(bb);
const R=Math.max(...pos.map(Math.abs)),umx=Math.max(...uv),umn=Math.min(...uv);console.log('range',R,'uv',umn,umx);
const bufs=[Int16Array.from(pos,v=>Math.round(v/R*32767)),Int8Array.from(nor,v=>Math.round(v*127)),Uint16Array.from(uv,v=>Math.round(Math.min(1,Math.max(0,v))*65535)),Uint8Array.from(pl),Uint16Array.from(idx)].map(b=>Buffer.from(b.buffer));
fs.writeFileSync(`${dst}/${n}.js`,`// Packed geometry for the ${n} model (made in Tripo, converted for this game).\nexport const meta=${JSON.stringify({...meta,R,parts})};\nexport const data=[${bufs.map(b=>`'${b.toString('base64')}'`).join(',\n')}];\n`);
// textures: colour, normal, and a packed map (red = glow mask, green = roughness, blue = metal)
const Z=2048,col=await sharp(`out/${n}_col`).removeAlpha().raw().toBuffer(),mr=await sharp(`out/${n}_mr`).removeAlpha().raw().toBuffer(),G=Buffer.from(mr);
const ok=n==='dread'?new Uint8Array(Z*Z):null;
if(ok)for(const t of emit){const q=[0,1,2].map(k=>{const i=d.I[t*3+k];return[d.U[i*2]*Z,d.U[i*2+1]*Z];}),x0=Math.floor(Math.min(...q.map(p=>p[0]))),x1=Math.ceil(Math.max(...q.map(p=>p[0]))),y0=Math.floor(Math.min(...q.map(p=>p[1]))),y1=Math.ceil(Math.max(...q.map(p=>p[1])));const e=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=e(q[0],q[1],x,y),b=e(q[1],q[2],x,y),c=e(q[2],q[0],x,y);if((a>=0&&b>=0&&c>=0)||(a<=0&&b<=0&&c<=0))if(x>=0&&y>=0&&x<Z&&y<Z)ok[y*Z+x]=1;}}
let cnt=0;for(let i=0;i<Z*Z;i++){const r=col[i*3],g=col[i*3+1],b=col[i*3+2];let m=0;if(ok){if(ok[i]&&r>105&&r>g*2&&r>b*2)m=Math.min(255,(r-85)*2.2);}else if(b>120&&b>r*1.35&&g>r*1.15)m=Math.min(255,(b-90)*2);G[i*3]=m;if(m)cnt++;}
console.log('glow px',cnt);
const raw={raw:{width:Z,height:Z,channels:3}};
await sharp(col,raw).webp({quality:86}).toFile(`${dst}/${n}_c.webp`);await sharp(G,raw).resize(1024).webp({quality:84,smartSubsample:true}).toFile(`${dst}/${n}_m.webp`);await sharp(`out/${n}_nor`).resize(n==='hero'?2048:2048).webp({quality:82,smartSubsample:true}).toFile(`${dst}/${n}_n.webp`);
