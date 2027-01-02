// The playable link may hold 512 files, and audio/ has more than that. This packs the short sounds into a few
// larger files for the link only: node tools/pack_audio.mjs  writes link/audio/ (pack*.mp3 and a sounds.json that
// names each sound as pack.mp3#start-end). Long loops and music stay as single files and are listed at the end.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
const src='audio/',out='link/audio/',LONG=80*1024,MAX=1.2e6;
const bank=JSON.parse(readFileSync(src+'sounds.json'));
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const packs=[],single=[];let cur=null;
const add=(tag,buf)=>{if(!cur||cur.tag!==tag||cur.size+buf.length>MAX){cur={tag,size:0,parts:[],name:`pack${packs.length+1}.mp3`};packs.push(cur);}
  const at=cur.size;cur.parts.push(buf);cur.size+=buf.length;return `${cur.name}#${at}-${cur.size}`;};
// the sounds every fight needs go together, then the rest in the order of the list, which follows the missions
const all=Object.entries(bank).map(([n,b])=>({n,b,tag:b.batch===1?'core':'rest'})).sort((a,b)=>(a.tag>b.tag)-(a.tag<b.tag));
for(const {b,tag} of all)b.files=b.files.map(f=>{const d=readFileSync(src+f);if(d.length>LONG){single.push(f);return f;}return add(tag,d);});
for(const p of packs)writeFileSync(out+p.name,Buffer.concat(p.parts));
writeFileSync(out+'sounds.json',JSON.stringify(bank).replace(/\},"/g,'},\n"')+'\n');
console.log(packs.map(p=>`${p.name} ${p.tag} ${p.size}`).join('\n'));console.log('single:',single.join(' '));
