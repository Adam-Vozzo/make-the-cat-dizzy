const { test } = require('node:test');
const assert = require('node:assert/strict');
const { types, roster, create, campaignLength } = require('../src/simulation.js');

function game(options = {}) {
    const events = [];
    const sim = create({ width: 390, height: 844, ...options, onEvent: e => events.push(e) });
    return { sim, events };
}

// Follow a moving target only when requested. A stationary circle tests
// whether the target can escape. A held stroke allows a cut or a later turn.
function circle(s, cat, { turns = 1, samples = 32, duration = 0, direction = 1,
    radius = cat.size * 1.55, hold = false, follow = false } = {}) {
    let { x, y } = cat;
    for (let i = 0; i <= samples * turns; i++) {
        if (i && duration) s.step(duration / samples);
        if (i && !s.drawing) break;
        if (follow && i % samples === 0) ({x,y} = cat);
        const angle = direction * i * 2 * Math.PI / samples;
        const px = x + Math.cos(angle) * radius, py = y + Math.sin(angle) * radius;
        if (!i) s.down(px, py);
        else if (!hold && i === samples * turns) s.up(px, py);
        else s.move(px, py);
    }
}

function surround(s) {
    s.down(5, s.top + 5);
    s.move(s.width - 5, s.top + 5);
    s.move(s.width - 5, s.height - 5);
    s.move(5, s.height - 5);
    s.up(5, s.top + 5);
}

test('100 distinct lineups introduce all 23 cats, with bosses every fifth stage and wave', () => {
    assert.equal(campaignLength, 100);
    const casts = new Set(), cats = new Set();
    for (let level = 1; level <= campaignLength + 10; level++) {
        const ids = roster(level);
        const {sim} = game({level});
        assert.equal(new Set(sim.cats.map(c => c.slot)).size,ids.length);
        assert.equal(new Set(sim.cats).size,ids.length);
        assert.equal(ids.some(id => types[id].isBoss), level % 5 === 0, 'boss on level ' + level);
        if (level > campaignLength) continue;
        assert.deepEqual(roster(level, '', 42), ids, 'campaign roster changed with seed');
        ids.forEach(id => cats.add(id));
        casts.add(ids.sort().join(' '));
    }
    assert.equal(casts.size, campaignLength);
    assert.equal(cats.size, 23);
    assert.deepEqual(cats, new Set(Object.keys(types)));
    assert.ok(roster(2).includes('black'));
    assert.deepEqual([5, 10, 15, 20].map(n => roster(n)[0]),
        ['scout', 'maine', 'sphynxBoss', 'persianBoss']);
    assert.deepEqual(roster(100), ['flare', 'frost', 'eclipse']);
});

test('daily lineups and motion are independent of the campaign level and seed', () => {
    for (let day = 10; day < 31; day++) {
        const dailyKey = '2026-12-' + day;
        const plan = roster(1, dailyKey);
        const a = game({ dailyKey, seed: 42 }).sim;
        const b = game({ dailyKey, seed: 1, level: 19 }).sim;
        assert.equal(new Set(plan).size, 5);
        for (const s of [a, b]) {
            assert.deepEqual(s.cats.map(c => c.id), plan);
            s.down(30, 100);
            s.up();
            s.step(4);
        }
        assert.deepEqual(a.cats, b.cats);
        assert.deepEqual(a.cloud, b.cloud);
        assert.deepEqual(a.pickup, b.pickup);
    }
});

test('first gesture starts timer, single and continuous loops finish the tutorial once', () => {
    const {sim: s, events} = game();
    const [kitten, tabby] = s.cats;
    const x = kitten.x;
    s.step(40);
    assert.equal(s.elapsed, 0);
    assert.equal(kitten.x, x);
    circle(s, kitten, { duration: 1.4, direction: -1 });
    assert.equal(kitten.spin, -1);
    assert.equal(s.caught, 1);
    assert.equal(s.combo, 1);
    circle(s, tabby, { turns: 2, duration: .75 });
    assert.equal(s.stars, 3);
    assert.equal(s.combo, 3);
    assert.equal(s.perfects, 3);
    assert.equal(s.complete, true);
    const time = s.elapsed;
    s.step(1);
    circle(s, tabby);
    assert.ok(tabby.age >= .99);
    assert.equal(s.elapsed, time);
    assert.equal(s.drawing, false);
    assert.equal(events.filter(e => e.type === 'capture').length, 2);
    assert.equal(events.filter(e => e.type === 'complete').length, 1);
    assert.equal(s.score, events.reduce((sum, e) => sum + (e.points || 0), 0));
});

test('seeded cat paths ignore idle time and display refresh rate', () => {
    for (const options of [{level: 4}, {dailyKey: '2026-12-20'}]) {
        let baseline;
        for (const hz of [30, 60, 90, 120, 144]) {
            const {sim: s} = game(options);
            s.step(hz / 77);
            s.down(50, 110);
            s.up();
            for (let i = 0; i < hz * 5; i++) s.step(1 / hz);
            if (!baseline) baseline = s.cats;
            assert.deepEqual(s.cats, baseline);
        }
    }
});

test('unheld movement never activates the star, even after a press', () => {
    for (const level of [1, 2]) {
        const {sim: s, events} = game({level, width:1440, height:900});
        const start = s.cats.map(c => c.x);
        s.move(1260, 440);
        s.step(2);
        assert.equal(s.laser.active, false);
        assert.ok(!s.started && !s.elapsed && !s.drawing);
        assert.ok(s.cats.every((c,i) => !c.chasing && c.x === start[i]));
        s.down(1260,440);
        assert.ok(s.laser.active && s.started);
        assert.deepEqual(s.laser, {active:true, x:1260, y:440});
        s.step(.4);
        s.cats.forEach((c,i) => {
            assert.ok(c.chasing);
            assert.equal(c.facing, 1);
            assert.ok(c.vx > 2 * c.size && c.x - start[i] > c.size);
        });
        s.up();
        s.move(150,440);
        s.step(.2);
        assert.ok(!s.laser.active && s.cats.every(c => !c.chasing));
        assert.equal(s.drawing, false);
        assert.equal(s.started, true);
        assert.ok(Math.abs(s.elapsed - .6) < 1e-6);
        assert.equal(s.score, 0);
        assert.deepEqual(events, []);
    }
});

