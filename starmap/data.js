// Campaign data and rules. No drawing here, so the game can reuse this file as it is.
export const TYPES={
  capture:{n:'Capture',verb:'Take the ship',goal:'Take the ship without blowing it up.',xp:1000,beats:['Board through the launch bay','Fight room by room, a boss at the end of each','Break the captain apart on the bridge','The ship joins your fleet'],
    awe:'The captain rips out the bridge window rather than surrender.',note:'Every captured ship helps you, but they will come to take it back.'},
  defend:{n:'Hold',verb:'Hold the line',goal:'Keep the control core running until the last wave breaks.',aims:[['Hold the core', 'If it goes dark, the place is lost', [0, 0, 0]], ['Block the corridors', 'Turrets and traps on every way in', [0.26, 0.02, 0.02]], ['Kill the boss', 'It lands with the last wave', [-0.24, 0.06, 0]]],xp:900,beats:['Quiet minute: place turrets, barricades and explosive traps','Waves come down every corridor, and you fight among your turrets','They cut through a wall, so your best spot stops being safe','A boss arrives with the last wave'],
    awe:'The wall behind you starts to glow, and there is no safe side any more.',note:'Turrets hold a lane while you wreck another. Scrap they drop buys more turrets mid-wave.'},
  wreck:{n:'Wreck',verb:'Blow it up',goal:'Destroy the ship, and be outside it when it goes.',xp:1200,beats:['Start loud: everything you break adds to the damage bill','Reach the target and the reactor goes critical','Ninety seconds, decks collapsing, gravity failing','Dive through a window and thrust clear of the blast'],
    awe:'You turn round in open space and watch two kilometres of ship come apart.',note:'Staying longer pays more XP, if you dare.'},
  infiltrate:{n:'Break-in',verb:'Cut your way in',goal:'Get in, take what’s in the vault, and get out.',xp:900,beats:['Start far behind and chase it through debris and gunfire','Clamp on and cut a hole: where you cut decides which room you land in','Do the job inside before the alarm brings everyone','Get back to your hole, or make a new one'],
    awe:'The ship is a light in the distance. Then it fills the sky.',note:'Quiet is a bonus and never a rule. If you are spotted it turns into a loud fight.'},
  maze:{n:'Labyrinth',verb:'Get out from under it',goal:'Kill the spider. It takes two traps.',xp:1100,beats:['The lights are out and every corridor looks the same','One enormous mechanical spider with miniguns hunts you, straight through the walls','Guns only slow it down, so look for something heavier','Lure it under a cargo lift, past a reactor or into an airlock, and spring it'],
    awe:'The wall you are hiding behind is lifted away by a leg.',note:'It takes two traps to kill it, and each works once.'},
  trojan:{n:'Trojan Horse',verb:'Ship yourself in',goal:'Destroy their fighters before they can launch.',xp:1500,beats:['You are a crate of scrap on a conveyor. Peek out and hold still','Inspectors scan the crates, closer every time','Pick your second and burst out in the middle of their hangar','Wreck the place with their own fighters before they can launch'],
    awe:'Two minutes of silence, then the whole hangar turns round at once.',note:'You choose when to burst. The longer you wait, the more of them are standing close.'},
  train:{n:'Runaway train',verb:'Take the convoy',goal:'Reach the engine and stop the convoy.',aims:[['Last car', 'Land here and get your balance', [-0.47, 0.05, 0]], ['Cargo cars', 'Uncouple them behind you', [-0.05, 0.05, 0]], ['The engine', 'Stop it, or ride it through the jump', [0.43, 0.06, 0]]],xp:1500,beats:['Land on the last car of a cargo convoy at full speed','Fight forward along the roofs, and duck when the gantries come','Uncouple cars with enemies still on them','Reach the engine before the jump point does'],
    awe:'The convoy jumps to light speed with you standing on the roof.',note:'Anyone you knock off the side is gone, and so are you if you miss a gap.'},
  zombie:{n:'Zombie ship',verb:'Keep them dead',goal:'Burn out the virus that keeps waking them up.',xp:1500,beats:['A drifting ship, full of robots that were already scrapped','Shoot one down and it gets back up, missing whatever you shot off','Crush them, melt them or space them: only pieces stay dead','Burn out the virus at its core while the whole ship crawls after you'],
    awe:'The room you just cleared stands up behind you.',note:'Explosions, saw blades and broken windows beat bullets here.'},
  kraken:{n:'The Kraken',verb:'Save your ship',goal:'Get the thing off your ship.',xp:1500,beats:['Something wraps itself round your own ship','Arms punch through the hull, each in a different room','Blow an arm off at the joint and throw it back out of the hole','Go outside and put everything you have into the eye'],
    awe:'The windows go dark. Then the dark opens an eye.',note:'Every arm you leave keeps crushing. Lose too many rooms and the ship goes.'},
  arena:{n:'Gladiator',verb:'Win the crowd',goal:'Survive the pit and win the crowd.',aims:[['The pit', 'Live through four rounds', [0, -0.02, 0]], ['The crowd', 'Show off and they throw you guns', [0.27, 0.06, 0.27]], ['The owner’s box', 'Your last target', [-0.38, 0.08, 0]]],xp:1500,beats:['Captured, disarmed and dropped in a pit in front of ten thousand robots','The crowd throws you weapons, and better ones if you show off','The floor changes every round: blades, lava, no gravity','Beat the champion, then turn your guns on the crowd’s owner'],
    awe:'The last gate opens, and the champion is a boss you already killed.',note:'Killing with traps, throws and dives fills the crowd meter.'},
  franken:{n:'Patchwork',verb:'Kill it for good',goal:'Kill the captain, and make sure it stays dead.',xp:2000,beats:['The captain fights like any boss, and dies quickly','Then it drags itself together from the wreckage you left','It wears what you shot off: your saw victims give it blades','Starve it. Burn the scrap before it can use it'],
    awe:'It stands up wearing the arms of every robot you just shot.',note:'How you fight decides what you face, so no two goes are the same.'},
  heist:{n:'Bank heist',verb:'Rob the vault',goal:'Steal the star and carry it out.',xp:1500,beats:['Crack three locks while the guards come in waves','Open the vault and pick up the loot','It is so heavy that you can’t dive, and so bright that everyone sees you','Carry it out, or throw it at them and run to pick it up'],
    awe:'The door opens, and inside is a captured star. You have to carry it.',note:'The star burns whatever you hold it near, which makes it the best weapon you own.'},
  goliath:{n:'David and Goliath',verb:'Climb it',goal:'Bring down the walking war machine.',aims:[['The knee', 'Break it to bring the machine down', [0.3, 0.05, 0.2]], ['The hatch', 'Climb up and cut your way in', [-0.1, 0.42, 0]], ['The heart', 'Blow it and ride the wreck down', [0.06, 0.26, 0.04]]],xp:1500,beats:['A walking war machine the size of a tower crosses the city','Bring it to one knee, then climb while it tries to shake you off','Cut in through the back and fight down through its insides','Blow the heart and ride the wreck as it falls'],
    awe:'What you took for a building takes a step.',note:'Everything it treads on breaks for real, including your cover.'},
  kaiju:{n:'Kaiju rampage',verb:'Be the monster',goal:'Flatten the shipyard city.',aims:[['The shipyards', 'Knock down every crane and tower', [0.62, 0.06, 0.3]], ['The fleet', 'Swat the warships, or throw them', [0.34, 0.5, -0.3]], ['Your own size', 'It gets up on the far side', [-0.9, 0.3, -0.55]]],xp:1500,beats:['They plug you into the biggest robot ever built','Warships come up to your knee. Swat them, grab them, throw them','Flatten the city street by street, and every ship it was building','Something your own size gets up on the far side'],
    awe:'You look down, and the warships are the size of your hand.',note:'For one mission nothing can stop you. Then something can.'},
  stand:{n:'Last stand',verb:'Make them pay',goal:'Kill as many as you can before the place falls.',aims:[['Hold the wall','It will break. Make that expensive',[.2,.08,.1]],['Fall back','Three lines, each smaller than the last',[0,.1,0]],['The last transport','Every minute you last, more get away',[-.24,.09,-.1]]],xp:1000,beats:['You can’t win this one. The only question is how many you take with you','They come from every side, and each wave is bigger','The wall breaks, so you fall back to a smaller one','The last transport leaves. You stay, and the count keeps climbing'],
    awe:'The horizon moves. Then you see that the horizon is them.',note:'Your best count is kept. Every stand also holds up the enemy, so captured ships get one more mission before a counterattack.'},
  ram:{n:'Ramming Speed',verb:'Ram their starbase',goal:'Fly the ship into the starbase, and don’t be aboard when it hits.',xp:1300,beats:['Fight your way to the control panel on the bridge','Take the helm, point her at the starbase and give it full thrusters','Smash the controls so nobody can turn her','Get off while the crew panics and the starbase fills every window'],
    awe:'You float in silence and watch two kilometres of warship go into a starbase, nose first.',note:'The starbase is gone from the map for good, and nobody is left nearby to take your ships back.'},
  drop:{n:'Planetfall',verb:'Take the guns',goal:'Silence the gun that is shooting down your fleet.',aims:[['The flak line','Clear it or nobody else lands',[.42,.06,.3]],['The gun','Fight up through the mounting',[0,.16,0]],['The firing room','Turn it round and use it on them',[-.08,.3,.02]]],xp:1200,beats:['Fall through the flak with your own fleet burning above you','Land in the trenches and break the flak line','Climb the gun while it is still firing','Turn it round and shoot down the ship that was covering it'],
    awe:'You fire the biggest gun on the planet, and a warship falls out of the sky towards you.',note:'The warship lands on the battlefield, so pick your moment and then run.'}};
