const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const { create } = require('../src/simulation.js');

const window = {};
vm.runInNewContext(readFileSync(join(__dirname, '../src/stride.js'), 'utf8'), { window });
const { advance, skeleton } = window.DizzyStride;
const legs = [[true, true], [true, false], [false, true], [false, false]];

test('banking a bar shakes off dizzy eyes and frees all four paws for the escape', () => {
    const {types} = require('../src/simulation.js');
    const bosses = Object.values(types).filter(t=>t.isBoss);
    assert.equal(bosses.length,7);
    for (const type of bosses) for (const reduced of [true,false]) {
        const cat = {type,id:type.id,resistant:type.resistant,x:100,y:100,size:58,
            dizzy:.52,vx:370,vy:50,leap:.5,rest:.8,progress:3,pounce:0};
        const pose = {strikeAge:.03,strikeKind:'pounce'};
        const laser = {active:true,x:95,y:108};
        const update = () => advance(pose,cat,0,1/60,laser,reduced,true);
        update();
        assert.equal(pose.escaping,true);
        assert.equal(pose.dizzy,false);
        assert.equal(pose.ready,0);
        assert.equal(pose.reach,false);
        assert.equal(pose.pawLift,0);
        assert.equal(cat.dizzy,.52,'the renderer leaves gameplay timers alone');
        cat.leap = 0;
        update();
        assert.equal(pose.dizzy,false,'no stars during the landing');
        cat.rest = 0;
        update();
        assert.equal(pose.escaping,false);
        assert.equal(pose.dizzy,true,'the next unguarded loop can make the boss dizzy');
    }
});

test('a resistant cat braces and swipes through a loop while a quiet cat gets dizzy', () => {
    const s = create({ width: 390, height: 844, level: 8 });
    const cat = s.cats.find(c => c.resistant);
    cat.attack = {age: .3, duration: .7};
    cat.dizzy = .12;
    for (const reduced of [false, true]) {
        const pose = {};
        advance(pose, cat, 0, .01, s.laser, reduced);
        assert.equal(pose.ready, 1);
        assert.equal(pose.dizzy, false);
        const ready = skeleton(pose, 0);
        assert.ok(ready.leg(true,true)[5] < ready.leg(true,false)[5] - 35);
        pose.swipe = 1;
        const strike = skeleton(pose, .2);
        const [x,y] = strike.leg(true,true).slice(4);
        assert.ok(x > 100 && y < -18);
        assert.equal(strike.leg(false,true)[5], ready.leg(false,true)[5]);
        advance(pose, cat, 0, .01, s.laser, reduced, true);
        assert.equal(pose.ready, 0);
        assert.equal(pose.dizzy, true);
    }
});

test('a swipe follows the locked aim through release and relaxes on cancellation', () => {
    const s = create({width:960,height:540,level:6});
    const cat = s.cats.find(c=>c.id==='persian');
    for (const dy of [-.8,.8]) {
        const pose = {};
        const aim = cat.attack = {kind:'swipe',duration:1,age:.4,dx:.6,dy};
        const paw = (reduced=false) => {
            advance(pose,cat,0,1/60,s.laser,reduced);
            return skeleton(pose,0).leg(true,true).slice(4);
        };
        const curled = paw();
        assert.ok(pose.focus && pose.thrust===0);
        aim.age = 1;
        const [x,y] = paw();
        assert.ok(x>curled[0] && (y-curled[1])*dy>0);
        cat.attack = null;
        Object.assign(pose,{strikeAge:0,strikeKind:aim.kind,strikeAim:aim});
        const [afterX,afterY] = paw();
        assert.ok(Math.hypot(x-afterX,y-afterY)<3,'paw should stay on the brush at release');
        pose.strikeAge = .4;
        paw();
        assert.equal(pose.focus,0);
        cat.attack = aim;
        const quiet = paw(true);
        aim.age = .05;
        assert.deepEqual(paw(true),quiet,'reduced motion keeps a steady warning');
        cat.attack = null;
        paw();
        assert.equal(pose.focus,0);
    }
});

test('planted paws stay on the same spot while the body walks, trots or gallops past', () => {
    const s = create({ width: 1280, height: 720 });
    const cat = s.cats[1];
    for (const artScale of [1,1.135]) for (const speed of [.3, 1, 2.4, 5.4, 8.5]) {
        cat.vx = speed * cat.size * artScale;
        const pose = {speed,artScale};
        advance(pose, cat, 0, 0, s.laser, false);
        for (const [front, near] of legs) {
            // Find the lowest part of the stride without assuming a specific
            // landing order. At ground contact world-space drift must be small.
            const frames = 240;
            let lowest = -Infinity, plant;
            for (let i = 0; i < frames; i++) {
                // Look either side to exclude the instant just before liftoff.
                let y = Infinity;
                for (const offset of [-.04, .04]) {
                    pose.phase = (i / frames + 1 + offset) % 1;
                    y = Math.min(y, skeleton(pose, 0).leg(front, near)[5]);
                }
                if (y > lowest) { lowest = y; plant = i; }
            }
            pose.phase = plant / frames;
            const [x, y] = skeleton(pose, 0).leg(front, near).slice(4);
            const dt = 1/120;
            advance(pose, cat, 0, dt, s.laser, false);
            const [nextX, nextY] = skeleton(pose, dt).leg(front, near).slice(4);
            assert.ok(Math.abs(nextY - y) < 1);
            assert.ok(Math.abs(nextX - x + speed * dt * 100) < .1, 'sliding paw at speed ' + speed);
        }
    }
});

test('the opening chase extends, gathers, pounces and comes to rest at different refresh rates', () => {
    for (const hz of [30, 60, 144]) {
        const s = create({ width: 1920, height: 900 });
        const cat = s.cats[1];
        s.down(cat.x > s.width / 2 ? 160 : s.width - 160, cat.y);
        const pose = {};
        let gathered = false, extended = false, jumped = false;
        for (let frame = 0; frame < 6 * hz; frame++) {
            s.step(1/hz);
            advance(pose, cat, 1, 1/hz, s.laser, false);
            const body = skeleton(pose, frame/hz);
            const spread = body.leg(true,true)[4] - body.leg(false,true)[4];
            if (pose.run > .95 && !pose.pounce) {
                gathered ||= spread < 20 && body.narrow > 1.6;
                extended ||= spread > 165 && body.narrow < .4;
            }
            if (cat.pounce > .95) {
                jumped = true;
                assert.ok(legs.every(pair => body.leg(...pair)[5] < 50));
            }
        }
        assert.ok(gathered && extended && jumped);
        assert.equal(pose.walk, 0);
        assert.equal(pose.pounce, 0);
    }
});

test('vertical chases project the paws in the direction of travel and reduced motion stops the cycle', () => {
    const s = create({ width: 390, height: 844 });
    const cat = s.cats[0];
    const pose = {};
    function extend(dx, dy) {
        cat.vx = dx * cat.size;
        cat.vy = dy * cat.size;
        for (let i = 0; i < 60; i++) advance(pose, cat, 0, 1/60, s.laser, false);
        pose.phase = 0;
        return skeleton(pose, 0).leg(true,true).slice(4);
    }
    const [across] = extend(6,0);
    const [up, high] = extend(0,-6);
    const [down, low] = extend(0,6);
    assert.ok(Math.max(up, down) < across - 15 && low > high + 20);
    cat.pounce = 1;
    advance(pose, cat, 0, 1/60, s.laser, true);
    assert.equal(pose.phase, 0);
    assert.equal(pose.walk, 0);
    assert.equal(pose.vertical, 0);
    assert.equal(pose.pounce, 0);
});
