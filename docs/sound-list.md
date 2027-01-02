# Warbot: Hullbreaker sound list

> This production brief predates the sound bank. All three batches are now in [audio](../audio/). See [CREDITS.md](../audio/CREDITS.md) for current integration status, provisional timings and playback details. The setup instructions below describe the previous synthesiser-only version.

## Start here

The game needs recorded sound effects and music to replace its computer-generated ones. Make batch 1 first: the game is playable today, and every sound in that batch belongs to something already in it.

- **Batch 1, now:** the game as it plays today, including the repair yard, orders panel and music.
- **Batch 2, next:** parts being built now, so lengths may still change.
- **Batch 3, later:** planned missions. Wait until each mission is being built.

**The game.** Warbot: Hullbreaker is a third-person shooter in a web browser. You are a war robot fighting through enemy spaceships with slow-motion dives, as in Max Payne. Everything breaks, and robots die in ridiculous ways. It must run on a low-end laptop.

**The sound.** Heavy, metallic and powerful, like a big-budget action game, with chaos and carnage first. The comedy comes from playing silly deaths with real weight, not from cartoon noises. Every character is a machine, so there are no human voices and no spoken words. Robots may yelp, groan and chatter electronically.

**If time is short,** do these first: the music layers, `smg`, `shotgun`, `rotary`, `boom`, `break`, `glass`, `hit`, `kill`, `land`, `step`, `slowon` and `slowoff`. They make up most of what the player hears.

## File rules

- **Format:** MP3, 44.1 kHz. Use 128 kbps for effects and 160 to 192 kbps for music. Keep WAV masters. Don’t use M4A, which can stop the game’s web page from being shared publicly.
- **Names:** `name_take.mp3`, such as `smg_1.mp3` and `smg_2.mp3`. Keep the exact spelling and capitals in this list, because the game calls sounds by these names.
- **Takes:** the number of different recordings of the same sound. The game rotates through them so that repeats don’t sound mechanical.
- **Mono or stereo:** mono for effects, because the game places them left, right, near and far. Stereo for music, room backgrounds and menu sounds.
- **Dry:** add no room echo. The game adds its own reverb to every effect.
- **Normal speed only:** in slow motion the game slows, deepens and muffles every sound by itself.
- **Start:** the sound begins within 5 ms of the start of the file. Late attacks feel like lag.
- **Loudness:** peaks at -3 dB, with similar loudness inside each group. The balance between sounds is set in the game.
- **Loops:** add 1 second of the loop’s end before it, and 1 second of its beginning after it. A 6-second loop is then an 8-second file, and the game repeats seconds 1 to 7. This hides the small gaps that MP3 adds.
- **Size:** aim for under 12 MB for all of batch 1. The whole game is about 12 MB today.
- **Rights:** the code repository is public, so every file must be free to publish and use in a game. List the source and licence of each one in `audio/CREDITS.md`.

## Batch 1a: 49 sounds the game already calls

These names exist in the code. Once the loader at the end of this document is in, each file replaces its generated sound with no other change. Several are shared by different events, so make them fit every use listed.

### Guns

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `smg` | Twin Hornets machine pistols, 15 shots a second. Sharp crack, short tail | 0.2 s | 6 |
| `shotgun` | Breaker automatic shotgun, 6 shots a second. Huge thump and a shell clack. Also the gravity gun’s throw | 0.4 s | 4 |
| `rotary` | One Thresher minigun shot, 31 a second. Very short and dry | 0.1 s | 6 |
| `rail` | Skewer railgun. Electric crack that tears the air, then a falling hum | 0.9 s | 3 |
| `rocket` | Every rocket launch: yours, the enemy’s and loose missiles | 0.6 s | 4 |
| `saw` | Buzzkill saw blade fired, hitting and bouncing. Ringing, spinning steel | 0.35 s | 4 |
| `grav` | Gravity gun grab, black hole opening, a room’s gravity failing. Deep rising swell | 1.6 s | 2 |
| `dart` | Turncoat hacking dart. Small pneumatic spit | 0.2 s | 3 |
| `hack` | An enemy is hacked and changes sides. Fast data chirps | 0.4 s | 2 |
| `pop` | Party bomb launch, and robots bursting into confetti | 0.2 s | 4 |
| `disco` | The party bomb’s dance beat, 120 beats a minute. Robots dance to it | 4.6 s | 2 |
| `eshot` | Enemy gunfire. Clearly different from your guns, so you hear who is shooting | 0.15 s | 6 |
| `reload` | Reload starts, gun swapped, robot part picked in the repair yard | 0.3 s | 4 |
| `empty` | Out of ammo click | 0.05 s | 2 |

