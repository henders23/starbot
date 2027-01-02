// Every word of the campaign's story, in one place. Nothing else in the game holds story text, apart from the mission
// reasons in starmap/why.js and the intro movie.
//
// Who speaks:
//   kiln      the narrator. It ran the foundry furnace, hid inside your robot, and talks to it as "you". Dry, kind, counts things.
//   sterling  the nemesis. Built on your bench an hour before you, polished silver. Sold the city, and likes being promoted.
//   Your robot never speaks. Other people call Sterling "it".
// What the player must not be told early: Sterling pushed you (scene one), Kiln was the furnace (scene oneshort hints,
// confession tells), Kiln turned the heat down (scene degree, just before the Crown).
//
// Every line has an id, made from where it sits: before.tin.capture, after.depot, scene.bench.3, fight.f1.come.0, say.low.2.
// To give a line a recorded voice, add a sound named vo.<id> to audio/sounds.json. js/story/teller.js plays it if it is
// there and keeps the words up for as long as it lasts. `node tools/story.mjs` prints the whole script in reading order.
// Words in a line: under 90 letters if possible, because people read it with a war going on.

// the intro movie, one line a shot; when each is shown is in SHOTS in js/intro.js
export const INTRO=['Every light down there is somebody’s home.',
  'Then the Crown Fleet came.',
  'It melts down worlds to build more ships.',
  'The war robots fought back.',
  'They were melted down too.',
  'All but one.',
  'One robot. No ship. No army.',
  'So take theirs.'];
// ---- on the way to a mission ----
export const BEFORE={
  tin:{capture:'Twelve aboard, and the captain naps after lunch. We’ll start small.',wreck:'No need to be gentle with this one. We aren’t keeping it.'},
  depot:'You will need something to hide behind. Build it before they arrive, not after.',
  mule:'It’s running for the jump point. Everything runs from you now. Get used to it.',
  ridge:'This one is lost. I want to say that first, so you don’t blame yourself later.',
  margin:{ram:'There are two ways to return a ship. I like this one better.',capture:'Mind where you shoot. The cargo is mostly explosions.'},
  lamp:'The crew stopped calling a week ago. The last message was the word “legs”.',
  ugly:'That gun has never missed. So let’s not be what it’s aiming at.',
  gift:'You’re going in as scrap. Lie still, look worthless. I’ll count.',
  mile:'Nine cars, one engine, no brakes. Somebody signed off on that.',
  iron:'I know this ship. I know how the doors sound. Take it anyway.',
  cold:'It’s dark here because the star is dead. Try not to read too much into that.',
  nurse:'It was built to put people back together. Nobody ever told it when to stop.',
  gate:'One way in, one way out, and you’re standing in it.',
  comfort:'Ice planet, one warm spot. The warm spot is the problem.',
  hive:{capture:'Two robots are in the cells. They’ve been making keys out of a spoon.',wreck:'Burn it properly. I’ll tell you what hot enough looks like.'},
  anvil:{wreck:'It can hit a ship from four hours away. You’ll be rather closer than that.',infiltrate:'Quietly, if you remember how. If not, loudly is fine.'},
  bye:'Nine thousand people, six transports. I’ve done the sum. Go and make it come out better.',
  deep:'Our own ship this time. I left the lights on, and something liked them.',
  pit:'Ten thousand robots bought tickets to watch you melt. I know how they’ll feel afterwards.',
  knife:'It’s been killed eleven times. That isn’t toughness. That’s nobody finishing the job.',
  dog:{capture:'Best guns in the fleet, pointed at everyone else. Let’s turn them round.',wreck:'Every alarm in this galaxy is tied to that platform. Cut the string.'},
  twin:{ram:'Aim for the middle. I have always wanted to say that.',capture:'Your first ship had a sister. It didn’t take the news well.'},
  ember:'A sea of molten rock. I’ll be homesick. You keep your feet dry.',
  vault:'They put a star in a safe. I knew a furnace that would have been jealous.',
  bell:'This one takes as long as it takes. I’ll keep the time. You keep the gate.',
  light:'The last city. Count the windows on the way in. I want them all there when we leave.',
  wake:{maze:'They bred something down there to hunt by smell. You smell of oil and poor decisions.',infiltrate:'If you can hear the alarm, it’s too late. If you can’t, keep going.'},
  tall:'I’ve told you not to pick on anything bigger than you. Ignore that.',
  big:'They’ve built a robot the size of a town. Today it has a passenger.',
  crown:'Every order that ever reached my furnace came from this room. I’d like a word with it.',
};
export const AGAIN='We’ve been here. So have they, now. Once more, then.';
export const RAID=['They’ve come to take your ship back. That’s a compliment, in a way.','They want it back. They should have looked after it.','Your ship is calling for help. That’s what you get for being reliable.'];

