// Hold: tower defence round a control core. The map and the script are in js/hold.js, the turrets in js/turrets.js.
import {holdMap,hold} from '../hold.js';
export default {map:holdMap,script:hold,arrive:{},sounds:/^(turret(Place|Shot|Break)|trap|barrier|wallCut|wallFall|coreLow|scrapGet|ambCargo|ambServer|ambTurbine)/,
  won:'The core held',lost:G=>G.mission.S.dark?'The core went dark':`Scrapped on wave ${G.mission.S.wave+1} of ${G.mission.S.of}`,pay:['The core held',900],feat:G=>['Core left at the end',Math.max(0,G.mission.S.core)]};
