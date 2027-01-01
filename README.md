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
