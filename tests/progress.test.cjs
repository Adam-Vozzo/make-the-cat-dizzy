const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../src/progress.js'), 'utf8');
const types = { ginger: { id: 'ginger' }, maine: { id: 'maine', isBoss: true } };
function profile(data = {}, options, storage, catalog = types) {
    const window = {
        DizzySim: { types: catalog, campaignLength: 100 },
        localStorage: storage || {
            getItem: key => data[key] ?? null,
            setItem: (key, value) => { data[key] = String(value); },
        },
    };
    vm.runInNewContext(source, { window });
    return window.DizzyProgress.create(options);
}

const catchCat = (p, type = types.ginger) => p.event({ type: 'capture', cat: { type } }, {});
const clear = (p, level, score, stars, breaks = 0, dailyKey = '') =>
    p.event({ type: 'complete' }, { level, score, stars, breaks, dailyKey });
const has = (earned, id) => earned.medals.some(m => m.id === id && m.unlocked);

test('continues after a legacy clear and preserves collections, records and preferences', () => {
    const data = {
        mtcd_achievements: '["combo_5","combo_5","unknown"]',
        mtcd_catdex: '{"ginger":9}', mtcd_streak: '4', mtcd_best: '9000',
        mtcd_max_level: '6', mtcd_daily_foo: '135', mtcd_ach_totalCaptures: '24',
        mtcd_muted: '1', mtcd_music_volume: '25', mtcd_sfx_volume: '0',
    };
    const p = profile(data, { reducedMotion: true });
    assert.equal(p.nextLevel, 7);
    assert.equal(p.stars, 0);
    assert.equal(p.total, 9);
    assert.equal(p.medals.filter(m => m.unlocked).length, 1);
    assert.equal(p.daily('foo').score, 135);
    assert.deepEqual({ ...p.settings }, { assist: false, muted: true, sfx: 0, music: 25, reducedMotion: true });
    assert.equal(p.nextRank.min, 10);
    const earned = catchCat(p, types.maine);
    assert.equal(earned.rank.name, 'Ranger');
    assert.equal(p.rank.name, 'Ranger');
    assert.ok(has(earned, 'full_house'));
    assert.ok(has(earned, 'persistent_pointer'));
    assert.ok(has(earned, 'boss_slayer'));
    assert.equal(profile(data).total, 10);
    clear(p, 7, 4000, 2);
    const saved = profile(data);
    assert.equal(saved.streak, 5);
    assert.equal(saved.best, 9000);
    assert.equal(saved.nextLevel, 8);
    assert.equal(saved.stars, 2);
});

test('campaign records preserve the highest score and stars independently', () => {
    const data = {};
    const p = profile(data);
    assert.equal(p.nextLevel, 1);
    assert.equal(clear(p, 1, 800, 2).newBest, true);
    assert.equal(clear(p, 1, 700, 3).newBest, false);
    assert.equal(clear(p, 1, 900, 1, 1).newBest, true);
    assert.equal(clear(p, 1, 900, 2, 1).newBest, false);
    assert.deepEqual({ ...p.levels[1] }, { score: 900, stars: 3 });
    assert.equal(p.streak, 0);
    const earned = clear(p, 2, 9100, 2);
    assert.ok(has(earned, 'score_10000'));
    const saved = profile(data);
    assert.equal(saved.best, 10000);
    assert.equal(saved.stars, 5);
    assert.equal(saved.nextLevel, 3);
});

