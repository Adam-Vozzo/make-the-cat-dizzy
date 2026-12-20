# Art direction and production prompts

The eight supplied pictures guided the color, shape language, dry pastel grain and facial expressions. The release uses original illustrations generated with the built-in image generation tool and encoded as WebP. The supplied reference pictures are not distributed with the game. The interface uses local copies of [Fredoka](../assets/fredoka-license.txt) and [Nunito](../assets/nunito-license.txt) under the SIL Open Font License.

## How the cats move

Two transparent atlases hold the 23 faces. The first has three rows of five and the second has two rows of four. [Art](../src/art.js) pairs each face with a color palette, markings and proportions. [Stride](../src/stride.js) controls the hips, shoulders, head and individual joints of four legs. During each frame, the painter builds each cat around its current skeleton, blends in the paper texture, adds the face and paints the lit edge of dark fur. The Catdex and results use the same painter at rest.

### The title painting

[Shadow Cat’s eyes and ears](../src/cover-cat.js) use pixels from the displayed cover. The portrait and landscape paintings have separate crop coordinates. On a drag, both pupils look toward the tip of the [equipped trail](../src/menu-ink.js). On a tap, the eyes close into two arcs and the ears flick as the cheeks lift. [The mascot animation](../src/mascot.js) adds painted hearts and a gentle idle motion to the title and shooting star. The controls stay still.

### Attack poses and timing

Each face has eye and muzzle positions in its own painting. The lids close over the painted eyes and the mouth opens as the cat strikes. Pouncers lower their hips, swipers raise the near forepaw and roaring bosses lift their heads. The same skeleton supplies the attack's starting point, including the lean, facing and extra size of the cat on phones.

The [attack painter](../src/attacks.js) draws a warning line toward the locked tip over the first 190 ms. The dashed line follows the simulation's straight hit path. During the last 210 ms of a swipe, individual brush strokes fan out from the paw. They reach the ends together at impact and taper away over 400 ms. Persian casts three cream and pink strokes. The kitten scatters flowers, Sprout throws leaves, and Frost grows an ice crystal. Area warnings outline the full footprint as the color spreads. Reduced motion holds the pose and shows the full warning.

In the [third lesson](../src/lesson.js) Shadow Cat wobbles first. A chime and a glint draw attention to the shield above Bengal’s ears before the guide moves across. The same five-pointed stars that orbit a dizzy cat bounce away from the gold rim. Bengal stays focused and swipes. The shield in Help comes from the same painter.

### Dash effects

[The renderer](../src/renderer.js) paints the dash with seeded pastel dabs. It caches the central stroke and the finer curls separately so the curls can open out as the cat leaps. Actual velocity controls direction, intensity and length. Warm amber, violet and ice blue distinguish the trails. After landing, the last paint hangs in place and the sparks disperse over 220 ms. The dash sits behind attack warnings, cats and the player’s stroke. Reduce motion removes it.

## Trail illustrations

The [trail painter](../src/trails.js) uses the same brushes on the title screen, collection cards, chest prizes, pause card and playfield. A continuous light line marks the player’s path. On the newer illustrated trails, overlapping crayon dabs vary in width along that line. A small, fixed pattern of pigment breaks up the edges of each picture, so the grain travels with a turning leaf or a bouncing soda cup. The pointer glows behind the drawing. Short preview cards keep each picture inside the canvas.

Closing a loop clips the colored wash to the actual gesture. The cats stay in front. Look for the reflected moon and lilies in Moon Pond, the curtains of light in Aurora and the spiral of colored dust in Milky Way. The [trail gallery](trails.html) can replay a catch or show how the stroke separates at a cut.

## Visual review

1. Compare the lineup with the supplied references for eye size, blush, warm accents, simplified shapes and the broken edges of the pastel. Keep whiskers, ear tips and ribbons within each frame. The first head sheet needed more space between faces.
2. Inspect the walk, extended gallop, gathered gallop, pounce and dizzy expressions. Raise the head during flight to keep the forepaws in view. Check that stripes and spots remain visible after the legs are painted.
3. Test at phone size on the four original grounds. In the harbor, Shadow Cat and Tuxedo need a narrow blue edge on their dark fur. Tabby wears cream socks. Kitten has a shorter tail and a blue bow with a daisy. Removing the mint scarf cleared a loose flap that peeked out from behind the head during a run.
4. Check the different silhouettes and expressions across the cast. When a level repeats a breed, each cat needs its own clearly visible progress dots and HUD slot.

## Wind and distance