test('held touch lures, pounces once, settles, and re-engages when the star moves', () => {
    const {sim: s} = game({width:1440, height:900});
    const [kitten] = s.cats;
    s.down(1210,440);
    assert.ok(s.laser.active);
    let jumps = 0;
    for (let i = 0; i < 4 * 120; i++) {
        const prev = kitten.pounce;
        s.step(1/120);
        if (kitten.pounce >= .9 && prev < .9) jumps++;
    }
    assert.equal(jumps, 1);
    assert.ok(s.cats.every(c => Math.hypot(c.vx,c.vy) < 10));
    assert.ok(s.cats.every(c => Math.hypot(c.x-1210,c.y-440) < 1.5 * c.size));
    // Steer past the waiting kitten rather than through its body.
    s.move(120,260);
    assert.deepEqual(s.laser, {active:true,x:120,y:260});
    s.step(.25);
    assert.ok(s.cats.every(c => c.vx < -3 * c.size));
    s.up();
    assert.ok(s.started && !s.drawing && !s.laser.active);
    s.down(460,500);
    s.cancel();
    assert.ok(!s.laser.active);
});

test('unheld movement leaves catnip intact and a held star steers cats around storms', () => {
    const {sim: s,events} = game({level:12, width:390, height:844});
    s.down(10,10);
    s.up();
    s.move(s.pickup.x,s.pickup.y);
    s.step(.5);
    assert.ok(s.pickup && !s.slow);
    for (const [x,y] of [[-20,0],[420,840],[195,400]]) {
        s.down(x,y);
        for (let i = 0; i < 90; i++) {
            s.step(1/30);
            s.cats.forEach((a,j) => {
                const gap = Math.hypot(a.x-s.cloud.x, a.y-s.cloud.y) - s.cloud.r;
                assert.ok(gap >= a.size * 1.8 - 1e-6);
                for (const b of s.cats.slice(j + 1)) {
                    assert.ok(Math.hypot(a.x-b.x,a.y-b.y) > a.size + b.size);
                }
            });
        }
        s.up();
    }
    assert.deepEqual(events, []);
    s.resize(844,390);
    assert.ok(!s.laser.active);

    const {sim: finale} = game({level:20,width:1440,height:900});
    const [boss] = finale.cats, cloud = finale.cloud;
    const x = cloud.x * 2 - boss.x, y = cloud.y * 2 - boss.y;
    finale.down(x,y);
    finale.step(3);
    assert.ok(Math.hypot(boss.x-x,boss.y-y) < boss.size);
});

test('identical star motion produces the same hunt at different refresh rates', () => {
    let baseline;
    for (const fps of [30,60,90,120,144]) {
        const {sim: s} = game({dailyKey:'2026-12-21'});
        s.step(1/fps);
        for (const [x,y] of [[30,350],[360,150],[170,790]]) {
            s.down(x,y);
            for (let i=0; i<fps; i++) s.step(1/fps);
            s.up();
        }
        if (!baseline) baseline = s.cats;
        assert.deepEqual(s.cats,baseline);
    }
});

test('sparse input, overshoot through an older segment and near seams in either direction', () => {
    for (const direction of [1, -1]) {
        for (const samples of [4, 8, 16, 240]) {
            const {sim: s} = game({width: 1500, height: 950});
            circle(s, s.cats[1], { direction, samples });
            assert.equal(s.loops, 1);
            assert.equal(s.cats[1].spin, direction);
            assert.equal(s.perfects, samples === 4 ? 0 : 1);
        }
        for (const gap of [-70, 14]) {
            const {sim: s} = game();
            const {x, y, size} = s.cats[0];
            const r = size * 1.5;
            s.down(x - r, y - r * direction);
            s.move(x + r, y - r * direction);
            s.move(x + r, y + r * direction);
            s.move(x - r, y + r * direction);
            s.up(x - .8 * r, y - (r - gap) * direction);
            assert.equal(s.caught, 1);
        }
    }
});

test('taps, retracing, open arcs, jitter, cancellation and missed targets are safe', () => {
    const {sim: s, events} = game();
    const {x, y, size} = s.cats[0];
    s.down(x, y);
    s.up();
    s.down(x, y - size);
    for (let i = 0; i < 1400; i++) s.move(x + 3 * Math.cos(i), y - size + 3 * Math.sin(i * 3));
    assert.ok(s.trail.length <= 1024);
    s.cancel();
    s.down(x - size, y);
    s.move(x - size, y + size);
    s.move(x + size, y + size);
    s.up(x + size, y - size);
    s.down(x - size, y - size);
    s.move(x + size, y - size);
    s.move(x - size, y - size);
    s.up(x + size, y - size);
    circle(s, { x: s.width / 2, y: s.height / 2, size });
    assert.ok(events.some(e => e.type === 'miss'));
    assert.equal(s.loops, 0);
    assert.equal(s.score, 0);
    assert.equal(s.breaks, 0);
});

test('release, cancellation and resize reset the whole unfinished group', () => {
    for (const action of ['up','cancel','resize']) {
        const {sim:s,events} = game({level:3,width:1280,height:720});
        s.down(5,s.top+5);
        s.move(s.width-5,s.top+5);
        s.move(s.width-5,s.height-5);
        s.move(5,s.height-5);
        s.move(5,s.top+5);
        assert.deepEqual(s.cats.map(c => c.progress), [1,1,1]);
        assert.equal(s.caught, 1);
        if (action === 'resize') s.resize(720,1280);
        else s[action]();
        assert.ok(!s.drawing && !s.laser.active && !s.trail.length);
        assert.deepEqual(s.cats.map(c => c.progress), [0,0,1]);
        assert.deepEqual(s.cats.map(c => c.captured), [false,false,true]);
        assert.equal(s.caught, 1);
        assert.equal(s.breaks, 0);
        if (action === 'up') assert.equal(events.at(-1).reset.length, 2);
    }
});

