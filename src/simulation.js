// One level, expressed in CSS pixels and seconds. The simulation owns no timers,
// DOM nodes or audio. Discarding it also discards every pending action.
(function (root) {
    'use strict';

    const TAU = Math.PI * 2;
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const countdown = (t, dt) => t - dt > 1e-9 ? t - dt : 0;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const cross = (ax, ay, bx, by) => ax * by - ay * bx;

    const types = {};
    const resistant = new Set(['bengal','sprout','lynx','mocha','flare','frost','eclipse']);
    function breed(id, name, loops, attackKind, body, speed, size, isBoss = false) {
        const batch = isBoss ? 3 : 0;
        types[id] = { id, name, loops, batch, attackKind, body, speed, size, isBoss, resistant: resistant.has(id) };
    }
    breed('ginger', 'Tabby', 2, 'swipe', '#ffaf49', 1, 1);
    breed('black', 'Shadow Cat', 3, 'pounce', '#232441', 1.24, 1);
    breed('white', 'Snowpaw', 2, 'flee', '#f5efff', 1, 0.98);
    breed('calico', 'Patches', 2, 'zigzag', '#ee985c', 1.1, 1);
    breed('kitten', 'Kitten', 1, 'dart', '#bd8857', 1.3, 0.82);
    breed('persian', 'Persian', 4, 'swipe', '#e6d8ba', 0.74, 1.12);
    breed('sphynx', 'Sphynx', 3, 'phase', '#e8b89a', 1, 1);
    breed('bengal', 'Bengal', 3, 'sweep', '#e8a437', 1.42, 1.04);
    breed('tuxedo', 'Tuxedo', 2, 'pounce', '#191e31', 1.12, 1);
    breed('siamese', 'Siamese', 4, 'swipe', '#e8d4ba', 0.82, 1);
    breed('russianblue', 'Russian Blue', 3, 'swipe', '#778fa8', 1.13, 1);
    breed('ragdoll', 'Ragdoll', 3, 'pounce', '#f5e0c0', 0.78, 1.07);
    breed('maine', 'Maine Boss', 9, 'roar', '#85533b', 0.85, 1.4, true);
    breed('sphynxBoss', 'Sphynx Phantom', 9, 'phase', '#b07050', 1.26, 1.32, true);
    breed('persianBoss', 'Persian Royale', 12, 'roar', '#f4dcb0', 1, 1.42, true);

    breed('sprout', 'Sprout', 3, 'fan', '#aaed69', 1.16, .94);
    breed('berry', 'Berry', 3, 'mark', '#ff91a1', 1.28, .9);
    breed('lynx', 'Sky Lynx', 4, 'cross', '#36c3d1', 1.39, 1.08);
    breed('mocha', 'Mocha', 4, 'wave', '#9b5a39', .76, 1.12);
    breed('scout', 'Scout', 6, 'pounce', '#fcb144', 1.06, 1.25, true);
    breed('flare', 'Flare', 9, 'fan', '#ef4726', 1.14, 1.34, true);
    breed('frost', 'Frost', 12, 'mark', '#bcceff', 1.08, 1.33, true);
    breed('eclipse', 'Eclipse', 15, 'cross', '#683bb3', 1.18, 1.42, true);

    // One row per stage, one paragraph per landscape. Teach each specialist
    // on a small board before bringing it back alongside its counters.
    const campaign = [
        'kitten ginger',
        'black white',
        'calico tuxedo kitten',
        'white sphynx calico',
        'scout',

        'siamese persian tuxedo',
        'sphynx black calico white',
        'ginger black bengal kitten',
        'siamese persian sphynx tuxedo',
        'maine',

        'bengal white tuxedo siamese',
        'black sphynx persian siamese kitten',
        'russianblue ragdoll tuxedo bengal',
        'ragdoll siamese persian kitten ginger',
        'sphynxBoss',

        'black sphynx bengal tuxedo siamese',
        'tuxedo tuxedo tuxedo',
        'bengal calico sphynx kitten white',
        'russianblue ragdoll persian siamese tuxedo',
        'persianBoss',

        'sprout kitten ginger',
        'sprout calico tuxedo white',
        'sprout sphynx ragdoll black',
        'bengal sprout siamese persian tuxedo',
        'scout sprout',

        'berry ragdoll white',
        'berry sphynx bengal ginger',
        'berry sprout tuxedo calico',
        'berry persian russianblue sphynx kitten',
        'maine berry',

        'lynx ginger tuxedo',
        'lynx black calico persian',
        'lynx sprout russianblue bengal ragdoll',
        'lynx berry kitten tuxedo sphynx',
        'flare',

        'mocha kitten calico',
        'mocha bengal berry white',
        'mocha lynx tuxedo siamese ginger',
        'mocha sprout berry lynx sphynx',
        'frost',

        'sprout siamese persian russianblue ragdoll',
        'lynx bengal ginger kitten calico',
        'bengal bengal bengal bengal',
        'mocha ragdoll berry sprout persian',
        'sphynxBoss lynx sprout',

        'tuxedo sprout berry ginger bengal',
        'white black white black lynx',
        'mocha persian calico tuxedo ragdoll',
        'lynx berry sprout kitten bengal ginger',
        'persianBoss mocha berry',

        'bengal sprout black sphynx russianblue',
        'berry lynx ragdoll persian calico',
        'mocha tuxedo black bengal white sprout',
        'lynx sprout berry mocha ragdoll siamese',
        'flare bengal lynx',

        'berry siamese sprout sphynx ginger',
        'lynx russianblue black tuxedo mocha',
        'calico sprout sprout calico berry',
        'mocha sphynx lynx persian ragdoll sprout',
        'scout maine',

        'mocha lynx berry ginger persian',
        'sprout tuxedo calico ragdoll sphynx bengal',
        'berry berry berry berry berry',
        'sprout berry mocha ragdoll lynx tuxedo',
        'frost sprout sphynx berry',

        'sprout bengal black ginger siamese calico',
        'lynx white persian mocha sphynx ginger',
        'berry tuxedo russianblue siamese ragdoll black',
        'mocha sprout berry lynx bengal calico',
        'sphynxBoss persianBoss',

        'berry mocha ginger calico bengal sphynx',
        'lynx sprout persian siamese tuxedo russianblue',
        'mocha berry mocha berry black sprout',
        'mocha lynx berry siamese ragdoll persian',
        'flare frost',

        'sprout white ginger lynx sphynx siamese',
        'mocha berry bengal ragdoll tuxedo russianblue',
        'lynx black sphynx calico sprout berry',
        'mocha lynx sprout berry bengal siamese persian',
        'eclipse',

        'sprout ragdoll persian tuxedo black mocha lynx',
        'berry calico white sprout ginger sphynx lynx',
        'mocha bengal siamese black russianblue berry',
        'sprout sprout sprout sprout sprout sprout',
        'maine frost lynx',

        'mocha sprout ragdoll ginger siamese calico berry',
        'lynx white black persian tuxedo russianblue berry',
        'sprout sphynx bengal black ragdoll berry lynx',
        'mocha lynx berry sprout siamese persian russianblue',
        'flare sphynxBoss sprout berry',

        'sprout lynx calico white bengal black sphynx',
        'berry lynx mocha persian ragdoll russianblue tuxedo',
        'mocha sprout berry bengal russianblue siamese black',
        'lynx lynx bengal bengal mocha berry ragdoll',
        'scout maine persianBoss',

        'berry lynx sprout sphynx black siamese russianblue',
        'mocha ragdoll tuxedo sprout lynx persian bengal',
        'berry mocha sprout lynx calico black ginger',
        'lynx berry mocha sprout bengal sphynx persian',
        'flare frost eclipse',
    ].map(row => row.split(' '));
    const regulars = Object.keys(types).filter(id => !types[id].isBoss);
    const bosses = Object.keys(types).filter(id => types[id].isBoss);
    const storms = new Set([4, 6, 8, 9, 11, 12, 14, 16, 17, 19, 20]);

    const powers = {
        catnip: {name: 'Catnip', timer: 'slow', duration: 4, color: '#b8f28a', hint: 'Leaf · Slow the cats for 4s'},
        twin: {name: 'Twin cherries', timer: 'twin', duration: 5, color: '#ff98ba', hint: 'Cherries · Fill two dots per loop'},
        bell: {name: 'Moon bell', timer: 'bell', duration: 6, color: '#ffce46', hint: 'Bell · Silence attacks for 6s'},
        clock: {name: 'Hourglass', bonus: 6, color: '#95edff', hint: '6 more seconds for the star'},
    };
    function powerFor(level) {
        if (level < 3 || level === 4 || level === 5 || level === 10 || level === 15 || level === 20) return null;
        if (level < 7) return 'catnip';
        if (level <= 19) return ['catnip','twin','catnip','bell','catnip','clock'][level % 6];
        return ['bell', 'twin', 'catnip', 'clock', 'twin', 'bell', 'catnip'][level % 7];
    }

    // Independent streams keep the daily preview, roster and movement in sync.
    function randomSource(key) {
        let state = 0;
        for (const ch of key) state = Math.imul(state, 31) + ch.charCodeAt(0) | 0;
        return () => {
            state = state + 0x6D2B79F5 | 0;
            let t = Math.imul(state ^ state >>> 15, 1 | state);
            t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

    function roster(level, dailyKey = '', seed = 1) {
        if (!dailyKey && campaign[level - 1]) return campaign[level - 1].slice();
        const roll = randomSource('roster/' + (dailyKey || level + '/' + seed));
        const pool = regulars.slice();
        const count = dailyKey ? 5 : 7;
        const ids = Array.from({length: count}, () => pool.splice(Math.floor(roll() * pool.length), 1)[0]);
        if (dailyKey && roll() < 0.2) ids[count - 1] = bosses[Math.floor(roll() * bosses.length)];
        if (!dailyKey && level % 5 === 0) ids.push(bosses[(level / 5 - campaign.length / 5 - 1) % bosses.length]);
        return ids;
    }

    // Intersections work even if a fast swipe jumps over the entire first
    // segment. Segment projection below also accepts a near miss at the seam.
    function intersection(a, b, c, d) {
        const ax = b.x - a.x, ay = b.y - a.y, cx = d.x - c.x, cy = d.y - c.y;
        const det = cross(ax, ay, cx, cy);
        if (Math.abs(det) < 1e-6) return null;
        const t = cross(c.x - a.x, c.y - a.y, cx, cy) / det;
        const u = cross(c.x - a.x, c.y - a.y, ax, ay) / det;
        // An aimed strike can land exactly on the tip. Allow roundoff in
        // the projection so identical hits do not depend on the angle.
        const eps = 1e-9;
        if (t < -eps || t > 1 + eps || u < -eps || u > 1 + eps) return null;
        return { x: a.x + ax * t, y: a.y + ay * t };
    }
    function closest(p, a, b) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        return { x: a.x + dx * t, y: a.y + dy * t };
    }
    // First point along segment a..b inside a disk or a ring. Starting in
    // the safe eye of a ring means we want its inner exit, not outer entry.
    function ringHit(a, b, center, outer, inner = 0) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const x = center.x - a.x, y = center.y - a.y;
        const start = x*x + y*y;
        const inside = start < inner*inner;
        if (!inside && start <= outer*outer) return a;
        const d2 = dx*dx + dy*dy;
        const projection = x*dx + y*dy;
        const radius = inside ? inner : outer;
        const disc = radius*radius*d2 - cross(x,y,dx,dy) ** 2;
        if (disc < 0 || !d2) return null;
        const t = (projection + (inside ? 1 : -1) * Math.sqrt(disc)) / d2;
        return t >= 0 && t <= 1 ? {x: a.x + t*dx, y: a.y + t*dy} : null;
    }
    function radial(origin, angle, r) {
        return {x: origin.x + r*Math.cos(angle), y: origin.y + r*Math.sin(angle)};
    }
    function beamHit(a, b, origin, angle, inner, outer) {
        const from = inner ? radial(origin, angle, inner) : origin;
        const to = radial(origin, angle, outer);
        // A straight retreat along the ray is still exposed. The loop seam
        // test deliberately ignores overlapping segments, unlike this strike.
        const cut = intersection(a,b,from,to);
        if (cut) return cut;
        if (distance(a,closest(a,from,to)) < 1e-6) return a;
        if (distance(from,closest(from,a,b)) < 1e-6) return from;
        if (distance(to,closest(to,a,b)) < 1e-6) return to;
        return null;
    }
    function hazardHit(h, a, b) {
        if (h.age < h.warmup) return null;
        if (h.kind === 'sweep') return beamHit(a,b,h,h.angle,h.inner,h.r);
        return ringHit(a,b,h,h.r,h.inner);
    }
    function contains(points, p) {
        let inside = false;
        for (let i = 0, a = points.at(-1); i < points.length; i++) {
            const b = points[i];
            if ((a.y > p.y) !== (b.y > p.y) &&
                p.x < a.x + (p.y - a.y) * (b.x - a.x) / (b.y - a.y)) inside = !inside;
            a = b;
        }
        return inside;
    }

    // Coordinates are fractions of the long and short axes respectively.
    const starts = [
        [],
        [[.5, .5]],
        [[.33, .57], [.67, .42]],
        [[.48, .31], [.26, .65], [.74, .61]],
        [[.28, .3], [.68, .33], [.35, .7], [.74, .65]],
        [[.5, .5], [.22, .29], [.75, .25], [.27, .75], [.78, .71]],
    ];
    function spawn(i, n) {
        if (starts[n]) return starts[n][i];
        const rows = Math.ceil(n / 3), row = Math.floor(i / 3);
        return [(.5 + i % 3) / Math.min(3, n - row * 3), (.5 + row) / rows];
    }

    function create({width, height, top = 84, bottom = 24, level = 1, dailyKey = '', seed = 1,
                     onEvent = () => {}}, practiceIds) {
        const random = randomSource('motion/' + (dailyKey || level + '/' + seed));
        const difficulty = dailyKey ? 8 : Math.min(level, campaign.length);
        const intensity = Math.max(0, (difficulty - 20) / 80);
        const storm = dailyKey ? randomSource('storm/' + dailyKey)() < .6 :
            storms.has(level) || (level > 20 && (level % 3 !== 0 || level % 5 === 0) &&
                ![21,26,31,36,60,80].includes(level));
        const formation = dailyKey ? Math.floor(randomSource('formation/' + dailyKey)() * 8) : (level - 1) % 8;
        const cats = (practiceIds || roster(level, dailyKey, seed)).map((id,slot) => ({
            slot, id, type: types[id], x: 0, y: 0, vx: 0, vy: 0, facing: 1, size: 0,
            batch:types[id].batch, rest:0, opening:0, engaged:false, dashSpeed:0, barStarted:0,
            progress: 0, credited: 0, captured: false, age: 0, dizzy: 0, spin: 1, attack: null,
            heading: random() * TAU, wander: 1 + random(), leap: 0,
            chasing: false, pounce: 0, jumpTime: 0, readyToJump: true, rush: false, strikes: 0,
            resistant: types[id].resistant, cooldown: 0,
        }));
        const firstPower = powerFor(difficulty);
        const target = cats.reduce((n, c) => n + c.type.loops, 0);
        const breaksBetweenBars = cats.reduce((n,c) => n+(c.batch ? c.type.loops/c.batch-1 : 0),0);
        const par = Math.ceil(4 + 1.3*breaksBetweenBars + target * (difficulty < 3 ? 3 : difficulty < 10 ? 1.65 : 1.3 - intensity * .46));
        const s = {
            level, dailyKey, cats, par, started: false, complete: false,
            clock: 0, idle: 0, elapsed: 0, score: 0, stars: 0,
            drawing: false, trail: [], x: 0, y: 0, cloud: null, pickup: null, slow: 0, twin: 0, bell: 0,
            combo: 0, comboTime: 0, maxCombo: 0, caught: 0, loops: 0, perfects: 0, breaks: 0,
            laser: {x: 0, y: 0, active: false}, hazards: [],
            down, move, up, cancel, resize, step, takePickup,
        };
        let unit, fieldHeight, drift = 0;
        // Drift along the long axis on a twelve-second out-and-back path.
        // Use play time so pre-aim waiting and a pause never advance a storm.
        function moveCloud() {
            const offset = drift * Math.sin(s.elapsed * TAU/12);
            s.cloud.x = s.width/2 + (s.width >= fieldHeight ? offset : 0);
            s.cloud.y = s.top + fieldHeight/2 + (s.width < fieldHeight ? offset : 0);
        }
        let nextAttack = difficulty < 6 ? 3 : 1.5 - intensity * .8;
        let bonusPower = difficulty >= 41 && cats.length >= 3 ? powerFor(difficulty + 2) : null;
        let lastWarning = -Infinity, recovery = 0;
        let remainder = 0, motionTime = 0, lastMark = 0, inkLength = 0;

        function emit(type, fields) { onEvent({ type, ...fields }); }

        function margin(c) {
            return Math.min(c.size * 1.68 + 3, Math.min(s.width, fieldHeight) * .4);
        }

        function bound(c) {
            const pad = margin(c);
            c.x = clamp(c.x, pad, s.width - pad);
            c.y = s.top + clamp(c.y - s.top, pad, fieldHeight - pad);
            if (!s.cloud) return;
            // Leave a complete guide-sized circle between the cat and the
            // storm. The radius cap in resize() keeps this inside the walls.
            const gap = c.size * 1.8 + s.cloud.r;
            if (distance(c, s.cloud) < gap) {
                const angle = Math.atan2(c.y - s.cloud.y, c.x - s.cloud.x);
                c.x = s.cloud.x + Math.cos(angle) * gap;
                c.y = s.cloud.y + Math.sin(angle) * gap;
            }
        }

        // Pick the clearest gap between cats, including after device rotation.
        function placePickup(kind) {
            // A 44px target on phones, shrinking only on very shallow fields.
            const r = Math.max(unit * .48, Math.min(22, Math.min(s.width,fieldHeight) * .1));
            let best = -Infinity;
            for (const u of [.5, .3, .7, .16, .84]) {
                for (const v of [.5, .3, .7, .16, .84]) {
                    const p = {x: s.width * u, y: s.top + fieldHeight * v, r, kind};
                    let room = Infinity;
                    if (s.cloud) {
                        const dx = Math.abs(p.x - s.width/2), dy = Math.abs(p.y - s.top - fieldHeight/2);
                        room = (s.width >= fieldHeight ? Math.hypot(Math.max(0,dx-drift),dy) :
                            Math.hypot(dx,Math.max(0,dy-drift))) - s.cloud.r;
                    }
                    for (const c of cats) if (!c.captured) room = Math.min(room, distance(p, c) - c.size);
                    // Prefer the centre when several positions are clear.
                    const score = Math.min(room, r * 4) - r * Math.hypot(u - .5, v - .5);
                    if (score > best) { s.pickup = p; best = score; }
                }
            }
        }

        function resize(w, h, t = s.top, b = s.bottom) {
            cancel();
            s.hazards.length = 0;
            const oldW = s.width, oldTop = s.top, oldH = fieldHeight, oldUnit = unit;
            s.width = Math.max(1, w);
            s.height = Math.max(1, h);
            s.top = clamp(t, 0, s.height * .45);
            s.bottom = clamp(b, 0, s.height * .25);
            fieldHeight = s.height - s.top - s.bottom;
            const short = Math.min(s.width, fieldHeight), long = Math.max(s.width, fieldHeight);
            // Phone screens have room along their long axis. Spend that space
            // on larger cats, easing back for square fields and wider tablets.
            const phone = clamp((580-short)/180,0,1) * clamp((long/short-1)/.84,.25,1);
            const size = cats.length <= 2 ? .12 : cats.length <= 5 ? .09 : .077;
            unit = Math.min(cats.length <= 2 ? 80 : 66,
                short * size * (1 + .36*phone));
            if (storm) {
                s.cloud = {x: s.width / 2, y: s.top + fieldHeight / 2, r: Math.min(short * .06, 42)};
                const largest = Math.max(...cats.map(c => c.type.size));
                drift = difficulty >= 51 ? Math.min(long * .105, short * .17) : 0;
                // Reserve the same guide circle on both ends of the path.
                const room = Math.min(short/2,long/2 - drift);
                unit = Math.min(unit, Math.max(short * .04, room - s.cloud.r - 3) / (3.48 * largest));
                moveCloud();
            }
            cats.forEach((cat, i) => {
                if (!motionTime) {
                    const angle = (i + .125) * TAU / cats.length + formation * TAU / 8;
                    const [u, v] = spawn(i, cats.length);
                    let a = storm ? .5 + .32 * Math.cos(angle) : (formation & 2 ? 1 - u : u);
                    // Keep an open patch between a pair for the first practice strokes.
                    if (!storm && cats.length === 2) a += (a-.5)*phone*.22;
                    const b = storm ? .5 + .31 * Math.sin(angle) : (formation & 1 ? 1 - v : v);
                    cat.x = s.width * (s.width >= fieldHeight ? a : b);
                    cat.y = s.top + fieldHeight * (s.width >= fieldHeight ? b : a);
                    cat.facing = cat.x > s.width / 2 ? -1 : 1;
                } else {
                    cat.x = s.width * cat.x / oldW;
                    cat.y = s.top + fieldHeight * (cat.y - oldTop) / oldH;
                    cat.vx *= unit / oldUnit;
                    cat.vy *= unit / oldUnit;
                    cat.attack = null;
                    cat.dashSpeed *= unit/oldUnit;
                }
                cat.size = unit * cat.type.size;
                bound(cat);
            });
            // Resolve resize overlaps before measuring any new velocities.
            spread(cats.filter(c => !c.captured), 12);
            if (s.pickup) placePickup(s.pickup.kind);
        }

        // Keyboard players cannot steer off an orbit to pick up a bonus.
        function takePickup() {
            if (!s.pickup || s.complete || s.drawing) return;
            if (!s.started) remainder = 0;
            s.started = true;
            collect();
        }
        function collect() {
            const { x, y, kind } = s.pickup;
            s.pickup = null;
            const live = cats.filter(c => !c.captured);
            if (kind === 'clock') s.par += powers.clock.bonus;
            if (powers[kind].timer) s[powers[kind].timer] = powers[kind].duration;
            if (kind === 'catnip' || kind === 'bell') {
                for (const cat of live) cat.attack = null;
                s.hazards.length = 0;
            }
            emit(kind === 'catnip' ? kind : 'power', { kind, x, y, cats: live });
        }
        // Only a held stroke owns the laser. A stationary press can lure
        // cats without leaving a line until the player starts moving.
        function aim(x, y) {
            s.laser.x = s.x = x;
            s.laser.y = s.y = y;
        }
        function down(x, y) {
            if (s.complete || s.drawing || !Number.isFinite(x) || !Number.isFinite(y)) return;
            if (!s.started) remainder = 0;
            aim(x, y);
            s.started = s.drawing = s.laser.active = true;
            s.idle = 0;
            inkLength = 0;
            s.trail = [{x, y}];
            if (s.pickup && distance(s.pickup, s) <= s.pickup.r) collect();
        }
        function move(x, y) {
            if (!s.drawing || !Number.isFinite(x) || !Number.isFinite(y)) return;
            aim(x, y);
            const trail = s.trail, last = trail.at(-1);
            const length = distance(s, last);
            if (length < 1.5) return;
            // Test the entire new segment before it can close a loop, even
            // when a fast swipe only supplies endpoints on either side.
            const end = {x, y};
            let hit = null, first = Infinity;
            for (const cat of cats) {
                if (cat.captured) continue;
                // Stop at the first body the stroke reaches, regardless of
                // roster order. Never flash a trail through the rest of a swipe.
                const dx = cat.x - last.x, dy = cat.y - last.y;
                const along = (dx * (x-last.x) + dy * (y-last.y)) / length;
                const across = cross(dx, dy, x-last.x, y-last.y) / length;
                const halfChordSq = contactRadius(cat) ** 2 - across ** 2;
                if (halfChordSq < 0) continue;
                const halfChord = Math.sqrt(halfChordSq);
                const entry = Math.max(0, along - halfChord);
                if (along + halfChord >= 0 && entry <= length && entry < first) {
                    first = entry;
                    hit = cat;
                }
            }
            if (hit) {
                end.x = last.x + (x-last.x) * first / length;
                end.y = last.y + (y-last.y) * first / length;
            }
            // Resolve live fields before crediting a loop. A leaf or bell
            // can save a fast swipe only if reached before the danger.
            let danger;
            for (const h of s.hazards) {
                const cut = hazardHit(h, last, end);
                if (cut && (!danger || distance(last,cut) < distance(last,danger.cut))) danger = {cut, h};
            }
            if (s.pickup && ringHit(last, danger?.cut || end, s.pickup, s.pickup.r)) collect();
            if (danger && s.hazards.length) {
                trail.push(danger.cut);
                breakLine('break', danger.cut, danger.h.cat);
                return;
            }
            trail.push(end);
            if (hit) {
                breakLine('break', end, hit, 'contact');
                return;
            }
            inkLength += length;
            lastMark = s.clock;
            if (trail.length > 1024) {
                inkLength -= distance(trail[0], trail[1]);
                trail.shift();
            }
            closeLoop(trail);
            if (s.trail !== trail) {
                inkLength = s.trail.length > 1 ? distance(s.trail[0], s.trail[1]) : 0;
            }
        }
        // Only a completely painted pill survives an interruption. Keep
        // credited separate so replaying a lost segment never farms points.
        function checkpoint(cat) {
            return cat.batch ? cat.progress - cat.progress % cat.batch : 0;
        }
        function cancel() {
            s.drawing = s.laser.active = false;
            s.trail = [];
            for (const cat of cats) {
                cat.chasing = false;
                cat.engaged = false;
                if (cat.captured || cat.progress === checkpoint(cat)) continue;
                cat.progress = checkpoint(cat);
                cat.dizzy = 0;
            }
        }
        function up(x, y) {
            if (!s.drawing) return;
            // The last sample can finish a catch or cut the line. Resolve
            // either outcome before clearing the remaining partial dots.
            move(x, y);
            if (!s.drawing) return;
            const trail = s.trail;
            const reset = cats.filter(c => !c.captured && c.progress > checkpoint(c));
            cancel();
            if (trail.length > 1 || reset.length) emit('release', { x: s.x, y: s.y, trail, reset });
        }
        function breakLine(type, position, cat, reason = type === 'storm' ? 'storm' : 'strike') {
            const trail = s.trail;
            cancel();
            s.combo = s.comboTime = 0;
            s.breaks++;
            // Give a cut player time to reposition and land the first few
            // turns before the pack can fire again. Contact stays dangerous.
            if (difficulty > 20 || s.hazards.length) {
                regroup(2.3);
                recovery = .62;
                s.hazards.length = 0;
            }
            emit(type, {cat, trail, reason, x: position.x, y: position.y});
        }

        function regroup(delay, protectCounter = false) {
            for (const cat of cats) {
                if (!(protectCounter && cat.resistant && cat.engaged)) cat.attack = null;
            }
            nextAttack = delay;
        }

        // Count the solid body and the bright core of the line. Ears, tails
        // and the glow are decorative and never change the hit area mid-run.
        function contactRadius(cat) {
            return cat.size * .54 + Math.min(3, cat.size * .075);
        }
        function touchesLine(cat, a, b, from) {
            const r = contactRadius(cat);
            if (Math.max(cat.x, from.x) + r < Math.min(a.x,b.x) ||
                Math.min(cat.x, from.x) - r > Math.max(a.x,b.x) ||
                Math.max(cat.y, from.y) + r < Math.min(a.y,b.y) ||
                Math.min(cat.y, from.y) - r > Math.max(a.y,b.y)) return false;
            if (distance(cat, closest(cat, a, b)) <= r) return true;
            // The previous position was already clear of this segment.
            // Check a crossing and a graze of either endpoint between ticks.
            return intersection(from, cat, a, b) !== null ||
                distance(a, closest(a, from, cat)) <= r || distance(b, closest(b, from, cat)) <= r;
        }

        function checkTrail(live) {
            const {trail} = s;
            for (const cat of live) {
                if (cat.x === cat.lastX && cat.y === cat.lastY) continue;
                const from = {x:cat.lastX, y:cat.lastY};
                for (let i = 1; i < trail.length; i++) {
                    const a = trail[i-1], b = trail[i];
                    if (touchesLine(cat, a, b, from)) {
                        breakLine('break', closest(cat, a, b), cat, 'contact');
                        return;
                    }
                }
            }
        }
        function closeLoop(path) {
            const end = path.at(-1), prev = path.at(-2);
            const tolerance = clamp(unit * .58, 15, 32);
            // Sum signed triangle areas along the path. This rejects tiny
            // scribbles in one pass without building hundreds of polygons.
            const triangle = (a, b) => cross(a.x - prev.x, a.y - prev.y, b.x - prev.x, b.y - prev.y);
            let sum = 0;
            // Scan back from the tip so an earlier tail never masks a new loop.
            for (let i = path.length - 4; i >= 0; i--) {
                const a = path[i], b = path[i + 1];
                sum += triangle(b, path[i + 2]);
                const hit = intersection(prev, end, a, b);
                const seam = hit || closest(end, a, b);
                if (!hit && distance(seam, end) > tolerance) continue;
                const signed = (sum + triangle(seam, b) + triangle(hit || end, seam)) / 2;
                const area = Math.abs(signed);
                if (area < unit * unit * .85) continue;
                const trail = [seam, ...path.slice(i + 1, -1), hit || end];
                if (s.cloud && contains(trail, s.cloud)) {
                    breakLine('storm', s.cloud);
                    return;
                }
                const inside = cats.filter(c => !c.captured && !c.rest && area >= c.size * c.size &&
                    contains(trail, c));
                // Reject a perimeter sweep for bosses only. A tighter loop in
                // the last phase requires following the leap across the board.
                const escaped = inside.filter(cat => cat.type.isBoss &&
                    area > Math.PI * (cat.size * (cat.rush ? 1.92 : 2.45)) ** 2);
                const targets = escaped.length ? inside.filter(c => !escaped.includes(c)) : inside;
                const pickup = s.pickup && contains(trail, s.pickup);
                if (pickup) collect();
                if (escaped.length && !targets.length) {
                    const cat = escaped[0];
                    s.trail = [end];
                    emit('escape', {cat, x: cat.x, y: cat.y, trail});
                    return;
                }
                if (!targets.length && !pickup) {
                    if (!hit && distance(seam, end) > tolerance / 2) continue;
                    emit('miss', { x: end.x, y: end.y, trail });
                }
                s.trail = hit && distance(hit, end) > 1.5 ? [hit, end] : [end];
                if (targets.length) reward(targets, trail, area, signed > 0 ? 1 : -1);
                return;
            }
        }

        function reward(inside, trail, area, spin) {
            const multi = inside.length;
            let x = 0, y = 0, size = 0, fresh = 0;
            for (const cat of inside) {
                x += cat.x / multi;
                y += cat.y / multi;
                size += cat.size;
                const previous = cat.progress;
                const firstInStroke = !cat.engaged;
                cat.engaged = true;
                // Cherries can finish this bar, but never start the next
                // one before the boss lands and opens it.
                const cap = cat.batch ? checkpoint(cat) + cat.batch : cat.type.loops;
                if (cat.batch && previous % cat.batch === 0) cat.barStarted = s.elapsed;
                cat.progress = Math.min(cap, previous + (s.twin ? 2 : 1));
                // A clean partial loop buys time for the next turn. Existing
                // warnings can still fire, and the line is always vulnerable.
                if (cat.progress < cat.type.loops) nextAttack = Math.max(nextAttack, 1 - intensity * .63);
                // Rebuilding lost dots should never farm score or combo.
                if (cat.progress > cat.credited) {
                    cat.credited = cat.progress;
                    fresh++;
                }
                cat.spin = spin;
                const counter = cat.resistant && cat.progress < cat.type.loops && !s.slow && !s.bell;
                cat.dizzy = counter ? .12 : .68 - intensity * .28;
                if (!counter) cat.attack = null;
                else if (firstInStroke && !cat.attack && !cat.cooldown && canWarn(cat)) warn(cat, true);
                cat.chasing = false;
                cat.jumpTime = cat.pounce = 0;
                if (!cat.leap) cat.vx = cat.vy = 0;
                if (cat.type.isBoss && difficulty > 20 && !cat.rush && checkpoint(cat) * 2 >= cat.type.loops &&
                    cat.progress < cat.type.loops) {
                    cat.rush = true;
                    // The leap is the new threat. Reaching halfway interrupts
                    // the supporting cats so they can't pin a slower player
                    // into the same strike on every single attempt.
                    regroup(2.25, true);
                    emit('rush', { cat, x: cat.x, y: cat.y });
                }
                if (cat.type.isBoss && cat.progress < cat.type.loops &&
                    Math.floor(cat.progress/cat.batch) > Math.floor(previous/cat.batch)) {
                    depart(cat);
                }
            }
            let length = distance(trail.at(-1), trail[0]);
            for (let i = 1; i < trail.length; i++) length += distance(trail[i - 1], trail[i]);
            const perfect = 4 * Math.PI * area / (length * length) >= .84 &&
                area <= Math.PI * (size * 2.5) ** 2;
            if (fresh) {
                s.combo += fresh;
                s.maxCombo = Math.max(s.maxCombo, s.combo);
                s.comboTime = 3;
            }
            s.loops++;
            if (perfect) s.perfects++;
            const points = fresh * (100 + 20 * Math.min(12, s.combo - 1) + (perfect ? 150 : 0))
                + Math.max(0, fresh - 1) * 300;
            s.score += points;
            emit('loop', { cats: inside, x, y, area, points, perfect, combo: s.combo, multi, trail });
            for (const cat of inside) {
                if (cat.progress < cat.type.loops) continue;
                cat.captured = true;
                for (let i = s.hazards.length - 1; i >= 0; i--) {
                    if (s.hazards[i].cat === cat) s.hazards.splice(i, 1);
                }
                s.caught++;
                // Leave time to move the light to the next cat. Existing
                // warnings still resolve and a fresh loop can provoke a swipe.
                if (difficulty > 20) nextAttack = Math.max(nextAttack,.72);
                const points = 500 + cat.type.loops * 200;
                s.score += points;
                emit('capture', { cat, x: cat.x, y: cat.y, points });
            }
            if (s.caught === cats.length) {
                cancel();
                s.complete = true;
                // Keep the timer, results screen and speed star in agreement
                // on a capture exactly at the deadline.
                s.elapsed = Math.round(s.elapsed * 1e9) / 1e9;
                s.stars = 1 + Number(!s.breaks) + Number(s.elapsed <= s.par);
                emit('complete');
            }
        }

        // A chalk ring fills before the marked ground can cut ink. Keep
        // the actual footprint fixed throughout the warning and impact.
        function markGround(cat, point, radius, delay, life, inner=0, retreat=true) {
            s.hazards.push({cat,kind:'den', x:point.x,y:point.y, age:0,
                r:radius*cat.size,inner:inner*cat.size,warmup:delay,duration:delay+life,retreat});
        }
        function claimGround(cat,landing) {
            if (s.slow || s.bell || s.hazards.some(h=>h.cat!==cat) || cats.some(c=>c.attack)) return;
            const delay = difficulty <= 20 ? .77 : .72 - .12*intensity;
            const span = 1.65 + .75*intensity;
            const size = {scout:1.52, maine:2.14, sphynxBoss:1.47, persianBoss:2.5,
                flare:1.58, frost:1.73, eclipse:2.06};
            // A wall can make the leap short on phones. Put the mark on
            // the trailing edge of the takeoff spot to leave room to draw.
            const gap = distance(cat,landing)/cat.size - 1.72;
            const offset = clamp(size[cat.id]-gap,0,.85);
            const origin = radial(cat,cat.heading,-offset*cat.size);
            let radius = Math.min(size[cat.id],gap+offset);
            // Preserve a close orbit around each neighbour at placement.
            // The mark stays fixed even if the pack moves in afterwards.
            for (const other of cats) {
                if (other === cat || other.captured) continue;
                radius = Math.min(radius,(distance(origin,other)-other.size*1.6)/cat.size);
            }
            if (radius >= 1) {
                markGround(cat,origin,radius,delay,span,cat.id==='persianBoss' ? .38*radius : 0);
            }
            // The phantom leaves a false pawprint, fire spreads sideways,
            // ice trails the retreat and Eclipse seals both flanks.
            const side = cat.spin*Math.PI/2;
            const marks = {
                sphynxBoss:[[side,2.53,1.12]],
                flare:[[-1.7,2.56,1],[1.7,2.56,1]],
                frost:[[side*.61,2.62,1.32]],
                eclipse:[[-1.22,3.08,1.1],[1.22,3.08,1.1]],
            };
            for (const [angle,d,r] of marks[cat.id] || []) {
                const p = radial(cat,cat.heading+angle,d*cat.size);
                if (p.x<0 || p.x>s.width || p.y<s.top || p.y>s.height-s.bottom) continue;
                if (s.cloud && distance(p,s.cloud) < s.cloud.r+cat.size*r) continue;
                if (cats.some(other=>!other.captured && other!==cat &&
                    distance(p,other) < r*cat.size+other.size*1.6)) continue;
                markGround(cat,p,r,delay+.19,span);
            }
        }

        // A full bar prompts a change of position. Prefer open ground away
        // from the light and the other cats, so a player's route and target
        // order determine where the next burst of loops can be drawn.
        function depart(cat) {
            const swift = cat.id === 'sphynxBoss' || cat.id === 'scout';
            const step = cat.size * (swift ? 4.85 : cat.rush ? 4.65 : 4.12);
            let best = -Infinity, landing;
            for (let i=0; i<16; i++) {
                const angle = i*TAU/16;
                const point = radial(cat,angle,step);
                const pad = margin(cat);
                point.x = clamp(point.x,pad,s.width-pad);
                point.y = clamp(point.y,s.top+pad,s.top+fieldHeight-pad);
                let room = step;
                for (const other of cats) {
                    if (cat === other || other.captured) continue;
                    room = Math.min(room,distance(other,point)-other.size);
                }
                if (s.cloud) {
                    room = Math.min(room,distance(point,s.cloud)-s.cloud.r);
                    const crosses = distance(closest(s.cloud,cat,point),s.cloud);
                    if (crosses < s.cloud.r+cat.size*1.42) room -= step;
                }
                const score = room + distance(point,cat)*.75 + distance(point,s.laser)*.35;
                if (score > best) {
                    best = score;
                    landing = point;
                    cat.heading = Math.atan2(point.y-cat.y,point.x-cat.x);
                }
            }
            // A quick last turn beats an unfinished windup. A flying
            // projectile still runs to the edge of its announced lane.
            cat.attack = null;
            for (let i=s.hazards.length-1;i>=0;i--) {
                const h = s.hazards[i];
                if (h.cat===cat && h.kind==='den') s.hazards.splice(i,1);
            }
            claimGround(cat,landing);
            cat.engaged = false;
            cat.leap = swift ? .48 : .6;
            cat.dashSpeed = step/cat.leap;
            cat.rest = cat.leap + (difficulty <= 20 ? .26 : .45);
            cat.opening = 0;
            nextAttack = Math.max(nextAttack,cat.rest+.55);
            emit('depart',{cat,x:cat.x,y:cat.y});
        }

        // A pack may start a second warning only after the first one is
        // readable. Count persistent effects by owner, not by projectile.
        // A whole pack of the same breed takes turns, even on a group loop.
        function canWarn(cat) {
            if (cat.rest || cat.opening || s.elapsed - lastWarning < .5) return false;
            const other = cats.find(c => c.attack) || s.hazards[0]?.cat;
            if (!other) return true;
            if (difficulty < 61 || other === cat || other.id === cat.id) return false;
            if (cats.some(c => c.attack && c !== other) || s.hazards.some(h => h.cat !== other)) return false;
            // Protect the gap a player earned by circling a countering cat.
            // Don't bury a live ring or sweep under a second area effect.
            if ((other.engaged && other.resistant) || cat.engaged) return false;
            const clearRay = c => ['swipe','pounce','dart','zigzag','cross'].includes(c.type.attackKind)
                && c.id !== 'eclipse';
            return (clearRay(other) || clearRay(cat)) &&
                distance(other,cat) >= 1.65*(other.size+cat.size);
        }

        // Eclipse learns from the player's current stroke. Its opening is
        // always the familiar cross. Each follow-up has its own locked tell.
        function eclipseMove(cat) {
            if (!cat.strikes) return 'cross';
            if (s.clock-lastMark > .2) return 'mark';
            const reach = distance(cat,s)/cat.size;
            if (reach > 3) return 'fan';
            if (reach > 1.8) return 'wave';
            return inkLength > 2*cat.size ? 'sweep' : 'cross';
        }

        function warn(cat, counter = false) {
            // A counter starts on the first dot, independently of the pack's
            // attack cadence. The inner lane lets a skilled player hold on.
            let kind = cat.type.attackKind;
            if (cat.id === 'eclipse') kind = eclipseMove(cat);
            if (cat.id === 'sphynx' || (cat.id === 'sphynxBoss' && difficulty > 20)) kind = 'sweep';
            if (cat.id === 'persianBoss' && difficulty > 20) kind = 'wave';
            lastWarning = s.elapsed;
            cat.strikes++;
            const angle = Math.atan2(s.y - cat.y, s.x - cat.x);
            const dx = Math.cos(angle), dy = Math.sin(angle);
            const windup = counter ? .78 - intensity * .15 :
                Math.max(.82, 1.3 - difficulty * .024) - intensity * .12;
            // The heavy breeds plant their paws longer. A fast pounce
            // travels farther than a short rake, but never homes after aiming.
            const duration = windup + (cat.id === 'persian' || cat.id === 'ragdoll' ? .26 : 0);
            let r = cat.size * (kind === 'roar' ? 2.75 : 3.65 + intensity * .65);
            if (cat.id === 'black') r *= 1.28;
            if (cat.id === 'ginger') r *= .75;
            const attack = cat.attack = {kind, age: 0, duration, r, dx, dy, counter};
            cat.cooldown = duration + (cat.resistant ? 2.1 : cat.id === 'kitten' ? .9 : 1.5);
            // Painting and collision share the same locked lane. Projectiles
            // and rings travel from the near edge to the far edge.
            const inner = cat.size * (counter ? 1.53 : .85);
            if (kind === 'mark') {
                attack.r = cat.size * (counter ? .81 : 1.12);
                attack.center = counter ? radial(cat,angle,inner + attack.r) : {x:s.x,y:s.y};
            } else if (kind === 'wave') {
                attack.inner = inner;
            } else if (kind === 'sweep') {
                attack.inner = inner;
                attack.arc = cat.spin * Math.PI * .92;
                attack.angle = angle - attack.arc / 2;
            } else if (kind !== 'roar') {
                const offsets = cat.id === 'persian' ? [-.46,0,.46] :
                    cat.id === 'siamese' ? [-.52,.52] :
                    cat.id === 'russianblue' ? [0,Math.PI] :
                    kind === 'fan' ? [0, -.58, .58] :
                    kind === 'cross' ? [0, TAU/4, TAU/2, -TAU/4] : [0];
                attack.rays = offsets.map(a => angle + a);
                if (kind === 'fan') {
                    attack.ballR = .21 * cat.size;
                    attack.inner = inner;
                    attack.r += cat.size * 1.45;
                } else if (counter) attack.inner = inner;
            }
            cat.chasing = false;
            cat.jumpTime = cat.pounce = 0;
            cat.facing = dx > 0 ? 1 : -1;
            cat.vx = cat.vy = 0;
            emit('warn', {cat, attack, x: cat.x, y: cat.y});
        }
        function strike(cat) {
            const attack = cat.attack;
            cat.attack = null;
            const {dx, dy, r, kind, inner, angle, arc, ballR} = attack;
            emit('strike', {cat, attack, x: cat.x, y: cat.y});
            const origin = {x:cat.x, y:cat.y};
            const h = {cat, kind, ...origin, age:0, r};
            if (kind === 'fan') {
                for (const angle of attack.rays) {
                    const from = inner + ballR;
                    s.hazards.push({...h, ...radial(origin,angle,from), r:ballR, duration:.62,
                        from, travel:r - ballR - from, origin, angle});
                }
            } else if (kind === 'wave') {
                const band = .3 * cat.size;
                s.hazards.push({...h, inner, r:inner + band, duration:.54, band, travel:r - inner - band});
            } else if (kind === 'mark') {
                // Frost plants its paws to cast. Don't queue a leap into
                // its own ice under the player who's stayed in the safe lane.
                if (attack.counter && !cat.rest) cat.leap = 0;
                s.hazards.push({...h, ...attack.center, duration:.78});
            } else if (kind === 'sweep') {
                s.hazards.push({...h, inner, angle, arc, duration:.55});
            } else {
                if (attack.rays && !attack.counter && !cat.rest) {
                    cat.heading = Math.atan2(dy, dx);
                    cat.leap = cat.id === 'persian' ? 0 : cat.id === 'black' ? .39 :
                        cat.id === 'ragdoll' ? .18 : kind === 'swipe' ? .12 : .3;
                }
                for (let i = 1; i < s.trail.length; i++) {
                    const a = s.trail[i - 1], b = s.trail[i];
                    let cut;
                    if (attack.rays) {
                        for (const theta of attack.rays) {
                            cut = beamHit(a,b,cat,theta,inner,r);
                            if (cut) break;
                        }
                    } else cut = ringHit(a,b,cat,r);
                    if (!cut) continue;
                    breakLine('break', cut, cat);
                    return;
                }
            }
        }

        // Existing ink can be hit between input events. Test the path swept by
        // a moving danger in each fixed tick, including the very first frame.
        function hazards(dt) {
            for (let j = s.hazards.length - 1; j >= 0; j--) {
                const h = s.hazards[j];
                const advance = Math.min(dt, h.duration - h.age) / h.duration;
                const previous = {x:h.x,y:h.y};
                const oldAngle = h.angle, oldInner = h.inner;
                const launched = h.age === 0;
                h.age += dt;
                // On cramped boards the wall or a drifting cloud may
                // shorten the leap. Always leave one safe, close orbit.
                if (h.retreat && !h.cat.rest && distance(h,h.cat) < h.r+h.cat.size*1.62) {
                    s.hazards.splice(j,1);
                    continue;
                }
                if (h.kind === 'fan') {
                    const p = radial(h.origin,h.angle,h.from + h.travel * Math.min(1,h.age / h.duration));
                    h.x = p.x;
                    h.y = p.y;
                } else if (h.kind === 'wave') {
                    h.inner += advance * h.travel;
                    h.r = h.inner + h.band;
                } else if (h.kind === 'sweep') {
                    h.angle += advance * h.arc;
                }
                for (let i = 1; i < s.trail.length; i++) {
                    const a = s.trail[i-1], b = s.trail[i];
                    let cut = h.kind === 'wave' ? ringHit(a,b,h,h.r,oldInner) : hazardHit(h,a,b);
                    if (!cut && launched) {
                        if (h.kind === 'fan') cut = ringHit(a,b,previous,h.r);
                        if (h.kind === 'sweep') cut = beamHit(a,b,h,oldAngle,h.inner,h.r);
                    }
                    if (!cut && h.kind === 'fan') {
                        if (distance(a,closest(a,previous,h)) <= h.r) cut = a;
                        else if (distance(b,closest(b,previous,h)) <= h.r) cut = b;
                        else cut = intersection(a,b,previous,h);
                    } else if (!cut && h.kind === 'sweep') {
                        // Test short stroke endpoints passed by the turning blade.
                        for (const p of [a,b]) {
                            const d = distance(p,h);
                            if (d < h.inner || d > h.r) continue;
                            const diff = Math.atan2(p.y-h.y,p.x-h.x) - oldAngle;
                            const fraction = Math.atan2(Math.sin(diff),Math.cos(diff)) / h.arc;
                            if (fraction >= 0 && fraction <= advance) { cut = p; break; }
                        }
                    }
                    if (!cut) continue;
                    breakLine('break', cut, h.cat);
                    return;
                }
                if (h.age >= h.duration - 1e-9) s.hazards.splice(j,1);
            }
        }

        function steer(cat, angle, speed, response, dt) {
            const blend = 1 - Math.exp(-response * dt);
            if (s.slow) speed *= .28;
            // Let a crowded pack ease off just long enough to re-aim after
            // a cut. Body contact and any newly provoked counter still count.
            else if (recovery) speed *= .62;
            cat.vx += (Math.cos(angle) * speed - cat.vx) * blend;
            cat.vy += (Math.sin(angle) * speed - cat.vy) * blend;
        }

        // A sidekick picks a partner from the live room each time the light
        // moves. Losing that partner changes the route immediately.
        function runningMate(cat) {
            let mate, best = Infinity;
            for (const other of cats) {
                if (other === cat || other.captured || other.attack || other.dizzy) continue;
                const gap = distance(other,cat);
                if (gap < best) { best = gap; mate = other; }
            }
            return mate;
        }

        function chase(cat, dt) {
            // Choose an attainable target even when pointer capture takes the
            // laser beyond the viewport or into the storm's exclusion circle.
            const pad = margin(cat);
            let x = clamp(s.laser.x, pad, s.width - pad);
            let y = clamp(s.laser.y, s.top + pad, s.top + fieldHeight - pad);
            let detour = null;
            if (s.cloud) {
                const dx = s.cloud.x - cat.x, dy = s.cloud.y - cat.y;
                const gap = s.cloud.r + 1.8 * cat.size;
                const fromCloud = Math.hypot(x - s.cloud.x, y - s.cloud.y);
                if (fromCloud < gap) {
                    const angle = fromCloud < s.cloud.r * .1 ? Math.atan2(-dy, -dx) :
                        Math.atan2(y - s.cloud.y, x - s.cloud.x);
                    x = s.cloud.x + Math.cos(angle) * gap;
                    y = s.cloud.y + Math.sin(angle) * gap;
                }
                // Steer along the closer tangent when the direct route is
                // blocked. This also works on a head-on approach to a storm.
                if (distance(closest(s.cloud, cat, {x,y}), s.cloud) < gap - .01) {
                    const side = cross(dx, dy, x - cat.x, y - cat.y) >= 0 ? 1 : -1;
                    detour = Math.atan2(dy, dx) + side * Math.asin(Math.min(1, gap / Math.hypot(dx, dy)));
                }
            }

            const dx = x - cat.x, dy = y - cat.y;
            const d = Math.hypot(dx, dy);
            const kind = cat.type.attackKind;
            const r = cat.size;
            const reach = (kind === 'flee' ? .95 : .64) * r;
            if (d > r * 2.4) cat.readyToJump = true;
            if (cat.readyToJump && d <= 1.65 * r && !cat.jumpTime && !cat.dizzy) {
                cat.readyToJump = false;
                cat.jumpTime = .32;
            }
            // A short dash to the dot, then brake at paw's reach. When the
            // player is looping close to a cat, leave enough time to close it.
            const sprint = (Math.min(7.7, 5.3 + .12 * difficulty) + 2.5 * intensity) * unit * cat.type.speed;
            const near = s.trail.length > 1 ? 1.8 : 5.6;
            const closing = Math.max(0, d - reach);
            const far = Math.max(0, d - 2 * r);
            let speed = Math.min(sprint, closing * near + far * 2.8);
            // Stalk while the player is curving a line. A long straight lead
            // or a pause draws a full-speed pounce, even across old ink.
            if (s.trail.length > 1 &&
                (inkLength < 3 * unit || distance(s.trail[0], s) < inkLength * .94)) {
                const stalk = Math.min(.4, .23 + difficulty * .014) + .17 * intensity;
                const pause = clamp((s.clock - lastMark - .08) / .13, 0, 1);
                speed *= stalk + (1 - stalk) * pause;
            }
            let angle = detour ?? Math.atan2(dy, dx);
            if (detour === null && kind === 'zigzag') {
                angle += Math.sin(motionTime * 7) * .52 * clamp(far / (2 * r), 0, 1);
            }
            // Close chases stay predictable. The wide part of the approach
            // is where the different cats fan out, pair up or charge.
            const room = clamp(far / (2*r),0,1);
            if (cat.id === 'white' && !cat.progress && !cat.dizzy && d < 1.92*r && detour === null) {
                // Back off at close range, then stop. A quick loop or a
                // second cat hemming Snowpaw in keeps that retreat short.
                angle += Math.PI;
                speed = (1.92*r-d)*2.5;
            } else if (cat.id === 'black') {
                // Shadow stalks a moving light but springs at a stationary one.
                speed *= 1 + room * (s.clock-lastMark > .14 ? .43 : -.32);
            } else if (cat.id === 'kitten' && difficulty > 1) {
                speed *= 1 + room*.43*Math.sin(9*motionTime + cat.slot);
            } else if (cat.id === 'russianblue' && detour === null) {
                // Wide banking turn, then a straight pass and a two-way rake.
                angle += .83 * cat.spin * room;
            } else if (cat.id === 'persian') {
                speed *= .57 + .43*room;
            } else if (room && detour === null && (cat.id === 'tuxedo' || cat.id === 'ragdoll')) {
                const mate = runningMate(cat);
                if (mate) {
                    const side = cross(dx,dy,mate.x-cat.x,mate.y-cat.y);
                    if (cat.id === 'tuxedo') {
                        // Approach on the opposite flank to the nearest friend.
                        angle += (side > 0 ? -.79 : .79)*room;
                    } else if (distance(mate,s.laser) < d) {
                        // Ragdoll follows a leader until the light is close.
                        const turn = Math.atan2(mate.y-cat.y,mate.x-cat.x)-angle;
                        angle += clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.9,.9)*room;
                    }
                }
            }
            if (detour === null && cat.id === 'sprout') {
                angle += cat.spin * (cat.slot % 2 ? -.73 : .73) * room;
            }
            if (cat.id === 'berry') speed *= .92 + .5 * Math.sin(motionTime * 6);
            if (cat.id === 'lynx' && far > 2 * r) speed *= 1.24;
            if (cat.id === 'mocha') speed *= far > 2 * r ? 1.4 : .6;
            if (kind === 'phase') speed *= 1 + .31 * Math.cos(motionTime * 4);
            if (cat.dizzy) speed *= .13;
            steer(cat, angle, speed, 10, dt);
        }

        function moveCat(cat, dt, motionDt) {
            if (cat.attack) {
                // A winding-up cat stops steering. A drifting storm can still
                // reach it, so preserve its loop lane and the safe inner ring
                // of a counter. Ordinary marks stay on the aimed ground.
                if (drift) {
                    bound(cat);
                    const {counter,center} = cat.attack;
                    if (counter && center) {
                        center.x += cat.x - cat.lastX;
                        center.y += cat.y - cat.lastY;
                    }
                }
                cat.attack.age += dt;
                if (cat.attack.age >= cat.attack.duration) strike(cat);
                return;
            }
            const kind = cat.type.attackKind;
            cat.chasing = s.laser.active && !cat.leap && !cat.rest;
            if (cat.rest) {
                cat.rest = countdown(cat.rest,dt);
                const moving = cat.leap > 0;
                cat.leap = countdown(cat.leap,dt);
                steer(cat,cat.heading,moving ? cat.dashSpeed : 0,17,dt);
                if (!cat.rest) {
                    cat.opening = .75;
                    cat.cooldown = Math.max(cat.cooldown,cat.opening);
                    emit('opening',{cat,x:cat.x,y:cat.y});
                }
            } else if (cat.leap) {
                cat.leap = countdown(cat.leap,motionDt);
                steer(cat,cat.heading,unit*(cat.type.isBoss ? 2.15 : 6),15,dt);
            } else if (cat.chasing) {
                chase(cat, dt);
            } else {
                cat.wander -= motionDt;
                if (cat.wander <= 0) {
                    cat.wander = .8 + random() * 1.9;
                    cat.heading = Math.atan2(s.top + fieldHeight * random() - cat.y,
                        s.width * random() - cat.x);
                }
                let angle = cat.heading;
                let speed = unit * cat.type.speed * (Math.min(1.56, .58 + difficulty * .067) + .75 * intensity);
                if (difficulty === 1) speed *= .45;
                if (kind === 'zigzag') angle += Math.sin(motionTime * 6) * .9;
                if (kind === 'phase') speed *= 1 + .65 * Math.cos(motionTime * 4);
                if (cat.dizzy) speed *= .18;
                steer(cat, angle, speed, 5, dt);
            }
            cat.jumpTime = countdown(cat.jumpTime, motionDt);
            cat.pounce = Math.sin(Math.PI * cat.jumpTime / .32);
            cat.x += cat.vx * dt;
            cat.y += cat.vy * dt;
            bound(cat);
        }

        function separate(a, b) {
            const d = distance(a, b);
            // Leave a lane for a loop around the larger of two neighbors.
            const gap = 1.89 * Math.max(a.size,b.size) + .72 * Math.min(a.size,b.size);
            const overlap = gap - d;
            if (overlap <= 0) return false;
            const dx = d ? (a.x - b.x) / d : 1, dy = d ? (a.y - b.y) / d : 0;
            // Give a dizzy cat room to finish its loop. A neighbor yields
            // instead of shoving the target through the line.
            const holdA = a.attack || (a.engaged && !b.engaged && !b.attack);
            const holdB = b.attack || (b.engaged && !a.engaged && !a.attack);
            const push = overlap * (holdA || holdB ? 1 : .5);
            if (!holdA) { a.x += dx * push; a.y += dy * push; bound(a); }
            if (!holdB) { b.x -= dx * push; b.y -= dy * push; bound(b); }
            return true;
        }

        function spread(live, passes) {
            for (let pass = 0; pass < passes; pass++) {
                let touching = false;
                for (let i = 1; i < live.length; i++) {
                    for (let j = 0; j < i; j++) {
                        if (separate(live[i], live[j])) touching = true;
                    }
                }
                if (!touching) return;
            }
        }

        function tick(dt) {
            s.clock += dt;
            if (!s.drawing) s.idle += dt;
            for (const cat of cats) {
                if (cat.captured) cat.age += dt;
                cat.dizzy = countdown(cat.dizzy, dt);
                cat.opening = countdown(cat.opening,dt);
                cat.cooldown = countdown(cat.cooldown, dt);
            }
            if (s.complete || !s.started) return;
            s.elapsed += dt;
            if (drift) moveCloud();
            s.comboTime = countdown(s.comboTime, dt);
            if (!s.comboTime) s.combo = 0;
            s.slow = countdown(s.slow, dt);
            s.twin = countdown(s.twin, dt);
            s.bell = countdown(s.bell, dt);
            if (!s.pickup && bonusPower && s.caught >= cats.length / 2) {
                placePickup(bonusPower);
                bonusPower = null;
            }
            nextAttack -= dt;
            recovery = countdown(recovery, dt);
            const motionDt = s.slow ? dt * .28 : dt;
            motionTime += motionDt;
            const live = cats.filter(c => !c.captured);
            for (const cat of live) {
                cat.lastX = cat.x; cat.lastY = cat.y;
                moveCat(cat, dt, motionDt);
            }
            spread(live, 3);
            for (const cat of live) {
                // Feed the actual displacement back into the next step. A cat
                // that has reached a wall or another cat must stop running.
                cat.vx = (cat.x - cat.lastX) / dt;
                cat.vy = (cat.y - cat.lastY) / dt;
                if (Math.abs(cat.vx) > .25 * unit) cat.facing = Math.sign(cat.vx);
                else if (cat.chasing && Math.abs(s.laser.x - cat.x) > cat.size * .2)
                    cat.facing = Math.sign(s.laser.x - cat.x);
            }
            if (s.drawing && s.trail.length > 1) checkTrail(live);
            if (s.hazards.length) hazards(dt);
            // A late boss punishes dawdling mid-bar. Aim once, at the
            // current light. Finish the bar in time to dispel the mark,
            // or lift and lure the boss onto clear ground.
            if (difficulty > 20 && s.drawing && !recovery && !s.slow && !s.bell &&
                !s.hazards.length && !live.some(c=>c.attack)) {
                const owner = live.find(c => c.batch && c.engaged && c.progress % c.batch &&
                    s.elapsed-c.barStarted > 1.63-.44*intensity && !c.dizzy && !c.opening &&
                    distance(s,c)<c.size*2.55);
                if (owner) {
                    markGround(owner,s.laser,1.26,.95-.15*intensity,1.12,0,false);
                    lastWarning = s.elapsed;
                }
            }
            // Late packs can cover one another. Stagger the wind-ups so the
            // player can see who to interrupt even when the lanes overlap.
            if (difficulty < 3 || nextAttack > 0 || s.slow || s.bell || !s.drawing || s.trail.length < 2) return;
            let ready = null, best = Infinity;
            const range = (5 + intensity * 1.8)*unit;
            for (const cat of live) {
                if (cat.attack || cat.cooldown || cat.dizzy || cat.leap || cat.rest || cat.type.attackKind === 'flee') continue;
                const d = distance(s,cat);
                if (d > range || !canWarn(cat)) continue;
                // A quick stroke favors close defenders. A long lead draws
                // out ranged cats, and pausing can bait a pounce or a mark.
                const stopped = s.clock-lastMark > .14;
                let priority = d;
                if (stopped && (cat.id === 'black' || cat.type.attackKind === 'mark')) priority *= .62;
                if (!stopped && d > unit*3 && cat.type.attackKind === 'fan') priority *= .72;
                if (cat.resistant && cat.progress) priority *= .6;
                if (priority < best) { ready = cat; best = priority; }
            }
            if (ready) {
                warn(ready, ready.resistant && ready.engaged);
                if (difficulty <= 20) nextAttack = ready.type.isBoss ? 1.95 : 3.8 - difficulty * .085;
                else if (difficulty <= 60) nextAttack = 1.98 - intensity * 1.65;
                else {
                    // No fixed volley sequence. Nearby allies can cover a
                    // wind-up, isolated cats need a longer recovery.
                    const allies = live.filter(c => c !== ready && !c.attack && !c.cooldown && !c.dizzy &&
                        c.type.attackKind !== 'flee' && distance(c,s) < range);
                    nextAttack = allies.length ? Math.max(.51,1.05-.32*intensity-.08*allies.length) :
                        1.65 - .35*intensity;
                }
            }
        }

        function step(dt) {
            if (!Number.isFinite(dt) || dt <= 0) return;
            // Whole simulation ticks keep daily movement and attack timing
            // reproducible on both fixed and variable refresh displays.
            const interval = 1 / 120;
            remainder += dt;
            while (remainder >= interval - 1e-9) {
                tick(interval);
                remainder -= interval;
            }
        }

        resize(width, height, top, bottom);
        if (firstPower) placePickup(firstPower);
        return s;
    }

    function practice({ids,width,height,onEvent}) {
        return create({width,height,top:0,bottom:0,level:1,onEvent},ids);
    }

    const api = { types, powers, roster, create, practice, campaignLength: campaign.length };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.DizzySim = api;
})(globalThis);
