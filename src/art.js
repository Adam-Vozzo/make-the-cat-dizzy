// The faces are isolated pastel drawings. The rest of the cat is painted
// around moving joints, including separate far legs, coat patterns and tail.
(() => {
    'use strict';
    const cast = new Image(), encore = new Image();
    cast.src = 'assets/cast.webp';
    encore.src = 'assets/encore.webp';
    const ready = Promise.all([cast.decode(), encore.decode()]).then(() => true, () => false);
    const cream = '#fff0db', gold = '#ffca35', red = '#ef392a';
    const coats = {};
    function coat(id, frame, eyes, width, body, shade, details) {
        coats[id] = { id, frame, eyes, width, body, shade, atlas:cast, girth:1, tail:12, ...details };
    }
    coat('ginger', [43,52,289,266], [187,226,270,214], 133, '#ffa325','#dc6122',
        { stripe:'#e3481f', tip:cream, bib:cream, socks:cream, tail:14 });
    coat('black', [371,59,271,255], [501,230,584,221], 122, '#221e31','#42376b',
        { rim:'#7fbaff', socks:cream, scarf:red, tail:11 });
    coat('white', [673,55,287,269], [816,231,885,223], 141, '#fff0ed','#aeb4e5',
        { plume:true, tail:20, tip:'#8294de', girth:1.16 });
    coat('calico', [994,66,263,254], [1120,232,1211,226], 130, '#fff0e4','#c3a4a3',
        { stripe:'#f67c29', tip:'#2a2027' });
    coat('kitten', [1309,65,281,258], [1446,232,1531,216], 149, '#f4a060','#bd643a',
        { stripe:'#944325', tip:'#894333', girth:.91, tail:12 });
    coat('persian', [40,374,290,230], [188,508,261,501], 155, '#ffe6d5','#cda694',
        { plume:true, tail:22, tip:cream, girth:1.32 });
    coat('sphynx', [366,354,266,249], [496,524,575,518], 119, '#ffa592','#d9655e',
        { tail:6, girth:.82, tip:'#f3594d' });
    coat('bengal', [675,358,277,246], [815,523,900,515], 127, '#ffb423','#c25a24',
        { stripe:'#452628', tip:'#452628', tail:11 });
    coat('tuxedo', [1000,365,266,240], [1122,517,1205,512], 129, '#253779','#151f4e',
        { rim:'#98ccff', bib:cream, socks:cream, tip:cream });
    coat('siamese', [1313,363,275,240], [1448,518,1529,505], 124, '#ffe1c2','#b1796c',
        { socks:'#62372f', tailBody:'#59332e', girth:.92, tail:10 });
    coat('russianblue', [51,653,266,255], [177,828,260,821], 120, '#4d68d7','#263d95',
        { stripe:'#172e6d', tip:'#172e6d', rim:'#afd9ff', girth:.89, tail:10 });
    coat('ragdoll', [337,670,302,242], [499,819,579,807], 149, '#fff0eb','#b4a6d8',
        { plume:true, tail:18, girth:1.1, socks:'#9271bd', tailBody:'#9771bb', tip:cream });
    coat('maine', [664,637,292,278], [812,816,890,809], 140, '#bc432d','#6d2623',
        { stripe:'#742322', bib:'#ffe1cb', girth:1.17, plume:true, tip:'#55252c', tail:20 });
    coat('sphynxBoss', [996,649,254,260], [1116,833,1203,814], 115, '#8552ad','#4a297e',
        { stripe:'#522a86', tip:'#ff679c', girth:.8, tail:7, socks:gold });
    coat('persianBoss', [1288,644,307,275], [1440,811,1516,804], 152, '#ffe29e','#e59b39',
        { plume:true, girth:1.27, tail:22, tip:'#ffbd2f', scarf:'#df2726' });
    coat('sprout', [42,53,393,358], [250,274,362,263], 131, '#afe980','#62b471',
        { atlas:encore, stripe:'#176d54', tail:10, tailBody:'#61b46c', bib:'#f8ffbb', socks:'#187059' });
    coat('berry', [470,104,380,309], [670,260,778,249], 150, '#faafae','#c86774',
        { atlas:encore, stripe:'#ed4d3e', tip:cream, bib:cream, socks:cream, tail:15, length:.65 });
    coat('lynx', [904,5,411,421], [1135,277,1236,266], 126, '#2bc2c3','#087f9b',
        { atlas:encore, stripe:'#075879', tip:'#132d6f', socks:'#15367e', bib:'#b7e4fa', length:.48, tail:16 });
    coat('mocha', [1342,85,413,325], [1544,292,1665,278], 148, '#92593e','#552b1f',
        { atlas:encore, bib:'#f4d1b5', tip:'#f9dfc4', girth:1.22, rim:'#ffbf7b', tail:18 });
    coat('scout', [12,446,416,399], [268,700,368,687], 136, '#ffbd4c','#c57532',
        { atlas:encore, stripe:'#703822', bib:'#ffe6ca', tip:'#633621', socks:cream, tail:14, length:.6 });
    coat('flare', [440,456,449,412], [707,694,798,678], 156, '#ed3d22','#ac251e',
        { atlas:encore, bib:'#ff9607', girth:1.21, tail:11, socks:'#ffb622' });
    coat('frost', [893,467,420,385], [1116,704,1227,686], 146, '#fff0ed','#a4a9e2',
        { atlas:encore, stripe:'#799ade', tip:'#3954b3', tailBody:'#bbc9ff', plume:true, tail:21, socks:'#3576d8' });
    coat('eclipse', [1319,458,453,409], [1580,699,1690,688], 155, '#312763','#1b1844',
        { atlas:encore, rim:'#d694ff', bib:'#a459e7', tailBody:'#6938b0', girth:1.18, plume:true, tail:19, socks:gold });

    // Nose centre, muzzle, upper eyelid and brow. The sharper-eyed
    // breeds already have angled lids painted directly into their faces.
    const features = {
        ginger:[242,228,'#ffa325','#fca625','#4a221b'],
        black:[554,243,'#282332','#2c2534','#ffca35'],
        white:[870,241,'#f8ecea'],
        calico:[1174,239,'#fff0e4','#fbf0e1','#361f20'],
        kitten:[1503,237,'#f3aa67','#f5ad6b','#6d3824'],
        persian:[233,511,'#fae9d7','#fae9d7','#573126'],
        sphynx:[548,534,'#f8aa9b','#f9ae9f','#17424a'],
        bengal:[873,531,'#ffb721','#fcb01b','#452628'],
        tuxedo:[1174,517,'#fff0eb','#28397a','#111333'],
        siamese:[1503,529,'#5c3e36','#5d3c37','#291a21'],
        russianblue:[236,839,'#4960dd'],
        ragdoll:[554,820,'#f8e6e5','#c0a7da','#212855'],
        maine:[874,828,'#fbe3cf','#e45339','#55252c'],
        sphynxBoss:[1178,840,'#8355a9'],
        persianBoss:[1490,813,'#fbe5a5'],
        sprout:[326,292,'#b0ea80','#166455','#123a35'],
        berry:[746,278,'#fbddc5','#f5aeaf','#541641'],
        lynx:[1205,296,'#2ec0bf'],
        mocha:[1620,292,'#f7e1c3'],
        scout:[337,719,'#fbe3c0'],
        flare:[770,711,'#f13c25'],
        frost:[1198,717,'#f6e7e5'],
        eclipse:[1660,717,'#302962'],
    };
    const tau = Math.PI * 2;
    const pigments = new Map();

    // Bake the paper into each paint once. Patterns follow the local cat
    // coordinates and can be used directly on the destination, avoiding a
    // full transparent canvas composite for every character on every frame.
    function makeGrain(mask = false) {
        const paper = document.createElement('canvas');
        paper.width = paper.height = 128;
        const brush = paper.getContext('2d');
        const data = brush.createImageData(128,128);
        let seed = 211;
        function rand() {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        }
        for (let i = 0; i < data.data.length; i += 4) {
            const light = rand() < .58;
            data.data[i] = light ? 255 : 95;
            data.data[i+1] = light ? 242 : 39;
            data.data[i+2] = light ? 223 : 71;
            data.data[i+3] = mask ? 255 * rand() ** 2 : 52 * rand() ** 3;
        }
        brush.putImageData(data, 0, 0);
        return brush.createPattern(paper, 'repeat');
    }
    const grain = makeGrain();
    const flecks = makeGrain(true);
    function pigment(color) {
        if (!pigments.has(color)) {
            const paint = document.createElement('canvas');
            paint.width = paint.height = 128;
            const brush = paint.getContext('2d');
            brush.fillStyle = color;
            brush.fillRect(0,0,128,128);
            brush.fillStyle = grain;
            brush.fillRect(0,0,128,128);
            pigments.set(color, brush.createPattern(paint, 'repeat'));
        }
        return pigments.get(color);
    }

    function litFace(coat) {
        if (coat.lit) return coat.lit;
        const { atlas } = coat;
        const [x,y,w,h] = coat.frame;
        const sheet = document.createElement('canvas');
        sheet.width = w;
        sheet.height = h;
        const brush = sheet.getContext('2d');
        brush.drawImage(atlas,x,y,w,h,-6,-9,w+9,h+9);
        brush.drawImage(atlas,x,y,w,h,-4,-7,w+7,h+10);
        brush.globalCompositeOperation = 'source-in';
        brush.fillStyle = coat.rim;
        brush.fillRect(0,0,w,h);
        brush.globalCompositeOperation = 'destination-in';
        brush.fillStyle = flecks;
        brush.fillRect(0,0,w,h);
        brush.globalCompositeOperation = 'source-over';
        brush.drawImage(atlas,x,y,w,h,0,0,w,h);
        coat.lit = sheet;
        return sheet;
    }

    function oval(c, x, y, rx, ry, color, angle = 0) {
        c.fillStyle = pigment(color);
        c.beginPath();
        c.ellipse(x, y, rx, ry, angle, 0, tau);
        c.fill();
    }
    function polygon(c, color, ...p) {
        c.fillStyle = pigment(color);
        c.beginPath();
        c.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i+1]);
        c.fill();
    }
    function brushStroke(c, x, y, endX, endY, r1, r2, color) {
        const a = Math.atan2(endY-y, endX-x);
        const u = Math.sin(a), v = -Math.cos(a);
        polygon(c, color, x+u*r1, y+v*r1, endX+u*r2, endY+v*r2,
            endX-u*r2, endY-v*r2, x-u*r1, y-v*r1);
        oval(c, endX, endY, r2, r2, color);
    }

    function tail(c, coat, hip, pose, time) {
        const { body, stripe, plume, tip, id } = coat;
        const wave = Math.sin(time * 4.6 + pose.phase * tau);
        const sprint = Math.max(pose.run, pose.pounce, pose.walk * .45);
        const length = coat.length ?? (id === 'kitten' ? .70 : id === 'persian' ? .81 : 1);
        const waveY = 14 * wave + 8 * Math.cos(pose.phase * tau);
        // The alert silhouette has a lifted, flicking tail tip.
        const high = (pose.ready || (pose.focus || 0)*(pose.bound ? -.48 : 1)) * (1 - sprint * .68);
        const base = coat.tailBody || body;
        const hook = id === 'sphynx' || id === 'sphynxBoss' ? 10 : 0;
        const curl = id === 'siamese' || id === 'russianblue' ? 21 : id === 'black' ? -9 : 0;
        const startX = hip.x - 11;
        const startY = hip.y;
        // A curled cubic arc unfurls into the wake of the gallop. Use one
        // stroke per band so the tail has a smooth contour at every scale.
        const outline = new Path2D();
        outline.moveTo(startX,startY);
        const bands = [];
        let x = startX, y = startY;
        for (let i = 1; i <= 24; i++) {
            const u = i / 24, v = 1 - u;
            const restX = 3*u*v*(65*v + (plume ? 80 : 95)*u)
                + u**3 * (42 - 10*wave + curl + (id === 'kitten' ? 16 : 0));
            const restY = length * (3*u*v*(2*v + (109-curl)*u) + u**3 * (95 + 8*wave))
                - hook * Math.sin(6*u);
            const stream = 22*u + 16 * Math.sin(4.9*u) + waveY*u;
            const xx = startX - (restX * (coat.length ?? 1) * (1-sprint) + length * 71*u*sprint)
                - high * u**3 * (9 + 8 * Math.sin(time * 8.4));
            const yy = startY - (restY * (1-sprint) + length * stream*sprint)
                - high * u*u * ((id === 'flare' ? 7 : 19) + 46 * (1-length));
            const band = stripe && ((i >= 9 && i <= 11) || (i >= 16 && i <= 17));
            const color = i > 19 && tip ? tip : band ? stripe : base;
            if (!bands.length || bands.at(-1).color !== color) {
                const path = new Path2D();
                path.moveTo(x,y);
                bands.push({color,path});
            }
            bands.at(-1).path.lineTo(xx,yy);
            outline.lineTo(xx,yy);
            if (plume && i % 5 === 0) {
                const r = coat.tail;
                polygon(c, color, x-r*.8, y+3, x-r*1.36, y-r, x+r*.45, y);
            }
            x = xx;
            y = yy;
        }
        c.save();
        c.lineJoin = 'round';
        if (coat.rim) {
            c.save();
            c.translate(-1,-2);
            c.globalAlpha *= .51;
            c.lineWidth = 2 * coat.tail + 2;
            c.strokeStyle = pigment(coat.rim);
            c.stroke(outline);
            c.restore();
        }
        c.lineWidth = 2 * coat.tail;
        for (const {color,path} of bands) {
            c.strokeStyle = pigment(color);
            c.stroke(path);
        }
        // Silhouette details travel with the last joint as the tail uncoils.
        c.translate(x, y);
        c.rotate(.24 * wave - .88 * sprint);
        if (id === 'sprout') {
            oval(c,-9,-10,9,19,'#64b733',-.76);
            oval(c,8,-12,9,17,'#bcf44d',.57);
            brushStroke(c,1,0,12,-19,1.8,.7,'#40914c');
        } else if (id === 'flare') {
            const flick = Math.sin(time * 8) * 5;
            oval(c,0,-5,18,20,'#ff8906');
            polygon(c,'#ff8906',-16,0,-22,-28,-8,-18,3+flick,-44,9,-21,20,-30,16,1);
            oval(c,0,0,11,13,gold);
            polygon(c,gold,-10,0,1+flick,-25,10,0);
        } else if (id === 'eclipse') {
            polygon(c,gold,0,-23,6,-6,22,0,5,6,0,21,-6,5,-23,0,-6,-5);
            oval(c,-2,-3,3,5,cream,.42);
        }
        c.restore();
    }

    // Show the underside of the lifted paw, including three little toes and
    // the palm pad. At phone size the bright rim keeps it clear of the cheek.
    function raisedPaw(c, coat, x, y, rig, small) {
        const { raised, swipe } = rig;
        const fur = coat.socks || coat.body;
        c.save();
        c.translate(x,y);
        c.rotate(rig.palm);
        const size = (.65 + raised * .35 + swipe * .14 + small*.13*(1-swipe)) * Math.min(1.12, coat.girth);
        c.scale(size,size);
        const pad = '#c74250', palm = '#ff927d';
        oval(c,0,0,19,17,coat.shade);
        oval(c,0,-2,18,16,fur);
        for (let i = -1; i <= 1; i++) {
            const tx = 11*i, ty = -14 + (i ? 4 : 0);
            oval(c,tx,ty,8,10,fur,.35*i);
            oval(c,tx,ty,4.2,5.7,pad,.35*i);
            oval(c,tx-1,ty-1,2.9,3.8,palm,.35*i);
        }
        oval(c,0,3,10,7.8,pad);
        oval(c,0,1,8.7,6,palm);
        for (let i = -1; i <= 1; i++) {
            const dx = i*11, dy = i ? -17 : -21;
            brushStroke(c,dx,dy,dx+3*i,dy-6-5*swipe,2.4,.5,cream);
        }
        c.restore();
    }

    function limb(c, coat, rig, front, near) {
        const { x, y } = front ? rig.shoulder : rig.haunch;
        const [jx,jy,wx,wy,px,py] = rig.leg(front, near);
        const { girth, body, shade, socks } = coat;
        const lifted = front && near && rig.raised;
        const fur = near ? body : shade;
        const upper = (front ? 15 : 21) * girth;
        const joint = (front ? 10 : 13) * girth;
        const wrist = 9 * girth;
        const paw = socks && near ? socks : fur;
        if (lifted) {
            brushStroke(c, x,y,jx,jy,upper+2,joint+2,shade);
            brushStroke(c, jx,jy,wx,wy,joint+2,wrist+2,shade);
            brushStroke(c, wx,wy,px,py,wrist+2,wrist+2,shade);
        }
        oval(c, x, y, upper, upper, fur);
        brushStroke(c, x, y, jx, jy, upper, joint, fur);
        brushStroke(c, jx, jy, wx, wy, joint, wrist, fur);
        // Round sock edge and toe pad continue the wrist through the plant.
        oval(c, wx, wy, wrist, wrist, paw);
        brushStroke(c, wx, wy, px, py, wrist, wrist, paw);
        oval(c, px+2, py, 12*girth, 9*girth, paw);
        if (near && !lifted) {
            c.save();
            c.globalAlpha *= .52;
            for (const dx of [3, 8]) {
                brushStroke(c, px+dx*girth, py+7*girth, px+(dx-1)*girth, py+3*girth, .9, .75, shade);
            }
            c.restore();
        }
    }

    function torso(c, coat, rig) {
        const { haunch:h, shoulder:s, narrow } = rig;
        const { body, girth, id, stripe, bib } = coat;
        const back = 29 * girth, chest = 24 * girth;
        c.beginPath();
        c.moveTo(h.x, h.y-back);
        c.bezierCurveTo(h.x+10,h.y-back-12*narrow,s.x-20,s.y-chest-10*narrow,s.x,s.y-chest);
        if (coat.rim) {
            c.save();
            c.lineWidth = 4;
            c.globalAlpha *= .48;
            c.strokeStyle = pigment(coat.rim);
            c.stroke();
            c.restore();
        }
        c.arc(s.x,s.y,chest,-Math.PI/2,Math.PI/2);
        c.quadraticCurveTo((h.x+s.x)/2, (h.y+s.y)/2 + 27*girth-15*narrow,h.x,h.y+back);
        c.arc(h.x,h.y,back,Math.PI/2,Math.PI*1.5);
        c.fillStyle = pigment(body);
        c.fill();
        if (!stripe && !bib) return;
        c.save();
        c.clip();
        if (id === 'calico') {
            oval(c, h.x-15,h.y-7,22,22,'#2c202a');
            oval(c, h.x+14,h.y-24,16,25,stripe,-.2);
        } else if (id === 'berry') {
            for (const [x,y] of [[-16,-10],[-3,-14],[-8,0]]) oval(c,h.x+x,h.y+y,5,5,stripe);
        } else if (id === 'mocha') {
            c.strokeStyle = pigment(bib);
            c.lineWidth = 6;
            c.beginPath();
            for (let i = 0; i < 44; i++) {
                c.lineTo(h.x - 6 + i*.54*Math.cos(i*.22), h.y - 5 + i*.54*Math.sin(i*.22));
            }
            c.stroke();
        } else if (id === 'eclipse') {
            oval(c,h.x-17,h.y-4,5,5,gold);
            oval(c,h.x-2,h.y-15,4,4,cream);
            oval(c,h.x+6,h.y+3,3,3,gold);
        } else if (id === 'bengal') {
            for (const [x,y] of [[-22,-4],[-8,-18],[10,-21],[22,-5],[4,0],[-13,11]]) {
                oval(c, h.x+x,h.y+y,6,5,stripe,-.56);
            }
        } else if (stripe) {
            for (let i = 0; i < 3; i++) {
                const x = h.x + 13*i - 18, y = h.y + 4 - i*3;
                polygon(c, stripe,x-4,y-40,x+9,y-38,x+10,y-6,x+6,y+5);
            }
        }
        c.restore();
        if (bib) {
            const x = s.x, y = s.y - 8;
            oval(c, x,y,27*girth,16*girth,bib);
            polygon(c, bib,x-24,y-3,x-37,y+9,x-20,y+8,x-23,y+21,x-10,y+16,
                x,y+27,x+10,y+17,x+20,y+21,x+18,y);
        }
    }

    function collar(c, coat, rig, pose, time) {
        const { x, y } = rig.shoulder;
        const scarf = coat.scarf;
        if (scarf) {
            const wind = 8 * Math.sin(7*time) - 12 * pose.run;
            const reach = x - 70 - 16 * pose.walk;
            if (coat.id === 'persianBoss') {
                polygon(c, red, x-2,y-21, reach,y-10+wind,reach-14,y+23+wind,x,y+8);
                brushStroke(c, reach-14,y+22+wind,x,y+8,3,3,gold);
            } else {
                polygon(c, scarf, x-5,y-14,reach+18,y-25+wind, reach-10,y-13+wind,
                    reach+11,y-12+wind,reach+1,y-3+wind,x-17,y+1);
            }
            brushStroke(c, x-16, y-9, x+19, y-6, 9, 8, scarf);
            oval(c, x+9, y+3, 7, 7, gold);
            oval(c, x+11, y+1, 2.5, 2.5, cream);
        } else if (coat.id === 'tuxedo') {
            polygon(c, red,x-13,y-14,x+24,y+6,x+24,y-14,x-13,y+6);
            oval(c, x+5,y-4,5,6,'#c6282b');
        }
    }

    const meow = new Path2D('M-18 9 Q-9 16 0 9 Q8 15 17 8 C15 29 11 41 0 41 C-12 42 -16 25 -18 9Z');
    function attackFace(c, coat, pose) {
        const {id,frame,eyes} = coat;
        const [x,y,fur,lid,ink] = features[id];
        const {escaping,thrust,roar,bound} = pose;
        const focus = escaping ? 1 : pose.focus;
        const s = coat.atlas === encore ? 1.43 : 1;
        c.save();
        // Narrow the lids and jaw first. Keep the paint opaque until the
        // last few frames so the old smile never shows through the call.
        c.globalAlpha *= Math.min(1,focus*3.5);
        // Close each rounded eye from the top, retaining the painted
        // pupil, iris and lower edge. Keep Patches' wink, too.
        for (let i=0;i<4;i+=2) {
            if (i && id === 'calico') continue;
            const side = i ? -1 : 1;
            c.save();
            c.translate(eyes[i]-frame[0],eyes[i+1]-frame[1]);
            c.scale(side*s,s);
            if (lid) {
                const reach = i ? 16 : 24;
                const h = -22+focus*14+thrust*5;
                c.fillStyle = pigment(id === 'ragdoll' && i ? fur : lid);
                c.beginPath();
                c.moveTo(-reach,-26);
                c.bezierCurveTo(-reach,-38,reach,-35,reach,h);
                c.quadraticCurveTo(0,h-12,-reach,-23);
                c.fill();
                c.strokeStyle = pigment(ink);
                c.lineWidth = 6;
                c.beginPath();
                c.moveTo(-reach-3,-24);
                c.quadraticCurveTo(0,h-12,reach-1,h);
                c.stroke();
            }
            // The glint follows the inset pupil as the eyelid drops.
            if (lid) {
                const gx = (i ? 1 : 8)*side;
                oval(c,gx,-7+thrust,4.6,5.5,cream);
            } else if (escaping) {
                // A short, swept brow above each painted eye. Leave the
                // original pupils visible even on the smallest bosses.
                const brow = id === 'eclipse' ? '#ffcc70' : '#361c45';
                brushStroke(c,-22,-28,i ? 13 : 19,-13,2,4.3,brow);
            }
            c.restore();
        }
        // Cover the resting smile with its own fur colour, then open
        // the jaw. Wide calls and quick little hisses use the same snout.
        c.translate(x-frame[0],y-frame[1]);
        c.scale(s,s);
        c.rotate(-.09);
        const smile = id === 'ginger' || id === 'calico' || id === 'tuxedo';
        oval(c,0,smile ? 23 : 18,19,smile ? 18 : 11,fur);
        if (escaping) {
            c.strokeStyle = pigment(id === 'eclipse' ? '#ffce9c' : '#371c36');
            c.lineWidth = 4.8;
            c.beginPath();
            c.moveTo(-14,20);
            c.quadraticCurveTo(-2,9,13,18);
            c.stroke();
            c.restore();
            return;
        }
        c.translate(0,9);
        const wide = roar ? .22 : bound ? -.12 : 0;
        c.scale(1+.18*thrust+wide,.22+(.32+(roar ? .34 : 0))*focus+.53*thrust);
        c.translate(0,-9);
        if (id === 'black' || id === 'siamese' || id === 'eclipse') {
            c.strokeStyle = pigment('#ffba8d');
            c.lineWidth = 4;
            c.stroke(meow);
        }
        c.fillStyle = pigment('#4c1925');
        c.fill(meow);
        c.clip(meow);
        oval(c,-1,36,12,10,'#fd7468');
        polygon(c,cream,-14,10,-6,11,-10,21);
        polygon(c,cream,14,10,7,11,11,19);
        c.restore();
    }
    function face(c, coat, head, dizzy, time, focused, small, pose) {
        const { frame, width, eyes, atlas } = coat;
        const [x,y,w,h] = frame;
        const scale = width/w;
        c.save();
        c.translate(head.x, head.y);
        c.rotate(head.angle);
        c.scale(scale, scale);
        c.translate(-w/2, -h/2);
        if (coat.rim) c.drawImage(litFace(coat),0,0);
        else c.drawImage(atlas, ...frame, 0, 0, w, h);
        if (coat.id === 'kitten') {
            // A tiny daisy pins the blue bow where it meets the ear.
            for (let i = 0; i < 5; i++) {
                const a = i*tau/5;
                oval(c, 100+14*Math.cos(a), 82+14*Math.sin(a), 12, 9, cream, a);
            }
            oval(c, 100,82,10,10,gold);
        }
        if ((pose?.focus || pose?.escaping) && !dizzy) attackFace(c,coat,pose);
        else if (focused && (coat.id === 'bengal' || coat.id === 'sprout')) {
            // The other alert faces have swept-back brows in the painting.
            for (let i = 0; i < 4; i += 2) {
                const cx = eyes[i]-x, cy = eyes[i+1]-y;
                const sign = i ? -1 : 1;
                const k = atlas === encore ? 1.42 : 1;
                brushStroke(c,cx-sign*26*k,cy-30*k,cx+sign*18*k,cy-15*k,2.4*k,5*k,coat.stripe);
                oval(c,cx+4*k,cy-6*k,3.5*k,4.3*k,cream);
            }
        }
        if (dizzy) {
            for (let i = 0; i < 4; i += 2) {
                const cx = eyes[i]-x, cy = eyes[i+1]-y;
                c.save();
                c.translate(cx, cy);
                // Keep the spirals the same size on the higher resolution sheet.
                const eye = (atlas === encore ? 1.45 : 1) * (1 + .23*small);
                c.scale(eye,eye);
                oval(c, 0, 0, 26, 26, '#ffde68');
                c.lineWidth = 6;
                c.strokeStyle = '#251d47';
                c.beginPath();
                for (let k = 0; k <= 36; k++) {
                    const angle = k*.31 - time*10;
                    c.lineTo(k*.61*Math.cos(angle), k*.61*Math.sin(angle));
                }
                c.stroke();
                c.restore();
            }
        }
        c.restore();
    }

    const rest = { phase:0, walk:0, run:0, pounce:0, windup:0, alert:0, pitch:0, vertical:0 };
    function rigFor(coat, pose, time) {
        const rig = window.DizzyStride.skeleton(pose, time);
        rig.head.y -= (coat.width > 140 ? 11 : 5) * Math.max(pose.run, pose.pounce);
        return rig;
    }

    // Coordinates match the stride rig, in hundredths of the displayed
    // radius. The renderer applies facing and lean to both cat and attack.
    function attackAnchor(id, pose, time, point = 'paw') {
        const coat = coats[id];
        const rig = rigFor(coat,pose,time);
        if (point === 'paw') {
            const arm = rig.leg(true,true);
            return { x:arm[4], y:arm[5] };
        }
        const { x, y, angle } = rig.head;
        const [fx,fy,w,h] = coat.frame;
        const [nx,ny] = features[id];
        const dx = (nx-fx-w/2)*coat.width/w;
        const dy = (ny-fy-h/2)*coat.width/w + 10;
        return {x:x + dx*Math.cos(angle) - dy*Math.sin(angle),
            y:y + dx*Math.sin(angle) + dy*Math.cos(angle)};
    }
    function drawCat(c, id, x, y, height, pose = rest, time = 0) {
        const coat = coats[id];
        if (!coat.atlas.naturalWidth) return;
        // Static portraits can request an expression without a live gait.
        if (pose.phase === undefined) pose = { ...rest, ...pose };
        const rig = rigFor(coat,pose,time);
        const small = pose.small || 0;
        c.save();
        c.translate(x,y);
        c.scale(height/200,height/200);
        c.lineCap = 'round';
        // On phones the body and face get more room. Keep the curl tucked
        // in close so the end of the plume stays inside the guided orbit.
        if (pose.artScale > 1) {
            c.save();
            c.translate(rig.haunch.x,rig.haunch.y);
            c.scale(1/pose.artScale,1/pose.artScale);
            c.translate(-rig.haunch.x,-rig.haunch.y);
        }
        tail(c, coat, rig.haunch, pose, time);
        if (pose.artScale > 1) c.restore();
        limb(c, coat, rig, false, false);
        limb(c, coat, rig, true, false);
        limb(c, coat, rig, false, true);
        if (!rig.raised) limb(c, coat, rig, true, true);
        torso(c, coat, rig);
        collar(c, coat, rig, pose, time);
        if (rig.raised) limb(c, coat, rig, true, true);
        face(c, coat, rig.head, pose.dizzy, time, pose.ready, small, pose);
        if (rig.raised) {
            const arm = rig.leg(true,true);
            c.globalAlpha *= rig.raised;
            raisedPaw(c,coat,arm[4],arm[5],rig,small);
        }
        c.restore();
    }

    function paintPortraits(root) {
        ready.then(() => {
            for (const canvas of root.querySelectorAll('[data-portrait]')) {
                const ctx = canvas.getContext('2d');
                const half = canvas.width / 2;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                // Leave room on the left for the curl of the largest plumes.
                const id = canvas.dataset.portrait;
                if (canvas.closest('.captures')) {
                    paintHead(canvas,id);
                    continue;
                }
                const alert = window.DizzySim.types[id].resistant;
                drawCat(ctx, id, half * (alert ? 1.05 : 1.15), half, canvas.height * (alert ? .76 : .83),
                    alert ? { ready:1 } : rest);
            }
        });
    }

    // Use the actual face crop, including the bow and the dark cats' rim light.
    // All empty places share the same grey silhouette until a cat arrives.
    function paintHead(canvas,id) {
        const c = canvas.getContext('2d');
        const coat = coats[id || 'ginger'];
        const half = canvas.width/2;
        c.clearRect(0,0,canvas.width,canvas.height);
        c.save();
        c.translate(half,half);
        const scale = .94 * canvas.width / coat.width * Math.min(1,coat.frame[2]/coat.frame[3]);
        // Show the eyes in the exposed left side of each overlapping slot.
        c.scale(-scale,scale);
        face(c,coat,{x:0,y:0,angle:0},0,0,false,1);
        c.restore();
        if (!id) {
            c.save();
            c.globalCompositeOperation = 'source-in';
            c.fillStyle = '#939db5';
            c.fillRect(0,0,canvas.width,canvas.height);
            c.restore();
        }
    }

    window.DizzyArt = { drawCat, paintPortraits, paintHead, attackAnchor, ready, pigment };
})();