test('separate strokes cannot add up to a catch or give repeated dot rewards', () => {
    const {sim:s} = game();
    const cat = s.cats[1];
    circle(s,cat);
    const points = s.score;
    assert.ok(points > 0);
    for (let i = 0; i < 4; i++) {
        circle(s,cat);
        assert.equal(cat.progress, 0);
        assert.ok(!cat.captured && !s.laser.active);
        assert.equal(s.score, points);
        assert.equal(s.combo, 1);
    }
    // Four samples per turn ensures only the up coordinate closes turn two.
    circle(s,cat,{turns:2,samples:4});
    assert.ok(cat.captured && !s.laser.active);
    assert.equal(s.combo, 2);
    assert.equal(s.caught, 1);
});

test('contact on a fast stroke cuts once, clears partial dots and requires a fresh press', () => {
    for (const sign of [-1,1]) {
        const {sim:s, events} = game();
        const cat = s.cats[1];
        const {x, y, size:r} = cat;
        circle(s, cat, {hold:true});
        assert.equal(cat.progress, 1);
        assert.equal(s.combo, 1);
        const score = s.score;
        s.move(x - 2*r, y + .2*sign*r);
        s.move(x + sign*2*r, y+r);
        s.up(x - sign*2*r, y);
        assert.equal(s.drawing, false);
        assert.deepEqual(s.trail, []);
        assert.equal(s.breaks, 1);
        assert.equal(s.combo, 0);
        assert.equal(s.comboTime, 0);
        assert.equal(s.score, score);
        assert.equal(cat.progress, 0);
        const cuts = events.filter(e => e.type === 'break');
        assert.equal(cuts.length, 1);
        assert.equal(cuts[0].reason, 'contact');
        assert.equal(cuts[0].cat, cat);
        assert.ok(Math.hypot(cuts[0].x - x, cuts[0].y - y) < r);
        circle(s, cat, {turns:2});
        assert.ok(cat.captured);
        s.down(x - sign*2*r, y);
        s.up(x + sign*2*r, y);
        assert.equal(s.breaks, 1, 'a captured cat cannot cut another line');
        circle(s, s.cats[0]);
        assert.equal(s.stars, 2);
    }
});

test('a sparse swipe stops at the first cat it encounters, independent of spawn order', () => {
    const {sim:s, events} = game();
    const [far,near] = s.cats;
    const dx = near.x - far.x, dy = near.y - far.y;
    s.down(near.x + dx * .4, near.y + dy * .4);
    s.move(far.x,far.y);
    const cut = events.find(e => e.type === 'break');
    assert.equal(cut.cat,near);
    assert.deepEqual(cut.trail.at(-1), {x:cut.x,y:cut.y});
    assert.ok(Math.hypot(cut.x-far.x,cut.y-far.y) > Math.hypot(dx,dy));
});

test('a chasing cat can run into an older segment even when the tip is stationary', () => {
    for (const hz of [24,60,144]) {
        const {sim:s, events} = game({width:1280,height:800});
        const cat = s.cats[0], {x,y,size:r} = cat;
        s.down(x-2*r, y-2*r);
        s.move(x-2*r, y+2*r);
        s.move(x-4*r, y);
        assert.equal(s.breaks, 0);
        for (let i = 0; i < hz; i++) s.step(1/hz);
        const cut = events.find(e => e.type === 'break');
        assert.equal(cut.cat, cat);
        assert.equal(cut.reason, 'contact');
        assert.ok(Math.abs(cut.x - (x-2*r)) < .01);
        assert.ok(Math.abs(cut.y - y) < r);
        assert.equal(s.breaks, 1);
        assert.ok(!s.drawing && !s.trail.length && !s.loops);
    }
});

test('contact on the closing segment takes priority over awarding a loop', () => {
    const {sim:s} = game();
    const {x,y,size:r} = s.cats[0];
    s.down(x-2*r, y-.35*r);
    s.move(x-2*r, y+2*r);
    s.move(x+2*r, y+2*r);
    s.move(x+2*r, y-.35*r);
    s.up(x-2*r, y-.35*r);
    assert.equal(s.breaks, 1);
    assert.equal(s.caught, 0);
    assert.equal(s.score, 0);
});

test('multi-cat rewards, combo expiration, and optional par time star', () => {
    const { sim: s, events } = game();
    surround(s);
    const loop = events.find(e => e.type === 'loop');
    assert.equal(loop.multi, 2);
    assert.equal(loop.perfect, false);
    assert.equal(s.caught, 1);
    assert.equal(s.combo, 2);
    s.step(3);
    assert.equal(s.combo, 0);
    s.step(s.par);
    circle(s, s.cats[1], {turns:2});
    assert.equal(s.stars, 2);
    assert.equal(s.maxCombo, 2);
    assert.equal(s.breaks, 0);
});

test('catnip works on contact, rapid crossings and enclosure, then expires exactly once', () => {
    for (const style of ['tap', 'cross', 'enclose']) {
        const {sim: s, events} = game({level: 3});
        const {x, y, r} = s.pickup;
        if (style === 'tap') { s.down(x, y); s.up(); }
        if (style === 'cross') { s.down(x - 4 * r, y); s.up(x + 4 * r, y); }
        if (style === 'enclose') surround(s);
        assert.equal(s.pickup, null);
        assert.equal(s.slow, 4);
        s.step(4);
        assert.equal(s.slow, 0);
        assert.equal(events.filter(e => e.type === 'catnip').length, 1);
    }
});

test('keyboard pickup ignores live strokes, consumes once and never leaks into a retry', () => {
    for (const [level, kind, timer, duration] of [
        [3,'catnip','slow',4], [7,'twin','twin',5], [9,'bell','bell',6], [11,'clock',null,0],
    ]) {
        const {sim:s, events} = game({level});
        const par = s.par;
        assert.equal(s.pickup.kind, kind);
        s.down(0,0);
        s.takePickup();
        assert.equal(s.pickup.kind, kind);
        s.up();
        s.resize(844,390);
        assert.equal(s.pickup.kind, kind);
        s.takePickup();
        s.takePickup();
        assert.equal(s.pickup, null);
        assert.equal(events.filter(e => e.kind === kind).length, 1);
        assert.equal(s.par, par + (kind === 'clock' ? 6 : 0));
        if (timer) {
            assert.equal(s[timer], duration);
            s.step(duration);
            assert.equal(s[timer], 0);
        }
        const {sim:retry} = game({level});
        assert.ok(!retry.started && !retry.slow && !retry.twin && !retry.bell);
        assert.equal(retry.par, par);
        assert.equal(retry.pickup.kind, kind);
    }
});

