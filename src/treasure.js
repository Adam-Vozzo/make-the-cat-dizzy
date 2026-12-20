// Stars, the collection book and the chest theatre are presentation only.
// The save owns the single draw. Nothing passing by on the reel can change it.
(() => {
    'use strict';
    const { sin, cos, PI } = Math;
    const clamp = v => Math.min(1, Math.max(0, v));
    const label = key => key[0].toUpperCase() + key.slice(1);
    const icon = key => DizzyPanels.icon(key);
    const sample = '<canvas width="480" height="162" aria-hidden="true"></canvas>';

    function meter(chest, gain = 0) {
        if (chest.pending) return '';
        if (chest.collected) return `<div class="full-book">${icon('crown')} All trails found!</div>`;
        const ready = chest.available > 0;
        const {filled,goal} = chest;
        const first = Math.max(0,filled-gain);
        const stars = Array.from({length:goal},(_,i) => `<i class="${i < filled ? 'earned' : ''}${
            i >= first && i < filled ? ' added' : ''}">${icon('star')}</i>`).join('');
        return `<label ${ready ? 'for="chest-button"' : ''} class="chest-meter ${ready ? 'ready' : ''}" data-goal="${goal}" role="img" aria-label="${filled} of ${goal} stars toward a trail chest">
            <span class="stars">${stars}</span>
            <span class="clasp"><canvas class="coffer" width="180" height="180" aria-hidden="true"></canvas>
            ${ready ? '' : icon('lock')}</span>
        </label>`;
    }

    function opener(chest) {
        const text = chest.pending ? 'See your trail' : 'Open chest';
        return `<button class="primary" id="chest-button" aria-label="${text}" data-action="open-chest">${text}</button>`;
    }

    function book(save) {
        const chest = save.chest;
        const catalog = DizzyRenderer.trails;
        // Don't spoil a half-opened chest on reload, even in the accessible name.
        const visible = catalog.filter(t => save.owns(t.id) && chest.pending !== t);
        const hidden = catalog.length-visible.length;
        const equipped = visible.find(t => t.id === save.trail);
        if (equipped) visible.unshift(...visible.splice(visible.indexOf(equipped),1));
        const tiles = visible.map(({id,name,rarity}) => {
            const active = id === save.trail;
            return `<button data-action="equip" data-trail="${id}" data-rarity="${rarity}" aria-pressed="${active}">
                ${sample}<strong>${name}</strong>
                <span><b>${label(rarity)}</b><small>${active ? icon('check')+' On' : 'Use'}</small></span>
            </button>`;
        }).join('');
        const odds = Object.entries(chest.odds).map(([key,pct]) =>
            `<li data-rarity="${key}">${label(key)} <b>${Number(pct.toFixed(1))}%</b></li>`).join('');
        const ready = chest.available + Number(!!chest.pending);
        return `<header><h2 id="panel-title">Star trails</h2><p class="kicker">${visible.length} / ${catalog.length} found${ready>1 ? ' · '+ready+' chests ready' : ''}</p></header>
            <div class="book-chest">${meter(chest)}${ready ? opener(chest) : chest.collected ? '' :
                `<strong>${chest.goal - chest.filled} more star${chest.goal - chest.filled===1 ? '' : 's'} to open</strong>`}
            </div>
            ${chest.collected ? '' : `<details class="chances"><summary>Chest chances</summary>
                <p>Win ${chest.goal} stars for a new trail. After level 100, stars from replays and Endless count too.</p>
                <ul>${odds}</ul><p>When you finish a group, the others get a better chance.</p></details>`}
            <div class="swatches">${tiles}</div>
            ${hidden ? `<h3 class="hidden-title">${icon('lock')} ${hidden} still hidden</h3>
                <div class="mysteries" aria-hidden="true">${`<button disabled>${icon('trail')}</button>`.repeat(hidden)}</div>` : ''}`;
    }

    // The visible stars land on the same beat as the notes. A return from
    // Settings only shows the finished card. No orphan timers after dismissal.
    function celebrate(dialog, sound, reduced) {
        if (reduced) return;
        let delay = .08;
        const queue = (selector, name, step, cue) => {
            const nodes = dialog.querySelectorAll(selector);
            if (!nodes.length) return;
            nodes.forEach((node,i) => {
                node.style.animationDelay = delay.toFixed(3) + 's';
                node.classList.add(name);
                if (cue) node.addEventListener('animationstart', () => {
                    if (node.isConnected && dialog.open) sound.play(cue,{index:i});
                },{once:true});
                delay += step;
            });
            delay += .09;
        };
        queue('.rating i.earned','win-star',.19,'win-star');
        queue('.awards li','win-medal',.15,'win-medal');
        queue('.chest-meter, .full-book','win-meter',.08);
        queue('.chest-meter .added','win-fill',.12,'win-fill');
        queue('.ready .coffer','win-chest',.09,'win-ready');
        queue('[data-action="open-chest"]','win-button',0);
    }

    const spinStart = .69, spinTime = 2.55, stops = 17;
    const reelEnd = spinStart + spinTime;
    const tints = { common:'#aaffd0', rare:'#72e4ff', epic:'#e3adff', legendary:'#ffce55', mythic:'#ff91b1' };

    // Each small swatch really is the ink used by the game. Bake the passing
    // ones once, so a phone only has to composite the few currently in view.
    function makeReel(prize) {
        const choices = DizzyRenderer.trails.filter(t => t !== prize);
        const items = [];
        for (let i=-2;i<=stops+2;i++) {
            const j = Math.floor(Math.random()*choices.length);
            const theme = i===stops ? prize : choices.splice(j,1)[0];
            const canvas = document.createElement('canvas');
            canvas.width = 384;
            canvas.height = 130;
            DizzyRenderer.trailPreview(canvas,theme.id,0,true);
            items.push({canvas,i,tint:tints[theme.rarity]});
        }
        return items;
    }

    function gleam(c,x,y,r,angle) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.beginPath();
        c.moveTo(0,-r);
        for (let i=0;i<4;i++) {
            c.quadraticCurveTo(.09*r,-.12*r,.79*r,0);
            c.rotate(PI/2);
        }
        c.fill();
        c.restore();
    }

    // Hand-cut rays open like a fan just behind the lid. They take on the
    // winning colour as the last few swatches slow down.
    function light(c,time,amount,tint,burst) {
        const g = c.createRadialGradient(0,0,6,0,0,310);
        g.addColorStop(0,'#fff8ce');
        g.addColorStop(.26,tint+'c8');
        g.addColorStop(.64,tint+'76');
        g.addColorStop(1,tint+'00');
        c.save();
        c.translate(300,322);
        c.fillStyle=g;
        c.globalAlpha=amount*.46;
        c.fillRect(-300,-322,600,420);
        c.rotate(.10*sin(time*1.24));
        for(let i=-8;i<=8;i++) {
            c.save();
            c.rotate(i*(.087+.125*amount)+.032*cos(1.72*time+i));
            const r = 330+cos(13.2*i)*55;
            c.globalAlpha=amount*(.4+.1*sin(i+time)+burst*.24);
            c.beginPath();
            c.moveTo(-7,0);
            c.lineTo(-17,-r*.6);
            c.lineTo(-19,-r);
            c.lineTo(10,-r*.79);
            c.lineTo(16,-r*.91);
            c.lineTo(5,0);
            c.fill();
            c.restore();
        }
        c.restore();
        for (let i=0;i<46;i++) {
            const f=(time*(.33+i%4*.08)+i*.618)%1;
            const a=sin(i*42.87)*1.39;
            const r=(125+175*f)*amount;
            c.globalAlpha=sin(f*PI)*amount;
            c.fillStyle=['#fffbe9',tint,'#ffcc53'][i%3];
            gleam(c,300+r*sin(a),322-r*cos(a)-38*f,3+5*(i%5)/4+burst*4,i+f*1.3);
        }
        c.globalAlpha=1;
        // Feather the floor of the glow against the painted paper.
        c.save();
        const foot=c.createLinearGradient(0,322,0,420);
        foot.addColorStop(0,'#000');
        foot.addColorStop(1,'#0000');
        c.globalCompositeOperation='destination-in';
        c.fillStyle=foot;
        c.fillRect(0,0,600,420);
        c.restore();
    }

    function roll(c,items,position,visibility) {
        c.save();
        c.translate(300,94);
        for (const {canvas,i,tint} of items) {
            const d = i-position, near = Math.max(0,1-Math.abs(d));
            if (Math.abs(d)>1.95) continue;
            c.save();
            c.globalAlpha = visibility*(.5+near*.5);
            c.translate(d*222,22*d*d);
            c.rotate(.17*d);
            const s = .8+.24*near;
            c.scale(s,s);
            c.fillStyle = '#071944';
            c.strokeStyle = tint;
            c.lineWidth=3;
            c.beginPath();
            c.moveTo(-104,-34);
            c.bezierCurveTo(-104,-53,93,-51,101,-40);
            c.bezierCurveTo(108,-32,107,33,101,39);
            c.bezierCurveTo(95,48,-95,52,-102,40);
            c.closePath();
            c.fill();
            c.stroke();
            c.drawImage(canvas,-98,-33,196,66);
            c.restore();
        }
        c.globalAlpha=visibility;
        c.fillStyle='#ffdc66';
        gleam(c,0,-62,14,0);
        gleam(c,0,62,14,0);
        c.restore();
    }

    function reveal({dialog,save,sound,prize,resume,advance,announce}) {
        const reduced = save.settings.reducedMotion;
        const instant = reduced || resume;
        const tint = tints[prize.rarity];
        const stage = dialog.querySelector('.sheet');
        stage.innerHTML = `<div class="treasure-top">
                <h2 id="panel-title" tabindex="-1">Trail chest</h2>
                <div class="prize" data-rarity="${prize.rarity}" hidden></div>
            </div>
            <div class="theatre">
                <canvas class="rays" width="1080" height="756" aria-hidden="true"></canvas>
                <canvas class="hero-chest" width="640" height="640" aria-hidden="true"></canvas>
            </div>
            <div class="treasure-actions"></div>`;
        const c = stage.querySelector('.rays').getContext('2d');
        const hero = stage.querySelector('.hero-chest');
        const card = stage.querySelector('.prize');
        const actions = stage.querySelector('.treasure-actions');
        const title = stage.querySelector('h2');
        const items = instant ? [] : makeReel(prize);
        let lastTick = -1, landed = false, equipping = false, age = 0, last = performance.now(), preview, confettiAt = -2;
        c.scale(1.8,1.8);
        if (!instant) {
            sound.play('unlatch');
            title.focus({preventScroll:true});
        }

        function land() {
            if (landed) return;
            landed=true;
            age=reelEnd+.18;
            confettiAt=age;
            save.finishChest();
            dialog.classList.add('revealed');
            title.textContent='New trail!';
            card.dataset.trail=prize.id;
            card.innerHTML=`<span>${label(prize.rarity)}</span><strong>${prize.name}</strong>${sample}`;
            preview=card.querySelector('canvas');
            card.hidden=false;
            actions.innerHTML=`${advance}<button class="primary" data-action="equip-now">Equip</button>`;
            const equipButton=actions.querySelector('.primary');
            if (save.trail === prize.id) markEquipped(equipButton);
            (equipButton.disabled ? actions.firstElementChild : equipButton).focus({preventScroll:true});
            announce('New '+prize.rarity+' trail. '+prize.name+'!');
            sound.play('prize',{rarity:prize.rarity});
        }

        function paint(now) {
            age+=Math.min(.09,(now-last)/1000);
            last=now;
            if (!landed && (instant || age>=reelEnd+.18)) land();
            const lift=clamp((age-.38)/.4);
            const phase=clamp((age-spinStart)/spinTime);
            const fade=clamp((age-spinStart+.12)/.24);
            const position=stops*(1-(1-phase)**2.08);
            const beat=Math.round(position);
            const burst=landed && !reduced ? clamp(1-(age-reelEnd-.18)/.55) : 0;
            c.clearRect(0,0,600,420);
            light(c,age,lift,phase<.62 ? '#ffe58a' : tint,burst);
            const u=(age-confettiAt)/.92;
            if (u<1 && !reduced) {
                c.save();
                c.globalAlpha=clamp((1-u)*3);
                for(let i=0;i<34;i++) {
                    const x=300+(i%2 ? -1 : 1)*(140+135*sin(7*i))*(1-(1-u)**3);
                    const y=238-(540+190*cos(i*2.14))*u+610*u*u;
                    c.fillStyle=[tint,'#fff3be',prize.color,'#ffb979'][i%4];
                    gleam(c,x,y,4+9*((i*7)%13)/13,i+u*3);
                }
                c.restore();
            }
            if (!landed && fade) {
                roll(c,items,position,fade);
                if (beat!==lastTick) {
                    sound.play('reel',{index:beat});
                    lastTick=beat;
                }
            }
            if (preview) DizzyRenderer.trailPreview(preview,prize.id,age,reduced);
            const slide=1-(1-lift)**2;
            const tremble=!landed && age<.42 ? .05*sin(44*age) : 0;
            hero.style.transform=`translate(-50%, -50%) translateY(${slide*27}%) rotate(${tremble}rad) scale(${1.52-.61*slide+.075*burst})`;
            DizzyChest.paint(hero,{time:age,open:slide,ready:true,reduced});
        }
        function markEquipped(button) {
            button.innerHTML=icon('check')+' Equipped';
            button.disabled=true;
        }
        function equip(button) {
            if (!landed || equipping || !save.equip(prize.id)) return false;
            equipping=true;
            actions.firstElementChild.disabled=true;
            markEquipped(button);
            card.classList.add('equipped');
            confettiAt=age;
            sound.play('equip');
            announce(prize.name+' equipped.');
            return true;
        }
        return {paint, equip, get settled(){return landed && !equipping;}};
    }

    window.DizzyTreasure = {meter,opener,book,celebrate,reveal};
})();