### Player and hits

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `hit` | Your shot lands. Tiny metal tick, heard constantly | 0.05 s | 6 |
| `head` | Headshot. Brighter and more satisfying | 0.12 s | 3 |
| `kill` | Robot destroyed. Crunch with a clear confirm | 0.3 s | 5 |
| `clank` | Bullets on armour, falling scrap, near misses | 0.2 s | 8 |
| `hurt` | You are hit. Heavy dent in your own hull | 0.2 s | 4 |
| `step` | Your footstep. Heavy robot foot on steel deck | 0.15 s | 8 |
| `dive` | Your dive, grenade throws, enemy leaps. Fast rush of air and servo | 0.5 s | 3 |
| `land` | Heavy landing: your dive, big enemies’ steps, robots and crates dropping in | 0.4 s | 6 |
| `swish` | Punches and melee swings | 0.2 s | 4 |
| `slowon` | Slow motion starts, and a boss dies. The world winds down | 0.8 s | 1 |
| `slowoff` | Slow motion ends. The world snaps back | 0.35 s | 1 |
| `beat` | Heartbeat during slow motion, every 0.85 s. Played slowed down | 0.3 s | 1 |
| `shock` | Your shockwave: a blast that throws everything back | 0.8 s | 2 |
| `pick` | Ammo, repair kit, grenade or gun picked up | 0.2 s | 2 |

### Destruction

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `boom` | Every explosion, from grenades to fighter craft. Deep, with debris | 1.1 s | 6 |
| `break` | Crates, consoles and robots smashed apart | 0.3 s | 8 |
| `block` | Chunks of cover crumbling | 0.2 s | 5 |
| `glass` | Glass and frozen robots shattering | 0.4 s | 4 |
| `door` | Sliding blast door, opening and closing | 0.6 s | 2 |
| `vent` | Air screaming out of a broken window for about 4 s, and a burst pipe starting | 4 s | 2 |
| `zap` | Lightning from a broken power coil, and welding sparks | 0.5 s | 4 |
| `ice` | Coolant tank bursts and freezes everything | 0.7 s | 2 |

### Enemies and silly deaths

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `tele` | Warning before an enemy attack. Must cut through the noise | 0.35 s | 3 |
| `rev` | Motor revving: wheel enemy about to charge, a boss’s gatling or saw arm | 0.75 s | 3 |
| `beam` | The Dreadnought’s sweeping head laser | 1.9 s | 1 |
| `whoa` | Panicking or spinning robot’s electronic yelp. Heard often | 1.2 s | 8 |
| `shutdown` | Robot powers off mid-step and falls flat | 0.8 s | 3 |
| `inflate` | Robot swells like a balloon before it pops | 1.4 s | 2 |
| `sizzle` | Robot melts in molten metal | 1.6 s | 2 |
| `bonk` | Hollow metal knock: a robot hits the ceiling, a thrown object, a punch | 0.25 s | 5 |

### Orders and alerts

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `order` | New order appears on the small green terminal panel | 0.4 s | 1 |
| `key` | One typed character on that panel. Very quiet, repeats fast | 0.02 s | 6 |
| `late` | Countdown tick in the last 10 seconds | 0.1 s | 1 |
| `goal` | Upgrade taken, part fitted, optional order done | 0.6 s | 1 |
| `alarm` | Ship alarm: boss coming, new wave, urgent order | 1.7 s | 1 |

## Batch 1b: sounds missing from today’s game

These events are in the game now but are silent or borrow another sound. The names are new, so each also needs a small call added in the game code.

