// Static coverage and MPEG header check. No browser required.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const dir=new URL('../audio/',import.meta.url);
const bank=JSON.parse(readFileSync(new URL('sounds.json',dir)));
const list=readFileSync(new URL('../docs/sound-list.md',import.meta.url),'utf8');
const [tables,planned]=list.split('## Plugging')[0].split('## Batch 3:');
const expected=new Map([['partOff',4]]);
for(const [,name,fields] of tables.matchAll(/^\| `(\w+)` \| (.+)$/gm)){
  const cols=fields.split('|');
  expected.set(name,cols.length===4?Number(cols[2]):1);
}
for(const [,name] of planned.matchAll(/`(\w+)`/g))expected.set(name,1);
assert.deepEqual(new Set(Object.keys(bank)),new Set(expected.keys()));
const files=[];
for(const [name,count] of expected){
  const spec=bank[name];
  assert.equal(spec.files.length,count,name);
  assert.ok(spec.gain>=0&&spec.gain<=1,name);
  if(spec.loop)assert.ok(spec.loop[0]===1&&spec.loop[1]>1,name);
  for(const [i,file] of spec.files.entries()){
    assert.equal(file,name+'_'+(i+1)+'.mp3');
    const buf=readFileSync(new URL(file,dir));
    const offset=buf.toString('ascii',0,3)==='ID3'?10+buf.subarray(6,10).reduce((a,b)=>128*a+b,0):0;
    assert.equal(buf.readUInt16BE(offset)>>1,0x7ffd,file);
    assert.equal(buf[offset+2]&12,0,file); // MPEG-1 44.1 kHz
    assert.equal(buf[offset+2]>>4,/^(mus|disco|juke)/.test(name)?10:9,file);
    files.push(file);
  }
}
assert.deepEqual(files.sort(),readdirSync(dir).filter(f=>f.endsWith('.mp3')).sort());
console.log(expected.size,'cues,',files.length,'MP3s');
