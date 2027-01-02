# Warbot: Hullbreaker
Browser third-person shooter, three.js 0.180 (vendored). No build step: serve this folder over HTTP and open index.html.

- js/main.js: loop, camera, bullets, explosions, HUD, menus
- js/actors.js: player, weapons (GUNS), enemy types (TYPE) and AI
- js/combat.js: where shots land, limbs coming off, staggering, knockdowns and crawling
- js/squad.js: enemy squads, cover, flanking, grenades and panic
- js/edge.js: the spare core (a fatal hit becomes a last chance to get up)
- js/boot.js: the kick (F), robots as bowling balls, grenades kicked back
- js/over.js: overdrive, every 20th robot in a combo
- js/grudge.js: the robot that scrapped you comes back with a name and a bounty
- js/elites.js: five specialists that need different tactics, which missions have them, their tags and tips
- js/daily.js: today's job, one scored fight a day with a twist (TWISTS)
- js/honours.js: ten feats, each with a paint for the robot (HONOURS)
- js/photos.js: pictures of the best moments, `G.photos.want(score, caption, delay)`
- test/blind.mjs and test/scenes/: film the same fight in two versions of the game and shuffle them for a blind comparison
- js/arsenal.js: railgun, saw blades, gravity gun, black hole, hacking darts, party bombs
- js/hazards.js: fire, arcs, cryo, loose missiles, gravity failure. js/comedy.js: silly deaths
- js/capture.js: capture the bridge (bay, foundry power, shielded captain on flagships, the helm); js/boarding.js: what boarders bring to a counterattack (pods through the roof, charges that damage the ship)
- js/prize.js: the captured ship from outside, turning its guns on its escort
- js/escort.js: an enemy escort that jumps in next to a ship in space, shells the player (a red ring marks each landing), and is broken up by what drifts into it. Used by Wreck the warship.
- js/missions.js: survival and weapons playground scripts, upgrades
- js/orders.js: mission orders (text, markers, floor arrows, goals and timers); how to use them is at the top of the file. js/greenscreen.js: the green terminal look they are drawn in, after the ASCII/CRT scene in henders23/animation. js/vt323.js: its font (SIL Open Font License, fonts/OFL-VT323.txt)
- js/levels.js: the two maps. js/world.js: level kit, collision, navigation, destruction
- js/places/: nine new places, the walkthrough and remixed missions
  - index.js: the list of places, their light and sky, and the walkthrough; js/missions/places.js makes missions of them
  - rooms.js: seven handmade rooms, each with a possible doorway in the middle of every side. planets.js and land.js: two planet surfaces, with ground, sky, sun and weather
  - join.js: `join(world,['ward','pit','cargo'],random)` lays rooms out with corridors and returns their doors, entry points and clear outer walls
  - remix.js: `remix({rooms,jobs,boss,seed})` is a whole mission; anything left out is drawn from the seed. Jobs are clear, wreck and hold
  - parts.js: about 40 destructible things. chaos.js: what they do when they go (topple, roll, fly, flood, feed the crusher)
  - a level uses them after `wake(world)` from join.js. Tests: test/places.mjs, test/setpieces.mjs, test/remix.mjs, test/walk.mjs
