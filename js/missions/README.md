# Adding a mission

1. Write `js/missions/<name>.js`. It exports one object (below).
2. Add one line to `LIST` in `js/missions/index.js`: `{id:'zombie',type:'zombie',file:()=>import('./zombie.js')}`.

The war map then shows every place of that type as playable. Until then the place says "Not built yet" and the routes run past it. You do not need to touch `js/main.js`, the title screen, the results screen or the experience code. Test with `await game.play('zombie')` in the console, or `game.play('zombie', game.war.op(NODE.nurse,'zombie'))` to play it as a place on the map.

```js
export default {
  map(w, op) {},             // build the level, as in js/levels.js. Set w.start and w.drops
  script(G, op) {            // return the running mission
    return { S: {}, start(cp) {}, update(dt) {} };   // cp is the checkpoint number, 0 at first
  },
  arrive: {},                // arrive by torpedo; {outdoor:true} on planets. Leave out to do it yourself or not at all
  load: async G => {},       // optional: fetch models first, such as await G.hull('raider')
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
| `replay` | the player has won here before |

Guns the player has found, covering fire (T) and full magazines from captured ships are given before `start` runs.

## Remixed ships
A Capture at any place without its own mission plays `remix` (places.js): three handmade rooms drawn from `op.seed`, so a place always gives the same ship. An optional `rooms(op)` on a mission returns `[[room, what you do there]]`, which the war map shows. A place can also have its own words on the map: `as:{<type>:{goal,aims,beats,awe,note}}` in starmap/data.js.