### Guns and player

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `spinUp` | Minigun barrels spin up before firing | 0.6 s | 1 |
| `spinLoop` | Minigun barrels turning | loop, 2 s | 1 |
| `spinDown` | Barrels wind down | 1 s | 1 |
| `reloadDone` | Magazine locks home, 1 to 1.9 s after `reload` | 0.25 s | 3 |
| `casing` | Spent shells tinkling on steel | 0.3 s | 6 |
| `ricochet` | Bullet bounces off a wall | 0.3 s | 5 |
| `bulletBy` | Enemy bullet just misses your head | 0.2 s | 5 |
| `nadeThrow` | Grenade thrown | 0.3 s | 2 |
| `nadeBounce` | Grenade bounces | 0.15 s | 4 |
| `gravHold` | Gravity gun holding an enemy in the air | loop, 3 s | 1 |
| `holeFire` | Event Horizon fires its black hole | 0.7 s | 1 |
| `holeLoop` | Black hole pulling robots in, for 3.4 s | loop, 3 s | 1 |
| `holeEnd` | Black hole collapses and explodes | 1.5 s | 2 |
| `slide` | Sliding along the deck after a dive, with sparks | 0.6 s | 3 |
| `punchHit` | Your fist connects | 0.25 s | 4 |
| `gunGet` | New gun picked up. A small moment of glory | 0.9 s | 1 |
| `repair` | Repair kit used | 0.5 s | 2 |
| `lowHull` | Warning while your hull is nearly gone | loop, 2 s | 1 |
| `playerDie` | Your robot is scrapped. Power drains away | 2.2 s | 1 |
| `podFire` | Shoulder missile pod, an upgrade | 0.4 s | 3 |
| `deflect` | Dive bounces a bullet back, an upgrade | 0.25 s | 3 |
| `secondLife` | Killing blow sets off a huge blast and restarts you, an upgrade | 2 s | 1 |

### Enemies and bosses

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `alert` | An idle robot notices you. Electronic bark, no words | 0.4 s | 6 |
| `stepFoe` | Footsteps of man-sized robots | 0.15 s | 6 |
| `limbOff` | Arm or leg torn off in sparks | 0.5 s | 5 |
| `crawl` | Legless robot dragging itself along | loop, 2 s | 1 |
| `leaderDown` | Squad leader dies and the squad panics | 1 s | 1 |
| `waspLoop` | Flying drone hovering | loop, 3 s | 1 |
| `wheelLoop` | Giant wheel enemy rolling | loop, 2 s | 1 |
| `throwGrab` | Big robot rips up a crate to throw at you | 0.8 s | 2 |
| `slamUp` | Boss raises up before a ground slam. Clear warning | 0.75 s | 2 |
| `slam` | Ground slam lands | 1 s | 3 |
| `stepBoss` | Boss footstep that shakes the room | 0.6 s | 5 |
| `marauderIn` | The Marauder drops in. Twin cannons, military, 4.6 m tall | 2.1 s | 1 |
| `foremanIn` | The Foreman drops in. Industrial, with a saw arm and fuel tank | 2.1 s | 1 |
| `dreadIn` | The Dreadnought drops in. Final boss, 6 m tall, the heaviest | 2.1 s | 1 |
| `novaFire` | Ring of bullets in every direction | 0.8 s | 2 |
| `bossPart` | Cannon, saw arm or armour plate blown off a boss | 1 s | 4 |
| `coreOpen` | The Dreadnought’s core is exposed | 1.2 s | 1 |
| `bossCall` | Half-dead boss calls for backup. Mechanical roar | 1.5 s | 3 |
| `bossDie` | Boss shakes apart for 2.6 s, then a giant explosion | 5 s | 2 |