test('all 100 stages count toward 300 stars and endless waves start after the finale', () => {
    const data = {};
    const p = profile(data);
    for (let n = 1; n <= 19; n++) clear(p, n, 2500, 3);
    const earned = clear(p, 20, 2500, 3);
    for (const id of ['all_stars', 'royal_finish', 'score_50000']) assert.ok(has(earned, id));
    for (let n = 21; n <= 99; n++) {
        const won = clear(p, n, 2500, 3);
        if (n === 50) assert.ok(has(won, 'halfway'));
    }
    assert.equal(p.nextLevel, 100);
    assert.equal(p.stars, 297);
    assert.ok(has(clear(p, 100, 2500, 2), 'finale'));
    assert.equal(profile(data).nextLevel, 101);
    clear(p, 101, 2500, 3);
    assert.equal(p.stars, 299);
    assert.ok(has(clear(p, 100, 1500, 3), 'night_sky'));
    clear(p, 4, 1200, 3);
    const saved = profile(data);
    assert.equal(saved.nextLevel, 102);
    assert.equal(saved.stars, 300);
    assert.equal(saved.best, 252500);
    assert.equal(data.mtcd_max_level, '100');
});

test('the original 60-star medal still requires all stars on levels 1–20', () => {
    const p = profile();
    for (let n = 1; n <= 21; n++) clear(p, n, 500, n <= 3 ? 2 : 3);
    assert.equal(p.stars, 60);
    assert.ok(!has(p, 'all_stars'));
    for (let n = 1; n <= 3; n++) clear(p, n, 450, 3);
    assert.ok(has(p, 'all_stars'));
});

test('legacy endless scores migrate once, never count as campaign stars and resume after 100', () => {
    const data = {
        mtcd_max_level: '25',
        mtcd_achievements: '["full_house","royal_finish"]',
        mtcd_levels: JSON.stringify({
            20: { stars: 2, score: 100 }, 21: { stars: 3, score: 500 }, 25: { stars: 1, score: 250 },
        }),
    };
    for (let i = 0; i < 3; i++) {
        const p = profile(data);
        assert.equal(p.nextLevel, 21);
        assert.equal(p.stars, 2);
        assert.equal(p.best, 850);
        assert.ok(has(p, 'full_house'));
        assert.ok(has(p, 'royal_finish'));
        assert.equal(p.levels[21], undefined);
        assert.equal(p.levels[25], undefined);
        assert.equal(p.levels[101].score, 500);
        assert.equal(p.levels[105].score, 250);
    }
    assert.equal(data.mtcd_max_level, '20');
    clear(profile(data), 21, 100, 1);
    const continued = profile(data);
    assert.equal(continued.levels[21].score, 100);
    assert.equal(continued.best, 950);
    assert.equal(continued.stars, 3);
    assert.equal(continued.nextLevel, 22);
    for (let n = 22; n <= 100; n++) clear(continued, n, 200, 1);
    assert.equal(profile(data).nextLevel, 106);
});

test('legacy wave unlocks survive interrupted writes and missing score records', () => {
    for (const failedKey of ['mtcd_levels', 'mtcd_max_level']) {
        const data = { mtcd_max_level: '113' };
        const p = profile(data, {}, {
            getItem: key => data[key] ?? null,
            setItem(key, value) {
                if (key === failedKey) throw new Error('Quota');
                data[key] = value;
            },
        });
        assert.equal(p.persistent, false);
        assert.equal(p.nextLevel, 21);
        const reloaded = profile(data);
        assert.equal(reloaded.nextLevel, 21);
        assert.equal(reloaded.stars, 0);
        clear(reloaded, 100, 400, 3);
        assert.equal(profile(data).nextLevel, 194);
    }
});

test('daily records are per UTC day and never advance campaign or change streak', () => {
    const day = '2026-12-20';
    const data = { ['mtcd_daily_' + day]: '1200' };
    const p = profile(data);
    clear(p, 1, 900, 2);
    const daily = clear(p, 19, 1000, 3, 0, day);
    assert.equal(daily.newBest, false);
    assert.ok(has(daily, 'night_watch'));
    assert.equal(clear(p, 19, 50000, 1, 1, day).newBest, true);
    const saved = profile(data);
    assert.deepEqual({ ...saved.daily(day) }, { score: 50000, stars: 3 });
    assert.deepEqual({ ...saved.daily('2026-12-21') }, { score: 0, stars: 0 });
    assert.equal(saved.streak, 1);
    assert.equal(saved.nextLevel, 2);
    assert.equal(saved.best, 900);
    assert.equal(saved.stars, 2);
    assert.equal(saved.levels[19], undefined);
    assert.equal(saved.medals.find(m => m.id === 'score_50000').unlocked, false);
});

