// Ramming Speed: seize a warship's bridge and drive it into an enemy starbase. The map and script are in js/ram.js, the collision in js/impact.js.
import {ramMap,ram} from '../ram.js';
import {loadStarbase} from '../starbase.js';
export default {
  map:ramMap,script:ram,
  // from the war map the ship can be either kind, so have both ready
  load:async G=>{const k=G.war?.on?['machine','raider']:['machine'],r=await Promise.all([...k.map(k=>G.hull(k)),loadStarbase(G.g)]);if(r.includes(false))throw new Error('The ship did not load');},
  sounds:/^(shipSnap|finalBlast|windowDive|hullGroan|hullHit|ambSpace|thrust(Loop|Go)|airRush)$/,
  won:'Starbase destroyed',lost:G=>G.mission?.S.left<=0?'You went down with the ship':'Scrapped',pay:['Starbase destroyed',1500],
  feat:G=>['Captain destroyed',G.stats.captain?1:0],
};