The game first draws the selected painting at native resolution. [Horizon](../src/horizon.js) traces sails, treetops, lanterns, reflections and other details from that painting. A hidden layer fills the holes with nearby sky, wall or roof colors. The red windmill turns around its hub. Lanterns swing from their cords, the telescope pivots above the fixed dome and reflections move independently of the shore.

[The garden compiler](../scripts/garden.cjs) identifies the pigment of each flower or leaf, joins the seed heads to their petals, and gives each source pixel a single owner. It writes [the part coordinates](../src/roots.js) and [a mask atlas with hidden background colors](../assets/roots.webp). [Breeze](../src/breeze.js) cuts each part from the original WebP at load time. The moving face retains the exact texture from the painting. Neighbors move at slightly different times, with stem length controlling travel. Snowdrops hang from above. The upper and lower strips share a clock, leaving the playfield still. Pause freezes this clock and Reduce motion returns both layers to their source positions.

The first motion comparison found color seams on lime leaves, loose flower centers and a mask that included Shadow Cat’s paws. Separate color ranges, grouped seed heads and fixed exclusions corrected them. A later comparison revealed gaps in the palest snowdrop petals. A separate snow palette and upper pivots keep those bells attached to their stems. After changing the source art or the masks, run `node scripts/garden.cjs`, then `npm run build` and `npm run test:art`. The test draws every painting at rest, in motion and at rest again. It checks both static frames against every source pixel, checks that both margins move and checks that the middle stays fixed.

## Production prompts

The faces and lettering use transparency. Both cover compositions and the landscapes are opaque. The final section preserves intermediate prompts used as inputs to the later passes.

### [cast.webp](../assets/cast.webp)

The second pass uses the initial head sheet and two style references.

```text
Edit target: image 1, a sheet of 15 original cat heads for running animation. Images 2 & 3 provide only stylistic inspiration. Refine image 1. Preserve each cat's design and identity, its own unique expression, color blocks, cute cheek blush, accessories, turned RIGHT pose, same exact order and spacing, orientation and 5 column x 3 row grid. Two important changes:
1. Increase the transparent gutters! Make each head about 82 percent as big as it was in image 1. Center all 15 faces with their ears and tufts WITHIN separated, evenly spaced invisible square grid cells so no silhouette anywhere even comes close to touching another or the boundaries. Top right brown kitten with blue bow must have two clearly pointed triangular upright ears to look like a CAT.
2. Make the artwork look extremely analog and tactile, with the flat uneven velvety grain of the style references. Slightly larger patches of rubbed-off chalky pigment with rough and imperfect soft speckled edges to shapes, broken paper texture in the dark colors, expressive flat crayon fill. Keep details sparse, graphic and beautifully simple. No extra lines. Tiny high shine cream catchlights in big dark inky eyes. Keep each of these fifteen distinct, same characters in their current order, absolutely no necks or torsos, no drop shadows, no white edges or outlines. Keep the background completely 100% transparent, no text or graphic elements. Wide 5:3 aspect ratio.
```

### [encore.webp](../assets/encore.webp)

The built-in image generation tool used the first transparent atlas as its style reference. The eight new faces were encoded with alpha as WebP. Sprout, Berry, Sky Lynx and Mocha occupy the first row. Scout, Flare, Frost and Eclipse occupy the second.

> Use case: game-asset. Expand the attached original game's atlas with a separate second page of 8 NEW CAT HEADS, in exactly the style and facing direction of the supplied first atlas. Make a wide landscape sheet 2:1 (four equally spaced columns and TWO rows, one isolated floating HEAD per cell) on genuine transparency. Keep 12 percent of each cell clear on every side, no touching. All heads are three-quarter view turned to the RIGHT so nose is at 69% across each head, both eyes visible with white catchlights. Absolutely NO body or neck, cut just under each chin, no ground, no text or grid lines or outlines. Match the chunky children's book wax crayon and broken grainy dry chalk pastel edges, rich flat saturated colors and graphic silhouettes. Very few big intentional details that read well at 50 pixels. Each with tiny sweet cat mouth, rose cheeks, big dramatic eyes, some looking focused and feisty. Top row left to right: 1. nimble bright mint green short-haired cat with dark teal raccoon-like eye mask, jaunty leaf sprout on head, black eyes. 2. dusty pink kitten with folded round ears, strawberry-red freckles, glossy eggplant eyes. 3. fierce turquoise blue lynx with sky blue cheek spikes and very tall navy ear tufts and large orange yellow eyes. 4. chocolate brown sleepy round cat, cappuccino swirl forehead and creamy muzzle and sleepy bright green eyes. Bottom row left to right: 1. a bright warm honey tan bobcat cub with bold brown cheek bars and feisty red bandana tied across forehead. 2. an exuberant vermilion-red lion cat with a great mane like curling bright orange flames and ivory ears, confident. 3. a mystical silver snow queen cat with upswept icy deep blue tipped fur, vivid sapphire eyes and one big sky blue snowflake on forehead. 4. the ultimate boss cat in midnight indigo with HUGE fluffy violet star-studded mane, crescent of bright gold on forehead, fierce radiant yellow eyes. Separate, equally sized floating heads, perfectly regular grid of 4 x 2. Reference is for rendering and proportion. Paint these new designs.