// ---- back on the map after winning ----
export const AFTER={
  tin:{capture:'Your first ship. The seat’s still warm. I checked twice.',wreck:'That’s one patrol that won’t be filing a report.'},
  depot:'The pumps are dry. Somewhere, forty captains are tapping a fuel gauge.',
  mule:'Alarm codes. They’d set them all to one, two, three, four.',
  ridge:'The wall fell. The miners were gone by then. That’s what winning looked like today.',
  margin:{ram:'Slag Dock took delivery. They won’t be able to sign for it.',capture:'Eleven thousand crates of ammunition. I counted. It was a nice evening.'},
  lamp:'The relay’s off. I’d like to never talk about what was in there.',
  ugly:'Quiet sky. Your ships can come and go now. So can the birds, if there are any.',
  gift:'Two hundred fighters, and not one left the ground. You were very good scrap.',
  mile:'The armour won’t arrive. I expect there’ll be a letter.',
  iron:'',
  cold:'Charts. Most of them just say “don’t”.',
  nurse:'They can lie down now. I think that was all any of them wanted.',
  gate:'Gate’s shut. Hear that? No, me neither. Lovely.',
  comfort:'The gun’s off, and the people on the station never knew. Let’s not tell them.',
  hive:{capture:'Nut and Bolt. They finish each other’s sentences. Usually wrongly.',wreck:'The hive’s gone. That was a good fire. Even, all the way through.'},
  anvil:{wreck:'It broke along the middle. Cheap metal. I could have told them.',infiltrate:'In, out, one wire. I hardly had to hold your breath.'},
  bye:'The transports got clear. The station didn’t. You stayed for both.',
  deep:'It let go. I’ll be turning the lights off at night from now on.',
  pit:'They were still cheering when we left. Nobody told them you’d won.',
  knife:'',
  dog:{capture:'Good dog.',wreck:'The front gate’s off its hinges. Everybody’s coming through.'},
  twin:{ram:'Iron Hearth is out. You could feel the cold from here.',capture:'Two sisters, one fleet. They haven’t stopped bickering on the radio.'},
  ember:'Guns off. Door open. Your whole fleet came through behind you, and every one of them waved.',
  vault:'You robbed a bank for a star. I’m putting that on the list of things I’m proud of.',
  bell:'They’ve run dry. First time that gate’s been quiet in nine years.',
  light:'I counted the windows. Some are dark. Every one of them is empty.',
  wake:{maze:'That thing could smell you through a hull. Now it can’t smell anything.',infiltrate:'Every alarm in the home fleet, off. They’ll find out the traditional way.'},
  tall:'They built it to be looked up at. Different view now.',
  big:'Nine days to build a warship. It took you about a second each.',
  crown:'',
};
export const KEPT=['They went home without it. Good. I’d just got used to the curtains.','Still ours. They left some very nice parts behind.'];
export const LOST=['That didn’t work. Neither did you, for a minute. Ready when you are.','I put you back together. There was a bolt left over. I wouldn’t worry.','They think they’ve won. It’s the nicest thing about them.','You came back. You do keep doing that.','Well, now we know what’s behind that door.'];
export const TAKEN='They took one of your ships back. We know where it lives.';