- js/gfx.js: quality presets, baked light grid, materials, post-processing
- js/skins.js, models/: the player, eight enemy robots, the Dreadnought and the machine pistols (made in Tripo, cut into rigid parts on the game's joints, with a lighter far version of each)
- tex/: scanned metal and floor surfaces, loaded by `loadSurfaces` in js/gfx.js before the game starts
- js/kit.js, js/geo.js: scenery and geometry builders
- js/robots.js: weapons, the wheel enemy, robot parts and animation. js/fx.js: particles. js/audio.js and js/soundbank.js: spatial effects, looping machinery, seven synchronized combat layers, boss and mission scores, and fallback effects
- [audio/CREDITS.md](audio/CREDITS.md) and [audio/sounds.json](audio/sounds.json): sources, playback settings and files for [the sound list](docs/sound-list.md). The claude.ai link holds at most 512 files, so there send link/audio/ (made by `node tools/pack_audio.mjs`) plus the single files it lists, as audio/. Anywhere else, use the audio folder as it is. Run `node audio.mjs` in test/ to check playback in Chrome.

`test/bot.mjs` plays a mode automatically. In `test/`, run `npm install`, then `node bot.mjs capture 300 normal`. Needs Chrome.

`test/orders.mjs rules` checks the mission orders, `test/orders.mjs shots medium desk` takes pictures of them.

`test/act.mjs <quality> 'name,name'` takes staged screenshots, `test/real.mjs` uses real input.

`tools/` holds the scripts that turned the Tripo models (`tools/tripo`, `packr.mjs` with the cutting rules in `cfg2.mjs`) and the scanned textures (`tex.cjs`, `hero.cjs`) into game files. Paths inside them point at the machine they were written on.

Surface scans, all CC0: PaintedMetal012 and PaintedMetal004 from ambientCG; metal_plate_02 and rusty_metal_04 from Poly Haven. For the planets: gravelly_sand, rock_face_03 and snow_02 from Poly Haven and Ice001 from ambientCG, colour-balanced so the game can tint them.

## Planetfall

Mission type `drop`, played at Big Ugly (scrap), Cold Comfort (ice) and Ember Gate (lava). All of it is in `js/planetfall.js`; what differs between the planets is the `PLACE` table at its top. From the title screen the three planets take turns: win one to see the next.

- Phases: fall, flak line, the gun fires, climb, firing room, run. Checkpoints 1 to 3 start at the climb, the firing room and the run.
- Reusable parts: `SkyShip` (a warship over a planet that can be hit, split and dropped), `Flak`, `GreatGun`.
- A level with raised floors sets `w.lvl=(x,z)=>height`, so pickups and boss introductions appear on them. Spawn robots there with `{drop: height + .3}` or more.
- `js/places/land.js` now has `scrap` and `lava` ground as well as desert and ice.
- When the flak line breaks, `landing()` drops friendly pods onto the field and two robots (Rivet and Clamp, through `G.mates.join(n, crew)`) join for the climb. `w.pads` are lift pads at the foot of the gun that throw you up to the first terrace.
- Test: `CHEAT=1 node test/planetfall.mjs ember low 0 300 /tmp/p 15` plays it with a simple bot and takes pictures; `node test/planetlook.mjs /tmp/m` shows the three maps.

## Tower defence and last stands
- Hold (`await game.play('hold')`, js/hold.js): keep a control core running. B opens the building menu, 1 to 7 pick, a click places or upgrades, X salvages, N starts the next wave early for scrap. At set waves the robots cut through a wall and one corridor is sealed. Three layouts: `depot`, `gate` and `bell` in `PLACE`. `twist` there gives a wave a surprise from the `TWIST` table: `bomb` (carriers that must be shot before they reach the core), `dark` (the lights fail) or `grav` (gravity fails around the player). Free play opens with a camera sweep; on the war map the torpedo arrival is the opening.
- Last stand (`await game.play('stand')`, js/stand.js): three rings of wall, four transports and no way to win. Once a transport is away the end counts as a win, and pay goes from half to one and a half times the base as the count goes up to 600. Three places: `ridge` and `light` are outdoors, `bye` is a station. The people being saved are `new Crowd(G,{friend:true})`: nothing hurts them, and they run to each transport as it boards.
- js/turrets.js has the turrets, barricades and charges, and the robots' way to the core; its numbers are in `WORKS`. js/horde.js is the army on the horizon.
- `node test/bot.mjs hold 600 normal 0 gate` plays one with a simple robot player (`stand` with `ridge`, `bye` or `light` too). `node test/shots.mjs` takes staged pictures.

## Air attacks

`js/air.js` holds a light fighter and a 22 m gunship that circle and strafe the player on planet missions, and a 36 m corvette that hovers and turns its loaded side to them. They come down when their engines are shot off; fighters also lose wings, burst, ram and hit each other. Wrecks plough through whatever is on the ground and stay as cover. The "Air raid" menu entry (`js/airfield.js`) is a worked example on its own desert map.

```js
const r=G.air.raid({fighters:3,bombs:true,onDone(){...}});
G.orders.give({icon:'kill',text:'Shoot down the fighters',kill:r.marks});      // r.engines marks the engines instead
G.air.raid({gunship:1,around:{x,z},drops:true,crashAt:{x,z}});                  // circles a place, lands troopers, falls where you say
const c=G.air.raid({corvette:1,drops:true});                                     // hovers beside the player and sprays from four side turrets
G.orders.give({icon:'break',text:'Shoot off its turrets',kill:c.turrets});      // then c.engines brings it down
```

Every option is listed above `raid()`. Call `G.air.ready()` when the map loads so the first raid does not stutter. The map needs open sky: a room with a ceiling well above 30 m. Craft climb over or turn past colliders in their path, so give masts and towers a `solid` of their full height; a fighter that fails to clear one crashes into it. If a room has `hgt(x,z)`, craft stay above the hills outside the fighting ground. Aiming at an aircraft leads the shot, and rockets fired with one in the sights home in on an engine. A map may set `w.present(game)` to place the sun each frame.

`node test/air.mjs low 100 0` plays the raid by itself (quality, seconds, starting attack 0 to 2). `node test/corvette.mjs medium 90 /tmp/cv` does the same for the corvette and takes pictures.

## Robot upgrades
- js/upgrades.js: experience, ranks, points, the 18 upgrades and what they do in play. Missions call `Progress.award(xp, [[label, xp]])`; `Progress.rank` and `Progress.points` are readable. Saved in localStorage as `sb5_bot`.
- js/garage.js: the upgrade screen. `game.garage.open(done)` shows it from any menu and calls `done` when the player leaves.
- js/yard.js: the repair yard behind it. It borrows the game's robots, particles, sun and sky while it is open.
- js/gear.js: the parts that upgrades bolt onto the robot, in the yard and in missions.
- test/upg.mjs checks all of this; test/yard.mjs and test/gear.mjs take pictures. Set `window.STARBOT_PREVIEW` to a number before main.js loads to start with that many points.

Fonts, both SIL Open Font License (texts in fonts/): Rajdhani for the title, headings, buttons and numbers, and IBM Plex Mono for small text. js/fonts.js holds them, so they also load in a sandboxed page.

js/hud.js is the in-game display (it builds its own elements inside #hud) and js/holo.js scans the real models into line art for it. A boss gets its scanner from its model and its parts list, so nothing extra is needed for a new one.

## Ships that break apart
- `js/breakup.js` cuts a ship hull into pieces once, then moves the pieces on the graphics card in one draw call. Any mission can use it:
  - `await game.hull('raider')` before `game.begin(...)` loads a ship (`raider`, `escort`, `machine`, `alien`).
  - In the map function, `w.ready = game => { w.ship = new Ship(w,'raider',{len:620,keep:'aft'}) }`. The bow points along +x.
  - `ship.snap('guns'|'reactor'|'engine',{keep,thrust})` breaks the ship across. `ship.breakOff(name)` takes one side part: `wingL`, `wingR` on the raider, `podL`, `podR` on the escort; the `SIDE` table lists the rest. `ship.punch(x,y,z,r)` opens a hole. `ship.blow(x,y,z)` destroys everything.
  - `shatterRoom(w,room,ship.root)` and `ship.addRoom(room,pieces,section)` make a room you can walk in tear open and drift away with its section.
  - `ship.grip(points, radius, depth)` bends the plating under something that squeezes the ship, such as a tentacle. `points` is its centre line in the world, close to the hull. Call it again with the same array and a new depth whenever you like. Call `ship.gripPrep([[points, radius], ...])` while loading: eleven paths take about half a second. `test/grip.mjs` takes pictures.
- `js/space.js` is flight outside the ship and `Target`, a ship part that can be shot. It does nothing in missions without `w.ship`.
- `js/wreck.js` is the worked example, the "Wreck the warship" mission.
- `ships/*_break.js` hold the big break-ups, worked out in advance with Physika: `tools/physika/pieces.mjs` writes the pieces, `bake.py` runs the physics. The game only plays them back.
- Tests: `wbot.mjs [easy|normal|hard] [checkpoint] [seconds]` plays the mission, `wreck.mjs shots medium 1|2|3` takes pictures of each act, `split.mjs <ship> <break>` shows one break-up.

## Break-in
`js/missions/breakin.js` is the mission, `js/breakin.js` the map and script, `js/chase.js` the flight. You chase a ship through wreckage, clamp on and cut a hole; each of the three places to cut drops you into a different room (stores, robot hall, guard room). Creep past 384 sleeping robots, crack the vault, wake all of them, then leave by your own hole or cut a new one before the ship jumps. An alarm turns it into a fight and only costs the bonus. The hull is picked from the place on the war map (`hullOf`).
- `new Chase(G, {from, to, y, z, seed, threat, range})`: carries the player toward a far point through rings, debris and flak. `update(dt)`, then `done` (0 to 1) and `over`.
- `new Racks(G, bays)`: hundreds of sleeping robots as light copies, with the nearest few drawn as real ones. `wake(b)` turns one into an enemy, `rouse(x, z)` lights their eyes outward.
- `new Cutter(G, at, normal, radius)`: a glowing cut in any surface. `set(0 to 1, dt)`, then `open()`.
- `node test/breakin.mjs normal store own mule` plays it by itself; the options are at the top of the file.

## Kaiju rampage
The player is the giant: the robot stays its normal size and the city is a miniature (1 unit is about 150 m), so the camera, shadows and effects all still work. Everything is in `js/kaiju/`; `play.js` is the mission and says what the other files do.
- `city.js`: every building can be cut at any height and the top falls onto its neighbours. `new City(w)`, then `hurt`, `cut`, `quake`.
- `titan.js` takes over the player object for one mission and gives it back in `dispose()`. `rival.js` is the boss, `units.js` the fleet, fighters, tanks and mechs.
- Test: `cd test && node kaiju.mjs low play /tmp "" 0` plays it with a bot from a checkpoint (0 to 3); `node kaiju.mjs high shots <folder>` takes pictures of each moment.

## Ramming Speed and the starbase
- `js/missions/ram.js` is the mission (`await game.play('ram')`); the rooms and story are in `js/ram.js`, the crash in `js/impact.js`. The ship you steal is the `machine` hull, or the `raider` where the map says frigate.
- `js/starbase.js` builds a 2.5 km starbase in code and cuts it into 889 pieces like any ship. `await loadStarbase(gfx)`, then `new Starbase(w,{at:[x,y,z]})`. `far(eye,dir,dist)` draws it as if it were that far away.
- `ships/starbase_break.js` is the crash, worked out in advance with Physika by `tools/physika/ram.py`.
- `tools/starbase_lite.mjs` writes a small copy of the starbase for the war map.
- Tests: `wedge.mjs` checks the player can always fly free of the hull. `wbot.mjs normal 0 260 ram [frigate:680]` plays it, `rams.mjs` and `ram.mjs` take pictures of the mission and of the crash.


## The Kraken
`js/missions/kraken.js` is the mission (`game.play('kraken')`, retry points 1 gun deck, 2 hold, 3 reactor, 4 outside, 5 the eye). `js/kraken.js` is the machine: a body with one great eye, eleven arms made of armoured links, and a body that comes apart in pieces at the end. The top of the file says how to place it, make an arm reach in through a hole or wind one round something, and blow an arm off at its joint. All links share a few instanced meshes, so a screen full of arms is a handful of draw calls.
`node test/kraken.mjs [quality] [letters]` takes staged pictures of each act. `node test/kbot.mjs [easy|normal|hard] [retry point] [seconds] [1: cannot die]` plays it without drawing.

## David and Goliath, walking machines and the city
A tower in the enemy capital stands up and walks. You break two of its legs, climb its back while it tries to shake you off, wreck its balance and its heart from inside, and jump as it falls. `js/missions/goliath.js` is the definition, `js/goliath/map.js` the four places, `js/goliath/hull.js` the machine's shapes, `js/goliath/script.js` what happens. It opens the place "Tall Order" on the war map.
- `js/giants.js`, for any very large walker: `new Giant(world,{...parts})`, then `step(leg,x,z,{T,lift,land})` and `update(dt)`. The legs bend by themselves and are solid. `Weak` is a part you can shoot, with armour plates that fall off first. It goes straight into an order's `kill` list.
- `js/city.js`: `new City(world,{hole,seed,lit})` is a whole city in one draw call, with streets and traffic. `crush(x,z,r,dx,dz)` knocks towers over and `tilt(pos,quat)` turns it under a place that is meant to be moving.
- `w.lvl=(x,z)=>height` tells robots and pickups about floors that are not at ground level. A room with `probe=false` takes no reflection picture, for open places.
- Tests: `gbot.mjs [easy|normal|hard] [checkpoint] [seconds]` plays it, `gagain.mjs` runs it twice and checks nothing is left behind, `gol.mjs <folder> medium street,wake1,fight,climb,heart,ride,out3` takes pictures.

## Arriving by torpedo
- `G.arrive({outdoor})` at the top of a mission's `start()`: a torpedo stands where the player starts, leaks light, bursts open, and the robot stands up in control after 3 seconds. Any key skips. `outdoor:true` is for planets. The mission's own `update` begins when the player has control.
- `js/torpedo.js` is the torpedo by itself and needs only three.js; its first lines show how to use it elsewhere. `ships/torpedo_burst.js` holds the pieces and their motion at 30 frames a second, made by `tools/physika/torpedo.py`. `test/torp.mjs in|out` takes pictures.

## Robot dinosaurs
Robot dinosaurs: js/dinos.js holds the Tyrant, the Ram and the raptors (how to spawn them, how much room they need and how the player beats them is at the top of the file), js/dinopose.js moves them, js/dinopit.js is the Dinosaur pit mode. Nothing loads until `loadDinos(game)` is called. The models were made in code by `tools/dino` (`node tyrant.mjs` rewrites models/tyrant.js; js/dinomodel.js unpacks it), with no outside assets. `test/dino.mjs <quality> 'name,name'` takes pictures of every move, and `test/bot.mjs dinos 120 normal 2` plays from round 3.

## The story
Kiln, a voice in your head, narrates; Sterling, a robot off the same bench, keeps coming back. Everything hangs off `G.story` (`js/story/index.js`), and only the campaign has it.
- **The words** are all in `js/story/script.js`, one id a line. `node tools/story.mjs ids` prints the whole script. To add recorded voices, give the sound bank an entry called `vo.<id>` (for example `vo.scene.furnace.2`): the caption then plays it and lasts as long as the recording.
- **Captions** are `js/story/teller.js`: `G.story.teller.tell(lines,{film,map,done})`. No speech bubbles.
- **Scenes between missions** are drawn by the war map (`starmap/scenes.js`). The third item of a line in `SCENES` is a cue, and `CUES` says what the picture does for it: the set, the camera and the cast. `due()` in `js/story/index.js` decides which scene comes when. Space or a click moves on a line, Escape skips, and the Story button on the map replays them.
- **Sterling** is `js/story/sterling.js`. It walks into one mission in each act, after the first win there, and leaves beaten or after about a minute. On the Crown of Scrap it is the last fight, after the Dreadnought, with a checkpoint in front of it.
- What has been seen is kept in the browser as `sb5_story`; `{"off":true}` turns the story off, which is how the other tests run.
- Tests: `story.mjs` (the start of a campaign), `endings.mjs` (the ends of the acts), `scenes.mjs <folder>` (a picture of every line), `nemesis.mjs f1..f4` (the fights).

## Intro movie
- `js/intro.js` is the movie, drawn live by the game: about 74 seconds, eleven shots, text on screen and no voices. It plays on the first visit (`sb5_intro` in localStorage remembers that), never by itself for people who ask for reduced motion, and again from "Watch the intro" on the start screen. Esc, Enter, Space or a click skips it. It runs into the start screen's own opening.
- One entry of `SHOTS` is one shot: `d` seconds, `set` (city, orbit or foundry), `say` [from, to, words], `loops` and `snd` from the sound bank, `on(m)` once at the cut, `up(m,t,k,dt)` every frame. It borrows the robots, particles, sun and sky, and `close()` gives them back.
- `game.movie.open(true)` plays it at once; without `true` it waits for a key first, because browsers allow no sound before one.
- `test/intro.mjs shots` takes pictures, `use` checks starting, skipping, replaying and giving everything back, `film` saves every frame and the sound.

## Start screen
- `js/start.js` is the screen, `js/title3d.js` the steel title. The top of start.js says how they join the game: `game.start.open()` (called by `title()`), `close()`, `leave(fn)`.
- The menu is whatever buttons are in `#menu nav`, in order; a `<small>` inside a button is its description and class `hot` marks the first choice. Anything that takes over the screen without going through `begin()` or the repair yard must call `game.start.close()` first.
- The title's letters come from Rajdhani Bold: `python3 tools/title_glyphs.py font.woff2 "LETTERS"`, pasted into title3d.js.
- `test/start.mjs <quality> <seconds,...> <width> <height>` takes pictures, `test/start_use.mjs` works the menu with the keyboard.

## Field guide

* Hold Space through landing to slide. Dive into a wall at speed to rebound. A close Breaker blast can knock enemies into cargo, explosive tanks or a second robot. Drop a suspended container near coolant and kick the frozen survivors. Stunts restore focus.
* Aim down sights to identify vulnerable parts. Shooting both Marauder guns changes its attacks. The Foreman leaks burning fuel, the Dreadnought can lose its legs and the Tyrant vents heat. Watch the floor before committing to a slide.
* A returning rival can brace for a kick or protect itself against your preferred direct-fire weapon. Headshots bypass the extra armour. Veterans can rally a squad. Stop a retreat during a boarding action to collect the bounty immediately.
* Quick Battle groups missions by style. Arrow keys browse, Enter launches and Escape returns. Threat ratings and durations are estimates. Records are local to this browser.
* Open **Service record** in the repair yard to save or fit up to three builds and choose a trophy. Fitting a build reallocates existing points. Service marks and scars are cosmetic.
* **After action** on the results screen opens the damage bill, photographs and a short slow-motion replay. Photographs download as PNGs. Highlights are silent and held in memory. Disable recording in Settings to avoid copying frames. The flash option reduces the intensity of effects. Some transient light and flicker remain.
* A captured fleet supports the final assault. Evacuations during Last Stand supply the breach. The best rescue count at each site counts once. Campaign history predating these counters has no rescue or lifetime kill totals to import.

### Regression checks

Run each with Node from the repository root after installing the test dependencies. Set CHROME_PATH to the local Chromium executable. These use the existing manual-tick browser harness.

| Test | Coverage |
| --- | --- |
| `test/assault.mjs` | Tin Whistle, fleet support, hull batteries, smelter, relay and weapon identifiers |
| `test/pressure.mjs` | Boss transitions, grudge gear and retreat, Long Knife relay |
| `test/service.mjs` | Mission previews, results, saved builds and trophies. Set SHOTS to an existing folder for screenshots. |
| `test/last-watch.mjs` | Sterling checkpoint, helm, fleet shutdown and campaign credits with scripted damage |