// what a place's mission says on the map: the type's own words, unless the place has better ones (q.as)
export const words=(q,t,raid)=>({...TYPES[t],...(raid?RAIDED:q.as?.[t])});
const RAIDED={n:'Counterattack',goal:'Hold on to the ship you captured.',aims:[['The first room they board','Hold it for two waves, then run to the next',[0,.05,0]]],beats:['They board from every side while the alarm is still going','Five waves with a different trouble in each: fire, no light, no gravity','Halfway through they cut in further along, and you have to beat them there','Beat the fifth wave and the ship is yours for good'],awe:'The lights go out and the whole room starts to glow.',note:'Lose and nothing is gone yet. You can try again until time runs out.'};
export const GUNS=['Twin Hornets','Breaker','Thresher','Sunlance','Skewer','Buzzkill','Yoink','Event Horizon','Turncoat','Disco Fever'];
export const DEF={escorts:['Escorts','Half as many reinforcements'],shields:['Shields','The boss starts without its shield'],guns:['Hull guns','Nothing shoots you on the way in'],alarm:['Alarm','The first room is caught off guard']};
const n=(id,name,h,x,z,y,types,from,o)=>({id,name,hull:h.split(':')[0],len:+h.split(':')[1],x,z,y,types,from,...o});
export const SECTORS=[
  {name:'Scrapyard Reach',start:'They scrapped this place for parts. You are one of the parts.',end:'The Ironmonger answers to you now. Hold on to something.',hue:0,nodes:[
    n('tin','Tin Whistle','frigate:620',-8.4,.3,.3,['capture','wreck'],[],{threat:1,what:'A lone patrol frigate. A good first fight.',ship:['Covering fire','Call in one strike from outside the hull per mission. Press T']}),
    n('depot','Depot Nine','station:1400',-4.5,-3.1,.7,['defend'],['tin'],{threat:2,what:'Your first foothold. They want it back.',gun:1,cut:'escorts'}),
    n('mule','Grey Mule','freighter:1100',-4.5,3.2,-.3,['infiltrate'],['tin'],{threat:2,what:'A supply ship already running for the jump point.',gun:2,cut:'alarm'}),
    n('ridge','Rust Ridge','ground:0',-5.4,0,-.6,['stand'],['tin'],{threat:2,biome:'desert',air:'Three fighters strafe the walls between waves',what:'A mining world that is already lost. The miners are still getting out.',boss:'A robot tyrannosaur, with the last wave'}),
    n('margin','Fat Margin','freighter:1300',-.3,-3.3,.2,['ram','capture'],['depot'],{threat:3,base:'Slag Dock',what:'Loaded with ammunition, and Slag Dock is dead ahead.',ship:['Full magazines','Start every mission with full ammo and three extra grenades'],cut:'guns'}),
    n('lamp','Lamplighter','platform:900',-.3,3.3,.5,['maze'],['mule'],{threat:3,what:'The shield relay for the flagship. Nobody aboard has answered for a week.',gun:3,cut:'shields'}),
    n('ugly','Big Ugly','ground:0',.4,0,.9,['drop'],['depot','ridge'],{threat:3,biome:'scrap',air:'Two fighters. Shoot out their engines',what:'A gun as tall as a mountain, on a planet made of scrap.'}),
    n('gift','Gift Horse','carrier:1900',3.7,-2.9,.4,['trojan'],['margin','ugly'],{threat:3,what:'A carrier that buys scrap and never checks the crates.'}),
    n('mile','Long Mile','train:2400',3.7,3.1,-.1,['train'],['lamp','ugly'],{threat:3,what:'Nine cargo cars, one engine, no brakes.'}),
    n('iron','Ironmonger','cruiser:2600',8.4,.1,.2,['capture'],['gift','mile'],{threat:4,flag:true,what:'The flagship of this galaxy.',boss:'The Foreman'})]},
  {name:'The Long Dark',start:'A dead galaxy round a black hole. Things here do not stay broken.',end:'The Long Knife breaks in half at the edge of the black hole. You are on the better half.',hue:1,nodes:[
    n('cold','Cold Open','frigate:700',-8.4,-.4,.2,['infiltrate'],[],{threat:3,what:'Lights off, engines on. It hasn’t seen you yet.',gun:4}),
    n('nurse','Night Nurse','freighter:1200',-4.5,3.1,.5,['zombie'],['cold'],{threat:3,what:'A repair ship whose repairs got out of hand.',cut:'escorts'}),
    n('gate','Halfway Gate','gate:1900',-4.5,-3.2,-.2,['defend'],['cold'],{threat:3,what:'The only way through. Everyone wants it.',gun:5,cut:'shields'}),
    n('comfort','Cold Comfort','ground:0',-4.6,0,.8,['drop'],['cold'],{threat:3,biome:'ice',air:'A corvette hovers over the gun. Shoot off its side turrets, then its engines',what:'An ice world with one warm spot, which is the barrel of the gun.'}),
    n('hive','Hornet Hive','carrier:2100',-.3,3.3,.2,['capture','wreck'],['nurse'],{threat:4,what:'A carrier with its bay doors open.',ship:['Boarding party','Two robots you freed, Nut and Bolt, fight beside you'],cut:'guns'}),
    n('anvil','Anvil','platform:1100',-.3,-3.3,.6,['wreck','infiltrate'],['gate'],{threat:4,what:'A gun platform built to stop ships. Not robots.',gun:6,cut:'alarm'}),
    n('bye','Long Goodbye','station:1500',0,0,-.7,['stand'],['nurse','gate','comfort'],{threat:4,what:'One of your own stations. It is going to fall, and everyone knows it.'}),
    n('deep','Deep Water','kraken:1500',3.8,3,.1,['kraken'],['hive','bye'],{threat:4,what:'An empty patch of space. Your ship stops here for repairs.'}),
    n('pit','The Pit','ring:1700',3.8,-3,.3,['arena'],['anvil','bye'],{threat:4,what:'They put on a show here every night. Tonight it is you, and something with three horns.'}),
    n('knife','Long Knife','knife:3200',8.4,-.1,.2,['franken'],['deep','pit'],{threat:5,flag:true,what:'The flagship of this galaxy, with a captain that won’t stay dead.',boss:'The Patchwork'})]},
  {name:'Crown Fleet',start:'Their home. Every ship you kept is coming with you.',end:'The Crown of Scrap is scrap.',hue:2,nodes:[
    n('dog','Guard Dog','platform:1000',-8.4,.3,.4,['capture','wreck'],[],{threat:4,what:'The outer picket of the enemy home fleet.',ship:['Rail turrets','Place railgun turrets in Hold missions']}),
    n('twin','Bad Twin','frigate:680',-4.5,-3,.2,['ram','capture'],['dog'],{threat:4,base:'Iron Hearth',what:'Same class as your first prize, much worse temper.',ship:['Second battery','Call in one more strike per mission'],cut:'escorts'}),
    n('ember','Ember Gate','ground:0',-5,0,-.6,['drop'],['dog'],{threat:4,biome:'lava',air:'Four fighters, then a gunship',what:'The gun that guards the enemy’s front door stands in a sea of lava.'}),
    n('vault','The Vault','station:1800',-4.5,3.2,-.1,['heist'],['dog'],{threat:4,what:'The richest ship in the fleet keeps one thing in its safe.',gun:7,cut:'shields'}),
    n('bell','Last Bell','gate:2200',-.3,-3.4,.6,['defend'],['twin'],{threat:5,what:'The longest hold in the campaign.',gun:8,cut:'guns'}),
    n('light','Last Light','ground:0',0,.2,.7,['stand'],['twin','vault','ember'],{threat:5,biome:'night',air:'Fighters in pairs, out of the dark',what:'The last free city. Nobody is coming to save it, except you.'}),
    n('wake','Wide Awake','carrier:2400',-.3,3.3,.1,['maze','infiltrate'],['vault'],{threat:5,what:'Something down below never sleeps, and something faster hunts in packs.',gun:9,cut:'alarm',as:{maze:{verb:'Ring the dinner bell',goal:'Trap the raptor packs that hunt your ships.',beats:['The flagship knows where you are because these things smell you coming','The lights go out, and the walls have eyes','Ring the dinner bell in a pen, let the pack come for you, and leave by the back','Freeze them, flatten them or feed them to space. Then do it again for their leader'],awe:'Something much bigger walks through the wall.',note:'Shooting them is fine, but more keep hatching. Only the pens end it.'}}}),
    n('tall','Tall Order','walker:400',3.8,-3.1,.2,['goliath'],['bell','light'],{threat:5,biome:'dusk',air:'Fighters launched by the machine you are climbing',what:'An enemy capital, and the thing that walks its streets.'}),
    n('big','Big Day','ground:0',3.8,3.1,-.1,['kaiju'],['wake','light'],{threat:5,biome:'harbour',what:'The shipyard city that builds their fleet, and something huge to hit it with.'}),
    n('crown','Crown of Scrap','crown:5000',8.5,.1,.3,['capture'],['tall','big'],{threat:5,flag:true,what:'The last ship.',boss:'The Dreadnought'})]}];