### Rooms and hazards

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `ambBay` | Launch bay background: huge hangar, distant engines | stereo loop, 20 s | 1 |
| `ambFoundry` | Foundry background: furnaces, molten metal, chains | stereo loop, 20 s | 1 |
| `ambBridge` | Command deck background: computers, low power hum | stereo loop, 20 s | 1 |
| `ambHall` | Corridors between the rooms | stereo loop, 12 s | 1 |
| `fireLoop` | Burning fuel on the floor, 7 to 10 s | loop, 4 s | 1 |
| `jetLoop` | Flame jet from a broken pipe, 6 s | loop, 3 s | 1 |
| `arcLoop` | Power coil still sparking, 1.4 s | loop, 1.5 s | 1 |
| `gravLoop` | Room floating without gravity, 6.5 s | loop, 4 s | 1 |
| `gravBack` | Gravity returns and everything drops | 0.8 s | 1 |
| `boomBig` | Fuel tank, parked fighter or ladle of molten metal explodes | 2 s | 4 |
| `rackGo` | Missile rack breaks open, just before nine missiles fly | 0.6 s | 1 |
| `walkFall` | Steel walkway collapses | 1.5 s | 2 |
| `windowGo` | Hull window bursts, just before `vent` | 0.6 s | 2 |
| `shutter` | Emergency shutter slams over the hole | 0.7 s | 1 |
| `gateOpen` | Large gate to the next room unlocks | 1.2 s | 1 |

### Menus and results

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `uiMove` | Pointer moves onto a button | 0.05 s | 2 |
| `uiPick` | Button pressed. Solid mechanical switch | 0.15 s | 2 |
| `uiBack` | Close or go back | 0.15 s | 1 |
| `pauseOn` | Game paused | 0.4 s | 1 |
| `pauseOff` | Game resumed | 0.3 s | 1 |
| `waveStart` | New wave in survival mode | 1.2 s | 1 |
| `waveDone` | Wave cleared, choose an upgrade | 1.2 s | 1 |
| `comboUp` | Kill combo climbs. One file each for small, big and absurd | 0.4 s | 3 |
| `orderDone` | Main order completed | 0.6 s | 1 |
| `orderFail` | Order failed | 0.7 s | 1 |
| `billTick` | Results screen numbers, including the damage bill | 0.05 s | 3 |
| `rankUp` | New rank earned | 1.5 s | 1 |

### Repair yard

The upgrade screen is a busy workshop where wrecked robots are being mended, some of them badly.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `ambYard` | Workshop background: steam, distant tools, chains | stereo loop, 20 s | 1 |
| `weldLoop` | Welding torch, switched on and off | loop, 2 s | 2 |
| `yardArm` | Robotic welding arm moves | 0.6 s | 4 |
| `yardTurn` | Turntable turns your robot | loop, 2 s | 1 |
| `partIn` | New part is lowered and clamps on at 1.3 s | 1.6 s | 2 |
| `partDone` | Part fitted, robot flexes | 1 s | 1 |
| `partUndo` | Part removed | 0.6 s | 1 |
| `hammer` | Huge robot hammers a smaller one into the floor | 0.4 s | 3 |
| `headPing` | On the last hammer blow, its head flies off | 0.6 s | 1 |

## Batch 1c: music that reacts to the fighting

The combat music is one piece delivered as separate layers that play together. The game fades layers in and out as a fight heats up, so every layer must sound good with any of the others.

- **Style:** dark industrial metal and electronics. Driving, heavy and a little unhinged. No singing.
- **Key and speed:** E minor, 120 beats a minute, 4/4. The generated music is in E at 118, and 120 makes the loops exact.
- **Length:** 16 bars, which is exactly 32 seconds, plus the 1 second of overlap at each end. All layers must be the same length and start together.
- **Chords:** keep the same bass notes under every layer. Today’s pattern, one note a bar, is E, E, G, D, E, E, A, G.

The game tracks “heat” from 0 to 1. Exploring is about 0.15, a fight runs from 0.35 up to 1 as enemies and explosions add up, and a boss is always 1.

| Name | Layer | Plays when |
| --- | --- | --- |
| `musCalm` | Drone, distant metal, unease | Heat below 0.25, and menus |
| `musBass` | Distorted bass line | Heat above 0.25 |
| `musDrums` | Kick, snare, metal percussion | Heat above 0.25 |
| `musDrive` | Faster percussion and rhythm guitar or synth | Heat above 0.55 |
| `musLead` | Main riff | Heat above 0.7 |
| `musPeak` | Everything unleashed: power chords, crashes | Heat above 0.88, and bosses |
| `musSlow` | Drone and a slow pulse, replacing all the others | Slow motion |

These are single pieces outside the layers.

