// A reproducible workload for comparing campaign changes. The player tracks
// the cat nine frames late, draws a slightly uneven ellipse, and pauses
// between gestures. It uses the same one-use bonuses as keyboard play.
const { create, campaignLength } = require('../src/simulation.js');
const viewports = [[390,844], [1366,768], [568,320]];
const seconds = Number(process.argv[2] || .63);
if (!(seconds > .1 && seconds < 5)) throw Error('Choose a loop duration in seconds between 0.1 and 5.');
const samples = Math.floor(60 * seconds);

function play(level, width, height) {
    const sim = create({ width, height, level, seed: level * 2 + 1,
        top: height < 375 ? 52 : 80, bottom: Math.min(height * .13, 80) });
    const attempts = Math.min(40, sim.cats.length * 4 + 7);
    for (let i = 0; !sim.complete && i < attempts; i++) {
        if (sim.pickup) sim.takePickup();
        const live = sim.cats.filter(c => !c.captured);
        const cat = live[i % live.length];
        // Watch a departing boss land before committing to another stroke.
        while (cat.rest > 0) sim.step(1/60);
        const history = Array.from({ length: 9 }, () => ({ x: cat.x, y: cat.y }));
        for (let j = 0; j < samples * (cat.type.loops + 2); j++) {
            const old = history.shift();
            const a = j / samples * 2 * Math.PI + level + i;
            const r = cat.size * (1.47 + .08 * Math.sin(a * 2.3));
            const x = old.x + r * Math.cos(a), y = old.y + r * .96 * Math.sin(a);
            if (!j) sim.down(x,y);
            else sim.move(x,y);
            sim.step(1 / 60);
            history.push({ x: cat.x, y: cat.y });
            if (cat.captured || cat.rest || !sim.drawing) break;
        }
        sim.up();
        sim.step(.32);
    }
    return sim;
}

const chapters = [];
for (let first = 1; first <= campaignLength; first += 20) {
    let clears = 0, onTime = 0, threeStars = 0, cuts = 0;
    for (let level = first; level < first + 20; level++) {
        for (const [width, height] of viewports) {
            const s = play(level, width, height);
            if (s.complete) clears++;
            else console.log('Unfinished', { level, width, height });
            if (s.complete && s.elapsed <= s.par) onTime++;
            if (s.stars === 3) threeStars++;
            cuts += s.breaks;
        }
    }
    const runs = 20 * viewports.length;
    chapters.push({ first, runs, clears, onTime, threeStars, cutsPerRun: (cuts / runs).toFixed(2) });
}
console.table(chapters);
