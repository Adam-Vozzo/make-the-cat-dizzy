// Run the shipped classic scripts directly from disk. No development server
// or test-only controls are needed in the game.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright');
const engine = process.env.GAME_BROWSER || 'chromium';
const needsCDP = {skip: engine !== 'chromium' && 'uses Chrome DevTools Protocol'};

const url = pathToFileURL(join(__dirname, '..', process.env.GAME_DIR || '', 'index.html')).href;
let browser;
before(async () => {
    try {
        browser = await playwright[engine].launch();
    } catch (error) {
        if (engine !== 'chromium' || !/executable doesn't exist/i.test(error.message)) throw error;
        browser = await playwright.chromium.launch({ channel: 'chrome' });
    }
});
after(async () => browser?.close());

const action = (page, name) => page.locator(`[data-action="${name}"]:visible`);
const click = (page, name) => action(page, name).click();
const ready = page => page.waitForSelector('#start-btn:enabled');
const resultAction = page => page.locator('#panel.results[open] .primary:is([data-action=open-chest],[data-action=next])');
const prize = page => page.locator('#panel.treasure[open] .prize[data-trail]');
const chestSave = page => page.evaluate(() => JSON.parse(localStorage.getItem('mtcd_chests')));
const state = page => page.evaluate(() => {
    const s = window.run;
    return {
        level: s.level, dailyKey: s.dailyKey, score: s.score, caught: s.caught,
        complete: s.complete, started: s.started, elapsed: s.elapsed,
        holding: s.drawing || s.cats.some(c=>c.rest), drawing: s.drawing, stroke: s.trail.length, roster: s.cats.map(c => c.id),
    };
});

async function open(t, { mobile = false, hasTouch = mobile, save = {}, firstTime = false, reducedMotion = 'no-preference' } = {}) {
    const context = await browser.newContext({
        viewport: mobile ? { width: 360, height: 740 } : { width: 1280, height: 800 },
        hasTouch, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1,
        reducedMotion,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });
    t.after(async () => {
        await context.close();
        assert.deepEqual(errors, [], 'uncaught browser exceptions or console errors');
    });

    if (save && !firstTime) save = {mtcd_lesson:'1',...save};
    await page.addInitScript(seed => {
        if (seed === null) {
            Object.defineProperty(window, 'localStorage', {
                get() { throw new DOMException('Storage unavailable', 'SecurityError'); },
            });
        } else {
            for (const [key, value] of Object.entries(seed)) {
                if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
            }
        }
        // Retain the real simulation solely for reading targets and checking
        // outcomes. The tests interact exclusively through the UI and input.
        let sim;
        Object.defineProperty(window, 'DizzySim', {
            set(api) {
                const create = api.create;
                sim = { ...api, create: opts => (window.run = create(opts)) };
            },
            get() { return sim; },
        });
    }, save);
    await page.goto(url);
    await ready(page);
    return page;
}

async function trace(page, touch, { turns = 1, hold = false } = {}) {
    const { x, y, r } = await page.evaluate(() => {
        const cat = window.run.cats.find(c => !c.captured);
        const rect = document.getElementById('game').getBoundingClientRect();
        return { x: rect.x + cat.x, y: rect.y + cat.y, r: cat.size * 1.55 };
    });
    const steps = 15;
    for (let i = 0; i <= steps * turns; i++) {
        const theta = i * 2 * Math.PI / steps;
        const point = { x: x + r * Math.cos(theta), y: y + r * Math.sin(theta) };
        if (touch) {
            await touch.send('Input.dispatchTouchEvent', {
                type: i ? 'touchMove' : 'touchStart', touchPoints: [point],
            });
        } else {
            await page.mouse.move(point.x, point.y);
            if (!i) await page.mouse.down();
        }
    }
    if (hold) return;
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.mouse.up();
}

async function beatFirstLevel(page, touch) {
    assert.equal((await state(page)).level, 1);
    await trace(page, touch);
    assert.equal((await state(page)).caught, 1);
    await trace(page, touch, { turns: 2 });
    const result = await state(page);
    assert.equal(result.complete, true);
    assert.equal(result.caught, 2);
    assert.ok(result.score > 0);
    await resultAction(page).waitFor();
    return result;
}

async function continueCampaign(page) {
    if (await resultAction(page).getAttribute('data-action') === 'open-chest') {
        await click(page, 'open-chest');
        await prize(page).waitFor();
    }
    await click(page, 'next');
}

// Sample the pixels delivered to the player. A local file can draw its
// neighboring assets even when the browser disallows direct canvas readback.
async function sampleField(page, clip) {
    const frame = await page.screenshot({ clip });
    return page.evaluate(async png => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + png;
        await image.decode();
        const canvas = document.createElement('canvas');
        const { width, height } = image;
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, width, height).data;
        let gold = 0, ivory = 0, amber = 0;
        // Track the width of the bottom part of the ginger cat against the
        // blue sky. Align to the first solid row so bobbing alone won't pass.
        let floor = -1, left = width, right = -1;
        for (let y = height - 1; y >= 0; y--) {
            const row = [];
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
                if (r > 220 && g > 140 && b < 155) gold++;
                // Distinguish the orange dash from the pink ground warning
                // and the ivory paw that remain after the boss leaves.
                if (r > 195 && g > 130 && g > b + 35 && r > b + 45) amber++;
                if (r > 230 && g > 205 && b > 145 &&
                    Math.abs(x + .5 - width/2) < 4 && Math.abs(y + .5 - height/2) < 4) ivory++;
                if (r > 120 && r > b + 15) row.push(x);
            }
            if (row.length < 4) continue;
            if (floor < 0) floor = y;
            if (floor - y < height * .2) {
                left = Math.min(left, row[0]);
                right = Math.max(right, row.at(-1));
            }
        }
        // The cream starter has a bright, filled center and a round honey rim.
        // Include samples around the whole rim to exclude thin line segments.
        const round = Array.from({length:24}, (_,i) => {
            const angle = i * Math.PI / 12;
            const x = Math.floor(width/2 + 8 * Math.cos(angle));
            const y = Math.floor(height/2 + 8 * Math.sin(angle));
            const offset = (y * width + x) * 4;
            return pixels[offset] > 220 && pixels[offset+1] > 140;
        }).filter(Boolean).length;
        const glow = ivory >= 48 && gold >= 36 && round >= 22;
        return { glow, amber, spread: Math.max(0, right - left) };
    }, frame.toString('base64'));
}

test('only a held press lights the cream and honey light and draws the cats toward it', async t => {
    const page = await open(t, { save: { mtcd_muted: '1' } });
    await page.clock.install({ time: new Date('2026-12-20T12:00:00Z') });
    await click(page, 'play');
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    const cats = () => page.evaluate(() => window.run.cats);
    const initial = await cats();
    const tabby = initial.findIndex(c => c.id === 'ginger');
    const y = Math.round(initial[tabby].y);
    const pointer = { x: 64, y: y - 16, width: 32, height: 32 };
    await page.mouse.move(80, y);
    await page.clock.runFor(350);
    assert.equal((await sampleField(page, pointer)).glow, false);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    assert.ok((await cats()).every((c,i) => !c.chasing && c.x === initial[i].x && c.y === initial[i].y));
    const before = await state(page);
    assert.equal(before.started, false);
    assert.equal(before.elapsed, 0);
    assert.equal(before.stroke, 0);

    await page.mouse.down();
    await page.clock.runFor(32);
    assert.ok((await sampleField(page, pointer)).glow, 'the first press must show the light immediately');
    // Compare the same patch before either cat runs into the sample.
    await page.mouse.up();
    await page.clock.runFor(32);
    assert.equal((await sampleField(page, pointer)).glow, false, 'release must erase the visible light');
    await page.mouse.down();
    await page.clock.runFor(160);
    assert.ok((await sampleField(page, pointer)).glow, 'the held light needs a gold rim and an ivory center');

    const widths = [];
    for (let i = 0; i < 10; i++) {
        await page.clock.runFor(80);
        const cat = (await cats())[tabby];
        const paws = await sampleField(page, {
            x: Math.round(cat.x - 1.3 * cat.size), y: Math.round(cat.y + .1 * cat.size),
            width: Math.round(cat.size * 2.6), height: Math.round(cat.size * .88),
        });
        if (paws.spread) widths.push(paws.spread);
    }
    const left = await cats();
    assert.ok(left.every((c, i) => c.x < initial[i].x - c.size && c.facing === -1));
    assert.ok(widths.length >= 6, 'the tabby must be visible throughout the run');
    assert.ok(Math.max(...widths) - Math.min(...widths) > initial[tabby].size * .32,
        'the paws should gather and extend independently of the body');

    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    await page.mouse.move(1190, y);
    await page.clock.runFor(64);
    const right = { ...pointer, x: 1174 };
    assert.equal((await sampleField(page, right)).glow, false, 'hover cannot relight the dot');
    assert.ok((await cats()).every(c => !c.chasing));
    const s = await state(page);
    assert.ok(s.started && s.elapsed > 0);
    assert.equal(s.drawing, false);
    assert.equal(s.stroke, 0);
    assert.equal(s.score, 0);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);

    await page.mouse.down();
    await page.clock.runFor(650);
    assert.ok((await cats()).every((c, i) => c.x > left[i].x + c.size && c.facing === 1));
    await page.mouse.move(1140, y);
    await page.clock.runFor(48);
    assert.ok((await sampleField(page, { ...pointer, x: 1124 })).glow, 'the light must follow the pointer');
    assert.equal((await sampleField(page, right)).glow, false, 'the stroke start must not retain a second light');
    // Captured release over the toolbar also clears the star and stroke.
    const pause = await action(page, 'pause').boundingBox();
    await page.mouse.move(pause.x + pause.width / 2, pause.y + pause.height / 2);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    assert.equal((await state(page)).drawing, false);
    await page.clock.resume();
});