| Name | Used for | Length |
| --- | --- | --- |
| `musBack` | Crash and riser when slow motion ends and the layers return | 1.5 s |
| `musBoss` | Boss arrives | 3 s |
| `musWin` | Ship captured | 8 s |
| `musLose` | Your robot is scrapped | 5 s |
| `musYard` | Repair yard: slow, greasy, mechanical groove | stereo loop, 64 s |

## Batch 2: parts being built now

The names below are reserved for these parts. Check lengths with Paul before final mixing, because the animations are still being finished.

### Ships that break apart

In the “Wreck the warship” mission you destroy key parts of a 620 m ship, get blown into space, fly along the hull and escape before it explodes. These should be the biggest sounds in the game.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `loaderGo` | Ammunition loader explodes. Three files, each bigger than the last | 1 to 2 s | 3 |
| `bowTear` | Front of the ship tears off: 3 s of rising metal groans, a huge rip, then debris drifting away | 9 s | 1 |
| `airRush` | You are dragged into space. A roar that thins to near silence | 4 s | 1 |
| `wingTear` | Wing cracks off, then drifting debris | 8 s | 1 |
| `shipSnap` | The whole ship breaks in two. The mission’s big moment | 9 s | 1 |
| `tailTear` | Tail comes off | 9 s | 1 |
| `podBreak` | Turret or side pod breaks away | 1.5 s | 3 |
| `turretFire` | Hull gun shoots at you | 0.4 s | 4 |
| `lockGo` | Spine lock destroyed. Deep, structural | 2 s | 3 |
| `hullGroan` | The ship straining around you, at random moments | 3 s | 5 |
| `airBack` | Re-entering the ship: air and room sound return | 1.5 s | 1 |
| `coolantGo` | Coolant tower bursts with steam | 1.5 s | 4 |
| `reactorLoop` | Critical reactor whine. The game raises its pitch over a 55 s countdown | loop, 4 s | 1 |
| `windowDive` | You dive through the great window: glass, then silence | 2 s | 1 |
| `finalBlast` | 3 s of chained explosions, then the whole ship bursts | 10.5 s | 1 |

### Flying in space

Outside the ship, sound should be muffled and bass-heavy, as if heard through the robot’s own body. The game will do that with a filter, so record everything normally. Your thrusters and guns stay clear.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `ambSpace` | Inside the robot’s body: low hum, slow machinery | stereo loop, 20 s | 1 |
| `thrustLoop` | Your thrusters | loop, 3 s | 1 |
| `thrustGo` | Thruster boost | 0.5 s | 3 |
| `hullStep` | Feet clamp onto the hull | 0.3 s | 4 |
| `hullHit` | You slam into the hull | 0.5 s | 3 |

### Galactic war map

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `musMap` | Map music: vast, cold, a war across a galaxy | stereo loop, 64 s | 1 |
| `mapZoomIn` | Flight from the galaxy to a ship or planet | 2 s | 1 |
| `mapZoomOut` | Pull back to the galaxy | 1.2 s | 1 |
| `mapLocked` | Mission not open yet | 0.3 s | 1 |
| `mapOpen` | A new mission or sector opens | 1.2 s | 1 |
| `mapRaid` | The enemy is attacking a ship you captured | 1.5 s | 1 |
| `mapLost` | A captured ship is lost | 1.5 s | 1 |
| `deckOpen` | Ship’s deck plan unfolds | 0.6 s | 1 |

### Torpedo launch and arrival

You are sealed in a torpedo and fired at light speed to every mission. The timings come from the map prototype. Keep these as separate files, because the player can skip ahead.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `torpSeal` | Casing closes round the robot and locks, from 0.9 to 1.8 s | 1.5 s | 1 |
| `torpFire` | Engine lights, then the launch down the tube | 1 s | 1 |
| `torpWarp` | Light speed | 2.3 s | 1 |
| `torpFall` | The target rushes up | 1.8 s | 1 |
| `torpHit` | Impact on a white flash: thud and ringing metal | 1.2 s | 2 |
| `torpLeak` | Hissing and creaking seams | 1 s | 1 |
| `torpBurst` | Casing blows open into six petals, which clang down | 2 s | 2 |
| `botRise` | Robot’s servos as it stands up, ready to fight | 1.5 s | 1 |

