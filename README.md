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
- js/places/: nine new places, the walkthrough and remixed missions
  - index.js: the list of places, their light and sky, and the `tour` and `remix` modes that main.js looks up
  - rooms.js: seven handmade rooms, each with a possible doorway in the middle of every side. planets.js and land.js: two planet surfaces, with ground, sky, sun and weather
  - join.js: `join(world,['ward','pit','cargo'],random)` lays rooms out with corridors and returns their doors, entry points and clear outer walls
  - remix.js: `remix({rooms,jobs,boss,seed})` is a whole mission; anything left out is drawn from the seed. Jobs are clear, wreck and hold
  - parts.js: about 40 destructible things. chaos.js: what they do when they go (topple, roll, fly, flood, feed the crusher)
  - a level uses them after `wake(world)` from join.js. Tests: test/places.mjs, test/wreck.mjs, test/remix.mjs, test/walk.mjs
- js/gfx.js: quality presets, baked light grid, materials, post-processing
- js/skins.js, models/: the player, eight enemy robots, the Dreadnought and the machine pistols (made in Tripo, cut into rigid parts on the game's joints, with a lighter far version of each)
- tex/: scanned metal and floor surfaces, loaded by `loadSurfaces` in js/gfx.js before the game starts
- js/kit.js, js/geo.js: scenery and geometry builders
- js/robots.js: weapons, the wheel enemy, robot parts and animation. js/fx.js: particles. js/audio.js: synthesised sound

`test/bot.mjs` plays a mode automatically. In `test/`, run `npm install`, then `node bot.mjs capture 300 normal`. Needs Chrome.

`test/orders.mjs rules` checks the mission orders, `test/orders.mjs shots medium desk|phone` takes pictures of them.

`test/act.mjs <quality> 'name,name'` takes staged screenshots, `test/real.mjs desk|phone` uses real input.

`tools/` holds the scripts that turned the Tripo models (`tools/tripo`, `packr.mjs` with the cutting rules in `cfg2.mjs`) and the scanned textures (`tex.cjs`, `hero.cjs`) into game files. Paths inside them point at the machine they were written on.

Surface scans, all CC0: PaintedMetal012 and PaintedMetal004 from ambientCG; metal_plate_02 and rusty_metal_04 from Poly Haven. For the planets: gravelly_sand, rock_face_03 and snow_02 from Poly Haven and Ice001 from ambientCG, colour-balanced so the game can tint them.

## Robot upgrades
- js/upgrades.js: experience, ranks, points, the 18 upgrades and what they do in play. Missions call `Progress.award(xp, [[label, xp]])`; `Progress.rank` and `Progress.points` are readable. Saved in localStorage as `sb5_bot`.
- js/garage.js: the upgrade screen. `game.garage.open(done)` shows it from any menu and calls `done` when the player leaves.
- js/yard.js: the repair yard behind it. It borrows the game's robots, particles, sun and sky while it is open.
- js/gear.js: the parts that upgrades bolt onto the robot, in the yard and in missions.
- test/upg.mjs checks all of this; test/yard.mjs and test/gear.mjs take pictures. Set `window.STARBOT_PREVIEW` to a number before main.js loads to start with that many points.

Fonts, both SIL Open Font License (texts in fonts/): Tektur for the title, headings, buttons and numbers, and Chakra Petch for small text. js/fonts.js holds them, so they also load in a sandboxed page.

js/hud.js is the in-game display (it builds its own elements inside #hud) and js/holo.js scans the real models into line art for it. A boss gets its scanner from its model and its parts list, so nothing extra is needed for a new one.