### [cover.webp](../assets/cover.webp)

The desktop cover uses the initial landscape composition, the revised faces and three style references.

```text
Edit the landscape splash image 1 for this original indie game. Preserve its composition very precisely for the game menu. The 2nd image is my own character sheet: use the midnight black cat with the gold star marking in the SECOND column of the TOP row as the hero, with its little red scarf from image 1. Images 3, 4 and 5 are style references ONLY for their color and texture. Do not depict any of those other characters.
Redraw all of image 1 in a much more graphic and simplified Japanese picture-book illustration style. The surface should feel like a real vintage oil pastel print on rough dark paper with coarse tactile granulation, velvety stippled texture and broken chalk edges, beautifully flat and bold limited color shapes. Extremely simplified rounded shapes with clean graphic silhouettes and NO realistic fur. Handsome, funny little dark midnight blue-black long-legged kitten pouncing diagonally upward, large triangular ears with cornflower blue inner ears, tiny yellow star marking on forehead, massive luminous yellow eyes with simple inky black pupils and one cream oval glint each focused on a bright little star it is jumping up to touch on left, red-orange circular blush patches on cheeks, tiny cute joyful open smile, little cream paws outstretched, red vermilion scarf, long curling dark tail, blue rim light. Keep the whole kitten on RIGHT of canvas inside the gold swoosh. Make the trail a beautiful dynamic loose, slightly broken textured drawing of a single elliptical golden orbit with a small glowing golden five point star. Delicate tiny scattered cream and gold twinkling stars. Playful, lively, irresistibly cute. Entire left 40 percent stays clear and deep midnight blue.

Night sky is DEEP INKY NAVY on left turning to ultramarine and rich cornflower cobalt blue on right. Minimal hand-scumbled cloud streaks. Keep illustration vivid, strongly contrasting and vibrant. A low layer of dark rolling hill silhouettes and across the bottom a lush carpet of BIG, loose, simplified hand-painted cutout daisies and stylized flowers in cream, cobalt, vermilion and golden yellow against almost black petrol-green grasses with a few lime green leaf highlights. Flowers frame just the bottom 14% and corners, like the reference in image 5. Do not make intricate or realistic. Rich grain all over. No 3d, no painted fur, no shiny toy effects, no outlines, no lettering or logo, no UI, no borders. 16:9.
```

### [portrait.webp](../assets/portrait.webp)

The phone cover follows the initial phone layout and final desktop cover.

```text
Edit the vertical game splash image 1, which is the layout template for the portrait phone version of the landscape splash illustration in image 2. Copy the exact style, colors and character of image 2 into the portrait composition of image 1. Use ALL dark navy rich silkscreen and crumbly wax crayon style of image 2, its very same simplified flat cute flying kitten with simple mitten cream feet, big yellow eyes, red-orange blushing cheeks, blue inner ears and golden forehead star with little red flying scarf. The entire cat and the ring MUST fit in the central 29% of the VERTICAL canvas at exactly center y=50% as in image 1, leaping towards the star, generous space above and below for title and buttons to be overlaid later. Keep the area above and below a vast empty expanse of very deep INKY MIDNIGHT BLUE with just a scattering of tiny star specks and touches of cobalt, gold and ivory. At bottommost 10% of frame, a beautiful low horizon with wildflowers, bold gold, blue, red and cream flowers in the style of the second image. Grainy and lovely. No lettering, no frame, no logo or text. 9:19 portrait very tall.
```

### [logo.webp](../assets/logo.webp)

The current title is **Make Kitty Dizzy!**. The lettering edit centered “Make”, replaced the middle line with “Kitty” and retained the golden “Dizzy!” and its underline. The original prompt follows for reference.