test('lifting or cutting a partial catch resets its dots and keeps completed catches', async t => {
    const page = await open(t, { save: { mtcd_muted: '1' } });
    await page.clock.install({ time: new Date('2026-12-20T12:00:00Z') });
    await click(page, 'play');
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    await trace(page);
    const tabby = () => page.evaluate(() => window.run.cats.find(c => c.id === 'ginger'));
    for (const cut of [false,true]) {
        await trace(page, null, { hold: true });
        const cat = await tabby();
        assert.equal(cat.progress, 1);
        assert.equal(cat.captured, false);
        if (cut) {
            await page.mouse.move(cat.x, cat.y);
            assert.equal(await page.evaluate(() => window.run.breaks), 1);
            assert.equal((await tabby()).progress, 0, 'contact must reset the dots before release');
        }
        await page.mouse.up();
        assert.equal((await tabby()).progress, 0);
        assert.equal((await state(page)).caught, 1);
        assert.equal(await page.evaluate(() => window.run.laser.active), false);
    }
    await trace(page, null, { turns: 2 });
    assert.equal((await state(page)).complete, true);
    await page.clock.resume();
});

test('a cat chasing the star through an earlier segment cuts the line until the next press', async t => {
    const page = await open(t, { save: { mtcd_muted: '1' } });
    await page.clock.install({ time: new Date('2026-12-20T12:00:00Z') });
    await click(page, 'play');
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    const { x, y, size: r } = await page.evaluate(() => window.run.cats[0]);
    // Draw a vertical barrier to the left of the kitten and hold the star
    // well beyond it. No stroke segment starts in contact with a cat.
    await page.mouse.move(x - 2*r, y - 2*r);
    await page.mouse.down();
    await page.mouse.move(x - 2*r, y + 2*r);
    await page.mouse.move(x - 4*r, y);
    assert.equal((await state(page)).stroke, 3);
    await page.clock.runFor(500);
    const broken = await state(page);
    assert.equal(broken.drawing, false);
    assert.equal(broken.stroke, 0);
    assert.equal(broken.score, 0);
    assert.equal(broken.caught, 0);
    await page.mouse.move(x - 3*r, y - 2*r);
    assert.equal((await state(page)).stroke, 0);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.run.breaks), 1);
    await trace(page);
    assert.equal((await state(page)).caught, 1);
    await page.clock.resume();
});

test('a cut preserves each painted trail on both sides of a gap, then fades completely', async t => {
    const page = await open(t);
    const checks = await page.evaluate(() => {
        // Isolate the ink layer. A straight two-sample swipe also exercises
        // cuts far from a sampled point, including the reduced motion cue.
        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 110;
        const ctx = canvas.getContext('2d', {willReadFrequently:true});
        const painter = DizzyRenderer.create(canvas);
        const sim = {width:360,height:110,cats:[],hazards:[],laser:{active:false},
            trail:[{x:15,y:55},{x:345,y:55}]};
        const pixel = x => ctx.getImageData(x,55,1,1).data;
        return DizzyRenderer.trails.map(({id},i) => {
            painter.reset();
            const options = {trail:id,reducedMotion:i%2===1};
            sim.drawing = true;
            painter.draw(sim,.06,options);
            const before = [65,285].map(pixel);
            painter.event({type:'break',x:180,y:55,trail:sim.trail});
            sim.drawing = false;
            painter.draw(sim,.17,options);
            const same = [65,285].every((x,j) => {
                const after = pixel(x);
                return after[3] > 90 && after.slice(0,3).every((n,k) => Math.abs(n-before[j][k]) < 7);
            });
            const gap = pixel(180)[3] === 0;
            painter.draw(sim,.33,options);
            const gone = !ctx.getImageData(0,0,360,110).data.some(Boolean);
            return {id,same,gap,gone};
        });
    });
    assert.equal(checks.length,100);
    assert.equal(new Set(checks.map(c => c.id)).size,100);
    for (const {id,same,gap,gone} of checks) {
        assert.ok(same,id+' changed ink');
        assert.ok(gap,id+' missing gap');
        assert.ok(gone,id+' stale cut');
    }
});

test('Persian changes expression and draws out three warning lanes before striking', async t => {
    const page = await open(t);
    const rays = await page.evaluate(async () => {
        await DizzyArt.ready;
        const field = document.createElement('canvas');
        field.width = 1500;
        field.height = 950;
        const painter = DizzyRenderer.create(field);
        const sim = DizzySim.create({level:6,width:field.width,height:field.height,
            onEvent:e => { if (e.type==='strike') painter.event(e); }});
        sim.down(0,0);
        sim.up();
        sim.step(1.65);
        const cat = sim.cats.find(c => c.id==='persian');
        const x = cat.x+1.22*cat.size;
        sim.down(x,cat.y-4);
        sim.move(x,cat.y);
        sim.step(.05);
        sim.up();
        const {rays,r,duration} = cat.attack;
        const left = Math.round(cat.x)-140, top = Math.round(cat.y)-160;
        // Composite fixed-age frames for one screenshot. File URLs can
        // paint the local cat atlas but cannot always read it back.
        const sheet = document.createElement('canvas');
        sheet.width = 1240;
        sheet.height = 640;
        sheet.style.cssText = 'position:fixed;inset:0;z-index:999;background:black';
        const c = sheet.getContext('2d');
        // Keep the actual wind-up, three announced lanes and release event.
        // Hide other cats and props in this snapshot of the playing field.
        const frame = (step,col,row) => {
            sim.step(step);
            painter.draw({...sim,cats:[cat],pickup:null,cloud:null},step);
            c.drawImage(field,left,top,480,320,col*480,row*320,480,320);
        };
        frame(0,0,0);              // 42 ms into the warning
        frame(duration-.12,1,0);  // 83 ms before contact
        // Same pose and time, changing only the facial expression.
        const pose = {};
        DizzyStride.advance(pose,cat,0,.05,sim.laser,false);
        DizzyArt.drawCat(c,cat.id,1100,160,200,{...pose,focus:0});
        DizzyArt.drawCat(c,cat.id,1100,480,200,pose);
        frame(.1,0,1);            // just after contact
        frame(.5,1,1);            // after the claw marks fade
        document.body.append(sheet);
        return rays.map(a => [Math.round(140+.9*r*Math.cos(a)),Math.round(160+.9*r*Math.sin(a))]);
    });
    const shot = await page.screenshot({clip:{x:0,y:0,width:1240,height:640}});
    const {data,info} = await require('sharp')(shot).greyscale().raw().toBuffer({resolveWithObject:true});
    const pixel = (x,y) => data[y*info.width+x];
    function different(x,y,w,h,dx,dy) {
        let count = 0;
        for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
            const reference = dx===undefined ? pixel(0,0) : pixel(i+dx,j+dy);
            if (Math.abs(pixel(i,j)-reference)>15) count++;
        }
        return count;
    }
    assert.ok(different(1050,40,160,150,0,320)>150,'Persian changes its expression during the warning');
    assert.equal(rays.length,3);
    for (const [x,y] of rays) {
        // Sample the outer tenth of each lane against the empty backdrop.
        const ink = (col,row) => different(x-12+col*480,y-12+row*320,24,24);
        assert.equal(ink(0,0),0,'a new warning should grow from the paw');
        assert.ok(ink(1,0)>100,'the warning should reach the announced tip before contact');
        assert.ok(ink(0,1)>100,'the scratch should reach the same lane');
        assert.ok(different(x-12+480,y-12,24,24,-480,320)>100,'the scratch should replace the warning');
        assert.equal(ink(1,1),0,'no lingering scratch');
    }
});

test('holding a touch attracts cats, dragging redirects them and lifting clears the star', needsCDP, async t => {
    const page = await open(t, { mobile: true, save: { mtcd_muted: '1' } });
    const touch = await page.context().newCDPSession(page);
    await click(page, 'play');
    const start = await page.evaluate(() => window.run.cats[0].y);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 285, y: 580 }] });
    await page.waitForFunction(y => window.run.cats[0].y > y + 50, start);
    assert.equal(await page.evaluate(() => window.run.laser.active), true);
    // Steer around the cats via the bottom edge. Cutting straight across
    // the field can legitimately break the line before the kitten turns.
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 55, y: 665 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 55, y: 235 }] });
    await page.waitForFunction(() => window.run.cats[0].vx < -20 && window.run.cats[0].vy < -20);
    assert.ok((await state(page)).drawing);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    assert.equal((await state(page)).stroke, 0);
    assert.equal((await state(page)).caught, 0);
});

