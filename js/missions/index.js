// The list of missions. To add one: write js/missions/<name>.js and add one line here. Nothing else needs to change.
// How to write the file is in js/missions/README.md. capture.js is the shortest full example.
//   id      name used in code and tests:  game.play('wreck')
//   type    the mission type it plays on the war map (TYPES in starmap/data.js). Leave it out to keep it off the map
//   quick   optional: [name, one line] puts it in the Quick battle list on the start screen
//   places  optional: only these places on the map (ids in starmap/data.js, such as ['pit']). Without it, every place of that type
//   file    loads the mission's code the first time someone plays it, so a new mission does not slow the game's start
import capture from './capture.js';
import {remix,tour} from './places.js';
import {waves,raid,range} from './arena.js';
const LIST=[
  {id:'capture',quick:['Capture the bridge', 'Three rooms, two sub-bosses, one Dreadnought'],type:'capture',places:['tin','iron','crown'],def:capture},
  {id:'remix',quick:['Board a new ship', 'Three rooms, laid out differently each time'],type:'capture',def:remix},
  {id:'wreck',quick:['Wreck the warship', 'Tear it apart, piece by piece, then get out'],type:'wreck',file:()=>import('./wreck.js')},
  {id:'ram',quick:['Ramming Speed','Steal a warship, aim it at a starbase, get off in time'],type:'ram',file:()=>import('./ram.js')},
  {id:'planetfall',quick:['Planetfall','Fall through the flak, take the giant gun, turn it on them'],type:'drop',file:()=>import('./planetfall.js')},
  {id:'kraken',quick:['The Kraken','Something is wrapped round your ship. Cut it off, arm by arm'],type:'kraken',file:()=>import('./kraken.js')},
  {id:'goliath',quick:['David and Goliath','Climb a walking war machine and tear it apart from inside'],type:'goliath',file:()=>import('./goliath.js')},
  {id:'breakin',quick:['Break-in','Chase a ship, cut your way in, rob the vault'],type:'infiltrate',file:()=>import('./breakin.js')},
  {id:'hold',quick:['Hold the core','Build turrets, block the corridors, break every wave'],type:'defend',file:()=>import('./hold.js')},
  {id:'stand',quick:['Last stand','Three walls, four transports, and no way to win'],type:'stand',file:()=>import('./stand.js')},
  {id:'maze',quick:['The Labyrinth','One enormous spider, and your guns only slow it down'],type:'maze',places:['lamp'],file:()=>import('./maze.js')},
  {id:'zombie',quick:['Zombie ship','Whatever you shoot gets back up. Wreck it beyond repair'],type:'zombie',file:()=>import('./zombie.js')},
  {id:'trojan',quick:['Trojan Horse','Ride in as scrap, burst out in their hangar'],type:'trojan',file:()=>import('./trojan.js')},
  {id:'kaiju',quick:['Kaiju rampage','You are the giant. Flatten a whole city'],type:'kaiju',file:()=>import('./kaiju.js')},
  {id:'kennels',quick:['The Kennels','A raptor pack in the dark. Ring the dinner bell, if you dare'],type:'maze',places:['wake'],file:()=>import('./kennels.js')},
  {id:'gladiator',quick:['Gladiator','Dropped unarmed in a pit. Win the crowd and it throws you guns'],type:'arena',file:()=>import('./gladiator.js')},
  {id:'heist',quick:['Bank heist','Crack the vault, then carry a star out of it'],type:'heist',file:()=>import('./heist.js')},
  {id:'dinos',quick:['Dinosaur pit', 'A raptor pack, the Ram and the Tyrant'],file:()=>import('./dinos.js')},
  {id:'train',quick:['Runaway train','Nine cargo cars, one engine, no brakes'],type:'train',file:()=>import('./train.js')},
  {id:'franken',quick:['Patchwork','Kill the captain. Then burn what it is rebuilding itself from'],type:'franken',file:()=>import('./franken.js')},
  {id:'raid',type:'raid',def:raid},
  {id:'airraid',quick:['Air raid','Fighters and a gunship over a desert outpost'],file:()=>import('./airraid.js')},
  {id:'survive',quick:['Survive the waves', 'Hold the arena and pick upgrades'],def:waves},
  {id:'range',quick:['Weapons playground', 'All ten guns, endless ammo, no dying'],def:range},
  {id:'tour',quick:['Walk the new places', 'Visit all nine and wreck them'],def:tour},
];
export const QUICK=LIST.filter(m=>m.quick);
const BY=new Map(LIST.map(m=>[m.id,m]));
// a loaded mission; throws if nobody has loaded it yet
export function mission(id){const m=BY.get(id);if(!m)throw new Error('No mission called '+id);if(!m.def)throw new Error(`Mission ${id} is not loaded yet: use await game.play('${id}')`);return m.def;}
// a mission if its code is already here, or nothing
export const peek=id=>BY.get(id)?.def;
export async function loadMission(id,G,op){const m=BY.get(id);if(!m)throw new Error('No mission called '+id);if(!m.def)m.def=(await m.file()).default;await m.def.load?.(G,op);return m.def;}
// which mission a place on the war map plays, or null when it is not built yet. A mission made for one place wins over a general one
export const missionFor=(place,type)=>(LIST.find(m=>m.type===type&&m.places?.includes(place))||LIST.find(m=>m.type===type&&!m.places))?.id||null;
