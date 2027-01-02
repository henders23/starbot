// Decode the whole bank in Chromium without starting the 3D renderer.
// Optionally pass "packed" after running node tools/pack_audio.mjs.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {srv} from './h.mjs';
const packed=process.argv[2]==='packed';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
  const page=await browser.newPage();
  await page.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<body>Start</body>'}));
  if(packed)await page.route(/\/audio\/(sounds\.json|pack\d+\.mp3)$/,r=>r.continue({url:r.request().url().replace('/audio/','/link/audio/')}));
  await page.goto('http://localhost:'+srv.address().port+'/blank');
  await page.evaluate(async()=>{const {Audio}=await import('/js/audio.js');window.a=new Audio();await a.bank.ready;});
  await page.evaluate(()=>{document.body.onclick=()=>a.start();});
  await page.click('body');
  const count=await page.evaluate(async()=>{
    await a.loading;
    const b=a.bank;
    let count=0;
    await b.prepare(Object.keys(b.entries));
    for(const [name,m] of Object.entries(b.entries)){
      m.files.forEach((f,i)=>{
        const x=m.buffers[i];
        if(!x||!x.length||m.loop&&Math.abs(x.duration-m.loop[1]-1)>.04)throw Error(f);
        count++;
      });
    }
    const G={space:{},garage:{},war:{on:true,map:{state:{}}},state:'map',mission:{},player:{x:0,z:0,yaw:0},
      world:{roomAt:()=>null},ars:{wells:[]},hz:{a:[]},enemies:[{alive:true,boss:true,t:{}}]};
    a.music(G);
    const map=b.loops.get('musMap');
    if(!map||!b.quiet)throw Error('Map theme');
    G.state='play';G.mode='maze';
    G.mission={music:'musHunt',loops:()=>[['reactorLoop',null,.5]]};
    a.music(G);
    const hunt=b.loops.get('musHunt'),hum=b.loops.get('reactorLoop');
    if(!map.stopped||!hunt||!hum||b.loops.has('musPit')||b.bed!==0)throw Error('Mission override');
    a.calm=true;a.music(G);
    if(!b.slow||b.loops.get('musHunt')!==hunt)throw Error('Suspended theme');
    a.calm=false;G.state='pause';a.music(G);
    if(!hunt.stopped||!hum.stopped||b.loops.size)throw Error('Scene loops after pause');
    await a.ctx.close();
    return count;
  });
  assert.equal(count,616);
  console.log(packed?'Packed':'Individual',count,'decoded, map, mission, slow motion and pause passed');
}finally{await browser.close();srv.close();}