test('awards each medal once, including catnip once per affected cat', () => {
    const data = {};
    const p = profile(data);
    const loop = { type: 'loop', combo: 10, multi: 2 };
    const earned = p.event(loop, { perfects: 3 });
    for (const id of ['big_loop', 'combo_5', 'combo_10', 'perfect_three']) assert.ok(has(earned, id));
    assert.equal(profile(data).event(loop, { perfects: 3 }).medals.length, 0);
    const cats = [{}, {}, {}, {}];
    for (let i = 0; i < 2; i++) {
        assert.equal(p.event({ type: 'catnip', cats }, {}).medals.length, 0);
    }
    assert.ok(has(p.event({ type: 'catnip', cats: [{}] }, {}), 'catnip_connoisseur'));
    assert.ok(has(catchCat(p), 'first_catch'));
    assert.equal(catchCat(p).medals.length, 0);
    assert.equal(profile(data).dex.ginger, 2);
});

test('malformed, missing or unexpected save fields do not pollute a session', () => {
    const p = profile({
        mtcd_catdex: '{"ginger":-10,"maine":3,"unknown":500,"__proto__":8}',
        mtcd_achievements: 'oops', mtcd_max_level: '10oops', mtcd_streak: '-8',
        mtcd_sfx_volume: 'Infinity', mtcd_music_volume: '101', mtcd_best: '1e50',
        mtcd_levels: '{"0":{},"__proto__":{"stars":3},"5":{"stars":4},"7":null,"8":3}',
    });
    assert.deepEqual({ ...p.dex }, { maine: 3 });
    assert.equal(p.total, 3);
    assert.equal(p.nextLevel, 1);
    assert.equal(p.best, 0);
    assert.equal(p.streak, 0);
    assert.equal(p.medals.filter(m => m.unlocked).length, 0);
    assert.deepEqual({ ...p.settings }, { assist: false, muted: false, sfx: 70, music: 50, reducedMotion: false });
});

test('preferences are independent and persist at zero and full volume', () => {
    const data = {};
    const p = profile(data, { reducedMotion: true });
    p.configure({ muted: true, music: 0, sfx: '100', reducedMotion: false });
    p.configure({ music: -1, sfx: NaN });
    assert.deepEqual({ ...profile(data, { reducedMotion: true }).settings },
        { assist: false, muted: true, sfx: 100, music: 0, reducedMotion: false });
    const edited = p.configure({ muted: false });
    assert.equal(edited.music, 0);
    assert.equal(edited.sfx, 100);
});

test('finishing in an older tab keeps records earned in another tab', () => {
    const data = {};
    const day = '2026-12-20';
    const paused = profile(data);
    paused.daily(day);
    const other = profile(data);
    catchCat(other, types.maine);
    clear(other, 10, 5000, 3);
    clear(other, 1, 6100, 2, 0, day);
    catchCat(paused);
    clear(paused, 1, 2000, 3);
    assert.equal(clear(paused, 1, 3000, 3, 0, day).newBest, false);
    const p = profile(data);
    assert.equal(p.total, 2);
    assert.ok(has(p, 'boss_slayer'));
    assert.ok(has(p, 'full_house'));
    assert.equal(p.nextLevel, 11);
    assert.equal(p.best, 7000);
    assert.equal(p.stars, 6);
    assert.equal(p.streak, 2);
    assert.deepEqual({ ...p.daily(day) }, { score: 6100, stars: 3 });
});