test('the hourglass extends the scored time goal, including the exact final instant', () => {
    for (const overtime of [0, 1/120]) {
        const {sim:s} = game({level:11,width:1280,height:720});
        const initial = s.par;
        s.takePickup();
        assert.ok(s.started && !s.drawing && !s.laser.active);
        s.step(initial + 6 + overtime);
        for (const cat of s.cats) circle(s,cat,{turns:cat.type.loops});
        assert.equal(s.stars, overtime ? 2 : 3);
    }
});

test('twin cherries double dots but release still resets them and the extra dot cannot overflow', () => {
    const {sim:s} = game({level:7});
    const cat = s.cats.find(c => c.type.loops === 3);
    s.takePickup();
    circle(s,cat,{hold:true});
    assert.equal(cat.progress, 2);
    const score = s.score;
    s.up();
    assert.equal(cat.progress, 0);
    circle(s,cat);
    assert.equal(s.score, score);
    circle(s,cat,{turns:2});
    assert.equal(cat.progress, 3);
    assert.equal(s.caught, 1);
});

test('the late-game refill arrives once, after half the cats have been caught', () => {
    const {sim:s} = game({level:100});
    s.takePickup();
    for (const [i,cat] of s.cats.slice(0,2).entries()) {
        track(s,cat,.34);
        s.step(.1);
        assert.equal(Boolean(s.pickup), i === 1);
    }
    s.takePickup();
    s.step(.1);
    assert.equal(s.pickup, null);
});

test('storms block fullscreen catches and clear every unfinished dot on the same stroke', () => {
    const {sim: s, events} = game({level: 4});
    circle(s, s.cats[0], {hold:true});
    assert.equal(s.cats[0].progress, 1);
    const {x, y, r} = s.cloud;
    const gap = r * 1.15;
    for (const [dx,dy] of [[1,1],[-1,1],[-1,-1],[1,-1],[1,1]]) s.move(x+dx*gap,y+dy*gap);
    assert.equal(s.cats[0].progress, 0);
    assert.equal(s.loops, 1);
    assert.equal(s.combo, 0);
    assert.equal(s.breaks, 1);
    assert.equal(events.filter(e => e.type === 'storm').length, 1);
    for (const c of s.cats) {
        circle(s, c, {turns:c.type.loops});
        assert.ok(c.captured);
    }
    assert.equal(s.stars, 2);
});

test('waiting on a warning costs a break, lifting or looping the attacker prevents it', () => {
    for (const level of [10, 15, 20]) {
        for (const action of ['hold', 'lift', 'disarm']) {
            const {sim: s, events} = game({level});
            const c = s.cats[0];
            s.down(0, 0);
            s.up();
            s.step(1.6);
            const { x, y } = c;
            s.down(x + c.size * 1.25, y - 20);
            s.move(x + c.size * 1.25, y + 20);
            s.step(.02);
            assert.ok(c.attack);
            assert.ok(c.attack.duration >= .75);
            if (action !== 'hold') s.up();
            if (action === 'disarm') circle(s, c);
            s.step(1.4);
            assert.equal(s.breaks, action === 'hold' ? 1 : 0);
            assert.equal(events.some(e => e.type === 'strike'), action !== 'disarm');
            assert.equal(s.drawing, false);
        }
    }
});

test('a strike while holding drops the unfinished boss bar', () => {
    const {sim:s,events} = game({level:10,width:1280,height:720});
    const boss = s.cats[0];
    circle(s,boss,{hold:true});
    assert.equal(boss.progress,1);
    // Hold tangentially so the approach doesn't cross the trail before the roar.
    s.move(boss.x + boss.size * 1.55,boss.y + boss.size * .2);
    s.step(3);
    assert.ok(events.some(e => e.type === 'break' && e.reason === 'strike'));
    assert.equal(boss.progress,0);
    assert.ok(!s.laser.active && !s.drawing);
});

function telegraph(level) {
    const {sim:s, events} = game({level,width:1280,height:720});
    const cat = s.cats[0];
    s.down(0,0);
    s.up();
    s.step(1.6);
    const {x,y,size} = cat;
    s.down(x + 1.25*size,y - .3*size);
    s.move(x + 1.25*size,y);
    s.step(.02);
    s.up();
    return {s, events, cat, attack:cat.attack};
}

test('fan, mark and cross strikes hit the warned area while nearby safe lanes stay open', () => {
    for (const [level,kind,count] of [[35,'fan',3],[40,'mark',0],[80,'cross',4]]) {
        for (const hit of [true,false]) {
            const {s, events, cat, attack} = telegraph(level);
            assert.equal(attack.kind, kind);
            assert.equal(attack.rays?.length || 0, count);
            // Test the outermost ray, not just the easy center ray. On a
            // mark, move to the opposite side to check that aim is locked.
            const a = count ? (hit ? attack.rays.at(-1) : (attack.rays[0]+attack.rays.at(-1))/2)
                : hit ? 0 : Math.PI;
            const x = cat.x + cat.size*1.25*Math.cos(a), y = cat.y + cat.size*1.25*Math.sin(a);
            const dx = -.12*cat.size*Math.sin(a), dy = .12*cat.size*Math.cos(a);
            s.down(x-dx,y-dy);
            s.move(x+dx,y+dy);
            s.step(attack.duration);
            assert.ok(events.some(e => e.type === 'strike'));
            assert.equal(s.breaks, Number(hit), kind);
            assert.equal(s.drawing, !hit);
            if (hit) assert.equal(events.at(-1).reason, 'strike');
        }
    }
    const {s,cat,attack} = telegraph(80);
    const dx = attack.dx * cat.size, dy = attack.dy * cat.size;
    s.down(cat.x + dx,cat.y + dy);
    s.move(cat.x + 1.7*dx,cat.y + 1.7*dy);
    s.step(attack.duration);
    assert.equal(s.breaks,1,'retreating parallel to the beam along its center is still a hit');
});

