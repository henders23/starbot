# Adding a mission

1. Write `js/missions/<name>.js`. It exports one object (below).
2. Add one line to `LIST` in `js/missions/index.js`: `{id:'zombie',type:'zombie',file:()=>import('./zombie.js')}`.

The war map then shows every place of that type as playable. Until then the place says "Not built yet" and the routes run past it. Add `quick:['Zombie ship','One line about it']` to the same line to put it in the Quick battle list. You do not need to touch `js/main.js`, `index.html`, the title screen, the results screen or the experience code. Test with `await game.play('zombie')` in the console, or `game.play('zombie', game.war.op(NODE.nurse,'zombie'))` to play it as a place on the map.

```js
export default {
  map(w, op) {},             // build the level, as in js/levels.js. Set w.start and w.drops
  script(G, op) {            // return the running mission
    return { S: {}, start(cp) {}, update(dt) {} };   // cp is the checkpoint number, 0 at first
    // also optional: music:'musHunt' a looping track that replaces the usual score while it is set,
    // draw(B,dt) put robot parts you own on screen (G.bots is open), present(dt,rdt) every drawn frame, even paused,
    // key(code) return true to take a key press, dispose() when the level goes away
  },
  arrive: {},                // arrive by torpedo; {outdoor:true} on planets. Leave out to do it yourself or not at all
  sounds: /^(zom|virus|ambDead)/, // optional: fetch these sounds from audio/sounds.json when it starts
  same: true, // optional: the map is the same every time, so its reflections are only captured once
  load: async (G, op) => {}, // optional: fetch models first, such as await G.hull('raider')
  won: 'Ship destroyed',     // heading on the results screen
  lost: 'Scrapped',          // optional heading, or G => text
  pay: ['Ship destroyed', 1200],   // label and base experience when played outside the campaign
  feat: G => ['Both wings torn off', 0.5],   // optional bonus, 0 to 1, worth up to 15% of the base
  opening: 'Hold the arena', // optional shout at the start
  checkpoints: false,        // only if a retry should always start from the beginning
};
```

- Win with `G.win()`. Dying is handled. Save progress with `G.checkpoint(n)`; `start(n)` is called on a retry and has to put the player and level in that state.
- Say what to do next with `G.orders` (top of `js/orders.js`).
- If you keep numbers for the results or the feat, put them on `G.stats`.
- Everything you add to the scene goes in `w.scene`, or is removed in a `dispose` you own. A mission must survive being started twice in a row.
- `G.mission.S.loop='cutLoop'` keeps a looping sound from audio/sounds.json going; set it to null to stop.
- On the map, `places:['pit']` in the list line gives a mission to particular places only. It wins over a general mission of the same type.

## What `op` tells you

`G.op` is where the mission is being played. From the title screen it is `{free:true, threat:3}`, so give everything a default.

| Field | Meaning |
|---|---|
| `place`, `name`, `type`, `hull`, `biome`, `outdoor` | the place on the map |
| `threat` | 1 to 5. Enemy health, damage and aggression already follow it |
| `sector` | 0 to 2 |
| `seed` | a fixed number for the place. Use it to choose rooms for remixed missions, so a place keeps its layout |
| `flagship`, `defences` | defences still standing: `escorts`, `shields`, `guns`, `alarm` |
| `foes`, `bossHp` | multiply reinforcements and boss health by these |
| `raid` | true in a counterattack |
| `why`, `order` | why this fight matters, and the same as a short order (26 letters at most); the words are in starmap/why.js |
| `replay` | the player has won here before |

Guns the player has found, covering fire (T) and full magazines from captured ships are given before `start` runs.

## Remixed ships
A Capture at any place without its own mission plays `remix` (places.js): three handmade rooms drawn from `op.seed`, so a place always gives the same ship. An optional `rooms(op)` on a mission returns `[[room, what you do there]]`, which the war map shows. A place can also have its own words on the map: `as:{<type>:{goal,aims,beats,awe,note}}` in starmap/data.js.