export const TOTAL=SECTORS.reduce((a,s)=>a+s.nodes.length,0);
export const NODE={};SECTORS.forEach((s,i)=>s.nodes.forEach(q=>{q.sec=i;NODE[q.id]=q;}));
export const RAID=2; // missions you can fly before a counterattack takes the ship back

export const fresh=()=>({sec:0,at:null,seen:{},did:{},ships:{},raid:{},safe:{},guns:[0],xp:0});
// Which missions exist in the game. A place with none yet says so, and the routes run past it as if it were won.
// A flagship reached only that way waits until every built mission in its sector is won.
let has=()=>true;export const setBuilt=f=>{has=f;};
export const built=q=>q.types.some(t=>has(q,t)),canPlay=(S,q,t)=>has(q,S.raid[q.id]?'raid':t);
const past=(S,q)=>!!S.seen[q.id]||!built(q)&&unlocked(S,q);
export const secOpen=(S,i)=>i===0||past(S,SECTORS[i-1].nodes.find(q=>q.flag));
export const unlocked=(S,q)=>secOpen(S,q.sec)&&(!q.from.length||q.from.some(f=>S.seen[f])||q.from.some(f=>past(S,NODE[f]))&&(!q.flag||SECTORS[q.sec].nodes.every(n=>n===q||!built(n)||S.seen[n.id])));
// a planet, or something in space
export const onPlanet=q=>!!q.biome;
// what state a place on the map is in
export function status(S,q){
  if(S.raid[q.id])return'raid';if(S.ships[q.id])return'mine';
  if(S.did[q.id]==='lost')return'open';if(S.did[q.id])return /wreck|ram/.test(S.did[q.id])?'wrecked':S.did[q.id]==='stand'?'fallen':'done';
  return!unlocked(S,q)?'locked':built(q)?'open':'soon';}