`torpHit` and `torpBurst` each have two files: take 1 for a room in a ship, take 2 for open ground.

### New places and their hazards

Each place needs a background loop of about 20 s in stereo.

| Name | Place |
| --- | --- |
| `ambWard` | Repair ward with dead robots on racks: quiet machine hum, servo twitches |
| `ambServer` | Server core: fans, data chatter |
| `ambGarden` | Garden under a glass roof: dripping water, soft air, leaves |
| `ambTurbine` | Turbine hall: deep whine, steam |
| `ambCargo` | Cargo hold: belt motors, chains |
| `ambCantina` | Robot bar: electronic murmur, a tinny tune |
| `ambPit` | Gladiator pit: a robot crowd, with cheers and groans |
| `ambDesert` | Desert battlefield: gritty wind, a distant battle |
| `ambIce` | Ice field: thin wind, creaking ice |

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `rackTip` | Tall server rack creaks and tips | 0.8 s | 3 |
| `rackHit` | It hits the next one, and they fall like dominoes | 0.6 s | 4 |
| `mastFall` | 12 m radio mast groans, then crashes down | 4 s | 1 |
| `stackFall` | Stack of cargo containers tips over | 2.5 s | 2 |
| `treeFall` | Tree cracks and falls | 1.8 s | 2 |
| `turbineGo` | Turbine spins up and tears loose | 2 s | 1 |
| `turbineRun` | Runaway turbine grinding across the room | loop, 3 s | 1 |
| `turbineHit` | It hits a wall | 1 s | 2 |
| `rollLoop` | Cable drum or boulder rolling | loop, 2 s | 2 |
| `crusherUp` | Cargo crusher rises | 1 s | 1 |
| `crusherGo` | Cargo crusher slams down | 0.8 s | 2 |
| `tankBurst` | Water tank bursts in a wave | 1.8 s | 2 |
| `floodZap` | Electrified water crackling | loop, 3 s | 1 |
| `bottleGo` | Gas bottle or beer keg takes off like a rocket | 1.2 s | 3 |
| `armMad` | Berserk repair arm swinging a cutting beam | loop, 3 s | 1 |
| `podOpen` | Robot storage pod opens | 1 s | 2 |
| `pitBlades` | Blades rise from the pit floor and spin | loop, 2 s | 1 |
| `geyser` | Hiss for about 1 s as a warning, then a blast | 2.5 s | 2 |
| `spireGo` | Ice spire cracks and shatters | 1.8 s | 2 |
| `bottles` | Row of bar bottles smashing | 1 s | 3 |
| `jukeDie` | Jukebox tune winds down and dies | 2 s | 1 |

### Robot dinosaurs

These are enormous machines, so build the roars from turbines, hydraulics and tearing metal with an animal shape. The warnings need precise lengths, because players dodge by ear.

**Tyrannosaur:** 9 m tall, boss of a desert last stand.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `rexStep` | Very heavy footstep | 0.5 s | 5 |
| `rexRoar` | Entrance, and again at half health | 2.2 s | 2 |
| `rexJaw` | Warning before a bite: servo winds up | 0.5 s | 2 |
| `rexBite` | Steel jaws snap shut | 0.3 s | 3 |
| `rexCharge` | Warning before a charge: foot scrapes, turbine rises | 0.9 s | 2 |
| `furnaceUp` | Warning before fire breath, rising | 1.1 s | 1 |
| `furnace` | Fire breath, up to 3 s | loop, 3 s | 1 |
| `rexTail` | Warning whoosh before a tail swipe | 0.6 s | 2 |
| `rexFall` | It collapses | 1.5 s | 1 |
| `rexDeath` | Dying roar as the power fails | 3 s | 1 |

**Raptors:** 3 m tall, hunting in packs of 4 to 6.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `rapStep` | Metal claw tick. You hear them before you see them | 0.15 s | 8 |
| `rapCall` | Pack calls to each other before attacking | 0.6 s | 6 |
| `rapPounce` | Warning shriek before a leap | 0.45 s | 3 |
| `rapSlash` | Claw slash | 0.25 s | 4 |
| `rapDeath` | Destroyed | 0.8 s | 4 |

**Triceratops:** 4.5 m tall, charges through walls in the Gladiator pit.

