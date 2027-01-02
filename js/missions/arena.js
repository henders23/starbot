// Missions in the survival arena. The scripts are in js/missions.js, the map in js/levels.js.
import {arena} from '../levels.js';
import {survive,range as playground} from '../missions.js';
export const waves={map:arena,script:G=>survive(G),opening:'Hold the arena',checkpoints:false,lost:G=>`Scrapped on wave ${G.mission.S.wave}`};
// a counterattack on a ship you captured: five waves, and it is yours for good
export const raid={map:arena,script:G=>survive(G,5),arrive:{},checkpoints:false,won:'Counterattack beaten',lost:G=>`Scrapped on wave ${G.mission.S.wave} of 5`,pay:['Counterattack beaten',600],feat:G=>['Hull left at the end',Math.max(0,G.player.hp/G.player.max)]};
export const range={map:arena,script:playground,opening:'Go wild',pay:null};
