// Bank heist: crack a vault ship and carry a captured star out of it. The ship is in js/heist.js, the story in js/heistrun.js, the star in js/star.js.
import {heistMap} from '../heist.js';
import {heist} from '../heistrun.js';
export default {
  map:heistMap,script:heist,same:true,sounds:/^(lock[TO]|vault|star[LTB]|spotted|gateOpen|hullGroan|airRush|windowDive|finalBlast|coolantGo)/,
  won:'Star stolen',pay:['Star stolen',1500],
  feat:G=>['Robots burned by the star',Math.min(1,(G.stats.star||0)/30)],
};
