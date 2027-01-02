// Patchwork: the captain of the Long Knife rebuilds itself from the wreckage you leave. Everything is in js/patch/:
// level.js the map, mission.js the script, boss.js the three bosses, body.js bodies made of other robots' parts, scrap.js wreckage that stays.
import {hall} from '../patch/level.js';
import {patchwork} from '../patch/mission.js';
import {makeBosses} from '../patch/boss.js';
import {addPatch} from '../patch/body.js';
const all=G=>{const s=G.stats.patch;return s?s.burn/Math.max(1,s.burn+s.eat):0;};
export default {
  load:async G=>{if(G.cls.patch)return;addPatch(G.bots.mat);const{Patch,Hulk,Heart}=makeBosses(G);G.cls.patch=Patch;G.cls.hulk=Hulk;G.cls.patchheart=Heart;G.bots.kind('patch');G.g.r.compile(G.scene,G.cam);},
  map:hall,same:true,script:patchwork,arrive:{},sounds:/^(patch|scrapBurn|partOff|furnace$)/,
  won:'It stays dead',lost:G=>({line:'Scrapped on the hook line'})[G.mission.S.ph]||['Scrapped by the captain','Worn by the Patchwork','Worn by the Patchwork','Crushed by the Long Knife'][Math.min(3,G.mission.S.stage)],
  pay:['It stays dead',2000],feat:G=>['Scrap burned before it was used',all(G)],
};
