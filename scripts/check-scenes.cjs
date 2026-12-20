// Compare the real, composited offline game with its own source paintings.
// Embedded images let us read native canvas pixels without a local server.
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.GAME_BROWSER || 'chromium';
const playwright = require('playwright');

async function check() {
    let browser;
    try {
        browser = await playwright[engine].launch();
    } catch (error) {
        if (engine !== 'chromium' || !/executable doesn't exist/i.test(error.message)) throw error;
        browser = await playwright.chromium.launch({channel:'chrome'});
    }
    try {
        const page = await browser.newPage({offline:true, reducedMotion:'reduce'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
        await page.goto(pathToFileURL(join(__dirname,'..','release','Make Kitty Dizzy.html')).href);
        await page.waitForSelector('#home-breeze[data-ready]');
        const ids = await page.evaluate(() => Object.keys(DizzyWorlds.art));
        assert.equal(ids.length, 22);
        let pixels = 0, phoneScenes = 0;
        for (const id of ids) {
            const stats = await page.evaluate(async id => {
                const image = new Image();
                image.src = DizzyWorlds.art[id];
                await image.decode();
                const {width:w, height:h} = image;
                function surface() {
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    return canvas;
                }
                const original = surface().getContext('2d', {alpha:false,willReadFrequently:true});
                original.drawImage(image,0,0);
                const canvas = surface();
                const playable = DizzyWorlds.scenes.some(([name]) => name === id);
                if (playable) canvas.classList.add('grass');
                const scene = DizzyWorlds.create(canvas);
                await scene.select(id);
                const context = canvas.getContext('2d');
                const pixels = c => new Uint32Array(c.getImageData(0,0,c.canvas.width,c.canvas.height).data.buffer);
                const reference = pixels(original), rest = pixels(context);
                scene.paint(1.65);
                const moving = pixels(context);
                scene.paint(0);
                const reset = pixels(context);
                let errors = 0, upper = 0, lower = 0, middle = 0;
                for (let i=0; i<reference.length; i++) {
                    if (rest[i] !== reference[i] || reset[i] !== reference[i]) errors++;
                    if (moving[i] === reference[i]) continue;
                    if (i < w*Math.ceil(h/4)) upper++;
                    else if (i >= w*Math.floor(h*.65)) lower++;
                    else middle++;
                }
                const stats = {errors,upper,middle,lower,total:w*h};
                if (!playable) return stats;

                // With no cats, only the phone's two corner clusters should
                // put any ink on the transparent gameplay layer.
                const layer = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
                const phone = {width:390, height:844};
                function foreground(t, size = phone) {
                    scene.paint(t, size);
                    layer.canvas.width = size.width;
                    layer.canvas.height = size.height;
                    scene.foreground(layer, {...size, cats:[]});
                    return pixels(layer);
                }
                const still = foreground(0), breeze = foreground(1.65), frozen = foreground(0);
                const visible = [0,0], changed = [0,0];
                let blocked = 0;
                for (let i=0; i<still.length; i++) {
                    if (!still[i] && !breeze[i]) continue;
                    const x = i % phone.width, y = Math.floor(i / phone.width);
                    // Leave the top 85% and a central lane 15% wide clear
                    // all the way down to the bottom edge.
                    if (y < phone.height*.85 || Math.abs(x - phone.width/2) < phone.width*.075) blocked++;
                    const side = x < phone.width/2 ? 0 : 1;
                    if (still[i]) visible[side]++;
                    if (still[i] !== breeze[i]) changed[side]++;
                }
                const desktop = foreground(0, {width:1366, height:768});
                stats.phone = {
                    visible, changed, blocked,
                    frozen: frozen.every((pixel,i) => pixel === still[i]),
                    cleared: !desktop.some(Boolean)
                };
                return stats;
            }, id);
            assert.equal(stats.errors, 0, id + ' changed the source at rest or after resetting');
            assert.equal(stats.middle, 0, id + ' moved the playfield');
            assert.ok(stats.upper > 100 && stats.lower > 100, id + ' needs both layers to move');
            pixels += stats.total;
            if (stats.phone) {
                phoneScenes++;
                const {visible,changed,blocked,frozen,cleared} = stats.phone;
                assert.ok(visible.every(n => n > 100), id + ' missing phone corner at rest');
                assert.ok(changed.every(n => n > 100), id + ' needs motion in both phone corners');
                assert.equal(blocked, 0, id + ' phone foreground covers the play area');
                assert.ok(frozen, id + ' phone corners did not reset at time zero');
                assert.ok(cleared, id + ' retained phone foreground on desktop');
            }
        }
        assert.equal(phoneScenes, 20);
        await page.goto(pathToFileURL(join(__dirname,'..','release','World gallery.html')).href);
        await page.waitForSelector('#view[data-ready="meadow"]');
        assert.deepEqual(await page.locator('option').evaluateAll(nodes => nodes.map(n => n.value)), ids);
        await page.selectOption('#scenes','mill');
        await page.waitForSelector('#view[data-ready="mill"]');
        await page.locator('#time').evaluate(slider => {
            slider.value = '1.65';
            slider.dispatchEvent(new Event('input'));
        });
        const frame = await page.locator('main').screenshot();
        await page.locator('#compare').click();
        assert.ok(!frame.equals(await page.locator('main').screenshot()), 'switch to original art');
        await page.locator('#compare').click();
        assert.ok(frame.equals(await page.locator('main').screenshot()), 'restore exact paused frame');
        assert.deepEqual(errors, []);
        console.log(engine, ids.length, 'scenes,', pixels, 'native pixels matched at rest and after motion.',
            'Both layers move.', phoneScenes, 'phone scenes passed corner and resize checks.');
    } finally {
        await browser.close();
    }
}

check().catch(error => { console.error(error); process.exitCode=1; });
