// Planetfall: drop from orbit, silence the great gun, turn it on the ship that covered it. Everything is in js/planetfall.js.
import {planetMap,planetScript,loadPlanet} from '../planetfall.js';
export default {map:planetMap,script:planetScript,load:loadPlanet,sounds:/^(dropLoop|flak|bigGun|warship|torp|amb(Scrap|Lava|Ice)|geyser|barrier|turret|hullGroan|finalBlast)/,won:'The gun is silent',pay:['Gun silenced',1200],feat:G=>['Shells on target',G.stats.shells?Math.min(1,(G.stats.shellHits||0)/G.stats.shells):0]};
