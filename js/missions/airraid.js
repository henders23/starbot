// A desert outpost under attack from the air. The map and the script are in js/airfield.js, the aircraft in js/air.js.
import {airfield,airraid} from '../airfield.js';
export default {sounds:/^fighter(Start|Fire)$/,map:airfield,script:airraid,opening:'Hold the outpost',won:'Outpost saved',pay:['Outpost saved',1000],feat:G=>['Hull left at the end',Math.max(0,G.player.hp/G.player.max)]};
