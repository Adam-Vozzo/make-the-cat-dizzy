// The transparent playfield. All timing is driven by draw() so pausing the
// simulation also freezes glints, afterimages, the guide and the catch flourish.
(() => {
    'use strict';

    const TAU = 2 * Math.PI;
    const { cos, sin, min, max } = Math;
    const clamp = (n, lo = 0, hi = 1) => max(lo, min(hi, n));
    const ink = '#10204a', ivory = '#fff9de', gold = '#ffce46';
    const coral = '#ff705e', mint = '#b8f28a';
    const spark = new Path2D('M0 -1 Q.11 -.13 .81 0 Q.12 .1 0 1 Q-.11 .13 -.81 0 Q-.12 -.14 0 -1');
    const star = new Path2D('M-.14 -.88 Q0 -1.18 .14 -.88 L.36 -.4 L.86 -.32 Q1.16 -.28 .93 -.06 L.52 .31 L.6 .78 Q.64 1.11 .37 .94 L0 .7 L-.44 .91 Q-.7 1.04 -.63 .75 L-.51 .26 L-.89 -.13 Q-1.1 -.36 -.79 -.39 L-.33 -.42 Z');
    const heart = new Path2D('M0 -.43 C.65 -1.32 1.8 -.32 0 .98 C-1.8 -.32 -.65 -1.32 0 -.43');
    const cloud = new Path2D('M-18 10 C-37 11 -35 -13 -21 -13 C-20 -20 -14 -21 -10 -19 C-3 -32 14 -28 16 -15 C34 -17 38 9 20 10 Q2 13 -18 10Z');
    const bolt = new Path2D('M-3 5 L9 4 L4 14 L12 13 L-7 33 L-3 20 L-12 21 Z');

    const { trails, themeFor, drawTrail, drawPointer, trailPreview, comet, loopWash, catchBurst, drawSnap } =
        DizzyTrails({ TAU, clamp, shape, dot, halo, linePath, stroke, spark, star, heart, ink, ivory, gold });

    function shape(c, path, x, y, r, color, angle = 0) {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.scale(r, r);
        c.fillStyle = color;
        c.fill(path);
        c.restore();
    }

    function dot(c, x, y, radius, color) {
        c.beginPath();
        c.arc(x, y, radius, 0, TAU);
        c.fillStyle = color;
        c.fill();
    }

    function halo(c, x, y, r, color) {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, color.slice(0, 7) + '00');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Speckled paint shared by the trailing line and the leaves. Only this
    // 64px tile needs pixel work, once, even on a high-DPI display.
    function makeGrain(ctx) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 64;
        const c = tile.getContext('2d');
        for (let i = 0; i < 580; i++) {
            c.fillStyle = i % 3 ? '#fffde7b0' : '#e96b3444';
            c.fillRect(64 * Math.random(), 64 * Math.random(), 1.2, 1);
        }
        return ctx.createPattern(tile, 'repeat');
    }

    function linePath(points, closed) {
        const path = new Path2D();
        const end = points[points.length - 1];
        path.moveTo(points[0].x, points[0].y);
        // Round off samples locally without cutting corners on sparse input.
        for (let i = 1; i < points.length - 1; i++) {
            const p = points[i], q = points[i + 1];
            const k = min(.5, 6 / (Math.hypot(q.x - p.x, q.y - p.y) || 1));
            path.quadraticCurveTo(p.x, p.y, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k);
        }
        path.lineTo(end.x, end.y);
        if (closed) path.closePath();
        return path;
    }

    function stroke(c, path, color, width) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke(path);
    }

    function drawGuide(c, cat, time, alpha, theme) {
        const { x, y } = cat;
        const r = min(cat.size * 1.68 + 2, max(cat.size * 1.59, cat.size + 21));
        const angle = time * 2.6 - .75;
        c.save();
        c.translate(x, y);
        c.globalAlpha = alpha;
        const ring = new Path2D();
        ring.arc(0, 0, r, 0, TAU);
        const spacing = TAU * r / Math.round(TAU * r / 16);
        c.setLineDash([spacing * .42, spacing * .58]);
        stroke(c, ring, '#132c555c', 6);
        stroke(c, ring, '#fff4c9ec', 3);
        c.setLineDash([]);
        // A clockwise arrow suggests the gesture. The actual pointer
        // appears only once the player presses down.
        const tail = new Path2D();
        tail.arc(0, 0, r, angle - .98, angle);
        stroke(c, tail, theme.color, 5);
        stroke(c, tail, theme.core, 2);
        c.rotate(angle + .64);
        c.beginPath();
        c.moveTo(r - 7, -4);
        c.lineTo(r, 4);
        c.lineTo(r + 7, -4);
        c.strokeStyle = theme.color;
        c.lineWidth = 4;
        c.stroke();
        c.restore();
    }

    function drawPips(c, cat, reduced, compact) {
        const n = cat.type.loops, r = clamp(cat.size*.15,3.3+compact*2.15,6.1+compact*.5);
        const y = cat.y + cat.size*(1+.075*compact) + r + min(3, cat.size*.045);
        for (let i = 0; i < n; i++) {
            const x = cat.x + (i - (n - 1) / 2) * r * 2.9;
            const filled = cat.progress > i;
            const pulse = filled && i === cat.progress - 1 && !reduced && cat.dizzy > .4 && cat.dizzy < .68
                ? sin((cat.dizzy - .4) / .28 * Math.PI) : 0;
            const size = r * (1 + pulse * .4);
            dot(c, x, y, size + 1.6, '#081938b0');
            dot(c, x, y, size, filled ? gold : '#fff7d9');
            if (filled) shape(c, spark, x, y, size * .8, ivory);
            else dot(c, x, y, size * .64, ink);
        }
    }

    // A checkpoint starts in separate pieces. Once every piece is filled
    // they fuse into one checked gold bar that survives a cut.
    const banked = new Path2D('M-.85 -.06 Q-.65 .19 -.22 .62 Q.35 -.15 .84 -.67');
    function bossStroke(w,h) {
        const p = new Path2D(), end = min(h*.4,w*.19);
        p.moveTo(end,-h*.48);
        p.quadraticCurveTo(.43*w,-h*.55,w-end,-h*.47);
        p.quadraticCurveTo(w+.3,-h*.5,w,0);
        p.quadraticCurveTo(w+.2,h*.52,w-end,h*.49);
        p.quadraticCurveTo(w*.45,h*.44,end,h*.53);
        p.quadraticCurveTo(-.3,h*.48,0,0);
        p.quadraticCurveTo(-.2,-h*.48,end,-h*.48);
        return p;
    }

    function drawBossBar(c,cat,pose,dt,sim,reduced,grain) {
        const {size,progress,rest=0,opening=0} = cat;
        const batch = cat.batch || 3;
        const groups = Math.ceil(cat.type.loops/batch);
        const h = clamp(size*.23,12.4,16);
        const gap = h*.37+2.8;
        const width = min(sim.width-12, max(90,cat.type.loops*8.15+gap*(groups-1),min(size*2.27,198)));
        const w = (width - gap*(groups-1))/groups;
        const cell = w/batch;
        const x = clamp(cat.x-width/2,6,sim.width-width-6);
        const y = min(sim.height-h*.5-5,cat.y+size*pose.artScale+h*.59);
        let bar = pose.bar;
        if (!bar || bar.w!==w || bar.h!==h) {
            bar = pose.bar = {w,h,path:bossStroke(w,h),progress,age:1,wait:0};
        }
        bar.age = progress > bar.progress ? 0 : bar.age+dt;
        bar.progress = progress;
        bar.wait = rest>0 ? max(rest,bar.wait) : 0;
        const sweep = reduced || !bar.wait ? .5 : 1-rest/bar.wait;
        const reopen = clamp(opening/.75);
        const bank = reduced ? 0 : clamp(1-bar.age/.34);
        const next = Math.floor(progress/batch);
        const sun = c.createLinearGradient(0,-h/2,0,h/2);
        sun.addColorStop(0,'#fff69b');
        sun.addColorStop(.34,'#ffdd4c');
        sun.addColorStop(1,'#fb8a32');
        c.save();
        c.translate(x,y);
        for (let i=0;i<groups;i++) {
            const filled = clamp(progress-i*batch,0,batch);
            const saved = filled===batch;
            const live = i===next && !rest;
            const fresh = filled>0 && progress===i*batch+filled && bank>0;
            c.save();
            c.translate(i*(w+gap),0);
            if (live && reopen) {
                c.save();
                c.globalAlpha = reopen;
                c.scale(1,(h+17)/(w+21));
                halo(c,w/2,0,w*.5+13,'#ffe45bee');
                c.restore();
            }
            stroke(c,bar.path,'#131538',6);
            stroke(c,bar.path,live ? ivory : filled ? gold : rest ? '#8ec9f6' : '#efb757',3.2);
            c.globalAlpha = .42;
            stroke(c,bar.path,grain,5);
            c.globalAlpha = 1;
            c.fillStyle = live ? '#373463' : '#182548';
            c.fill(bar.path);
            c.save();
            c.clip(bar.path);
            if (filled) {
                c.fillStyle = sun;
                c.fillRect(0,-h,cell*filled,2*h);
            }
            if (rest && i>=next) {
                // Blue diagonal hatching closes the empty slots. A single
                // wave along the next bar shows how long the leap will last.
                const slash = new Path2D();
                for (let j=0;j<w+h;j+=7) {
                    slash.moveTo(j,-h*.5);
                    slash.lineTo(j-h*.48,h*.5);
                }
                stroke(c,slash,'#527db2',3);
                if (i===next) {
                    const edge = (w+h*.5)*sweep;
                    const water = new Path2D();
                    water.moveTo(0,-h);
                    water.lineTo(edge,-h);
                    water.lineTo(edge-h*.5,h);
                    water.lineTo(0,h);
                    c.fillStyle = '#5ac6faab';
                    c.fill(water);
                    stroke(c,water,'#d9feff',2.6);
                }
            }
            c.fillStyle = grain;
            c.globalAlpha = .34;
            c.fill(bar.path);
            c.globalAlpha = 1;
            if (saved) {
                const mark = h*.46;
                c.translate(w*.5,0);
                for (const side of [-1,1]) shape(c,spark,side*w*.34,0,mark*.55,ivory);
                c.scale(mark,mark);
                stroke(c,banked,ink,.47);
            } else {
                for (let j=1;j<batch;j++) {
                    const groove = new Path2D();
                    groove.moveTo(j*cell+.35,-h*.55);
                    groove.lineTo(j*cell-.35,h*.55);
                    if (j<=filled || rest) stroke(c,groove,'#100e36',1.8);
                    else stroke(c,groove,'#ae98ac',1.2);
                }
                for (let j=0;j<batch;j++) {
                    const cx = cell*(j+.5);
                    if (j<filled) {
                        shape(c,spark,cx,-h*.08,min(cell*.36,h*.38),ivory,-.1);
                    } else if (live && j===filled) shape(c,spark,cx,0,min(cell*.36,h*.34),gold);
                }
            }
            c.restore();
            if (fresh) {
                const cx = cell*(filled-.5);
                halo(c,cx,0,h*bank,'#ffcc56dc');
                shape(c,spark,cx,-h*.12,h*bank,ivory,.22);
            }
            if (live && reopen) {
                c.globalAlpha = reopen;
                stroke(c,bar.path,'#fff9ae',3.6);
                if (!reduced) shape(c,spark,w*(1-reopen),-h*.43,h*.78,ivory,.1);
            }
            c.restore();
        }
        c.restore();
    }

    // Scatter dry pastel along three curved strokes once per palette. Dabs
    // are seeded so the paper grain follows the brush without flickering.
    const warmth = ['#ff743e','#ffbc54','#fff3bf'];
    const frost = ['#599cff','#75eaff','#e3ffff'];
    const dusk = ['#9c72ff','#ff94e0','#ffe7fb'];
    const dashColors = {
        black:dusk, siamese:dusk, sphynx:dusk, sphynxBoss:dusk, eclipse:dusk,
        frost, lynx:frost, russianblue:frost, kitten:frost, ragdoll:frost,
    };
    const brushes = new Map();
    function dashBrush(colors) {
        if (brushes.has(colors)) return brushes.get(colors);
        function sheet() {
            const layer = document.createElement('canvas');
            layer.width = 320;
            layer.height = 168;
            return layer.getContext('2d');
        }
        const body = sheet(), wisps = sheet();
        let seed = 421;
        function rand() {
            seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        }
        // u is distance behind the cat. Loosen the bristles and skip more
        // paper toward the end of the stroke.
        function sweep(b, near, length, y, bend, radius, color, density) {
            b.fillStyle = color;
            for (let i = 0; i < length * radius * density; i++) {
                const u = rand();
                const d = (rand() + rand() + rand() - 1.5);
                const x = 302 - near - u * length;
                const center = 84 + y * sin(2.6*u) + bend * sin(u * Math.PI) + 12 * sin(5*u);
                const width = radius * (.76 + .22 * sin(8*u) + u * .28);
                const size = (1.5 + rand() * 2.4) * (1 - u * .5);
                b.globalAlpha = (.28 + .72 * rand()) * (1 - u ** 3) * min(1,u*10);
                b.fillRect(x, center + d * width, size * (1 + rand()), size);
            }
        }
        sweep(body,0,289,0,9,27,colors[0],1.2);
        sweep(body,2,271,0,9,20,colors[1],1.4);
        sweep(body,6,246,-3,9,8,colors[2],1.25);
        sweep(wisps,0,245,-26,-22,8,colors[1],1.65);
        sweep(wisps,3,209,-27,-22,3,colors[2],2);
        sweep(wisps,26,188,31,27,7,colors[0],1.35);
        sweep(wisps,28,175,30,27,4,colors[1],1.9);
        const brush = {body:body.canvas, wisps:wisps.canvas};
        brushes.set(colors,brush);
        return brush;
    }

    // The brush starts at the takeoff point. Keep a short path in board
    // coordinates so a wall or a turn can't swing old paint around the cat.
    function startDash({x,y,size,spin}) {
        return {points:[{x,y}], length:0, radius:size, age:0, idle:0, fade:0, side:spin};
    }

    function drawDash(c, cat, pose, dt, reduced) {
        const {x,y,size:r} = cat;
        let d = pose.dash;
        if (reduced || cat.captured || (d && r !== d.radius)) {
            pose.dash = null;
            return;
        }
        const moving = cat.leap && !cat.attack;
        if (!d && !moving) return;
        if (!d) {
            pose.dash = startDash(cat);
            return;
        }
        const points = d.points;
        const head = points[points.length-1];
        const step = Math.hypot(x-head.x,y-head.y);
        // A resize or a scene change can remap the whole playfield.
        if (step > r*(.12+dt*18) && moving) {
            pose.dash = startDash(cat);
            return;
        }
        d.age += dt;
        if (moving && step > .001*r) {
            d.idle = 0;
            if (d.fade) {
                pose.dash = startDash(cat);
                return;
            }
            // Combine straight runs into one draw. Keep the corner when
            // another cat or the edge of the board changes the heading.
            const prev = points[points.length-2];
            if (prev) {
                const dx = x-prev.x, dy = y-prev.y;
                const span = Math.hypot(dx,dy);
                if (span > step && Math.abs((y-head.y)*dx-(x-head.x)*dy) < .008*r*span) {
                    d.length -= head.span;
                    points.pop();
                }
            }
            const last = points[points.length-1];
            const span = Math.hypot(x-last.x,y-last.y);
            points.push({x,y,span});
            d.length += span;
            while (points.length>2 && d.length-points[1].span > 2.95*r) {
                d.length -= points[1].span;
                points.shift();
            }
        } else if (!moving || (d.length && (d.idle += dt) > .04)) {
            d.fade = min(1,d.fade+dt/.24);
            if (d.fade===1) {
                pose.dash = null;
                return;
            }
        }

        const length = min(2.95,d.length/r)*(1-d.fade*d.fade);
        if (length < .01) return;
        const light = clamp(length/1.33)*(1-d.fade);
        const palette = dashColors[cat.id] || warmth;
        const brush = dashBrush(palette);
        const spread = (.6 + .09*sin(10*d.age) + .17*d.fade)*(.49+.51*light);
        let offset = 0;
        for (let i=points.length-1; i>0 && offset<length; i--) {
            const end = points[i], start = points[i-1];
            const span = min(length-offset,end.span/r);
            const angle = Math.atan2(end.y-start.y,end.x-start.x);
            c.save();
            c.translate(end.x,end.y);
            c.rotate(angle);
            c.scale(r,d.side*r);
            // A slice of the same brush for each segment. No part of the
            // stroke extends back past takeoff, even on a very short jump.
            const scale = 320/length;
            c.globalAlpha = .88*light;
            for (const layer of [brush.wisps,brush.body]) {
                c.drawImage(layer,max(0,(length-offset-span)*scale),0,span*scale,168,
                    -span,-spread,span,2*spread);
            }
            for (let j=0; j<14; j++) {
                const u = (d.age*1.28 + .382*j) % 1;
                const behind = u*length-offset;
                if (behind<0 || behind>=span) continue;
                const py = (j%2 ? 1 : -1) * (.1 + (.17+.41*sin(j*7.3)**2)*u) + .09*sin(j+u*4);
                const shine = sin(Math.PI*u);
                c.globalAlpha = light*shine;
                if (j%5===0) shape(c,spark,-behind,py,.035+.057*shine,palette[2],-angle*d.side+.3*sin(j+u*5));
                else dot(c,-behind,py,.012+.018*shine,palette[j%3]);
            }
            c.restore();
            offset += span;
        }
    }

    function dizzyStar(c, x, y, r, angle, sleepy = false) {
        shape(c,star,x,y+r*.12,r*1.12,sleepy ? '#518556' : '#d57726',angle);
        shape(c,star,x,y,r,sleepy ? mint : gold,angle);
        shape(c,spark,x-r*.23,y-r*.13,r*.37,ivory);
    }

    function orbitStars(c, cat, t, slow, r) {
        const {x,y} = cat;
        const center = y - r*1.12;
        // A shallow ellipse connects the stars as they wobble together.
        c.beginPath();
        c.ellipse(x,center,r*.77,r*.21,.08*sin(t*6),0,TAU);
        c.strokeStyle = slow ? '#b8f28a92' : '#ffe593a3';
        c.lineWidth = clamp(r*.042,1.1,3);
        c.stroke();
        for (let i = 0; i < 3; i++) {
            const a = t*6.7*cat.spin + i*TAU/3 + .38;
            const radius = clamp(r*.184,6.25,16) * (1 + .22*sin(a));
            dizzyStar(c,x+.77*r*cos(a),center+r*(.21*sin(a)+.06*sin(t*6)*cos(a)),
                radius,.42*sin(2*a),slow);
        }
    }

    const shield = new Path2D('M0 -20 Q9 -14 18 -14 C19 5 14 13 0 20 C-13 14 -18 5 -18 -14 Q-8 -14 0 -20Z');
    const shade = new Path2D('M0 -20 Q8 -14 18 -14 C19 5 14 13 0 20Z');
    const pad = new Path2D('M-8 4 Q-4 -2 0 -2 Q4 -2 8 4 C11 10 6 10 0 9 C-6 10 -11 10 -8 4Z');

    // Let the same dizzy stars fall onto the shield, then glance off its
    // rim. Flatten the flight near the HUD so the rebound stays in view.
    function deflect(c,r,half,age,space,reduced) {
        const size = clamp(r*.16,5.5,14);
        const rise = clamp(space-half-size,0,r*.86);
        for (let i=-1;i<=1;i++) {
            const t = age-.17-.025*i;
            const k = clamp(t/.46);
            const incoming = clamp(-t/.14);
            const x = i*(half*.65 + r*.28*incoming)+(i*1.1+.19)*k*r;
            const y = -half*(i ? .72 : 1) - rise*(incoming+(i ? 2.6 : 3.9)*k*(1-k)) +
                (i ? .55 : .21)*r*k*k;
            c.globalAlpha = clamp((1-k)*3);
            if (!reduced && k>.12) {
                dot(c,x-i*size*.6,y+size*(1-2*k),size*.24,ivory);
                dot(c,x-i*size,y+size*1.6*(1-2*k),size*.12,gold);
            }
            dizzyStar(c,x,y,size*(1-.27*k),i*.54+4*k);
        }
    }

    function drawGuard(c,cat,pose,top,reduced,lesson) {
        const intro = lesson ? cat.shieldAge ?? Infinity : Infinity;
        if (intro < 0) return;
        const r = cat.size*pose.artScale;
        const half = lesson ? clamp(r*.32,12,28) : clamp(r*.26,11.5,18);
        const ears = cat.type.isBoss ? 1.04 : .91;
        const y = max(top+half*1.4,cat.y-r*(ears+.12*pose.pounce)-half);
        const swat = pose.swat?.stars;
        const age = reduced ? .35 : pose.swat?.age;
        const hit = swat ? clamp(1-Math.abs(age-.17)/.18) : 0;
        c.save();
        c.translate(cat.x+r*.24*pose.facing,y);
        if (!reduced && intro < .52) shieldArrival(c,half,intro);
        else paintShield(c,half,hit);
        if (swat) deflect(c,r,half,age,y-top,reduced);
        c.restore();
    }

    // A little upward spring followed by a glint across the enamel.
    // Four-point glints leave the five-point stars for the actual deflection.
    function shieldArrival(c,half,age) {
        if (!age) return;
        const rise = 1-(1-clamp(age/.15))**2;
        const pop = .32*sin(Math.PI*clamp(age/.29)) - .06*sin(Math.PI*clamp((age-.29)/.16));
        const light = sin(Math.PI*clamp(age/.52));
        c.save();
        c.translate(0,half*(.48*(1-rise)-.74*pop));
        c.rotate(-.17*(1-rise)+.09*pop);
        c.globalAlpha = light;
        halo(c,0,0,half*3.7,'#84ecffda');
        c.globalAlpha = 1;
        const size = half*(rise+pop);
        paintShield(c,size);
        const shine = clamp((age-.12)/.27);
        if (shine>0 && shine<1) {
            c.save();
            c.scale(size/20,size/20);
            c.clip(shield);
            c.rotate(.38);
            c.fillStyle = '#fff9dc99';
            c.fillRect(-30+shine*52,-24,8,48);
            c.restore();
        }
        c.restore();
        for (let i=-2;i<=2;i++) {
            const k = clamp((age-.07-.03*Math.abs(i))/.39);
            if (!k || k===1) continue;
            const a = i*.76, d = half*(1.28+1.62*k*(2-k));
            const x = d*sin(a), y = -.88*d*cos(a);
            const pulse = sin(Math.PI*k);
            const s = half*(i%2 ? .28 : .43)*pulse;
            shape(c,spark,x,y,s,i%2 ? '#abffff' : ivory,.38*(k-.5));
            dot(c,x*.79+.18*half,y*.83-.18*half,.085*half*pulse,gold);
        }
    }

    function paintShield(c,half,hit=0) {
        c.save();
        const scale = half*(1+.19*hit)/20;
        c.scale(scale,scale);
        if (hit) halo(c,0,0,44,'#ffdf63db');
        stroke(c,shield,'#10204ad9',8);
        stroke(c,shield,DizzyArt.pigment('#ffc741'),5);
        stroke(c,shield,ivory,2);
        c.fillStyle = DizzyArt.pigment(hit>.6 ? '#63e1f8' : '#3685dc');
        c.fill(shield);
        c.fillStyle = DizzyArt.pigment(hit>.6 ? '#2b9bd7' : '#2152ad');
        c.fill(shade);
        c.fillStyle = DizzyArt.pigment(ivory);
        c.fill(pad);
        for (const side of [-1,1]) {
            dot(c,side*3.4,-8,3,ivory);
            dot(c,side*9.8,-3.9,2.7,ivory);
        }
        c.restore();
    }

    function shieldIcon(canvas) {
        const c = canvas.getContext('2d');
        c.lineJoin = 'round';
        c.translate(canvas.width/2,canvas.height/2);
        paintShield(c,canvas.width*.41);
    }

    function swipe(c, cat, swat, reduced, r) {
        const {x,y} = cat;
        const age = reduced ? .25 : swat.age;
        c.save();
        c.translate(x,y);
        c.scale(swat.side,1);
        if (age > .08 && age < .35) {
            const k = clamp((age-.08)/.12);
            c.save();
            c.scale(r,r);
            c.globalAlpha = clamp((.35-age)/.11);
            for (let i=0;i<3;i++) {
                const dir = i-1;
                const start = .77 + .115*dir;
                c.beginPath();
                c.moveTo(start,.54 + dir*.04);
                c.quadraticCurveTo(start+.48*k,.35-.46*k,start+.37,.47-k*.96);
                c.strokeStyle = '#ffbf45';
                c.lineWidth = .076;
                c.stroke();
                c.strokeStyle = ivory;
                c.lineWidth = .038;
                c.stroke();
            }
            c.restore();
        }
        c.restore();
    }

    // Tint only the culprit's moving silhouette. This one small scratch
    // surface is used exclusively on a cut, including on file:// pages
    // where the cat artwork cannot be read back from a canvas.
    let litCat;
    function flashCat(c, cat, pose, t, glow, theme) {
        if (!litCat) {
            const sheet = document.createElement('canvas');
            sheet.width = sheet.height = 384;
            litCat = sheet.getContext('2d');
        }
        const b = litCat;
        b.clearRect(0,0,384,384);
        DizzyArt.drawCat(b, cat.id, 192, 192, 240, pose, t);
        b.save();
        b.globalCompositeOperation = 'source-atop';
        b.fillStyle = theme.core;
        b.globalAlpha = .49 * glow;
        b.fillRect(0,0,384,384);
        b.restore();
        c.save();
        const d = 1.6*cat.size*pose.artScale;
        c.shadowColor = theme.color + Math.round(255*glow).toString(16).padStart(2,'0');
        c.shadowBlur = clamp(d*.18,9,24);
        c.drawImage(b.canvas,-d,-d,d*2,d*2);
        c.restore();
    }

    function drawCat(c, cat, index, time, pose, slow, reduced, flash, theme) {
        const { x, y, captured } = cat;
        const r = cat.size*pose.artScale;
        if (captured && cat.age >= .57) return;
        const age = captured ? clamp(cat.age / .57) : 0;
        const bounce = captured ? sin(min(1, age * 2) * Math.PI) : 0;
        const lift = reduced ? 0 : .5 * bounce + age * .7;
        const size = reduced ? 1 : (1 + bounce * .23) * (1 - age ** 2);
        const wobble = pose.dizzy && !reduced && !captured ? clamp(cat.dizzy*6) *
            (.32-.07*pose.small) * sin(time*15) * cat.spin : 0;
        c.save();
        c.globalAlpha = 1 - age ** 3;
        c.save();
        c.translate(x, y + .84 * r);
        c.scale(size * (.72 + pose.run * .17 - pose.pounce * .2), .13);
        dot(c, 0, 0, r, '#07164563');
        halo(c, 0, 0, r * 1.45, '#0816348f');
        c.restore();
        if (slow || cat.type.isBoss) {
            halo(c, x, y, r * 1.6, slow ? '#a4eda07d' : '#ffc85c89');
        }
        c.translate(x, y - r * lift);
        c.translate(0,r*.56);
        c.rotate(wobble - pose.lean);
        c.translate(0,-r*.56);
        c.scale(pose.facing, 1);
        const t = time + index * 1.53;
        if (flash && !captured) flashCat(c,cat,pose,t,flash,theme);
        else DizzyArt.drawCat(c, cat.id, 0, 0, r * 2 * size, pose, t);
        c.restore();

        if (captured) return;
        if (pose.swat) swipe(c,cat,pose.swat,reduced,r);
        else if (!pose.escaping && (pose.dizzy || slow)) orbitStars(c,cat,time,slow,r);
    }

    // The line can break at the tip or halfway down an earlier segment.
    // Find the two directions away from the actual hit, in stroke order.
    function snappedLine({x,y,cat,trail=[]}, theme, hot, time, quiet) {
        let segment = 1, distance = Infinity;
        for (let i=1;i<trail.length;i++) {
            const a = trail[i-1], b = trail[i], dx = b.x-a.x, dy = b.y-a.y;
            const k = clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy || 1));
            const d = (x-a.x-k*dx)**2 + (y-a.y-k*dy)**2;
            if (d < distance) { segment=i; distance=d; }
        }
        return {x,y,cat,trail,theme,hot,time,quiet,segment,age:0};
    }

    const trinkets = {
        catnip: new Path2D('M-4 11 Q-21 -1 -4 -15 L6 -19 L6 -14 L12 -16 Q20 8 -4 11 Z'),
        twin: new Path2D('M-1 7 C-1 20 -19 18 -18 6 Q-17 -5 -8 -2 Q-1 -4 -1 7 Z M18 6 C21 19 2 22 1 10 Q0 0 8 0 Q16 -3 18 6 Z'),
        clock: new Path2D('M-12 -15 H12 Q12 -5 3 0 Q12 5 12 15 H-12 Q-12 5 -3 0 Q-12 -5 -12 -15 Z'),
        bell: new Path2D('M-16 10 Q-11 6 -11 -3 C-11 -17 11 -17 11 -3 Q11 6 16 10 Q0 14 -16 10 Z'),
    };
    function powerIcon(canvas, kind) {
        canvas.width = canvas.height = 64;
        const c = canvas.getContext('2d');
        c.lineCap = c.lineJoin = 'round';
        drawPickup(c, {x:32, y:32, r:29, kind}, 0, makeGrain(c), false);
    }

    function drawPickup(c, pickup, time, grain, glow = true) {
        const { x, y, r, kind } = pickup;
        const color = DizzySim.powers[kind].color;
        c.save();
        c.translate(x, y + 3 * sin(time * 3));
        c.scale(r / 20, r / 20);
        c.rotate((kind === 'catnip' ? .22 : -.12) + .1 * sin(time * 3));
        if (glow) halo(c, 0, 0, 38, color + 'ae');
        if (kind === 'twin') {
            const stem = new Path2D('M-10 3 Q-1 -4 1 -15 Q11 -7 10 3');
            stroke(c, stem, ivory, 5);
            stroke(c, stem, '#549e49', 3);
            shape(c, new Path2D('M0 0 Q-13 4 -15 -4 Q-5 -8 0 0'), 1,-14,1,mint);
        } else if (kind === 'bell') {
            dot(c, 0, 13, 5, ivory);
            dot(c, 0, -14, 5, gold);
            dot(c, 0, -14, 2, ink);
        }
        const icon = trinkets[kind];
        stroke(c, icon, ink, 5.5);
        stroke(c, icon, ivory, 3.5);
        c.fillStyle = kind === 'twin' ? '#fa4674' : color;
        c.fill(icon);
        c.fillStyle = grain;
        c.fill(icon);
        if (kind === 'catnip') {
            stroke(c, new Path2D('M-9 17 Q-4 4 7 -10 M-3 6 L-6 -4 M0 0 L7 -1'), '#356d4c', 2.8);
        } else if (kind === 'clock') {
            stroke(c, new Path2D('M-13 -16 H13 M-13 16 H13'), gold, 4);
            shape(c, new Path2D('M-7 -9 H7 L0 0 Z M0 4 L8 12 H-8 Z'),0,0,1,'#28528e');
        } else if (kind === 'twin') {
            dot(c, -12, 3, 2.5, ivory);
            dot(c, 7, 5, 2.5, ivory);
        } else {
            stroke(c, new Path2D('M-6 -5 Q-1 4 6 -4 Q-1 10 -6 -5'), '#c06c15', 2.5);
            stroke(c, new Path2D('M-12 8 Q0 10 12 8'), '#c06c15', 2);
        }
        shape(c, spark, -15, -13, 5 + sin(time * 4), ivory);
        shape(c, spark, 16, 7, 4, gold);
        c.restore();
    }

    function drawStorm(c, hazard, time, grain) {
        const { x, y, r } = hazard;
        c.save();
        c.translate(x, y + sin(time * 2.6) * 2);
        c.scale(r / 32, r / 32);
        halo(c, 0, 0, 54, '#ff604688');
        stroke(c, cloud, '#ff9c79', 5);
        const sky = c.createLinearGradient(0, -26, 0, 10);
        sky.addColorStop(0, '#7673bd');
        sky.addColorStop(.58, '#3a346f');
        sky.addColorStop(1, '#211946');
        c.fillStyle = sky;
        c.fill(cloud);
        c.save();
        c.globalAlpha = .46;
        c.fillStyle = grain;
        c.fill(cloud);
        c.restore();
        // A scowl and a large, uneven bolt distinguish the hazard from
        // collectibles even if the player can't see the coral warning rim.
        const scowl = new Path2D('M-16 -10 L-7 -6 M16 -10 L7 -6 M-3 -1 Q0 -4 3 -1');
        stroke(c, scowl, '#fff1b6', 3.6);
        stroke(c, bolt, '#eb5c44', 4);
        c.fillStyle = gold;
        c.fill(bolt);
        c.fillStyle = grain;
        c.fill(bolt);
        c.globalAlpha = .75 + .25 * sin(time * 5);
        const sparks = new Path2D('M-23 17 L-26 21 M-17 19 L-21 28 M21 18 L19 23');
        stroke(c, sparks, '#ff9577', 3.5);
        c.restore();
    }

    function drawFinalStar(c, x, y, size, t, theme) {
        // The last cat leaves a shooting star as it disappears. Finish the
        // animation before the one-second results transition.
        if (t < .35) return;
        const k = (t - .35) / .65;
        const span = clamp(size, 24, 56);
        c.globalAlpha = clamp((1 - k) * 3);
        for (let i = 0; i < 9; i++) {
            const a = i * TAU / 9 + k * .4;
            const d = span * (1.25 + (i % 2 ? .7 : 1.1) * k);
            shape(c, spark, x + d * cos(a), y + d * sin(a),
                span * .22 * sin(k * Math.PI), ivory, a);
        }
        comet(c, x, y, span * min(1, k * 4) * (1 - k ** 3), .25 * sin(k * TAU), theme);
    }

    function create(canvas) {
        const c = canvas.getContext('2d');
        const grain = makeGrain(c);
        const effects = [], labels = [];
        const poses = new Map();
        let time = 0, lastCatch, cut, theme = trails[0], hot = false;

        function reset() {
            effects.length = labels.length = 0;
            poses.clear();
            lastCatch = cut = null;
            hot = false;
            time = 0;
        }

        function poseFor(cat) {
            if (!poses.has(cat)) poses.set(cat, { facing: cat.facing });
            return poses.get(cat);
        }

        // One caption per gesture, even if that loop catches several cats.
        // Bonuses arrive immediately after the loop, before the next draw.
        function label(e, text, color, offset = 40) {
            const x = e.x, y = e.y - offset;
            const nearby = labels.find(l => Math.abs(x - l.x) < 130 && Math.abs(y - l.y) < 38);
            if (nearby) labels.splice(labels.indexOf(nearby), 1);
            // A caption clamped against the HUD can cover the very shield
            // or warning it refers to. Keep a second anchor below the pips.
            const below = e.type==='loop' ? e.y + 1.34*e.cats[0].size + 31 : null;
            labels.push({ x, y, below, text, color, age: 0, life: .98 });
            return labels[labels.length - 1];
        }

        function burst(x, y, r, color, count) {
            for (let i = 0; i < count; i++) {
                const a = i * TAU / count + .24 * Math.random();
                const size = r * (.8 + Math.random());
                effects.push({
                    kind: 'spark', x, y, dx: cos(a) * size, dy: sin(a) * size,
                    path: i % 3 ? spark : star,
                    color: i % 4 ? color : ivory,
                    r: 3 + Math.random() * 4,
                    age: 0, life: .4 + .36 * Math.random()
                });
            }
        }

        function bloom(cat, caught) {
            effects.push({
                kind:'bloom', theme, caught, x:cat.x, y:cat.y, r:cat.size,
                age:0, life:caught ? (theme.id==='lives' ? .96 : .79) : .42,
            });
        }

        function event(e) {
            if (e.type !== 'break' && e.trail && e.trail.length > 1) {
                const loop = e.type === 'loop';
                const caught = loop && e.cats.some(cat=>cat.progress>=cat.type.loops);
                // Fit the layout to the actual gesture, without stretching
                // its individual decorations into ovals on a group catch.
                let aspect = 1;
                if (loop) {
                    let left=e.x, right=e.x, top=e.y, bottom=e.y;
                    for (const p of e.trail) {
                        left = min(left,p.x);
                        right = max(right,p.x);
                        top = min(top,p.y);
                        bottom = max(bottom,p.y);
                    }
                    aspect = clamp(Math.sqrt((right-left)/max(1,bottom-top)),.56,1.8);
                }
                effects.push({
                    kind: 'trail', path: linePath(e.trail, loop), loop, caught, theme, aspect,
                    x:e.x, y:e.y, r:loop ? Math.sqrt(e.area/Math.PI) || e.cats[0].size*1.68 : 0,
                    color: e.type === 'storm' ? coral : theme.color,
                    age: 0, life: caught ? .82 : loop ? .48 : .26
                });
            }
            if (e.type === 'loop') {
                const text = e.multi > 1 ? (['', '', 'Double!', 'Triple!'][e.multi] || e.multi + ' cats!')
                    : e.perfect ? 'Perfect!' : '';
                const raised = e.cats.some(cat=>cat.resistant && cat.progress<cat.type.loops);
                label(e, text, text ? gold : ivory, e.cats[0].size * (raised ? 2.28 : 1.88) + 18);
                for (const cat of e.cats) {
                    if (cat.resistant && cat.progress < cat.type.loops) {
                        poseFor(cat).swat = { age:0, side:cat.facing, stars:true };
                    } else if (!e.lesson && cat.progress < cat.type.loops) bloom(cat,false);
                }
            } else if (e.type === 'capture') {
                lastCatch = e.cat;
                const l = labels[labels.length - 1];
                if (l) {
                    if (!l.text) l.text = 'Caught!';
                }
                if (!e.lesson) bloom(e.cat,true);
            } else if (e.type === 'complete' && lastCatch) {
                effects.push({ kind: 'finish', cat: lastCatch, age: 0, life: 1 });
            } else if (e.type === 'depart') {
                const pose = poseFor(e.cat);
                pose.dash = startDash(e.cat);
                pose.impact = pose.swat = null;
            } else if (e.type === 'strike') {
                const pose = poseFor(e.cat);
                pose.impact = {...e, kind:'strike', age:0, life:.4, facing:e.cat.facing};
                effects.push(pose.impact);
            } else if (e.type === 'break') {
                cut = snappedLine(e,theme,hot,time,!!cut);
            } else if (e.type === 'storm') {
                burst(e.x, e.y, 55, coral, 12);
                label(e, 'Keep clouds out!', '#ffbaa0');
            } else if (e.type === 'catnip' || e.type === 'power') {
                const power = DizzySim.powers[e.kind];
                burst(e.x, e.y, 90, power.color, 16);
                label(e, e.kind === 'clock' ? `+${power.bonus}s for the star!` : power.name + '!', power.color);
            } else if (e.type === 'rush') {
                burst(e.x, e.y, e.cat.size * 1.9, gold, 14);
            } else if (e.type === 'escape') {
                label(e, 'Loop closer!', ivory, e.cat.size + 30);
            }
            if (effects.length > 220) effects.splice(0, effects.length - 220);
            if (labels.length > 4) labels.shift();
        }

        function drawEffect(f, reduced) {
            const t = f.age / f.life;
            c.save();
            if (f.kind === 'trail') {
                if (f.loop) loopWash(c,f,t,reduced);
                c.globalAlpha = (f.loop ? .86 : .48) * clamp(1 - f.age/(f.loop ? .48 : .26));
                stroke(c, f.path, f.color, 7 - t * 4);
                stroke(c, f.path, f.theme.core, 2);
            } else if (f.kind === 'bloom') {
                catchBurst(c,f,t,reduced);
            } else if (f.kind === 'strike') {
                DizzyAttacks.strike(c, f, t, reduced);
            } else if (f.kind === 'finish') {
                if (!reduced) drawFinalStar(c, f.cat.x, f.cat.y, f.cat.size, t, theme);
            } else if (!reduced) {
                const spread = 1.25 - .96 * (1 - t) ** 3;
                c.globalAlpha = 1 - t ** 2;
                shape(c, f.path, f.x + f.dx * spread, f.y + f.dy * spread + t * t * 36,
                    f.r * (1 - t ** 2), f.color, t * 2.4);
            }
            c.restore();
        }

        function drawLabel(f, sim, reduced) {
            const t = f.age / f.life;
            const below = f.below!==null && f.y<sim.top+14;
            const y = clamp((below ? f.below : f.y) + (reduced ? 0 : (below ? 18 : -29)*t),
                sim.top + 14, sim.height - 24);
            const text = f.text;
            if (!text) return;
            c.save();
            c.globalAlpha = clamp((1 - t) * 3.6);
            const size = clamp(sim.width / 30, 17, 24);
            c.font = '900 ' + size + 'px Nunito, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            const margin = c.measureText(text).width / 2 + 12;
            const x = clamp(f.x, margin, sim.width - margin);
            c.lineWidth = 5;
            c.strokeStyle = ink;
            c.strokeText(text, x, y);
            c.fillStyle = f.color;
            c.fillText(text, x, y);
            c.restore();
        }

        function draw(sim, dt, { reducedMotion: reduced = false, guide = false, selected = null,
            lesson = false, foreground, trail } = {}) {
            theme = lesson ? trails[0] : themeFor(trail);
            hot = sim.combo >= 10;
            time += dt;
            const t = reduced ? 0 : time;
            const { width, height, cats } = sim;
            // Extra ink on phones, tapered back to the original scale on
            // tablets. Guide, orbit, collision and attack geometry stay put.
            const compact = lesson ? 0 : clamp((580-min(width,height))/160);
            const artScale = 1+.135*compact;
            c.save();
            c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
            c.clearRect(0, 0, width, height);
            c.lineJoin = c.lineCap = 'round';
            if (cut && (cut.age += dt) >= .48) cut = null;
            const calm = reduced || cut?.quiet;
            const flash = cut ? (calm ? .46 : 1) * clamp((.48-cut.age)/.37) : 0;
            for (const list of [effects, labels]) {
                for (let i = list.length - 1; i >= 0; i--) {
                    if ((list[i].age += dt) >= list[i].life) list.splice(i, 1);
                }
            }
            // A rapid second wrap can land while the first is still glowing.
            // Keep old ink beneath live attack lanes, the cats and new ink.
            for (const f of effects) {
                if (f.kind === 'trail' || (!lesson && f.kind === 'bloom')) drawEffect(f, reduced);
            }
            const focus = selected && cats.includes(selected) && !selected.captured ? selected : null;
            const target = focus || cats.find(cat => !cat.captured);
            if (target && (focus || guide || sim.idle > 5)) {
                if (focus) halo(c, target.x, target.y, target.size * 1.72, '#ffe778b0');
                if (!sim.drawing && !target.attack && !target.rest && (!sim.laser.active || focus)) {
                    drawGuide(c, target, t, focus || guide ? 1 : clamp((sim.idle - 5) * 2),theme);
                }
            }
            for (const cat of cats) {
                if (!cat.captured && cat.rush) {
                    const ring = new Path2D();
                    ring.arc(cat.x, cat.y, cat.size * 1.92, 0, TAU);
                    c.save();
                    c.setLineDash([6, 8]);
                    c.lineDashOffset = -t * 12;
                    stroke(c, ring, '#44215b70', 5);
                    stroke(c, ring, '#ffdc77', 2.5);
                    c.restore();
                }
            }
            cats.forEach((cat, i) => {
                const pose = poseFor(cat);
                pose.artScale = artScale;
                pose.small = compact*clamp((52-cat.size)/28);
                const hit = pose.impact;
                if (hit && (hit.age >= .33 || cat.captured || sim.slow || sim.bell)) pose.impact = null;
                pose.strikeAge = pose.impact ? hit.age : -1;
                pose.strike = pose.impact && !reduced ? min(clamp(hit.age/.09),clamp((.33-hit.age)/.24)) : 0;
                pose.strikeAim = pose.impact?.attack;
                pose.strikeKind = pose.strikeAim?.kind;
                DizzyStride.advance(pose, cat, i, dt, sim.laser, reduced, sim.slow || sim.bell);
                const swat = pose.swat;
                pose.swipe = 0;
                if (swat && (!pose.ready || (swat.age += dt*(lesson ? .72 : 1)) >= (reduced ? .35 : .65))) {
                    pose.swat = null;
                } else if (swat) {
                    const k = min(clamp((swat.age-.065)/.12),clamp((.46-swat.age)/.22));
                    pose.swipe = reduced ? 1 : k*k*(3-2*k);
                }
                if (pose.swat && swat.age < .36) pose.facing = swat.side;
                else if (pose.impact && pose.focus) pose.facing = hit.facing;
                else if (!pose.dizzy || cat.attack) pose.facing = cat.facing;
                pose.lean = cat.attack ? cat.attack.dx * pose.windup * .15 * (1-pose.swipe) *
                    (1-pose.thrust) : 0;
                if (cat.attack || (pose.impact && hit.age < .18)) {
                    // Apply the same shoulder pivot, facing and scale as drawCat.
                    // The mark stays in world space after the paw lets go.
                    const joint = DizzyArt.attackAnchor(cat.id,pose,t+i*1.53,pose.roar ? 'muzzle' : 'paw');
                    const r = cat.size*artScale, dx = joint.x*.01*pose.facing, dy = joint.y*.01-.56;
                    const co = cos(pose.lean), si = sin(pose.lean);
                    pose.cast = {x:r*(dx*co+dy*si),y:r*(dy*co-dx*si+.56)};
                    if (pose.impact) {
                        hit.from = {x:pose.cast.x+cat.x-hit.x,y:pose.cast.y+cat.y-hit.y};
                    }
                }
            });
            for (const cat of cats) drawDash(c, cat, poseFor(cat), dt, reduced);
            DizzyAttacks.behind(c, sim, t, reduced, poses);
            if (sim.pickup) drawPickup(c, sim.pickup, t, grain);
            if (sim.cloud) drawStorm(c, sim.cloud, t, grain);
            for (const f of effects) {
                if (f.kind === 'strike' || (!lesson && f.kind === 'finish')) drawEffect(f, reduced);
            }
            cats.forEach((cat, i) => {
                const pose = poseFor(cat);
                drawCat(c, cat, i, t, pose, sim.slow > 0, reduced, cut?.cat === cat ? flash : 0, cut?.theme);
            });
            foreground?.(c);
            for (const cat of cats) {
                const pose = poseFor(cat);
                if (pose.ready) drawGuard(c,cat,pose,sim.top,reduced,lesson);
            }
            if (!lesson) for (const f of effects) if (f.kind === 'spark') drawEffect(f, reduced);
            if (cut) drawSnap(c,cut,calm,grain);
            if (sim.drawing) drawTrail(c,sim.trail,theme,t,grain,hot);
            for (const cat of cats) {
                if (cat.captured) continue;
                if (cat.type.isBoss) drawBossBar(c,cat,poseFor(cat),dt,sim,reduced,grain);
                else drawPips(c, cat, reduced, compact);
                if (!cat.attack) continue;
                const pose = poseFor(cat);
                c.save();
                // Keep the red windup warning beside the shield. Both cues
                // must remain readable while this cat is fighting a loop.
                if (pose.ready) {
                    const x = cat.x - pose.facing*max(29,cat.size*.5);
                    c.translate(clamp(x,20,width-20)-cat.x,0);
                }
                DizzyAttacks.above(c, cat, sim.top, reduced, artScale);
                c.restore();
            }
            if (!lesson) for (const l of labels) drawLabel(l, sim, reduced);
            if (sim.laser.active) drawPointer(c,sim.laser,t,theme);
            c.restore();
        }

        return { reset, event, draw };
    }
    // A freehand sample needs the same brushes as the field, without a
    // simulation, combo heat or any of the capture effects.
    function createTrailPainter(c) {
        const grain = makeGrain(c);
        return (points, id, time, down) => {
            const theme = themeFor(id);
            c.lineJoin = c.lineCap = 'round';
            drawTrail(c,points,theme,time,grain,false);
            if (down) drawPointer(c,points.at(-1),time,theme);
        };
    }

    window.DizzyRenderer = { create, powerIcon, shieldIcon, trails, trailPreview, createTrailPainter };
})();
