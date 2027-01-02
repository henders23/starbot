// David and Goliath: a tower in the enemy capital gets up and walks. Break its legs, climb it, and kill it from inside.
// The level is js/goliath/map.js, the script js/goliath/script.js. The walking rig (js/giants.js) and city (js/city.js) are for any mission.
import {goliathMap} from '../goliath/map.js';
import {script} from '../goliath/script.js';
export default {map:goliathMap,script,same:true,arrive:{outdoor:true},sounds:/^(gol|ambCapital|ambCity|towerCrush|hullGroan|finalBlast|turretFire|reactorLoop|bigGun|coolantGo|coreOpen|deckOpen|beam|airRush|novaFire|fighterStart)/,
  won:'Goliath destroyed',lost:G=>G.mission?.S.ph==='ride'?'You went down with it':'Scrapped',pay:['War machine destroyed',1500],feat:G=>['Hull left at the end',Math.max(0,G.player.hp/G.player.max)]};
