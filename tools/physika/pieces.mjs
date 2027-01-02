// Step 1 of a break-up bake: cut a hull exactly as the game does and write its pieces to JSON.
// node pieces.mjs <raider|machine|escort|alien|starbase> <out.json>   (uses the test harness in ../../test, which needs `npm install`)
import {srv} from '../../test/h.mjs';import fs from 'fs';import {createRequire} from 'module';
const {chromium}=createRequire(new URL('../../test/h.mjs',import.meta.url))('playwright-core');
const[,,k,out]=process.argv,b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage();p.on('pageerror',e=>console.log(e));
await p.route('**/blank.html',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));await p.goto('http://localhost:'+srv.address().port+'/blank.html');
const r=await p.evaluate(async k=>{const{Ship,loadHull}=await import('/js/breakup.js');const sb=k==='starbase'?await import('/js/starbase.js'):null;await(sb?sb.loadStarbase():loadHull(k));const T=await import('/vendor/three.module.min.js');
  const w={gfx:{qn:'low',q:{},hull:{}},scene:new T.Group()},s=sb?new sb.Starbase(w,{len:1}):new Ship(w,k,{len:1,guts:false}),a=s.mesh.geometry.attributes,P=s.S.b.map((b,i)=>({k:[...s.key][i][0],sec:s.sec[i],c:b.c.toArray(),v:[],n:new Set()})),at=new Map();
  for(let i=0;i<a.aPc.count;i++){const d=a.aPc.getX(i),v=[a.position.getX(i),a.position.getY(i),a.position.getZ(i)];P[d].v.push(v.map(x=>+x.toFixed(5)));const h=v.map(x=>Math.round(x*1500)).join();let q=at.get(h);if(!q)at.set(h,q=new Set());q.add(d);}
  for(const q of at.values())for(const i of q)for(const j of q)if(i<j)P[i].n.add(j);return P.map(q=>({...q,n:[...q.n]}));},k);
fs.writeFileSync(out,JSON.stringify(r));console.log(k,r.length,'pieces',r.reduce((n,q)=>n+q.n.length,0),'joins',JSON.stringify(r.reduce((o,q)=>(o[q.sec]=(o[q.sec]||0)+1,o),{})));await b.close();srv.close();
