// Kaiju rampage: for one mission you are the giant, flattening a shipyard city. Everything is in js/kaiju/ (start with play.js).
import {kaijuMap,kaiju} from '../kaiju/play.js';
export default {
  map:kaijuMap,script:kaiju,load:async G=>{if(!(await Promise.all([G.hull('escort'),G.hull('raider')])).every(Boolean))throw new Error('The warships did not load');},
  sounds:/^(kai|towerCrush|rival|musKaiju|ambHarbour|warshipFall|golFall|golStep|golShake|golFar|golKnee|golHeart|shipSnap|flak|turretShot|fighter)/,
  same:true,won:'City flattened',pay:['City flattened',1500],
  feat:G=>[`${Math.round((G.stats.flat||0)*100)}% flattened by hand`,(G.stats.flat||0)/.6],
};