```text
Use case: logo-brand. A spectacular playful game title wordmark hand lettered by a master sign painter, isolated with a completely TRANSPARENT alpha background, landscape aspect ratio close to 1.36:1. The lettering says EXACTLY "Make the Cat Dizzy!" in THREE tight stacked centered lines. Top line "Make the" in creamy off-white, with "the" a little smaller. Second line "Cat" in very large creamy off-white with tiny cream motion whisker strokes either side of it. Third line "Dizzy!" in BIG warm sunny GOLDEN yellow. This is the whole image. Very bold chubby rounded playful bouncy hand-painted lettering in title case, lively with a slight upward tilt and irregular baseline, big friendly ball terminals, beaming with character. An expressive oversized swash descender of the y curls around under Dizzy! with a trailing golden crayon stroke. Small golden sparkle star for dot of i. Warm painterly subtle crayon grain and grainy edges, gouache brush texture. Few tiny golden twinkles to sides for balance. Chunky legible and confident silhouette, letters mostly solid. NO outlines, no bordering, no gradients, no enclosing shape. No cats, no character, no scene, no additional labels or words. Tightly cropped, transparent background.
```

### [meadow.webp](../assets/meadow.webp)

The first ground uses the revised cover and four style references.

```text
New playfield backdrop for an original game. Use image 1 for color scheme, flowers and mood; there must be NO ANIMALS, no comet, no ring or any character here. Images 2,3,4,5 are STYLE references only. Draw an EMPTY wide expansive blue meadow seen from a slightly elevated angle at night, crafted in the gorgeous tactile style of the supplied wax crayon illustrations with shapes simplified into flat blocks of color printed off-register and grainy on coarse paper. WIDE horizontal 16:9. The cats will run across the meadow once it is inside the game.
COMPOSITION: Wide open MID to DEEP CORNFLOWER ULTRAMARINE BLUE grassy meadow spanning the bottom 77% of the image, with its low rolling top crest silhouetted across the top quarter of the frame. Beautiful tranquil, velvet grainy blue open space. In the top fifth behind the meadow a thin band of almost black navy starry sky with sparse tiny cream stars and wildflowers. In front of that a rolling row of rich near-black teal bushes and simple silhouetted tree shapes with cobalt speckles at the far left and far right, top of the frame, almost like a theatrical cutout stage. A very few distant lights suggest a house on the far left tucked into the hills. Sparse motifs of tiny simplified tufts of grass and tiny ivory and pale blue flower flecks here and there. KEEP THE WHOLE CENTRAL PLAY AREA OPEN AND QUIET. A lush bottom foreground edge at the bottom 7% with graphic clusters of bold, simply painted, colorful ochre yellow, poppy red, cornflower blue and ivory wildflowers among dark green and blue-black leaves and grasses with a few bright lime leaves at the corners, framing the field. Tactile rough edges to all the silhouettes, smudgy colored pencil texture and stippled dry chalk pigment, visible velvety grain of a handmade pastel screenprint, simple rounded graphic shapes. Avoid literal scratched lines and gradients, painterly detail, empty flat vector look. No animals, no people, no trails, no paths, no spotlight, no large decorations in the middle. No text, frame, sticker or UI.
```

### [grove.webp](../assets/grove.webp)

```text
Use case: illustration-story. Create the next level landscape for the exact same game as reference 1. Match precisely its composition and the same wonderful graphic handmade velvety rough wax crayon and screenprint grain on everything. Reference 2 is for texture inspiration only. Change the location and palette. 16:9 wide full-bleed horizontal game background. FIREFLY GROVE: a deep kingfisher teal green grassy moonlit meadow surrounded by a little enchanted forest. Dark near black green rounded trees and inky pine silhouettes receding into emerald green mist at the horizon. A few glowing golden yellow fireflies in clusters among the treetops. At the bottom corners and bottom edge of frame a little ribbon of water with deep green lily pads and bright pink lotuses, white daisies, blue flowers and yellow grassy accents. Entire central 75 percent is uninterrupted EMPTY mid-deep colored field, few marks on ground for scale, no paths. The horizon and landscape vignette are confined to the top 18 percent, bright foreground elements at the very bottom edge. Keep simple and impactful and rough yet very beautifully composed, JUST like image 1. The painted landscape has absolutely NO animals, characters, text, UI, overlays, or logos.
```

### [afterglow.webp](../assets/afterglow.webp)

