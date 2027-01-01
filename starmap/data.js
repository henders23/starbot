// Campaign data and rules. No drawing here, so the game can reuse this file as it is.
export const TYPES={
  capture:{n:'Capture',verb:'Take the ship',xp:1000,beats:['Board through the launch bay','Fight room by room, a boss at the end of each','Break the captain apart on the bridge','The ship joins your fleet'],
    awe:'The captain rips out the bridge window rather than surrender.',note:'Already playable: this is the three-room mission you have now.'},
  defend:{n:'Hold',verb:'Hold the line',xp:900,beats:['Quiet minute: place turrets, barricades and explosive traps','Waves come down every corridor, and you fight among your turrets','They cut through a wall, so your best spot stops being safe','A boss arrives with the last wave'],
    awe:'The wall behind you starts to glow, and there is no safe side any more.',note:'Turrets hold a lane while you wreck another. Scrap they drop buys more turrets mid-wave.'},
  wreck:{n:'Wreck',verb:'Blow it up',xp:1200,beats:['Start loud: everything you break adds to the damage bill','Reach the target and the reactor goes critical','Ninety seconds, decks collapsing, gravity failing','Dive through a window and thrust clear of the blast'],
    awe:'You turn round in open space and watch two kilometres of ship come apart.',note:'Staying longer pays more XP, if you dare.'},
  infiltrate:{n:'Break-in',verb:'Cut your way in',xp:900,beats:['Start far behind and chase it through debris and gunfire','Clamp on and cut a hole: where you cut decides which room you land in','Do the job inside before the alarm brings everyone','Get back to your hole, or make a new one'],
    awe:'The ship is a light in the distance. Then it fills the sky.',note:'Quiet is a bonus and never a rule. If you are spotted it turns into a loud fight.'},
  maze:{n:'Labyrinth',verb:'Get out from under it',xp:1100,beats:['The lights are out and every corridor looks the same','One enormous mechanical spider with miniguns hunts you, straight through the walls','Guns only slow it down, so look for something heavier','Lure it under a cargo lift, past a reactor or into an airlock, and spring it'],
    awe:'The wall you are hiding behind is lifted away by a leg.',note:'It takes two traps to kill it, and each works once.'},
  trojan:{n:'Trojan Horse',verb:'Ship yourself in',xp:1500,beats:['You are a crate of scrap on a conveyor. Peek out and hold still','Inspectors scan the crates, closer every time','Pick your second and burst out in the middle of their hangar','Wreck the place with their own fighters before they can launch'],
    awe:'Two minutes of silence, then the whole hangar turns round at once.',note:'You choose when to burst. The longer you wait, the more of them are standing close.'},
  train:{n:'Runaway train',verb:'Take the convoy',xp:1500,beats:['Land on the last car of a cargo convoy at full speed','Fight forward along the roofs, and duck when the gantries come','Uncouple cars with enemies still on them','Reach the engine before the jump point does'],
    awe:'The convoy jumps to light speed with you standing on the roof.',note:'Anyone you knock off the side is gone, and so are you if you miss a gap.'},
  zombie:{n:'Zombie ship',verb:'Keep them dead',xp:1500,beats:['A drifting ship, full of robots that were already scrapped','Shoot one down and it gets back up, missing whatever you shot off','Crush them, melt them or space them: only pieces stay dead','Burn out the virus at its core while the whole ship crawls after you'],
    awe:'The room you just cleared stands up behind you.',note:'Explosions, saw blades and broken windows beat bullets here.'},
  kraken:{n:'The Kraken',verb:'Save your ship',xp:1500,beats:['Something wraps itself round your own ship','Arms punch through the hull, each in a different room','Blow an arm off at the joint and throw it back out of the hole','Go outside and put everything you have into the eye'],
    awe:'The windows go dark. Then the dark opens an eye.',note:'Every arm you leave keeps crushing. Lose too many rooms and the ship goes.'},
  arena:{n:'Gladiator',verb:'Win the crowd',xp:1500,beats:['Captured, disarmed and dropped in a pit in front of ten thousand robots','The crowd throws you weapons, and better ones if you show off','The floor changes every round: blades, lava, no gravity','Beat the champion, then turn your guns on the crowd’s owner'],
    awe:'The last gate opens, and the champion is a boss you already killed.',note:'Killing with traps, throws and dives fills the crowd meter.'},
  franken:{n:'Patchwork',verb:'Kill it for good',xp:2000,beats:['The captain fights like any boss, and dies quickly','Then it drags itself together from the wreckage you left','It wears what you shot off: your saw victims give it blades','Starve it. Burn the scrap before it can use it'],
    awe:'It stands up wearing the arms of every robot you just shot.',note:'How you fight decides what you face, so no two goes are the same.'},
  heist:{n:'Bank heist',verb:'Rob the vault',xp:1500,beats:['Crack three locks while the guards come in waves','Open the vault and pick up the loot','It is so heavy that you can’t dive, and so bright that everyone sees you','Carry it out, or throw it at them and run to pick it up'],
    awe:'The door opens, and inside is a captured star. You have to carry it.',note:'The star burns whatever you hold it near, which makes it the best weapon you own.'},
  goliath:{n:'David and Goliath',verb:'Climb it',xp:1500,beats:['A walking war machine the size of a tower crosses the docks','Bring it to one knee, then climb while it tries to shake you off','Cut in through the back and fight down through its insides','Blow the heart and ride the wreck as it falls'],
    awe:'What you took for a building takes a step.',note:'Everything it treads on breaks for real, including your cover.'},
  kaiju:{n:'Kaiju rampage',verb:'Be the monster',xp:1500,beats:['They plug you into the biggest robot ever built','Warships come up to your knee. Swat them, grab them, throw them','Flatten the station district by district','Something your own size gets up on the far side'],
    awe:'You look down, and the warships are the size of your hand.',note:'For one mission nothing can stop you. Then something can.'}};
