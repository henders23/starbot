// Generated model -> rigid parts on the game's joints, a light version for distance, and game textures.
//   node packr.mjs <name> <game dir>      (V=1 writes a coloured preview only)
import fs from 'fs';import sharp from 'sharp';import{MeshoptSimplifier as MS}from 'meshoptimizer';import{C}from './cfg2.mjs';
await MS.ready;const n=process.argv[2],dir=process.argv[3],dst=dir+'/models',c=C[n],d=JSON.parse(fs.readFileSync(`out/${n}.json`)),T=d.I.length/3,S=c.S,rad={torso:.1,pelvis:.07,head:.05,ua:.04,fa:.045,th:.055,sh:.05,ft:.03,...c.rad};
if(c.dx)for(let i=0;i<d.P.length;i+=3)d.P[i]+=c.dx;if(c.pre)c.pre(d);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},len=a=>Math.hypot(...a);
const P=i=>d.P.slice(i*3,i*3+3),ctr=t=>{const q=[0,0,0];for(let k=0;k<3;k++){const p=P(d.I[t*3+k]);for(let a=0;a<3;a++)q[a]+=p[a]/3;}return q;};
const seg=(p,a,b)=>{const ab=sub(b,a),ap=sub(p,a);const k=Math.max(0,Math.min(1,dot(ab,ap)/(dot(ab,ab)||1)));return len(sub(ap,ab.map(v=>v*k)));};
const frame=(o,end,z0=[0,0,1])=>{const y=end?nrm(sub(o,end)):[0,1,0];const z=nrm(z0.map((v,i)=>v-dot(z0,y)*y[i]));return{o,x:cr(y,z),y,z};};
const mir=p=>p&&[-p[0],p[1],p[2]],J={},F={},B={},side={L:k=>c[k],R:k=>c.R?.[k]||mir(c[k])};let rig;
const hipm=[0,(c.hip?.[1]||0)+.01,c.hip?.[2]||0];
if(c.hip){
  for(const s of['L','R']){const g=side[s];F['th'+s]=frame(g('hip'),g('knee'));F['sh'+s]=frame(g('knee'),g('ank'));F['ft'+s]=frame(g('ank'));
    B['th'+s]=[g('hip'),g('knee')];B['sh'+s]=[g('knee'),g('ank')];const a=g('ank');B['ft'+s]=[[a[0],.03,a[2]-.05],[a[0],.03,a[2]+.1]];
    if(!c.mech){F['ua'+s]=frame(g('sho'),g('elb'));F['fa'+s]=frame(g('elb'),g('wri'));B['ua'+s]=[g('sho'),g('elb')];B['fa'+s]=[g('elb'),g('wri')];}
    else{const m=p=>s==='L'?p:mir(p);F['gun'+s]=frame(m(c.gun),m(c.tip),[0,1,0]);/* barrel along +z */const f=F['gun'+s];const z=f.y.map(v=>-v);F['gun'+s]={o:f.o,z,y:f.z,x:cr(f.z,z)};}}
  F.pelvis=frame(hipm);B.pelvis=[[-.04,hipm[1],hipm[2]],[.04,hipm[1],hipm[2]]];
  if(c.mech){F.torso=frame(c.hull);F.pack=frame([0,.87,-.16]);}
  else{const w=[0,hipm[1]+.07,hipm[2]];F.torso=frame(w);F.head=frame(c.neck);B.torso=[[0,w[1]+.03,w[2]],[0,c.neck[1]-.07,c.neck[2]*.6+w[2]*.4]];B.head=[[0,c.neck[1]+.03,c.neck[2]],[0,c.neck[1]+.08,c.neck[2]+.02]];F.pack=F.tank=F.torso;F.saw=F.faL;}
}else c.custom(F,frame);
const keep=Object.keys(B);
const comp=new Map();for(let t=0;t<T;t++){let o=comp.get(d.C[t]);if(!o)comp.set(d.C[t],o={id:d.C[t],t:[],c:[0,0,0],a:[9,9,9],b:[-9,-9,-9]});o.t.push(t);const q=ctr(t);q.forEach((v,i)=>{o.c[i]+=v;o.a[i]=Math.min(o.a[i],v);o.b[i]=Math.max(o.b[i],v);});}
const near=p=>{const r=keep.map(k=>[seg(p,...B[k])-rad[k.replace(/[LR]$/,'')],k]).filter(([,k])=>!/[LR]$/.test(k)||(k.endsWith('L')?p[0]>-.03:p[0]<.03)).sort((a,b)=>a[0]-b[0]);return r;};
const out={},add=(j,t)=>{j=c.fix?c.fix(ctr(t),j):j;(out[j]??=[]).push(t);};const CH={ua:['torso','fa'],fa:['ua'],th:['pelvis','sh'],sh:['th','ft'],ft:['sh'],torso:['pelvis','ua','head'],pelvis:['torso','th'],head:['torso']};
for(const o of comp.values()){o.c=o.c.map(v=>v/o.t.length);const ov=c.ov?.[o.id]??c.by?.(o);if(ov){if(ov!=='-')for(const t of o.t)add(ov,t);continue;}
  const ext=len(sub(o.b,o.a));if(ext<(c.whole||.17)){const j=near(o.c)[0][1];for(const t of o.t)add(j,t);continue;}
  for(const t of o.t){const r=near(ctr(t));add(r[0][1],t);const a=r[0][1].replace(/[LR]$/,''),b=r[1][1].replace(/[LR]$/,'');if(r[1][0]-r[0][0]<(c.lap||.014)&&CH[a]?.includes(b))add(r[1][1],t);}}
