// The combat painter consumes the simulation's geometry directly. Warm
// paint marks ground about to be hit. The moving, ivory-edged shapes are
// live hazards. Nothing about an effect's lifetime is decided by a frame.
(() => {
    'use strict';
    const { sin, cos, min, max, PI } = Math;
    const TAU = 2 * PI;
    const ink = '#211639', ivory = '#fff8d9', honey = '#ffce43';
    const red = '#f0394b', coral = '#ff715b', blush = '#ffb890';
    const cyan = '#70e4ff';
    const flame = new Path2D('M-9 5 Q-13 0 -9 -8 L-5 -4 Q-6 -11 3 -15 Q2 -10 5 -7 L9 -10 C15 1 9 10 0 11 Q-6 11 -9 5Z');
    const flare = new Path2D('M9 1 C8 -9 -1 -5 -9 -11 Q-9 -7 -6 -5 Q-12 -7 -16 -3 C-8 -5 -12 3 -4 4 Q-8 6 -12 3 C-9 11 10 11 9 1Z');
    const bolt = new Path2D('M0 -7 L6 -7 L1 -1 L5 -1 L-3 8 L-2 2 L-6 2Z');
    const flash = new Path2D('M0 -11 Q1 -1 9 -1 Q2 1 1 10 Q-1 1 -10 1 Q-2 0 0 -11Z');
    const shard = new Path2D('M0 -10 Q6 -3 0 10 Q-5 4 0 -10Z');
    const petal = new Path2D('M9 0 Q-2 11 -12 -2 Q-5 -7 9 0Z');
    const paw = new Path2D('M-5 -1 C-8 -4 -5 -9 -2 -7 Q3 -6 5 -2 C7 2 3 5 -1 6 C-6 8 -8 5 -5 -1Z');
    const bang = new Path2D('M-2 -6 Q0 -7 2 -6 L1.2 1 L-1.2 1Z');

    // Build each dry pastel once. Dabs cling to the brush as it travels,
    // instead of resampling noise (and sparkling) every frame.
    const brushes = new Map();
    const ember = ['#d9234b','#ff6842','#ffbd45','#fff5c9'];
    const rose = ['#b9326e','#ff5a80','#ffaba4','#fff6d5'];
    const violet = ['#62288b','#a05bff','#ff99de','#fff4fc'];
    const frost = ['#2149b9','#479dff','#71eeff','#f2ffff'];
    const leaf = ['#13694d','#44af5c','#b6e145','#ffffa5'];
    function brush(key, w, h, draw) {
        if (brushes.has(key)) return brushes.get(key);
        const paper = document.createElement('canvas');
        paper.width = w;
        paper.height = h;
        const b = paper.getContext('2d');
        const pigment = b.createImageData(w,h), pixels = pigment.data;
        let seed = 83;
        function noise() {
            seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        }
        // Follow one pressure-sensitive stroke. Blend little dabs into a
        // single tile so there is only one canvas upload per new brush.
        function drag(color, count, point, opacity = 1) {
            const rgb = parseInt(color.slice(1),16);
            const red = rgb>>16, green = (rgb>>8)&255, blue = rgb&255;
            for (let i=0; i<count; i++) {
                const [x,y,pressure] = point(noise());
                const size = .7 + 2.5*noise();
                const alpha = opacity*(.35 + .65*noise());
                const left = x + pressure*(noise()+noise()-1) - size/2;
                const top = y + pressure*(noise()+noise()-1) - size/2;
                const right = min(w,Math.round(left+size));
                const bottom = min(h,Math.round(top+size*(.53+noise()*.84)));
                for (let v=max(0,Math.round(top)); v<bottom; v++) {
                    for (let u=max(0,Math.round(left)); u<right; u++) {
                        const p = 4*(v*w+u);
                        const total = alpha + (1-alpha)*pixels[p+3]/255;
                        const mix = alpha/total;
                        pixels[p] += mix*(red-pixels[p]);
                        pixels[p+1] += mix*(green-pixels[p+1]);
                        pixels[p+2] += mix*(blue-pixels[p+2]);
                        pixels[p+3] = total*255;
                    }
                }
            }
        }
        draw(drag);
        b.putImageData(pigment,0,0);
        brushes.set(key,paper);
        return paper;
    }

    // Coarse pigment, uneven curls of the wrist and a broken highlight.
    // Normalize to a 200px radius, then clip to the real circle or sector.
    function rim(c, r, palette) {
        const image = brush(palette,448,448,drag => {
            function sweep(color,count,inset,width,opacity) {
                drag(color,count,u => {
                    const a = TAU*u;
                    const weight = .82+.22*sin(13*a)+.24*sin(23*a+1)+.1*cos(47*a);
                    const d = 200 - inset*weight;
                    return [224+d*cos(a),224+d*sin(a),width*weight];
                },opacity);
            }
            sweep(palette[0],12500,12,24,.65);
            sweep(palette[1],12300,9,13,.94);
            sweep(palette[2],9700,5,7,1);
            sweep(palette[3],2800,3,5,.8);
            for (let i=0; i<19; i++) {
                const start = i*2.4, length = .08 + .22*sin(i*9)**2;
                drag(palette[1+i%3],185,u=>{
                    const a = start+u*length, d = 183-6*sin(i*5)-8*u;
                    return [224+d*cos(a),224+d*sin(a),2+2*u];
                },.76);
            }
        });
        const s = 1.12*r;
        c.drawImage(image,-s,-s,2*s,2*s);
    }

    // Each pile of chalk has a broad coloured base, a warm core, and
    // wisps that taper at different distances as the brush lifts.
    function streak(c, length, halfWidth, palette, bend = 0) {
        const image = brush('streak'+palette[0]+bend,256,96,drag=>{
            const path = (u,y,width) => [7+242*u,48+y+bend*23*sin(PI*u),width];
            drag(palette[0],5700,u=>path(u,0,17+6*sin(PI*u)),.76);
            drag(palette[1],4700,u=>path(u,1,12+6*sin(PI*u)));
            drag(palette[2],3100,u=>path(u,-1+2*sin(7*u),5+5*sin(PI*u)));
            drag(palette[3],1500,u=>path(u,-1,2+2*sin(PI*u)));
            for (let i=0; i<4; i++) {
                const dir = i%2 ? -1 : 1;
                drag(palette[i%3+1],350,u=>path(.04*i+u*(.72+.08*i),
                    dir*(7+13*sin(PI*u-.1*i)+4*sin(i*17)),1+2*u),.83);
            }
        });
        c.drawImage(image,-.029*length,-2*halfWidth,1.058*length,4*halfWidth);
    }

    function paint(c, path, color, edge, w = 1.8) {
        if (edge) {
            c.lineWidth = w;
            c.strokeStyle = edge;
            c.stroke(path);
        }
        c.fillStyle = DizzyArt.pigment(color);
        c.fill(path);
    }
    function disc(c, x, y, r, color) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
    }
    function halo(c, x, y, r, color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0, color + 'ae');
        g.addColorStop(1, color + '00');
        c.fillStyle = g;
        c.fillRect(x-r,y-r,r*2,r*2);
    }
    function stamp(c, p, x, y, r, color, angle = 0) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.scale(r/10, r/10);
        paint(c,p,color);
        c.restore();
    }
    function outline(c, p, color, w) {
        c.lineWidth = w;
        c.strokeStyle = color;
        c.stroke(p);
    }
    function arc(c, r, start, sweep, color, w) {
        c.lineWidth = w;
        c.strokeStyle = color;
        c.beginPath();
        c.arc(0,0,r,start,start+sweep,sweep<0);
        c.stroke();
    }

    // A golden-angle spiral keeps the impact flecks distributed at any count.
    function flecks(c, r, amount, t, color) {
        c.save();
        for (let i = 0; i < amount; i++) {
            c.rotate(2.4);
            const d = r * (.75 + .25 * sin(i * 23) + .7 * t);
            stamp(c, shard, d, 0, (5 + i % 4) * (1 - t), i % 3 ? color : ivory, 1.25);
        }
        c.restore();
    }
    function snowflake(c,r) {
        const image = brush('snowflake',224,224,drag=>{
            for (let i=0;i<6;i++) {
                const a = i*PI/3, x = cos(a), y = sin(a);
                const point = (along,across,width) => [112+along*x-across*y,112+along*y+across*x,width];
                drag(cyan,980,u=>point(99*u,0,14-7*u));
                drag(ivory,870,u=>point(99*u,-1,8-4*u));
                for (const side of [-1,1]) {
                    drag('#f4ffff',410,u=>point(47+31*u,side*u*28,9-5*u));
                    drag(cyan,185,u=>point(17+21*u,side*u*16,6-3*u));
                }
            }
        });
        c.drawImage(image,-r,-r,r*2,r*2);
    }

    function pawPrint(c, r, palette = ember) {
        c.save();
        c.scale(r/10,r/10);
        c.translate(-2,0);
        paint(c,paw,palette[3],palette[0],2);
        for (const i of [-1,0,1]) {
            const x = i ? 5.5 : 9;
            disc(c,x,i*6,3.6,palette[0]);
            disc(c,x,i*6,2.5,palette[3]);
        }
        c.restore();
    }

    // A warning accompanies the stance just before a strike.
    function above(c, cat, top, reduced, artScale = 1) {
        const {attack} = cat;
        if (!attack) return;
        const size = cat.size * artScale;
        const t = min(1,attack.age/attack.duration);
        const r = min(11,max(artScale>1 ? 8.5 : 7,size*.24)) * 1.23;
        c.save();
        c.translate(cat.x,max(top + r*1.6,cat.y - size - r - 3));
        c.scale(r/10,r/10);
        const beat = reduced ? 1 : .45 + .55*ease(attack.age/.12) + .09*sin(PI*t*5)*t;
        c.scale(beat,beat);
        halo(c,0,0,21,red);
        for (const dir of [-1,1]) {
            stamp(c, shard, dir*16, -4, 2+5*t, honey, dir*1.1);
            stamp(c, shard, dir*15, 3, 1+3*t, ivory, -dir*.95);
        }
        paint(c, flame, '#c92147', ink, 5);
        paint(c, flame, '#d32241', ivory, 2);
        paint(c, bang, ivory);
        disc(c,0,5,1.75,ivory);
        c.restore();
    }

    function blossom(c,r,palette) {
        const petal = new Path2D('M0 1 Q-7 -6 -3 -9 Q-2 -11 0 -9 Q5 -12 3 -5 Q2 -1 0 1Z');
        c.save();
        c.scale(r/10,r/10);
        for (let i=0;i<5;i++) {
            c.rotate(TAU/5);
            paint(c,petal,palette[2],palette[3],.9);
            stamp(c,shard,0,-4,3,palette[1]);
        }
        disc(c,0,0,2.8,honey);
        disc(c,-.7,-.5,1.2,ivory);
        c.restore();
    }

    // Avoid tinting the safe inner lane. Both the paper wash and the rough
    // strokes are clipped to the exact boundary used by the simulation.
    function warnArea(c, a, t, cat, reduced) {
        const {r,inner = 0,angle = -PI/2,arc:span = TAU} = a;
        const arrive = reduced ? 1 : ease(a.age/.19);
        const palette = swatches[cat.id] || ember;
        const zone = new Path2D();
        zone.arc(0,0,r,angle,angle+span,span<0);
        if (inner) zone.arc(0,0,inner,angle+span,angle,span>0);
        else zone.lineTo(0,0);
        zone.closePath();
        const wash = c.createRadialGradient(0,0,inner,0,0,r);
        wash.addColorStop(0,'#ef334f5c');
        wash.addColorStop(.65,'#ff315237');
        wash.addColorStop(1,'#ff463b89');
        c.save();
        c.clip(zone);
        // The line describes the whole danger area immediately. The
        // colour blooms out to meet it, never crossing the safe centre.
        c.fillStyle = wash;
        const radius = inner+(r-inner)*arrive;
        c.beginPath();
        c.arc(0,0,radius,0,TAU);
        c.fill();
        c.globalAlpha = .73*arrive;
        rim(c,r,rose);
        if (!reduced && (a.kind==='wave' || a.kind==='roar')) {
            const wave = (2*t)%1;
            c.globalAlpha = .66*sin(PI*wave);
            rim(c,inner+(r-inner)*wave,palette);
        }
        c.restore();
        const chalk = max(2,min(4,r*.035));
        c.save();
        c.globalAlpha = .48+.52*arrive;
        if (inner) {
            arc(c,inner,angle,span,'#ac2145',chalk+2);
            arc(c,inner,angle,span,coral,chalk);
            arc(c,inner,angle,span,ivory,1.3);
        }
        // A single bright running edge reads as a clock even on a small phone.
        arc(c,r,angle,span,'#6d153db8',chalk+3);
        arc(c,r,angle,span,coral,chalk);
        arc(c,r,angle,span*t,red,chalk+3);
        arc(c,r,angle,span*t,ivory,chalk*.62);
        c.restore();
        const tip = angle + span*t, x = r*cos(tip), y = r*sin(tip);
        halo(c,x,y,17,honey);
        stamp(c,flash,x,y,9,ivory,tip);
        if (a.kind === 'mark') {
            c.rotate(reduced ? 0 : .6*(arrive-1));
            groundStamp(c,cat.id,r*arrive*.66,0);
        } else if (a.kind === 'sweep') {
            c.rotate(angle);
            const p = new Path2D();
            p.moveTo(inner,0);
            p.lineTo(r,0);
            c.save();
            c.translate(inner,0);
            streak(c,r-inner,6,ember);
            c.restore();
            outline(c,p,ivory,2);
            const chevron = new Path2D();
            const d = min(6,r*.054), sign = Math.sign(span);
            for (const radius of [.59,.73,.87]) {
                const x = radius*r;
                chevron.moveTo(x-d,sign*7);
                chevron.quadraticCurveTo(x-d*.4,sign*(7+d),x,sign*(7+1.5*d));
                chevron.lineTo(x+d,sign*7);
            }
            outline(c,chevron,red,4.5);
            outline(c,chevron,ivory,1.8);
            c.rotate(span);
            outline(c,p,coral,chalk);
        }
    }

    function scratches(c,r) {
        c.save();
        c.scale(r/10,r/10);
        const p = new Path2D('M-2 -10 Q4 -3 -3 10 Q.5 -2 -2 -10');
        c.rotate(.42);
        for (let i=-1;i<=1;i++) {
            c.translate(i*6,0);
            paint(c,p,ivory,red,2.5);
            c.translate(-i*6,0);
        }
        c.restore();
    }

    const pearl = ['#b43d66','#ff7a89','#ffc3ac','#fff4df'];
    const gold = ['#bc4219','#ff7b22','#ffcf41','#fff7cf'];
    const moon = ['#422060','#7660de','#e4b0ff','#fff2d0'];
    const swatches = {
        persian:pearl, ginger:gold, siamese:moon, russianblue:frost, kitten:frost,
        ragdoll:frost, black:moon, tuxedo:rose, sphynx:violet, sphynxBoss:violet,
        lynx:frost, calico:gold, eclipse:violet, sprout:leaf, berry:rose, frost,
        persianBoss:gold, mocha:gold, scout:gold,
    };
    const ease = t => t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);

    // A claw travels from the curled wrist to the tip of the announced
    // lane. Drag a broad pastel belly and lift to a sharp, dry point.
    function rake(c, length, width, palette, reach, tail, flip) {
        const tile = brush('rake'+palette[0],384,128,drag=>{
            const swipe = (color,count,offset,size,begin=0,end=1) => {
                drag(color,count,v=>{
                    const u = begin+v*(end-begin);
                    const swell = Math.pow(sin(PI*v),.78);
                    const arc = sin(PI*u)*(18+9*u);
                    return [6+371*u,64-arc+swell*offset,1+size*swell*(1.28-.57*v)];
                });
            };
            swipe(palette[0],10700,1,27);
            swipe(palette[1],9000,0,22);
            swipe(palette[2],6100,0,16,.01,.99);
            swipe(palette[3],5300,-3,10);
            swipe(palette[3],1550,14,3,.11,.91);
            swipe(palette[1],1200,23,3,.05,.66);
            swipe(palette[3],1180,-27,2,.34,.94);
        });
        c.save();
        if (flip) c.scale(1,-1);
        // Keep both tips pointed while the stroke grows and lifts away.
        const h = width*2*Math.sqrt(reach-tail);
        c.drawImage(tile,tail*length,-h,(reach-tail)*length,2*h);
        c.restore();
    }

    // All three of Persian's fingers share a palm, then split into three
    // separate tapered strokes. Don't suggest nine different hit lines.
    function rayFrame(a,dir,origin) {
        if (a.inner || !origin) return {start:a.inner || 0,off:0};
        const along = origin.x*cos(dir)+origin.y*sin(dir);
        // Only forward rays leave the raised paw. A cross and Russian
        // Blue's rearward swipe also send lanes out behind the body.
        if (cos(dir)*a.dx+sin(dir)*a.dy < .1) return {start:0,off:0};
        return { start:min(.42*a.r,along*.94),
            off:(origin.y*cos(dir)-origin.x*sin(dir))*.94 };
    }
    function aim(c,a,dir,cat,origin,slot,reduced) {
        const palette = swatches[cat.id] || ember;
        const t = min(1,a.age/a.duration);
        const {start,off} = rayFrame(a,dir,origin);
        const width = a.ballR || min(7,max(3.5,cat.size*.1));
        const reach = a.r-start, charge = reduced ? 1 : ease(a.age/.19);
        const end = reach*charge;
        const launch = reduced ? 0 : ease(1-(a.duration-a.age)/.21);
        c.save();
        c.rotate(dir);
        c.translate(start,0);
        // A short curved connection to the paw, then the locked lane.
        const path = new Path2D();
        path.moveTo(0,off);
        path.quadraticCurveTo(end*.12,0,end*.34,0);
        path.lineTo(end,0);
        c.globalAlpha = 1-(a.kind==='fan' ? .23 : .87)*launch;
        outline(c,path,'#631c4566',2*width+2);
        outline(c,path,'#ff4a5f80',2*width);
        c.save();
        c.beginPath();
        const front = reach*t;
        c.rect(0,-a.r,front,a.r*2);
        c.clip();
        outline(c,path,DizzyArt.pigment(palette[1]),width*1.4);
        outline(c,path,palette[3],2.2);
        c.restore();
        // Keep the exact straight hit line visible underneath the arc
        // of the wrist, including when the cat aims straight up or down.
        const lane = new Path2D();
        lane.moveTo((a.inner || 0)-start,0);
        lane.lineTo(end,0);
        c.lineDashOffset = reduced ? 0 : -t*28;
        c.setLineDash([4,6]);
        c.globalAlpha = .87-.34*launch;
        outline(c,lane,'#6b133f',3.2);
        outline(c,lane,ivory,1.7);
        c.setLineDash([]);
        if (t>.33) {
            halo(c,front,0,width*2.3,palette[1]);
            stamp(c,flash,front,0,width*1.15,palette[3],t*PI);
        }
        const tip = min(16,max(9,width*1.7))*charge;
        if (charge > .05) {
            c.save();
            c.translate(max(0,end-tip*.36),0);
            halo(c,0,0,tip*1.9,red);
            if (a.kind === 'fan') {
                if (cat.id === 'sprout') {
                    stamp(c,petal,0,0,tip*1.15,leaf[0],-.6);
                    stamp(c,petal,0,0,tip,leaf[2],-.6);
                    stamp(c,petal,-tip*.25,tip*.19,tip*.69,ivory,-.6);
                } else {
                    stamp(c,flare,0,0,tip,red);
                    stamp(c,flare,tip*.12,0,tip*.78,honey);
                    stamp(c,flare,tip*.16,0,tip*.48,ivory);
                }
            } else if (a.kind === 'cross' || a.kind === 'zigzag') {
                stamp(c,bolt,0,0,tip*1.48,honey,-PI/2);
                stamp(c,bolt,0,0,tip*.94,ivory,-PI/2);
            } else if (a.kind === 'pounce') pawPrint(c,tip,palette);
            else if (cat.id === 'kitten') blossom(c,tip,frost);
            else if (cat.id === 'persian') stamp(c,shard,0,0,tip,ivory,PI/2);
            else scratches(c,tip);
            c.restore();
        }
        c.restore();
        if (launch && a.kind !== 'fan') {
            paintRay(c,cat,a,dir,origin,slot,launch,0);
        }
    }

    function windup(c, cat, origin, reduced) {
        const a = cat.attack;
        const t = min(1,a.age/a.duration);
        c.save();
        c.translate(cat.x,cat.y);
        c.globalAlpha = .32+.51*t;
        halo(c,0,0,cat.size*(1.26+.5*t),red);
        c.globalAlpha = 1;
        if (a.rays) {
            a.rays.forEach((dir,i)=>aim(c,a,dir,cat,origin,i,reduced));
        } else {
            if (a.center) {
                const x = a.center.x-cat.x, y = a.center.y-cat.y;
                const tether = new Path2D();
                tether.moveTo(origin.x,origin.y);
                tether.lineTo(x,y);
                c.setLineDash([3,9]);
                c.lineDashOffset = reduced ? 0 : -t*54;
                outline(c,tether,blush,2);
                c.setLineDash([]);
                c.lineDashOffset = 0;
                if (!reduced) {
                    const u = ease(t);
                    const px = origin.x+(x-origin.x)*u, py = origin.y+(y-origin.y)*u;
                    const palette = swatches[cat.id];
                    halo(c,px,py,cat.size*.47,palette[1]);
                    stamp(c,flash,px,py,cat.size*.21,palette[3],t*PI);
                }
                c.translate(x,y);
            }
            warnArea(c,a,t,cat,reduced);
        }
        c.restore();
    }

    // The round head is the collision footprint. The streaks get thinner,
    // darker and more broken as they fall behind the projectile.
    function comet(c, h, time, reduced) {
        const {r,angle,cat} = h;
        const sprout = cat.id === 'sprout';
        const palette = sprout ? leaf : ember;
        c.rotate(angle);
        halo(c,0,0,3.6*r,palette[2]);
        const image = brush('fire'+palette[0],224,108,drag=>{
            drag(palette[0],4500,u=>[206-184*u,54+8*sin(9*u),36-20*u],.7);
            drag(palette[1],3600,u=>[206-182*u,54+8*sin(9*u),26-19*u]);
            for (let i=-1; i<2; i++) {
                const length = i ? 134-i*14 : 198;
                const y = u => 54 + i*(15+14*u) + 9*u*sin(8*u+i);
                drag(palette[0],1700,u=>[203-length*u,y(u),16-9*u],.7);
                drag(palette[1],1900,u=>[203-length*u,y(u)-2,10-7*u]);
                drag(palette[2],1200,u=>[203-length*u*.8,y(u)-2,7-5*u]);
            }
            drag(palette[3],1300,u=>[203-130*u,52+6*sin(u*6),8-6*u]);
        });
        const flight = reduced ? 1 : ease(h.age/.19);
        const length = r*(.5+flight*(5.3+.4*sin(16*time+angle)));
        c.drawImage(image,-length,-1.67*r,length+r*.5,r*3.34);
        for (let i=0; i<8; i++) {
            const u = (time*2.7 + i*.382) % 1;
            const y = (i%2 ? 1 : -1)*r*(1+u*.9+.28*sin(i*9));
            stamp(c,sprout ? petal : shard,-u*length,y,(1-u)*.66*r*flight,palette[i%3+1],sprout ? -.45 : PI/2);
        }
        disc(c,0,0,r+1.6,ivory);
        disc(c,0,0,r*.94,palette[1]);
        if (sprout) {
            stamp(c,petal,-.24*r,-.23*r,.96*r,palette[2],-.62);
            stamp(c,petal,.12*r,.23*r,.61*r,ivory,.32);
        } else {
            stamp(c,flare,-.1*r,0,r,honey);
            stamp(c,flare,.08*r,.06*r,.63*r,ivory);
        }
    }

    function pool(c, h, time, reduced) {
        const {r} = h;
        const palette = swatches[h.cat.id];
        const bloom = reduced ? 1 : ease(h.age/.2);
        halo(c,0,0,r*1.6,palette[1]);
        disc(c,0,0,r,palette[0]);
        const image = brush('pool'+palette[0],192,192,drag=>{
            drag(palette[1],7800,u=>{
                const d = 78*sin(u*TAU*7);
                return [96+d*cos(u*TAU*41),96+d*sin(u*TAU*41),12];
            });
            for (let i=0; i<18; i++) {
                const a = i*2.4;
                drag(palette[i%3+1],165,u=>[96+u*83*cos(a),96+u*83*sin(a),3+5*u],.8);
            }
        });
        const d = r*(.52+.48*bloom);
        c.drawImage(image,-d,-d,2*d,2*d);
        rim(c,r,palette);
        arc(c,r,0,TAU,red,5);
        arc(c,r,0,TAU,ivory,2);
        c.rotate(.12*sin(time*6));
        groundStamp(c,h.cat.id,r*(.66+.14*bloom),time);
        for (let i=0;i<6;i++) {
            const a = i*2.4, d = r*(.61+.12*sin(i*4));
            stamp(c,flash,d*cos(a),d*sin(a),r*(.105+.05*sin(time*8+i)),ivory,.22*i);
        }
    }

    const crescent = new Path2D('M3 -10 C-4 -6 -2 4 9 4 C6 11 -6 13 -9 3 C-12 -5 -5 -11 3 -10Z');
    const crown = new Path2D('M-10 -6 L-5 -1 L0 -9 L5 -1 L10 -6 L7 6 Q0 8 -7 6Z');
    function groundStamp(c,id,r,time) {
        if (id==='berry') blossom(c,r,rose);
        else if (id==='frost') snowflake(c,r);
        else if (id==='flare') {
            stamp(c,flame,0,0,r*.85,red);
            stamp(c,flame,0,.05*r,r*.64,honey,.12*sin(7*time));
            stamp(c,flame,0,.24*r,r*.37,ivory);
        } else if (id==='eclipse') {
            stamp(c,crescent,0,0,r,ivory);
            stamp(c,flash,.49*r,-.4*r,.41*r,honey,.24);
        } else if (id==='persianBoss') {
            stamp(c,crown,0,0,r,ivory);
            stamp(c,crown,0,0,r*.78,honey);
        } else {
            c.rotate(-PI/2);
            pawPrint(c,r);
        }
    }
    // The thin clock on the warning closes first. A solid chalk edge and
    // a much deeper wash then show the full extent of the dangerous ground.
    function paintedGround(c,h,time,reduced) {
        const {r,inner,cat:{id}} = h;
        const palette = id==='frost' ? frost : id==='eclipse' || id==='sphynxBoss' ? violet :
            id==='flare' || id==='persianBoss' ? ember : rose;
        const symbol = inner ? .23*r : .42*r;
        if (h.age < h.warmup) {
            warnArea(c,h,h.age/h.warmup,h.cat,reduced);
            c.translate(0,inner ? -(inner+r)*.5 : 0);
            groundStamp(c,id,symbol*.82*(reduced ? 1 : ease(h.age/.22)),time);
            return;
        }
        const zone = new Path2D();
        zone.arc(0,0,r,0,TAU);
        if (inner) zone.arc(0,0,inner,TAU,0,true);
        c.save();
        c.clip(zone);
        c.fillStyle = palette[0]+'a8';
        c.fill(zone);
        const wash = c.createRadialGradient(0,0,inner,0,0,r);
        wash.addColorStop(0,palette[1]+'ac');
        wash.addColorStop(.66,palette[1]+'36');
        wash.addColorStop(1,palette[2]+'a7');
        c.fillStyle = wash;
        c.fill(zone);
        rim(c,r,palette);
        // Swirls of chalk stay inside the collision boundary. The centre
        // of Royale's ring is left entirely unpainted and safe.
        c.globalAlpha = .44;
        c.rotate(time*.35);
        rim(c,r*(.72+.055*sin(5*time)),palette);
        c.restore();
        const remain = (h.duration-h.age)/(h.duration-h.warmup);
        arc(c,r,0,TAU,palette[0],5);
        arc(c,r,0,TAU,ivory,1.8);
        arc(c,r-3,-PI/2,TAU*remain,palette[2],3);
        if (inner) arc(c,inner,0,TAU,ivory,2);
        for (let i=0;i<9;i++) {
            const a = i*2.4+time*.21;
            const d = r*(.73+.14*sin(3*time+i));
            stamp(c,i%3===0 ? flash : shard,d*cos(a),d*sin(a),
                min(8,.085*r),i%2 ? ivory : palette[2],a+1.2);
        }
        c.translate(0,inner ? -(inner+r)*.5 : 0);
        const bloom = reduced ? 1 : ease((h.age-h.warmup)/.15);
        groundStamp(c,id,symbol*(.82+.18*bloom),time);
    }

    function wave(c, h, time) {
        const {r,inner} = h;
        const width = r-inner;
        const palette = swatches[h.cat.id] || rose;
        // Paint between the two live radii. Keep the interior transparent as
        // the ring expands, including when the wave passes close to a cat.
        const band = new Path2D();
        band.arc(0,0,r,0,TAU);
        band.arc(0,0,inner,TAU,0,true);
        c.fillStyle = DizzyArt.pigment(palette[0]);
        c.fill(band);
        c.save();
        c.clip(band);
        arc(c,inner+width*.56,0,TAU,palette[1],width*.58);
        c.rotate(time*.27);
        rim(c,r,palette);
        c.restore();
        arc(c,r,0,TAU,ivory,2);
        arc(c,inner,0,TAU,palette[2],1.4);
        for (let i=0;i<14;i++) {
            const a = i*2.4 + time*.32;
            const d = r + min(9,r*.05)*sin(i*17);
            const length = min(12,r*.085)*(1+.16*cos(time*8+i));
            stamp(c,flash,d*cos(a),d*sin(a),length*(i%3 ? .44 : 1),ivory,.4*i);
            disc(c,(r+4)*cos(a+.05),(r+4)*sin(a+.05),1.7,palette[2]);
        }
    }

    function sweep(c, h, time, reduced) {
        const {angle,r,inner} = h;
        const palette = h.cat.id === 'bengal' ? ember : violet;
        c.rotate(angle);
        if (h.arc < 0) c.scale(1,-1);
        const image = brush('blade'+palette[0],256,208,drag=>{
            // Drag a dense fan of pigment across the leading edge. Let longer
            // curls break away and thin into dry bristles behind it.
            for (let i=0; i<17; i++) {
                const start = 38+12*i;
                const length = 16 + (i/16)**1.5*(97+60*cos(i*1.56));
                const x = u => start - (.0031*length*u+.12)*length*u;
                const y = u => 198 - length*u;
                drag(palette[0],840,u=>[x(u),y(u),24-16*u],.68);
                drag(palette[1],680,u=>[x(u),y(u),18-12*u]);
                if (i%4===0) {
                    drag(palette[2],880,u=>[x(u)+1,y(u),14-9*u]);
                    drag(palette[3],390,u=>[x(u)+4,y(u),5-2*u],.84);
                }
            }
        });
        const w = r-inner;
        const fan = reduced ? 1 : ease(h.age/.18);
        c.drawImage(image,inner-.11*w,-.81*r*fan,1.18*w,.85*r*fan);
        for (let i=0; i<5; i++) {
            const d = inner+w*(.39+.15*i);
            const a = (-.31-.36*sin(i*7)**2)*fan;
            stamp(c,flash,d*cos(a),d*sin(a),min(r*.04,7)*(1+.28*sin(time*9+i)),palette[3],a);
        }
        c.translate(inner,0);
        streak(c,w,8,palette);
        const edge = new Path2D();
        edge.moveTo(0,0);
        edge.lineTo(w,0);
        outline(c,edge,ivory,3);
        stamp(c,flash,w,0,min(16,.14*r),ivory,time*7);
    }

    function behind(c, sim, time, reduced, poses) {
        c.save();
        c.lineCap = c.lineJoin = 'round';
        for (const cat of sim.cats) {
            if (!cat.captured && cat.attack) windup(c,cat,poses.get(cat).cast,reduced);
        }
        for (const h of sim.hazards) {
            c.save();
            c.translate(h.x,h.y);
            const t = reduced ? 0 : time;
            if (h.kind === 'mark') pool(c,h,t,reduced);
            if (h.kind === 'den') paintedGround(c,h,t,reduced);
            if (h.kind === 'fan') comet(c,h,t,reduced);
            if (h.kind === 'wave') wave(c,h,t);
            if (h.kind === 'sweep') sweep(c,h,t,reduced);
            c.restore();
        }
        c.restore();
    }

    function lightning(c,length,r,palette,phase) {
        // A branched lightning stroke follows a steady spine. Only the
        // little kinks move, so a fork never suggests a second hit lane.
        const ink = brush('storm'+palette[0],256,96,drag=>{
            const x = [4,49,44,92,115,111,159,179,173,251];
            const y = [48,36,57,45,32,56,40,37,55,48];
            for (let i=1;i<x.length;i++) {
                const along = (u,w) => [x[i-1]+(x[i]-x[i-1])*u,y[i-1]+(y[i]-y[i-1])*u,w];
                drag(palette[0],840,u=>along(u,16),.7);
                drag(palette[1],680,u=>along(u,11));
                drag(palette[2],520,u=>along(u,6));
                drag(palette[3],340,u=>along(u,3));
            }
            for (const side of [-1,1]) {
                const x = side<0 ? 86 : 144;
                drag(palette[2],480,u=>[x+60*u,45+side*(u*33+6*sin(u*8)),4-3*u]);
            }
        });
        c.drawImage(ink,0,-r*1.5,length,r*3);
        for (let i=0; i<5; i++) {
            const x = length*(.25+i*.153);
            stamp(c,flash,x,sin(12*i+phase*3)*r*.63,r*.35,ivory,i);
        }
    }

    function paintRay(c,cat,a,dir,origin,slot,flight,t) {
        const {start,off} = rayFrame(a,dir,origin);
        const length = a.r-start;
        const {kind} = a;
        const palette = swatches[cat.id] || ember;
        const electric = kind === 'cross' || kind === 'zigzag';
        const r = min(20,length*.135);
        const multi = a.rays.length>1;
        // Rake the tips in succession. They all reach full extension on
        // the simulation tick when the warned lanes cut the player's ink.
        const lag = slot*.085;
        const u = max(0,(flight-lag)/(1-lag));
        if (!u) return;
        const tail = ease((t-.34)/.64);
        const width = r*(multi ? .81 : 1.02)*(1-.45*t);
        c.save();
        c.rotate(dir);
        c.translate(start,0);
        c.transform(1,-off/length,0,1,0,off);
        if (electric) {
            c.save();
            c.beginPath();
            c.rect(length*tail,-r*3,length*(u-tail),6*r);
            c.clip();
            lightning(c,length,r,palette,u+t);
            c.restore();
        } else if (kind === 'pounce' || kind === 'phase' || kind === 'dart') {
            rake(c,length,width,palette,u,tail,false);
            rake(c,length*.94,width*.67,palette,u,tail,true);
            for (let i=1;i<=3;i++) {
                if (i*.23>u || i*.23<tail) continue;
                const x = i*length*.23, y = (i%2 ? -1 : 1)*r*.59;
                if (cat.id === 'kitten') {
                    c.save();
                    c.translate(x,y); c.rotate((u+t)*2+i);
                    blossom(c,r*.53,palette);
                    c.restore();
                } else stamp(c,kind==='phase'?crescent:flash,x,y,r*.48,palette[3],i);
            }
        } else {
            rake(c,length,width,palette,u,tail,off<0);
            if (!multi) {
                // A single swipe has two fine bristle tracks on its edges.
                for (const side of [-1,1]) {
                    c.save();
                    c.translate(0,r*.63*side);
                    rake(c,length*(side===1 ? .84 : .94),width*.35,palette,u,tail,false);
                    c.restore();
                }
            }
        }
        c.translate(length*u,0);
        const bite = min(1,u*3)*(1-t);
        const glow = r*bite;
        halo(c,0,0,max(.1,glow*2.22),palette[1]);
        if (kind === 'pounce') pawPrint(c,glow*1.13,palette);
        else if (kind === 'dart') blossom(c,glow*.9,palette);
        else if (kind === 'phase') stamp(c,crescent,0,0,glow,ivory);
        else stamp(c,flash,0,0,glow*.95,ivory,.2+.62*t);
        if (t>0) {
            // A little tuft of cream fur, snow crystals or sparks breaks
            // away from the tip in the direction of the paw's movement.
            for (let i=0;i<7;i++) {
                const sign = i%2 ? 1 : -1;
                const x = r*(.43+sin(i*45))*(.43+1.8*t);
                const y = sign*r*(.24+.09*i+1.53*t)+r*t*t;
                const shape = i%3===0 ? flash : cat.id==='persian' ? petal : shard;
                stamp(c,shape,x,y,glow*(.29+.2*sin(i*14)**2),palette[1+i%3],i+sign*t*2);
            }
        }
        c.restore();
    }

    function strike(c, e, age, reduced) {
        if (reduced && age > .4) return;
        const t = reduced ? .12 : age;
        const {kind,r,rays,center} = e.attack;
        c.save();
        c.translate(center?.x ?? e.x,center?.y ?? e.y);
        c.globalAlpha *= (1-t*t);
        if (rays && kind !== 'fan') {
            rays.forEach((dir,i)=>paintRay(c,e.cat,e.attack,dir,e.from,i,1,t));
        } else if (kind === 'roar') {
            const palette = e.cat.id==='persianBoss' ? gold : ember;
            const pulse = 1-(1-t)**3;
            disc(c,0,0,r,'#ff534225');
            rim(c,r,palette);
            arc(c,r,0,TAU,ivory,2.6);
            c.save();
            if (e.from) c.translate(e.from.x*(1-pulse),e.from.y*(1-pulse));
            rim(c,r*(.22+.78*pulse),palette);
            arc(c,r*(.22+.78*pulse),0,TAU,palette[2],4);
            c.restore();
            flecks(c,r,28,t,honey);
        } else if (kind === 'mark') {
            flecks(c,r*1.16,12,t,e.cat.id==='berry' ? blush : cyan);
        } else {
            if (e.from) c.translate(e.from.x,e.from.y);
            flecks(c,e.cat.size*.65,9,t,(swatches[e.cat.id]||ember)[2]);
        }
        c.restore();
    }
    window.DizzyAttacks = { behind, above, strike };
})();
