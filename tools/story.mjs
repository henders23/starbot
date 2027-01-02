// Prints every word of the story in the order you meet it, with the id a recorded voice would use. node tools/story.mjs [ids] > story.md
import * as S from '../js/story/script.js';import {NODE,SECTORS} from '../starmap/data.js';
const ids=process.argv[2]==='ids',say=l=>console.log(`- ${ids?'`'+l.id+'` ':''}**${{kiln:'Kiln',sterling:'Sterling'}[l.who]}:** ${l.text}`),h=(n,t)=>console.log(`\n${'#'.repeat(n)} ${t}\n`);
console.log('# Warbot: Hullbreaker, the script');h(2,'Intro movie');S.every().filter(l=>l.id.startsWith('intro.')).forEach(say);
SECTORS.forEach((a,i)=>{h(2,`Act ${['one','two','three'][i]}: ${a.name}`);h(3,'Scenes');for(const k in S.SCENES)if(S.SCENES[k].act===i){console.log(`\n**${S.SCENES[k].n}**\n`);S.scene(k).forEach(say);}
  for(const k of[['f1'],['f2'],['f3','f4']][i]){h(3,`${S.FIGHT[k].title}${k==='f4'?', on the Crown of Scrap':''}`);for(const p of['come','mid','two','three','go','kiln','down'])if(S.FIGHT[k][p])S.fight(k,p).forEach(say);}
  h(3,'Before and after each mission');for(const q of a.nodes){const L=S.every().filter(l=>new RegExp(`^(before|after)\\.${q.id}(\\.|$)`).test(l.id));if(L.length){console.log(`\n**${q.name}**\n`);L.forEach(say);}}});
h(2,'Any time');S.every().filter(l=>!/^(intro|before|after|scene|fight)\./.test(l.id)).forEach(say);
