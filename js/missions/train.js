// Runaway train: fight along the roofs of a cargo convoy at full speed, car by car. The map, the script and the boss are in js/train/.
import {trainMap} from '../train/cars.js';
import {script} from '../train/script.js';
import {loadConductor} from '../train/conductor.js';
export default {same:true,map:trainMap,script,load:async G=>loadConductor(G),/* the torpedo comes after the opening, see js/train/script.js */sounds:/^(train|gantryBy|uncouple|carCrash|furnaceUp)/,opening:'Runaway train',won:'Convoy stopped',
  lost:G=>G.player.y<-3?'Lost over the side':`Scrapped on car ${Math.min(9,G.mission.S.car+1)} of 9`,pay:['Convoy stopped',1500],feat:G=>['Cars cut loose',Math.min(1,(G.stats.cars||0)/9)]};
