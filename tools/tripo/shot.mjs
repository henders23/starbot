import {chromium} from '/home/user/starbot/test/node_modules/playwright-core/index.mjs';import http from 'http';import fs from 'fs';
const srv=http.createServer((q,r)=>{fs.readFile('.'+q.url.split('?')[0],(e,d)=>{r.writeHead(e?404:200,{'content-type':/js$/.test(q.url.split('?')[0])?'text/javascript':/html/.test(q.url)?'text/html':'application/octet-stream'});r.end(d);});}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
for(const a of process.argv.slice(2)){const p=await b.newPage({viewport:{width:1800,height:900}});p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${srv.address().port}/${process.env.V||"view"}.html?${a}`);await p.waitForFunction(()=>window.done,null,{timeout:40000});await p.screenshot({path:`/tmp/v_${a.replace(/\W/g,'_')}.png`});}
await b.close();srv.close();
