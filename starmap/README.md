# Galactic war map (prototype)

A 3D galaxy of 30 missions for Warbot: Hullbreaker. Pick a mission to zoom into its ship or planet, read the objectives, and launch there by torpedo. Serve the repository root and open `/starmap/`. It is not wired into the game yet: wins and losses are pretended with buttons, and progress saves under `hull_map` in the browser.

- `data.js`: sectors, missions, mission types, objectives, experience and campaign rules
- `galaxy.js`: the galaxy, front line, fleets and routes
- `ground.js`: planet battlefields and their weather, cities, walls and crowds
- `launch.js`: the torpedo launch, light speed, arrival and burst. `CUT` holds the timing
- `torpedo.js`, `ships/torpedo_burst.js`: the baked burst, copied from branch `claude/project-thread-ie498i`
- `fonts.js`, `fonts/`: Tektur and Chakra Petch (SIL Open Font License), copied from `next`
- `bot.js`, `bot/`: the player robot, copied from the `realism-pass` models
- `hulls.js`, `ships/`: four hull models from henders23/rangers, combined into 13 ship types
- `outlines.js`, `decks.js`: traced outlines, and the rooms, lifts and routes generated inside them
- `plans.js`: the small animated mission plans
- `kit.js`, `tex/`: shared helpers and the scanned metal surfaces (CC0, from `realism-pass`)
- `map.js`: the camera, the interface and ships breaking apart
- `tools/trace.html`: traces outlines from the hull models
