// Test harness: serves the game and returns a page driven by manual ticks.
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';
const root=process.env.ROOT||path.resolve(import.meta.dirname,'..');
export const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}if(globalThis.SH&&f.endsWith('js/gfx.js'))d=globalThis.SH(d.toString());r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(d);});}).listen(0);
export async function open(o={}){globalThis.SH=o.shader;const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const c=await b.newContext({viewport:{width:960,height:540},...o.ctx});const p=await c.newPage();p.errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')p.errs.push(m.text().slice(0,600));});p.on('pageerror',e=>p.errs.push('PAGE '+(e.message+' '+e.stack).slice(0,500)));
  await p.route(/googleapis|gstatic/,r=>r.abort());if(o.q)await p.addInitScript(q=>localStorage.setItem('sb5_opt',JSON.stringify({quality:q})),o.q);
  if(!o.movie)await p.addInitScript(()=>localStorage.setItem('sb5_intro','1'));
  // the campaign's scenes and captions are off, so that other tests meet the map as it was. open({story:true}) turns them on; see story.mjs
  if(!o.story)await p.addInitScript(()=>localStorage.setItem('sb5_story','{"off":true}'));
  await p.addInitScript(()=>{const R=window.requestAnimationFrame;window.__raf=true;window.requestAnimationFrame=f=>window.__raf?R(f):0;});
  await p.goto('http://localhost:'+srv.address().port);await p.waitForFunction(()=>window.game||document.getElementById('boot')?.textContent.includes('could not'),null,{timeout:60000});await p.evaluate(i=>{window.__raf=false;if(!i){window.game?.start?.close();window.game?.start?.open();}},o.intro);
  p.done=async()=>{await b.close();srv.close();};return p;}

// FILM=<folder> makes the players (bot, trainbot, heist) take a picture every EVERY seconds of play (default 5), so a whole mission can be looked through. QUAL sets the quality
const F=process.env.FILM;let shot=0;if(F)fs.mkdirSync(F,{recursive:true});
export const filming=!!F,chunk=F?Math.round(30*(+process.env.EVERY||5)):300,qual=process.env.QUAL||'low';
export async function film(p){if(!F)return;const t=await p.evaluate(()=>{game.draw?.(1/60);return Math.round(window.B?.t||0);});await p.screenshot({path:`${F}/${String(++shot).padStart(3,'0')}_${t}s.jpg`,type:'jpeg',quality:82});}
