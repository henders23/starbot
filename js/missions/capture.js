// Capture the bridge: three rooms, three bosses. The script is in js/missions.js, the map in js/levels.js.
import {cruiser} from '../levels.js';
import {capture} from '../missions.js';
import {clamp} from '../util.js';
export default {
  map:cruiser,script:capture,arrive:{},
  won:'Ship captured',pay:['Ship captured',1000],
  feat:G=>['Robots blown into space',clamp(G.stats.space/12,0,1)],
};