| Name | Used for | Length | Takes |
| --- | --- | --- | --- |
| `ramStep` | Footstep | 0.4 s | 5 |
| `ramSnort` | Warning before a charge: hoof scrape and steam | 1 s | 2 |
| `ramRun` | Charging | loop, 2 s | 1 |
| `ramHit` | Smashes through a wall | 0.8 s | 3 |
| `ramStuck` | Horns stuck in a wall, motor straining | 1.5 s | 1 |
| `ramHorn` | Horn snaps off | 0.5 s | 2 |
| `ramArc` | Warning: electricity builds between its horns | 0.7 s | 1 |
| `ramDeath` | Destroyed | 2 s | 1 |

`partOff` is shared by all three: a slab of armour torn off, 0.6 s, 4 takes.

## Batch 3: planned missions

Don’t make these yet. They show what is coming, so the earlier batches can share a style. Nothing here is built, and lengths will be set when each mission is made.

| Mission | What happens | Sounds it will need |
| --- | --- | --- |
| Hold the line | Place gun turrets and defend a core against waves | `turretPlace`, `turretShot`, `turretBreak`, `trapSet`, `trapGo`, `barrier`, `wallCut` (enemies burning through the wall), `coreLow`, `scrapGet` |
| Break-in | Chase a ship through debris, then cut a hole in its hull | `clampOn`, `cutLoop`, `cutDone`, `debrisBy`, `spotted`, `vaultOpen` |
| Last stand | Kill as many as possible before a place falls | `hordeLoop` (a marching army on the horizon), `wallFall`, `transportGo`, `countUp`, `musStand` |
| Planetfall | Drop through gunfire and capture a gigantic gun | `dropLoop`, `flak`, `bigGunFar`, `bigGunFire`, `bigGunTurn`, `warshipFall` |
| Labyrinth | One enormous spider with miniguns hunts you in the dark | `spiderStep`, `spiderFar`, `spiderWall` (ripping a wall away), `spiderGun`, `spiderHurt`, `liftDrop`, `airlockGo`, `spiderDie`, `musHunt` |
| Zombie ship | Destroyed robots keep standing up again | `zomRise`, `zomMoan`, `zomDrag`, `zomPiece`, `virusLoop`, `virusDie`, `ambDead` |
| Gladiator | Fight in a pit before 10,000 robots | `crowdCheer`, `crowdBoo`, `crowdRoar`, `gunThrow`, `gateUp`, `pitLava`, `musPit` |
| Patchwork | A boss rebuilds itself from the wreckage you left | `patchPull`, `patchBuild`, `patchRise`, `patchHurt`, `scrapBurn`, `patchDie` |
| Trojan Horse | Hide in a crate, then burst out in the enemy’s hangar | `beltLoop`, `scanBy`, `scanNear`, `crateBurst`, `fighterStart`, `fighterFire` |
| Runaway train | Fight along the roof of a speeding space convoy | `trainLoop`, `gantryBy`, `uncouple`, `carCrash`, `trainBrake`, `trainJump` |
| Kraken | A giant machine creature crushes your ship | `krakWrap`, `krakArm`, `krakArmOff`, `krakCrush`, `krakEye`, `krakRoar`, `krakDie` |
| Bank heist | Steal a captured star from a vault and carry it out | `lockTurn`, `lockOpen`, `vaultDoor`, `starLoop`, `starThrow`, `starBurn` |
| David and Goliath | Climb a walking war machine as tall as a tower | `golStep`, `golFar`, `golKnee`, `golShake`, `golHatch`, `golHeart`, `golFall` |
| Kaiju rampage | You pilot a robot so big that warships reach your knee | `kaiStep`, `kaiSwat`, `kaiGrab`, `kaiThrow`, `kaiRoar`, `towerCrush`, `rivalRise`, `musKaiju` |

The planned planets also need backgrounds: `ambScrap` for a world made of scrap, `ambLava`, `ambCity` for a city under attack at night, `ambCapital` and `ambHarbour`.

## Plugging the files in

The game has no audio files and no code to load them yet. This section adds both, and the generated sounds stay as a fallback, so files can arrive a few at a time.

### How it works today

