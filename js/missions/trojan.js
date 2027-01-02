// Trojan Horse: smuggled aboard as scrap, then out in the middle of the enemy hangar. The script is js/trojan.js, the place js/trojanmap.js, the mob js/crowd.js.
import {trojanMap} from '../trojanmap.js';
import {trojan} from '../trojan.js';
export default {map:trojanMap,script:trojan,sounds:/^(belt|scan|crateBurst|fighter|ambCargo|ambBay|airRush|windowDive|bigGunTurn|finalBlast|thrustGo|lockGo|hullHit|hullGroan)/,
  same:true,won:'Hangar destroyed',lost:G=>G.mission?.S.fled?'Their fighters got away':'Scrapped',pay:['Hangar destroyed',1500],feat:G=>['Fighters stopped on the ground',Math.min(1,(G.stats.grounded||0)/7)]};