test('read failures and quota errors still allow captures, records, settings and replay', () => {
    function denied() { throw new Error('Storage denied'); }
    for (const getItem of [denied, () => null]) {
        const p = profile({}, {}, { getItem, setItem: denied });
        p.configure({ muted: true });
        catchCat(p);
        clear(p, 1, 1400, 3);
        clear(p, 10, 1200, 1, 1, '2026-12-20');
        assert.equal(p.persistent, false);
        assert.equal(p.total, 1);
        assert.equal(p.settings.muted, true);
        assert.equal(p.nextLevel, 2);
        assert.equal(p.daily('2026-12-20').score, 1200);
        assert.equal(p.best, 1400);
        assert.equal(p.stars, 3);
    }
});

test('real simulation events fill the Catdex, career and daily records across reloads', () => {
    const sim = require('../src/simulation.js');
    const data = {};
    const open = () => profile(data, {}, undefined, sim.types);
    const day = '2026-12-20';
    let catches = 0;
    let score = 0;
    function play(level, dailyKey = '') {
        const p = open();
        const game = sim.create({ level, dailyKey, width: 1280, height: 720, onEvent: e => p.event(e, game) });
        for (const cat of game.cats) {
            if (game.pickup) game.takePickup();
            const radius = cat.size * 1.32;
            for (let burst=0; !cat.captured && burst<8; burst++) {
                for (let tick=0; cat.rest && tick<300; tick++) game.step(1/120);
                game.down(cat.x+radius, cat.y);
                for (let i=1; i<=20*cat.type.loops && !cat.rest && !cat.captured; i++) {
                    const angle = i*Math.PI/10;
                    game.move(cat.x+radius*Math.cos(angle),cat.y+radius*Math.sin(angle));
                }
                game.up();
            }
        }
        assert.ok(game.complete, 'level ' + level);
        catches += game.caught;
        return game.score;
    }
    for (let n = 1; n <= sim.campaignLength + 1; n++) score += play(n);
    const dailyScore = play(1, day);
    const p = open();
    assert.equal(p.total, catches);
    assert.equal(p.best, score);
    assert.equal(p.nextLevel, 102);
    assert.equal(p.stars, 300);
    assert.equal(p.daily(day).score, dailyScore);
    assert.equal(Object.keys(p.dex).length, Object.keys(sim.types).length);
    assert.ok(has(p, 'full_house'));
    assert.ok(has(p, 'night_watch'));
    assert.ok(has(p, 'combo_10'));
    assert.ok(has(p, 'all_stars'));
    assert.ok(has(p, 'night_sky'));
});

test('a new player can skip the lesson once and remember touch assist', () => {
    const data = {};
    const p = profile(data);
    assert.ok(p.firstPlay);
    p.sawLesson();
    p.configure({assist:true});
    assert.equal(profile(data).firstPlay,false);
    assert.equal(profile(data).settings.assist,true);
    assert.equal(profile({mtcd_max_level:'4'}).firstPlay,false);
});

test('town keys survive leaving after a win, with a separate one-time unlock', () => {
    const data = {};
    let p = profile(data);
    for (let i = 1; i <= 10; i++) {
        assert.equal(p.openTowns,i);
        assert.equal(p.unlockTown(i),false);
        clear(p,i*10,100,2);
        p = profile(data);
        assert.equal(p.openTowns,i);
        assert.equal(p.pendingTown,i<10);
        assert.equal(p.unlockTown(i+1),false);
        assert.equal(p.unlockTown(i),i<10);
        assert.equal(p.unlockTown(i),false);
        p = profile(data);
        assert.equal(p.pendingTown,false);
    }
    assert.equal(p.nextLevel,101);
    assert.equal(profile({mtcd_levels:'{"maxLevel":40,"campaignLength":100}'}).openTowns,5);
});

const trails = [
    { id: 'honey', rarity: 'common', stars: 0 },
    { id: 'bubblegum', rarity: 'common', stars: 3 },
    { id: 'bluebell', rarity: 'common', stars: 8 },
    { id: 'mint', rarity: 'rare', stars: 15 },
    { id: 'paws', rarity: 'epic' },
    { id: 'aurora', rarity: 'legendary' },
    { id: 'lives', rarity: 'mythic' },
];