## Useful pieces
- New enemies: `G.cls[name] = class extends G.Enemy` and `addKind(name, build, count)` in js/robots.js; then `G.spawn(name, x, z, {drop: 10})`. js/dinos.js is a worked example with a boss that has breakable parts.
- Aircraft: `G.air.raid({...})`, options at the top of js/air.js. A planet level can use `js/places/planets.js` or the desert in js/airfield.js.
- Rooms: js/places/rooms.js and `join()`. Ships that break apart: README, "Ships that break apart".
- The arena: `build(w)` in js/places/arena.js gives a pit with gates, blades, lava, screens and spotlights (`w.arena`). `new Crowd(w, seats)` in the same file draws thousands of robots that cheer and do the wave in a few draw calls; any level can use it. js/missions/gladiator.js shows timed waves through the gates and guns thrown to the player.
- Crowds that fight: `Crowd` in js/crowd.js (not the seated one in arena.js) draws a couple of hundred robots that walk, stare, cheer, flee, charge the player and turn into real enemies when they get close. Explosions, bullets and the railgun hit them. Options at the top of the file; js/trojan.js uses most of them.
- Camera moves: set `G.cin = (camera, rdt) => {...}` and set it back to null. The camera then glides back behind the player in about half a second. It jumps instead if the player is more than 16 m away, a wall is between, or the camera was looking back at the player.
- From one place to another: `G.cut(() => {...})` fades to black, runs the function in the dark and fades in again. It returns false if a fade is already running. The player cannot be hurt meanwhile. `{out:.28,in:.5}` sets the two lengths.
- Robot allies, turrets and giant set pieces: keep them in your own file and say so at its top, so other missions can use them.
- A captured ship seen from outside (js/prize.js): `fetchPrize(op)` at load, then `new Prize(G,{end:'broadside',done(){G.win()}})`. Ends: `broadside`, `jump`, `silence`. Call its `update(dt,dt)` each frame and `dispose()` with the mission; if `.ok` is false the hulls were not there yet, so just win. `hullMesh(gfx,kind,len)` in js/breakup.js gives a whole hull to put in a view.
- The captured star and melting walls: js/star.js (`Star`, `Melt`; how to use them is at the top of the file). js/missions/heist.js uses both. Test: `node test/heist.mjs normal 0 600` plays the heist by itself; the second number is the checkpoint.
- Turrets, walls and robots that attack them: `new Works(G, {...})` in js/turrets.js, with an optional building menu. An army on the horizon in one draw call: `new Horde(w, {...})` in js/horde.js. Both explain themselves at the top of the file; js/hold.js and js/stand.js use them.
- A mission that ends when the player goes down, but still counts as a win: js/stand.js gives `G` its own `die` and takes it away again in `dispose`.
- Robot allies and giant set pieces: keep them in your own file and say so at its top, so other missions can use them.
- The runaway train: js/train/. `Train` (cars.js) keeps every car as its own set of meshes, so `T.cut(i)` can leave car i and everything behind it to derail with the robots still on it. `Track` (track.js) is the landscape rushing past: `bore(at, len)` a tunnel, `leap(on)` light speed, `dock(at)` a station ahead. `Marks` (marks.js) paints a red warning lane on a floor for any big attack. Falling off costs 24 hull and a cable hauls you back. `node test/trainbot.mjs normal` plays it, `node test/train.mjs medium <folder>` takes staged pictures.

## Robots that get back up, and walls that blow out

`js/undead.js` is a virus any mission can use: `const U=new Undead(G,{rise:[4,7],max:22,onFall,onRise,onWreck})`. A robot that is shot dead falls whole, twitches and stands up again as a zombie, missing what was shot off. Crushing, burning, melting, freezing, space, a big enough blast, or shooting the body while it lies there wrecks it for good. Call `U.update(dt)`, `U.draw()` and `U.dispose()` from the script. `U.lay()` puts a dead robot on the floor, `U.wake(e,t)` raises it, `U.zombie()` drops in one that is already up, `U.hold=true` keeps bodies down, `U.collapse(x,z)` ends them all in a wave. Bosses are left alone; `relapse` in zombie.js shows one that dies twice.

`Blowout` in `js/deadship.js` is a stretch of hull plates that blows out and takes the crowd with it before a shutter closes. Its wall edges must be `'open'`.

A script may have `loops()` returning `[[name,position,amount,rate]]` for looping sounds to hear this frame.

Any robot whose tint (or instance colour) stays below .92 in every channel gets no enemy outline. Use it for bodies and scenery made from robot models.

Film a whole playthrough with `FILM=<folder> EVERY=5 QUAL=medium` in front of zbot, mazebot, `kennels.mjs bot`, kbot or bot.

Tests: `node test/zbot.mjs [easy|normal|hard] [checkpoint] [seconds]` plays the zombie ship, `node test/zshot.mjs high bay,burn` takes pictures.
- Mazes: `layout(seed, opt)`, `raise()` and `moving()` in js/maze/map.js build a maze of wall panels round clearings you choose. js/maze/kennel.js (pens with gates) is the second example of its use.

## Friends and scrap arms

In act two two robots, Nut and Bolt (`js/mates.js`, `G.mates`), join the player in capture, wreck, defend, drop, stand and ram missions. Put `mates:false` in the mission's def if they would get in the way. In act three a heavy's gun can be picked up and worn on the shoulder (`G.worns`). Both are set up by `js/war.js`, from `op.crew` and `op.scrap`.

## Waves (js/waves.js)

`survive` is endless in the arena, `raid` is the counterattack: two waves in one room of the ship, then a run to the next room for three more. Each wave is a kind from `KIND`: its order, the warning before it, its light (`tint`, `amb`), who comes (`who(n)`) and what happens on a timer (`every`). Add a kind there and put its name in `LINE` (the fixed first sixteen), in the `pick` list in `survive`, or in the list in `raid`.

To look through a whole mission: `FILM=/tmp/pics EVERY=5 QUAL=medium node test/bot.mjs raid 200` (also trainbot.mjs and heist.mjs) saves a picture every five seconds of play.

## Specialists

`js/elites.js` has five robots that ordinary shooting does not solve, each with its own colour: bulwark (yellow shield, get behind it), warden (blue
halo, shields the others, scrap it first), marksman (red laser, break its line of sight), bombard (orange mortar, get in close) and harpooner (green cable, dive).
They appear only in the missions listed in `ROSTER` at the top of that file, where one in every few arrivals is swapped for one. To put them in a mission,
add a line there; to place one by hand, `G.spawn('marksman',x,z,{drop:9})`. Pass `plain:true` to `G.spawn` for a robot that must never be swapped.
Endless waves ask for them by name (`wall`, `snipe` and `hooks` in `js/waves.js`). Marksmen need long sight lines and bulwarks need room to walk round them.
`node test/elites.mjs rules` checks that the wrong answer fails and the right one works; `node test/elites.mjs look <folder>` takes pictures.
