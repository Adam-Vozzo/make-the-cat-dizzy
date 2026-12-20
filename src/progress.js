// Save data uses the original mtcd_* keys. Keep gameplay state in memory so
// blocked storage, private browsing and failed writes never cost a play session.
(function () {
    'use strict';

    const { campaignLength } = window.DizzySim;
    const originalLength = 20;
    const ranks = [
        { min: 0, name: 'Cadet' },
        { min: 10, name: 'Ranger' },
        { min: 30, name: 'Sergeant' },
        { min: 60, name: 'Captain' },
        { min: 100, name: 'Master Ranger' },
        { min: 200, name: 'Legend' },
    ];

    const medals = [
        ['first_catch', 'First Catch', 'Catch your first cat.', 'Caught your first cat.'],
        ['flawless_level', 'Flawless', 'Clear a level without a line break.', 'Finished without a line break.'],
        ['big_loop', 'Big Loop Energy', 'Circle two or more cats in a single loop.', 'Circled two or more cats at once.'],
        ['perfect_three', 'Perfect Circles', 'Draw three perfect loops in one level.', 'Drew three perfect circles.'],
        ['combo_5', 'On a Roll', 'Build a 5× combo.', 'Reached a 5× combo.'],
        ['combo_10', 'Unstoppable', 'Build a 10× combo.', 'Reached a 10× combo.'],
        ['catnip_connoisseur', 'Catnip Connoisseur', 'Slow five cats with catnip.', 'Slowed five cats with catnip.'],
        ['night_watch', 'Night Watch', 'Finish a daily challenge.', 'Finished the daily challenge.'],
        ['reach_level_5', 'Cat Wrangler', 'Unlock level 5.', 'Unlocked level 5.'],
        ['boss_slayer', 'Boss Slayer', 'Catch a boss cat.', 'Caught a boss cat.'],
        ['persistent_pointer', 'Persistent Pointer', 'Catch 25 cats in total.', 'Caught 25 cats in all.'],
        ['score_10000', 'High Roller', 'Earn 10,000 points across levels.', 'Earned 10,000 points in all.'],
        ['score_50000', 'Starlight Virtuoso', 'Earn 50,000 points across levels.', 'Earned 50,000 points in all.'],
        ['full_house', 'Full House', 'Meet every cat in the Catdex.', 'Caught every kind of cat.'],
        ['royal_finish', 'Royal Finish', 'Complete level 20.', 'Finished level 20.'],
        ['all_stars', 'Constellation', 'Earn all 60 stars in levels 1–20.', 'Got all 60 stars in levels 1–20.'],
        ['halfway', 'High Moon', 'Beat the boss on level 50.', 'Beat the boss on level 50.'],
        ['finale', 'Total Eclipse', `Complete level ${campaignLength}.`, `Finished level ${campaignLength}.`],
        ['night_sky', 'A Sky Full of Stars', `Earn all ${3 * campaignLength} campaign stars.`, `Got all ${3 * campaignLength} stars!`],
    ];

    function integer(value, fallback = 0, max = Number.MAX_SAFE_INTEGER) {
        if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
        return Number.isSafeInteger(value) && value >= 0 && value <= max ? value : fallback;
    }

    const weights = { common: 50, rare: 27, epic: 14, legendary: 7, mythic: 2 };
    const rarities = Object.keys(weights);
    const firstChest = 3, nextChest = 9;
    const costOf = count => count ? firstChest + (count - 1) * nextChest : 0;

    // Earlier saves earned a chest every three stars, except the final six.
    // Convert whole chests to their new cost and retain any partial stars.
    function legacyCredit(stars) {
        const complete = stars === 3 * campaignLength;
        const earned = complete ? campaignLength - 1 : Math.min(campaignLength - 2, Math.floor(stars / 3));
        return costOf(earned) - (complete ? stars : 3 * earned);
    }

    function create({ reducedMotion = false, trails = [], random = Math.random } = {}) {
        let persistent = true;
        function read(key) {
            try {
                return window.localStorage.getItem('mtcd_' + key);
            } catch {
                persistent = false;
                return null;
            }
        }

        function parse(key) {
            try { return JSON.parse(read(key)); }
            catch { return null; }
        }

        function save(key, value) {
            try {
                window.localStorage.setItem('mtcd_' + key, JSON.stringify(value));
                return true;
            } catch {
                persistent = false;
                return false;
            }
        }

        const motion = read('reduced_motion');
        const settings = {
            muted: read('muted') === '1',
            assist: read('assist') === '1',
            sfx: integer(read('sfx_volume'), 70, 100),
            music: integer(read('music_volume'), 50, 100),
            reducedMotion: motion === '0' || motion === '1' ? motion === '1' : reducedMotion,
        };
        function configure(patch) {
            for (const [key, storageKey] of Object.entries({
                sfx: 'sfx_volume', music: 'music_volume', muted: 'muted', reducedMotion: 'reduced_motion', assist: 'assist',
            })) {
                if (!(key in patch)) continue;
                if (typeof settings[key] === 'boolean') {
                    if (typeof patch[key] !== 'boolean') continue;
                    settings[key] = patch[key];
                } else {
                    settings[key] = integer(patch[key], settings[key], 100);
                }
                save(storageKey, Number(settings[key]));
            }
            return settings;
        }

        const ids = Object.keys(window.DizzySim.types);
        const dex = {};
        let total = 0, lifetime = 0;
        // Read back before saving. A player can leave one tab paused, beat a
        // challenge in a second tab, then return to finish the earlier game.
        function mergeCats() {
            const counts = parse('catdex');
            for (const id of ids) {
                const count = integer(counts?.[id], 0, 1e9);
                const previous = dex[id] || 0;
                if (count <= previous) continue;
                dex[id] = count;
                total += count - previous;
            }
            // Older builds let players clear the Catdex without resetting medals.
            lifetime = Math.max(lifetime, total, integer(read('ach_totalCaptures'), 0, 1e10));
        }
        mergeCats();
        let slowed = integer(read('ach_catnipped'), 0, 1e10);
        const seen = new WeakSet();
        const awards = medals.map(([id, name, desc, reason]) => ({ id, name, desc, reason, unlocked: false }));
        const byId = new Map(awards.map(m => [m.id, m]));
        function mergeMedals() {
            const ids = parse('achievements');
            if (!Array.isArray(ids)) return;
            for (const id of ids) if (byId.has(id)) byId.get(id).unlocked = true;
        }
        mergeMedals();
        const rankIndex = () => ranks.filter(r => total >= r.min).length - 1;

        // Old saves only recorded the highest level cleared and the best run.
        // Don't invent star ratings for those clears or erase the old high score.
        const levels = {};
        let lastClear = 0, lastWave = 0, openTowns = 1;
        let lessonSeen = read('lesson') === '1';
        const townCount = campaignLength / 10;
        const reachable = () => Math.min(townCount, 1 + Math.floor(lastClear/10));
        // A completed tenth stage earns the key. Opening the gate is a
        // separate saved action so leaving at the celebration never skips it.
        function unlockTown(index) {
            mergeCampaign();
            if (index !== openTowns || openTowns >= reachable()) return false;
            openTowns++;
            saveCampaign();
            return true;
        }
        let streak = integer(read('streak'), 0, 1e9);
        let best = integer(read('best'), 0, 1e15);
        let points = 0;
        let stars = 0;
        // Extra chest stars never count toward the map, medals or scores.
        // Save them alongside best ratings so a replay can't be counted twice.
        let chestCredit = 0;
        function personalBest(previous, attempt) {
            // A faster run can improve the score without losing a flawless star.
            return {
                score: Math.max(previous?.score || 0, attempt.score),
                stars: Math.max(previous?.stars || 0, attempt.stars),
            };
        }
        function mergeLevel(n, result) {
            const previous = levels[n];
            levels[n] = personalBest(previous, result);
            points += levels[n].score - (previous?.score || 0);
            if (n <= campaignLength) {
                stars += levels[n].stars - (previous?.stars || 0);
                lastClear = Math.max(n, lastClear);
            } else {
                lastWave = Math.max(n - campaignLength, lastWave);
            }
            best = Math.max(points, best);
        }
        function saveCampaign() {
            // Keep the format marker and migrated records in the same atomic
            // write. A quota failure must never shift the old waves twice.
            if (save('levels', { ...levels, campaignLength, maxLevel: lastClear, wave: lastWave, openTowns,
                chestVersion: 2, chestCredit })) {
                save('max_level', lastClear);
            }
        }
        function mergeCampaign(initial = false) {
            const records = parse('levels');
            const legacy = !records || records.campaignLength !== campaignLength;
            const limit = legacy ? originalLength : campaignLength;
            const highest = integer(legacy ? read('max_level') : records.maxLevel, 0, 1e6);
            lastClear = Math.max(lastClear, Math.min(highest, limit));
            lastWave = Math.max(lastWave, legacy ? highest - limit : integer(records.wave, 0, 1e6));
            for (const [key, value] of Object.entries(records && typeof records === 'object' &&
                    !Array.isArray(records) ? records : {})) {
                const n = integer(key, 0, 1e6);
                const rating = integer(value?.stars, 0, 3);
                if (!n || String(n) !== key || !rating) continue;
                // Endless wave 1 used to be level 21. Keep its score but
                // leave every stage of the new campaign open to earn afresh.
                if (legacy && n > limit) lastClear = Math.max(lastClear, limit);
                const level = n <= limit ? n : campaignLength + n - limit;
                mergeLevel(level, { stars: rating, score: integer(value.score, 0, 1e9) });
            }
            // Older editions had no gate. Preserve every previously playable level.
            const opened = integer(records?.openTowns, initial ? reachable() : openTowns, townCount);
            openTowns = Math.max(openTowns, Math.ceil(lastClear/10), Math.min(opened, reachable()));
            const migrate = initial && stars > 0 && records?.chestVersion === undefined;
            const credit = migrate ? legacyCredit(stars) : integer(records?.chestCredit, 0, 1e9);
            chestCredit = Math.max(chestCredit, credit);
            return migrate || (legacy && lastWave > 0);
        }
        if (mergeCampaign(true)) saveCampaign();

        // Only the old, deterministic ladder has .stars thresholds. Snapshot
        // it once, even for new players, before they earn any more stars.
        const catalog = new Map(trails.map(t => [t.id, t]));
        const rarityOf = t => rarities.includes(t.rarity) ? t.rarity : 'common';
        const starter = trails[0]?.id;
        const owned = new Set(starter ? [starter] : []);
        const owns = id => owned.has(id);
        let pending = null, unsaved = false;
        function saveCollection() {
            // Save the prize and its receipt together before the reel starts.
            unsaved = !save('chests', { owned: [...owned], pending: pending?.id || null });
        }
        function mergeCollection(initial = false) {
            const saved = parse('chests');
            if (Array.isArray(saved?.owned)) {
                for (const id of saved.owned) if (catalog.has(id)) owned.add(id);
                if (!unsaved) pending = saved.pending !== starter && owns(saved.pending) ?
                    catalog.get(saved.pending) : null;
            } else if (initial && catalog.size) {
                for (const t of trails) if (t.stars <= stars) owned.add(t.id);
                saveCollection();
            }
        }
        mergeCollection(true);
        const preference = parse('trail');
        let trail = owns(preference) ? preference : starter;
        function equip(id) {
            if (!owns(id)) return false;
            trail = id;
            save('trail', id);
            return true;
        }

        // Owned trails (including an interrupted reveal) are already paid.
        // A surplus rolls into the following meter when the chest is opened.
        function chestMeter() {
            mergeCollection();
            const paid = Math.max(0, owned.size - 1);
            const balance = Math.max(0, stars + chestCredit - costOf(paid));
            const goal = paid ? nextChest : firstChest;
            const ready = balance < goal ? 0 : 1 + Math.floor((balance - goal) / nextChest);
            const available = Math.min(ready, catalog.size - owned.size);
            const collected = owned.size === catalog.size;
            const filled = collected ? goal : Math.min(goal, balance);
            return { available, filled, goal, count: owned.size, pending, collected };
        }
        function chest() {
            mergeCampaign();
            const meter = chestMeter();
            const left = new Set(trails.filter(t => !owns(t.id)).map(rarityOf));
            const total = rarities.reduce((sum, key) => sum + (left.has(key) ? weights[key] : 0), 0);
            const odds = {};
            for (const key of rarities) odds[key] = left.has(key) ? 100 * weights[key] / total : 0;
            return { ...meter, odds };
        }

        function openChest() {
            const { available, odds } = chest();
            if (pending || !available) return pending;
            // Pick a tier first so a large set of commons never dilutes the
            // rare chances. Empty tiers share their odds among the rest.
            let roll = random() * 100;
            let tier;
            for (const key of rarities) {
                if (!odds[key]) continue;
                tier = key;
                roll -= odds[key];
                if (roll < 0) break;
            }
            const choices = trails.filter(t => rarityOf(t) === tier && !owns(t.id));
            pending = choices[Math.floor(random() * choices.length)];
            owned.add(pending.id);
            saveCollection();
            return pending;
        }

        function finishChest() {
            const prize = pending;
            mergeCollection();
            if (!prize || prize !== pending) return;
            pending = null;
            saveCollection();
        }

        const dailies = new Map();
        function daily(key = new Date().toISOString().slice(0, 10)) {
            dailies.set(key, personalBest(dailies.get(key), {
                score: integer(read('daily_' + key), 0, 1e9),
                stars: integer(read('daily_stars_' + key), 0, 3),
            }));
            return dailies.get(key);
        }

        function record(sim, earned) {
            const { level, dailyKey, score, breaks } = sim;
            if (dailyKey) {
                const previous = daily(dailyKey);
                const result = personalBest(previous, sim);
                dailies.set(dailyKey, result);
                save('daily_' + dailyKey, result.score);
                save('daily_stars_' + dailyKey, result.stars);
                return score > previous.score;
            }
            mergeCampaign();
            const previous = levels[level]?.score || 0;
            const postgame = lastClear === campaignLength;
            const meter = chestMeter();
            const before = stars;
            mergeLevel(level, sim);
            const improvement = stars - before;
            // After the final boss, both replays and Endless can finish the
            // collection. A better campaign rating already paid part of this run.
            earned.starGain = postgame ? sim.stars : improvement;
            chestCredit += earned.starGain - improvement;
            earned.chestGain = pending ? 0 : Math.min(earned.starGain, meter.goal - meter.filled);
            openTowns = Math.max(openTowns, Math.min(townCount, Math.ceil(lastClear/10)));
            if (persistent) streak = integer(read('streak'), streak, 1e9);
            streak = breaks ? 0 : streak + 1;
            saveCampaign();
            save('best', best);
            save('streak', streak);
            return score > previous;
        }

        function event(e, sim) {
            const earned = { medals: [], rank: null, newBest: false, starGain: 0, chestGain: 0 };
            if (!['capture', 'loop', 'catnip', 'complete'].includes(e.type)) return earned;
            mergeMedals();
            function award(id, condition) {
                const medal = byId.get(id);
                if (condition && !medal.unlocked) {
                    medal.unlocked = true;
                    earned.medals.push(medal);
                }
            }
            if (e.type === 'capture') {
                const { id, isBoss } = e.cat.type;
                mergeCats();
                const before = rankIndex();
                total++;
                lifetime++;
                dex[id] = (dex[id] || 0) + 1;
                save('catdex', dex);
                save('ach_totalCaptures', lifetime);
                if (before !== rankIndex()) earned.rank = ranks[rankIndex()];
                award('first_catch', true);
                award('boss_slayer', isBoss);
                award('persistent_pointer', lifetime >= 25);
                award('full_house', Object.keys(dex).length === ids.length);
            } else if (e.type === 'loop') {
                award('big_loop', e.multi >= 2);
                award('combo_5', e.combo >= 5);
                award('combo_10', e.combo >= 10);
                award('perfect_three', sim.perfects >= 3);
            } else if (e.type === 'catnip') {
                slowed = Math.max(slowed, integer(read('ach_catnipped'), 0, 1e10));
                for (const cat of e.cats) {
                    if (!seen.has(cat)) {
                        seen.add(cat);
                        slowed++;
                    }
                }
                save('ach_catnipped', slowed);
                award('catnip_connoisseur', slowed >= 5);
            } else if (e.type === 'complete') {
                earned.newBest = record(sim, earned);
                award('flawless_level', !sim.breaks);
                if (sim.dailyKey) {
                    award('night_watch', true);
                } else {
                    award('reach_level_5', lastClear >= 4);
                    award('score_10000', best >= 10000);
                    award('score_50000', best >= 50000);
                    award('royal_finish', lastClear >= 20);
                    award('all_stars', Array.from({ length: originalLength }, (_, i) => levels[i + 1]?.stars)
                        .every(rating => rating === 3));
                    award('halfway', lastClear >= 50);
                    award('finale', lastClear >= campaignLength);
                    award('night_sky', stars === 3 * campaignLength);
                }
            }
            if (earned.medals.length) save('achievements', awards.filter(m => m.unlocked).map(m => m.id));
            return earned;
        }

        return {
            settings, configure, levels, daily, dex, medals: awards, event,
            unlockTown, equip, owns, openChest, finishChest,
            get chest() { return chest(); },
            get trail() { return trail; },
            get openTowns() { return openTowns; },
            get pendingTown() { return openTowns < reachable(); },
            get firstPlay() { return !lessonSeen && lastClear === 0 && !total; },
            sawLesson() {
                lessonSeen = true;
                save('lesson', 1);
            },
            get nextLevel() { return lastClear + 1 + (lastClear === campaignLength ? lastWave : 0); },
            get persistent() { return persistent; },
            get best() { return best; },
            get stars() { return stars; },
            get streak() { return streak; },
            get total() { return total; },
            get rank() { return ranks[rankIndex()]; },
            get nextRank() { return ranks[rankIndex() + 1] || null; },
        };
    }

    window.DizzyProgress = { create };
})();
