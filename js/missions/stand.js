// Last stand: hold three rings of wall for as long as you can. The map and the script are in js/stand.js, the walls and guns in js/turrets.js.
import {standMap,stand} from '../stand.js';
import {grounds} from '../places/index.js';
import {coming} from '../places/parts.js';
const name=()=>({ridge:'Rust Ridge',bye:'Long Goodbye',light:'Last Light'})[window.game?.op?.place]||'The ridge';
export default {map:standMap,script:stand,sounds:/^(turret(Shot|Break)|barrier|wallFall|transportGo|hordeLoop|countUp|flak|rex|furnace|partOff|ambDesert|ambCity|musStand)/,
  async load(G){grounds(G);await Promise.allSettled(coming);G.air.ready();const{loadDinos}=await import('../dinos.js');await loadDinos(G);},
  // it always falls. What counts is how many they lost taking it, so the pay goes up with the count
  get won(){const G=window.game;return`${name()} fell. ${G.stats.kills} scrapped`;},
  lost:G=>G.mission.S.away?'Scrapped':'Gone before anybody got away',
  get pay(){const n=window.game?.stats?.kills||0;return['Made them pay',Math.round(1000*(.5+Math.min(1,n/600)))];},
  feat:G=>['Transports away',G.mission.S.away/4]};
