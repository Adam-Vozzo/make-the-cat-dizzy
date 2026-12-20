const {test} = require('node:test');
const assert = require('node:assert/strict');
const {create, campaignLength} = require('../src/simulation.js');

const portrait = {width:390, height:844, top:65, bottom:80};
const compact = {width:320, height:568, top:60, bottom:73};
const landscape = {width:640, height:320, top:54, bottom:41};
const gap = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

function checkRoom(s,radius) {
    for (const c of s.cats) {
        const pad = c.size*1.68 + 3 - 1e-6;
        assert.ok(Math.min(c.x,s.width-c.x,c.y-s.top,s.height-s.bottom-c.y) >= pad);
        if (s.cloud) assert.ok(gap(c,s.cloud) >= c.size*1.8+s.cloud.r-1e-6);
        for (const other of s.cats) {
            // Compare actors by identity. Two kittens can be the same breed.
            if (other === c) continue;
            assert.ok(gap(c,other) >= c.size*radius+other.size*.62,
                'level ' + s.level + ' has no room to loop ' + c.id + ' beside ' + other.id);
        }
    }
}

test('phone cats and pickup targets are large and every starting orbit has room', () => {
    const first = create({...portrait,level:1});
    assert.ok(first.cats.every(c => c.size >= 50));
    const pack = create({...portrait,level:92});
    assert.ok(pack.cats.every(c => c.size >= 34));
    for (const view of [portrait,compact,landscape]) {
        for (let level=1; level<=campaignLength; level++) {
            const s = create({...view,level});
            checkRoom(s,1.68);
            if (!s.pickup) continue;
            assert.ok(s.pickup.r >= 22);
            for (const c of s.cats) assert.ok(gap(s.pickup,c) > c.size+s.pickup.r);
        }
    }
});

test('crowding a moving storm against the short wall preserves a phone assist orbit', () => {
    for (let level=51; level<=campaignLength; level++) {
        const s = create({...compact,level});
        if (!s.cloud || s.cats.length < 5) continue;
        for (const [x,y] of [[s.width/2,s.height/2], [30,s.height-45], [s.width-30,s.top+5]]) {
            s.down(x,y);
            for (let i=0; i<60; i++) {
                s.step(.05);
                checkRoom(s,1.32);
            }
            s.up();
        }
    }
});

// Match the hold button's angular speed and two input samples per 60 Hz
// frame. The cat can move, attack or cut the stroke between frames.
function hold(s,c) {
    const radius = c.size * (s.level <= 20 && c.type.isBoss ? 1.5 : 1.32);
    const speed = 10 + Math.min(4,Math.max(0,s.level-20)/20);
    let angle = 0;
    for (let i=0; i<1200 && !c.captured; i++) {
        if (c.rest) { s.step(1/60); continue; }
        if (!s.drawing) {
            angle = 0;
            s.down(c.x+radius,c.y);
        }
        for (let j=0; j<2 && s.drawing && !c.captured; j++) {
            angle += speed/120;
            s.move(c.x+radius*Math.cos(angle),c.y+radius*Math.sin(angle));
        }
        if (c.rest) s.up();
        s.step(1/60);
        if (!s.drawing && !c.rest) break;
    }
    s.up();
}

test('phone assist can complete all campaign levels through real strokes and pickups', () => {
    for (const view of [compact,portrait,landscape]) {
        for (let level=1; level<=campaignLength; level++) {
            const s = create({...view,level});
            for (let attempt=0; !s.complete && attempt<40; attempt++) {
                if (s.pickup) {
                    s.down(s.pickup.x,s.pickup.y);
                    s.up();
                }
                hold(s,s.cats.find(c => !c.captured));
                s.step(.12);
            }
            assert.ok(s.complete && s.elapsed <= s.par, view.width + 'px level ' + level);
        }
    }
});