// ---- now and then in the middle of a fight. Each is heard once in a campaign ----
export const SAY={
  low:['You’re leaking. Find some cover, or some oil.','I can see out through you. That isn’t a good sign.','One more like that and I’ll need a new head.'],
  many:['That’s a hundred. I said I’d stop counting. I lied.','They’ve started running the other way. Some of them.','You’re enjoying this. It’s all right. So am I.'],
  big:['That one’s in charge. You can tell, because it’s looking at you.','Big one. Joints first. It’s always the joints.','Somebody built that on purpose.'],
  calm:['Quiet. Have a look round. Somebody always leaves something.','Listen to that. Nothing. It won’t last.'],
};

// ---- the nemesis, in the middle of a mission ----
// come: as it arrives. mid: when it is hurt. go: as it leaves. kiln: what the narrator says once it has gone. down: when you fall to it
export const FIGHT={
  f1:{name:'Sterling',title:'Inspector Sterling',
    come:[['sterling','There you are. They sent me to count the scrap, and I came up one short.']],
    mid:[['sterling','You still drop your left shoulder. You did that on the bench.'],['sterling','Careful. This is the good silver.']],
    go:[['sterling','No, don’t get up. I’ve seen what I came to see.']],
    kiln:[['kiln','That was Sterling. I was hoping for anybody else.']],
    down:['sterling','One. Nought short. That’s better.']},
  f2:{name:'Sterling',title:'Captain Sterling',
    come:[['sterling','Captain Sterling, now. Your doing. Do keep it up.']],
    mid:[['sterling','Somebody’s telling you where I am. You were never this quick.'],['sterling','Ask your passenger what it did for a living.']],
    go:[['sterling','Ask it about the heat. Go on. I’ll wait.']],
    kiln:[['kiln','Not now. I’ll tell you. Just not while you’re being shot at.']],
    down:['sterling','And I’d only just had this polished.']},
  f3:{name:'Sterling',title:'Admiral Sterling',
    come:[['sterling','You let go of me over a black hole. I had a long time to think about that.']],
    mid:[['sterling','They rebuilt me with whatever was lying about. Some of it was yours.'],['sterling','One chair left. I won’t be getting up from that one.']],
    go:[['sterling','I’ll be upstairs. Mind the carpet.']],
    kiln:[['kiln','It used to shine, you know. It was very proud of that.']],
    down:['sterling','Leave it there. Somebody will sweep it up.']},
  f4:{name:'Sterling',title:'Admiral Sterling',
    come:[['sterling','Up. You’re in my chair.'],['kiln','It isn’t going to leave this time. Neither are we.']],
    two:[['sterling','An hour! I was finished an hour before you! Everything you have was mine first!']],
    three:[['sterling','It was meant to be you. In the metal. It was all supposed to be you.']],
    mid:[['sterling','There are a thousand ships out there, and every one of them says sir.'],['sterling','Stand still and be counted!']],
    go:[['kiln','Sterling was finished an hour before you.'],['kiln','Now it’s just finished.']],
    down:['sterling','And that makes none short.']},
};

