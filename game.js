// Screen transitions and input live here. A single animation frame owns both
// the simulation clock and the end-of-level flourish, including on resume.
(() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const home = byId('home'), field = byId('field'), canvas = byId('game');
    const dialog = byId('panel'), combo = byId('combo'), assist = byId('hold-assist');
    const ui = DizzyPanels;
    const save = DizzyProgress.create({ trails:DizzyRenderer.trails, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
    const sound = DizzySound.create(save.settings);
    const renderer = DizzyRenderer.create(canvas);
    const cover = DizzyWorlds.create(byId('home-breeze'));
    const mascot = DizzyMascot.create(byId('mascot'),home.querySelector('h1 img'));
    const face = DizzyCoverCat.create(byId('home-breeze'));
    const menuInk = DizzyMenuInk.create(byId('menu-ink'));
    let menuPress = null;
    const landscape = DizzyWorlds.create(byId('landscape'));
    let breezeTime = 0, lastBreeze = 0;
    let screen = 'home', panel = '', dailyKey, sim, earned, boss;
    let pointer = null, selected = null, orbit = null, finishIn = 0, last = 0, frameId;
    let seed = 1, assistId = null, cardId, theatre;
    let fromBook = false;

    function setText(el, text) {
        if (el.textContent !== text) el.textContent = text;
    }
    function announce(text) {
        setText(byId('announcer'),text);
    }
    function updateSettings(patch) {
        const settings = save.configure(patch);
        sound.configure(settings);
        assist.hidden = !settings.assist;
        document.documentElement.classList.toggle('calm', settings.reducedMotion);
        mascot.motion(settings.reducedMotion);
        if (screen === 'home') refreshBreeze();
        const button = home.querySelector('[data-action="mute"]');
        button.title = settings.muted ? 'Unmute' : 'Mute';
        button.setAttribute('aria-label', button.title);
        button.innerHTML = ui.icon(settings.muted ? 'mute' : 'sound');
    }
    function music() {
        const scene = screen === 'playing' ? (boss ? 'boss' : 'play') :
            screen === 'paused' ? 'pause' : 'menu';
        sound.scene(document.hidden ? 'hidden' : scene);
    }
    function refreshBreeze() {
        clearMenu();
        cancelAnimationFrame(frameId);
        if (document.hidden) return;
        cover.select(innerWidth <= innerHeight ? 'portrait' : 'cover');
        lastBreeze = 0;
        animateBreeze(performance.now());
    }
    function animateBreeze(now) {
        if (lastBreeze) breezeTime += Math.min(.1,(now - lastBreeze) / 1000);
        lastBreeze = now;
        cover.paint(save.settings.reducedMotion ? 0 : breezeTime);
        if (!save.settings.reducedMotion) frameId = requestAnimationFrame(animateBreeze);
    }
    function refreshHome() {
        setText(byId('start-label'), save.pendingTown ? 'Next town' : save.nextLevel === 1 ? 'Play' : ui.levelName(save.nextLevel));
        const badge = byId('chest-badge'), chest = save.chest;
        const count = chest.available + Number(!!chest.pending);
        badge.hidden = !count;
        badge.textContent = count;
        badge.parentElement.setAttribute('aria-label', 'Trails'+(count ? ', '+ count + (count===1 ? ' chest ready' : ' chests ready') : ''));
        if (!save.persistent) setText(byId('load-note'), 'Storage unavailable. Progress lasts for this session.');
    }
    function pet() {
        sound.play('meow');
        mascot.pet(save.settings.reducedMotion);
        face.pet(save.settings.reducedMotion);
    }
    function clearMenu() {
        const id=menuPress?.id;
        menuPress=null;
        if (id !== undefined && home.hasPointerCapture(id)) home.releasePointerCapture(id);
        menuInk.clear();
        face.reset();
        mascot.clear();
    }
    // A drag can start on the cat and pass over Play. The initial press
    // owns the whole stroke, including its release outside the painting.
    home.addEventListener('pointerdown', e => {
        if (screen !== 'home' || menuPress || !e.isPrimary || e.button !== 0 || dialog.open) return;
        const button=e.target.closest('button');
        if (button && button.id !== 'mascot') return;
        menuPress={id:e.pointerId,x:e.clientX,y:e.clientY,cat:!!button,drawing:false};
        home.setPointerCapture(e.pointerId);
        e.preventDefault();
    });
    home.addEventListener('pointermove', e => {
        const press=menuPress;
        if (!press || e.pointerId!==press.id) return;
        const x=e.clientX, y=e.clientY, reduced=save.settings.reducedMotion;
        if (!press.drawing) {
            if (Math.hypot(x-press.x,y-press.y)<(e.pointerType==='touch'?7:3)) return;
            press.drawing=true;
            mascot.clear();
            menuInk.start(press.x,press.y,save.trail,reduced);
        }
        menuInk.move(x,y);
        face.follow(x,y,reduced);
    });
    home.addEventListener('pointerup', e => {
        const press=menuPress;
        if (!press || press.id!==e.pointerId) return;
        menuPress=null;
        if (press.drawing) {
            menuInk.end();
            face.release();
        } else if (press.cat) {
            sound.unlock();
            pet();
        }
    });
    for (const type of ['pointercancel','lostpointercapture']) {
        home.addEventListener(type, e => { if (menuPress?.id===e.pointerId) clearMenu(); });
    }
    function mainMenu() {
        cancelAnimationFrame(frameId);
        cancelStroke();
        dismiss();
        screen = 'home';
        sim = selected = null;
        home.hidden = false;
        field.hidden = true;
        refreshBreeze();
        refreshHome();
        byId('start-btn').focus({preventScroll:true});
        music();
    }

    function watchLesson(play = false) {
        clearMenu();
        cancelAnimationFrame(frameId);
        DizzyLesson.show({sound, play, assist:save.settings.assist, reduced:save.settings.reducedMotion, done() {
            save.sawLesson();
            if (play) begin(1);
            else if (screen === 'home') refreshBreeze();
        }});
    }

    // Postcard lighting, trail samples and live play each own a single
    // animation loop. A closed sheet cannot finish opening a different one.
    function animatePanel(opening = false) {
        cancelAnimationFrame(cardId);
        const art = dialog.querySelector('.town-view');
        const samples = [...dialog.querySelectorAll('.swatches canvas, .pause-trail canvas')];
        const chest = dialog.querySelector('.coffer');
        const ready = !!chest?.closest('.ready');
        if (!art && !samples.length && !chest && !theatre) return;
        const place = Number(art?.dataset.place);
        const reduced = save.settings.reducedMotion, start = performance.now();
        let lastFrame = -100;
        function draw(now) {
            const time = (now-start)/1000;
            if (opening && (reduced || time >= 1.8)) {
                openPanel('levels',place);
                dialog.classList.add('revealed');
                return;
            }
            if (art) {
                const light = opening ? time/1.8 : place >= save.openTowns ? 0 :
                    panel === 'results' && !reduced ? Math.min(1,.3+time*.45) : 1;
                DizzyTownArt.draw(art, place, time, light, reduced);
            }
            if (theatre) theatre.paint(now);
            if (chest && (!time || ready)) DizzyChest.paint(chest,{time,open:0,ready,reduced});
            // A complete book has a hundred entries. Only animate the ones in view.
            for (const sample of samples) {
                if (!reduced) {
                    const rect = sample.getBoundingClientRect();
                    if (rect.top > innerHeight) break;
                    if (rect.bottom < 0) continue;
                }
                DizzyRenderer.trailPreview(sample,sample.parentElement.dataset.trail,time,reduced);
            }
            if (!reduced && (art || theatre || ready || samples.length)) cardId = requestAnimationFrame(tick);
        }
        function tick(now) {
            if (now-lastFrame < 1000/30 - 1) cardId = requestAnimationFrame(tick);
            else { lastFrame=now; draw(now); }
        }
        draw(start);
    }
    function unlock() {
        const place = Number(dialog.querySelector('.town-view').dataset.place);
        if (!save.unlockTown(place)) return openPanel('levels',place);
        refreshHome();
        dialog.classList.add('opening');
        for (const el of dialog.querySelectorAll('button:not(.close)')) el.disabled = true;
        sound.play('unlock');
        animatePanel(true);
    }

    function openChest() {
        fromBook = panel === 'trails';
        const resume = !!save.chest.pending;
        const prize = save.openChest();
        if (!prize) return openPanel(panel);
        cancelAnimationFrame(cardId);
        if (!fromBook) earned.claimed = true;
        panel = 'treasure';
        dialog.className = panel;
        dialog.innerHTML = '<div class="sheet"></div>';
        const advance = fromBook ? '<button class="secondary" data-action="trails">My trails</button>' : ui.advance(sim,save,'secondary');
        theatre = DizzyTreasure.reveal({dialog,save,sound,prize,resume,advance,announce});
        dialog.scrollTop = 0;
        animatePanel();
    }

    // A secondary panel opens over its parent state and returns to it on Esc.
    function openPanel(name,page) {
        if (screen === 'home') clearMenu();
        cancelAnimationFrame(cardId);
        theatre = null;
        panel = name;
        let html;
        if (name === 'results') html = ui.results(sim, earned, save);
        else if (name === 'levels') html = ui.levels(save,page);
        else if (name === 'pause') html = ui.pause(sim,save);
        else if (name === 'daily') {
            dailyKey = new Date().toISOString().slice(0,10);
            html = ui.daily(save, dailyKey);
        } else html = ui[name](save);
        const close = name === 'pause' || name === 'results' ? '' :
            `<button class="round close" data-action="close" aria-label="Close">${ui.icon('close')}</button>`;
        dialog.className = name;
        const nav = name === 'results' ? ui.resultNav(sim) : name === 'pause' ? ui.pauseNav() : '';
        dialog.innerHTML = `${close}<div class="sheet">${html}</div>${nav}`;
        if (name === 'results' && dialog.querySelector('.town-view')) dialog.classList.add('milestone');
        if (name === 'help') {
            dialog.querySelector('[data-action="watch"]').disabled = byId('start-btn').disabled;
            DizzyRenderer.shieldIcon(dialog.querySelector('.shield'));
        }
        for (const sample of dialog.querySelectorAll('[data-pickup]')) {
            DizzyRenderer.powerIcon(sample,sample.dataset.pickup);
        }
        DizzyArt.paintPortraits(dialog);
        if (!dialog.open) dialog.showModal();
        if (name === 'results' && !earned.shown) {
            earned.shown = true;
            DizzyTreasure.celebrate(dialog,sound,save.settings.reducedMotion);
        }
        animatePanel();
        dialog.scrollTop = 0;
        let focus = dialog.querySelector('button.primary,button.current,button[aria-pressed=true]') || dialog.querySelector('button');
        if (focus.offsetTop + focus.offsetHeight > dialog.clientHeight) {
            focus = dialog.querySelector('.close') || focus;
        }
        focus.focus({preventScroll:true});
    }
    function dismiss() {
        cancelAnimationFrame(cardId);
        theatre = null;
        if (dialog.open) dialog.close();
        panel = '';
    }
    function closePanel() {
        if (theatre && !theatre.settled) return;
        if (theatre && fromBook) return openPanel('trails');
        if (panel === 'trails' && screen === 'home') refreshHome();
        if (panel === 'pause') resume();
        else if (panel === 'results') mainMenu();
        else if (screen === 'paused') openPanel('pause');
        else if (screen === 'results') openPanel('results');
        else dismiss();
    }

    function dimensions() {
        const {width,height} = canvas.getBoundingClientRect();
        const top = Math.ceil(byId('hud').getBoundingClientRect().bottom + 4);
        const bottom = Math.min(80, Math.floor(height * .13));
        const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (width * height)));
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        return {width,height,top,bottom};
    }
    function begin(level, date = '', retry = false) {
        if (!date && level <= DizzySim.campaignLength && (level > save.nextLevel || level > save.openTowns*10)) {
            return openPanel('levels');
        }
        if (!date && !retry && level === 1 && save.firstPlay) return watchLesson(true);
        clearMenu();
        cancelAnimationFrame(frameId);
        cancelStroke();
        dismiss();
        renderer.reset();
        field.hidden = false;
        home.hidden = true;
        if (!retry) seed = Math.floor(Math.random() * 2147483647);
        selected = null;
        finishIn = 0;
        earned = {medals:[],rank:null,newBest:false};
        const [scene, name, focus] = ui.scene(date ? 76 : level);
        field.style.setProperty('--focus', (100 * focus) + '%');
        landscape.select(scene);
        field.dataset.scene = scene;
        setText(byId('level'), date ? 'Daily' : ui.levelName(level));
        setText(byId('place'), name);
        byId('pause-btn').disabled = false;
        sim = DizzySim.create({level,dailyKey:date,seed,...dimensions(),onEvent:handleEvent});
        const heads = byId('caught');
        heads.replaceChildren(...sim.cats.map(() => {
            const head = document.createElement('canvas');
            head.width = head.height = 100;
            DizzyArt.paintHead(head);
            return head;
        }));
        heads.dataset.count = sim.cats.length;
        heads.style.setProperty('--gaps',sim.cats.length-1);
        heads.setAttribute('aria-label','0 of '+sim.cats.length+' cats caught');
        boss = sim.cats.find(cat => cat.type.isBoss);
        if (boss) {
            const count = sim.cats.filter(cat => cat.type.isBoss).length;
            setText(byId('place'), count === 1 ? boss.type.name : count === 2 ? 'Boss duo' : 'Boss trio');
        }
        announce(`${ui.levelTitle(sim)}. Catch ${sim.cats.length} ${sim.cats.length === 1 ? 'cat' : 'cats'}.`);
        sound.play('start');
        resume();
    }
    function pause() {
        if (screen !== 'playing' || sim.complete) return;
        cancelAnimationFrame(frameId);
        cancelStroke();
        screen = 'paused';
        music();
        openPanel('pause');
    }
    function resume() {
        dismiss();
        screen = 'playing';
        canvas.focus({preventScroll:true});
        music();
        last = performance.now();
        animate(last);
    }
    function handleEvent(e) {
        renderer.event(e);
        sound.event(e, sim);
        const gain = save.event(e, sim);
        earned.medals.push(...gain.medals);
        if (gain.rank) earned.rank = gain.rank;
        if (e.type === 'capture') {
            const heads = byId('caught');
            const head = heads.children[sim.caught-1];
            head.dataset.head = e.cat.id;
            DizzyArt.paintHead(head,e.cat.id);
            heads.setAttribute('aria-label',sim.caught+' of '+sim.cats.length+' cats caught');
            if (selected === e.cat && !orbit) selected = null;
            announce(`Caught ${e.cat.type.name}. ${sim.caught} of ${sim.cats.length} cats.`);
        } else if (e.type === 'release' && e.reset.length) {
            announce('Keep drawing!');
        } else if (e.type === 'break' || e.type === 'storm') {
            announce(e.type === 'storm' ? 'Keep clouds outside the loop.' :
                e.reason === 'contact' ? 'A cat cut the line.' : 'Line cut.');
        } else if (e.type === 'warn' && e.attack.counter) {
            announce(e.cat.type.name + ' counters. Stay close.');
        } else if (e.type === 'rush') {
            announce('Boss rush · Loop inside the gold ring');
        } else if (e.type === 'power' || e.type === 'catnip') {
            announce(DizzySim.powers[e.kind].hint);
        } else if (e.type === 'escape') {
            announce('Draw a smaller loop around the boss.');
        } else if (e.type === 'complete') {
            earned.newBest = gain.newBest;
            earned.chestGain = gain.chestGain;
            byId('pause-btn').disabled = true;
            finishIn = save.settings.reducedMotion ? .35 : 1.05;
        }
    }
    const boosts = byId('boosts');
    const timed = Object.entries(DizzySim.powers).filter(([,power]) => power.timer);
    const meters = new Map();
    function updatePowers() {
        for (const [kind,power] of timed) {
            const remaining = sim[power.timer];
            let meter = meters.get(kind);
            if (sim.complete || !remaining) {
                if (meter) {
                    meter.remove();
                    meters.delete(kind);
                }
                continue;
            }
            if (!meter) {
                meter = document.createElement('span');
                meter.className = 'boost';
                meter.dataset.power = kind;
                meter.setAttribute('role','meter');
                meter.setAttribute('aria-label',power.name);
                meter.setAttribute('aria-valuemin','0');
                meter.setAttribute('aria-valuemax',power.duration);
                meter.style.setProperty('--paint',power.color);
                const icon = document.createElement('canvas');
                icon.width = icon.height = 72;
                DizzyRenderer.powerIcon(icon,kind);
                meter.append(icon);
                boosts.append(meter);
                meters.set(kind,meter);
            }
            meter.style.setProperty('--left',Math.ceil(360*remaining/power.duration)+'deg');
            meter.setAttribute('aria-valuenow',Math.ceil(remaining*10)/10);
        }
        boosts.hidden = meters.size === 0;
    }
    function hud() {
        setText(byId('time'), ui.clock(sim.elapsed));
        setText(byId('time-goal'), ui.clock(sim.par));
        byId('timer').classList.toggle('past', sim.elapsed > sim.par + 1e-9);
        canvas.classList.toggle('aiming', sim.laser.active);
        combo.hidden = sim.combo < 2 || sim.complete;
        if (!combo.hidden) {
            setText(combo.firstElementChild, `${sim.combo}× ${sim.combo >= 10 ? 'Hyperdrive' : 'Combo'}`);
            combo.lastElementChild.style.transform = `scaleX(${sim.comboTime / 3})`;
        }
        assist.disabled = !selected || selected.captured || sim.complete;
        updatePowers();
    }
    function paint(dt) {
        landscape.paint(save.settings.reducedMotion ? 0 : sim.clock,sim);
        renderer.draw(sim,dt,{
            selected, trail: save.trail,
            foreground: c => landscape.foreground(c,sim),
            reducedMotion:save.settings.reducedMotion,
            guide: (sim.level === 1 && !sim.dailyKey) || (boss && sim.cats.length === 1 && !sim.started),
        });
        hud();
    }
    function animate(now) {
        const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
        last = now;
        if (orbit) advanceOrbit(dt);
        sim.step(dt);
        paint(dt);
        if (sim.complete && (finishIn -= dt) <= 0) {
            screen = 'results';
            cancelStroke();
            music();
            openPanel('results');
        } else {
            frameId = requestAnimationFrame(animate);
        }
    }

    function startStroke(x, y) {
        sound.play('draw');
        sim.down(x, y);
    }

    // Keep capture through a cut so a release over the toolbar still ends
    // the gesture. Only a fresh press can start another stroke.
    function cancelStroke() {
        releaseAssist();
        const id = pointer;
        pointer = orbit = null;
        if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
        sim?.cancel();
    }
    canvas.addEventListener('pointerdown', e => {
        if (screen !== 'playing' || sim.complete || e.button !== 0 || pointer !== null || orbit || assistId !== null) return;
        e.preventDefault();
        cancelStroke();
        selected = null;
        if (save.settings.assist) {
            // A child can choose which cat to circle without arrow keys. The
            // solid body is already unsafe as the start of a drawn stroke.
            const target = sim.cats.find(c => !c.captured &&
                Math.hypot(e.clientX-c.x,e.clientY-c.y) <= .6*c.size);
            if (target) {
                selected = target;
                assist.disabled = false;
                canvas.focus({preventScroll:true});
                announce(target.type.name);
                return;
            }
        }
        pointer = e.pointerId;
        canvas.setPointerCapture(pointer);
        sound.unlock();
        startStroke(e.clientX,e.clientY);
    });
    canvas.addEventListener('pointermove', e => {
        if (screen !== 'playing' || sim.complete) return;
        if (e.pointerId !== pointer || !sim.drawing) return;
        const samples = e.getCoalescedEvents?.();
        if (samples?.length) for (const p of samples) sim.move(p.clientX,p.clientY);
        sim.move(e.clientX,e.clientY);
    });
    canvas.addEventListener('pointerup', e => {
        if (e.pointerId !== pointer) return;
        pointer = null;
        sim.up(e.clientX,e.clientY);
    });
    for (const type of ['pointercancel','lostpointercapture']) {
        canvas.addEventListener(type, e => {
            if (e.pointerId === pointer) cancelStroke();
        });
    }
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    // Switch / keyboard access follows the same trail geometry and attacks.
    function chooseCat(direction) {
        const cats = sim.cats.filter(c => !c.captured);
        const i = cats.indexOf(selected);
        selected = cats[i < 0 ? 0 : (i + direction + cats.length) % cats.length];
        if (selected) announce(`${selected.type.name}. ${selected.type.loops - selected.progress} loops left.`);
    }
    function advanceOrbit(dt) {
        // A filled boss bar ends a burst. A held button waits through
        // the retreat, then starts a fresh stroke at the new position.
        if (selected.rest) return;
        if (orbit.waiting) {
            orbit.waiting = false;
            orbit.angle = 0;
            startStroke(selected.x+orbit.r,selected.y);
        }
        // Sample at short angular intervals even on low-refresh screens.
        const steps = Math.ceil(dt * 90);
        // Keyboard players can't speed up a turn to beat the shorter wind-ups.
        const pace = sim.dailyKey ? 10 : 10 + Math.min(4, Math.max(0, sim.level - 20) / 20);
        for (let i = 0; i < steps; i++) {
            orbit.angle += dt * pace / steps;
            sim.move(selected.x + orbit.r * Math.cos(orbit.angle), selected.y + orbit.r * Math.sin(orbit.angle));
            if (selected.rest) {
                sim.up();
                orbit.waiting = true;
                return;
            }
            if (!sim.drawing || selected.captured) {
                orbit = null;
                sim.up();
                if (selected.captured) {
                    selected = null;
                    releaseAssist();
                }
                break;
            }
        }
    }
    function startOrbit() {
        if (!selected || selected.captured) chooseCat(1);
        // Later counters need the inner lane.
        const wide = !sim.dailyKey && sim.level <= 20 && selected.type.isBoss;
        orbit = {angle:0,r:selected.size * (wide ? 1.5 : 1.32), waiting:!!selected.rest};
        if (!orbit.waiting) startStroke(selected.x + orbit.r, selected.y);
    }
    function endOrbit() {
        if (orbit) sim.up();
        orbit = null;
    }
    function releaseAssist() {
        const id = assistId;
        assistId = null;
        assist.removeAttribute('data-held');
        if (id !== null && assist.hasPointerCapture(id)) assist.releasePointerCapture(id);
    }
    assist.addEventListener('pointerdown', e => {
        if (assist.disabled || !selected || selected.captured || screen !== 'playing' || sim.complete ||
            e.button !== 0 || pointer !== null || orbit || assistId !== null) return;
        e.preventDefault();
        canvas.focus({preventScroll:true});
        assistId = e.pointerId;
        assist.setPointerCapture(assistId);
        assist.setAttribute('data-held','');
        sound.unlock();
        startOrbit();
    });
    assist.addEventListener('pointerup', e => {
        if (assistId !== e.pointerId) return;
        releaseAssist();
        endOrbit();
    });
    for (const type of ['pointercancel','lostpointercapture']) {
        assist.addEventListener(type, e => {
            if (assistId === e.pointerId) cancelStroke();
        });
    }
    assist.addEventListener('contextmenu', e => e.preventDefault());
    // A connected keyboard may be idle on a tablet. Wait for a real key
    // before showing the shortcuts, including when Help is already open.
    window.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
        if (e.target.closest('.keys')) return;
        // Keep a Help button under the finger until the tap lands.
        if (panel === 'help' && e.target.closest('button')) return;
        document.documentElement.classList.remove('keyboard');
    });
    window.addEventListener('keydown', e => {
        if (!e.altKey && !e.ctrlKey && !e.metaKey && !e.isComposing &&
            (e.key.length === 1 || e.key.startsWith('Arrow') || ['Tab','Enter','Escape'].includes(e.key))) {
            document.documentElement.classList.add('keyboard');
        }
        if (byId('lesson').open) return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        // A held drawing key must never activate a freshly focused result button.
        if (e.code === 'Space' && e.repeat) {
            e.preventDefault();
            return;
        }
        if (dialog.open) {
            if (panel === 'pause' && e.code === 'KeyP' && !e.repeat) resume();
            return;
        }
        if (screen !== 'playing' || sim.complete) return;
        if (e.key === 'Escape' || e.code === 'KeyP') {
            e.preventDefault();
            if (!e.repeat) pause();
        } else if (e.target === canvas && pointer === null && assistId === null) {
            if (e.code === 'KeyX' && !e.repeat) {
                sim.takePickup();
            } else if (e.key.startsWith('Arrow')) {
                e.preventDefault();
                if (!orbit && !e.repeat) chooseCat(['ArrowLeft','ArrowUp'].includes(e.key) ? -1 : 1);
            } else if (e.code === 'Space') {
                e.preventDefault();
                if (!orbit) startOrbit();
            }
        }
    });
    window.addEventListener('keyup', e => {
        if (e.code === 'Space' && assistId === null) endOrbit();
    });
    window.addEventListener('resize', () => {
        if (screen === 'home') return refreshBreeze();
        if (!sim) return;
        cancelStroke();
        const {width,height,top,bottom} = dimensions();
        sim.resize(width,height,top,bottom);
        paint(0);
    });
    window.addEventListener('blur', () => screen === 'home' ? clearMenu() : pause());
    document.addEventListener('visibilitychange', () => {
        if (screen === 'home') refreshBreeze();
        if (document.hidden) pause();
        music();
    });

    const actions = {
        play: () => begin(save.nextLevel),
        town: button => openPanel('levels',Number(button.dataset.town)),
        unlock,
        'start-town': () => {
            const first = Number(dialog.querySelector('.town-view').dataset.place)*10 + 1;
            begin(save.nextLevel < first+10 ? save.nextLevel : first);
        },
        watch: () => watchLesson(false),
        'open-chest': openChest,
        'equip-now': button => {
            const current = theatre;
            if (!current?.equip(button)) return;
            setTimeout(() => {
                if (theatre !== current) return;
                if (fromBook) openPanel('trails');
                else actions.next();
            }, 720);
        },
        equip: button => {
            const id = button.dataset.trail;
            if (save.trail === id || !save.equip(id)) return;
            sound.play('equip');
            announce(button.querySelector('strong').textContent + ' equipped.');
            for (const el of dialog.querySelectorAll('[data-trail]:enabled')) {
                const active = el.dataset.trail === id;
                el.setAttribute('aria-pressed',active);
                el.querySelector('small').innerHTML = active ? ui.icon('check')+' On' : 'Use';
            }
        },
        level: button => begin(Number(button.dataset.level)),
        'daily-play': () => begin(1,dailyKey),
        home: mainMenu, pause, resume, pet, close: closePanel,
        next: () => sim.level < DizzySim.campaignLength && sim.level % 10 === 0 ?
            openPanel('levels',sim.level/10) : begin(sim.level === DizzySim.campaignLength ? save.nextLevel : sim.level + 1),
        retry: () => begin(sim.level,sim.dailyKey,true),
        mute: () => updateSettings({muted:!save.settings.muted}),
    };
    // Some touch browsers deliver the down/up pair but suppress a click
    // on the newly displayed chest. Accept only a stationary, single tap
    // that starts and ends on it. A swipe must still scroll a long card.
    let chestTap;
    dialog.addEventListener('touchstart', e => {
        chestTap = e.touches.length === 1 && e.target.closest('#chest-button') ? e.touches[0] : null;
    }, {passive:true});
    dialog.addEventListener('touchmove', () => { chestTap = null; }, {passive:true});
    dialog.addEventListener('touchcancel', () => { chestTap = null; });
    dialog.addEventListener('touchend', e => {
        const start = chestTap, end = e.changedTouches[0];
        chestTap = null;
        if (!start || !e.cancelable || end.identifier !== start.identifier || e.touches.length) return;
        const button = start.target.closest('#chest-button');
        if (!button?.contains(document.elementFromPoint(end.clientX,end.clientY))) return;
        e.preventDefault();
        button.click();
    }, {passive:false});
    document.addEventListener('click', e => {
        const button = e.target.closest('button[data-action]');
        if (!button || button.disabled) return;
        // A direct tap was handled on release. Keep keyboard activation.
        if (button.id === 'mascot' && e.detail) return;
        sound.unlock();
        const action = button.dataset.action;
        if (actions[action]) actions[action](button);
        else openPanel(action);
        if (screen !== 'playing' && !['pet','open-chest','equip-now','equip'].includes(action)) sound.play('click');
    });
    dialog.addEventListener('cancel', e => {
        e.preventDefault();
        if (panel === 'powers') openPanel('help');
        else closePanel();
    });
    dialog.addEventListener('input', e => {
        const el = e.target;
        const key = el.dataset.setting;
        if (!key) return;
        const value = el.type === 'checkbox' ? el.checked : el.valueAsNumber;
        if (el.type === 'range') el.previousElementSibling.textContent = value + '%';
        updateSettings({[key]:value});
    });
    dialog.addEventListener('change', e => {
        if (e.target.dataset.setting === 'sfx') sound.play('meow');
    });

    for (const node of document.querySelectorAll('[data-icon]')) node.outerHTML = ui.icon(node.dataset.icon);
    updateSettings({});
    refreshHome();
    DizzyArt.ready.then(ok => {
        for (const button of home.querySelectorAll('[data-action="play"],[data-action="daily"],[data-action="levels"]')) {
            button.disabled = !ok;
        }
        if (panel === 'help') dialog.querySelector('[data-action="watch"]').disabled = !ok;
        if (!ok) setText(byId('load-note'), 'The cats couldn’t load. Reload to try again.');
    });
})();