test('mouse play, results, reload, continue and replay preserve the best level', async t => {
    const page = await open(t);
    await click(page, 'play');
    const run = await beatFirstLevel(page);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mtcd_levels')));
    assert.equal(saved[1].score, run.score);
    assert.ok(saved[1].stars >= 2);
    const card = page.locator('#panel.results > .sheet');
    const points = await card.locator('.points').innerText();
    assert.equal(points.replace(/\s+/g, ' '), `${run.score.toLocaleString('en-US')} points Personal best`);
    assert.match(await card.locator('.awards').innerText(), /First Catch/);
    assert.ok(await card.locator('.awards strong').first().evaluate(el =>
        parseFloat(getComputedStyle(el).fontSize) >= 18), 'prominent achievement name');
    assert.doesNotMatch(await card.innerText(), /\bcombo\b|\bperfect loops?\b|\b\d+ perfect\b/i);
    assert.deepEqual(await card.locator('.captures [data-portrait]').evaluateAll(
        faces => faces.map(face => face.dataset.portrait)), run.roster);
    assert.equal(await resultAction(page).getAttribute('data-action'), saved[1].stars === 3 ? 'open-chest' : 'next');
    const beats = await card.locator('.rating i.earned, .awards li, .chest-meter, .chest-meter .added, .ready .coffer, [data-action=open-chest]')
        .evaluateAll(nodes => nodes.map(node => parseFloat(node.style.animationDelay)));
    assert.ok(beats.every((beat,i) => beat > (i ? beats[i-1] : 0)),
        'rating stars, achievements and the chest animate in that order');
    const nav = page.locator('#panel.results > .sheet + .result-actions');
    assert.deepEqual(await nav.locator('button').evaluateAll(
        buttons => buttons.map(b => [b.dataset.action, b.innerText.trim()])),
        [['home', 'Home'], ['retry', 'Reset'], ['levels', 'Map']]);
    assert.ok(await nav.evaluate(el => el.getBoundingClientRect().top >= el.previousElementSibling.getBoundingClientRect().bottom));
    await click(page, 'settings');
    await page.locator('#panel.settings').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await card.locator('.points').innerText(), points);
    assert.equal(await card.locator('.win-medal, .win-fill').count(),0,'settings does not replay the rewards');
    await continueCampaign(page);
    assert.equal((await state(page)).level, 2);
    assert.equal(await page.evaluate(() => localStorage.getItem('mtcd_trail')), null,
        'continuing without Equip now keeps the starter');
    await page.mouse.move(120, 400);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    await page.reload();
    await ready(page);
    await click(page, 'play');
    assert.equal((await state(page)).level, 2);
    await click(page, 'pause');
    await click(page, 'home');
    await click(page, 'levels');
    await page.locator('#panel [data-action="level"][data-level="1"]').click();
    assert.equal((await state(page)).level, 1);
    assert.equal(await page.evaluate(() => localStorage.getItem('mtcd_max_level')), '1');
});

test('a daily played across UTC midnight keeps its preview, score date and campaign separate', async t => {
    const page = await open(t, { save: { mtcd_max_level: '4', mtcd_muted: '1' } });
    await page.clock.install({ time: new Date('2026-12-20T23:58:15Z') });
    await click(page, 'daily');
    const preview = await page.locator('#panel [data-portrait]').evaluateAll(nodes =>
        nodes.map(node => node.dataset.portrait));
    assert.equal(preview.length, 5);
    await click(page, 'daily-play');
    const daily = await state(page);
    assert.equal(daily.dailyKey, '2026-12-20');
    assert.deepEqual(daily.roster, preview);
    await click(page, 'pause');
    await click(page, 'retry');
    assert.deepEqual(await state(page), daily);
    // A real keyboard playthrough with a virtual clock for reproducible timing.
    await page.clock.pauseAt(new Date('2026-12-20T23:59:55Z'));
    for (let i = 0; i < 15 && !(await state(page)).complete; i++) {
        await page.keyboard.down('Space');
        // Hold through each opening and the retreat between bars.
        for (let held = 0; held < 16000 && (await state(page)).holding; held += 250) {
            await page.clock.runFor(250);
        }
        await page.keyboard.up('Space');
    }
    await page.clock.runFor(1300);
    await page.clock.resume();
    const result = await state(page);
    assert.ok(result.complete);
    await page.locator('#panel.results[open]').waitFor();
    assert.equal(await page.evaluate(() => new Date().toISOString().slice(0, 10)), '2026-12-21');
    assert.equal(await page.evaluate(() => localStorage.getItem('mtcd_daily_2026-12-20')), String(result.score));
    assert.equal(await page.evaluate(() => localStorage.getItem('mtcd_daily_2026-12-21')), null);
    await click(page, 'home');
    await click(page, 'play');
    const campaign = await state(page);
    assert.equal(campaign.level, 5);
    assert.equal(campaign.dailyKey, '');
});

test('pausing mid-stroke cancels the line, resumes cleanly and supports retry or quit', async t => {
    const page = await open(t,{save:{
        mtcd_chests:JSON.stringify({owned:['honey','bubblegum'],pending:null}),
    }});
    await click(page, 'play');
    await trace(page);
    await page.mouse.move(450, 400);
    await page.mouse.down();
    await page.mouse.move(600, 460);
    assert.ok((await state(page)).drawing);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await action(page, 'resume').waitFor();
    const paused = await state(page);
    assert.equal(paused.caught, 1);
    assert.equal(paused.drawing, false);
    assert.equal(paused.stroke, 0);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    const nav = page.locator('#panel.pause > .sheet + .result-actions');
    assert.ok(await nav.evaluate(el => el.getBoundingClientRect().top >= el.previousElementSibling.getBoundingClientRect().bottom),
        'secondary pause actions sit below the card');
    await page.locator('#panel.pause [data-action=trails]').click();
    await page.locator('#panel.trails [data-trail=bubblegum]').click();
    await page.keyboard.press('Escape');
    await action(page, 'resume').waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mtcd_trail'))),'bubblegum');
    assert.equal((await state(page)).elapsed, paused.elapsed);
    await click(page, 'resume');
    await page.waitForFunction(time => window.run.elapsed > time, paused.elapsed);
    assert.equal((await state(page)).level,paused.level);
    assert.equal((await state(page)).caught,paused.caught);
    await page.keyboard.press('p');
    await click(page, 'retry');
    const retry = await state(page);
    assert.equal(retry.score, 0);
    assert.equal(retry.caught, 0);
    assert.equal(retry.started, false);
    await page.mouse.move(700, 400);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    await click(page, 'pause');
    await click(page, 'home');
    await ready(page);
    assert.equal(await page.locator('#game').isVisible(), false);
});

test('portrait phone can finish by touch and continue after rotation', needsCDP, async t => {
    const page = await open(t, { mobile: true, reducedMotion: 'reduce' });
    const touch = await page.context().newCDPSession(page);
    await click(page, 'play');
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 310 }] });
    assert.equal((await state(page)).drawing, true);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    assert.equal((await state(page)).drawing, false);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    await beatFirstLevel(page, touch);
    const first = page.locator('#panel.results .awards li').filter({hasText:'First Catch'}).locator('small');
    assert.match(await first.innerText(), /first cat/i);
    assert.ok(await first.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight;
    }), 'the first achievement explanation is on screen on a phone');
    await action(page,'open-chest').tap();
    await prize(page).waitFor();
    assert.ok(await action(page,'equip-now').isEnabled());
    await page.setViewportSize({ width: 740, height: 360 });
    await click(page, 'next');
    assert.equal((await state(page)).level, 2);
    await page.waitForFunction(() => window.run.width === window.innerWidth);
    await click(page, 'pause');
    await click(page, 'home');
    await ready(page);
});

test('denied storage still allows a complete run and in-session continue', async t => {
    const page = await open(t, { save: null });
    await click(page, 'play');
    await page.click('#lesson .leave');
    await beatFirstLevel(page);
    await click(page, 'home');
    await click(page, 'play');
    assert.equal((await state(page)).level, 2);
});

test('damaged records do not poison menus or block the first level', async t => {
    const page = await open(t, { save: {
        mtcd_levels: '{', mtcd_best: 'NaN', mtcd_max_level: 'Infinity',
        mtcd_catdex: 'bad data', mtcd_achievements: '{}', mtcd_music_volume: '-3',
    } });
    for (const name of ['levels', 'dex', 'medals', 'settings', 'help']) {
        await click(page, name);
        await page.locator('#panel[open]').waitFor();
        assert.doesNotMatch(await page.locator('#panel').innerText(), /NaN|undefined|Infinity/);
        await page.keyboard.press('Escape');
        await page.locator('#panel[open]').waitFor({ state: 'hidden' });
    }
    await click(page, 'play');
    assert.equal((await state(page)).level, 1);
});