// a starbase you have rammed stays gone, and with it the enemy's counterattacks in that sector
export const baseUp=(S,q)=>!!q.base&&!S.base?.[q.id];
// so does taking the flagship: the act is over, and its ships are yours for good
export const quiet=(S,i)=>SECTORS[i].nodes.some(q=>S.base?.[q.id]||q.flag&&S.seen[q.id]);
// places you can't start yet stay off the map, and turn up when the way to them opens
export const seen=(S,q)=>!/locked|soon/.test(status(S,q));
export const typesOf=(S,q)=>{if(S.raid[q.id])return['defend'];const t=q.types.filter(t=>has(q,t));return t.length?t:q.types;};
export const cuts=(S,i)=>SECTORS[i].nodes.filter(q=>q.cut&&S.seen[q.id]).map(q=>q.cut);
// experience for a win, before bonuses of up to half as much again
export const xpFor=(q,t)=>(t==='raid'?600:q.flag?2000:TYPES[t].xp)*(1+q.sec*.25);
// win a mission; returns the new state and what to tell the player
export function win(S0,q,type,kills=0){const S=structuredClone(S0),msg=[];let got=0;
  if(S.raid[q.id]){delete S.raid[q.id];S.safe[q.id]=1;got=xpFor(q,'raid');msg.push(`${q.name} is safe, and yours for good.`);}
  else{const first=!S.seen[q.id];S.seen[q.id]=1;S.did[q.id]=type;got=xpFor(q,type)*(first?1:.5);
    if(first&&q.gun&&!S.guns.includes(q.gun)){S.guns.push(q.gun);msg.push(`New gun: ${GUNS[q.gun]}.`);}
    if(first&&q.cut)msg.push(`Flagship loses its ${DEF[q.cut][0].toLowerCase()}.`);
    if(type==='stand'){const b=S.best||(S.best={}),top=kills>(b[q.id]||0);if(top)b[q.id]=kills;got=Math.round(got*(.5+Math.min(1,kills/600)));msg.push(`${q.name} has fallen. ${kills} destroyed${first||!top?'':', your best yet'}.`);for(const i in S.raid)S.raid[i]++;if(Object.keys(S.raid).length)msg.push('You held them up: one more mission before they counterattack.');}
    if(type==='capture'){S.ships[q.id]=1;if(!q.flag&&!quiet(S,q.sec))S.raid[q.id]=RAID+1;else{S.safe[q.id]=1;if(!q.flag)msg.push(`${q.name} joins your fleet, and nobody is left to take it back.`);}}
    if(type==='ram'&&q.base){(S.base||(S.base={}))[q.id]=1;msg.push(`${q.base} is gone.`);for(const i in S.raid)if(NODE[i].sec===q.sec){delete S.raid[i];S.safe[i]=1;msg.push(`${NODE[i].name} is safe now.`);}}
    if(q.flag&&first){for(const i in S.raid)if(NODE[i].sec===q.sec){delete S.raid[i];S.safe[i]=1;}msg.push(q.sec<2?`${SECTORS[q.sec].name} is yours, and so is every ship you took there. ${SECTORS[q.sec+1].name} is open.`:'The war is won.');}}
  for(const id in S.raid){if(id===q.id&&S.raid[id]===RAID+1){S.raid[id]=RAID;msg.push(`${q.name} joins your fleet. They want it back.`);continue;}
    if(--S.raid[id]<=0){delete S.raid[id];delete S.ships[id];S.did[id]='lost';msg.push(`${NODE[id].name} was lost. You can capture it again.`);}}
  S.at=q.id;S.xp+=got;msg.unshift(`+${got.toLocaleString('en-US')} XP.`);return{S,msg};}
