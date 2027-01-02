// Break-in: chase a ship, cut your way in, rob the vault past hundreds of sleeping robots, get out before it jumps. The code is in js/breakin.js.
import {breakinMap,breakin,hullOf} from '../breakin.js';
import {PART} from '../actors.js';
export default{map:breakinMap,script:breakin,sounds:/^(clampOn|cut(Loop|Done)|debrisBy|spotted|vaultOpen|scan(By|Near)|flak|bigGunFar|thrust|air(Rush|Back)|hull|turretFire|ambSpace|ambCargo|torpWarp|finalBlast|podBreak|mapOpen)/,
  load:async(G,op)=>{if(!await G.hull(hullOf(op)))throw new Error('The ship did not load');
    G.ui.bossScan('dread',G.ui.bossParts(Object.fromEntries(Object.entries(PART.dread).map(([k,q])=>[k,{...q,k,max:1}]))));},
  won:'Got away with it',lost:G=>G.stats.lost||'Scrapped',pay:['Vault robbed',900],feat:G=>['No alarm until the vault opened',G.stats.ghost&&!G.stats.seen?1:0],
  rooms:()=>[['Stores','Cut in here to start quietly'],['Robot hall','Hundreds of them, asleep. Walk softly'],['Vault','A prototype worth the trouble'],['Guard room','Cut in here if you like noise']]};
