// Missions made of waves (js/waves.js), and the weapons playground. The arena map is in js/levels.js.
import {arena} from '../levels.js';
import {range as playground} from '../missions.js';
import {survive,raid as attack,raidMap} from '../waves.js';
import {loadDinos} from '../dinos.js';
import {fetchPrize} from '../prize.js';
export const waves={map:arena,script:G=>survive(G),load:loadDinos,opening:'Hold the hangar',checkpoints:false,lost:G=>`Scrapped on wave ${G.mission.S.wave}`};
// a counterattack on a ship you captured: five waves in two of its rooms, and it is yours for good
export const raid={map:raidMap,script:attack,arrive:{},load:async(G,op)=>{fetchPrize(op);},sounds:/^(clampOn|torp(Fall|Hit)|shipSnap|finalBlast|bigGunFar)$/,won:'Counterattack beaten',lost:G=>`Scrapped on wave ${G.mission.S.wave} of 5`,pay:['Counterattack beaten',600],feat:G=>['Ship left in one piece',G.stats.hull??0]};
export const range={map:arena,script:playground,opening:'Go wild',pay:null};