```text
Use case: illustration-story. Create the next level landscape for the exact same game as reference 1. Match precisely its composition and the same wonderful graphic handmade velvety rough wax crayon and screenprint grain on everything. Reference 2 is for texture inspiration only. Change the location and palette. 16:9 wide full-bleed horizontal game background. SUNSET PEAKS: violet-periwinkle alpine meadow of a deep rich mid-DARK periwinkle blue palette, boldly layered jagged indigo mountain peaks with a few rosy peach-colored patches of snow glowing in the sky at dusk at the top with deep inky navy sky and horizontal pink clouds breaking at the horizon, a warm apricot sunset low between distant mountains. In the two bottom corners and framing the bottom edge a lush foreground border of California golden poppies, vermilion, lavender wildflowers, and warm pale peach daisies against dark blue green grasses. Soothing and saturated warm vs cool tones. Entire central 75 percent is uninterrupted EMPTY mid-deep colored field, few marks on ground for scale, no paths. The horizon and landscape vignette are confined to the top 18 percent, bright foreground elements at the very bottom edge. Keep simple and impactful and rough yet very beautifully composed, JUST like image 1. The painted landscape has absolutely NO animals, characters, text, UI, overlays, or logos.
```

### [moon.webp](../assets/moon.webp)

```text
Use case: illustration-story. Create the next level landscape for the exact same game as reference 1. Match precisely its composition and the same wonderful graphic handmade velvety rough wax crayon and screenprint grain on everything. Reference 2 is for texture inspiration only. Change the location and palette. 16:9 wide full-bleed horizontal game background. MOONLIT HARBOR. A midnight purple indigo field on a hill high above the sea. At the very top a distant fishing village silhouette of little houses on a promontory with bright glowing yellow lights in their windows reflected in the bay beneath, a thin sliver of deep violet sea, luminous gold crescent moon at far right in a deep navy starry sky. Indigo brush strokes and a few little star-shaped sparks on the ground. Along the lower edge of frame clusters of hydrangea flowers and grasses with little golden fireflies, warm ivory and lilac flowers and rich pinks, some deep teal leaves. Entire central 75 percent is uninterrupted EMPTY mid-deep colored field, few marks on ground for scale, no paths. The horizon and landscape vignette are confined to the top 18 percent, bright foreground elements at the very bottom edge. Keep simple and impactful and rough yet very beautifully composed, JUST like image 1. The painted landscape has absolutely NO animals, characters, text, UI, overlays, or logos.
```

### [sky.webp](../assets/sky.webp)

This earlier night sky extends the art behind the menu on tablet and ultrawide screens.

```text
Use case: illustration-story. Create a full-bleed landscape background illustration for the PLAYFIELD of a game. WIDE 16:9. Use the input image only for art direction, colors and handmade texture. The cat and star ring and characters MUST DISAPPEAR ENTIRELY. We want JUST the rich blue sky and meadow. A tranquil nocturnal rural hillside. A huge EXPANSE of deep luminous rich mid cobalt cobalt-blue sky with velvety dry pastel grain covers 88% of frame. A few delicate pinpricks of warm vanilla stars sparsely dotted in the sky. Subtle diagonal dry brush wispy streaks of cornflower blue clouds, mainly at left and right edges, painterly midnight indigo up top. A thin row of layered rolling indigo hills along BOTTOM 12% edge of image. Tiny warm lights in a couple distant little hillside cottage windows on left. A framing of dark silhouette leaves along bottom corners. Hand-painted ivory daisies with yellow centers, cornflower blue flowers, tiny vermilion and golden flowers swaying among dark leaves in foreground at the very bottom corners. Very low horizon, KEEP MOST OF SCENE CLEAR OF CLUTTER for game action. Mood enchanted and strikingly beautiful timeless children's book. Deeply tactile hand painted rough wax oil pastel and screenprinted gouache with visible granular grain and broken dry pigment, velvety rich flat ink colors, loosely stylized. No characters, no big stars or moon, no swooshes, no text or UI.
```

## The five chapter worlds

Use the existing meadow, grove, sunset and harbor as references for the palette and the empty space needed for play. The built-in image generation tool produced eight paired compositions. Each panel was separated at its painted edge and stored as an independent WebP. The route, names and hand-picked phone framing are in [worlds.js](../src/worlds.js).

The shared prompt below was followed by the two location descriptions in each entry.