test('How to play shows shortcuts only after keyboard use and switches back on touch', async t => {
    const page = await open(t, {hasTouch:true});
    const keys = page.locator('#panel.help .keys');
    await click(page,'help');
    assert.ok(await keys.isHidden());
    await page.keyboard.press('Shift');
    assert.ok(await keys.isHidden(), 'a modifier alone is not a command');
    await page.keyboard.press('Tab');
    assert.ok(await keys.isVisible());
    await keys.locator('summary').tap();
    assert.match(await keys.innerText(), /Space/);
    await page.locator('#panel.help .tips').tap();
    assert.ok(await keys.isHidden());
    await page.locator('#panel .close').tap();
    await action(page,'help').tap();
    assert.ok(await keys.isHidden());
    await page.keyboard.press('ArrowRight');
    assert.ok(await keys.isVisible());
});

test('How to play leads to four illustrated power-ups and Back or Escape returns to Help', async t => {
    const page = await open(t);
    await click(page,'help');
    await click(page,'powers');
    const guide = page.locator('#panel.powers');
    const icons = guide.locator('canvas[data-pickup]');
    assert.ok(await guide.isVisible());
    assert.deepEqual(await icons.evaluateAll(nodes => nodes.map(c => c.dataset.pickup).sort()),
        ['bell','catnip','clock','twin']);
    assert.ok(await icons.evaluateAll(nodes => nodes.every(c =>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean))));
    const entries = await guide.locator('li').allTextContents();
    for (const text of [/Catnip.*slows.*4 seconds/i,/Twin cherries.*two dots.*5 seconds/i,
        /Moon bell.*stops attacks.*6 seconds/i,/Hourglass.*6 more seconds.*time star/i]) {
        assert.ok(entries.some(entry => text.test(entry.trim())),text.toString());
    }
    await page.evaluate(() => document.fonts.ready);
    for (const [width,height] of [[320,568],[568,320]]) {
        await page.setViewportSize({width,height});
        assert.ok(await guide.evaluate(el =>
            el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1),
            'the whole power-up guide should fit at '+width+'×'+height);
    }
    await guide.getByRole('button',{name:'Back'}).click();
    assert.ok(await page.locator('#panel.help').isVisible());
    await click(page,'powers');
    await page.keyboard.press('Escape');
    await page.locator('#panel.help[open]').waitFor();
});

test('music, effects, master mute and the system motion override survive reload independently', async t => {
    const page = await open(t, { reducedMotion: 'reduce' });
    const setting = key => page.locator(`#panel [data-setting="${key}"]`);
    await click(page, 'settings');
    assert.equal(await setting('reducedMotion').isChecked(), true);
    await setting('music').press('Home');
    await setting('sfx').press('End');
    await setting('reducedMotion').press('Space');
    await page.keyboard.press('Escape');
    await click(page, 'mute');
    await page.reload();
    await ready(page);
    await click(page, 'settings');
    assert.equal(await setting('muted').isChecked(), true);
    assert.equal(await setting('reducedMotion').isChecked(), false);
    assert.equal(await setting('music').inputValue(), '0');
    assert.equal(await setting('sfx').inputValue(), '100');
});

test('Space release clears a partial catch and keyboard play can pause and resume', async t => {
    const page = await open(t);
    await page.clock.install({ time: new Date('2026-12-20T12:00:00Z') });
    await action(page, 'play').press('Enter');
    await page.locator('#game').waitFor();
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.down('Space');
    await page.clock.runFor(800);
    assert.equal((await state(page)).caught, 1);
    await page.keyboard.up('Space');
    await page.keyboard.down('Space');
    await page.clock.runFor(800);
    assert.equal(await page.evaluate(() => window.run.cats[1].progress), 1);
    assert.equal(await page.evaluate(() => window.run.laser.active), true);
    await page.keyboard.up('Space');
    assert.equal(await page.evaluate(() => window.run.cats[1].progress), 0);
    assert.equal(await page.evaluate(() => window.run.laser.active), false);
    assert.equal((await state(page)).caught, 1);
    await page.clock.resume();
    await page.keyboard.press('Escape');
    await action(page, 'resume').waitFor();
    await action(page, 'resume').press('Enter');
    await page.waitForFunction(() => document.activeElement === document.querySelector('#game'));
    assert.equal((await state(page)).drawing, false);
});

test('switching tabs pauses mid-draw and returning from settings keeps play paused', needsCDP, async t => {
    const page = await open(t);
    // Playwright otherwise forces foreground focus even with another active tab.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    await click(page, 'play');
    await page.mouse.move(420, 300);
    await page.mouse.down();
    await page.mouse.move(490, 400);
    const other = await page.context().newPage();
    await other.bringToFront();
    await page.bringToFront();
    await page.mouse.up();
    await action(page, 'resume').waitFor();
    const paused = await state(page);
    assert.equal(paused.stroke, 0);
    assert.equal(paused.drawing, false);
    await click(page, 'settings');
    await page.keyboard.press('Escape');
    await action(page, 'resume').waitFor();
    assert.equal((await state(page)).elapsed, paused.elapsed);
    await page.keyboard.press('Escape');
    await page.waitForFunction(time => window.run.elapsed > time, paused.elapsed);
});


test('daily preview and settings fit desktop and short screens with a clickable close button', async t => {
    const page = await open(t, { reducedMotion: 'reduce' });
    for (const [width,height] of [[1280,720], [480,480], [375,667], [640,320]]) {
        await page.setViewportSize({width,height});
        for (const name of ['daily', 'settings']) {
            await click(page,name);
            const panel = page.locator('#panel');
            assert.ok(await panel.evaluate(el => el.clientWidth >= el.scrollWidth));
            assert.ok(await panel.evaluate(el => el.clientHeight >= el.scrollHeight - 1));
            await panel.locator('button.close').click();
            await panel.waitFor({ state: 'hidden' });
        }
    }
});

test('holding Space at the last capture leaves the results up until the next input', async t => {
    const page = await open(t, { reducedMotion: 'reduce' });
    await click(page,'play');
    await page.keyboard.down('Space');
    await page.waitForFunction(() => window.run.caught === 1);
    await page.keyboard.up('Space');
    await page.keyboard.down('Space');
    await resultAction(page).waitFor();
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    assert.ok(await page.locator('#panel.results[open]').isVisible());
    assert.equal((await state(page)).level, 1);
});

// Read only a small section of the transparent ink layer. Unlike the cover
// painting, the game draws these marks locally even in the file:// edition.
async function menuMark(page, x, y) {
    return page.locator('#menu-ink').evaluate(async (canvas, [x,y]) => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const w = canvas.width, h = canvas.height;
        if (!w || !h) return {paint:0, pink:0};
        const pixels = canvas.getContext('2d').getImageData(
            Math.round(x*w/innerWidth)-16,Math.round(y*h/innerHeight)-12,32,24).data;
        let paint = 0, pink = 0;
        for (let i=0; i<pixels.length; i+=4) {
            if (pixels[i+3] < 100) continue;
            paint++;
            if (pixels[i] > 165 && pixels[i+2] > pixels[i+1]+20) pink++;
        }
        return {paint,pink};
    },[x,y]);
}

test('menu drawing follows the equipped ink, turns the eyes and distinguishes a pet from a drag', async t => {
    const page = await open(t,{reducedMotion:'reduce',save:{
        mtcd_chests:JSON.stringify({owned:['honey','bubblegum'],pending:null}),
    }});
    await click(page,'trails');
    await page.locator('.swatches [data-trail=bubblegum]').click();
    await page.keyboard.press('Escape');
    const cover = await (await page.waitForSelector('#home-breeze[data-ready=cover]')).boundingBox();
    // The left half of the right eye on the 1672 × 941 painting exposes
    // more gold when its dark pupil looks right. Draw below the eyes.
    const eye = async (width=44) => (await sampleField(page,{
        x:Math.round(cover.x+1137*cover.width/1672), y:Math.round(cover.y+338*cover.height/941),
        width:Math.round(width*cover.width/1672), height:Math.round(86*cover.height/941),
    })).amber;
    const openEye = await eye(94);
    await page.mouse.move(1100,435);
    assert.equal((await menuMark(page,1100,435)).paint,0,'hover leaves no ink');
    await page.mouse.move(610,435);
    await page.mouse.down();
    await page.mouse.move(510,435);
    const left = await eye();
    await page.mouse.move(1180,435,{steps:12});
    assert.ok((await menuMark(page,1100,435)).pink>15,'the stroke behind the tip is Bubblegum');
    assert.ok(await eye()>left+45,'the pupil follows the tip across the face');
    const play = await action(page,'play').boundingBox();
    await page.mouse.move(play.x+play.width/2,play.y+play.height/2);
    await page.mouse.up();
    assert.ok(await page.locator('#home').isVisible(),'releasing over Play leaves the menu open');
    assert.equal((await menuMark(page,1100,435)).paint,0,'release clears the earlier stroke');
    assert.equal((await menuMark(page,play.x+play.width/2,play.y+play.height/2)).paint,0);

    const cat = await action(page,'pet').boundingBox();
    const x = cat.x+cat.width/2, y = cat.y+cat.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+80,y+45);
    await page.mouse.move(x,y);
    await page.mouse.up();
    assert.equal(await page.locator('#mascot canvas').count(),0,'a drag back over the cat is not a pet');
    await page.mouse.move(510,435);
    await page.mouse.down();
    await page.mouse.move(660,435);
    assert.ok((await menuMark(page,600,435)).paint>40);
    await action(page,'settings').press('Enter');
    await page.locator('#panel.settings[open]').waitFor();
    assert.equal((await menuMark(page,600,435)).paint,0,'opening a dialog clears the current gesture');
    await page.mouse.up();
    await page.keyboard.press('Escape');
    await click(page,'pet');
    await page.waitForSelector('#mascot canvas');
    assert.ok(await eye(94)<openEye*.6,'the eye closes while the heart appears');
    await page.locator('#mascot canvas').waitFor({state:'detached'});
    assert.ok(await eye(94)>openEye*.85,'the eye reopens');
    await click(page,'play');
    assert.equal((await state(page)).started,false,'menu ink never starts a level stroke');
});

