// Missions in the handmade rooms of js/places: a ship put together from them, and the walkthrough.
import {remix as ship,preview} from '../places/remix.js';
import {fetchPrize} from '../prize.js';
import {tour as walk,grounds} from '../places/index.js';
import {coming} from '../places/parts.js';
import {clamp} from '../util.js';
const R=ship();
const sounds=/^(rackTip|rackHit|mastFall|stackFall|treeFall|turbineGo|turbineHit|crusherUp|crusherGo|tankBurst|bottleGo|podOpen|geyser|spireGo|bottles|jukeDie)$/;
// three rooms, three jobs and a boss. On the war map each place always gives the same ship; from the title it is new every time
export const remix={sounds,rooms:op=>preview(op.seed),map:R.level,script:R.script,arrive:{},load:async(G,op)=>{fetchPrize(op);},won:'Ship captured',pay:['Ship captured',1000],feat:G=>['Headshots',clamp(G.stats.heads/20,0,1)]};
export const tour={sounds,map:walk.level,script:walk.script,checkpoints:false,pay:null,async load(G){grounds(G);await Promise.allSettled(coming);}};
