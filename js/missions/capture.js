// Capture the bridge: three rooms, three bosses, then the helm. The script is in js/capture.js, the map in js/levels.js, the view from outside in js/prize.js.
import {cruiser} from '../levels.js';
import {capture} from '../capture.js';
import {fetchPrize} from '../prize.js';
import {clamp} from '../util.js';
export default {
  map:cruiser,script:capture,arrive:{},
  // the hulls for the ending come in while you play
  load:async(G,op)=>{fetchPrize(op);},
  sounds:/^(shipSnap|finalBlast|bigGunFar|torpWarp|lockGo|hullGroan|coolantGo|fighter(Start|Fire)|airRush)$/,
  won:G=>G?.op?.place==='crown'?'The war is over':'Ship captured',pay:['Ship captured',1000],
  feat:G=>['Robots blown into space',clamp(G.stats.space/12,0,1)],
};
