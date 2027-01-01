# Campaign star map (prototype)

A clickable star map for Warbot: Hullbreaker. Serve the repository root and open `/starmap/`. It is not wired into the game yet: wins and losses are pretended with buttons, and progress saves under `hull_map` in the browser.

- `data.js`: sectors, missions, mission types, experience and campaign rules
- `hulls.js`, `ships/`: four hull models from henders23/rangers, combined into 13 ship types
- `outlines.js`, `decks.js`: traced outlines, and the rooms, lifts and routes generated inside them
- `plans.js`: the small animated mission plans
- `map.js`: the 3D scene, the interface and ships breaking apart
- `tools/trace.html`: traces outlines from the hull models