export const GUNS=['Twin Hornets','Breaker','Skewer','Thresher','Sunlance','Yoink','Buzzkill','Event Horizon','Turncoat','Disco Fever'];
export const DEF={escorts:['Escorts','Half as many reinforcements'],shields:['Shields','The boss starts without its shield'],guns:['Hull guns','Nothing shoots you on the way in'],alarm:['Alarm','The first room is caught off guard']};
const n=(id,name,h,x,z,y,types,from,o)=>({id,name,hull:h.split(':')[0],len:+h.split(':')[1],x,z,y,types,from,...o});
export const SECTORS=[
  {name:'Scrapyard Reach',hue:0,nodes:[
    n('tin','Tin Whistle','frigate:620',-8.4,.3,.3,['capture','wreck'],[],{threat:1,what:'A lone patrol frigate. A good first fight.',ship:['Covering fire','Call in one strike from outside the hull per mission']}),
    n('depot','Depot Nine','station:1400',-4.5,-3.1,.7,['defend'],['tin'],{threat:2,what:'Your first foothold. They want it back.',gun:1,cut:'escorts'}),
    n('mule','Grey Mule','freighter:1100',-4.5,3.2,-.3,['infiltrate'],['tin'],{threat:2,what:'A supply ship already running for the jump point.',gun:2,cut:'alarm'}),
    n('margin','Fat Margin','freighter:1300',-.3,-3.3,.2,['capture','wreck'],['depot'],{threat:3,what:'Loaded with ammunition. Handle with care, or don’t.',ship:['Full magazines','Start every mission with full ammo and three extra grenades'],cut:'guns'}),
    n('lamp','Lamplighter','platform:900',-.3,3.3,.5,['maze'],['mule'],{threat:3,what:'The shield relay for the sector. Nobody aboard has answered for a week.',gun:3,cut:'shields'}),
    n('gift','Gift Horse','carrier:1900',3.7,-2.9,.4,['trojan'],['margin'],{threat:3,what:'A carrier that buys scrap and never checks the crates.'}),
    n('mile','Long Mile','train:2400',3.7,3.1,-.1,['train'],['lamp','margin'],{threat:3,what:'Nine cargo cars, one engine, no brakes.'}),
    n('iron','Ironmonger','cruiser:2600',8.4,.1,.2,['capture'],['gift','mile'],{threat:4,flag:true,what:'The sector flagship.',boss:'The Foreman'})]},
  {name:'The Long Dark',hue:1,nodes:[
    n('cold','Cold Open','frigate:700',-8.4,-.4,.2,['infiltrate'],[],{threat:3,what:'Lights off, engines on. It hasn’t seen you yet.',gun:4}),
    n('nurse','Night Nurse','freighter:1200',-4.5,3.1,.5,['zombie'],['cold'],{threat:3,what:'A repair ship whose repairs got out of hand.',cut:'escorts'}),
    n('gate','Halfway Gate','gate:1900',-4.5,-3.2,-.2,['defend'],['cold'],{threat:3,what:'The only way through. Everyone wants it.',gun:5,cut:'shields'}),
    n('hive','Hornet Hive','carrier:2100',-.3,3.3,.2,['capture','wreck'],['nurse'],{threat:4,what:'A carrier with its bay doors open.',ship:['Boarding party','Two friendly robots fight beside you'],cut:'guns'}),
    n('anvil','Anvil','platform:1100',-.3,-3.3,.6,['wreck','infiltrate'],['gate'],{threat:4,what:'A gun platform built to stop ships. Not robots.',gun:6,cut:'alarm'}),
    n('deep','Deep Water','kraken:1500',3.8,3,.1,['kraken'],['hive'],{threat:4,what:'An empty patch of space. Your ship stops here for repairs.'}),
    n('pit','The Pit','ring:1700',3.8,-3,.3,['arena'],['anvil','hive'],{threat:4,what:'They put on a show here every night. Tonight it is you.'}),
    n('knife','Long Knife','knife:3200',8.4,-.1,.2,['franken'],['deep','pit'],{threat:5,flag:true,what:'The sector flagship, with a captain that won’t stay dead.',boss:'The Patchwork'})]},
  {name:'Crown Fleet',hue:2,nodes:[
    n('dog','Guard Dog','platform:1000',-8.4,.3,.4,['capture','wreck'],[],{threat:4,what:'The outer picket of the enemy home fleet.',ship:['Rail turrets','Place railgun turrets in Hold missions']}),
    n('twin','Bad Twin','frigate:680',-4.5,-3,.2,['capture','wreck'],['dog'],{threat:4,what:'Same class as your first prize, much worse temper.',ship:['Second battery','Call in one more strike per mission'],cut:'escorts'}),
    n('vault','The Vault','station:1800',-4.5,3.2,-.1,['heist'],['dog'],{threat:4,what:'The richest ship in the fleet keeps one thing in its safe.',gun:7,cut:'shields'}),
    n('bell','Last Bell','gate:2200',-.3,-3.4,.6,['defend'],['twin'],{threat:5,what:'The longest hold in the campaign.',gun:8,cut:'guns'}),
    n('wake','Wide Awake','carrier:2400',-.3,3.3,.1,['maze','infiltrate'],['vault'],{threat:5,what:'Something down below never sleeps.',gun:9,cut:'alarm'}),
    n('tall','Tall Order','walker:400',3.8,-3.1,.2,['goliath'],['bell'],{threat:5,what:'The home docks, and the thing that guards them.'}),
    n('big','Big Day','ring:3000',3.8,3.1,-.1,['kaiju'],['wake','bell'],{threat:5,what:'A whole station, and something huge to hit it with.'}),
    n('crown','Crown of Scrap','crown:5000',8.5,.1,.3,['capture'],['tall','big'],{threat:5,flag:true,what:'The last ship.',boss:'The Dreadnought'})]}];
