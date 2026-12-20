// All menu and dialog markup is built from game-owned copy and typed save data.
(() => {
    'use strict';
    const paths = {
        key: '<circle cx="7" cy="15" r="5"/><path d="m11 12 9-9m-4 4 4 4m-2-6 3 3"/>',
        trail: '<path d="M2 20q2-8 11-8M6 22l4-5m-7-6 4-2"/><path fill="currentColor" d="m16 2 2 4 4 1-3 3 .5 4-3.5-2-4 2 .8-4-3-3 4-.8z"/>',
        play: '<path fill="currentColor" stroke="none" d="M4.5 4.8Q4.5 1 8 2.8L21 10.3Q23.8 12 21 13.8L8 21.3Q4.5 23 4.5 19.3Z"/>',
        pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
        sound: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 9q3 3 0 6m3-10q6 7 0 14"/>',
        mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m17 10 5 5m0-5-5 5"/>',
        settings: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="m9.2 1-.8 3-2 .95-3-.6L.7 9l2.2 2.2v2L.7 15.4 3.4 20l3-.66 2 1 .8 2.7h5.6l.8-2.7 2-1 3 .66 2.7-4.6-2.2-2.2v-2L23.3 9l-2.7-4.65-3 .6-2-.95-.8-3ZM16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0"/>',
        help: '<path stroke-width="3.5" d="M6.5 7.5C7.5.7 18 1.4 18 7.1c0 4.6-6 4-6 8M12 21v-.2"/>',
        map: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
        book: '<path d="M12 6Q7 2 2 4v15q4-1.7 10 2 5-3.5 10-2V4q-5-2-10 2v15M5 9l3 1m-3 3 3 1m8-4 3-1m-3 5 3-1"/>',
        medal: '<circle cx="12" cy="9" r="7"/><path d="m6 14-2 8 5-2 3 2 3-2 5 2-2-8"/><path fill="currentColor" stroke-width="1" d="m12 5.3 1.1 2.3 2.7.4-2 1.8.5 2.5-2.3-1.2-2.3 1.2.5-2.5L8.2 8l2.7-.4z"/>',
        calendar: '<rect x="2" y="4.5" width="20" height="17" rx="4"/><path d="M3 9h18M7 2v4m10-4v4"/><path fill="currentColor" stroke-width="1" d="m12 11.5 1.1 2.3 2.7.4-2 1.8.5 2.5-2.3-1.2-2.3 1.2.5-2.5-2-1.8 2.7-.4z"/>',
        cat: '<path d="M3 10 3 3l6 3q3-1 6 0l6-3v7C27 26-3 26 3 10Z"/><path d="M8 12v1m8-1v1m-4 3h.1"/>',
        star: '<path fill="currentColor" stroke-width="1.6" d="M11 2.6Q12 .4 13 2.6L15.6 8l5.5.7q2.4.3.4 2.3l-4 4 .9 5.1Q19 23 17 21.5l-5-2.6-5 2.6Q5 23 5.4 20l1-5-4-4q-2-2 .5-2.3L8.5 8z"/>',
        crown: '<path fill="currentColor" stroke-width="1.6" d="M2 6.5 7.5 11 12 3l4.5 8L22 6.5 20 17H4ZM5 20.5h14"/>',
        close: '<path stroke-width="3" d="m6 6 12 12M6 18 18 6"/>',
        lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        retry: '<path d="M4 10a8.5 8.5 0 1 1 .6 6M3 4v7h7"/>',
        home: '<path d="M2 11 12 2l10 9m-18-1v11h6v-7h4v7h6V10"/>',
        next: '<path d="M3 12h18m-8-8 8 8-8 8"/>',
        check: '<path stroke-width="3" d="m4 12 5 5L20 6"/>',
        loop: '<path d="M21 17C11 24 2 20 2 12 2 1 20 1 20 10c0 5-6 6-6 2m2-1-2-1-2 2"/>',
        storm: '<path d="M6 17C-1 17 0 7 6 8c2-8 13-7 13 2 5 0 5 7-1 7m-5-6-3 5h4l-3 6"/>',
    };
    const icon = name => `<svg aria-hidden="true" class="icon icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
    const btn = (action, label, symbol, cls = 'secondary') =>
        `<button data-action="${action}" class="${cls}">${symbol ? icon(symbol) : ''}${label}</button>`;
    const round = (action, label, symbol) =>
        `<button data-action="${action}" class="round" title="${label}" aria-label="${label}">${icon(symbol)}</button>`;
    const num = x => x.toLocaleString('en-US');
    // The HUD ticks whole seconds. Round the finish up to a tenth so a
    // fraction over the star goal never appears to be a tied time.
    function clock(seconds, precise = false) {
        const ticks = precise ? Math.ceil(seconds * 10) : Math.floor(seconds + 1e-9) * 10;
        const minutes = Math.floor(ticks / 600);
        const rest = String(Math.floor(ticks / 10) % 60).padStart(2,'0');
        return minutes + ':' + rest + (precise ? '.' + ticks % 10 : '');
    }
    const stars = n => `<span class="stars" aria-label="${n} of 3 stars">${[1,2,3].map(i =>
        `<i class="${i <= n ? 'earned' : ''}">${icon('star')}</i>`).join('')}</span>`;
    const portrait = id => `<canvas width="240" height="240" data-portrait="${id}" aria-label="${DizzySim.types[id].name}"></canvas>`;
    const title = (heading, kicker = '') => `<header>${kicker ? `<p class="kicker">${kicker}</p>` : ''}
        <h2 id="panel-title">${heading}</h2></header>`;
    const { campaignLength } = DizzySim;
    const chapterNames = ['Starfall Hills', 'Willow Woods', 'Ember Range', 'Moonlit Coast', 'The Astral Vale'];
    const scene = n => DizzyWorlds.scenes[Math.floor((n - 1) / 5) % DizzyWorlds.scenes.length];
    const levelName = n => n > campaignLength ? `Wave ${n - campaignLength}` : `Level ${n}`;

    const towns = ['Sunwheel Village','Cherrybell Fair','Fernbrook','Willow Hollow','Rosebud Canyon',
        'Ember Springs','Beacon Bay','Moonwhisker Isle','Snowbell Village','Starfall Keep'];
    const townFor = n => Math.floor((Math.min(n,campaignLength)-1)/10);
    const postcard = (page, locked=false, ready=false) => `<div class="postcard">
        <canvas class="town-view" width="1260" height="500" data-place="${page}" aria-label="${towns[page]}"></canvas>
        ${ready ? btn('unlock','Unlock town','key','primary') :
            locked ? '<span class="gate">' + icon('lock') + '</span>' : ''}</div>`;

    function levels(p, page=townFor(p.nextLevel)) {
        const first = page*10 + 1;
        const locked = page >= p.openTowns;
        const ready = p.pendingTown && page === p.openTowns;
        const play = p.nextLevel < first+10 ? p.nextLevel : first;
        const go = !locked ? btn('start-town',levelName(play),'play','primary') :
            ready ? '' : `<p class="waiting">${icon('lock')} Finish ${towns[page-1]} first</p>`;
        const nav = towns.map((name,i) => {
            const range = `${i*10+1}–${i*10+10}`;
            const state = i < p.openTowns ? 'open' : i === p.openTowns && p.pendingTown ? 'ready' : 'locked';
            return `<button data-action="town" data-town="${i}" class="${state}" title="${name} · ${range}"
                aria-label="${name}, levels ${range}, ${state}" aria-current="${page === i ? 'page' : 'false'}">${i+1}</button>`;
        }).join('');
        return title(towns[page], `${chapterNames[Math.floor(page/2)]} · ${first}–${first+9}`) +
            `<nav class="towns" aria-label="Towns">${nav}</nav>${postcard(page,locked,ready)}
            <div class="chapter-page">${chapter(p, page)}</div>${go}`;
    }

    function chapter(p, page) {
        let earned = 0;
        const rows = Array.from({length: 2}, (_, i) => {
            const [id, name] = scene(page * 10 + 5 * i + 1);
            const end = page * 10 + (i + 1) * 5;
            const bosses = DizzySim.roster(end).map(id => DizzySim.types[id]).filter(type => type.isBoss);
            const label = bosses.length > 1 ? `${bosses.length} bosses` : end <= p.nextLevel ? bosses[0].name : 'Boss';
            const buttons = Array.from({ length: 5 }, (_, j) => {
                const n = end - 4 + j, locked = p.nextLevel < n || page >= p.openTowns;
                const record = p.levels[n];
                earned += record?.stars || 0;
                const status = locked ? 'Locked' : record ?
                    `${record.stars} ${record.stars === 1 ? 'star' : 'stars'}, ${num(record.score)} points` : 'Play';
                const title = `Level ${n}${n === end ? ', ' + (bosses.length > 1 ? label : 'boss') : ''}, ${status}`;
                return `<button data-action="level" data-level="${n}" aria-label="${title}" title="${title}"
                    ${locked ? 'disabled' : ''} class="${n === end ? 'boss' : ''} ${!locked && n === p.nextLevel ? 'current' : ''}">
                    ${n}${locked ? icon('lock') : stars(record?.stars || 0)}</button>`;
            });
            return `<section class="chapter" data-scene="${id}" style="background-image:url(${DizzyWorlds.art[id]})">
                <h3>${name}<span>${icon('crown')} ${label}</span></h3>
                <div class="levels">${buttons.join('')}</div></section>`;
        });
        const endless = p.nextLevel > campaignLength ?
            btn('play', `Endless<span> · ${levelName(p.nextLevel)}</span>`, 'play', 'endless') : '';
        return `<p class="chapter-name" aria-live="polite">Town ${page+1}${endless}
            <span>${icon('star')} ${earned} / 30</span></p>` + rows.join('');
    }

    function dex(p) {
        const count = Object.keys(p.dex).length;
        const types = Object.values(DizzySim.types);
        const first = new Map();
        for (let n = 1; n <= campaignLength && first.size < types.length; n++) {
            for (const id of DizzySim.roster(n)) if (!first.has(id)) first.set(id, n);
        }
        return title('Catdex', `${count} / ${types.length} discovered · ${num(p.total)} caught`) +
            `<div class="dex">${types.map(type => {
                const n = p.dex[type.id];
                return `<div class="specimen ${n ? '' : 'unknown'}">
                    ${portrait(type.id)}
                    <strong>${n ? type.name : '???'}</strong>
                    <small>${n ? `${num(n)} caught` : first.has(type.id) ? levelName(first.get(type.id)) : 'Endless'}</small>
                </div>`;
            }).join('')}</div>`;
    }

    function medals(p) {
        const count = p.medals.filter(m => m.unlocked).length;
        const next = p.nextRank ? `${p.nextRank.min - p.total} more catches to ${p.nextRank.name}` : 'Highest rank';
        return title('Medals', `${count} / ${p.medals.length} earned`) +
            `<p class="rank"><b>${p.rank.name}</b> · ${next}</p>
             <ul class="list">${p.medals.map(m => `<li class="${m.unlocked ? 'earned' : 'locked'}">
                ${icon(m.unlocked ? 'medal' : 'lock')}<div><strong>${m.name}</strong><small>${m.desc}</small></div>
             </li>`).join('')}</ul>`;
    }

    function daily(p, key) {
        const record = p.daily(key);
        const date = new Date(key).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
        const roster = DizzySim.roster(1,key);
        return title('Daily Challenge', date) + `
            <div class="lineup">${roster.map(portrait).join('')}</div>
            <p>Catch all five in one round. A new group arrives at midnight UTC.</p>
            <div class="summary">${stars(record.stars)}<strong>Best today · ${num(record.score)}</strong></div>
            ${btn('daily-play', record.score ? 'Play again' : 'Play daily','play','primary')}`;
    }

    function help() {
        const tips = [
            ['loop','Hold and circle a cat.'],
            ['star','Keep going till every dot lights up.'],
            ['shield','Shield up? Watch for a swipe!'],
            ['storm','Keep clouds out of your loops.'],
        ];
        return title('How to play') + `<ul class="list tips">${tips.map(([symbol,text]) =>
            `<li>${symbol === 'shield' ? '<canvas class="icon shield" width="84" height="84" aria-hidden="true"></canvas>' : icon(symbol)}<strong>${text}</strong></li>`).join('')}</ul>` +
            btn('watch','Show me','play','primary') +
            '<button data-action="powers" class="secondary"><canvas data-pickup="catnip" aria-hidden="true"></canvas>Meet the power-ups</button>' +
            `<details class="keys"><summary>Keyboard</summary><p>Arrows pick a cat. Hold Space to loop.<br>X takes a treat. P pauses.</p></details>`;
    }

    function powers() {
        const items = DizzySim.powers;
        const guide = {
            catnip: `Slows cats and stops attacks for ${items.catnip.duration} seconds.`,
            twin: `Fills two dots per loop for ${items.twin.duration} seconds.`,
            bell: `Stops attacks for ${items.bell.duration} seconds.`,
            clock: `Gives you ${items.clock.bonus} more seconds to earn the time star.`,
        };
        return title('Power-ups') + '<p>Tap one or circle it!</p>' +
            `<ul class="list">${Object.entries(guide).map(([id,tip]) =>
                `<li><canvas width="64" height="64" data-pickup="${id}" aria-hidden="true"></canvas>
                    <div><strong>${items[id].name}</strong>${tip}</div></li>`).join('')}</ul>` +
            btn('help','Back','next','primary');
    }

    const trails = p => DizzyTreasure.book(p);

    function settings(p) {
        const s = p.settings;
        const range = (key,label) => `<label class="range">${label}<output>${s[key]}%</output>
            <input type="range" min="0" max="100" step="1" aria-label="${label}" data-setting="${key}" value="${s[key]}"></label>`;
        const toggle = (key, label) => `<label class="toggle">${label}<input type="checkbox" data-setting="${key}" ${s[key] ? 'checked' : ''}></label>`;
        return title('Settings') + toggle('muted','Mute all sound') + range('music','Music') + range('sfx','Sound effects') +
            toggle('reducedMotion','Reduce motion') +
            toggle('assist',`<span>Assist mode<small>Tap a cat. Hold ${icon('loop')} to circle.</small></span>`) + `<p class="footnote">${p.persistent ? 'Progress saves on this device.' : 'Storage unavailable. Progress lasts for this session.'}</p>` +
            btn('close','Done','check','primary');
    }

    const levelTitle = sim => sim.dailyKey ? 'Daily Challenge' :
        (sim.level > campaignLength ? 'Endless · ' : '') + levelName(sim.level);
    function pause(sim,p) {
        const trail = DizzyRenderer.trails.find(t => t.id === p.trail) || DizzyRenderer.trails[0];
        return title('Paused', levelTitle(sim)) +
            `<div class="summary">${sim.caught} / ${sim.cats.length} caught · ${num(sim.score)} points</div>` +
            `<div class="pause-trail" data-trail="${trail.id}">
                <canvas width="480" height="162" aria-hidden="true"></canvas>
                <span><span class="sr-only">Current trail </span>${trail.name}</span>
            </div>` +
            btn('resume','Resume','play','primary');
    }

    const link = (action,label,symbol) => `<button data-action="${action}">
            <span class="round">${icon(symbol)}</span>${label}</button>`;
    function pauseNav() {
        return `<nav class="result-actions" aria-label="More options">
            ${link('home','Home','home')}${link('retry','Restart','retry')}${link('trails','Trails','trail')}
            ${link('help','Help','help')}${link('settings','Settings','settings')}</nav>`;
    }

    function resultNav(sim) {
        return `<nav class="result-actions" aria-label="More options">${link('home','Home','home')}
            ${sim.dailyKey ? '' : link('retry','Reset','retry') + link('levels','Map','map')}</nav>`;
    }

    function advance(sim,p,style='primary') {
        const next = sim.level === campaignLength ? (p.nextLevel > campaignLength + 1 ? 'Resume endless' : 'Play endless') :
            sim.level > campaignLength ? 'Next wave' : sim.level % 10 === 0 ? 'Next town' : 'Next level';
        return btn('next',next,style === 'primary' ? 'next' : '',style);
    }

    function results(sim, earned, p) {
        const end = !sim.dailyKey && sim.level === campaignLength;
        const milestone = !sim.dailyKey && sim.level <= campaignLength && sim.level % 10 === 0;
        const place = townFor(sim.level);
        const chest = p.chest;
        const ready = !sim.dailyKey && !earned.claimed && (chest.available || chest.pending);
        const honors = [...earned.medals];
        if (earned.rank) honors.unshift({
            name: 'Rank up · ' + earned.rank.name,
            reason: `Caught ${earned.rank.min} cats in all.`,
        });
        const medals = honors.length ?
            `<ul class="awards">${honors.map(({name,reason}) =>
                `<li>${icon('medal')}<div><strong>${name}</strong><small>${reason}</small></div></li>`
            ).join('')}</ul>` : '';
        const time = clock(sim.elapsed, true);
        const heading = end ? 'Journey complete!' : milestone ? towns[place] : sim.dailyKey ? 'Daily complete!' : 'All caught!';
        const subtitle = end ? towns[place] : levelTitle(sim) + (milestone ? ' · Town complete!' : '');
        return round('settings','Settings','settings') + title(heading, subtitle) + `
            ${milestone ? postcard(place) : ''}
            <div class="rating">${stars(sim.stars)}</div>
            <div class="points">${num(sim.score)} points${earned.newBest ? '<small>Personal best</small>' : ''}</div>
            <div class="goals">
                <div>${icon('star')} ${sim.caught === 1 ? 'Boss caught' : 'All ' + sim.caught + ' caught'}
                    <span class="captures">${sim.cats.map(c => portrait(c.id)).join('')}</span>
                </div>
                <div class="${sim.breaks ? 'missed' : ''}">${icon('star')} No line breaks <span>${sim.breaks || icon('check')}</span></div>
                <div class="${sim.elapsed > sim.par ? 'missed' : ''}">${icon('star')} Finish by ${clock(sim.par)} <span>${time}</span></div>
            </div>
            ${medals}
            ${end ? `<p class="finale">${icon('crown')} ${campaignLength} levels · ${p.stars} / ${3 * campaignLength} stars</p>` : ''}
            ${!sim.dailyKey && (!earned.claimed || !chest.available) ? DizzyTreasure.meter(chest,earned.chestGain) : ''}
            ${ready ? DizzyTreasure.opener(chest) : sim.dailyKey ? btn('retry','Play again','retry','primary') : advance(sim,p)}`;
    }

    window.DizzyPanels = { icon, num, clock, scene, levelName, levelTitle, levels, trails, dex, medals, help, powers, settings, daily, pause, pauseNav, results, resultNav, advance };
})();