test('resistant breeds can start a counter on the first turn and keep casting through the second', () => {
    const cases = [[8,'bengal','sweep'], [21,'sprout','fan'], [31,'lynx','cross'],
        [35,'flare','fan'], [36,'mocha','wave'], [40,'frost','mark'], [80,'eclipse','cross']];
    for (const [level,id,kind] of cases) {
        const {sim:s,events} = game({level,width:1280,height:720});
        const cat = s.cats.find(c => c.id === id);
        assert.ok(cat.resistant);
        const r = cat.size * 1.25;
        circle(s,cat,{radius:r,hold:true});
        const warning = cat.attack;
        assert.ok(warning?.counter, id);
        assert.equal(warning.kind,kind);
        s.step(.18);
        assert.equal(cat.dizzy,0, id);
        for (let k = 1; k <= 32; k++) {
            s.step(.3/32);
            s.move(cat.x + r*Math.cos(k*Math.PI/16),cat.y + r*Math.sin(k*Math.PI/16));
        }
        assert.equal(cat.progress,2,id);
        assert.equal(cat.attack, warning);
        s.step(warning.duration - .45);
        assert.ok(s.drawing && cat.progress === 2);
        assert.ok(events.some(e => e.type === 'strike' && e.cat === cat && e.attack === warning));
    }
});

test('wide persistent turns hit the expanding wave or rotating blade while the inner lane stays clear', () => {
    for (const [level,id] of [[36,'mocha'], [8,'bengal']]) {
        for (const radius of [1.25,1.82]) {
            const {sim:s,events} = game({level,width:1480,height:960});
            const cat = s.cats.find(c => c.id === id);
            const r = cat.size * radius;
            circle(s,cat,{radius:r,hold:true});
            const {duration} = cat.attack;
            // An exposed portion of the next loop persists at the aimed angle.
            s.move(cat.x + r, cat.y - .18 * cat.size);
            s.move(cat.x + r, cat.y + .18 * cat.size);
            s.step(duration - .02);
            assert.equal(s.breaks,0);
            s.step(.4);
            assert.equal(s.breaks,Number(radius > 1.5),id);
            if (s.breaks) {
                assert.ok(!s.drawing && !s.laser.active && !cat.progress && !s.hazards.length);
                assert.ok(events.some(e => e.type === 'break' && e.reason === 'strike'));
            }
        }
    }
});

test('projectiles travel down the warned lanes and can strike old stationary ink', () => {
    const {s,cat,attack,events} = telegraph(35);
    const x = cat.x + 3.15*cat.size;
    s.down(x,cat.y-6);
    s.move(x,cat.y+6);
    s.step(attack.duration);
    assert.equal(s.breaks,0);
    assert.equal(s.hazards.length,3);
    const ball = s.hazards[0];
    assert.equal(ball.r,attack.ballR);
    assert.ok(ball.x+ball.r < x);
    s.step(.42);
    assert.equal(s.breaks,1);
    assert.equal(events.at(-1).reason,'strike');
    assert.equal(s.hazards.length,0);

    // Skim the launch edge. Neither endpoint is within range and the
    // projectile has already passed the segment after one tick.
    const launch = telegraph(35);
    const near = launch.cat.x + launch.attack.inner + .005 * launch.cat.size;
    launch.s.down(near,launch.cat.y-launch.cat.size*.45);
    launch.s.move(near,launch.cat.y+launch.cat.size*.45);
    launch.s.step(launch.attack.duration);
    assert.equal(launch.s.breaks,1);
    assert.equal(launch.events.at(-1).reason,'strike');
});

test('ice persists across strokes, catches a sparse swipe, and clears on expiry or rotation', () => {
    for (const action of ['cross','expire','resize']) {
        const {s, attack, events} = telegraph(40);
        s.step(attack.duration + .1);
        const [ice] = s.hazards;
        assert.equal(ice.kind,'mark');
        assert.equal(ice.x,attack.center.x);
        assert.equal(ice.y,attack.center.y);
        if (action === 'expire') s.step(ice.duration);
        if (action === 'resize') s.resize(390,844);
        if (action === 'cross') {
            s.down(ice.x,ice.y-ice.r*1.4);
            s.move(ice.x,ice.y+ice.r*1.4);
            const cut = events.at(-1);
            assert.equal(cut.reason,'strike');
            assert.ok(Math.abs(cut.y - (ice.y-ice.r)) < .001);
        }
        assert.equal(s.hazards.length,0);
        assert.equal(s.breaks,Number(action === 'cross'));
    }
});

test('a bell clears flying fireballs and catching a resistant cat clears its own live attack', () => {
    for (const action of ['bell','capture']) {
        const {s,cat,attack} = telegraph(35);
        s.step(attack.duration + .3);
        assert.equal(s.hazards.length,3);
        if (action === 'bell') {
            s.takePickup();
            assert.equal(s.bell,6);
        } else {
            track(s,cat,.34);
            assert.ok(s.complete);
        }
        assert.equal(s.hazards.length,0);
        assert.equal(s.breaks,0);
    }
});

test('the bell silences an existing attack and protects subsequent strokes until it expires', () => {
    const {s, events, cat} = telegraph(35);
    assert.ok(cat.attack);
    s.takePickup();
    assert.equal(cat.attack, null);
    s.step(5.8);
    s.down(cat.x + cat.size*1.4, cat.y);
    s.move(cat.x + cat.size*1.4, cat.y + 8);
    s.step(.1);
    assert.ok(!cat.attack && s.drawing);
    s.step(.2);
    assert.ok(cat.attack && s.drawing);
    assert.ok(!events.some(e => e.type === 'strike'));
});