test('chests count only new best campaign stars without changing score, ratings or equipment', () => {
    const data = { mtcd_trail: '"bluebell"' };
    const options = { trails, random: () => .99 };
    const p = profile(data, options);
    assert.equal(p.trail, 'honey');
    assert.equal(p.equip('bluebell'), false);
    assert.equal(clear(p, 1, 800, 3, 0, 'today').starGain, 0);
    assert.equal(clear(p, 101, 800, 3).starGain, 0);
    assert.equal(clear(p, 1, 600, 2).starGain, 2);
    assert.equal(p.chest.filled, 2);
    assert.equal(p.openChest(), null);
    assert.equal(clear(p, 1, 500, 3).starGain, 1);
    assert.equal(p.chest.available, 1);
    assert.equal(p.chest.filled, 3);
    const resumed = profile(data, options);
    assert.equal(resumed.owns('bubblegum'), false, 'no automatic ladder unlock on reload');
    assert.equal(resumed.openChest().id, 'lives');
    assert.equal(resumed.trail, 'honey');
    resumed.finishChest();
    assert.equal(resumed.chest.filled, 0);
    assert.equal(resumed.chest.goal, 9);
    assert.equal(clear(resumed, 1, 900, 3).starGain, 0);
    assert.equal(resumed.openChest(), null);
    assert.equal(resumed.stars, 3);
    assert.equal(resumed.best, 1700);
    assert.equal(resumed.equip('lives'), true);
    assert.equal(resumed.equip('unknown'), false);
    assert.equal(profile(data, options).trail, 'lives');
});

test('a roll survives double taps, reloads and stale tabs without losing or re-rolling a trail', () => {
    const data = {};
    const p = profile(data, { trails, random: () => 0 });
    const other = profile(data, { trails, random: () => .99 });
    clear(other, 1, 700, 3);
    clear(other, 3, 700, 3);
    clear(other, 4, 700, 3);
    assert.equal(clear(p, 2, 700, 3).starGain, 3);
    assert.equal(p.chest.available, 2);
    assert.equal(p.openChest().id, 'bubblegum');
    assert.equal(p.openChest().id, 'bubblegum');
    assert.equal(other.openChest().id, 'bubblegum');
    const resumed = profile(data, { trails, random: () => .99 });
    assert.equal(resumed.chest.pending.id, 'bubblegum');
    assert.equal(resumed.chest.available, 1);
    assert.equal(resumed.chest.count, 2);
    assert.equal(resumed.openChest().id, 'bubblegum');
    resumed.finishChest();
    assert.equal(resumed.openChest().id, 'lives');
    p.finishChest();
    assert.equal(profile(data, { trails }).chest.pending.id, 'lives');
    resumed.finishChest();
    assert.equal(other.openChest(), null);
    assert.equal(other.chest.count, 3);
    assert.equal(other.owns('lives'), true);
});

test('legacy players keep their trails and can claim every remaining earned chest once', () => {
    const levels = { campaignLength: 100 };
    for (let n = 1; n <= 4; n++) levels[n] = { stars: 3, score: 200 };
    const data = { mtcd_levels: JSON.stringify(levels), mtcd_trail: '"bluebell"' };
    const p = profile(data, { trails, random: () => .99 });
    assert.equal(p.trail, 'bluebell');
    assert.equal(p.owns('bubblegum'), true);
    assert.equal(p.chest.count, 3);
    assert.equal(p.chest.available, 2);
    assert.equal(p.openChest().id, 'lives');
    p.finishChest();
    assert.equal(p.openChest().id, 'aurora');
    p.finishChest();
    assert.equal(p.openChest(), null);
    clear(p, 5, 200, 3);
    const resumed = profile(data, { trails });
    assert.equal(resumed.owns('mint'), false, 'thresholds are only used on first migration');
    assert.equal(resumed.chest.available, 0);
    assert.equal(resumed.chest.filled, 3);
    assert.equal(resumed.chest.goal, 9);
    assert.equal(resumed.trail, 'bluebell');
});