export const TOTAL=SECTORS.reduce((a,s)=>a+s.nodes.length,0);
export const NODE={};SECTORS.forEach((s,i)=>s.nodes.forEach(q=>{q.sec=i;NODE[q.id]=q;}));
export const RAID=2; // missions you can fly before a counterattack takes the ship back

export const fresh=()=>({sec:0,at:null,seen:{},did:{},ships:{},raid:{},safe:{},guns:[0],xp:0});
export const secOpen=(S,i)=>i===0||!!S.seen[SECTORS[i-1].nodes.find(q=>q.flag).id];
export const unlocked=(S,q)=>secOpen(S,q.sec)&&(!q.from.length||q.from.some(f=>S.seen[f]));
// what state a place on the map is in
export function status(S,q){
  if(S.raid[q.id])return'raid';if(S.ships[q.id])return'mine';
  if(S.did[q.id]==='lost')return'open';if(S.did[q.id])return S.did[q.id]==='wreck'?'wrecked':'done';
  return unlocked(S,q)?'open':'locked';}
export const typesOf=(S,q)=>S.raid[q.id]?['defend']:q.types;
export const cuts=(S,i)=>SECTORS[i].nodes.filter(q=>q.cut&&S.seen[q.id]).map(q=>q.cut);
// experience for a win, before bonuses of up to half as much again
export const xpFor=(q,t)=>(t==='raid'?600:q.flag?2000:TYPES[t].xp)*(1+q.sec*.25);
// win a mission; returns the new state and what to tell the player
export function win(S0,q,type){const S=structuredClone(S0),msg=[];let got=0;
  if(S.raid[q.id]){delete S.raid[q.id];S.safe[q.id]=1;got=xpFor(q,'raid');msg.push(`${q.name} is safe, and yours for good.`);}
  else{const first=!S.seen[q.id];S.seen[q.id]=1;S.did[q.id]=type;got=xpFor(q,type)*(first?1:.5);
    if(first&&q.gun&&!S.guns.includes(q.gun)){S.guns.push(q.gun);msg.push(`New gun: ${GUNS[q.gun]}.`);}
    if(first&&q.cut)msg.push(`Flagship loses its ${DEF[q.cut][0].toLowerCase()}.`);
    if(type==='capture'){S.ships[q.id]=1;if(!q.flag)S.raid[q.id]=RAID+1;else S.safe[q.id]=1;}
    if(q.flag)msg.push(q.sec<2?`Sector clear. ${SECTORS[q.sec+1].name} is open.`:'Campaign complete.');}
  for(const id in S.raid){if(id===q.id&&S.raid[id]===RAID+1){S.raid[id]=RAID;msg.push(`${q.name} joins your fleet. They want it back.`);continue;}
    if(--S.raid[id]<=0){delete S.raid[id];delete S.ships[id];S.did[id]='lost';msg.push(`${NODE[id].name} was lost. You can capture it again.`);}}
  S.at=q.id;S.xp+=got;msg.unshift(`+${got.toLocaleString('en-US')} XP.`);return{S,msg};}