test('all bosses save only full three-dot bars and never score a lost dot twice', () => {
    for (const level of [5,10,15,20,35,40,80]) {
        for (const interrupt of ['release','cancel','resize','contact']) {
            const {sim:s, events} = game({level,width:1440,height:900});
            const cat=s.cats[0], radius=cat.size*1.3;
            assert.equal(cat.batch,3);
            assert.equal(cat.type.loops%cat.batch,0);
            circle(s,cat,{radius,turns:2});
            assert.equal(cat.progress,0);
            assert.equal(cat.credited,2);
            assert.deepEqual(events.at(-1).reset,[cat]);
            const once=s.score;
            circle(s,cat,{radius,turns:2});
            assert.equal(s.score,once);
            circle(s,cat,{turns:3,radius});
            assert.equal(cat.progress,3);
            assert.ok(cat.rest>0);
            while (cat.rest) s.step(1/120);
            circle(s,cat,{turns:2,hold:true,radius});
            assert.equal(cat.progress,5,cat.id);
            if (interrupt==='release') s.up();
            else if (interrupt==='cancel') s.cancel();
            else if (interrupt==='resize') s.resize(390,844);
            else s.move(cat.x,cat.y);
            assert.equal(cat.progress,3,cat.id+' '+interrupt);
            assert.equal(cat.credited,5);
            assert.equal(s.breaks,Number(interrupt==='contact'));
        }
    }
});

test('cherries fill the last slot without leaking into a closed checkpoint', () => {
    const {sim:s} = game({level:25,width:1400,height:900});
    const boss = s.cats[0];
    s.takePickup();
    assert.equal(s.twin,5);
    circle(s,boss,{hold:true});
    assert.equal(boss.progress,2);
    s.up();
    assert.equal(boss.progress,0);
    circle(s,boss,{turns:2});
    assert.equal(boss.progress,3);
    assert.ok(boss.rush && boss.rest);
});

test('departures leave a warned footprint, a free landing and a choice to wait or use a bell', () => {
    for (const level of [5,10,15,20,35,40,80]) {
        const {sim:s}=game({level,width:1280,height:720});
        const boss=s.cats[0];
        circle(s,boss,{turns:3,radius:1.3*boss.size});
        const ground=s.hazards[0];
        assert.equal(ground?.kind,'den',boss.id);
        assert.ok(ground.warmup>=.6 && ground.r>boss.size);
        const {x,y,r,inner}=ground;
        s.step(ground.warmup-.05);
        s.down(x,y+(r+inner)/2);
        s.move(x+5,y+(r+inner)/2);
        assert.equal(s.breaks,0);
        s.step(.1);
        assert.equal(s.breaks,1,boss.id);
        assert.equal(boss.progress,3);
        assert.equal(s.hazards.length,0);
    }
    const {sim:s} = game({level:35,width:1280,height:720});
    circle(s,s.cats[0],{turns:3,radius:1.3*s.cats[0].size});
    assert.ok(s.hazards.length>=2);
    s.takePickup();
    assert.ok(s.bell && !s.hazards.length);
});

test('short phone leaps leave painted ground with room to circle at the landing', () => {
    for (const level of [5,10,15,20,35,40,80]) {
        const {sim:s} = game({level,width:390,height:780,top:70,bottom:53});
        const boss = s.cats[0];
        circle(s,boss,{turns:3,radius:boss.size*1.3});
        const mark = s.hazards[0];
        assert.equal(mark?.kind,'den',boss.id);
        s.step(Math.max(boss.rest,mark.warmup)+.01);
        assert.ok(s.hazards.includes(mark),boss.id);
        assert.ok(Math.hypot(boss.x-mark.x,boss.y-mark.y) >= mark.r+1.6*boss.size);
        if (mark.inner) {
            s.down(mark.x,mark.y);
            s.move(mark.x+mark.inner*.7,mark.y);
            assert.equal(s.breaks,0);
            s.move(mark.x+mark.r,mark.y);
            assert.equal(s.breaks,1);
        }
    }
});

test('a retreat leaves a close orbit for a neighbouring boss in the phone finale', () => {
    const {sim:s} = game({level:100});
    s.down(5,5);
    s.up();
    s.step(3.2);
    const boss = s.cats[0];
    circle(s,boss,{turns:3,radius:boss.size*1.32});
    const ground = s.hazards.filter(h=>h.kind==='den');
    assert.ok(ground.length);
    for (const h of ground) {
        for (const neighbor of s.cats.slice(1)) {
            const clear = Math.hypot(h.x-neighbor.x,h.y-neighbor.y)-h.r;
            assert.ok(clear >= neighbor.size*1.6-1e-6);
        }
    }
});

test('Frost marks a stalled stroke once, and filling the bar beats the warning', () => {
    for (const finish of [false,true]) {
        const {sim:s,events} = game({level:40,width:1280,height:720});
        const boss = s.cats[0], r = boss.size*1.28;
        circle(s,boss,{hold:true,radius:r});
        for (let i=0;i<240 && !s.hazards.some(h=>h.kind==='den');i++) {
            s.step(1/120);
            s.move(boss.x+r,boss.y);
        }
        const mark = s.hazards.find(h=>h.kind==='den');
        assert.ok(mark && !mark.retreat && mark.warmup>=.8);
        assert.equal(boss.progress,1);
        const {x,y} = mark;
        assert.ok(Math.hypot(x-s.x,y-s.y) < 1);
        if (!finish) {
            s.step(mark.warmup+.02);
            assert.equal(s.breaks,1);
            assert.equal(events.at(-1).reason,'strike');
            assert.equal(boss.progress,0);
            continue;
        }
        for (let i=1;i<=64;i++) {
            const angle = i*2*Math.PI/32;
            s.move(boss.x+r*Math.cos(angle),boss.y+r*Math.sin(angle));
            if (i===16) {
                assert.ok(s.hazards.includes(mark));
                assert.deepEqual([mark.x,mark.y],[x,y]);
            }
        }
        assert.ok(!s.hazards.includes(mark));
        assert.equal(boss.progress,3);
        assert.equal(s.breaks,0);
    }
});

test('boss bars survive release, cancellation and contact and reject loops during a leap', () => {
    for (const action of ['up','cancel','contact']) {
        const {sim:s, events} = game({level:80,width:1400,height:900});
        const boss = s.cats[0];
        for (let burst=0;burst<3;burst++) {
            circle(s,boss,{turns:boss.batch,radius:1.31*boss.size});
            assert.ok(boss.rest>0);
            const gold = boss.progress;
            circle(s,boss);
            assert.equal(boss.progress,gold);
            for (let i=0; i<300 && boss.rest; i++) s.step(1/120);
            assert.ok(!boss.rest && boss.opening>0);
        }
        assert.ok(boss.rush);
        assert.equal(events.filter(e => e.type === 'rush').length, 1);
        const banked = boss.progress;
        circle(s,boss,{radius:boss.size*2.2,hold:true});
        assert.ok(events.some(e=>e.type==='escape'));
        if (action === 'contact') s.move(boss.x,boss.y);
        else s[action]();
        assert.equal(boss.progress,banked);
        assert.ok(!s.laser.active);
        assert.equal(s.breaks, Number(action === 'contact'));
    }
});