```text
Use case: game-asset. The attached image is a composition and art direction reference of one location in our game. Create an atlas page containing TWO NEW location paintings, stacked vertically. Portrait page with aspect ratio 8:9. Upper half = one complete 16:9 landscape painting filling exactly 50% of the height. Lower half = a second separate complete 16:9 landscape painting filling exactly the other half. A hard straight horizontal cut edge to edge at the exact midpoint. NO gutters, frames, borders, division lines, text, characters or UI.
Both paintings must individually match the reference composition precisely. Each is a side-on platform game stage with all scenery compressed to a THIN strip along the TOP 18% of that panel and a low natural fringe of individually distinctive flowers and plants along its BOTTOM 14%, tallest towards the sides. All plants rooted below frame. The enormous center 68% of EACH panel must be perfectly empty open playfield of flat rich dark color, like the reference, with a subtle rough velvety paper tooth and a very few tiny scattered marks. Horizon MUST be near the TOP of each panel. No perspective grid or paths. No objects at sides of play space. Scale distant scenery down. Match the distinctive confident folk illustration of the image, wax-oil-pastel on toothy paper, broken grainy marks, cut paper silhouttes, no outlines, deeply saturated colors, tactile dry crayon grain, hand painted and luminous. Preserve a similar amount of simplified detail as the reference, even the unoccupied playfield is velvety crayon. Each landscape has its own personality.
```

### [mill.webp](../assets/mill.webp) and [orchard.webp](../assets/orchard.webp)

Reference painting [meadow.webp](../assets/meadow.webp)

**Upper panel** · A sunlit enchanted windmill with red sails on rolling green hills at the right under a pink dawn sky dotted with wispy cream clouds. Open smooth deep cornflower blue field. Bottom border nodding golden black-centered sunflowers intermixed with ivory daisies and leaves.

**Lower panel** · A cherry orchard at early evening, copper pink blossoms on dark blue twisted trunks, small lanterns and a tiny cream footbridge under violet sky. Open intense dark periwinkle blue field. Red tulips and pink five-petal blossoms nestled in dark blue leaves across bottom edge.

### [fair.webp](../assets/fair.webp) and [brook.webp](../assets/brook.webp)

Reference painting [meadow.webp](../assets/meadow.webp)

**Upper panel** · The starry midsummer fair! At the upper left a single beautiful cream and red striped circus tent with pennants, warm string lights and an illuminated ferris wheel on the hill. Deep midnight sky. Open saturated ultramarine field. Tiny clusters of bright big five-petal red, ivory and golden wildflowers across bottom edge.

**Lower panel** · A forest brook at night. Layered pines and a mossy arch bridge over a short cascade at right in the distance. Bright mint light shaft, cool spruce forest at night. An empty smooth deep peacock-teal field. Speckled red fly agaric mushrooms among white violets and maidenhair fern leaves at the bottom.

### [lantern.webp](../assets/lantern.webp) and [willow.webp](../assets/willow.webp)

Reference painting [grove.webp](../assets/grove.webp)

**Upper panel** · Secret twilight bamboo wood. A dark vermilion little shrine gate on the upper left under golden hanging lanterns, layered ink-dark bamboo. Deep sea green empty field. Coral camellia blossoms and tasseled golden grass amid bamboo leaves along bottom.

**Lower panel** · An immense old willow tree in the upper right distance with hanging bead-like wisteria blooms, a little glowing door and two small round lighted windows in its trunk, stars overhead, misty teal layered trees. Empty dark jade meadow. Bright blush pink, lavender bellflowers and pale buttercups amid dark teal leaves along the bottom.

### [mesa.webp](../assets/mesa.webp) and [canyon.webp](../assets/canyon.webp)

Reference painting [afterglow.webp](../assets/afterglow.webp)

**Upper panel** · A desert plateau with isolated towering flat-topped red mesas in the upper right distance, amber sun and orange clouds, rosy horizon. Open deep dusky mulberry-purple field. Prickly pear cactus with prominent coral and golden flowers at the bottom.

**Lower panel** · A natural red rock arch over a deep canyon upper left, a flock of cumulus clouds like torn peach cotton in pink-violet twilight sky, some silver distant cliffs. Open dark blue-violet field. Golden desert daisies among powder blue spiky agave leaves along bottom.

### [summit.webp](../assets/summit.webp) and [dunes.webp](../assets/dunes.webp)

Reference painting [afterglow.webp](../assets/afterglow.webp)

**Upper panel** · Volcanic mountain at the edge of night, glowing lava streams far in the distance on right hand high ridge, red clouds overhead on purple evening sky. Open dark aubergine-purple field. Clusters of radiant orange tiger lilies and dark red foliage amongst angular obsidian stones at the bottom.

**Lower panel** · Ocean and grassy coastal dunes at dusk. Cream sailboats on a turquoise bay, a sunset gold sky and distant white cliffs on the upper left. An empty ocean blue field. Golden sea oat grasses, magenta coastal daisies, pale seashells among leaves on the bottom.