// discs and rotors turn about their own axis: find the centre and the axis
const bound=L=>{const a=[9,9,9],b=[-9,-9,-9];for(const t of L)for(let k=0;k<3;k++)P(d.I[t*3+k]).forEach((v,i)=>{a[i]=Math.min(a[i],v);b[i]=Math.max(b[i],v);});return a.map((v,i)=>(v+b[i])/2);};
const axis=(L,big)=>{const o=bound(L),M=[[0,0,0],[0,0,0],[0,0,0]];for(const t of L)for(let k=0;k<3;k++){const q=sub(P(d.I[t*3+k]),o);for(let i=0;i<3;i++)for(let j=0;j<3;j++)M[i][j]+=q[i]*q[j];}
  const mul=(A,v)=>A.map(r=>dot(r,v)),tr=M[0][0]+M[1][1]+M[2][2];const A=big?M:M.map((r,i)=>r.map((v,j)=>(i===j?tr:0)-v));let v=[.5,.6,.62];for(let i=0;i<400;i++)v=nrm(mul(A,v));return[o,v];};
const spin={};for(const j of c.disc||[]){const[o,v]=axis(out[j]),f=F[j];F[j]={...f,o};spin[j]=[dot(v,f.x),dot(v,f.y),dot(v,f.z)].map(q=>+q.toFixed(4));}
for(const j in c.rot||{}){const o=bound(out[j]);F[j]={...F[c.rot[j]],o};}
if(out.gat){const[o,v]=axis(out.gat,1);const q=v[2]<0?v.map(x=>-x):v;F.gat={...F.body,o};spin.gat=q.map(x=>+x.toFixed(4));console.log('gat axis',q);}
for(const k in c.xt||{}){const[j,f,g]=c.xt[k];if(!out[j])continue;let q;if(g.disc){const[o,v]=axis(out[j]);q={o,z:v,x:nrm(cr([0,1,0],v))};q.y=cr(q.z,q.x);}else if(g.pca){const[o,v]=axis(out[j],1);q=frame(o,o.map((x,i)=>x+(v[2]<0?-v[i]:v[i])),[0,1,0]);}else q=frame(g.o,g.tip,g.up);F['x_'+k]={...q,k:g.k,at:g.at};const L=out[j].filter(t=>f(ctr(t)));out['x_'+k]=L;}
if(process.env.V){const g={...d,J:new Array(T).fill('-')};for(const j in out)if(!j.startsWith('x_'))for(const t of out[j])g.J[t]=j;fs.writeFileSync(`out/${n}R.json`,JSON.stringify(g));console.log(n,Object.entries(out).map(([k,v])=>k+':'+v.length).join(' '));process.exit();}
// joints relative to their parents, in metres
const rel=(j,p)=>{const f=F[p]||{o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]},v=sub(F[j].o,f.o);return[dot(v,f.x),dot(v,f.y),dot(v,f.z)].map(v=>+(v*S).toFixed(4));};
if(c.hip){J.pelvis=['',0,hipm[1]*S,0];J.torso=['pelvis',...rel('torso','pelvis')];for(const s of['L','R']){const g=side[s];const L=(a,b)=>+(len(sub(g(a),g(b)))*S).toFixed(4);J['th'+s]=['pelvis',...rel('th'+s,'pelvis')];J['sh'+s]=['th'+s,0,-L('hip','knee'),0];J['ft'+s]=['sh'+s,0,-L('knee','ank'),0];
    if(!c.mech){J['ua'+s]=['torso',...rel('ua'+s,'torso')];J['fa'+s]=['ua'+s,0,-L('sho','elb'),0];}else J['gun'+s]=['torso',...rel('gun'+s,'torso')];
    if(s==='L')rig={hip:hipm[1]*S,w:c.hip[0]*S,th:L('hip','knee'),sh:L('knee','ank'),ank:c.ank[1]*S,st:(c.ank[0]-c.hip[0])*S*.6,...(c.mech?{}:{ua:L('sho','elb'),fa:L('elb','wri')})};}
  if(!c.mech)J.head=['torso',...rel('head','torso')];if(out.pack)J.pack=['torso',...rel('pack','torso')];if(out.tank)J.tank=['torso',0,0,0];if(out.saw)J.saw=['faL',...rel('saw','faL')];}
