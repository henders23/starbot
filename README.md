# Warbot: Hullbreaker
Browser third-person shooter, three.js 0.180 (vendored). No build step: serve this folder over HTTP and open index.html.

- js/main.js: loop, camera, bullets, explosions, HUD, menus
- js/actors.js: player, weapons (GUNS), enemy types (TYPE) and AI
- js/combat.js: where shots land, limbs coming off, staggering, knockdowns and crawling
- js/squad.js: enemy squads, cover, flanking, grenades and panic
- js/arsenal.js: railgun, saw blades, gravity gun, black hole, hacking darts, party bombs
- js/hazards.js: fire, arcs, cryo, loose missiles, gravity failure. js/comedy.js: silly deaths
- js/missions.js: capture (three rooms, three bosses), survival and weapons playground scripts, upgrades
- js/orders.js: mission orders (text, markers, floor arrows, goals and timers); how to use them is at the top of the file. js/greenscreen.js: the green terminal look they are drawn in, after the ASCII/CRT scene in henders23/animation. js/vt323.js: its font (SIL Open Font License, fonts/OFL-VT323.txt)
- js/levels.js: the two maps. js/world.js: level kit, collision, navigation, destruction
- js/gfx.js: quality presets, baked light grid, materials, post-processing
- js/skins.js, models/: the player, eight enemy robots, the Dreadnought and the machine pistols (made in Tripo, cut into rigid parts on the game's joints, with a lighter far version of each)
- tex/: scanned metal and floor surfaces, loaded by `loadSurfaces` in js/gfx.js before the game starts
- js/kit.js, js/geo.js: scenery and geometry builders
- js/robots.js: weapons, the wheel enemy, robot parts and animation. js/fx.js: particles. js/audio.js: synthesised sound

`test/bot.mjs` plays a mode automatically. In `test/`, run `npm install`, then `node bot.mjs capture 300 normal`. Needs Chrome.

`test/orders.mjs rules` checks the mission orders, `test/orders.mjs shots medium desk|phone` takes pictures of them.

`test/act.mjs <quality> 'name,name'` takes staged screenshots, `test/real.mjs desk|phone` uses real input.

`tools/` holds the scripts that turned the Tripo models (`tools/tripo`, `packr.mjs` with the cutting rules in `cfg2.mjs`) and the scanned textures (`tex.cjs`, `hero.cjs`) into game files. Paths inside them point at the machine they were written on.

Surface scans, all CC0: PaintedMetal012 and PaintedMetal004 from ambientCG; metal_plate_02 and rusty_metal_04 from Poly Haven.

## Air attacks

`js/air.js` holds a light fighter and a 22 m gunship that circle and strafe the player on planet missions. They come down when their engines are shot off; fighters also lose wings, burst, ram and hit each other. Wrecks plough through whatever is on the ground and stay as cover. The "Air raid" menu entry (`js/airfield.js`) is a worked example on its own desert map.

```js
const r=G.air.raid({fighters:3,bombs:true,onDone(){...}});
G.orders.give({icon:'kill',text:'Shoot down the fighters',kill:r.marks});      // r.engines marks the engines instead
G.air.raid({gunship:1,around:{x,z},drops:true,crashAt:{x,z}});                  // circles a place, lands troopers, falls where you say
```

Every option is listed above `raid()`. Call `G.air.ready()` when the map loads so the first raid does not stutter. The map needs open sky: a room with a ceiling well above 30 m. Craft climb over or turn past colliders in their path, so give masts and towers a `solid` of their full height; a fighter that fails to clear one crashes into it. If a room has `hgt(x,z)`, craft stay above the hills outside the fighting ground. Aiming at an aircraft leads the shot, and rockets fired with one in the sights home in on an engine. A map may set `w.present(game)` to place the sun each frame.

`node test/air.mjs low 100 0` plays the raid by itself (quality, seconds, starting attack 0 to 2).

## Robot upgrades
- js/upgrades.js: experience, ranks, points, the 18 upgrades and what they do in play. Missions call `Progress.award(xp, [[label, xp]])`; `Progress.rank` and `Progress.points` are readable. Saved in localStorage as `sb5_bot`.
- js/garage.js: the upgrade screen. `game.garage.open(done)` shows it from any menu and calls `done` when the player leaves.
- js/yard.js: the repair yard behind it. It borrows the game's robots, particles, sun and sky while it is open.
- js/gear.js: the parts that upgrades bolt onto the robot, in the yard and in missions.
- test/upg.mjs checks all of this; test/yard.mjs and test/gear.mjs take pictures. Set `window.STARBOT_PREVIEW` to a number before main.js loads to start with that many points.

Fonts, both SIL Open Font License (texts in fonts/): Tektur for the title, headings, buttons and numbers, and Chakra Petch for small text. js/fonts.js holds them, so they also load in a sandboxed page.

js/hud.js is the in-game display (it builds its own elements inside #hud) and js/holo.js scans the real models into line art for it. A boss gets its scanner from its model and its parts list, so nothing extra is needed for a new one.