### [beacon.webp](../assets/beacon.webp) and [reef.webp](../assets/reef.webp)

Reference painting [moon.webp](../assets/moon.webp)

**Upper panel** · A striped ivory and red lighthouse atop an island on upper right throwing a warm beam over a misty moonlit ocean. Tiny boats far away. Open deep ocean-indigo field. Vivid pink sea roses and dancing reeds among blue beach rocks, a few ivory conch shells at the bottom.

**Lower panel** · Glowing coral reef seen underwater. Shallow turquoise ripples lit by golden sunlight along the upper edge above a distant dark arch of coral on the upper left. Calm empty sapphire blue field. Bright branching coral fronds, ivory anemone flowers, sea stars and golden kelp at bottom.

### [snow.webp](../assets/snow.webp) and [aurora.webp](../assets/aurora.webp)

Reference painting [moon.webp](../assets/moon.webp)

**Upper panel** · Enchanted midnight snow country. Snowdrifts and little steep navy snow-covered chalets with gold lit windows at upper left, snowy firs in the distance under a sky full of shooting stars. Quiet, empty dark cobalt field of snow in shadow. At bottom edge, crimson winter berries, snow-laden fir twigs and delicate white snowdrops.

**Lower panel** · High Arctic at midnight. A curtain of luminous pale mint green and lilac northern lights over sharp navy ice peaks, very distant, bright stars over deep luminous blue-violet icy field. At bottom edge, pale lavender and ice-blue crystal flowers in blue juniper foliage and icy shards.

### [observatory.webp](../assets/observatory.webp) and [eclipse.webp](../assets/eclipse.webp)

Reference painting [moon.webp](../assets/moon.webp)

**Upper panel** · A hilltop golden astronomical observatory with a brass telescope and warm glowing windows on upper right under violet night sky, dark cypress trees and a crescent moon, tiny gold stars. A quiet deep plum blue field. Sun gold star-shaped flowers and lavender daisies amid deep purple leaves across bottom.

**Lower panel** · The last citadel, midnight eclipse. An enchanting silhouette of a castle of four delicate cream and lilac spires on a hill at upper left, bright windows, a spectacular small circular total solar eclipse with a thin ring of fire at upper right over distant clouds and a few stars. Open dark ink indigo field. Golden white lilies with crimson centers, little radiant gold flowers amid dark cobalt leaves and small violet crystals at bottom.

## Intermediate images

### First landscape composition

```text
Use case: illustration-story. Create a breathtaking full-bleed original landscape title-screen background illustration for a premium indie game, 16:9 wide horizontal canvas, ideally 2048x1152. No text or UI at all, the game adds its own logo later. Composition is critical. The left HALF is quiet open subtly textured midnight ultramarine blue sky with ONLY very sparse tiny faint scattered stars; leave this whole area free for game titles. In the RIGHT HALF, centered at x=73%, y=47%, the irresistible enormous star of the picture: a very cute fluffy DARK INKY navy-black kitten pouncing diagonally in midair to the LEFT and slightly UP, with a long curved tail curling up on the right edge and little flying paws. Large round head, pointed fluffy triangular ears with coral pink interiors, oversized luminous butter-yellow round eyes with huge inky round pupils and crisp white catchlights looking up and left, coral blush on cheeks, tiny happy open smiling mouth with pink tongue, cream whiskers, tuft of cream fur on chest, tiny gold four-pointed star marking on forehead, a pop of vermilion red neckerchief fluttering to right. One extended front paw with pink toe beans is almost touching a luminous five-pointed golden shooting star at x=53% y=33%. A single dynamic wide golden glittering curved brushstroke of stardust trails from this star swooping in an elliptical ring around the kitten once, passing behind and in FRONT below the kitten, shimmering dust, a few smaller little hand-painted four-pointed gold and cream sparkles. The cat and entire ring are fully visible. Behind the cat a rich cobalt night sky with streaky lighter cornflower blue dry-brushed clouds and tiny stars. At bottom 12% of canvas a lush wildflower meadow framing the bottom edge, dark navy leafy brushy silhouettes, rich deep teal leaves and grasses, big sweet loose simplified painted daisy flowers in cream with ochre centers, royal blue, coral red, and yellow. Distant layered midnight hill silhouettes. Strongly stylized, exquisitely textured hand-painted Japanese children's book illustration, flat graphic cut-paper silhouettes with rough broken chalky edges, intense wax pastel grain, saturated gouache, visible risograph ink flecks and softly stippled crayon shading throughout, magical, playful, charming, clean bold shapes. Deep navy and bright cobalt, butter yellow, ivory, flecks of red. No vector smoothness, no 3D, no outlines, no photorealism. No moon. No text, no symbols, no border, no buttons, no copyright characters.
```