test('a wide loop can still collect a bonus when the boss escapes', () => {
    const {sim:s, events} = game({level:80, width:1280, height:720});
    assert.ok(s.pickup && !s.cloud);
    surround(s);
    assert.equal(s.pickup, null);
    assert.equal(s.caught, 0);
    assert.equal(s.cats[0].progress, 0);
    assert.ok(events.some(e => e.type === 'escape'));
    assert.ok(events.some(e => e.type === 'power' || e.type === 'catnip'));
});

test('solo bosses reject perimeter tracing and accept a close loop', () => {
    for (const level of [5, 10, 15, 20]) {
        for (const [width, height] of [[375,812], [684,330], [1366,768]]) {
            const {sim,events} = game({width,height,level});
            const boss = sim.cats[0];
            surround(sim);
            assert.equal(boss.progress, 0);
            assert.equal(events[0].type, sim.cloud ? 'storm' : 'escape');
            circle(sim,boss,{hold:true});
            assert.equal(boss.progress, 1);
            sim.up();
            assert.equal(boss.progress, 0);
        }
    }
});

test('boss rallies move the target after three loops without dropping a held stroke', () => {
    for (const [width, height] of [[390,844], [684,330], [500,610], [1200,800]]) {
        for (const level of [5, 10, 15, 20]) {
            const {sim: s} = game({level, width, height});
            const c = s.cats[0];
            const {x,y}=c;
            circle(s, c, { turns: 3, duration: .36, hold:true });
            assert.ok(c.leap > 0 && c.progress === 3 && s.drawing);
            s.step(.36);
            assert.ok(Math.hypot(c.x-x,c.y-y) > c.size * .15);
            assert.ok(c.progress === 3 && s.drawing);
        }
    }
});

test('rotating the device cancels unfinished lines and keeps every target reachable', () => {
    const {sim: s} = game({level: 25});
    s.down(40, 200);
    s.move(140, 300);
    s.resize(844, 390, 60, 10);
    assert.equal(s.drawing, false);
    assert.equal(s.breaks, 0);
    assert.equal(s.trail.length, 0);
    for (let i = 0; i < 180; i++) {
        if (i === 90) s.resize(390, 844, 96, 48);
        s.step(.1);
        for (const c of s.cats) {
            const r = c.size * 1.55;
            assert.ok(c.x - r >= 0 && c.x + r <= s.width);
            assert.ok(c.y - r >= s.top && c.y + r <= s.height - s.bottom);
            assert.ok(Math.hypot(c.x - s.cloud.x, c.y - s.cloud.y) > r + s.cloud.r);
        }
    }
});

test('early storms stay centered and late storms drift along the long axis on play time', () => {
    for (const level of [4, 50, 52, 100]) {
        const {sim:s} = game({level});
        const start = {...s.cloud};
        s.step(3);
        assert.deepEqual(s.cloud, start, 'waiting to start moved the storm');
        s.down(5, 5);
        s.up();
        s.step(3);
        assert.equal(s.cloud.x, start.x);
        if (level <= 50) {
            assert.deepEqual(s.cloud, start);
            continue;
        }
        assert.ok(s.cloud.y > start.y + start.r);
        s.resize(844, 390, 60, 10);
        const center = s.width / 2, dy = s.cloud.y;
        const amplitude = s.cloud.x - center;
        assert.ok(amplitude > s.cloud.r, 'rotation reset the phase of the storm');
        assert.equal(dy, (s.height + s.top - s.bottom) / 2);
        for (const offset of [0, -amplitude, 0, amplitude]) {
            s.step(3);
            assert.ok(Math.abs(s.cloud.x - center - offset) < 1e-6);
            assert.equal(s.cloud.y, dy);
        }
    }
});

test('a moving storm leaves space to circle every cat even during an attack or resize', () => {
    const {sim:s} = game({level:95, width:568, height:320});
    const {x,y} = s.cloud;
    s.down(x,y);
    s.move(x+5,y+5);
    let windingUp = false;
    for (const [w,h,top,bottom] of [[568,320,84,24], [390,844,96,48], [480,580,70,30]]) {
        if (s.width !== w) s.resize(w,h,top,bottom);
        for (let i=0; i<=180; i++) {
            if (i) s.step(1/60);
            for (const c of s.cats) {
                if (c.attack) windingUp = true;
                const pad = c.size * 1.68 + 3 - 1e-6;
                assert.ok(c.x >= pad && c.x <= w-pad);
                assert.ok(c.y >= top+pad && c.y <= h-bottom-pad);
                const gap = Math.hypot(c.x-s.cloud.x, c.y-s.cloud.y) - s.cloud.r;
                assert.ok(gap >= 1.8*c.size-1e-6, c.id + ' lost its loop lane');
            }
            if (s.pickup) {
                assert.ok(Math.hypot(s.pickup.x-s.cloud.x,s.pickup.y-s.cloud.y) >= s.pickup.r+s.cloud.r);
            }
        }
    }
    assert.ok(windingUp);
});

const viewports = [[1400,900], [390,844], [568,320], [600,600], [320,320], [812,375]];

// Like the keyboard orbit, follow the moving cat at every input sample and
// release on capture. Fractional turns let a missed seam close on the next pass.
function track(s, cat, duration, direction = 1) {
    const radius = cat.size * 1.31;
    for (let burst=0; burst<8 && !cat.captured; burst++) {
        for (let i=0; i<300 && cat.rest; i++) s.step(1/120);
        s.down(cat.x + radius, cat.y);
        for (let i = 1; s.drawing && !cat.captured && !cat.rest && i <= (cat.type.loops+1)*32; i++) {
            s.step(duration / 32);
            const angle = direction * i * Math.PI / 16;
            s.move(cat.x + radius * Math.cos(angle), cat.y + radius * Math.sin(angle));
        }
        s.up();
        if (!cat.rest) break;
    }
}

