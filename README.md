# Starbot 5
Browser third-person shooter, three.js 0.180 (vendored). No build step: serve this folder over HTTP and open index.html.

- js/main.js: loop, camera, bullets, explosions, HUD, menus
- js/actors.js: player, weapons (GUNS), enemy types (TYPE) and AI
- js/arsenal.js: railgun, saw blades, gravity gun, black hole, hacking darts, party bombs
- js/hazards.js: fire, arcs, cryo, loose missiles, gravity failure. js/comedy.js: silly deaths and the lines robots say
- js/missions.js: capture (three rooms, three bosses), survival and weapons playground scripts, upgrades
- js/levels.js: the two maps. js/world.js: level kit, collision, navigation, destruction
- js/gfx.js: quality presets, baked light grid, materials, post-processing
- js/skins.js, models/: detailed player and Dreadnought models (made in Tripo, cut into rigid parts on the game's joints); the code-built robots are the fallback
- js/kit.js, js/geo.js: scenery and geometry builders
- js/robots.js: robot models and animation. js/fx.js: particles. js/audio.js: synthesised sound

`test/bot.mjs` plays a mode automatically. In `test/`, run `npm install`, then `node bot.mjs capture 300 normal`. Needs Chrome.

## Robot upgrades
- js/upgrades.js: experience, ranks, points, the 18 upgrades and what they do in play. Missions call `Progress.award(xp, [[label, xp]])`; `Progress.rank` and `Progress.points` are readable. Saved in localStorage as `sb5_bot`.
- js/garage.js: the upgrade screen. `game.garage.open(done)` shows it from any menu and calls `done` when the player leaves.
- js/yard.js: the repair yard behind it. It borrows the game's robots, particles, sun and sky while it is open.
- js/gear.js: the parts that upgrades bolt onto the robot, in the yard and in missions.
- test/upg.mjs checks all of this; test/yard.mjs and test/gear.mjs take pictures. Set `window.STARBOT_PREVIEW` to a number before main.js loads to start with that many points.
