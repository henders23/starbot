// Air raid: fighters and a gunship over a desert outpost. The map and script are in js/airfield.js, the aircraft in js/air.js.
import {airfield,airraid} from '../airfield.js';
export default {map:airfield,script:airraid,won:'Outpost held',pay:['Outpost held',1200],opening:'Hold the outpost',feat:G=>['Hull left at the end',Math.max(0,G.player.hp/G.player.max)]};
