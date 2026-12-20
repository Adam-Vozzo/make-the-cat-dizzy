// A little play in the meadow. Its actors use the gameplay painter and
// reactions, but no clocks, scores or catches are shared with a real round.
(() => {
    'use strict';
    const tau = 2*Math.PI;
    const clamp = n => Math.max(0,Math.min(1,n));
    const ease = n => clamp(n)**2 * (3 - 2*clamp(n));
    const scenes = [
        {length:3.85, cats:['kitten'], name:'Hold the light and draw around a kitten.'},
        {length:6.2, cats:['ginger'], name:'Touching a cat breaks the line. Draw two loops without lifting.'},
        {length:5.3, cats:['black','bengal'], name:'Circle each cat once. One gets dizzy. The cat with a shield stays alert and swipes.'},
        {length:3.25, cats:['kitten','kitten','kitten'], name:'Catch all three kittens in one big loop.'},
    ];

    function paw(c,x,y,r,held) {
        c.save();
        c.translate(x+.39*r,y+.58*r);
        c.rotate(-.5);
        c.scale(r/46,r/46);
        c.translate(0,held ? 0 : -14);
        const pad = new Path2D('M-18 38 Q-15 27 -19 13 C-31 3 -26 -13 -17 -13 C-14 -25 -4 -25 0 -21 C7 -28 18 -19 17 -11 Q31 -7 21 12 Q16 22 19 38 Q3 46 -18 38Z');
        c.lineWidth = 4;
        c.strokeStyle = '#352344';
        c.stroke(pad);
        c.fillStyle = DizzyArt.pigment('#fff3d8');
        c.fill(pad);
        c.fillStyle = '#f68d8e';
        for (const [dx,dy,w,h] of [[-16,-4,4,5],[-6,-12,4,5],[6,-12,4,5],[16,-4,4,5],[0,7,10,8]]) {
            c.beginPath(); c.ellipse(dx,dy,w,h,dx*.03,0,tau); c.fill();
        }
        c.fillStyle = '#e75347';
        c.beginPath(); c.roundRect(-23,25,46,15,6); c.fill();
        c.fillStyle = '#ffc54a';
        c.beginPath(); c.arc(1,32,5,0,tau); c.fill();
        c.restore();
    }

    function show({sound,reduced,done,play,assist}) {
        const stage = document.getElementById('lesson');
        const canvas = stage.querySelector('#show-me'), c = canvas.getContext('2d');
        const landscape = DizzyWorlds.create(stage.querySelector('.grass'));
        const painter = DizzyRenderer.create(canvas);
        const finish = stage.querySelector('.leave');
        const hold = stage.querySelector('.practice-hold');
        const nav = stage.querySelector('nav');
        const cue = stage.querySelector('.lesson-cue');
        const prompt = stage.querySelector('.sr-only');
        const icon = DizzyPanels.icon;
        const events = new AbortController();
        const options = {signal:events.signal};
        finish.innerHTML = icon(play ? 'play' : 'check') + (play ? 'Play' : 'Done');
        hold.innerHTML = icon('loop');
        nav.innerHTML = scenes.map((scene,i) => '<button aria-label="'+scene.name+'" data-beat="'+i+'"></button>').join('');
        stage.showModal();
        finish.focus();
        landscape.select('meadow');

        let index, mode, actors, practice, t, w, h, r, cx, cy, radius, frame, then, previous;
        let pointer, owner, orbit, chosen, outcome, hintUntil, total = 0;
        const tried = new Set();
        const paired = () => index === 2;
        const group = () => index === 3;
        function caption(symbol, text) {
            hintUntil = 0;
            cue.innerHTML = icon(symbol) + text;
            prompt.textContent = text + '. ' + scenes[index].name +
                (mode==='try' ? ' Draw or hold Space to try.' : '');
        }
        function change(next) {
            mode = stage.dataset.mode = next;
            t = hintUntil = 0;
            previous = -1;
            hold.hidden = !assist || mode !== 'try';
            if (mode === 'watch') caption('play','Watch');
            else if (mode === 'try') caption('loop','Your turn');
            else caption('check','Great!');
        }
        function layout() {
            cx = w/2;
            cy = (h-16)/2;
            r = group() ? Math.min(78,w/7.6,(h-106)/6.85) :
                Math.min(99,w/(paired() ? 9.3 : 5.1),(h-103)/4.25);
            r = Math.max(5,r);
            radius = (group() ? 3 : 1.65)*r;
            actors.forEach((cat,i) => {
                cat.size = r;
                cat.x = cx + r*(paired() ? (i ? 2 : -2) : group() ? (i-1)*1.3 : 0);
                cat.y = cy + (group() ? (i===1 ? -1.17 : .68)*r : 0);
                cat.facing = (paired() && !i) || (group() && i===2) ? -1 : 1;
            });
        }
        function point(u,cat) {
            const angle = (u + (paired() ? .25 : 0))*tau;
            return {x:(paired() ? cat.x : cx)+radius*Math.cos(angle), y:cy+radius*Math.sin(angle)};
        }
        function line(u,cat) {
            return Array.from({length:1+Math.ceil(64*u)},(_,i)=>point(Math.min(i/64,u),cat));
        }
        function release() {
            if (owner?.hasPointerCapture(pointer)) owner.releasePointerCapture(pointer);
            pointer = owner = orbit = null;
            hold.removeAttribute('data-held');
        }
        function stop() {
            release();
            practice?.cancel();
        }
        function start(i) {
            stop();
            index = i;
            stage.dataset.beat = i;
            change('watch');
            painter.reset();
            tried.clear();
            practice = null;
            actors = scenes[i].cats.map(id=>({
                id,type:DizzySim.types[id],resistant:DizzySim.types[id].resistant,
                vx:0,vy:0,spin:1,progress:0,age:0,dizzy:0,pounce:0,
            }));
            layout();
            Array.from(nav.children).forEach((b,n)=>b.setAttribute('aria-current', n===i ? 'step' : 'false'));
        }
        function size() {
            w = stage.clientWidth;
            h = stage.clientHeight;
            const dpi = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6/(w*h)));
            canvas.width = Math.round(w*dpi);
            canvas.height = Math.round(h*dpi);
            if (mode === 'try') {
                stop();
                practice.resize(w,h);
            }
            if (actors) layout();
        }
        function end() {
            stop();
            events.abort();
            cancelAnimationFrame(frame);
            stage.close();
            done();
        }

        function demonstrate(dt) {
            const intro = ease((t-.55)/.86);
            if (!index) {
                actors[0].x = cx - r*1.28*(1-intro);
                actors[0].vx = dt ? r*1.28*(intro-ease((previous-.55)/.86))/dt : 0;
            }
            const crossed = at => previous < at && t >= at;
            let trail = [], tip = point(0,actors[0]), held = false, visible = true, target;
            function circle(begin, duration, count=1, catchLast=false, cat=actors[0]) {
                const turns = (t-begin)/duration;
                if (turns >= 0 && turns < count) {
                    held = true;
                    target = cat;
                    trail = line(turns%1,cat);
                    tip = point(turns%1,cat);
                }
                for (let k=1; k<=count; k++) if (crossed(begin+duration*k)) {
                    const cats = group() ? actors : [cat];
                    for (const a of cats) {
                        a.progress++;
                        a.dizzy = a.resistant ? .12 : (paired() ? scenes[index].length : .86);
                    }
                    painter.event({type:'loop',lesson:true,trail:line(1,cat),cats,
                        x:paired() ? cat.x : cx,y:cy,multi:cats.length,area:Math.PI*radius*radius,points:0});
                    sound.play('loop',{combo:k});
                    if (catchLast && k === count) {
                        for (const a of cats) {
                            a.captured = true;
                            painter.event({type:'capture',lesson:true,cat:a,x:a.x,y:a.y,points:0});
                        }
                        sound.play('capture',{cat});
                    }
                }
            }
            if (paired()) {
                // Give the shield its own beat between the first wobble
                // and the paw coming back to circle the guarded cat.
                const shieldAt = 1.95;
                actors[1].shieldAge = t-shieldAt;
                if (crossed(shieldAt)) sound.play('lesson-shield');
                circle(.35,1.4,1,false,actors[0]);
                circle(2.52,1.4,1,false,actors[1]);
                visible = held;
            } else if (group()) {
                circle(.45,1.9,1,true);
                visible = t<2.4;
            } else if (index===1) {
                circle(.32,1.19);
                if (t>=1.51 && t<1.97) {
                    tip.x -= r*1.11*ease((t-1.51)/.46);
                    trail = [point(0),tip];
                    held = true;
                }
                if (crossed(1.97)) {
                    actors[0].dizzy = actors[0].progress = 0;
                    painter.event({type:'break',cat:actors[0],reason:'contact',x:cx+.54*r,y:cy,
                        trail:[point(0),{x:cx+.54*r,y:cy}]});
                    sound.play('break');
                }
                if (t>=1.97 && t<2.95) tip.x -= r*1.11*(1-ease((t-1.97)/.85));
                circle(2.95,1.15,2,true);
                visible = t<5.35;
            } else {
                held = t>.46 && t<1.44;
                circle(1.44,1.52,1,true);
                visible = t<3.08;
            }
            return {trail,drawing:held,laser:{...tip,active:held},visible,target};
        }

        // Use the same line, contact and loop checks as a level. We never step
        // this simulation. The cats hold still and there is no running clock.
        function prepare() {
            practice = DizzySim.practice({ids:scenes[index].cats,width:w,height:h,onEvent:notice});
            actors = practice.cats;
            layout();
            chosen = outcome = null;
        }
        function notice(e) {
            if (e.type==='break') {
                painter.event({...e,lesson:true});
                sound.play('break');
                outcome = 'retry';
            } else if (e.type==='loop') {
                if ((group() && e.multi!==3) || (paired() && e.multi!==1)) {
                    outcome = 'retry';
                    return;
                }
                for (const cat of e.cats) cat.attack = null;
                painter.event({...e,lesson:true});
                sound.play('loop',{combo:e.combo});
                if (paired()) outcome = e.cats[0];
            } else if (e.type==='capture' && outcome!=='retry') {
                painter.event({...e,lesson:true});
                if (practice.caught===1) sound.play('capture',{cat:e.cat});
            } else if (e.type==='complete') outcome = 'win';
            else if (e.type==='release') painter.event({...e,lesson:true});
        }
        function hint(text) {
            caption('retry',text);
            hintUntil = t+1.9;
        }
        function move(x,y) {
            practice.move(x,y);
            if (!outcome) return;
            stop();
            if (outcome==='retry') {
                // A partial group catch can't count toward the next attempt.
                if (group() && practice.caught) {
                    painter.reset();
                    prepare();
                }
                hint(group() ? 'One big loop' : paired() ? 'One at a time' : 'Try again');
            } else if (paired()) {
                tried.add(outcome);
                chosen = null;
                if (tried.size===2) change('success');
                else caption('loop','Now the other');
            } else change('success');
            outcome = null;
        }
        function lift() {
            const incomplete = actors.some(cat=>cat.progress);
            const drawn = practice.trail.length>1;
            practice.up();
            release();
            if (incomplete) hint('Keep holding');
            else if (drawn) hint(group() ? 'One big loop' : 'Try again');
        }
        function beginHold() {
            const cat = chosen || actors.find(a=>!tried.has(a));
            const p = point(0,cat);
            orbit = {cat,turn:0};
            practice.down(p.x,p.y);
            hold.setAttribute('data-held','');
        }
        function follow(dt) {
            const steps = Math.ceil(dt*90);
            for (let i=0; orbit && i<steps; i++) {
                orbit.turn += dt/(steps*(group() ? 1.3 : .86));
                const p = point(orbit.turn,orbit.cat);
                move(p.x,p.y);
            }
        }

        function guides(target) {
            // A guide disappears when its own reaction has been practiced.
            for (const cat of paired() ? actors : [actors[0]]) {
                if (tried.has(cat) || (paired() && cat.progress)) continue;
                const x = paired() ? cat.x : cx;
                const lit = !paired() || target===cat || (mode==='try' && (!chosen || chosen===cat));
                c.save();
                // Leave room for the shield to spring past the dotted line.
                if (cat.shieldAge != null) {
                    c.globalAlpha = reduced ? Number(cat.shieldAge>=0) : ease((cat.shieldAge-.34)/.18);
                }
                c.beginPath();
                c.arc(x,cy,radius,0,tau);
                c.setLineDash([4,9]);
                c.lineCap='round';
                c.strokeStyle = lit ? '#fffbddce' : '#fff7d650';
                c.lineWidth = lit ? 3 : 2;
                c.stroke();
                c.restore();
            }
        }
        function frameAt(now) {
            const dt = document.hidden ? 0 : Math.min(.075,(now-then)/1000 || 0);
            then = now;
            total += dt;
            t += dt;
            if (mode==='watch' && t>=scenes[index].length) {
                painter.reset();
                prepare();
                change('try');
            } else if (mode==='success' && t>1.12) {
                if (index===scenes.length-1) return end();
                start(index+1);
            }
            if (hintUntil && t>hintUntil) {
                hintUntil=0;
                caption('loop','Your turn');
            }
            for (const cat of actors) {
                // While the player draws around the other cat, keep the
                // first reaction on screen for a direct comparison.
                if (paired() && tried.has(cat) && !cat.resistant) cat.dizzy = .8;
                else cat.dizzy = Math.max(0,cat.dizzy-dt);
                if (cat.captured) cat.age += dt;
            }
            if (orbit) follow(dt);
            const stroke = mode==='watch' ? demonstrate(dt) : practice;
            const sim = {width:w,height:h,top:0,cats:actors,hazards:[],combo:0,slow:0,bell:0,
                trail:stroke.trail,drawing:stroke.drawing,laser:stroke.laser};
            landscape.paint(reduced ? 0 : total,sim);
            painter.draw(sim,dt,{lesson:true,reducedMotion:reduced,
                foreground: ctx => landscape.foreground(ctx,sim)});
            c.save();
            c.scale(canvas.width/w,canvas.height/h);
            if (mode==='try' || mode==='watch' && (paired() || sim.drawing)) guides(stroke.target);
            if (stroke.visible) paw(c,sim.laser.x,sim.laser.y,Math.min(53,r*.62),sim.drawing);
            c.restore();
            previous = t;
            frame = requestAnimationFrame(frameAt);
        }

        function press(e) {
            if (mode!=='try' || pointer!==null || orbit || e.button!==0) return;
            e.preventDefault();
            if (assist && e.currentTarget===canvas) {
                const cat = actors.find(a=>!tried.has(a) && Math.hypot(e.clientX-a.x,e.clientY-a.y)<=.6*r);
                if (cat) {
                    chosen = cat;
                    caption('loop','Hold to loop');
                    return;
                }
            }
            pointer = e.pointerId;
            owner = e.currentTarget;
            owner.setPointerCapture(pointer);
            if (owner===hold) beginHold();
            else practice.down(e.clientX,e.clientY);
        }
        canvas.addEventListener('pointermove',e=>{
            if (pointer!==e.pointerId || owner!==canvas) return;
            for (const p of e.getCoalescedEvents?.() || []) {
                move(p.clientX,p.clientY);
                if (!owner) return;
            }
            move(e.clientX,e.clientY);
        },options);
        for (const el of [canvas,hold]) {
            el.addEventListener('pointerdown',press,options);
            el.addEventListener('pointerup',e=>{
                if (pointer!==e.pointerId) return;
                if (owner===canvas) move(e.clientX,e.clientY);
                if (owner) lift();
            },options);
            for (const name of ['pointercancel','lostpointercapture']) {
                el.addEventListener(name,e=>{ if (pointer===e.pointerId) stop(); },options);
            }
            el.addEventListener('contextmenu',e=>e.preventDefault(),options);
        }
        stage.addEventListener('keydown',e=>{
            if (e.code!=='Space') return;
            e.preventDefault();
            if (mode==='try' && !e.repeat && pointer===null && !orbit) beginHold();
        },options);
        stage.addEventListener('keyup',e=>{
            if (e.code==='Space' && orbit && !owner) lift();
        },options);
        nav.addEventListener('click',e=>{
            const button = e.target.closest('button[data-beat]');
            if (button) start(Number(button.dataset.beat));
        },options);
        finish.addEventListener('click',end,options);
        stage.addEventListener('cancel',e=>{e.preventDefault(); end();},options);
        window.addEventListener('resize',size,options);
        window.addEventListener('blur',stop,options);
        document.addEventListener('visibilitychange',stop,options);
        size();
        start(0);
        frame = requestAnimationFrame(frameAt);
    }
    window.DizzyLesson = {show};
})();