else Object.assign(J,c.joints(rel));
const parts={},pos=[],nor=[],uv=[],idx=[];
for(const j in out){const f=F[j],key=new Map(),v0=pos.length/3,ix=[],k=F[j].k||S;for(const t of out[j])for(let a=0;a<3;a++){const i=d.I[t*3+a];let v=key.get(i);if(v===undefined){key.set(i,v=key.size);const r=sub(P(i),f.o),N=d.N.slice(i*3,i*3+3);const at=f.at||[0,0,0];pos.push(dot(r,f.x)*k+at[0],dot(r,f.y)*k+at[1],dot(r,f.z)*k+at[2]);nor.push(...nrm([dot(N,f.x),dot(N,f.y),dot(N,f.z)]));uv.push(d.U[i*2],d.U[i*2+1]);}ix.push(v);}
  const vn=key.size,X=new Float32Array(pos.slice(v0*3)),A=new Float32Array(vn*5);for(let i=0;i<vn;i++)A.set([nor[(v0+i)*3],nor[(v0+i)*3+1],nor[(v0+i)*3+2],uv[(v0+i)*2],uv[(v0+i)*2+1]],i*5);
  const goal=Math.max(24,Math.floor(ix.length*(c.lod||.27)/3))*3;let L=ix;try{const[q]=MS.simplifySloppy&&0?[]:MS.simplifyWithAttributes(new Uint32Array(ix),X,3,A,5,[.3,.3,.3,.6,.6],null,goal,.12,['Permissive','Prune']);L=[...q];}catch(e){console.log(j,e.message);}
  const i0=idx.length;idx.push(...ix);const i1=idx.length;idx.push(...L);parts[j]=[v0,vn,i0,ix.length,i1,L.length];}
const R=pos.reduce((a,v)=>Math.max(a,Math.abs(v)),0);const bb={};for(const j in parts){const[v0,vn]=parts[j],a=[9,9,9],b=[-9,-9,-9];for(let i=v0;i<v0+vn;i++)for(let k=0;k<3;k++){a[k]=Math.min(a[k],pos[i*3+k]);b[k]=Math.max(b[k],pos[i*3+k]);}bb[j]=a.map(v=>v.toFixed(2)).join()+' '+b.map(v=>v.toFixed(2)).join()+' t'+parts[j][3]/3+'/'+parts[j][5]/3;}console.log(bb,J);console.log(n,'R',R.toFixed(2),'tris',Object.values(parts).reduce((a,p)=>a+p[3]/3,0),'far',Object.values(parts).reduce((a,p)=>a+p[5]/3,0),JSON.stringify(rig));
const bufs=[Int16Array.from(pos,v=>Math.round(v/R*32767)),Int8Array.from(nor,v=>Math.round(v*127)),Uint16Array.from(uv,v=>Math.round(Math.min(1,Math.max(0,v))*65535)),new Uint8Array(0),Uint16Array.from(idx)].map(b=>Buffer.from(b.buffer));
fs.mkdirSync(dst,{recursive:true});fs.writeFileSync(`${dst}/${n}.js`,`// Packed geometry for the ${n} model (made in Tripo, converted for this game).\nexport const meta=${JSON.stringify({J,rig,spin,R,parts})};\nexport const data=[${bufs.map(b=>`'${b.toString('base64')}'`).join(',\n')}];\n`);
if(process.env.NT)process.exit();
// textures: colour, normal, packed (glow, roughness, metal)
const Z=c.Z||1024,rd=f=>sharp(`out/${n}_${f}`).resize(Z,Z).removeAlpha().toColourspace('srgb').raw().toBuffer(),col=await rd('col'),G=await rd('mr'),ok=new Uint8Array(Z*Z);
for(const t of[...(out.head||[]),...(c.lit?[...Array(T).keys()].filter(t=>c.lit(ctr(t))):[])]){const q=[0,1,2].map(k=>{const i=d.I[t*3+k];return[d.U[i*2]*Z,d.U[i*2+1]*Z];}),x0=Math.floor(Math.min(...q.map(p=>p[0]))),x1=Math.ceil(Math.max(...q.map(p=>p[0]))),y0=Math.floor(Math.min(...q.map(p=>p[1]))),y1=Math.ceil(Math.max(...q.map(p=>p[1]))),e=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=e(q[0],q[1],x,y),b=e(q[1],q[2],x,y),g=e(q[2],q[0],x,y);if((a>=0&&b>=0&&g>=0)||(a<=0&&b<=0&&g<=0))if(x>=0&&y>=0&&x<Z&&y<Z)ok[y*Z+x]=1;}}
let cnt=0;for(let i=0;i<Z*Z;i++){const r=col[i*3],g=col[i*3+1],b=col[i*3+2];let m=0;const q=c.glow||[105,1.7];if(ok[i]&&r>q[0]&&r>g*q[1]&&r>b*2.2)m=Math.min(255,(r-q[0]+30)*2.4);G[i*3]=m;if(m)cnt++;}console.log('glow px',cnt);
const raw={raw:{width:Z,height:Z,channels:3}};await sharp(col,raw).webp({quality:84}).toFile(`${dst}/${n}_c.webp`);await sharp(G,raw).resize(1024).webp({quality:80,smartSubsample:true}).toFile(`${dst}/${n}_m.webp`);await sharp(`out/${n}_nor`).resize(Z,Z).webp({quality:80,smartSubsample:true}).toFile(`${dst}/${n}_n.webp`);