test('desktop, touch, landscape and square fields clear all 100 stages and 10 endless waves under par', () => {
    for (const [width, height] of viewports) {
        for (let level = 1; level <= campaignLength + 10; level++) {
            const {sim: s} = game({width, height, level});
            const label = width + 'x' + height + ' stage ' + level;
            if (s.pickup) {
                for (const c of s.cats) {
                    assert.ok(Math.hypot(c.x - s.pickup.x, c.y - s.pickup.y) > c.size + s.pickup.r, label);
                }
            }
            // No state injection. Give each pass a finite number of attempts
            // to re-aim for leaps, attacks, missed catches and interrupted lines.
            for (let i = 0; !s.complete && i < 55; i++) {
                const cat = s.cats.find(c => !c.captured);
                if (level <= 20) {
                    if (cat.type.isBoss) track(s,cat,.6);
                    else circle(s, cat, { turns: cat.type.loops + 1, duration: .6, follow:true });
                } else {
                    if (s.pickup) s.takePickup();
                    track(s, cat, .4);
                }
                s.step(.15);
            }
            assert.equal(s.complete, true, label);
            assert.equal(s.caught, s.cats.length);
            assert.ok(s.elapsed <= s.par, label);
        }
    }
});

test('every stage can earn three stars with continuous turns, boss openings and no injected state', () => {
    for (const [width,height] of viewports) {
        for (let level = 1; level <= campaignLength; level++) {
            // First try catching Snowpaw before it flees. For a pack of
            // resistant cats, catch one early and save the rest for the
            // second power-up by catching ordinary cats in between.
            const routes = [[.4,1], [.36,1], [.3,1], [.3,-1]];
            const clear = [false,true].some(split => routes.some(([duration,direction]) => {
                const {sim:s} = game({level,width,height});
                const order = s.cats.slice();
                if (split) {
                    order.sort((a,b) => Number(a.resistant) - Number(b.resistant));
                    const first = order.findIndex(cat => cat.resistant);
                    if (first < 0) return false;
                    order.unshift(...order.splice(first,1));
                } else {
                    order.sort((a,b) => Number(b.type.attackKind === 'flee') - Number(a.type.attackKind === 'flee'));
                }
                for (const cat of order) {
                    if (s.pickup) s.takePickup();
                    track(s, cat, duration, direction);
                    if (!cat.captured || s.breaks) return false;
                    s.step(direction === 1 ? .15 : .3);
                }
                return s.stars === 3;
            }));
            assert.ok(clear, width + 'x' + height + ' level ' + level);
        }
    }
});

test('Snowpaw retreats from the same close lure that Shadow jumps toward', () => {
    for (const [index,direction] of [[0,1],[1,-1]]) {
        const {sim:s} = game({level:2,width:1400,height:900});
        const cat = s.cats[index], start = cat.x;
        s.down(cat.x+1.35*cat.size,cat.y);
        s.step(.25);
        assert.ok((cat.x-start)*direction > cat.size*.12);
        assert.ok(cat.vx*direction > 0);
    }
});

test('identical cats keep their own turns, counters, captures and hazards', () => {
    const {sim:s,events} = game({level:43,width:1400,height:900});
    assert.deepEqual(s.cats.map(c=>c.id),['bengal','bengal','bengal','bengal']);
    const [a,b] = s.cats;
    circle(s,a,{radius:a.size*1.32,hold:true});
    assert.ok(a.attack?.counter);
    assert.ok(s.cats.slice(1).every(c=>!c.attack && !c.progress));
    s.up();
    circle(s,b,{radius:b.size*1.32,hold:true});
    assert.ok(a.attack && !b.attack,'no stacked sweep with the same cue');
    assert.equal(a.progress,0);
    assert.equal(b.progress,1);
    s.up();
    circle(s,b,{turns:3,radius:b.size*1.32});
    assert.equal(s.caught,1);
    assert.ok(!a.captured && b.captured && a.attack);
    assert.equal(events.find(e=>e.type==='capture').cat,b);
    s.step(.81);
    assert.ok(s.hazards.length && s.hazards.every(h=>h.cat===a));
});

test('specialist swipes show their exact lanes before firing', () => {
    for (const [level,id,count] of [[6,'persian',3],[6,'siamese',2],[13,'russianblue',2]]) {
        const {sim:s,events} = game({level,width:1500,height:950});
        s.down(0,0);
        s.up();
        s.step(1.65);
        const cat = s.cats.find(c=>c.id===id);
        const x = cat.x + 1.22*cat.size;
        s.down(x,cat.y-4);
        s.move(x,cat.y);
        s.step(.02);
        const notice = cat.attack;
        assert.equal(notice?.rays.length,count,id);
        const lanes = notice.rays.slice();
        s.up();
        s.step(notice.duration);
        assert.deepEqual(events.find(e=>e.type==='strike').attack.rays,lanes);
    }
});

test('pack warnings stay staggered and a power-up ends overlapping attacks', () => {
    let warnings = 0, overlap = false, silenced = false;
    for (let level=61;level<=100;level++) {
        let previous = -Infinity;
        const s = create({level,width:960,height:720,onEvent(e) {
            if (e.type !== 'warn') return;
            warnings++;
            assert.ok(s.elapsed-previous >= .5-1e-8);
            previous=s.elapsed;
            const owners = s.cats.filter(c=>c.attack);
            assert.ok(owners.length<=2);
            assert.equal(new Set(owners.map(c=>c.id)).size,owners.length);
            if(owners.length===2) overlap=true;
        }});
        for (let i=0;i<380;i++) {
            if (!s.drawing) s.down(480,270);
            s.move(480+125*Math.cos(i*.04),360+100*Math.sin(i*.04));
            s.step(.05);
            if (s.cats.filter(c=>c.attack).length === 2 && ['catnip','bell'].includes(s.pickup?.kind)) {
                s.up();
                s.takePickup();
                silenced = true;
                assert.ok(s.cats.every(c=>!c.attack) && !s.hazards.length);
            }
        }
    }
    assert.ok(warnings > 15 && overlap && silenced);
});