### First phone layout

```text
Use case: illustration-story. Convert the attached original video game title art into a tall narrow portrait format 9:19 splash art illustration. Keep the exact adorable navy kitten (red scarf, yellow eyes, small gold star on forehead, tiny fangs and pink paw pads) leaping up and left towards the gold star in its glittery golden swooping orbit, artwork tilted in same pose. Place the WHOLE cat with its entire comet star loop ACROSS THE CENTER third of the image. Must keep cat smaller so its ears and tail are below y=35% and hind paws ABOVE y=68%. Compose with a large amount of dark ultramarine negative space ABOVE and BELOW the kitten. Upper THIRD must be just empty night blue sky with a few scattered tiny stars to allow for a title later. In bottom third, quiet dark blue sky above a thin strip of midnight hills and meadow flowers at bottom 10%, as in original. Match original bold rich cobalt, navy, airy Japanese gouache wax crayon picture book painting, texture with soft rough grain. No text, no frames, no buttons, no UI.
```

### First face sheet

```text
Use case: stylized-concept. Production animation asset for a game. Use the attached children's book illustrations as STYLE REFERENCE ONLY. Match that exact velvety rough stencil, screen print crayon texture, flattened silhouette design and naïve expression. Design a cast of FIFTEEN completely ORIGINAL, very distinct magical domestic CAT HEADS. Not the characters from the references.
A precise game sheet of JUST THE HEADS, cut off cleanly at chin, NO NECKS, NO BODIES. All are looking the same way: turned slightly to the RIGHT, in cute THREE QUARTER front view with both eyes clearly visible, curious intently looking to the right where they are about to run. Transparent background. Landscape ratio 5:3, EXACTLY 5 columns and 3 rows. 5 evenly spaced heads in each row. Each centered in its own square grid cell with 10% empty padding on every side so ears and whiskers never touch. All about same height.
STYLE is everything: extremely simple chunky flat shapes with soft crumbly dry wax crayon edges, uneven grainy pigment like the references, flat single vivid colors with occasional flat darker blocks, no outlines. Shiny large SIMPLE solid dark oval ink eyes with one off-white egg-shaped highlight, tiny nose and tiny simple mouth, tangy tomato red rouge patches. Extremely cute graphic proportions, large unusual ears, small lively tufts. Each a different silhouette and identity, contrasting palettes, specific shapes. Avoid generic repetition. Very bold and clear even when tiny. NO detailed fur, no brush hairs or gradients, no shading, no 3d, no sticker trim or stickers, no fine line-art. Do not include text, background scenery, grids or floating decorations.
Top row left to right: 1) bright tangerine orange tabby with three vermilion forehead stripes and huge cream cheeks, happy smile. 2) midnight black kitten with a yellow star on its forehead, big luminous yellow eyes. 3) snowy white arctic long-tufted kitten with royal blue eyes and periwinkle-blue ear tips, serene and angular. 4) asymmetrical white calico with one red-orange ear patch and one black eye patch, wink. 5) a little toasted caramel kitten with one flopped ear and a brilliant blue bow by one ear, big dark eyes.
Middle row: 1) cloud-like fluffy ivory cream Persian, tiny rounded ears and small frowning mouth. 2) sunburnt peach sphynx kitten with enormous tall coral ears and aquamarine eyes. 3) golden yellow and black spotted bengal kitten with green eyes, bold dark jazzy markings. 4) ink blue and pure white tuxedo kitten with white face blaze, pink inner ears, open laughing smile. 5) tan Siamese kitten with long chocolate mask, chocolate ears and icy bright blue eyes.
Bottom row: 1) slender cobalt-blue cat with sharp ears and lemon-lime eyes. 2) fluffy snow-white ragdoll kitten with lavender ear patches, lavender fringe and droopy indigo eyes. 3) wild brick red and chestnut lynx-like Maine Coon with angular rough cream mane and long black pointed ear tufts, amber eyes. 4) mischievous purple sphynx phantom with very tall purple ears, single hot pink diamond on forehead and yellow eyes. 5) gorgeous very fluffy pale yellow royal cat with an imposing red and gold three-point crown, smug narrowed eyes.
Heads only! Each isolated cleanly on completely transparent background, no shadows.
```