test('a cancelled phone drag clears the menu trail and a fresh tap pets the cat', needsCDP, async t => {
    const page = await open(t,{mobile:true,reducedMotion:'reduce'});
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:24,y:290}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:120,y:290}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:200,y:290}]});
    assert.ok((await menuMark(page,120,290)).paint>40);
    await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    assert.equal((await menuMark(page,120,290)).paint,0);
    await action(page,'pet').tap();
    await page.waitForSelector('#mascot canvas');
    assert.equal((await menuMark(page,120,290)).paint,0);
});

test('the cover and the meadow move, pause freezes the field and reduced motion holds it still', async t => {
    const page = await open(t);
    // Reading file-backed canvases directly can taint them. Sample the actual
    // composited flowers, away from controls, cats, guides and dialog edges.
    const flowers = () => page.screenshot({clip:{x:0, y:740, width:320, height:60}});
    async function checkMoving(moving) {
        const before = await flowers();
        await page.waitForTimeout(550);
        assert.equal(before.equals(await flowers()), !moving);
    }
    await page.waitForSelector('#home-breeze[data-ready="cover"]');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.title(),'Make Kitty Dizzy!');
    const logo = page.locator('#home h1 img');
    assert.equal(await logo.getAttribute('alt'),await page.title());
    assert.ok(await logo.evaluate(el => el.getAnimations().some(a => a.playState === 'running')));
    await click(page,'pet');
    await click(page,'pet');
    await page.waitForSelector('#mascot canvas');
    assert.equal(await page.locator('#mascot canvas').count(),1,'rapid taps reuse one burst canvas');
    await checkMoving(true);
    await click(page, 'play');
    await page.waitForSelector('#landscape[data-ready="meadow"]');
    await checkMoving(true);
    await click(page, 'pause');
    await page.waitForTimeout(350);
    await checkMoving(false);
    await click(page, 'home');
    await click(page, 'settings');
    await page.locator('[data-setting="reducedMotion"]').press('Space');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    assert.equal(await logo.evaluate(el => el.getAnimations().length),0);
    await checkMoving(false);
    await click(page, 'play');
    await page.waitForSelector('#landscape[data-ready="meadow"]');
    await page.waitForTimeout(350);
    await checkMoving(false);
    await click(page, 'pause');
    await click(page, 'home');
    await page.setViewportSize({width:390,height:844});
    await page.waitForSelector('#home-breeze[data-ready="portrait"]');
});

async function openCombat(t, level, reducedMotion = 'no-preference') {
    const page = await open(t, { reducedMotion, save: {
        mtcd_levels: JSON.stringify({ campaignLength:100, maxLevel:Math.min(100,level-1),
            wave:Math.max(0,level-101) }), mtcd_muted:'1',
    }});
    await page.clock.install({ time:new Date('2026-12-20T12:00:00Z') });
    await click(page, 'play');
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    assert.equal((await state(page)).level, level);
    return page;
}

test('the phone HUD fits one boss or eight cats with active pickups in both orientations', async t => {
    for (const level of [35,105]) {
        const page = await openCombat(t,level,'reduce');
        await page.evaluate(() => document.fonts.ready);
        await page.keyboard.press('x');
        if (level===105) {
            // Wave 5 can show eight slots, two active powers and a combo.
            // Draw in the paused clock so the first pickup is still live.
            const turns = await page.evaluate(() => run.cats.slice(0,4).map(c => c.type.loops));
            for (const n of turns) await trace(page,null,{turns:n});
            await page.clock.runFor(48);
            await page.keyboard.press('x');
        }
        for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
            await page.setViewportSize({width,height});
            await page.clock.runFor(80);
            const {heads,powers,label,elapsed,goal,pause,combo} = await page.evaluate(() => {
                const box = el => el.getBoundingClientRect().toJSON();
                const rect = selector => box(document.querySelector(selector));
                return { heads:Array.from(document.querySelectorAll('#caught canvas'),box),
                    powers:Array.from(document.querySelectorAll('#boosts .boost'),box),
                    label:rect('#level'), elapsed:rect('#time'), goal:rect('.time-target'),
                    combo:rect('#combo'), pause:rect('#pause-btn') };
            });
            const where = `level ${level} at ${width}×${height}`;
            assert.equal(heads.length,level===35 ? 1 : 8,where);
            assert.equal(powers.length,level===35 ? 1 : 2,where);
            assert.equal(combo.width>0,level===105,where);
            assert.ok(pause.width>=44 && pause.height>=44, 'pause target on '+where);
            assert.ok(powers.every(p=>p.width>=26) && elapsed.height>=16 && goal.height>=14,'timer and pickup on '+where);
            if (level===35 && width>=390) {
                assert.ok(label.width>label.height*2 && elapsed.right<=goal.left,'single-row HUD on '+where);
            }
            // The fan should reveal a slice of each face, even on the narrowest phone.
            const center = box => box.x+box.width/2;
            for (const [i,head] of heads.entries()) {
                assert.ok(head.width>=24 && (!i || center(head)-center(heads[i-1])>=10),'crowded heads on '+where);
            }
            const items = Object.entries({label,elapsed,goal,pause,combo,...heads})
                .concat(powers.map((p,i)=>['power '+i,p]));
            for (const [i,[name,a]] of items.entries()) {
                assert.ok(a.left>=0 && a.right<=width && a.top>=0 && a.bottom<=height,name+' clipped on '+where);
                for (const [other,b] of items.slice(i+1)) {
                    if (heads.includes(a) && heads.includes(b)) continue;
                    assert.ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top,
                        name+' overlaps '+other+' on '+where);
                }
            }
        }
    }
});

test('Scout banks three circles at a time across releases, warned ground and contact cuts', async t => {
    const page = await openCombat(t,5);
    const scout = () => page.evaluate(() => run.cats[0]);
    await trace(page,null,{hold:true});
    assert.equal((await scout()).progress,1);
    await page.mouse.up();
    assert.equal((await scout()).progress,0,'one circle is not a checkpoint');
    await trace(page,null,{turns:3});
    assert.equal((await scout()).progress,3);
    assert.ok((await scout()).rest > 0);

    // Wait for Scout to jump clear. The ground under the old position
    // accepts a short line during the warning, then cuts it without input.
    const ground = await page.evaluate(() => run.hazards.find(h => h.kind === 'den'));
    assert.ok(ground && ground.warmup > 0);
    await page.clock.runFor(Math.floor(ground.warmup*1000)-150);
    await page.mouse.move(ground.x-18,ground.y);
    await page.mouse.down();
    await page.mouse.move(ground.x+18,ground.y);
    await page.clock.runFor(75);
    assert.ok(await page.evaluate(() => run.drawing && !run.breaks));
    await page.clock.runFor(220);
    assert.ok(await page.evaluate(() => !run.drawing && run.breaks === 1));
    assert.equal((await scout()).progress,3);
    await page.mouse.up();

    await trace(page,null,{turns:2,hold:true});
    const partial = await scout();
    assert.equal(partial.progress,5);
    await page.mouse.move(partial.x,partial.y);
    assert.equal(await page.evaluate(() => run.breaks),2);
    assert.equal((await scout()).progress,3,'a cut drops only the incomplete bar');
    await page.mouse.up();
});

test('an escaping boss paints only ground already crossed, even after turning', async t => {
    const page = await open(t);
    await page.evaluate(async () => {
        await DizzyArt.ready;
        const field = document.createElement('canvas');
        field.width = 900;
        field.height = 620;
        field.style.cssText = 'position:fixed;inset:0;z-index:999;background:#153271';
        document.body.append(field);
        const painter = DizzyRenderer.create(field);
        const sim = DizzySim.create({level:10,width:900,height:620});
        const cat = sim.cats[0];
        sim.pickup = sim.cloud = null;
        Object.assign(cat,{x:310,y:410,size:62,dizzy:.5,leap:.6,rest:.86,progress:3,vx:490,vy:0,facing:1});
        painter.event({type:'depart',cat,x:cat.x,y:cat.y});
        window.walk = (dx,dy,frames) => {
            for (let i=0;i<frames;i++) {
                cat.x+=dx;
                cat.y+=dy;
                cat.vx=60*dx;
                cat.vy=60*dy;
                painter.draw(sim,1/60);
            }
        };
        walk(3,0,6);
    });
    const patch = (x,y) => sampleField(page,{x:x-18,y:y-18,width:36,height:36});
    assert.ok((await patch(222,410)).amber<10,'no prepainted tail at takeoff');
    await page.evaluate(()=>walk(9,0,18));
    assert.ok((await patch(370,410)).amber>150,'the new paint follows the runner');
    await page.evaluate(()=>walk(0,-9,10));
    assert.ok((await patch(423,410)).amber>100,'the horizontal paint stays on the path');
    assert.ok((await patch(490,460)).amber<10,'no paint beyond the turn');
});

