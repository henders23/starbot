// Wreck the warship: break a 620 m raider apart and get off it. The map and script are in js/wreck.js.
import {wreckMap,wreck} from '../wreck.js';
import {fetchEscort} from '../escort.js';
export default {
  map:wreckMap,script:wreck,load:async G=>{if(!await G.hull('raider'))throw new Error('The ship did not load');await Promise.race([fetchEscort(),new Promise(r=>setTimeout(r,4000))]);},
  won:'Ship destroyed',pay:['Ship destroyed',1200],
  feat:G=>['Both wings torn off',(G.stats.wings||0)>1?1:0],
};