- The code is at [henders23/starbot](https://github.com/henders23/starbot): plain JavaScript with no build step. Finished work is on `main`. Branch `next` holds newer parts that are waiting to be merged, so check with Paul which one to build on.
- All sound is in `js/audio.js`, generated by the browser’s Web Audio system.
- The rest of the game calls `G.sound(name, position, volume)`. Without a position, the sound plays at full volume in the centre.
- `Audio.play` handles distance, left and right, and a minimum gap between repeats of a sound. Reverb, slow-motion muffling and a final compressor follow.
- `Audio.music()` generates the music from `heat` and `calm`, where `calm` means slow motion.
- Browsers allow sound only after the player’s first click, so the title screen is silent until then.

### What to deliver

Put everything in a folder called `audio` beside `js`: the MP3 files, `CREDITS.md` and `sounds.json`. That last file lists every sound:

```json
{
  "smg": {"files": ["smg_1.mp3", "smg_2.mp3"], "gain": 0.5},
  "fireLoop": {"files": ["fireLoop_1.mp3"], "gain": 0.4, "loop": [1, 5]}
}
```

`gain` is the volume from 0 to 1. `loop` gives the start and end of the repeating part in seconds.

### Code to add

Add these two methods to the `Audio` class in `js/audio.js`:

```js
async loadBank(){
  const base=new URL('../audio/',import.meta.url);
  const list=await(await fetch(new URL('sounds.json',base))).json();this.bank={};
  await Promise.all(Object.entries(list).map(async([n,s])=>{try{
    s.buffers=await Promise.all(s.files.map(async f=>
      this.ctx.decodeAudioData(await(await fetch(new URL(f,base))).arrayBuffer())));
    this.bank[n]=s;
  }catch(e){console.warn('sound missing:',n,e);}}));
}
playFile(n,g=1,pan=0){
  const c=this.ctx,b=this.bank?.[n];if(!b)return null;
  b.i=((b.i??-1)+1)%b.buffers.length;
  const s=c.createBufferSource(),a=c.createGain(),p=c.createStereoPanner();
  s.buffer=b.buffers[b.i];
  s.playbackRate.value=clamp(this.ts*1.1+.1,.35,1)*(b.loop?1:rnd(.96,1.04));
  if(b.loop){s.loop=true;s.loopStart=b.loop[0];s.loopEnd=b.loop[1];}
  a.gain.value=g*(b.gain??1);p.pan.value=pan;
  s.connect(a);a.connect(p);p.connect(this.sfx);s.start(0,b.loop?b.loop[0]:0);
  return{
    set(g,pan=0){a.gain.setTargetAtTime(g*(b.gain??1),c.currentTime,.05);p.pan.setTargetAtTime(pan,c.currentTime,.05);},
    stop(t=.15){a.gain.setTargetAtTime(0,c.currentTime,t/3);s.stop(c.currentTime+t*2);}};
}
```

Then make two small changes in the same file:

1. In `play`, straight after `if(g<.02)return;`, add `if(this.bank?.[n])return void this.playFile(n,g,pan);`
2. In `start`, after the audio system has been created, call `this.loadBank().catch(()=>{})`

These changes were tried in Chromium on a copy of branch `next`, with test tones and the sound system running on its own. MP3 and WAV files played, a loop kept running, and a missing file fell back to the generated sound. They haven’t been tried in the published game or in other browsers.

### What still needs code

- **New names:** each sound outside batch 1a needs a `G.sound('name', position)` call where the event happens.
- **Loops:** start one with `playFile`, keep what it returns, then use `set` as the player moves and `stop` when the event ends.
- **Slow motion:** a loop that is already running also needs its `playbackRate` updated.
- **Music:** start all the layers at the same moment, connect them to `this.mg` instead of `this.sfx`, and fade each one by `heat`. Keep the generated music until every layer is ready.
- **Settings:** the game has one volume slider. A separate one for music would be worth adding.
- **Publishing:** the `audio` folder must be published with the game’s other folders.

### Checking the result

Open the weapons playground from the title screen. It gives you every gun, endless ammunition and a steady supply of enemies. Then play the bridge capture mission for bosses, doors and music, and the repair yard for the workshop. Listen on laptop speakers as well as headphones.
