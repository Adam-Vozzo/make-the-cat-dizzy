// Local coordinates are hundredths of the cat radius, facing right. Each row
// is the elbow (or knee), wrist (or hock), then the paw. A planting paw travels
// backwards during ground contact. The break between the two flights is where
// the hind legs pass the forelegs under a rounded spine.
(() => {
    'use strict';

    const fore = [
        [54,31, 78,35, 98,37], [46,41, 68,57, 79,68],
        [30,48, 47,62, 52,78], [16,52, 26,68, 29,78],
        [ 8,47,  1,66,  6,76], [ 5,40,-12,54, -3,59],
        [12,42,  5,52, 14,55], [30,41, 40,46, 46,54],
        [46,34, 61,30, 71,37], [53,31, 75,27, 93,30],
    ];
    const hind = [
        [-56,35,-79,40,-94,48], [-54,36,-75,47,-82,57],
        [-41,36,-61,50,-64,63], [-24,40,-41,49,-36,67],
        [-11,41,-24,49,-11,64], [ -1,40,-13,52,  8,68],
        [ -5,47,-20,58,  0,77], [-19,47,-39,62,-23,78],
        [-35,50,-56,62,-46,78], [-49,43,-70,50,-76,66],
    ];
    const mix = (a,b,k) => a + (b - a) * k;
    const clamp = n => Math.max(0, Math.min(1,n));
    const ease = t => t*t*(3-2*t);
    const turn = 2 * Math.PI;

    // Distance-driven animation keeps the stride in step with the ground at
    // different refresh rates, on narrow playfields and under catnip.
    function advance(pose, cat, index, dt, laser, reduced, quiet = false) {
        // Match physical travel to the displayed leg length on a phone.
        const radius = cat.size * (pose.artScale || 1);
        const speed = Math.hypot(cat.vx, cat.vy) / radius;
        const blend = 1 - Math.exp(-dt * 17);
        const desired = !cat.captured && !cat.attack && !reduced ? speed : 0;
        pose.speed = reduced ? 0 : mix(pose.speed || 0, desired, blend);
        const speedForStride = Math.min(10, pose.speed);
        const walk = clamp((speedForStride - .08) / .36);
        const run = clamp((speedForStride - 1.1) / 2.65);
        // Walking paws cover 44 units in half a cycle, galloping paws 23
        // per keyframe on contact. Match that travel to the cat's actual speed.
        const stride = mix(.88 * walk, 2.3, run);
        const cycle = walk ? Math.min(4, speedForStride / Math.max(.18, stride)) : 0;
        pose.phase = ((pose.phase ?? index * .293) + dt * cycle) % 1;
        pose.walk = walk;
        pose.run = run;
        pose.spring = cat.id === 'kitten' ? 1.3 : cat.type.isBoss || cat.id === 'persian' ? .74 : 1;
        pose.pounce = reduced ? 0 : cat.pounce;
        // The loop that banks a bar also starts the retreat. Let the boss
        // shake it off immediately, even while its last dizzy timer runs.
        pose.escaping = !!(cat.type.isBoss && cat.rest > 0 && !cat.captured);
        pose.ready = cat.resistant && !cat.captured && !quiet && !pose.escaping ? 1 : 0;
        pose.dizzy = !pose.escaping && cat.dizzy > 0 && (!cat.resistant || !!quiet);
        pose.windup = cat.attack && !reduced ? clamp(cat.attack.age / cat.attack.duration) : 0;
        // The last fifth of a second carries the paw into the first brush
        // stroke. Keep looking down the locked lane as the light moves away.
        const a = cat.attack;
        const release = !a && pose.strikeAge >= 0 && pose.strikeAge < .33;
        const aim = a || (release && pose.strikeAim);
        const kind = a?.kind || (release && pose.strikeKind);
        const attack = !!kind && !cat.captured && !quiet && !pose.dizzy && !pose.escaping;
        const extend = a ? ease(clamp(1-(a.duration-a.age)/.2)) : 0;
        const follow = release ? 1-ease(clamp((pose.strikeAge-.07)/.26)) : 0;
        pose.focus = !attack ? 0 : reduced ? 1 : a ? ease(clamp(a.age/.18)) : follow;
        pose.thrust = !attack || reduced ? 0 :
            a ? .83*extend : .83*follow+.17*(pose.strike || 0);
        pose.roar = kind === 'roar' || kind === 'wave';
        pose.bound = kind === 'pounce' || kind === 'dart' || kind === 'zigzag';
        pose.spell = kind === 'mark' || kind === 'fan' || kind === 'cross';
        pose.aimY = aim?.dy || 0;
        // Reduced motion freezes the readied pose without losing the cue.
        pose.pawLift = pose.bound && a && !reduced ? pose.focus * ease(clamp(1-(a.duration-a.age)/.3)) :
            Math.min(1,pose.focus*1.8);
        const tracking = laser.active && !cat.captured && !reduced && !pose.escaping;
        const pitch = pose.escaping ? .55*cat.vy/Math.max(radius,speed*radius) : attack ? pose.aimY : tracking ? (laser.y - cat.y) / Math.max(cat.size,
            Math.hypot(laser.x - cat.x, laser.y - cat.y)) : 0;
        pose.pitch = reduced ? 0 : mix(pose.pitch || 0, pitch, blend);
        pose.alert = reduced ? 0 : mix(pose.alert || 0, tracking ? 1 : 0, blend);
        pose.reach = !attack && tracking && Math.hypot(laser.x - cat.x, laser.y - cat.y) < cat.size * 1.45;
        const slope = cat.vy / Math.max(1, speed * radius);
        pose.slope = reduced ? 0 : mix(pose.slope || 0, slope * walk, blend);
        pose.vertical = Math.abs(pose.slope);
    }

    function skeleton(pose, time) {
        const { phase, walk, run, pounce, windup, alert, pitch, vertical, slope = 0, spring = 1,
            ready = 0, swipe = 0, focus:casting = 0, thrust = 0, aimY = 0 } = pose;
        const prepare = Math.max(0,casting-thrust);
        const reach = pose.roar ? 0 : thrust;
        const claw = pose.roar ? 0 : (pose.pawLift || 0);
        const crouch = windup * (1-thrust);
        // Lower the front of the body, unload the nearer forepaw and brace
        // the far one. A running cat still needs all four feet to gallop.
        const brace = Math.max(ready * (1 - walk) * (1 - pounce), swipe, claw);
        const load = brace * (1 - swipe) * (1-reach);
        // Keep the paw visible on the recovery half of a stalking step.
        // Once planted, the regular contact curve controls it again.
        const liftPaw = ready * walk * (1 - run) * (1 - pounce) *
            Math.sin(Math.PI * clamp(phase*2 - 1)) ** 2;
        const raised = Math.max(brace,liftPaw);
        const span = 1 - vertical * .38;
        const extension = Math.cos(phase * turn);
        const push = Math.sin(phase * turn);
        const bounce = Math.cos(phase * turn * 2);
        const breathing = Math.sin(time * 3.45) * (1 - walk);
        const bob = -walk * bounce * (2 + 6 * run) * spring + 1.6 * breathing - 25 * pounce;
        const narrow = (1 - extension) * run;
        const haunch = {
            x: -24 - (6 * walk + run * (5 + 9 * extension)) * span - 7 * load,
            y: 40 - 12 * walk - 8 * run + bob - 6 * push * run - 8 * brace,
        };
        const shoulder = {
            x: 15 + (9 * walk + 5 * run * extension + 11 * pounce) * span + 11 * swipe,
            y: 28 - 3 * walk - 5 * run + bob + 7 * push * run +
                (12 - 7 * brace) * crouch + 8 * load - 9 * swipe,
        };
        if (casting) {
            // Pouncers coil their hips. A roar opens the chest instead of
            // lifting a paw. Swipes transfer weight to the opposite leg.
            haunch.x -= prepare * (pose.bound ? 12 : 4);
            haunch.y += prepare * (pose.bound ? 11 : 4) - thrust*5;
            shoulder.x += 11*thrust-6*prepare;
            shoulder.y += (pose.bound ? 7 : pose.spell ? -11 : 4)*prepare - (pose.roar ? 24 : 13)*thrust;
        }
        const head = {
            x: shoulder.x + 2 + (8 * walk + 9 * run) * span + 3 * alert + 3 * load - 5 * swipe,
            y: shoulder.y - 57 + 9 * walk + 12 * run - 2 * breathing + 4 * pitch + 2 * alert - 4 * brace,
            angle: -.06 + .033 * breathing + .093 * run * push + .21 * pitch + .13 * crouch +
                .15 * ready - .28 * swipe,
        };
        head.angle += .075*prepare - (pose.roar ? .37 : .13)*thrust;
        head.x -= 11*reach*Math.max(0,-aimY);
        if (pose.escaping) {
            // Nose forward and low, without the planted attack stance.
            head.x += 6*span;
            head.y += 5;
            head.angle += .12;
        }

        function leg(front, near) {
            // A walk plants opposite corners together. In a gallop the leading
            // paw of each pair lands slightly later than its partner.
            const anchor = front ? shoulder : haunch;
            const step = (phase + (near ? 0 : mix(.5, .125, run))) % 1;
            const table = front ? fore : hind;
            const u = step * table.length;
            const k = Math.floor(u);
            // Linear contact, then a lifted arc returning to the next plant.
            // The cubic matches the velocity of the ground at both ends.
            const footCycle = (step + (front ? 0 : .5)) % 1;
            const air = Math.max(0, 2 * footCycle - 1);
            const swing = walk * (air ? -1 + air * (-2 + air * (12 - 8 * air)) : 1 - 4 * footCycle);
            const lift = walk * Math.sin(Math.PI * air) ** 2;
            const stance = (front ? 24 : -24) + (near ? -10 : 10) * (1 - .7 * walk);
            const toe = stance + 22 * swing;
            const floor = (near ? 78 : 74) - 17 * lift * spring;
            const trot = front ?
                [anchor.x - 4 - 5 * lift, 51 + bob - 9 * lift, toe - 5 * lift, floor - 10, toe + 3, floor] :
                [anchor.x + 6 + 7 * swing, 49 + bob, toe - 4, floor - 13, toe + 2, floor];
            const stride = [];
            for (let i = 0; i < 6; i++) {
                const gallop = mix(table[k][i],table[(k + 1) % table.length][i],u - k);
                stride[i] = mix(trot[i],gallop,run);
                if (i % 2 === 0) {
                    // Foreshorten toward the camera, keeping the leg attached
                    // to the shoulder or hip as the toes reach up/downscreen.
                    stride[i] = mix(anchor.x, stride[i], span);
                } else {
                    stride[i] += slope * (stride[i - 1] - anchor.x) * .45 - (near ? 0 : 3 * run);
                }
            }
            const leap = front ? [50,15,72,16,86,23] : [-50,14,-68,21,-83,25];
            const swat = pose.reach && front && near ?
                (1 - walk) * (1 - pounce) * Math.pow(Math.max(0,Math.sin(time * 6)), 3) : 0;
            for (let i = 0; i < 6; i++) {
                const jump = i % 2 === 0 ? leap[i] * span : leap[i] + slope * leap[i - 1] * .24;
                stride[i] = mix(stride[i], jump + (near ? 0 : -6), pounce);
                stride[i] += swat * [9,-6,26,-21,36,-29][i];
            }
            if (raised && front && near) {
                // The bent wrist travels in an arc, then the elbow straightens
                // to bat away the stars just past the raised cheek.
                const bend = Math.sin(swipe * Math.PI);
                const arm = [39 + 12*swipe,56 - 30*swipe,60 + 24*swipe + 7*bend,
                    49 - 48*swipe,76 + 28*swipe + 9*bend,34 - 56*swipe];
                if (claw && swipe < 1) {
                    // Uncurl the wrist along the same arc as the chalk rake.
                    // The elbow stays tucked and the paw clears the cheek.
                    const turn = 1-swipe;
                    const lift = Math.sin(Math.PI*reach)*(pose.bound ? 4 : 13);
                    const dx = (35-18*Math.max(0,aimY)**2)*reach;
                    const dy = ((aimY < 0 ? 79 : 56)*aimY-19)*reach-lift;
                    arm[0] += 13*reach*turn;
                    arm[1] += (dy*.33-5*reach)*turn;
                    arm[2] += dx*.74*turn;
                    arm[3] += (dy*.74-11*reach)*turn;
                    arm[4] += (dx+(pose.spell ? 16 : 6)*prepare)*turn;
                    arm[5] += (dy+(pose.spell ? -37 : pose.bound ? 8 : -14)*prepare)*turn;
                }
                for (let i = 0; i < 6; i++) stride[i] = mix(stride[i],arm[i],raised);
            } else if (brace) {
                const shift = (front ? 12 : near ? -18 : -5) * brace;
                stride[0] += shift*.38;
                stride[2] += shift;
                stride[4] += shift;
            }
            return stride;
        }
        const palm = .45-.84*swipe + (.88+.76*Math.asin(aimY))*reach*(1-swipe);
        return { haunch, shoulder, head, narrow, leg, raised, palm, swipe:Math.max(swipe,reach) };
    }
    window.DizzyStride = { advance, skeleton };
})();