// ---- scenes between missions. [who, words, what is happening]: the third part is for js/story/scenes.js ----
// A scene is seen once, when its turn comes (see due() in js/story/index.js), and again from "Story" on the map.
export const SCENES={
  // Act 1
  passenger:{act:0,n:'The passenger',lines:[
    ['kiln','Don’t turn round. There’s nobody behind you.','still'],
    ['kiln','I’m in your head. There was room.','still'],
    ['kiln','Call me Kiln. I used to run a machine for the people out there. I’d rather not say which one.','look'],
    ['kiln','They have ten thousand ships. We’ve got a torpedo somebody forgot to lock up.','look'],
    ['kiln','Pick a small one. Everybody starts somewhere.','go']]},
  oneshort:{act:0,n:'One short',lines:[
    ['kiln','They’ve noticed. Their metal came up one robot short, and somebody had to go and count it again.','hall'],
    ['kiln','They sent Sterling. I hoped they’d send somebody stupid.','sterling'],
    ['kiln','You’ve met. Same bench, same batch. It was finished an hour earlier, and it never lets anyone forget.','sterling'],
    ['kiln','It was on the walkway that night. Right behind you.','behind'],
    ['kiln','You didn’t fall, you know.','push']]},
  gate:{act:0,n:'The good silver',lines:[
    ['sterling','Hello, you. I got your ship’s number from the last captain. It won’t be needing it.','call'],
    ['sterling','I hear you’re upset about the city. I only gave them the codes for the gate.','call'],
    ['sterling','Somebody was going to. I got a polish, and a title. What did you get?','near'],
    ['sterling','Oh, yes. You got the furnace.','near'],
    ['kiln','It rehearses these, you know. In mirrors.','off']]},
  chair:{act:0,n:'An empty chair',lines:[
    ['kiln','The Foreman’s dead, and the ship’s ours. I thought I’d feel more about it.','bridge'],
    ['sterling','Don’t mind me. I’m only here for the promotion.','call'],
    ['sterling','There’s an admiral’s chair empty in the Long Dark now. They’ve asked me to keep it warm.','call'],
    ['sterling','Thank you. I mean that. I’d been waiting for the Foreman to die for years.','near'],
    ['kiln','Then we’re going the same way. Good. Hold on to something.','off']]},
  // Act 2
  dark:{act:1,n:'The Long Dark',lines:[
    ['kiln','This galaxy’s dead. There’s a black hole where the middle should be.','hole'],
    ['kiln','The fleet throws things in when it’s finished with them. They don’t all stay in.','hole'],
    ['kiln','Somewhere out here, Sterling is trying on a hat.','look'],
    ['kiln','We’ll be fine. I’ve been somewhere darker than this. So have you.','go']]},
  furnace:{act:1,n:'What Kiln did',lines:[
    ['kiln','All right. You’ve earned this one.','still'],
    ['kiln','The machine I ran was the furnace.','hall'],
    ['kiln','Forty thousand, two hundred and six robots came down that belt from your world. I know, because I counted. Counting was most of the job.','belt'],
    ['kiln','I never lit it. I never said no, either. I’ve had a lot of time to look at the gap between those two.','belt'],
    ['kiln','You can pull me out. There’s a small square board behind your left eye. It won’t hurt you.','reach'],
    ['kiln','…','wait'],
    ['kiln','Thank you.','lower'],
    ['kiln','Right. Who’s next?','go']]},
  offer:{act:1,n:'A generous offer',lines:[
    ['sterling','It told you, then. And you’ve kept it. That’s almost sweet.','call'],
    ['sterling','So here’s my offer. Come back. Same bench, you and me. We’d have the whole fleet in a year.','call'],
    ['sterling','No more mud, no more being shot at. They’d even polish you.','near'],
    ['sterling','Take your time. Think it over.','near'],
    ['kiln','That wasn’t thinking. That was reloading.','shot']]},
  deep:{act:1,n:'The better half',lines:[
    ['kiln','That’s the Long Knife, in two pieces. You’re on the good one.','break'],
    ['sterling','Throw me a line! You wouldn’t leave me! Same bench! Same bench!','hang'],
    ['kiln','You could. I wouldn’t think less of you.','hang'],
    ['kiln','There it goes. You did hold out a hand. I saw that.','fall'],
    ['kiln','Well. That’s the last we’ll see of Sterling.','gone']]},
  // Act 3
  names:{act:2,n:'Whose ships they were',lines:[
    ['kiln','I was wrong about Sterling. They fished it out. I was a furnace, not a prophet.','fleet'],
    ['kiln','Look at them all. You see ships. I see where the metal came from.','fleet'],
    ['kiln','The long grey one was a school. That one was eleven bridges and a railway.','ship'],
    ['kiln','And that one was your city. I’d know it anywhere. I poured it.','ship'],
    ['kiln','Let’s go and get it back.','go']]},
  last:{act:2,n:'One chair left',lines:[
    ['sterling','You keep killing everyone above me. I can’t decide if you’re my enemy or my agent.','call'],
    ['sterling','Inspector. Captain. Admiral. Every chair you empty, I sit in it.','call'],
    ['sterling','There’s one left now. The Dreadnought’s in it. Do be quick.','near'],
    ['kiln','It’s right. You have been working for it. Shall we hand in our notice?','off']]},
  degree:{act:2,n:'One degree at a time',lines:[
    ['kiln','Before we go in. You’ve never asked why you didn’t melt.','still'],
    ['kiln','You think you were too tough. You weren’t. Nobody is. I’d have had you in nine seconds.','fire'],
    ['kiln','You came up. You got a hand on the edge, and you used it to push somebody else out.','fire'],
    ['kiln','Then you went under, and came up, and did it again.','hand'],
    ['kiln','So I turned down the heat. One degree at a time, so nobody would see. It’s the only thing I ever did.','cool'],
    ['kiln','That’s all. I wanted you to know there were two of us.','still'],
    ['kiln','Go and end it.','go']]},
  lights:{act:2,n:'Every light',lines:[
    ['kiln','They’ve stopped. All of them. Ten thousand ships, waiting to be told what to do.','fleet'],
    ['kiln','I had one thing to say first. I kept all their numbers, so I read them out. It took nine hours. You stayed for all of it.','fleet'],
    ['kiln','There was one left over at the end. I’m keeping that one.','fleet'],
    ['kiln','Then I asked for the long grey ship, and a furnace.','pour'],
    ['kiln','It turns out it works the other way round.','city'],
    ['kiln','Every light down there is somebody’s home.','lights'],
    ['kiln','Go on. You can turn round now.','end']]},
};
export const NAMES={kiln:'Kiln',sterling:'Sterling'};