test('first chest takes three stars, later ones take nine, and surplus stars carry over', () => {
    const data = {};
    const p = profile(data, { trails });
    assert.equal(clear(p, 1, 800, 2).chestGain, 2);
    const first = clear(p, 2, 800, 3);
    assert.equal(first.starGain, 3);
    assert.equal(first.chestGain, 1);
    assert.equal(p.chest.available, 1);
    assert.equal(p.chest.goal, 3);
    p.openChest();
    p.finishChest();
    assert.equal(p.chest.goal, 9);
    assert.equal(p.chest.filled, 2);
    assert.equal(clear(p, 3, 800, 3).chestGain, 3);
    assert.equal(clear(p, 4, 800, 3).chestGain, 3);
    assert.equal(p.chest.filled, 8);
    assert.equal(p.openChest(), null);
    const second = clear(p, 5, 800, 3);
    assert.equal(second.starGain, 3);
    assert.equal(second.chestGain, 1);
    assert.equal(p.chest.filled, 9);
    assert.equal(clear(p, 6, 800, 3).chestGain, 0, 'full bar does not replay its animation');
    const resumed = profile(data, { trails });
    resumed.openChest();
    resumed.finishChest();
    assert.equal(resumed.chest.filled, 5);
    assert.equal(resumed.chest.available, 0);
});

test('old three-star saves retain pending rolls, unopened chests and partial stars once', () => {
    const data = {
        mtcd_levels: JSON.stringify({ campaignLength: 100, 1: { stars: 3 }, 2: { stars: 3 }, 3: { stars: 2 } }),
        mtcd_chests: JSON.stringify({ owned: ['honey', 'aurora'], pending: 'aurora' }),
    };
    const p = profile(data, { trails });
    assert.equal(p.chest.available, 1);
    assert.equal(p.openChest().id, 'aurora');
    p.finishChest();
    const resumed = profile(data, { trails });
    assert.equal(resumed.chest.available, 1);
    assert.notEqual(resumed.openChest().id, 'aurora');
    resumed.finishChest();
    assert.equal(resumed.chest.goal, 9);
    assert.equal(resumed.chest.filled, 2);
    clear(resumed, 4, 400, 3);
    const again = profile(data, { trails });
    assert.equal(again.chest.filled, 5);
    assert.equal(again.chest.available, 0);
    assert.equal(again.stars, 11);
});

test('postgame replay and endless stars fill chests once while daily stars stay separate', () => {
    const data = {};
    const p = profile(data, { trails });
    const other = profile(data, { trails });
    clear(p, 1, 400, 1);
    assert.equal(clear(p, 1, 400, 1).starGain, 0);
    assert.equal(clear(p, 100, 500, 2).starGain, 2);
    p.openChest();
    p.finishChest();
    assert.equal(clear(other, 100, 100, 3).starGain, 3, 'improved replay counts exactly three');
    assert.equal(p.chest.filled, 3);
    assert.equal(clear(p, 1, 200, 1).starGain, 1);
    assert.equal(clear(other, 101, 300, 2).starGain, 2);
    assert.equal(clear(p, 1, 400, 3, 0, 'today').starGain, 0);
    const saved = profile(data, { trails });
    assert.equal(saved.chest.filled, 6);
    assert.equal(saved.chest.goal, 9);
    assert.equal(saved.stars, 4);
    assert.equal(saved.best, 1200);
    assert.equal(saved.nextLevel, 102);
    assert.equal(clear(saved, 101, 300, 3).chestGain, 3);
    assert.equal(saved.chest.available, 1);
    assert.equal(saved.stars, 4);
});

test('each percentile selects its advertised tier and empty tiers redistribute their weight', () => {
    const rolls = { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0 };
    for (let i = 0; i < 100; i++) {
        const samples = [(i + .5) / 100, .99];
        const p = profile({}, { trails, random: () => samples.shift() });
        clear(p, 1, 500, 3);
        const prize = p.openChest();
        rolls[prize.rarity]++;
        if (prize.rarity === 'common') assert.equal(prize.id, 'bluebell');
        if (prize.rarity === 'mythic') {
            assert.equal(p.chest.odds.mythic, 0);
            assert.equal(p.chest.odds.common, 5000 / 98);
        }
    }
    assert.deepEqual(rolls, { common: 50, rare: 27, epic: 14, legendary: 7, mythic: 2 });
});