test('Maine leaves a fading dash behind its leap and the held loop clears both leaps', async t => {
    for (const motion of ['no-preference', 'reduce']) {
        const page = await openCombat(t, 10, motion);
        await page.keyboard.down('Space');
        await page.clock.runFor(2300);
        const {x,y,vx,vy,size,leap} = await page.evaluate(() => run.cats[0]);
        assert.ok(leap > 0 && Math.hypot(vx,vy) > size);
        // Sample the moving paint between the boss and the warning stamp.
        const scale = 1.65 * size / Math.hypot(vx,vy);
        const patch = {
            x: Math.round(x - vx*scale) - 22, y: Math.round(y - vy*scale) - 22,
            width:44, height:44,
        };
        const {amber} = await sampleField(page, patch);
        if (motion === 'reduce') assert.ok(amber < 65, 'no dash with reduced motion');
        else assert.ok(amber > 250, 'visible pastel behind Maine');
        await page.clock.runFor(640);
        assert.ok((await sampleField(page, patch)).amber < 65, 'no stationary streak after landing');
        await page.clock.runFor(4900);
        await page.keyboard.up('Space');
        assert.ok(await page.evaluate(() => run.complete && !run.breaks));
    }
});

test('the watch counts up past the star goal and the hourglass extends only the goal', async t => {
    const page = await openCombat(t, 11, 'reduce');
    const elapsed = () => page.locator('#time').innerText();
    const target = () => page.locator('#time-goal').innerText();
    const goal = await page.evaluate(() => run.par);
    assert.equal(await page.locator('#timer .icon-clock, #timer [data-icon=clock]').count(),0);
    assert.equal(await elapsed(), '0:00');
    assert.equal(await target(), '0:' + goal);
    await page.mouse.click(50, 200);
    await page.clock.runFor(1200);
    assert.equal(await elapsed(), '0:01');

    // Exercise the real frame loop in 100 ms steps, its maximum frame delta.
    for (let i = 0; i < goal * 10; i++) await page.clock.fastForward(100);
    assert.equal(await elapsed(), '0:' + (goal + 1));
    assert.equal(await target(), '0:' + goal);
    assert.equal(await page.locator('#timer.past').count(), 1);
    assert.ok(await page.evaluate(() => run.started && !run.complete && run.elapsed > run.par));

    await page.keyboard.press('x');
    await page.clock.runFor(50);
    assert.equal(await elapsed(), '0:' + (goal + 1));
    assert.equal(await target(), '0:' + (goal + 6));
    assert.equal(await page.locator('#timer.past').count(), 0);
});

test('Flare fires through two keyboard loops and the Moon bell clears the live volley', async t => {
    const page = await openCombat(t, 35);
    await page.keyboard.down('Space');
    await page.clock.runFor(790);
    assert.ok(await page.evaluate(() => {
        const flare = run.cats[0];
        return flare.id === 'flare' && flare.progress === 1 && !flare.dizzy && flare.attack?.counter;
    }));
    assert.equal(await page.locator('#hint').count(),0);
    await page.clock.runFor(430);
    assert.ok(await page.evaluate(() => run.cats[0].progress === 2 && run.cats[0].attack?.counter));
    await page.clock.runFor(260);
    assert.ok(await page.evaluate(() => run.drawing && !run.breaks && run.hazards.length === 3 &&
        run.hazards.every(h => h.kind === 'fan')));

    // Releasing drops the two unbanked loops. Launched attacks stay active.
    await page.keyboard.press('x');
    assert.ok(await page.evaluate(() => run.pickup?.kind === 'bell' && !run.bell));
    await page.keyboard.up('Space');
    assert.ok(await page.evaluate(() => run.cats[0].progress === 0 && run.hazards.length === 3));
    await page.keyboard.press('x');
    assert.ok(await page.evaluate(() => run.bell > 0 && !run.pickup && !run.hazards.length));
    await page.keyboard.down('Space');
    await page.clock.runFor(1900);
    assert.ok(await page.locator('[data-power="bell"]').isVisible());
    assert.ok(await page.evaluate(() => run.cats[0].progress === 3 && run.cats[0].rest && !run.cats[0].attack));
    assert.ok(await page.evaluate(() => !run.hazards.length), 'the bell also prevents new ground attacks');
    await page.keyboard.up('Space');
    assert.equal(await page.evaluate(() => run.cats[0].progress),3);
});

test('a warned shockwave cuts a stationary mouse stroke outside the safe lane', async t => {
    const page = await openCombat(t, 36);
    await trace(page, null, { hold:true });
    const { x, y, size, attack } = await page.evaluate(() => run.cats[0]);
    assert.equal(attack.kind, 'wave');
    await page.mouse.move(x + size*2.25, y + size*.1);
    await page.clock.runFor(600);
    assert.ok(await page.evaluate(() => run.cats[0].progress === 1 && run.drawing && !run.breaks));
    assert.ok(await page.evaluate(() => run.cats[0].attack?.counter));
    await page.clock.runFor(500);
    assert.ok(await page.evaluate(() => run.breaks === 1 && !run.cats[0].progress && !run.laser.active));
    assert.match(await page.locator('#announcer').innerText(), /^line cut/i);
    await page.mouse.move(x + size*2.4, y);
    assert.equal((await state(page)).drawing, false);
    await page.mouse.up();
});

test('a banked boss bar survives pause and resumes on the next opening', async t => {
    const page = await openCombat(t, 25);
    await page.keyboard.press('x');
    await page.keyboard.down('Space');
    await page.clock.runFor(750);
    assert.ok(await page.evaluate(() => run.twin && run.cats[0].progress === 2 && !run.cats[0].rush));
    await page.clock.runFor(600);
    assert.ok(await page.evaluate(() => run.cats[0].rush && run.cats[0].progress === 3 && run.cats[0].rest));
    assert.ok(await page.evaluate(() => run.hazards.some(h => h.kind === 'den' && h.age < h.warmup)));
    await page.keyboard.press('Escape');
    await page.keyboard.up('Space');
    await page.keyboard.press('p');
    await page.clock.runFor(100);
    assert.ok(await page.evaluate(() => run.cats[0].rush && run.cats[0].progress===3));
    await page.keyboard.down('Space');
    await page.clock.runFor(2350);
    await page.keyboard.up('Space');
    await page.clock.runFor(5500);
    assert.equal((await state(page)).caught, 1);
    assert.ok(await page.evaluate(() => !run.cats.some(c=>c.rush && !c.captured)));
});

test('all ten towns mark every boss and expose the 100th stage before endless waves', async t => {
    const page = await open(t, {save:{
        mtcd_levels: JSON.stringify({ campaignLength:100, maxLevel:99 }), mtcd_muted: '1',
    }});
    await click(page, 'levels');
    assert.equal(await page.locator('#panel .current').getAttribute('data-level'), '100');
    const scenes = new Set();
    for (let i = 0; i < 10; i++) {
        await page.locator(`[data-town="${i}"]`).click();
        const rowIds = await page.locator('#panel .chapter').evaluateAll(rows => rows.map(el => el.dataset.scene));
        rowIds.forEach(id => scenes.add(id));
        assert.equal(scenes.size, 2 * (i+1), 'each town has two unique locations');
        assert.equal(await page.locator('#panel [data-level]').count(), 10);
        assert.deepEqual(await page.locator('#panel .boss').evaluateAll(buttons =>
            buttons.map(b => Number(b.dataset.level))), [5,10].map(n => n + i * 10));
    }
    await page.clock.install({time:new Date('2026-12-20T12:00:00Z')});
    await page.locator('[data-level="100"]').click();
    assert.deepEqual((await state(page)).roster, ['flare','frost','eclipse']);
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    for (let i = 0; i < 15 && !(await state(page)).complete; i++) {
        await page.keyboard.press('x');
        await page.keyboard.down('Space');
        for (let held = 0; held < 16000 && (await state(page)).holding; held += 250) {
            await page.clock.runFor(250);
        }
        await page.keyboard.up('Space');
    }
    await page.clock.runFor(1300);
    await page.clock.resume();
    assert.equal((await state(page)).complete, true);
    assert.match(await page.locator('#panel-title').innerText(), /journey complete/i);
    await continueCampaign(page);
    assert.equal((await state(page)).level, 101);
    assert.equal(await page.locator('#level').innerText(), 'Wave 1');
    await page.reload();
    await ready(page);
    assert.equal(await page.locator('#start-label').innerText(), 'Wave 1');
});

