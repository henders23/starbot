// The Pit: raptors, the Ram and the Tyrant. The script and the map are in js/dinopit.js.
import {pit,dinos} from '../dinopit.js';
import {loadDinos} from '../dinos.js';
export default {load:loadDinos,sounds:/^(rex|rap[SCPD]|ram[SRHAD]|furnace|partOff|ambPit|crowd)/,map:pit,script:dinos,arrive:{},won:'Pit cleared',lost:G=>`Scrapped in round ${G.mission.S.i+1} of 3`,pay:['Pit cleared',1500],feat:G=>['Hull left at the end',Math.max(0,G.player.hp/G.player.max)]};
