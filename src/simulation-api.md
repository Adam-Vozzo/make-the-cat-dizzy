# Simulation contract

Load [simulation.js](simulation.js) as a classic script for `window.DizzySim` or use CommonJS in Node. Coordinates are CSS pixels relative to the full canvas. Times are seconds and angles are radians.

## Start a round

- `DizzySim.types` maps 23 breed IDs to shared descriptors including `loops`, `batch`, `isBoss`, `resistant` and `attackKind`. `DizzySim.powers` describes the four bonuses.
- `DizzySim.roster(level, dailyKey = '', seed = 1)` returns breed IDs in spawn order. Levels 1–100 form the campaign (`campaignLength`). Higher numbers are Endless waves. A UTC `YYYY-MM-DD` key selects a five-cat daily independent of level and seed.
- `DizzySim.create({width, height, top, bottom, level, dailyKey, seed, onEvent})` returns a simulation. Only width and height are required. HUD insets default to 84 above and 24 below. Play starts at level 1 with the roster defaults above.
- `DizzySim.practice({ids, width, height, onEvent})` uses the supplied breeds, no HUD insets and level 1 rules. [The lesson](lesson.js) positions the cats, uses real stroke detection and skips `step` to keep them still. Keep its events separate from saved progress.

## Input and time

- Send one pointer through `sim.down(x,y)`, `move(x,y)` and `up(x?,y?)`. Only a held stroke lights `laser: {x,y,active}`. A stationary press can lure cats. `drawing` and `trail` describe the live stroke. Keyboard and Assist send the same samples.
- `up` resolves the last sample. `cancel()` drops the stroke silently. Both extinguish the light, reset uncaught regular cats and return each boss to its last full bar. A break also clears the combo and requires a new press. `resize(width,height,top?,bottom?)` cancels input, clears hazards and repositions the scene.
- Call `step(dt)` on unpaused frames, including the celebration. The simulation advances in 1/120-second ticks. `clock` includes all ticks. `elapsed` runs from the first press or successful `takePickup()` until the last capture. `par` is a star target. Play continues beyond it.
- `pickup` is null or `{x,y,r,kind}`. Tap, cross or enclose it, or call `takePickup()` between strokes. Catnip sets `slow` for 4s and the bell sets `bell` for 6s. Both clear warnings and hazards and suppress attacks. Cherries set `twin` for 5s. The hourglass adds 6s to `par`. From level 41, packs of three or more offer one refill after half are caught and the first pickup is gone.
- `cloud` is null or `{x,y,r}`. Enclosing its center breaks the line before rewards. Storms start at level 4. From level 51 they drift along the longer playfield axis on a 12s cycle tied to `elapsed`.

## Cats and attacks

- Use `cat.slot` or object identity to distinguish cats in `sim.cats`. Breed `id` can repeat. Captured cats remain in the array with `captured` true and `age` counting from capture. `size` is the reference radius, `vx,vy` are post-collision velocities in pixels per second, `facing` and `spin` are ±1, and `pounce` ranges from 0 to 1.
- Each valid loop adds one to `progress`, or two with cherries. A regular cat has `batch === 0` and needs all `type.loops` dots in one stroke. Every boss has `batch === 3`. Cherries stop at the end of the active bar.
- For bosses, `progress - progress % batch` is the number of saved dots. A release, cut or cancellation drops the remainder without lowering `credited`. Checkpoints last for this attempt. The first loop of each bar, including a retry, sets `barStarted` to `elapsed`.
- Filling a bar before capture starts `rest`. The boss leaps, can still cut a line and cannot gain dots. When `rest` ends, `opening` prevents new warnings from that boss for 0.75s. Loops still count afterward. [The input controller](../game.js) ends a held Assist stroke at departure and starts another when the boss reopens.
- Bosses escape loops larger than `π × (2.45 × size)²`. After level 20, the first checkpoint at or beyond halfway triggers `rush`, delays scheduled attacks for 2.25s and tightens the limit to `π × (1.92 × size)²`.
- `attack` is null or a warning with `{kind,age,duration,r,dx,dy,counter}`. A loop interrupts ordinary warnings. A resistant cat flinches for 0.12s and can keep its warning or start a counter on first engagement. Counters leave a close lane. Geometry uses `rays`, a mark's `center`, a wave's `inner` or a sweep's `inner,angle,arc`.
- `hazards` hold `{cat,kind,x,y,r,age,duration,...}` for moving fan shots, expanding waves, rotating sweeps, stationary marks and boss ground attacks. They survive release. Capturing the owner removes its hazards. A cut after level 20 or while hazards exist clears all hazards and warnings and delays scheduled attacks for 2.3s.