test('the perfect campaign gives 34 chests and postgame play can collect all 100 trails', () => {
    const options = {
        trails: Array.from({ length: 100 }, (_, n) => ({ id: 'ink' + n, rarity: trails[n % trails.length].rarity })),
        random: () => .999999,
    };
    const data = {};
    const p = profile(data, options);
    const collection = new Set([p.trail]);
    for (let level = 1; level <= 100; level++) clear(p, level, 500, 3);
    assert.equal(p.chest.available, 34);
    for (let n = 0; n < 34; n++) {
        assert.equal(p.chest.goal, n ? 9 : 3);
        collection.add(p.openChest().id);
        p.finishChest();
    }
    assert.equal(collection.size, 35);
    assert.equal(p.chest.filled, 0);
    assert.equal(p.openChest(), null);
    for (let n = 0; n < 195; n++) clear(p, 1, 500, 3);
    assert.equal(p.stars, 300);
    assert.equal(p.chest.available, 65);
    for (let n = 0; n < 64; n++) {
        collection.add(p.openChest().id);
        p.finishChest();
    }
    collection.add(p.openChest().id);
    assert.equal(collection.size, 100);
    const resumed = profile(data, options);
    assert.ok(resumed.chest.pending);
    resumed.finishChest();
    assert.equal(resumed.chest.collected, true);
    assert.equal(resumed.chest.count, 100);
    assert.equal(resumed.openChest(), null);
    assert.equal(Object.values(resumed.chest.odds).every(value => value === 0), true);
});

test('players close to the old final chest keep all banked chests and their progress', () => {
    const hundred = Array.from({ length: 100 }, (_, n) => ({ id: 'ink' + n, rarity: 'common' }));
    const levels = { campaignLength: 100 };
    for (let level = 1; level <= 100; level++) levels[level] = { stars: 3 };
    const data = { mtcd_chests: JSON.stringify({ owned: ['ink0'], pending: null }) };
    levels[100].stars = 2;
    const p = profile({ ...data, mtcd_levels: JSON.stringify(levels) }, { trails: hundred });
    assert.equal(p.chest.available, 98);
    for (let n = 0; n < 98; n++) {
        p.openChest();
        p.finishChest();
    }
    assert.equal(p.chest.filled, 5);
    assert.equal(p.chest.goal, 9);
    levels[100].stars = 3;
    const complete = profile({ ...data, mtcd_levels: JSON.stringify(levels) }, { trails: hundred });
    assert.equal(complete.chest.available, 99);
});

test('broken receipts cannot grant unknown trails or make an unowned prize pending', () => {
    const data = { mtcd_chests: '{"owned":["honey","unknown","honey",null],"pending":"bluebell"}' };
    const p = profile(data, { trails });
    assert.equal(p.chest.count, 1);
    assert.equal(p.owns('unknown'), false);
    assert.equal(p.chest.pending, null);
    assert.equal(p.openChest(), null);
});

test('blocked or full storage still preserves the session’s chest and equipment', () => {
    function denied() { throw new Error('Storage denied'); }
    for (const getItem of [denied, key => key === 'mtcd_chests' ? '{"owned":["honey"]}' : null]) {
        const p = profile({}, { trails, random: () => 0 }, { getItem, setItem: denied });
        clear(p, 1, 700, 3);
        assert.equal(p.openChest().id, 'bubblegum');
        assert.equal(p.persistent, false);
        assert.equal(p.chest.pending.id, 'bubblegum');
        assert.equal(p.equip('bubblegum'), true);
        p.finishChest();
        assert.equal(p.openChest(), null);
        assert.equal(p.trail, 'bubblegum');
        assert.equal(p.chest.count, 2);
    }
});