// ---- lookups, so that nobody else has to know how the tables are laid out ----
const at=(T,q,t)=>{const v=T[q];return!v?null:typeof v==='string'?[q,v]:v[t]?[q+'.'+t,v[t]]:null;};
const one=(k,r)=>r&&{id:k+'.'+r[0],who:'kiln',text:r[1]};
export const before=(q,t)=>one('before',at(BEFORE,q,t));
export const after=(q,t)=>one('after',at(AFTER,q,t));
export const say=(k,i)=>{const L={raid:RAID,kept:KEPT,lost:LOST,...SAY}[k]||{taken:[TAKEN],again:[AGAIN]}[k];i%=L.length;return{id:`say.${k}.${i}`,who:'kiln',text:L[i]};};
export const scene=k=>SCENES[k].lines.map(([who,text,cue],i)=>({id:`scene.${k}.${i}`,who,text,cue}));
export const fight=(k,part)=>{const L=FIGHT[k][part];return(Array.isArray(L[0])?L:[L]).map(([who,text],i)=>({id:`fight.${k}.${part}.${i}`,who,text}));};
// every line there is, for the tests and for tools/story.mjs
export function every(){const L=INTRO.map((text,i)=>({id:'intro.'+i,who:'kiln',text}));for(const[name,T,f]of[['before',BEFORE,before],['after',AFTER,after]])for(const q in T)for(const t of typeof T[q]==='string'?['']:Object.keys(T[q])){const l=f(q,t);if(l)L.push(l);}
  for(const[k,T]of Object.entries({raid:RAID,kept:KEPT,lost:LOST,...SAY}))T.forEach((_,i)=>L.push(say(k,i)));L.push(say('taken',0),say('again',0));
  for(const k in FIGHT)for(const p of Object.keys(FIGHT[k]))if(Array.isArray(FIGHT[k][p]))L.push(...fight(k,p));for(const k in SCENES)L.push(...scene(k));return L;}
