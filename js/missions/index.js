// The list of missions. To add one: write js/missions/<name>.js and add one line here. Nothing else needs to change.
// How to write the file is in js/missions/README.md. capture.js is the shortest full example.
//   id      name used in code and tests:  game.play('wreck')
//   type    the mission type it plays on the war map (TYPES in starmap/data.js). Leave it out to keep it off the map
//   places  optional: only these places on the map (ids in starmap/data.js, such as ['pit']). Without it, every place of that type
//   file    loads the mission's code the first time someone plays it, so a new mission does not slow the game's start
import capture from './capture.js';
import {remix,tour} from './places.js';
import {waves,raid,range} from './arena.js';
const LIST=[
  {id:'capture',type:'capture',places:['tin','iron','crown'],def:capture},
  {id:'remix',type:'capture',def:remix},
  {id:'wreck',type:'wreck',file:()=>import('./wreck.js')},
  {id:'ram',type:'ram',file:()=>import('./ram.js')},
  {id:'dinos',type:'arena',places:['pit'],file:()=>import('./dinos.js')},
  {id:'raid',type:'raid',def:raid},
  {id:'survive',def:waves},
  {id:'range',def:range},
  {id:'tour',def:tour},
];
const BY=new Map(LIST.map(m=>[m.id,m]));
// a loaded mission; throws if nobody has loaded it yet
export function mission(id){const m=BY.get(id);if(!m)throw new Error('No mission called '+id);if(!m.def)throw new Error(`Mission ${id} is not loaded yet: use await game.play('${id}')`);return m.def;}
// a mission if its code is already here, or nothing
export const peek=id=>BY.get(id)?.def;
export async function loadMission(id,G){const m=BY.get(id);if(!m)throw new Error('No mission called '+id);if(!m.def)m.def=(await m.file()).default;await m.def.load?.(G);return m.def;}
// which mission a place on the war map plays, or null when it is not built yet. A mission made for one place wins over a general one
export const missionFor=(place,type)=>(LIST.find(m=>m.type===type&&m.places?.includes(place))||LIST.find(m=>m.type===type&&!m.places))?.id||null;
