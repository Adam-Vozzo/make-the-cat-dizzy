// A little nocturne in 6/8. Each row is a bass note, three harp strings
// and six melody slots in MIDI pitch. Zero is a rest. The second pass
// lets the harp answer the celesta in the gaps between phrases.
(function () {
    'use strict';

    const song = [
        [50, 57, 64, 66,  74, 0, 76, 78, 0, 81],
        [49, 57, 61, 66,  76, 0,  0,  0, 0, 73],
        [47, 54, 62, 66,  74, 0, 71, 69, 0, 66],
        [43, 55, 59, 62,  69, 0,  0,  0, 0,  0],
        [40, 52, 59, 66,  71, 0, 74, 76, 0, 78],
        [42, 54, 61, 69,  73, 0,  0, 69, 0,  0],
        [43, 50, 59, 62,  71, 0, 69, 66, 0, 62],
        [45, 52, 61, 64,  64, 0,  0,  0, 0,  0],
        [47, 54, 62, 66,  66, 0, 69, 71, 0, 74],
        [42, 54, 61, 69,  73, 0, 69, 66, 0,  0],
        [43, 50, 59, 62,  67, 0, 71, 74, 0, 76],
        [50, 57, 64, 66,  78, 0,  0,  0, 0, 81],
        [40, 52, 59, 67,  79, 0, 78, 76, 0, 74],
        [45, 52, 61, 64,  73, 0,  0, 69, 0, 76],
        [50, 57, 62, 66,  74, 0,  0,  0, 0,  0],
        [45, 52, 62, 64,   0, 0,  0,  0, 0, 69],
    ];
    // The same harmonies in a skipping dance. A wooden mallet runs up
    // the opening D–E–F♯–A figure and the bells answer on the second pass.
    const chase = [
        [74,76,78,81, 0,78], [76, 0,73,69,73,76],
        [74,71,69,66, 0,71], [69, 0,67, 0, 0,69],
        [71,74,76,78,76,74], [73, 0,69,66, 0,69],
        [71, 0,74,79,78,74], [76, 0, 0, 0,69,73],
        [74, 0,78,83,81,78], [81, 0,78,73, 0,69],
        [71,74,79,78,76,74], [78, 0, 0,81, 0,78],
        [79,78,76,71,74,76], [73, 0,76,81, 0,76],
        [74,69,66,62, 0,66], [69, 0, 0, 0,69,73],
    ];
    const chimes = [62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90];
    const hz = midi => 440 * 2 ** ((midi - 69) / 12);

    function create(settings) {
        let ctx, music, effects, harp, rhythm, duck;
        let mode = 'menu';
        let boss = false;
        let timer = null;
        let next = 0, step = 0;
        const voices = new Set();
        const lastPlayed = new Map();

        function bus(target, volume) {
            const gain = ctx.createGain();
            gain.gain.value = volume;
            gain.connect(target);
            return gain;
        }

        function init() {
            const Context = window.AudioContext || window.webkitAudioContext;
            if (!Context) return;
            ctx = new Context();
            const mix = ctx.createDynamicsCompressor();
            mix.threshold.value = -14;
            mix.ratio.value = 4;
            mix.knee.value = 12;
            mix.connect(ctx.destination);
            music = bus(mix, 0);
            effects = bus(mix, 0);
            duck = bus(music, 1);
            instrumentBus();
        }

        function instrumentBus() {
            // Fade the outgoing instruments and their queued notes together.
            // The start, catch and reward sounds have their own channel.
            if (rhythm?.context === ctx) rhythm.gain.setTargetAtTime(0, ctx.currentTime, .012);
            rhythm = bus(duck, 1);
            harp = bus(rhythm, 1);
            const echo = ctx.createDelay();
            echo.delayTime.value = boss ? .18 : .36;
            harp.connect(echo);
            const wet = bus(rhythm, boss ? .09 : .16);
            if (ctx.createStereoPanner) {
                const pan = ctx.createStereoPanner();
                pan.pan.value = 0.55;
                echo.connect(pan);
                pan.connect(wet);
            } else {
                echo.connect(wet);
            }
        }

        function volume() {
            if (!ctx) return;
            const audible = !settings.muted && mode !== 'hidden';
            const score = audible && mode !== 'pause' ? settings.music / 100 : 0;
            const fx = audible ? settings.sfx / 100 : 0;
            music.gain.setTargetAtTime(score, ctx.currentTime, score ? 0.09 : 0.018);
            effects.gain.setTargetAtTime(fx, ctx.currentTime, 0.008);
            if (score && timer === null) {
                next = ctx.currentTime + 0.04;
                schedule();
                timer = window.setInterval(schedule, 75);
            } else if (!score && timer !== null) {
                window.clearInterval(timer);
                timer = null;
            }
        }

        function unlock() {
            if (mode === 'hidden') return;
            try {
                if (!ctx || ctx.state === 'closed') {
                    init();
                    volume();
                }
                if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
            } catch {
                // Audio may be disallowed or the browser may be out of contexts.
                // Subsequent gestures can retry. Gameplay remains available.
                ctx = null;
                window.clearInterval(timer);
                timer = null;
            }
        }

        function scene(name) {
            const wasHidden = mode === 'hidden';
            mode = name;
            // Pausing or hiding keeps the current phrase. Entering or
            // leaving a boss fight starts the new arrangement on its downbeat.
            if (name !== 'pause' && name !== 'hidden' && boss !== (name === 'boss')) {
                boss = name === 'boss';
                step = 0;
                if (ctx && ctx.state !== 'closed') {
                    instrumentBus();
                    next = ctx.currentTime + .04;
                }
            }
            if (!ctx) return;
            if (wasHidden && !settings.muted) unlock();
            if (!ctx) return;
            volume();
            if (mode === 'hidden') {
                // Discard scheduled notes, including any pending fanfare, before
                // suspending the audio clock. They should never fire on return.
                for (const voice of voices) voice.stop();
                voices.clear();
                lastPlayed.clear();
                duck.gain.cancelScheduledValues(ctx.currentTime);
                duck.gain.setValueAtTime(1, ctx.currentTime);
                if (ctx.state === 'running') ctx.suspend().catch(() => {});
            }
        }

        function configure(value) {
            settings = value;
            volume();
        }

        // Notes are scheduled against the audio clock, never animation frames.
        function voice(t, duration, target, peak, attack, waveform, frequency) {
            const envelope = bus(target, 0);
            const osc = ctx.createOscillator();
            osc.type = waveform;
            osc.frequency.value = frequency;
            osc.connect(envelope);
            envelope.gain.setValueAtTime(0, t);
            envelope.gain.linearRampToValueAtTime(peak, t + attack);
            envelope.gain.exponentialRampToValueAtTime(peak * 0.002, t + duration);
            voices.add(osc);
            osc.onended = () => voices.delete(osc);
            osc.start(t);
            osc.stop(t + duration + 0.01);
            return osc.frequency;
        }

        function bell(t, midi, level, target = effects, duration = 0.72) {
            const freq = hz(midi);
            voice(t, duration, target, level, 0.007, 'sine', freq);
            voice(t, duration * 0.57, target, level * 0.22, 0.004, 'sine', freq * 2.01);
            voice(t, duration * 0.25, target, level * 0.08, 0.003, 'sine', freq * 5.27);
        }

        function slide(t, start, end, level, duration, tone = 'sine') {
            const pitch = voice(t, duration, effects, level, 0.014, tone, start);
            pitch.setValueAtTime(start, t);
            pitch.exponentialRampToValueAtTime(end, t + duration * 0.74);
        }

        function bossBeat(t, bar, beat, eighth) {
            const chord = song[bar % song.length];
            const note = chase[bar % chase.length][beat];
            const strong = beat === 0 || beat === 3;
            if (strong) {
                // A soft hand drum under alternating bass and fifths.
                const drum = voice(t, .19, rhythm, beat ? .07 : .12, .003, 'sine', 146);
                drum.setValueAtTime(146, t);
                drum.exponentialRampToValueAtTime(61, t + .105);
                const bass = beat ? chord[1] - 12 : chord[0];
                voice(t, 3.7 * eighth, rhythm, .128, .012, 'triangle', hz(bass));
            } else if (beat === 2 || beat === 5) {
                // Two short, offbeat string plucks leave room for the star.
                for (const n of [chord[2], chord[3]]) {
                    voice(t, 1.85 * eighth, harp, .044, .006, 'triangle', hz(n));
                }
            }
            if (note) {
                const pitch = hz(note);
                voice(t, 3.3 * eighth, harp, strong ? .105 : .075, .006, 'sine', pitch);
                voice(t, 1.4 * eighth, harp, .027, .003, 'triangle', pitch * 2);
                voice(t, .092, rhythm, .016, .002, 'sine', pitch * 3.98);
            } else if (bar % 32 >= 16) {
                bell(t, chord[beat === 1 ? 1 : 2] + 12, .05, harp, 2.6 * eighth);
            }
        }

        function schedule() {
            if (!ctx || ctx.state === 'closed') return;
            // A slow frame or background tab should never cause a burst of
            // catch-up notes. Resume the phrase at the next unplayed beat.
            if (next < ctx.currentTime) next = ctx.currentTime + 0.01;
            while (next < ctx.currentTime + 0.18) {
                const beat = step % 6;
                const bar = Math.floor(step / 6);
                const answer = bar % 32 >= 16;
                const eighth = 20 / (boss ? 112 : mode === 'menu' ? 69 : 78);
                const t = next;
                next += eighth;
                step++;
                if (boss) {
                    bossBeat(t, bar, beat, eighth);
                    continue;
                }
                const notes = song[bar % song.length];
                if (beat === 0) {
                    voice(t, 9 * eighth, harp, 0.125, 0.042, 'triangle', hz(notes[0]));
                    voice(t, 10 * eighth, harp, 0.058, 0.25, 'sine', hz(notes[2]));
                }
                if (beat === 1 || beat === 3 || beat === 5) {
                    const index = (answer ? [0, 3, 2, 1, 0, 2] : [0, 1, 3, 2, 0, 3])[beat];
                    voice(t, 5 * eighth, harp, 0.064, 0.01, 'triangle', hz(notes[index]));
                }
                const melody = notes[4 + beat];
                if (melody && (!answer || bar % 4 !== 1)) {
                    bell(t, melody, beat === 0 ? 0.095 : 0.069, harp, 5.7 * eighth);
                } else if (answer && !melody && beat === 4) {
                    bell(t, notes[2] + 12, 0.05, harp, 4 * eighth);
                }
            }
        }

        // Short, rounded 'mrr-ow'. The pitched vowel opens and closes with
        // the filter. Small cats chirp higher, bosses sing lower.
        function meow(t, type) {
            const rate = type?.isBoss ? 0.61 : type?.id === 'kitten' ? 1.28 :
                1 / (type?.size || 1) + (type?.speed || 1) * 0.08 - 0.08;
            const length = 0.37 / Math.sqrt(rate);
            const vowel = ctx.createBiquadFilter();
            vowel.type = 'lowpass';
            vowel.Q.value = 3.2;
            vowel.frequency.setValueAtTime(580 * rate, t);
            vowel.frequency.exponentialRampToValueAtTime(1710 * rate, t + length * 0.34);
            vowel.frequency.exponentialRampToValueAtTime(610 * rate, t + length);
            vowel.connect(effects);
            const pitch = voice(t, length, vowel, 0.12, length * 0.32, 'sawtooth', 360 * rate);
            pitch.setValueAtTime(360 * rate, t);
            pitch.exponentialRampToValueAtTime(619 * rate, t + length * 0.22);
            pitch.exponentialRampToValueAtTime(578 * rate, t + length * 0.44);
            pitch.exponentialRampToValueAtTime(312 * rate, t + length * 0.84);
        }

        function play(name, e = {}) {
            if (!ctx || settings.muted || !settings.sfx || mode === 'hidden' || ctx.state === 'closed') return;
            const t = ctx.currentTime + 0.006;
            // One chord and one voice per multi-catch, even in a crowded field.
            const gap = name === 'capture' || name === 'warn' ? 0.36 : name === 'reel' ? .035 : .055;
            if (t - (lastPlayed.get(name) ?? -Infinity) < gap) return;
            lastPlayed.set(name, t);
            switch (name) {
                case 'click':
                    slide(t, 690, 940, 0.096, 0.105, 'triangle');
                    break;
                case 'start':
                    [66, 69, 74].forEach((n, i) => bell(t + i * 0.085, n, 0.115));
                    break;
                case 'unlock':
                    // Three sparks climb with the window lights. The cats
                    // land on a D-major chord as the final star opens.
                    duck.gain.cancelScheduledValues(t);
                    duck.gain.setTargetAtTime(.35, t, .045);
                    duck.gain.setTargetAtTime(1, t + 1.48, .22);
                    for (const [delay, root] of [[0, 62], [.32, 69], [.64, 74]]) {
                        [0, 7, 12].forEach((n, i) => bell(t + delay + .073 * i, root + n, .095 - .013 * i, effects, .63));
                    }
                    [62, 69, 78, 86].forEach((n, i) => bell(t + 1.05 + .044 * i, n, .087, effects, .76));
                    break;
                case 'draw':
                    slide(t, 510, 975, 0.075, 0.14);
                    break;
                case 'lesson-shield':
                    // The rounded pop leads the two glints at the top of the spring.
                    slide(t,294,587,.074,.14);
                    bell(t+.085,81,.096,effects,.52);
                    bell(t+.164,86,.059,effects,.46);
                    break;
                case 'loop': {
                    const key = chimes[Math.min(chimes.length, e.combo || 1) - 1];
                    bell(t, key, 0.155);
                    if (e.perfect) bell(t + 0.045, key + 7, 0.073);
                    if (e.multi > 1) bell(t + 0.09, key + 12, 0.066);
                    break;
                }
                case 'capture':
                    bell(t + 0.08, 81, 0.092);
                    meow(t + 0.1, e.cat.type);
                    break;
                case 'meow':
                    meow(t, e.cat?.type);
                    break;
                case 'warn':
                    slide(t, 294, 368, 0.102, 0.18, 'triangle');
                    slide(t + 0.105, 370, 466, 0.095, 0.17, 'triangle');
                    break;
                case 'strike':
                    if (e.attack.kind === 'mark') {
                        [93, 88, 81].forEach((n, i) => bell(t + i * .047, n, .1));
                    } else if (e.attack.kind === 'wave' || e.attack.kind === 'roar') {
                        slide(t, 175, 49, .2, .39, 'triangle');
                        slide(t + .08, 220, 72, .09, .32);
                    } else if (e.attack.kind === 'fan') {
                        for (let i = 0; i < 3; i++) slide(t + i * .05, 365 - i * 50, 91, .09, .2, 'triangle');
                    } else if (e.attack.kind === 'sweep') {
                        slide(t, 250, 790, .068, .18);
                        slide(t + .17, 790, 125, .068, .29);
                    } else slide(t, 390, 68, .12, .21, 'triangle');
                    break;
                case 'storm':
                case 'break':
                    slide(t, 520, 98, 0.15, 0.39, 'triangle');
                    slide(t + 0.06, 380, 84, 0.115, 0.34);
                    break;
                case 'escape':
                case 'miss':
                    slide(t, 392, 261, 0.082, 0.17);
                    break;
                case 'catnip':
                case 'power':
                    [71, 76, 78, 83].forEach((n, i) => bell(t + i * 0.054, n, 0.088));
                    break;
                case 'rush':
                    [59, 66, 71].forEach((n, i) => bell(t + i * .085, n, .076));
                    break;
                case 'medal':
                    [78, 83, 86].forEach((n, i) => bell(t + i * 0.095, n, 0.079));
                    break;
                case 'win-star':
                    bell(t, [74,78,81][e.index], .155, effects, .84);
                    slide(t, 188, 75, .065, .135);
                    break;
                case 'win-medal':
                    slide(t, 450 + e.index*34, 155, .068, .116, 'triangle');
                    bell(t+.062, [78,81,83,86][e.index%4], .076, effects, .4);
                    break;
                case 'win-fill':
                    bell(t, chimes[5+e.index], .077, effects, .32);
                    break;
                case 'win-ready':
                    slide(t, 99, 260, .1, .19);
                    bell(t+.08, 86, .116);
                    bell(t+.14, 93, .065);
                    break;
                case 'unlatch':
                    // Wooden double knock, key turn and a harp sweep as the lid lifts.
                    duck.gain.cancelScheduledValues(t);
                    duck.gain.setTargetAtTime(.35,t,.065);
                    duck.gain.setTargetAtTime(1,t+3.52,.25);
                    slide(t,225,65,.16,.19,'triangle');
                    slide(t+.16,296,88,.145,.17,'triangle');
                    bell(t+.25,81,.1,effects,.32);
                    slide(t+.32,165,1100,.08,.4);
                    [50,57,62,66,69,74,81].forEach((n,i) =>
                        voice(t+.38+i*.043,.48,effects,.118,.009,'triangle',hz(n)));
                    break;
                case 'reel': {
                    // Each passing stroke has a little wooden tappet under its bell.
                    // Slow frames may skip a tick. Never play a backlog of clicks.
                    const note = [74,78,81,83,81,76,78,81,78,81,83,86,83,81,83,86,88,93][e.index];
                    slide(t,520,216,.075,.072,'triangle');
                    bell(t,note,.098,effects,.29);
                    if (e.index%4===0) voice(t,.34,effects,.105,.006,'triangle',hz(50+e.index%8));
                    break;
                }
                case 'prize': {
                    const tier = ['common','rare','epic','legendary','mythic'].indexOf(e.rarity);
                    duck.gain.cancelScheduledValues(t);
                    duck.gain.setTargetAtTime(.35,t,.015);
                    duck.gain.setTargetAtTime(1,t+.86,.22);
                    slide(t,175,56,.16,.32);
                    [50,57,62,66,69].forEach((n,i)=>voice(t+i*.024,1.14,effects,.091,.014,'triangle',hz(n)));
                    [74,81,86,90,93,95,98].slice(0,3+tier).forEach((n,i) =>
                        bell(t+.066*i,n,.14-i*.012,effects,1.25));
                    if (tier>=2) bell(t+.55,86,.077,effects,1.5);
                    break;
                }
                case 'equip':
                    slide(t,320,79,.17,.2,'triangle');
                    bell(t+.04,81,.105,effects,.52);
                    bell(t+.105,86,.14,effects,.75);
                    break;
                case 'complete':
                    duck.gain.cancelScheduledValues(t);
                    duck.gain.setTargetAtTime(0.3, t, 0.06);
                    duck.gain.setTargetAtTime(1, t + 1.25, 0.32);
                    [62, 66, 69].forEach((n, i) => bell(t + 0.24 + i * 0.098, n, 0.118, effects, .88));
                    if (settings.reducedMotion) bell(t+.55,81,.095,effects,1.25);
                    break;
            }
        }

        return { unlock, configure, scene, play, event: e => play(e.type, e) };
    }

    window.DizzySound = { create };
})();