## Boss ground attacks

Read `sim.hazards` for `kind === 'den'`. The center and outer radius stay fixed. `inner` gives the radius of a safe center, zero for a disk. Both new and existing ink can be cut once `age >= warmup`. The total `duration` includes this warning. These marks emit no separate `warn` or `strike` events.

- **Retreat** (`retreat === true`). At departure the boss clears its own windup and earlier ground marks. A new mark can appear at takeoff unless catnip, the bell, another cat's hazards or a pending windup blocks it. The takeoff mark can shift back up to `0.85 × size` on a short leap. Ground marks leave room for a close orbit of `1.6 × size` around each neighbor when placed. Extra marks depend on breed and available space. After landing, marks that encroach within `1.62 × size` of their owner disappear. [The campaign guide](../docs/campaign.md#where-bosses-leave-danger) lists each pattern.
- **Unfinished bar** (`retreat === false`). After level 20, holding a partial bar within `2.55 × size` of an engaged boss can mark the light's position once the field is clear. The delay from `barStarted` falls from about 1.63s to 1.19s as difficulty increases. The disk has radius `1.26 × size`, warns for 0.8–0.95s and stays active for 1.12s. Completing the bar clears it.

## Points and stars

A cat counts once per loop if `progress` beats its previous `credited` value. These fresh advances add to `combo` and reset `comboTime` to 3s. Rebuilding lost dots pays nothing. A perfect loop has circularity `4π × area / perimeter² ≥ 0.84` and area at most `π × (2.5 × sum of target sizes)²`.

- Each fresh advance pays 100 points, plus 20 per combo step above one (up to 240 extra), plus 150 for a perfect loop. Use the combo **after** all advances. Each additional fresh cat in the loop adds 300.
- Each capture adds `500 + 200 × cat.type.loops`. At completion `stars` is one for clearing, one for zero `breaks` and one for `elapsed <= par`.

## Synchronous events

`onEvent` receives `{type,...}` during input or stepping. Construction emits nothing. The caller handles navigation and celebration timing.

| Event | Additional fields | Meaning |
| --- | --- | --- |
| `loop` | `cats,x,y,area,points,perfect,combo,multi,trail` | One rewarded loop before captures. `multi` counts eligible targets. Points exclude capture bonuses. |
| `capture` | `cat,x,y,points` | Catch bonus awarded. |
| `complete` | None | Once after the final capture, with results ready. |
| `release` | `x,y,trail,reset` | Stroke lifted. `reset` lists cats that lost progress, including bosses with a partial bar. |
| `break`, `storm` | `x,y,trail,reason,cat` | A cut from `contact`, `strike` or `storm`. The storm has no owner. |
| `miss`, `escape` | `x,y,trail` | Empty loop or oversized boss loop. `escape` also includes `cat`. |
| `warn`, `strike` | `cat,attack,x,y` | Windup starts or resolves. |
| `rush`, `depart`, `opening` | `cat,x,y` | Tighter phase, retreat or return to play. |
| `catnip`, `power` | `x,y,kind,cats` | Pickup activated with all live cats. Only the leaf emits `catnip`. |