test('old endless records resume at 21 and locked stages stay locked on later pages', async t => {
    const page = await open(t, {save:{
        mtcd_max_level:'25', mtcd_levels:JSON.stringify({25:{stars:2,score:2300}}),
    }});
    await page.setViewportSize({width:320,height:568});
    await click(page, 'levels');
    assert.equal(await page.locator('#panel .current').getAttribute('data-level'), '21');
    await page.locator('[data-town="9"]').click();
    assert.ok(await page.locator('[data-level="100"]').isDisabled());
    assert.ok(await page.locator('#panel').evaluate(el => el.clientWidth >= el.scrollWidth));
    await page.locator('[data-town="2"]').click();
    await page.locator('[data-level="21"]').click();
    await page.keyboard.press('x');
    assert.ok(await page.evaluate(() => !run.pickup && run.bell > 0 && !run.laser.active));
    await click(page, 'pause');
    await click(page, 'retry');
    assert.ok(await page.evaluate(() => run.pickup.kind === 'bell' && !run.bell && !run.started));
});

test('a missing atlas cannot start an invisible game from a different menu', async t => {
    const page = await open(t);
    await page.addInitScript(() => {
        const decode = Image.prototype.decode;
        Image.prototype.decode = function () {
            if (this.src.endsWith('cast.webp')) return Promise.reject(new Error('Decode failure'));
            return decode.call(this);
        };
    });
    await page.reload();
    await page.waitForSelector('#load-note:not(:empty)');
    for (const name of ['play', 'daily', 'levels']) assert.ok(await action(page, name).isDisabled());
    await click(page,'help');
    await page.locator('button.close').click();
});

test('a first visit shows the meadow before play, with the paired reaction replayable from pause', async t => {
    const page = await open(t, {firstTime:true});
    await click(page,'play');
    const lesson = page.locator('#lesson');
    assert.ok(await lesson.isVisible());
    assert.equal(await page.evaluate(()=>!!window.run),false);
    await page.locator('#lesson nav [data-beat="2"]').click();
    assert.equal(await lesson.getAttribute('data-beat'),'2');
    await page.click('#lesson .leave');
    assert.equal((await state(page)).elapsed,0);
    assert.equal(await page.locator('#hint').count(),0);
    await click(page,'pause');
    await page.locator('#panel [data-action=help]').click();
    await click(page,'watch');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#panel.help').isVisible());
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#panel.pause').isVisible());
    assert.equal((await state(page)).elapsed,0);
    await page.reload();
    await ready(page);
    await click(page,'play');
    assert.ok(!await lesson.isVisible());
    assert.equal((await state(page)).level,1);
});

test('holding the corner assist with a finger captures one cat, and letting go resets partial loops', needsCDP, async t => {
    const page = await open(t, {mobile:true});
    await click(page,'settings');
    await page.locator('[data-setting=assist]').check();
    await page.keyboard.press('Escape');
    await page.reload();
    await ready(page);
    const touch = await page.context().newCDPSession(page);
    await page.clock.install({time:new Date('2026-12-20T12:00:00Z')});
    await click(page,'play');
    await page.clock.pauseAt(new Date('2026-12-20T12:00:30Z'));
    const rect = await page.locator('#hold-assist').boundingBox();
    assert.ok(rect.width>=44 && rect.height>=44);
    const down = () => touch.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
    const up = () => touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const select = async i => {
        const cat = await page.evaluate(i=>({x:run.cats[i].x,y:run.cats[i].y}),i);
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[cat]});
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    const assist = page.locator('#hold-assist');
    assert.ok(await assist.isDisabled());
    await select(1);
    assert.ok(await assist.isEnabled());
    assert.equal((await state(page)).started,false);
    await down();
    await page.clock.runFor(750);
    assert.ok(await page.evaluate(()=>run.cats[1].progress===1 && !run.cats[0].captured));
    await up();
    await select(0);
    await down();
    await page.clock.runFor(1450);
    assert.equal((await state(page)).caught,1);
    await up();
    assert.ok(await assist.isDisabled());
    await select(1);
    await down();
    await page.clock.runFor(780);
    assert.ok(await page.evaluate(()=>run.drawing && run.cats[1].progress === 1));
    await up();
    assert.ok(await page.evaluate(()=>!run.drawing && !run.laser.active && !run.cats[1].progress));
    await down();
    await page.clock.runFor(1700);
    await up();
    assert.ok((await state(page)).complete);
});

test('the catnip meter follows collected effect time, freezing at pause and clearing at expiration', async t => {
    const page = await openCombat(t,3,'reduce');
    const meter = page.locator('#boosts [data-power=catnip]');
    assert.equal(await meter.count(),0);
    await page.keyboard.press('x');
    await page.clock.runFor(96);
    assert.equal(await meter.getAttribute('aria-valuemax'),'4');
    const angle = ()=>meter.evaluate(el=>parseFloat(el.style.getPropertyValue('--left')));
    assert.ok(await angle()>340);
    await page.clock.runFor(1900);
    const middle = await angle();
    assert.ok(middle > 175 && middle < 186);
    await page.keyboard.press('p');
    await page.clock.runFor(3000);
    assert.equal(await angle(),middle);
    await page.keyboard.press('p');
    await page.clock.runFor(2200);
    assert.equal(await meter.count(),0);
});

test('a tenth clear leads to a saved key, a lit town and its first stage', async t => {
    const page = await openCombat(t,10);
    await page.keyboard.down('Space');
    await page.clock.runFor(9000);
    await page.keyboard.up('Space');
    await page.clock.resume();
    assert.match(await page.locator('#panel').innerText(),/Town complete!/);
    await click(page,'settings');
    await page.locator('[data-setting=assist]').check();
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#panel.milestone').isVisible());
    await continueCampaign(page);
    assert.equal(await page.locator('[data-level]').count(),10);
    assert.ok(await page.locator('[data-level="11"]').isDisabled());
    await page.reload();
    await ready(page);
    await click(page,'play');
    assert.ok(await page.locator('[data-level="11"]').isDisabled());
    const unlock = page.locator('.postcard [data-action=unlock]');
    assert.equal(await page.locator('.postcard .gate').count(),0);
    assert.ok(await unlock.evaluate(button => {
        const image = button.closest('.postcard').querySelector('.town-view').getBoundingClientRect();
        const target = button.getBoundingClientRect();
        return target.left >= image.left && target.right <= image.right &&
            target.top >= image.top && target.bottom <= image.bottom;
    }), 'unlock button sits on the illustration');
    await unlock.click();
    assert.ok(await page.locator('#panel.opening').isVisible());
    await page.waitForSelector('#panel.revealed');
    assert.ok(await page.locator('[data-level="11"]').isEnabled());
    assert.equal(await page.locator('[data-level]:disabled').count(),9);
    await click(page,'start-town');
    assert.equal((await state(page)).level,11);
    await page.reload();
    await ready(page);
    assert.equal(await page.locator('#start-label').innerText(),'Level 11');
});

test('a two-star first clear fills two chest stars and leaves Next level available', async t => {
    const page = await openCombat(t,1,'reduce');
    await page.keyboard.down('Space');
    await page.clock.runFor(1200);
    await page.keyboard.up('Space');
    assert.equal((await state(page)).caught,1);
    const goal = await page.evaluate(() => run.par);
    for (let i = 0; i < goal * 10; i++) await page.clock.fastForward(100);
    await page.keyboard.down('Space');
    await page.clock.runFor(2800);
    await page.keyboard.up('Space');
    await page.clock.resume();
    const meter = page.locator('#panel.results .chest-meter');
    assert.equal(await meter.getAttribute('aria-label'),'2 of 3 stars toward a trail chest');
    assert.equal(await meter.locator('i.earned').count(),2);
    assert.equal(await action(page,'open-chest').count(),0);
    assert.deepEqual((await chestSave(page)).owned,['honey']);
    await click(page,'next');
    assert.equal((await state(page)).level,2);
});

async function equipPrize(page, destination) {
    const card = page.locator('#panel.treasure');
    const advance = card.locator(`.secondary[data-action="${destination}"]`);
    const equip = card.locator('.primary[data-action=equip-now]');
    assert.equal((await equip.innerText()).trim(),'Equip');
    const left = await advance.boundingBox(), right = await equip.boundingBox();
    assert.ok(left.x+left.width <= right.x,'Equip sits to the right of the secondary action');
    await equip.click();
    // Check the acknowledgment and both locks together before auto-advance.
    assert.deepEqual(await card.evaluate(el => [
        el.querySelector('[data-action=equip-now]').innerText.trim(),
        el.querySelector('[data-action=equip-now]').disabled,
        el.querySelector('.secondary').disabled,
    ]),['Equipped',true,true]);
    await card.waitFor({state:'hidden'});
}

