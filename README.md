# Starbot 5
Browser third-person shooter, three.js 0.180 (vendored). No build step: serve this folder over HTTP and open index.html.

- js/main.js: loop, camera, bullets, explosions, HUD, menus
- js/actors.js: player, weapons (GUNS), enemy types (TYPE) and AI
- js/missions.js: capture and survival scripts, upgrades
- js/levels.js: the two maps. js/world.js: level kit, collision, navigation, destruction
- js/gfx.js: quality presets, baked light grid, materials, post-processing
- js/robots.js: robot models and animation. js/fx.js: particles. js/audio.js: synthesised sound

`test/bot.mjs` plays a mode automatically. In `test/`, run `npm install`, then `node bot.mjs capture 300 normal`. Needs Chrome.
