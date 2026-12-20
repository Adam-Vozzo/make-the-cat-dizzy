# Make Kitty Dizzy!

Draw loops of light to catch 23 kinds of cats across 10 towns, 20 landscapes and 100 levels. Meet a boss every fifth level. Face Flare, Frost and Eclipse together in the finale, then continue in Endless.

Open [index.html](index.html) in a modern browser. The game, fonts and soundtrack work offline without installation or a server.

On the title screen, drag across the sky to try your equipped trail. Shadow Cat follows the light with its eyes. Tap the cat for a meow and a burst of hearts.

## Learn to play

Before level 1, watch each move and try it yourself. Circle a kitten, make two loops without lifting, compare two cats’ reactions and catch three kittens in one loop. Replay any step with the dots or return through **How to play → Show me**. Practice doesn't affect your records.

- **Mouse, pen or touch** — Press to lure cats to the light. Drag around a cat until every dot lights up. Lift to turn off the light.
- **Assist mode** — Enable it in **Settings**, tap a cat and hold the loop button. Freehand drawing still works.
- **Keyboard** — Choose a cat with the arrows and hold Space to circle it. Release and press again for the next cat. Press X between strokes for a bonus.
- **Pause** — Press P, Escape or the pause button. Switching tabs also pauses play. The pause card shows your current trail. Choose **Trails** to switch it, then return and tap **Resume**.

## Cats and bosses

Contact with cats or attacks breaks the line and ends your combo. So does circling a storm cloud. Clouds can drift from level 51 onward. Lifting or breaking the line clears unfinished dots on regular cats. You keep completed catches.

Circling most cats makes them wobble and interrupts their attacks. Watch the third lesson for the difference. Stars bounce off the blue paw shield above Bengal’s ears. A cat with that shield can keep attacking while you circle it. Keep close to slip inside its counter. Watch the paws and the dashed paths. A scratch reaches the tip as the cat strikes.

**Fill three dots in one stroke to save a boss bar.** If you lift or the line breaks, you keep the bars with gold checks. When the last dot fills, the boss narrows its eyes and dashes away. Lift as it leaps. A warning ring fills where it took off, then the painted ground can cut the line. Circle again when the next bar glows gold. Holding Space or Assist waits through the leap automatically.

Wide loops miss bosses. After level 20, lingering over an unfinished bar can draw a warning under your light. Finish the bar to clear that mark or lift and look for a new opening. Keep inside the gold ring that appears when you’ve filled at least half the bars.

Open **How to play → Meet the power-ups** to see the four pictures. Tap a bonus, draw through it or circle it. **Catnip** slows cats and silences attacks for four seconds. The **moon bell** silences attacks for six seconds. Both clear active attacks. **Twin cherries** fill up to two dots per loop for five seconds. They stop at the end of the current boss bar. The **hourglass** adds six seconds to the time goal.

## Stars, points and progress

- Earn a star each for catching every cat, avoiding breaks and finishing by the goal. The clock counts up from your first stroke or keyboard pickup. Play continues past the goal.
- Tight, round loops and groups earn extra points. Advance a cat past its previous best within three seconds to extend your combo. At 10×, Hyperdrive lights up. Repeating lost dots earns nothing.
- After ten levels, choose **Next town**, tap **Unlock town** on the postcard, then select its first level. **Levels** shows all ten stages per open town and lets you replay unlocked stages.
- **Star trails** starts with Butterglow. Earn **3 stars** for the first chest, then **9 stars** for each new chest. Extra stars carry over.
- Through your first clear of level 100, only new stars on the map fill the chest. Improving a level from one star to three adds two. After level 100, every star you earn on a replay or an Endless wave counts toward chests, even if you already have three stars on that level. Daily stars stay separate.
- Chests always contain a new cosmetic. The initial chances are Common 50%, Rare 27%, Epic 14%, Legendary 7% and Mythic 2%. Within a rarity each missing design is equally likely. Completed groups drop out of the draw. **Trails → Chest chances** shows the current odds.
- After opening a chest, tap **Equip** to put on the new trail and continue automatically. The left button continues with your current trail. Opening a chest from **Trails** returns you to the collection after either choice. **Reduce motion** shows the prize immediately.
- The game saves the prize before the reel starts. If interrupted, choose **Trails → See your trail**. Older saves keep unlocked trails, unopened chests and any stars already earned toward the next one.
- **Catdex** shows where to find missing cats. **Medals** tracks 19 goals and your rank. The five-cat **Daily** uses the UTC date when opened and counts toward both, with separate records and no campaign progress.

Each stage saves your best score and star count independently. The career total combines stage records and preserves higher prototype scores. Old Endless saves continue at level 21, with the previous wave and records available after level 100.

Progress and preferences stay in the browser under `mtcd_` keys in `localStorage`. Other browsers, sites and local files may have separate saves. With storage blocked, progress lasts for the session.

## Development

The browser loads plain scripts in order. [game.js](game.js) owns input, navigation and the animation clock. The [simulation](src/simulation-api.md) owns motion, collisions, attacks and scoring. [Stride](src/stride.js) animates the cats painted by [Art](src/art.js). The bundled Fredoka and Nunito licenses are in [assets](assets).

Use Node.js 24 for the build, unit tests, browser tests and offline art checks.

```sh
npm ci
npx playwright install chromium
npm run build
npm test
npm run test:art
```

Run `npm run test:unit` or `npm run test:browser` separately. Set `GAME_DIR=dist` to exercise the packaged site. Set `GAME_BROWSER=firefox` or `GAME_BROWSER=webkit` for other installed Playwright engines. Touch injection and tab focus checks require Chromium. Run `node scripts/balance.cjs` to simulate the campaign at three screen sizes.

After changing paintings, rebuild the animation and foreground masks with `node scripts/garden.cjs` followed by `node scripts/foreground.cjs`, then build again. The art check compares all 20 environments and both covers with the original pixels at rest and after motion. It also checks the two animated phone corners for movement, a clear center and clean resizing.

## Release

`npm run build` writes the site to `dist/` and three self-contained files to `release/` — `Make Kitty Dizzy.html`, [World gallery.html](docs/gallery.html) and [Trail gallery.html](docs/trails.html). The original offline filename also remains available for players with existing saves. The [Pages workflow](.github/workflows/pages.yml) builds and tests on pushes to main or manual dispatch, then uploads only `dist/`.

In the [trail gallery](docs/trails.html), select **Line cut** to see the stroke pull apart in slow motion. Choose **Catch** to switch back. The gallery can preview all 100 designs and both music themes without touching your save.

See the [campaign research and balance tests](docs/campaign.md), [roadmap](docs/roadmap.md), [release review](docs/release-review.md) and [art sources and prompts](docs/art.md).