test('a perfect first clear opens a mystery trail, with persistent choice and unchanged level rules', async t => {
    const page = await open(t,{reducedMotion:'reduce'});
    await click(page,'play');
    await beatFirstLevel(page);
    const reasons = page.locator('#panel.results .awards li');
    for (const [name,reason] of [
        ['First Catch', /first cat/i],
        ['Perfect Circles', /three perfect circles/i],
        ['Flawless', /without a line break/i],
    ]) {
        const detail = reasons.filter({hasText:name}).locator('small');
        assert.ok(await detail.isVisible(),name+' needs an explanation on the card');
        assert.match(await detail.innerText(),reason);
    }
    assert.equal(await resultAction(page).getAttribute('data-action'),'open-chest');
    assert.equal(await action(page,'next').count(),0);
    assert.deepEqual((await chestSave(page)).owned,['honey']);
    await click(page,'open-chest');
    const preview = prize(page);
    await preview.waitFor();
    assert.equal(await action(page,'skip-roll').count(),0);
    const id = await preview.getAttribute('data-trail');
    assert.notEqual(id,'honey');
    const info = await page.evaluate(id => {
        const {name,rarity} = DizzyRenderer.trails.find(item => item.id === id);
        return {name,rarity};
    },id);
    const text = await page.locator('#panel.treasure').innerText();
    assert.ok(text.includes(info.name));
    assert.ok(text.toLowerCase().includes(info.rarity));
    const saved = await chestSave(page);
    assert.deepEqual(saved.owned,['honey',id]);
    assert.equal(saved.pending,null);
    assert.ok(await preview.locator('canvas').evaluate((canvas,id) => {
        const reference = canvas.cloneNode();
        DizzyRenderer.trailPreview(reference,id,0,true);
        return canvas.toDataURL() === reference.toDataURL();
    },id), 'the revealed preview matches the actual trail');
    await equipPrize(page,'next');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mtcd_trail'))),id);
    assert.equal((await state(page)).level,2,'equipping continues to the next level');
    await click(page,'pause');
    await click(page,'home');
    await click(page,'trails');
    const meter = page.locator('#panel.trails .chest-meter');
    assert.equal(await meter.getAttribute('aria-label'),'0 of 9 stars toward a trail chest');
    assert.equal(await meter.locator('i.earned').count(),0);
    const option = page.locator(`#panel.trails .swatches button[data-trail="${id}"]`);
    assert.ok(await option.isEnabled());
    assert.equal(await option.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#panel.trails .swatches button[data-trail]').count(),2);
    assert.equal(await page.locator('#panel.trails .mysteries button:disabled').count(),98);
    assert.equal(await page.locator('#panel.trails .mysteries [data-trail]').count(),0);
    await page.locator('[data-trail=honey]').click();
    assert.equal(await option.getAttribute('aria-pressed'),'false');
    await option.click();
    assert.equal(await option.getAttribute('aria-pressed'),'true');
    await page.reload();
    await ready(page);
    await click(page,'trails');
    assert.equal(await option.getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    await click(page,'levels');
    await page.locator('[data-level="1"]').click();
    const result = await beatFirstLevel(page);
    assert.equal(result.caught,2);
    assert.equal(await page.locator('#panel .prize').count(),0);
    assert.equal(await action(page,'equip-now').count(),0);
    assert.equal(await resultAction(page).getAttribute('data-action'),'next');
    assert.equal(await reasons.count(),0,'previously earned medals stay off the replay card');
});

test('an interrupted reel keeps its prize and a second chest finishes naturally in Trails', async t => {
    const page = await open(t,{save:{
        mtcd_levels: JSON.stringify({campaignLength:100,maxLevel:4,chestVersion:2,chestCredit:0,
            1:{stars:3},2:{stars:3},3:{stars:3},4:{stars:3}}),
        mtcd_chests: JSON.stringify({owned:['honey'],pending:null}),
        mtcd_muted:'1',
    }});
    await click(page,'trails');
    const book = page.locator('#panel.trails[open]');
    assert.equal(await book.locator('.swatches button[data-trail]:enabled').count(),1);
    assert.equal(await book.locator('.mysteries button:disabled').count(),99);
    assert.equal(await book.locator('.mysteries canvas').count(),0,'locked slots hide previews');
    assert.doesNotMatch(await book.locator('.mysteries').innerText(),/Bubblegum|Bluebell|Nine Lives/);
    await book.locator('.chances summary').click();
    assert.deepEqual(await book.locator('.chances li').evaluateAll(rows =>
        rows.map(row => [row.dataset.rarity,row.querySelector('b').textContent])),
        [['common','50%'],['rare','27%'],['epic','14%'],['legendary','7%'],['mythic','2%']]);
    await book.locator('.chances summary').click();
    await click(page,'open-chest');
    await page.locator('#panel.treasure[open]').waitFor();
    assert.equal(await action(page,'skip-roll').count(),0);
    const saved = await chestSave(page);
    assert.ok(saved.pending && saved.pending !== 'honey');
    assert.deepEqual(saved.owned,['honey',saved.pending]);
    await page.reload();
    await ready(page);
    await click(page,'trails');
    assert.equal(await book.locator('.swatches [data-trail]').count(),1,'the pending prize is still hidden');
    await click(page,'open-chest');
    await prize(page).waitFor();
    assert.equal(await prize(page).getAttribute('data-trail'),saved.pending);
    assert.equal((await chestSave(page)).pending,null);
    assert.equal(await action(page,'next').count(),0,'a menu chest never advances the campaign');
    await page.locator('#panel.treasure .secondary[data-action=trails]').click();
    assert.equal(await book.locator('[data-trail=honey]').getAttribute('aria-pressed'),'true');
    await click(page,'open-chest');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#panel.treasure[open]').isVisible());
    assert.equal(await prize(page).isVisible(),false,'Escape cannot fast-forward the reel');
    await prize(page).waitFor({timeout:12000});
    const second = await prize(page).getAttribute('data-trail');
    assert.ok(second && !saved.owned.includes(second));
    await equipPrize(page,'trails');
    await book.waitFor();
    assert.equal(await book.locator('.swatches button[data-trail]:enabled').count(),3);
    assert.equal(await book.locator('.mysteries button:disabled').count(),97);
    assert.equal(await book.locator('[data-trail][aria-pressed=true]').getAttribute('data-trail'),second);
    assert.equal(await action(page,'open-chest').count(),0);
    const final = await chestSave(page);
    assert.deepEqual(final.owned,[...saved.owned,second]);
    assert.equal(final.pending,null);
});

test('the fan fills with the actual faces in catch order, including identical cats', async t => {
    const page = await openCombat(t,17,'reduce');
    const heads = page.locator('#caught canvas');
    assert.equal(await page.locator('#score').count(),0);
    assert.equal(await page.locator('#caught').getAttribute('aria-label'),'0 of 3 cats caught');
    assert.equal(await heads.count(),3);
    assert.equal(await page.locator('#caught').textContent(),'');
    assert.equal(await heads.evaluateAll(a=>a.every((c,i)=> !i || c.offsetLeft < a[i-1].offsetLeft + c.offsetWidth)),true);
    for (let i=1; i<=2; i++) {
        await page.keyboard.down('Space');
        await page.clock.runFor(1480);
        await page.keyboard.up('Space');
        assert.equal(await page.locator('#caught [data-head=tuxedo]').count(),i);
        assert.equal(await page.locator('#caught').getAttribute('aria-label'),`${i} of 3 cats caught`);
    }
});

test('the lesson lets a child try every beat, including a loop containing three cats',async t=>{
    const page=await open(t,{firstTime:true,save:{mtcd_muted:'1'}});
    await page.clock.install({time:new Date('2026-12-20T12:00:00Z')});
    await click(page,'play');
    await page.clock.pauseAt(new Date('2026-12-20T12:00:02Z'));
    const stage=page.locator('#lesson');
    for (const [beat,watch] of [4000,6400,5500,3400].entries()) {
        assert.equal(await stage.getAttribute('data-beat'),String(beat));
        if (beat===2) {
            // The gold shield rim above the Bengal arrives between the two
            // circles. The left-hand demonstration never touches this patch.
            const shield = () => sampleField(page,{x:820,y:230,width:84,height:78});
            await page.clock.runFor(1300);
            const before = await shield();
            await page.clock.runFor(1100);
            assert.ok((await shield()).amber > before.amber+120,'the shield calls attention to the next cat');
            await page.clock.runFor(watch-2400);
        } else await page.clock.runFor(watch);
        assert.equal(await stage.getAttribute('data-mode'),'try');
        if (beat===0) {
            // A miss costs nothing and will never advance a lesson.
            await page.mouse.click(50,160);
            await page.clock.runFor(750);
            assert.equal(await stage.getAttribute('data-mode'),'try');
        }
        for(let j=0; j<(beat===2?2:1);j++){
            await page.keyboard.down('Space');
            await page.clock.runFor([1000,1850,1000,1400][beat]);
            await page.keyboard.up('Space');
        }
        assert.equal(await stage.getAttribute('data-mode'),'success');
        assert.equal(await page.evaluate(()=>!!window.run),false);
        await page.clock.runFor(1150);
    }
    assert.equal(await stage.isVisible(),false);
    assert.equal((await state(page)).started,false);
    assert.equal((await state(page)).caught,0);
    assert.equal((await state(page)).score,0);
});
