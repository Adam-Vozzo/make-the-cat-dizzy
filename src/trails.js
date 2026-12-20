// Cosmetic ink shares the renderer's brushes. Nothing here modifies a gesture or a cat.
window.DizzyTrails = function (brushes) {
    'use strict';

    const { TAU, clamp, shape, dot, halo, linePath, stroke, spark, star, heart, ink, ivory, gold } = brushes;
    const { min, max, cos, sin } = Math;
    // A light core and a darker keyline keep the collision path visible on
    // every landscape. The little decorations never change its geometry.
    // The original thirteen keep their old star costs for save migration only.
    // Number the gallery by tier. Each ink has a palette and a movement for
    // its illustrated mark. More elaborate ones have a second, smaller mark.
    const trails = [];
    function collection(rarity, entries) {
        for (const [id,name,color,edge,core,accent,motion,companion] of entries) {
            trails.push({id,name,rarity,color,edge,core,accent,motion,companion});
        }
    }
    trails.push(
        { id:'honey',     stars:  0, rarity:'common', name:'Butterglow',   color:'#ffcf58', edge:'#e57b26', core:'#fff8d7' },
        { id:'bubblegum', stars:  3, rarity:'common', name:'Bubblegum',    color:'#ff7db6', edge:'#c53177', core:'#fff2fc' },
        { id:'bluebell',  stars:  8, rarity:'common', name:'Bluebell',     color:'#73daff', edge:'#3977eb', core:'#ffffff' },
    );
    collection('common',[
        ['clover',   'Lucky Leaf',   '#8ce983','#299d64','#f9ffd3','#4ad5a6','garden'],
        ['daisy',    'Daisy Day',    '#fff8ce','#e6a040','#ffffff','#ffbd35','garden'],
        ['sprout',   'Little Bud',   '#baf055','#539137','#f8ffb8','#68ce78','garden'],
        ['tulip',    'Tulip Tip',    '#ff878c','#d13d6b','#fff1d9','#91ec8a','garden'],
        ['maple',    'Maple Toss',   '#ff954d','#ca3e39','#fff7ab','#ffcd50','fall'],
        ['lavender', 'Lavender',     '#cba5ff','#8762ca','#faf0ff','#81ebc4','garden'],
        ['buttercup','Buttercups',   '#ffdb40','#ee753a','#fffed5','#ff9945','garden'],
        ['pine',     'Pine Path',    '#49e6af','#147f7c','#edfff1','#a5f484','garden'],
        ['berry',    'Berry Jam',    '#fc5f89','#b62b59','#fff1ea','#8deb79','skip'],
        ['melon',    'Watermelon',   '#ff8a91','#d53f65','#fffadf','#72efa2','roll'],
        ['peach',    'Peach Puff',   '#ffb48c','#cb5364','#ffffe1','#baf675','float'],
        ['lemon',    'Lemon Drop',   '#fff054','#db9a19','#fffef2','#adf771','skip'],
        ['pear',     'Pear Juice',   '#d0ed59','#7daa34','#ffffcb','#78d487','float'],
        ['grape',    'Grape Pop',    '#cf8aff','#7938b9','#fff2ff','#aff163','skip'],
        ['apple',    'Candy Apple',  '#ff6976','#b83e57','#fff5cd','#adf254','roll'],
        ['cookie',   'Choc Chip',    '#f6bd75','#a6523c','#fff6cc','#863738','roll'],
        ['pretzel',  'Salty Twist',  '#f5ac54','#a53928','#fff6cd','#ffa754','roll'],
        ['macaron',  'Macarons',     '#ffa6cb','#cb3a7a','#fff3f4','#85f3e1','float'],
        ['donut',    'Sugar Ring',   '#fc84c2','#a94e61','#ffeccd','#ffe76f','roll'],
        ['toast',    'Toasty',       '#ffd080','#9a5445','#fff7dc','#ffac39','skip'],
        ['ice',      'Ice Lolly',    '#69d8ff','#6351b9','#edffff','#ff92b9','float'],
        ['yarn',     'Yarn Ball',    '#ff6d97','#a3326b','#ffe5ed','#ffb976','roll'],
        ['crayon',   'Scribble',     '#7fafff','#3e4ed7','#efffff','#ffc960','glide'],
        ['kite',     'Paper Kite',   '#ffb755','#bd4b58','#fff7c1','#84e7ff','glide'],
        ['pinwheel', 'Pinwheel',     '#68f1f9','#4a64d4','#ffffff','#ffaabb','roll'],
        ['button',   'Blue Button',  '#79adff','#3857be','#e3faff','#5eddfd','roll'],
        ['duck',     'Ducky',        '#ffe352','#e4862e','#ffffdc','#ff8a3a','tide'],
        ['acorn',    'Acorn Hop',    '#f5a872','#a3503a','#fff5c3','#b96548','skip'],
        ['cloud',    'Cotton Sky',   '#adeeff','#6193dd','#ffffff','#dbdaff','float'],
        ['rain',     'Drizzle',      '#68bcff','#336bec','#e7ffff','#a6e9ff','fall'],
        ['sun',      'Sunbeam',      '#ffd74c','#f57c42','#fffcce','#ff973a','roll'],
        ['snow',     'First Frost',  '#aaedff','#4d92c7','#ffffff','#85b8fc','fall'],
        ['sail',     'Little Sail',  '#69faf4','#2475c5','#f3ffff','#fe795e','tide'],
        ['shell',    'Seashells',    '#f1baff','#b0639d','#fff1e6','#ff9f9a','tide'],
        ['feather',  'Soft Feather', '#ffc5fa','#8d66ce','#fffcf1','#aeeaff','fall'],
    ]);
    trails.push(
        { id:'mint',      stars: 15, rarity:'rare', name:'Mint Fizz',    color:'#74ffd5', edge:'#109d93', core:'#ecfff7' },
        { id:'paws',      stars: 25, rarity:'rare', name:'Paw Prints',   color:'#ffad58', edge:'#c8593f', core:'#fff1ce' },
        { id:'cherry',    stars: 40, rarity:'rare', name:'Cherry Breeze',color:'#ffa3c2', edge:'#c64161', core:'#fff6ec' },
        { id:'firefly',   stars: 60, rarity:'rare', name:'Firefly',      color:'#bdee58', edge:'#328851', core:'#fffcaf' },
    );
    collection('rare',[
        ['bee',      'Bumble Buzz',  '#ffd65e','#b75837','#fff9d7','#7d4045','glide','daisy'],
        ['bug',      'Ladybug',      '#ff6d65','#8c2c4a','#fff2c0','#622749','garden','clover'],
        ['wings',    'Butterfly',    '#fb9fea','#9954cd','#fff9ff','#6edfff','float','lavender'],
        ['snail',    'Snail Mail',   '#ffb86b','#bd4e72','#ffffcb','#f77b91','glide','sprout'],
        ['frog',     'Frog Hop',     '#7bf574','#238576','#fcffd0','#dbff7b','skip','rain'],
        ['bird',     'Robin Song',   '#ff915c','#9c4a52','#fffcee','#c07753','glide','note'],
        ['mushroom', 'Fairy Ring',   '#ff6c71','#d94051','#fffad8','#ffe99b','garden','pine'],
        ['rose',     'Rose Vine',    '#fc709e','#af2459','#ffeed4','#7cf988','garden','sprout'],
        ['ocean',    'Sea Glass',    '#36e6eb','#2686ba','#dffffb','#8ef6c4','tide','shell'],
        ['jelly',    'Jelly Drift',  '#f3a5ff','#7d51c2','#fff1ff','#92d4ff','float','rain'],
        ['whale',    'Whale Tail',   '#7bb2ff','#4f54ce','#ecffff','#67ffec','tide','rain'],
        ['turtle',   'Turtle Cove',  '#9bf177','#209580','#e0fffd','#49d6a2','glide','ocean'],
        ['coral',    'Coral Reef',   '#ff8d8a','#dd456b','#fff5ce','#ffd283','tide','shell'],
        ['note',     'Music Box',    '#c5a4ff','#6337bf','#fff8ff','#ff9bde','float','heart'],
        ['magic',    'Magic Hat',    '#b199ff','#50247a','#fff3e8','#ff758d','skip','star'],
        ['plane',    'Paper Plane',  '#ececff','#6887ce','#ffffff','#97dfff','glide','cloud'],
        ['balloon',  'Balloons',     '#ff6c9b','#b24190','#fff0db','#68e2ff','float','cloud'],
        ['bow',      'Bow Ties',     '#ff80cc','#ba457a','#fff4f8','#ffad63','float','heart'],
        ['sock',     'Cozy Socks',   '#88fbe0','#118899','#f8f3e4','#ff878e','skip','yarn'],
        ['milk',     'Kitten Milk',  '#f7f4e8','#5585d4','#ffffff','#6acaff','skip','cookie'],
        ['carrot',   'Bunny Trail',  '#ff983a','#c65932','#fffad6','#94e543','skip','clover'],
        ['matcha',   'Tea Time',     '#c5ee6a','#428e6c','#fdf8ca','#6fc896','float','cookie'],
        ['popcorn',  'Popcorn',      '#fff299','#f16e5d','#fffde7','#ff7c65','skip','star'],
        ['cake',     'Cake Party',   '#ffadcf','#cb4894','#fff5d9','#fe596a','float','berry'],
    ]);
    trails.push(
        { id:'ribbon',    stars: 85, rarity:'epic', name:'Ribbon Dance', color:'#ff95b2', edge:'#bd4491', core:'#fff5cb' },
        { id:'moon',      stars:115, rarity:'epic', name:'Moon Pond',    color:'#b9e8ff', edge:'#3684c3', core:'#f2faff' },
        { id:'map',       stars:150, rarity:'epic', name:'Star Map',     color:'#a79bff', edge:'#5c45b5', core:'#fff5c4' },
    );
    collection('epic',[
        ['pearl',    'Pearl Tide',   '#e2c6ff','#8371d6','#fffffb','#73f9ed','tide','shell'],
        ['hive',     'Honeycomb',    '#ffbd3d','#ce5339','#fffdd1','#ffe876','garden','bee'],
        ['crane',    'Paper Crane',  '#ff9785','#d34562','#fff9ec','#51e2e0','glide','feather'],
        ['fairy',    'Pixie Dust',   '#fff7a1','#cd6bca','#fffef2','#fea5f0','float','star'],
        ['dragonfly','Pond Wings',   '#66f7ce','#2a68b5','#ecffff','#b89fff','glide','rain'],
        ['storm',    'Storm Bolt',   '#717aff','#6635c6','#fffbd7','#ffe54c','fall','cloud'],
        ['lantern',  'Lantern Walk', '#ff6760','#b53d5e','#fffbc5','#ffcf51','float','star'],
        ['rocket',   'Rocket Ride',  '#74baff','#5440aa','#ffffec','#ff815d','glide','star'],
        ['sherbet',  'Soda Parade',  '#ff91cf','#b547ac','#fffade','#7af8ff','skip','ice'],
        ['wisp',     'Ghost Lights', '#94ffe1','#3588ae','#ffffff','#bd8fff','float','heart'],
        ['comet',    'Star Shower',  '#ffb061','#db5662','#fffac5','#ffe568','fall','star'],
        ['cupid',    'Love Letter',  '#ff6b90','#c23375','#fff4f7','#ffb0df','float','heart'],
        ['pinata',   'Party Pop',    '#ffdc4c','#ec615e','#ffffdd','#60f1fb','skip','balloon'],
        ['web',      'Silk Spinners','#d194ff','#6c39b7','#ffffff','#67f0ff','garden','star'],
        ['treasure', 'Pirate Gold',  '#ffe15d','#e26c29','#ffffe4','#6be5cc','roll','star'],
        ['charm',    'Cat Charm',    '#ff948b','#b44460','#fffbd7','#fddb46','skip','heart'],
    ]);
    trails.push(
        { id:'aurora',    stars:200, rarity:'legendary', name:'Aurora',       color:'#61ffe0', edge:'#8663f1', core:'#e9faff' },
        { id:'galaxy',    stars:250, rarity:'legendary', name:'Milky Way',    color:'#cd9fff', edge:'#6c44d7', core:'#fff2ff' },
    );
    collection('legendary',[
        ['crown',    'Crown Jewels', '#ffce40','#c6682e','#fff8d1','#ed62c2','float','pearl'],
        ['eclipse',  'Solar Eclipse','#ff9e49','#6d3c93','#fff7c4','#df76fd','roll','star'],
        ['neon',     'Neon Paws',    '#ff62d5','#6840de','#fff2ff','#65f9fe','skip','heart'],
        ['koi',      'Dragon Koi',   '#ff7368','#c53f58','#fff6d3','#ffd754','tide','pearl'],
        ['glacier',  'Ice Palace',   '#83d9ff','#396ac6','#ffffff','#bc9dff','fall','snow'],
        ['orchid',   'Moon Garden',  '#ef9ee8','#a84298','#fffade','#93ffd9','garden','wings'],
        ['dawn',     'Sunrise',      '#ffc959','#f4606d','#fff6cc','#ff86bd','float','bird'],
        ['runes',    'Spellbook',    '#c096ff','#6b37c8','#fff7e7','#68fdea','float','star'],
    ]);
    collection('mythic',[
        ['dragon',   'Sky Dragon',   '#52f0bd','#156e91','#faffcd','#ffce5c','glide','cloud'],
        ['phoenix',  'Fire & Ice',   '#ff944a','#d74e69','#fff9e3','#5ff0ff','roll','snow'],
        ['dream',    'Dream Whale',  '#78c7ff','#5f47d8','#faf4ff','#ee95ff','tide','star'],
        ['castle',   'Cloud Castle', '#ff9cbc','#be4ec5','#fffce4','#ffda47','float','cloud'],
    ]);
    trails.push(
        { id:'lives',     stars:300, rarity:'mythic', name:'Nine Lives',   color:'#ffcd4b', edge:'#fa7b49', core:'#fff9dd' },
    );
    const themes = new Map(trails.map(theme => [theme.id,theme]));
    const rainbow = ['#ff6b83','#ffae4c','#ffec70','#7eef9d','#60d8ff','#a183ff'];

    const themeFor = id => themes.get(id) || trails[0];

    function comet(c, x, y, size, angle, theme = trails[0], glow=2.7) {
        halo(c, x, y, size * glow, theme.color+'ce');
        shape(c, star, x, y + 1.5, size * 1.08, theme.edge, angle);
        shape(c, star, x, y, size, theme.color, angle);
        shape(c, star, x, y - 1, size * .74, theme.core, angle);
    }

    // Walk a fixed distance between dabs even when a touch event covers
    // several in one jump. Bound the decoration work on long zigzags.
    function sampleLine(points, step, visit, offset=0) {
        let d = 0, next = offset, n = 0;
        for (let i=1; i<points.length; i++) {
            const a = points[i-1], b = points[i], dx = b.x-a.x, dy = b.y-a.y;
            const length = Math.hypot(dx,dy);
            while (next < d+length) {
                const k = (next-d)/length;
                visit(a.x+k*dx,a.y+k*dy,dx/length,dy/length,n++,next);
                if (n >= 4096/step) return;
                next += step;
            }
            d += length;
        }
    }

    // The starter light leaves a short, tapering wash of honey along the
    // last bit of the actual gesture. Older ink stays thin and continuous.
    function softTail(c, points, color) {
        let d = 0, next = 2;
        for (let i=points.length-1; i>0 && next<54; i--) {
            const a = points[i], b = points[i-1], dx = b.x-a.x, dy = b.y-a.y;
            const length = Math.hypot(dx,dy);
            while (next<54 && next<d+length) {
                const k = (next-d)/length;
                halo(c,a.x+dx*k,a.y+dy*k,17-.24*next,color+'68');
                next += 4;
            }
            d += length;
        }
    }

    const petal = new Path2D('M-.15 .98 C-1.12 .14 -.57 -.99 -.22 -.94 L.03 -.66 Q.43 -1.16 .68 -.62 Q.91 .3 -.15 .98');
    const paw = new Path2D('M-.72 .52 C-.72 .25 -.26 -.09 0 -.09 C.3 -.09 .72 .3 .72 .52 C.69 1.16 .28 .78 0 .78 C-.27 .78 -.66 1.17 -.72 .52');
    for (const side of [-1,1]) {
        paw.moveTo(side*.72+.21,-.17);
        paw.ellipse(side*.72,-.17,.21,.29,side*.48,0,TAU);
        paw.moveTo(side*.28+.22,-.61);
        paw.ellipse(side*.28,-.61,.22,.31,side*.18,0,TAU);
    }
    const bell = new Path2D('M-.8 .56 C-.4 .26 -.92 -.83 0 -.9 C.91 -.77 .46 .15 .83 .57 Q.54 .9 .3 .57 Q0 .96 -.35 .56 Q-.53 .8 -.8 .56');
    const fish = new Path2D('M1.16 -.08 C.97 -.69 -.01 -.87 -.74 -.08 Q-.96 -.46 -1.36 -.46 Q-1.15 -.05 -1.33 .48 Q-.99 .45 -.74 .15 C-.03 .87 .96 .55 1.16 -.08');
    const curl = new Path2D('M-.65 .92 Q.71 .39 -.25 -.06 C-1.2 -.48 .02 -.92 .62 -1 L.72 -.72 Q-.56 -.41 .19 -.11 C1 .3 .37 .92 -.58 1.18');

    // These small gouache marks are reused dozens of times per stroke.
    // Paint the layers and flecks once, on demand, above running resolution.
    const stamps = new Map();
    function paintStamp({id,color,edge,core,accent,rarity}) {
        const tile = document.createElement('canvas');
        // The mythic artwork also appears large in the center of a catch.
        const side = rarity==='mythic' ? 216 : 96;
        tile.width = tile.height = side;
        const c = tile.getContext('2d',{willReadFrequently:true});
        c.translate(side/2,side/2);
        c.scale(side/25.8,side/25.8);
        c.lineJoin = c.lineCap = 'round';
        const paint = (d, fill=color, rim=edge, width=1.5) => {
            const path = new Path2D(d);
            c.fillStyle = fill;
            c.fill(path);
            if (rim) stroke(c,path,rim,width);
        };
        const pen = (d, tint=core, width=2) => stroke(c,new Path2D(d),tint,width);
        const spot = (x,y,r,tint=core) => dot(c,x,y,r,tint);
        const wheel = (count, draw) => {
            c.save();
            for (let i=0;i<count;i++) {
                draw(i);
                c.rotate(TAU/count);
            }
            c.restore();
        };
        const leaf = () => paint('M0 -4 Q-2 -12 7 -10 Q6 -4 0 -4',accent,'#4b9349',1);
        const face = (y=1) => {
            spot(-3.8,y,1.3,ink);
            spot(3.8,y,1.3,ink);
            pen('M-1.5 '+(y+1.2)+' q1.5 2.2 3 0',ink,1.2);
        };
        switch (id) {
            case 'clover':
                wheel(4,i=>paint('M0 1 C-8 -6 -5 -12 0 -8 C5 -12 8 -6 0 1',i%2 ? color : accent));
                spot(0,0,1.8);
                break;
            case 'daisy':
            case 'buttercup':
                wheel(id==='daisy' ? 8 : 5,i=>{
                    paint(i%2 ? 'M0 1 C-7 -3 -4 -12 .5 -10 Q7 -8 0 1' : 'M0 1 C-8 -6 0 -15 4 -8 Q6 -4 0 1',i%2 ? color : core,edge,.8);
                    pen('M0 0 L1 -5',id==='daisy' ? '#ffda91' : color,1.3);
                });
                spot(0,0,4,edge);
                spot(0,-.6,3.3,accent);
                spot(-1,-1.8,1,ivory);
                break;
            case 'orchid':
                paint('M-8 9 Q-11 4 -3 -.2 Q1 -7 11 -7 Q11 0 2 4 Q-5 6 -8 9Z',accent,'#1caa98',1);
                wheel(5,i=>{
                    paint('M0 .2 C-6 -4 -4 -10 -1 -10 L.5 -9 Q5 -12 4 -6 Q3 -2 0 .2',i%2 ? color : '#ffd3eb',edge,.8);
                    paint('M0 1 L-2 -6 Q2 -4 2 -7 L1 -1Z','#ed67a9',null);
                });
                spot(0,0,3,gold);
                shape(c,spark,-.4,-1,4.8,core,.1);
                spot(8,6,1.3,core);
                break;
            case 'sprout':
                pen('M1 10 Q-2 7 0 2',edge,3);
                paint('M0 4 Q-9 5 -10 -5 Q-1 -6 0 4');
                paint('M0 4 Q-1 -8 10 -9 Q11 3 0 4',accent);
                pen('M0 4 L5 -3 M-1 4 L-5 0');
                break;
            case 'tulip':
                paint('M-1 4 L-1 8 L-7 5 Q-6 11 0 11 Q9 10 7 4 L1 8 L1 4',accent,'#398956',1);
                paint('M-8 -9 L-4 -5 L0 -11 L4 -5 L8 -9 Q10 5 0 5 Q-10 5 -8 -9');
                pen('M-5 -3 Q-5 0 -3 1');
                break;
            case 'maple':
                paint('M-2 6 L-8 7 L-7 4 L-11 -2 L-8 -2 L-8 -6 L-3 -3 L0 -11 L3 -3 L8 -6 L8 -2 L11 -2 L7 4 L8 7 L2 6 L0 11Z');
                pen('M0 7 L0 -5 M-5 -1 L0 3 L5 -1',accent,1.6);
                break;
            case 'lavender':
                pen('M1 10 V-7 M1 9 L-6 4 M1 9 L6 4',accent,2.3);
                for (let i=0;i<5;i++) shape(c,petal,3*(i%2 ? 1 : -1),2-2.2*i,4,i%2 ? core : color,i%2 ? .89 : -.89);
                spot(0,-9,2.5,color);
                break;
            case 'pine':
                paint('M-2 10 V7 H-10 L-4 0 H-8 L-3 -5 H-5 L0 -11 L5 -5 H3 L8 0 H4 L10 7 H2 V10Z');
                pen('M-5 3 L0 1 L5 3 M-3 -3 L0 -5 L3 -3',core,1.8);
                break;
            case 'berry':
                paint('M0 10 C-4 9 -14 -7 -3 -7 C10 -10 11 -1 3 8Z');
                paint('M-7 -5 L-4 -8 L-1 -7 L1 -11 L4 -7 L8 -7 L5 -3 L0 -5 L-3 -2 L-3 -5Z',accent,'#559553',1);
                for (const [x,y] of [[-4,0],[1,-1],[4,2],[-1,5]]) spot(x,y,1);
                break;
            case 'melon':
                paint('M-10 -3 Q-9 11 0 10 Q9 11 10 -3 L0 -8Z',accent,'#23966b');
                paint('M-9 -2 L0 -9 L9 -2 Q6 6 0 7 Q-6 6 -9 -2',color,core);
                for (const x of [-4,0,4]) spot(x,x ? -1 : 2,1,ink);
                break;
            case 'peach':
            case 'apple':
                paint('M0 -5 Q-10 -9 -9 1 Q-7 11 0 9 Q7 11 9 1 Q10 -9 0 -5');
                pen(id==='peach' ? 'M0 -5 Q4 -2 1 4' : 'M-2 -5 L-3 -9',edge,1.4);
                pen('M-4 -3 Q-7 -2 -6 1');
                leaf();
                break;
            case 'lemon':
                paint('M-10 6 C-9 -1 -4 -9 4 -7 L9 -9 Q12 -4 6 3 Q1 9 -4 7 L-9 9Z');
                pen('M-5 0 Q-3 -4 1 -4',core,2.4);
                break;
            case 'pear':
                paint('M-4 -3 Q-4 -7 0 -7 Q4 -7 4 -3 C4 0 9 1 8 6 Q7 11 0 10 Q-9 10 -8 4Z');
                pen('M-5 3 Q-6 5 -4 7');
                leaf();
                break;
            case 'grape':
                for (let i=0;i<3;i++) for (let j=0;j<3-i;j++) {
                    const x = (j-1+i/2)*6, y = 5*i-4;
                    spot(x,y,4.3,edge);
                    spot(x,y,3.2,color);
                    spot(x-1,y-1,1);
                }
                leaf();
                break;
            case 'cookie':
                paint('M8 -6 Q12 -1 7 6 Q-1 14 -8 6 Q-13 -2 -6 -7 Q-4 -11 1 -9 Q0 -4 8 -6');
                for (const [x,y] of [[-5,-4],[0,1],[5,-1],[-5,4],[3,6]]) spot(x,y,1.7,accent);
                break;
            case 'pretzel':
                for (const [width,tint] of [[5,edge],[3,color]]) {
                    pen('M-7 6 C4 5 1 -8 6 -6 C13 -4 7 7 0 7 C-9 7 -12 -8 -5 -6 C0 -6 0 4 7 7',tint,width);
                }
                spot(-8,-3,1.3);
                spot(8,0,1.3);
                spot(0,-1,1.1);
                break;
            case 'macaron':
                paint('M-10 0 Q-9 -8 0 -8 Q9 -8 10 0 Q9 8 0 8 Q-10 7 -10 0');
                pen('M-9 0 H9',core,4);
                pen('M-8 3 Q0 10 8 3',accent,3);
                pen('M-5 -4 L-3 -5');
                break;
            case 'donut':
                spot(0,1,10,edge);
                spot(0,0,9,color);
                spot(0,0,3.5,edge);
                spot(0,0,2,ink);
                pen('M-6 -3 L-4 -5 M3 5 L6 3');
                pen('M-6 3 L-4 5 M3 -5 L6 -3',accent);
                break;
            case 'toast':
                paint('M-7 9 L-7 -1 Q-13 -8 -4 -9 Q11 -11 9 -4 L7 -1 Q8 6 7 9 Q1 10 -7 9Z',color,edge,2.2);
                paint('M-6 7 Q-4 0 -8 -4 Q-7 -8 0 -8 Q9 -8 7 -4 L6 7Z',core,null);
                paint('M-5 -4 L-2 -8 L4 -6 L2 -2Z',accent,color,1);
                face(1);
                break;
            case 'ice':
                paint('M-2 4 L2 5 L1.5 10 Q-.2 12 -1.7 10Z',ivory,'#dd8b67',1.1);
                paint('M-7 5 C-8 -4 -7 -10 -.6 -10 Q7 -11 7 -4 L7 4 Q6 7 2 6 L-5 6Z','#cb6cb4');
                paint('M-6.8 -2 L5 -3 L4.7 4 Q1 6 -6 5Z',accent,null);
                paint('M-7 1 Q-8 -9 -1 -9.6 Q7 -11 6.7 -.5 Q6 2 4 -.2 Q3 -1 2 1.8 C1 4 -1 4 -2 .6 Q-3 -2 -5 0Z',color,null);
                paint('M0 -9 Q6 -10 6.6 -2.6 L5 -.7 L3.5 -5Z','#6196f3',null);
                pen('M-5 -3 Q-5 -6 -2 -7 M2 -4 L2.5 -3',core,1.7);
                spot(-4,2,1.1,ivory);
                break;
            case 'yarn':
                spot(0,0,10,edge);
                spot(0,0,9,color);
                pen('M-8 0 Q-4 -6 6 -6 M-7 5 Q-4 -3 8 -3 M-4 8 Q-2 2 2 2 M-2 -1 L6 6 M1 -3 L8 3',core,1.5);
                break;
            case 'crayon':
                paint('M-10 9 L-7 1 L4 -10 L10 -4 L-1 7Z');
                paint('M-6 0 L1 -7 L7 -1 L0 6Z',accent,edge,1);
                pen('M-7 3 L-4 6 M0 -4 L4 0');
                break;
            case 'kite':
                pen('M0 5 Q2 12 7 8');
                paint('M-9 -3 L0 -10 L9 -3 L0 7Z');
                paint('M-9 -3 H0 V-9 L8 -3 H0 V6Z',accent,null);
                pen('M0 5 V-9 M-7 -3 H7',core,1.2);
                break;
            case 'pinwheel':
                wheel(4,i=>paint('M0 0 L-3 -9 L5 -10 L0 -6Z',i%2 ? accent : color,core,1.3));
                spot(0,0,2.5,gold);
                break;
            case 'button':
                spot(0,0,10,edge);
                spot(0,0,9,color);
                spot(0,0,6,accent);
                wheel(4,()=>spot(-2.3,-2.3,1.6,edge));
                pen('M-2 -2 L2 2 M2 -2 L-2 2',core,1.5);
                break;
            case 'duck':
                paint('M-10 -1 L-3 0 C-7 -12 10 -12 8 -2 Q12 7 1 8 Q-9 8 -10 -1');
                paint('M6 -4 L11 -3 L7 0',accent,edge,1);
                spot(3,-5,1.3,ink);
                pen('M-5 2 Q-3 5 0 3');
                break;
            case 'acorn':
                paint('M-7 -4 Q-9 7 0 10 Q9 6 7 -4Z');
                paint('M-9 -2 Q-9 -8 0 -8 Q10 -8 9 -2Z',accent);
                pen('M0 -7 L1 -10',edge,3);
                pen('M-4 1 Q-4 4 -2 5');
                break;
            case 'cloud':
                paint('M-8 6 Q-14 0 -7 -3 Q-2 -13 5 -6 Q6 -4 6 -2 C12 -3 13 7 6 6 Q3 9 -2 6 Q-6 8 -8 6Z',core);
                paint('M-10 2 Q-8 5 -5 3 Q-3 6 1 4 Q8 6 10 1 Q11 7 6 6 Q3 8 -2 6 Q-9 8 -10 2Z',color,null);
                pen('M-6 0 Q-4 2 -2 0 M1 0 Q3 2 5 0','#4c609b',1.4);
                spot(-7,2,1.15,'#ffa7ad');
                spot(6,2,1.15,'#ffa7ad');
                break;
            case 'rain':
                paint('M0 -10 Q14 6 0 10 Q-14 7 0 -10');
                pen('M-3 1 Q-5 5 -1 6');
                break;
            case 'sun':
                wheel(9,i=>paint(i%2 ? 'M-2 -6 L0 -11 L2 -6' : 'M-3 -6 L-1 -12 Q0 -9 3 -6',i%2 ? accent : color,null));
                paint('M-7 0 Q-7 -8 1 -7 Q8 -6 7 1 Q6 8 -1 7 Q-8 6 -7 0',color,edge,1.2);
                pen('M-4 -4 L-1 -5',core,1.7);
                face(-.5);
                break;
            case 'snow':
                wheel(6,()=>pen('M0 0 V-10 M-2 -8 L0 -6 L2 -8',core,2));
                spot(0,0,2.5,color);
                break;
            case 'sail':
                paint('M-10 3 Q-2 4 10 2 L5 9 L-5 8Z',accent);
                paint('M0 -10 Q-2 -6 -9 1 Q-6 0 0 1Z M2 -6 V1 Q6 0 9 1Z',core,edge,1.1);
                paint('M1 -10 L7 -9 L1 -6Z',accent,null);
                pen('M-9 9 Q-6 7 -2 9 Q2 11 6 8 L10 9',color,1.9);
                break;
            case 'shell':
                paint('M-4 9 L-10 0 Q-11 -7 -5 -6 Q0 -12 5 -6 Q12 -7 10 0 L4 9Z');
                pen('M-3 6 L-6 -3 M0 6 V-6 M3 6 L6 -3',core,1.6);
                break;
            case 'feather':
                paint('M-7 6 Q-7 -10 9 -10 L7 -2 L2 0 H6 Q4 6 -7 6');
                pen('M-9 9 L4 -5');
                break;
            case 'bee':
                paint('M0 0 C-13 -8 0 -14 0 -5 C3 -13 12 -8 0 0',core);
                paint('M-11 2 Q-3 -9 7 -3 Q13 2 7 6 Q-2 12 -11 2');
                pen('M-5 -2 Q-6 2 -5 6 M1 -4 Q-1 2 1 7',accent,2.5);
                spot(6,1,1.4,ink);
                break;
            case 'bug':
                spot(0,-6,4.5,accent);
                spot(0,2,8.5,accent);
                spot(0,2,7.3,color);
                pen('M0 -4 V9',accent,1.5);
                for (const s of [-1,1]) {
                    spot(3.4*s,-.5,1.6,accent);
                    spot(4*s,4.2,1.4,accent);
                }
                spot(-4,-3,1.6);
                break;
            case 'wings':
            case 'fairy':
            case 'dragonfly':
                for (let i=0;i<2;i++) {
                    c.scale(-1,1);
                    paint(id==='dragonfly' ? 'M0 0 Q6 -8 10 -5 Q12 -1 0 0' :
                        'M0 1 Q-1 -6 9 -9 Q14 -1 5 2Z');
                    paint(id==='dragonfly' ? 'M0 0 Q8 -1 10 4 Q6 8 0 0' :
                        'M0 1 C12 -3 8 14 3 8 Q1 7 0 1',accent);
                    spot(6,-3,id==='dragonfly' ? 1 : 1.8);
                }
                pen('M0 -5 V9',id==='fairy' ? gold : edge,2.6);
                if (id==='fairy') shape(c,star,0,-2,5.5,core);
                break;
            case 'snail':
                pen('M-9 6 H5 Q9 5 8 -1 M8 0 L10 -6 M8 0 L5 -5',core,2.6);
                spot(-2,-1,8,edge);
                spot(-2,-1,7,color);
                pen('M-6 3 C-10 -3 -2 -9 2 -4 C6 2 -3 5 -3 0',accent,2.4);
                spot(8,0,3);
                spot(9,0,1,ink);
                break;
            case 'frog':
                paint('M-9 0 Q-10 -11 -3 -8 L0 -6 Q10 -12 9 -2 Q13 8 0 8 Q-13 8 -9 0');
                for (const s of [-1,1]) {
                    spot(5*s,-4,3);
                    spot(5*s,-4,1.55,ink);
                }
                pen('M-3 2 Q0 6 3 2',ink,1.3);
                break;
            case 'bird':
                paint('M-11 -2 L-5 -1 C-2 -13 10 -11 9 0 Q8 9 -1 8 L-7 3Z',accent);
                paint('M-4 3 Q3 -2 9 -2 Q9 7 2 8Z',color,null);
                paint('M7 -4 L12 -2 L8 0',gold,null);
                spot(4,-4,1.45,ink);
                pen('M-6 1 L-3 2');
                break;
            case 'mushroom':
                paint('M-4 0 H4 L6 8 Q0 11 -6 8Z',core);
                paint('M-10 0 Q-8 -10 0 -10 Q8 -10 10 0 Q2 4 -10 0');
                spot(-5,-3,1.7);
                spot(0,-6,2.4);
                spot(6,-2,1.6);
                break;
            case 'rose':
                paint('M0 9 Q-9 10 -10 4 Q-5 3 0 6 Q5 3 10 4 Q9 10 0 9',accent,'#269575',1);
                paint('M-8 -5 Q-7 -10 0 -9 Q9 -10 8 -3 Q8 6 0 6 Q-10 6 -8 -5');
                pen('M-5 0 C8 11 12 -9 -2 -6 Q-9 0 1 -1',core,1.6);
                break;
            case 'ocean':
                paint('M-9 1 L-6 -8 L4 -9 L10 -3 L6 6 L-1 10Z');
                paint('M-6 -8 L-2 -1 L10 -3 L-1 10 L-2 -1Z',accent,core);
                break;
            case 'jelly':
                pen('M-6 0 Q-10 5 -5 9 M0 0 Q4 5 0 10 M5 0 L8 7',accent,2.8);
                paint('M-9 2 Q-10 -10 0 -10 Q10 -10 9 2 Q7 5 4 2 Q0 5 -4 2 Q-7 5 -9 2');
                face(-2);
                break;
            case 'whale':
                paint('M-2 9 C-1 0 -10 5 -11 -7 Q-4 -9 0 -3 Q3 -10 11 -9 C10 3 2 -1 3 9Z');
                paint('M-8 -4 Q-2 1 0 -1 Q3 -4 8 -5 Q3 -1 1 2 L0 6 Q0 1 -8 -4Z',accent,null);
                pen('M-10 8 Q-7 4 -5 6 Q-2 9 2 7 Q8 4 10 7',core,2.4);
                spot(-7,2,1.4,accent);
                spot(7,3,1.2,core);
                break;
            case 'turtle':
                paint('M-8 -1 L-6 -9 L1 -5 L5 -9 L8 -6 L3 -1 L7 7 L4 9 L0 6 L-5 10 L-7 7 L-5 2Z');
                spot(7,0,4,color);
                spot(8,-1,1.1,ink);
                spot(-2,0,7.3,edge);
                spot(-2,0,6,accent);
                pen('M-5 -2 L-1 -4 L2 1 L-2 4Z',core,1.4);
                break;
            case 'coral':
                pen('M0 9 V-9 M0 4 Q-9 3 -8 -4 M0 -3 Q8 -1 8 -9 M5 6 L9 2',edge,5);
                pen('M0 9 V-9 M0 4 Q-9 3 -8 -4 M0 -3 Q8 -1 8 -9 M5 6 L9 2',color,3);
                spot(-8,-5,2,accent);
                spot(8,-8,2,accent);
                break;
            case 'note':
                pen('M-5 6 V-6 L7 -9 V3 M-5 -3 L7 -6',edge,4.5);
                pen('M-5 6 V-6 L7 -9 V3 M-5 -3 L7 -6',color,2.5);
                spot(-7,6,4,accent);
                spot(5,4,4);
                break;
            case 'magic':
                paint('M-7 -4 L7 -3 L6 7 Q1 11 -6 8Z',edge,color);
                paint('M-6 -1 L7 -.5 L7 3 Q1 5 -6 3Z',accent,null);
                paint('M-10 -3 Q-10 -6 1 -5 Q11 -5 10 -2 Q6 0 -1 -1 Q-11 -1 -10 -3Z',ink,color,1.5);
                shape(c,star,-2,-6,5,core,.2);
                shape(c,spark,6,-8,2.7,gold);
                pen('M-4 5 L-4 7',color,1.3);
                break;
            case 'plane':
                paint('M-11 -2 L11 -9 L2 10 L-2 4 L-6 7 L-5 2Z');
                paint('M-6 7 L-4 2 L10 -8 L-1 4Z',accent);
                break;
            case 'balloon':
                pen('M0 3 Q-5 7 1 11',core,1.5);
                paint('M0 6 C-11 5 -10 -10 0 -10 C10 -10 11 5 0 6');
                pen('M-4 -3 Q-4 -6 -1 -7');
                spot(0,6,2,accent);
                break;
            case 'bow':
                paint('M-2 2 L-7 9 L-3 8 L-1 10 L0 3 L2 10 L4 8 L8 9 L3 2Z',accent);
                paint('M0 -1 Q-11 -14 -10 -1 Q-10 8 0 1 Q10 9 10 -1 Q11 -14 0 -1');
                spot(0,0,3);
                break;
            case 'sock':
                paint('M-1 -9 H8 V4 L-3 10 Q-10 11 -9 5 L-1 0Z');
                pen('M0 -8 H7 M-1 -3 H7 M-7 4 L-4 8',accent,3);
                break;
            case 'milk':
                paint('M-9 -3 L-5 -9 L5 -10 L9 -4 L8 8 L4 10 L-8 9Z');
                paint('M-9 -3 L4 -2 L4 6 L-8 5Z',accent,null);
                paint('M4 -2 L5 -9 L9 -4 L8 8 L4 10Z','#8baff6',null);
                pen('M-5 -9 L5 -10 M-8 -3 L4 -2 L8 -4',edge,1.5);
                shape(c,heart,-2,1,3.8,core,-.09);
                break;
            case 'carrot':
                pen('M3 -4 L3 -10 M3 -4 L9 -9 M3 -4 L10 -3',accent,3.2);
                paint('M-9 9 Q-4 -9 2 -7 Q7 -5 6 0 Q6 4 -9 9');
                pen('M-2 -3 L0 -1 M-5 3 L-4 4',core,1.4);
                break;
            case 'matcha':
                pen('M4 -1 Q12 -2 10 3 Q8 6 3 4',core,2.1);
                paint('M-9 -3 H6 Q6 9 -2 9 Q-9 9 -9 -3',core);
                pen('M-6 -1 H3',color,3);
                pen('M-2 -6 Q-5 -9 -2 -11',core);
                break;
            case 'popcorn':
                paint('M-9 1 Q-13 -7 -5 -6 Q1 -14 5 -6 Q13 -5 8 1 Q10 10 2 7 Q-6 12 -6 3Z');
                spot(-5,-2,3);
                spot(0,1,3,accent);
                spot(4,4,3);
                break;
            case 'cake':
                paint('M-10 0 L6 -6 L10 0 L9 8 L-9 9Z','#ffd48c');
                pen('M-8 5 Q-5 4 -2 5 L8 4',core,2.7);
                paint('M-10 1 L5 -6 L10 0 Q9 4 6 2 Q3 1 1 3 Q-3 5 -4 2Z',color,null);
                pen('M-8 0 L1 -3 L7 -2',core,1.8);
                pen('M4 -6 Q4 -10 8 -10','#4cab72',1.5);
                spot(3,-6,3.5,accent);
                spot(2,-7,1.15);
                break;
            case 'pearl':
                paint('M-10 2 Q-6 2 -5 0 L0 4 L6 0 L11 1 Q10 9 0 10 Q-9 10 -10 2',accent);
                spot(0,-2,7,edge);
                spot(0,-2,6,color);
                spot(-1,-3,4.5);
                shape(c,spark,5,-6,5,ivory);
                break;
            case 'hive':
                paint('M-9 -5 L0 -10 L9 -5 V5 L0 10 L-9 5Z',color,edge,2);
                pen('M-6 2 V-3 L0 -6 L5 -3',core);
                spot(3,2,2.4,accent);
                break;
            case 'crane':
                paint('M-11 -6 L-2 -2 L3 -10 L5 -3 L9 -7 L11 -5 L6 -4 L3 6 L-5 7Z',core);
                paint('M-8 0 L-2 5 L4 -2 L0 9Z',color);
                break;
            case 'storm':
                paint('M1 -11 L9 -11 L3 -2 L9 -2 L-6 11 L-3 2 H-9Z',accent);
                pen('M4 -8 L-3 -1 H2',core,1.5);
                break;
            case 'lantern':
                paint('M-4 -8 Q-11 -6 -8 2 Q-7 9 0 8 Q9 8 9 -1 Q9 -12 -4 -8');
                pen('M-4 -9 H4 M-4 8 H4 M0 8 V11',accent,3);
                paint('M-2 -7 Q-6 0 -2 7 H2 Q6 0 2 -7Z',accent);
                spot(0,0,2.2);
                break;
            case 'rocket':
                paint('M-3 -4 Q-8 -5 -11 0 L-7 1 L-1 8 L0 11 Q5 10 5 2Z',accent);
                paint('M-8 3 Q-4 2 -2 7 Q-5 11 -11 11 L-9 8 L-11 8Z',gold,null);
                paint('M-8 2 Q-3 -9 10 -10 Q9 3 -2 7Z',core);
                paint('M3 -8 L10 -10 Q10 -7 8 -3Z',accent,null);
                spot(1,-1,3.5,edge);
                spot(1,-1,2.4,color);
                spot(0,-2,1.1,core);
                pen('M-7 7 L-9 9',core,1.3);
                break;
            case 'sherbet':
                // A fizzy pink float, with a cherry in the foam and a striped straw.
                pen('M2 -3 L5 -9.6 L9 -9',edge,3.8);
                pen('M2 -3 L5 -9.6 L9 -9',accent,2.6);
                pen('M3.6 -8 L5.4 -7 M7 -10 L7 -8.5',core,1.2);
                paint('M-9 -3 Q-7 9 -5 10 Q2 11 6 9 L8.7 -3 Q2 -5 -9 -3Z',color,edge,1.2);
                paint('M-7 5 Q-1 10 4 7 L6.4 -2 L8.5 -3 L5.7 9 Q0 11 -5 9.6Z','#e45a9e',null);
                paint('M-7 -3 Q-1 -1 8 -3 L7.6 -.6 Q4 1 1 -.1 Q-2 -1 -7 1Z',accent,null);
                paint('M-9 -2 Q-11 -5 -7 -6 Q-6 -10 -2 -8.6 Q1 -9 2 -6 C4 -8 7 -7 7 -5 Q11 -5 9 -2 Q-1 .1 -9 -2Z',core,'#e971a6',1);
                spot(-2.4,-8,3,'#f34367');
                spot(-3.5,-9,1,core);
                spot(-9.4,-9,1.4,accent);
                spot(10.2,-6.7,1,core);
                pen('M-6.3 -.2 L-5.6 3 M-3.5 8 L-.6 8.6',core,1.3);
                face(2.2);
                break;
            case 'wisp':
                paint('M-9 8 Q-10 -11 0 -10 Q10 -11 9 8 Q6 4 4 8 Q0 12 -3 8 Q-6 4 -9 8',core);
                face(-1);
                spot(-6,2,1.5,accent);
                spot(6,2,1.5,accent);
                break;
            case 'comet':
                paint('M-6 -5 L11 -10 L6 -4 L9 -4 L0 6Z',accent);
                shape(c,star,-3,2,8,color);
                shape(c,star,-3,2,5,core);
                break;
            case 'cupid':
                paint('M-10 -6 L9 -7 L10 6 L-9 8Z',accent);
                paint('M-9 7 L-.7 -2 L10 6Z',core,null);
                paint('M-10 -6 Q-2 -8 9 -7 L1 2Z',core,color,1.3);
                shape(c,heart,0,1,5.4,edge,.1);
                shape(c,heart,0,.7,4.2,color,.1);
                spot(-1.8,-.5,1,core);
                shape(c,spark,8,-7,4,core);
                break;
            case 'pinata':
                paint('M-10 10 L-5 -7 L7 4Z');
                pen('M-6 -3 L3 5 M-8 2 L-3 7',accent,2.8);
                shape(c,star,6,-6,5,accent);
                spot(10,0,1.5);
                break;
            case 'web':
                wheel(7,()=>pen('M0 0 V-11 M0 -9 Q1 -6 7 -6 M0 -5 Q1 -3 4 -3',core,1.3));
                spot(0,0,3.5,edge);
                break;
            case 'treasure':
                paint('M-10 2 C-11 -11 6 -14 10 -3 C15 10 -8 16 -10 2Z',color,edge,1.4);
                paint('M-7 .5 Q-5 -8 2 -7 Q8 -6 7 1 Q6 7 -1 7 Q-7 6 -7 .5Z',edge,null);
                shape(c,star,0,0,6.2,core,.2);
                pen('M-8 -.5 Q-8 -5 -3 -8 M4 7 L7 5',core,1.4);
                shape(c,spark,7,-7,4.4,core);
                break;
            case 'charm':
                paint('M-9 0 L-9 -10 L-3 -6 Q-.5 -7 3 -6 L9 -10 L9 1 Q9 8 0 8 Q-10 8 -9 0',core,edge,1.2);
                paint('M-8 -8 L-4 -5 L-7 -4 M6 -6 L8 -8 L7 -3 M-2 -6 L2 -6 L0 -2Z',color,null);
                face(0);
                spot(-6,2,1.4,color);
                spot(6,2,1.4,color);
                pen('M-5 6 Q1 8 5 6',edge,2.3);
                spot(0,8,3.5,accent);
                spot(.4,9,1.1,edge);
                spot(-1,6.6,.89,core);
                break;
            case 'crown':
                paint('M-8 7 L-10 -6 Q-3 1 0 -9 Q4 0 10 -6 L8 7 Q2 9 -8 7Z');
                paint('M-8 6 Q-4 5 -1 -2 L1 .4 L8 -3 L7 6Z','#f7953c',null);
                pen('M-7 5 Q.5 7 7 5',core,1.8);
                for (const x of [-10,0,10]) spot(x,x ? -6 : -9,1.9,x ? gold : accent);
                paint('M-3 0 L0 -4 L3 .1 L0 4Z',accent,core,.8);
                spot(-.8,-.5,.9,core);
                break;
            case 'eclipse':
                wheel(10,i=>paint(i%2 ? 'M-2 -6 Q1 -8 1 -11 L3 -6' : 'M-3 -6 Q0 -10 -2 -12 L3 -6',i%2 ? gold : color,null));
                spot(0,0,8.6,core);
                spot(1,-.5,7.4,edge);
                paint('M-2 6 Q5 3 5 -6 Q11 3 3 6Z','#924fcc',null);
                shape(c,spark,-5,-5,5.2,core,.3);
                shape(c,spark,3,1,2.8,accent);
                spot(-1,3,.8,core);
                break;
            case 'neon':
                shape(c,paw,0,0,11,accent);
                shape(c,paw,0,0,9,color);
                shape(c,heart,0,4,3.8,core,.09);
                pen('M-3 -6 L-3.6 -8 M2 -5 L2 -7 M-8 -2 L-8 -3 M7 -1 L7 -2',core,1.6);
                shape(c,spark,7,5,3.2,core);
                break;
            case 'koi':
                paint('M-2 -2 Q-5 -5 -3 -9 Q.2 -9 4 -4 M-1 3 Q-3 7 3 9 L4 4Z',accent,'#ea8f39',1);
                paint('M-5 0 Q-8 -5 -11 -5 L-10 1 L-11 8 Q-6 7 -4 3 C3 9 13 5 10 -2 Q5 -11 -5 0Z',core);
                paint('M-11 -5 Q-8 -3 -7 0 L-6 3 Q-7 6 -11 8 Q-8 2 -11 -5 M-4 .2 Q-1 -4 1 -4 Q3 1 0 3 Q-2 4 -4 .2Z',color,null);
                paint('M3 -5 Q8 -6 9 -2 Q3.5 0 3 -5Z',color,null);
                spot(6.7,.6,1.6,ink);
                spot(6.2,-.1,.57,core);
                pen('M-1 4 Q1 4 2 2 M-9 3 L-10 5',accent,1.5);
                break;
            case 'glacier':
                paint('M-9 7 L-11 -2 L-9 -6 L-5 -2 L0 -11 L4 -2 L8 -7 L11 -3 L8 8 L-2 10Z');
                paint('M-8 7 L-9 -5 L-4 -.3 L0 -11 L5 -3 L4 8 L0 9 L0 -8 L-4 1 L-3 7Z',accent,core,1);
                paint('M-11 -2 L-9 -6 L-8 3 M0 -11 L5 -3 L0 -6 M5 -1 L8 -7 L10 -3Z',core,null);
                shape(c,spark,5.5,1.4,4,core);
                pen('M-7 6 L-3 8 L4 7',core,1);
                break;
            case 'dawn':
                pen('M-.4 -11 L0 -8 M-9 -8 L-7 -6 M8 -9 L6 -6 M-11 -1 L-9 -1 M9 -1 L11 -2',color,2.3);
                paint('M-8 3 Q-8 -6 0 -6 Q8 -7 8 4Z');
                paint('M-7 .4 Q-3 -2 2 0 L8 -2 L8 4 H-7Z','#ff9c4f',null);
                pen('M-5 -2 Q-4 -4 -2 -4',core,1.5);
                paint('M-11 3 Q-7 1 -1 3 Q5 1 11 3 Q5 10 0 10 Q-6 9 -11 3Z',accent,edge,1);
                pen('M-10 3 Q-7 1.3 -1 3 Q5 1 11 3 M-4 6 L4 5.6 M0 9 L2 8',core,1.8);
                break;
            case 'runes':
                paint('M-11 -6 L0 -4 L11 -7 L10 7 Q5 6 0 9 Q-4 7 -10 7Z');
                paint('M-10 -8 Q-5 -9 0 -5 Q4 -9 10 -8 L9 4 Q3 3 0 6 Q-4 4 -9 4Z',core,edge,1);
                paint('M0 -4 Q7 -8 9 -6 L8 3 Q4 3 .2 5Z','#ffd6cc',null);
                pen('M-6 -3 L-3 -2 M-6 0 L-3 .8 M4 -3 L7 -4 M4 .4 L7 0',color,1.5);
                paint('M3 1 L6 .5 L6 10 L4 8 L2 10Z',accent,edge,.8);
                shape(c,spark,0,-5,6,accent);
                shape(c,spark,0,-5,3.2,core);
                break;
            case 'dragon':
                // Wind-swept mane, horns and a tooth peeking out below the grin.
                paint('M-5 10 Q-10 10 -11 7 L-8 6 Q-11 5 -11 1 L-8 2 Q-12 -3 -11 -7 Q-6 -3 -1 -5Z','#30bfd3',edge,1.2);
                paint('M-4 -3 Q-7 -6 -6 -11 Q-2 -7 0 -7 L4 -10 L4 -4Z',accent,'#dc843c',1);
                paint('M-8 9 C-5 6 -10 .2 -5 -4 Q2 -10 5 -2 C5 -.8 11 -4 11 1 C11 9 5 6 1 6 L-2 10 Q-6 11 -8 9Z',color,edge,1.2);
                paint('M-5 -2 L-10 -5 Q-10 0 -5 2Z',accent,null);
                paint('M-5 10 Q-3 3 0 3 Q7 5 10 2 Q10 7 2 5 Q1 5 -2 10Z',core,null);
                pen('M2 2 Q5 5 9 2',edge,1);
                paint('M4 3.4 L6.4 3.6 L5 5.5Z','#ffffff',null);
                spot(-.2,-1,2,ink);
                spot(-.9,-1.9,.74,ivory);
                spot(7,-.1,.88,edge);
                spot(-2.8,2.3,1.65,'#ff9980');
                pen('M-3 -3 Q-1 -5 1 -4.5 M-9 3 L-7 5',core,1.2);
                break;
            case 'phoenix':
                // Two flames curl around one another, one hot and one frosty.
                paint('M-2 9 Q5 4 -.5 -3 Q-3 -7 1 -11 C-1 -4 7 -6 7 -.6 L9 -4 Q14 7 3 10Z',accent,'#367fce',1.3);
                paint('M-3 9 C-9 7 -12 2 -8 -4 Q-8 -.6 -6 .2 Q-8 -6 -2 -10 C-5 -3 8 -.3 2 9 Q.4 11 -3 9Z');
                paint('M-5 7 Q-9 4 -6 2 L-4 4 Q-5 0 -2 -4 Q4 4 .6 9Z',gold,null);
                paint('M-2 9 Q-5 6 -2 1 Q1 4 0 9Z',core,null);
                pen('M5.5 7 Q9 4 8 2 M-6 -7 L-8 -10',core,1.1);
                shape(c,spark,6,-6,4.6,core,.2);
                break;
            case 'dream':
                paint('M-7 .8 C-5 -8 11 -9 11 1 C12 10 -6 12 -9 4 L-10 .8 Q-12 -.5 -12 -5 Q-9 -5 -8 -3 Q-8 -6 -4 -6 Q-3 -3 -7 .8Z',color,edge,1.2);
                paint('M-10 .4 Q-5 6 2 4 Q9 4 10 1 Q11 8 2 8 Q-9 10 -10 .4Z','#8b8bf2',null);
                paint('M-6 5 Q2 8 10 2 Q9 7 2 8 Q-4 8 -6 5Z',core,null);
                paint('M1 3 Q0 8 -5.5 6 Q-5 2 0 1','#54aafa',edge,.9);
                pen('M1 -3 Q4 -4 6 -3',core,1.3);
                spot(5,.6,1.65,ink);
                spot(4.6,0,.59,core);
                spot(3,3,1.28,'#ff9ac7');
                pen('M7 2 Q8 3 10 .6',edge,.87);
                shape(c,star,-2,-7,4.4,accent,.22);
                shape(c,spark,-2.1,-7.1,2.4,core);
                spot(5,-8,1,core);
                break;
            case 'castle':
                paint('M-9 8 L-9 -.4 L-6 -4 L-4 -2 L-1 -9 L3 -5 L4 .4 L7 -4 L10 -.7 L9 8Z',core,edge,1.2);
                paint('M-9 8 L-9 1 L-7 1 L-6 8 M2 -3 L4 -1 L5 7 L3 7 M8 0 L10 -.4 L9 8 L7 8Z','#ffd1b9',null);
                paint('M-5 -2 Q-2 -6 -1 -10 Q1 -6 5 -3 Q2 -1 -5 -2Z M-11 1 L-7 -6 L-4 .4Z M4 -.2 L7 -6 L11 .5Z',color,edge,1.1);
                paint('M-1 -8 L-.9 -11.7 Q2 -12 5 -10.6 L1 -8.6Z',accent,null);
                pen('M-7 3 L-7 4 M7 2 L7 3',edge,1.9);
                paint('M-3 8 Q-4 1 0 1 Q3 1 3 8Z',accent,'#d87666',1.2);
                shape(c,spark,0,-4,2.8,core);
                paint('M-11 9 Q-12 6 -8 6 Q-5 3 -3 7 L4 7 Q6 3 9 6 Q13 6 11 9 Q8 11 4 10 Q0 12 -4 10 Q-8 11 -11 9Z','#d8f8ff','#9b87e0',.9);
                pen('M-9 7 Q-6 5 -5 7 M5 7 Q7 4 9 7','#ffffff',1.7);
                break;
        }
        // Lift pigment from the edge as well as the flat fills. Bake once
        // so the speckles turn with the drawing and never shimmer at rest.
        const paper = c.getImageData(0,0,side,side);
        const pixels = paper.data, source = pixels.slice();
        let seed = 7921;
        const rand = () => (seed=(1664525*seed+1013904223)>>>0)/4294967296;
        for (let y=0;y<side;y++) {
            const drag = .44*sin(.33*y)+.28*cos(.77*y);
            for (let x=0;x<side;x++) {
                const p = 4*(y*side+x);
                const scatter = rand()<.06 ? 4.3 : 1.45;
                const u = Math.round(x+drag+scatter*(rand()-.5));
                const v = Math.round(y+scatter*(rand()-.5));
                if (u<0 || u>=side || v<0 || v>=side) continue;
                const q = 4*(v*side+u);
                const tooth = rand();
                const light = (tooth-.51)*44 + (tooth>.95 ? 38 : 0);
                for (let j=0;j<3;j++) pixels[p+j] = source[q+j]+light;
                pixels[p+3] = source[q+3]*(tooth<.06 ? .65 : 1);
            }
        }
        c.putImageData(paper,0,0);
        stamps.set(id,tile);
        return tile;
    }

    // The same hand-sized marks travel down the thread, bloom inside a
    // closed loop and scatter from the cat. One unit is the mark's radius.
    function motif(c, theme, x, y, r, angle, i) {
        const {id,color,edge,core} = theme;
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.scale(r,r);
        if (theme.motion) {
            c.drawImage(stamps.get(id) || paintStamp(theme),-1.29,-1.29,2.58,2.58);
            c.restore();
            return;
        }
        switch (id) {
            case 'bubblegum':
                shape(c,heart,0,.08,1.15,edge);
                shape(c,heart,0,0,1,i%2 ? '#ffb1d3' : color);
                dot(c,-.45,-.34,.15,ivory);
                break;
            case 'bluebell':
                dot(c,0,.77,.21,ivory);
                stroke(c,bell,core,.27);
                shape(c,bell,0,0,1,edge);
                shape(c,bell,-.07,-.05,.76,color);
                dot(c,-.26,-.39,.16,core);
                break;
            case 'mint': {
                const ring = new Path2D();
                ring.arc(0,0,.9,0,TAU);
                dot(c,0,0,.98,'#6effe446');
                stroke(c,ring,edge,.35);
                stroke(c,ring,color,.22);
                dot(c,-.4,-.44,.21,core);
                dot(c,.57,.3,.11,'#cafff2');
                break;
            }
            case 'paws':
                stroke(c,paw,'#9b373e',.29);
                shape(c,paw,0,0,1,'#ffb17d');
                shape(c,paw,0,0,.8,core);
                break;
            case 'cherry':
                stroke(c,petal,'#e05c82',.18);
                shape(c,petal,0,0,1,i%2 ? '#ffabc0' : '#ffdaec');
                shape(c,petal,-.12,.3,.53,color,.16);
                break;
            case 'firefly':
                halo(c,0,0,2.9,'#ceff56ce');
                for (const side of [-1,1]) shape(c,petal,.5*side,-.41,.62,'#e9ffdcbd',.83*side);
                dot(c,0,.18,.66,'#ffbf25');
                dot(c,0,.11,.5,core);
                break;
            case 'ribbon':
                shape(c,curl,.1,.08,1,edge);
                shape(c,curl,0,0,1,i%2 ? '#74e6ff' : color);
                shape(c,spark,-.48,-.58,.42,core);
                break;
            case 'moon':
                stroke(c,fish,core,.19);
                shape(c,fish,0,0,1,'#fc9353');
                shape(c,petal,-.14,-.48,.42,'#fece67',-.74);
                dot(c,.3,-.12,.32,ivory);
                dot(c,.72,-.15,.11,ink);
                break;
            case 'galaxy': {
                const ring = new Path2D();
                ring.ellipse(0,0,1.53,.44,0,0,TAU);
                stroke(c,ring,ivory,.16);
                dot(c,0,0,1,edge);
                dot(c,0,-.08,.89,i%2 ? '#6be5e1' : '#ffaf72');
                const front = new Path2D();
                front.ellipse(0,0,1.53,.44,0,0,Math.PI);
                stroke(c,front,ivory,.2);
                dot(c,-.22,-.52,.15,core);
                break;
            }
            case 'map':
            case 'lives':
                shape(c,star,0,.06,1.13,edge);
                shape(c,star,0,0,1,id==='map' ? gold : rainbow[i%6]);
                shape(c,star,0,-.08,.64,core);
                break;
            case 'aurora':
                chalkStar(c,0,0,1.13,0,i%3);
                break;
            default:
                halo(c,0,0,1.7,'#ffc245ba');
                dot(c,0,0,.7,color);
                dot(c,0,0,.44,core);
        }
        c.restore();
    }

    function ripple(c,x,y,r,color) {
        const ring = new Path2D();
        ring.ellipse(x,y,r,.32*r,0,0,TAU);
        stroke(c,ring,color,1.6);
    }

    function companion(c,theme,x,y,r,angle) {
        const other = themes.get(theme.companion);
        if (other) motif(c,other,x,y,r,angle,0);
        else {
            const mark = theme.companion==='heart' ? heart : star;
            const tile = painting('charm-'+theme.id,g=>{
                shape(g,mark,0,.055,1.05,theme.edge);
                shape(g,mark,0,-.06,1,theme.accent);
                shape(g,mark,-.02,-.08,.77,theme.core+'55');
                dot(g,-.32,-.29,.14,ivory);
            },96);
            washTile(c,tile,x,y,r,r,angle);
        }
    }

    // Paint at distances along the gesture, not points in the event stream.
    // The tip and the bright center of the thread always follow the true line.
    function drawStamps(c,points,theme,t,previewHeight) {
        const {motion,rarity,core,accent} = theme;
        const rich = rarity==='legendary' || rarity==='mythic';
        const step = rich ? 61 : theme.companion ? 53 : 44;
        const tip = points.at(-1);
        sampleLine(points,step,(x,y,dx,dy,i)=>{
            // Leave the beam tip clear, even as a loop closes back on itself.
            if ((x-tip.x)**2+(y-tip.y)**2 < 26**2) return;
            const side = i%2 ? -1 : 1;
            const q = 2.4*i+t*2.3, pulse = sin(q);
            const offset = side*(rich ? 16 : 13);
            let a = x-dy*offset, b = y+dx*offset;
            let r = (rich ? 10.8 : theme.companion ? 9.4 : 8.2)+.6*pulse;
            let angle = .28*pulse;
            switch (motion) {
                case 'garden': {
                    const stem = new Path2D();
                    stem.moveTo(x,y);
                    stem.quadraticCurveTo((x+a)/2+4*dx,(y+b)/2+4*dy,a,b);
                    stroke(c,stem,'#95f690',2.1);
                    angle += Math.atan2(side*dy,-side*dx);
                    break;
                }
                case 'float':
                    a += 2*cos(q);
                    b += 3*pulse;
                    break;
                case 'roll':
                    angle = t*1.12*side+i;
                    break;
                case 'fall':
                    b += 4*pulse;
                    a += 4*sin(q*.7);
                    angle = theme.id==='rain' || theme.id==='storm' ? .25 : .62*cos(q);
                    break;
                case 'glide':
                    angle = Math.atan2(dy,dx)+.2*pulse;
                    a += 5*dx*pulse;
                    b += 5*dy*pulse;
                    break;
                case 'skip':
                    a -= side*dy*3*pulse*pulse;
                    b += side*dx*3*pulse*pulse;
                    angle = .46*cos(2*q);
                    break;
                case 'tide':
                    b += 3*pulse;
                    break;
            }
            // Keep the whole illustration on the short collection swatch.
            if (previewHeight) b = clamp(b,1.21*r,previewHeight-1.21*r);
            if (motion==='tide') ripple(c,a,b+r*.47,r,core+'b0');
            if (rich) halo(c,a,b,19,accent+'c0');
            motif(c,theme,a,b,r,angle,i);
            const u = x+dx*15+dy*offset*.79, v = y+dy*15-dx*offset*.79;
            if (theme.companion && (u-tip.x)**2+(v-tip.y)**2 > 22**2) companion(c,theme,u,v,r*.7,-.4*cos(q));
            else dot(c,u,v,2.3+.75*cos(q),core);
            if (rich) shape(c,spark,x+dx*23-dy*offset,y+dy*23+dx*offset,4+1.4*pulse,core);
        },22);
    }

    function drawMotifs(c,points,theme,t) {
        const {id,core,color} = theme;
        const step = id==='map' ? 32 : id==='paws' ? 49 : id==='moon' ? 71 : 38;
        let previous;
        sampleLine(points,step,(x,y,dx,dy,i)=>{
            const q = i*2.32, side = i%2 ? 1 : -1;
            const a = x - dy*side*11, b = y + dx*side*11;
            const angle = Math.atan2(dy,dx);
            if (id==='mint') {
                const k = (t*.83+i*.38+.47)%1;
                const rise = 10*k;
                if (k<.86) motif(c,theme,a,b-rise,4.4+k*3.5,0,i);
                else for (let j=0;j<5;j++) {
                    const d = 7+(k-.86)*19;
                    dot(c,a+cos(1.257*j)*d,b-rise+sin(1.257*j)*d,1.3,core);
                }
                dot(c,x+5*dy,y-5*dx,2.3,color);
            } else if (id==='aurora') {
                chalkStar(c,a,b,6.1+1.6*sin(q+t*4),.07*sin(q),i%3);
                chalkStar(c,x+dy*side*11,y-dx*side*11,2.7+.7*cos(q+4*t),.19,i%2);
            } else if (id==='paws') {
                for (const s of [-1,1]) motif(c,theme,x+s*(dx*7-dy*10),y+s*(dy*7+dx*10),7,angle+1.57+s*.18,i);
            } else if (id==='cherry') {
                motif(c,theme,a+3*sin(t*2+q),b+4*sin(t*3+q),7.5,q+t*2,i);
                motif(c,theme,x+dy*side*7,y-dx*side*7,4.8,-q-t,i+1);
            } else if (id==='firefly') {
                motif(c,theme,a+2*cos(q+t*3),b+3*sin(q+t*2),5+1.75*cos(t*4+q),.32*sin(q+t),i);
                dot(c,x+dy*side*7,y-dx*side*7,1.7,gold);
            } else if (id==='moon') {
                const k = (t*.78+i*.48+.44)%1;
                ripple(c,x,y,9+5*k,'#aff1ffbe');
                ripple(c,x,y,5+3*k,core);
                if (k<.87) {
                    const h = sin(Math.PI*k/.87);
                    motif(c,theme,x+13*(k-.44),y-15*h,8.4*h**.3,(k-.44)*2.6,i);
                }
            } else if (id==='map') {
                const p = {x:a,y:b};
                // Fine angular threads link alternating stars to the ink.
                const link = new Path2D();
                link.moveTo(x,y);
                link.lineTo(a,b);
                if (previous) link.lineTo(previous.x,previous.y);
                stroke(c,link,'#fffacaac',1.3);
                previous = p;
                motif(c,theme,a,b,5.9+sin(q+t*4),.3*sin(q),i);
                dot(c,x,y,2.8,core);
            } else {
                if (id==='galaxy') {
                    if (i%3===0) motif(c,theme,a,b,7.7,-.4+.14*sin(t+q),i);
                    for (let j=0;j<7;j++) {
                        const p = q+j*18.31;
                        dot(c,x+14*cos(p),y+11*sin(p*4),1.12+.48*cos(p+t*3),j%2 ? '#ffcb81' : core);
                    }
                }
                if (id!=='galaxy' || i%3) shape(c,spark,a,b,4.8+1.5*sin(q+t*5),core,.3*sin(q));
                dot(c,x+dy*side*10,y-dx*side*10,1.85,i%2 ? color : core);
            }
        },23);
    }

    // Bake the loose pigment around the points just once. Little stars in
    // the sky, on the thread and in a burst share the same paper grain.
    const glints = [];
    function chalkStar(c,x,y,size,angle,variant=0) {
        let tile = glints[variant];
        if (!tile) {
            tile = glints[variant] = document.createElement('canvas');
            tile.width = tile.height = 96;
            const g = tile.getContext('2d',{willReadFrequently:true});
            const tint = ['#ffd16d','#62ffcd','#dda2ff','#91ffd6'][variant];
            const form = variant===3 ? star : new Path2D('M-1 -24 Q3 -4 18 -2 Q3 2 1 24 Q-3 5 -19 1 Q-2 -2 -1 -24');
            g.translate(48,48);
            halo(g,0,0,47,tint+'ae');
            const scale = variant===3 ? 21 : 1;
            shape(g,form,0,0,scale,tint);
            shape(g,form,-.5,-1,scale*.8,variant===1 ? '#edffce' : '#fff7dd');
            const pixels = g.getImageData(0,0,96,96);
            const ink = pixels.data, source = ink.slice();
            let seed = 391;
            for (let j=0;j<ink.length;j+=4) {
                seed = (1664525*seed+1013904223) >>> 0;
                const n = ((seed>>7)&3)-1, m = ((seed>>15)&3)-1;
                const p = j+(96*n+m)*(seed%5 ? 4 : 8);
                for (let channel=0;channel<3;channel++) {
                    ink[j+channel] = source[p+channel] + ((seed>>>24)-120)*.22;
                }
                ink[j+3] = source[p+3];
            }
            g.putImageData(pixels,0,0);
        }
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.drawImage(tile,-2*size,-2*size,4*size,4*size);
        c.restore();
    }

    // A curtain of pastel dabs. Each filament is bright at its lower fold,
    // then feathers into cobalt. Cache the pigment, not a frame sequence.
    let auroraCurtain;
    function paintCurtain() {
        const tile = document.createElement('canvas');
        const w = tile.width = 704, h = tile.height = 264;
        const g = tile.getContext('2d');
        const sheet = g.createImageData(w,h);
        const ink = sheet.data;
        let seed = 771;
        const rand = () => (seed=(1664525*seed+1013904223)>>>0)/4294967296;
        for (let x=0; x<w; x++) {
            const u = x/w;
            const lilac = .5+.5*cos(11.2*u-.64);
            const foot = 182+36*cos(11.6*u+1.42)+14*sin(22*u)+5*cos(40*u);
            const ray = .64+.14*cos(x*.25+1.2*sin(x*.071))+.09*sin(x*.57)+.17*rand();
            const height = ray*(123+21*sin(55*u)+18*cos(97*u)+39*rand());
            const fade = clamp(min(u,1-u)*11);
            for (let y=0;y<h;y++) {
                const d = foot-y+(rand()-.5)*7;
                const tail = clamp(d/height);
                const light = d>0 ? (1-tail)*(1-.64*tail) : clamp(1+d/36)**2;
                if (!light) continue;
                const tooth = rand();
                const warm = clamp(1-Math.abs(d-5)/24)*ray;
                const p = (y*w+x)*4;
                ink[p] = 49+157*lilac+65*warm+40*tooth;
                ink[p+1] = 238-110*lilac-80*tail+74*warm+29*tooth;
                ink[p+2] = 173+76*lilac+44*tail+35*tooth;
                ink[p+3] = 255*light*fade*ray*(.45+1.08*tooth);
            }
        }
        g.putImageData(sheet,0,0);
        return tile;
    }

    function auroraWash(c,r,k) {
        auroraCurtain ||= paintCurtain();
        c.save();
        c.scale(r,r);
        for (const side of [-1,1]) {
            c.save();
            const phase = k*3.8+side;
            c.globalAlpha *= .92+.08*sin(phase);
            c.transform(side,-.16*side+.06*sin(phase),-.14+.045*cos(phase),1,
                .065*sin(phase),side*.38-.055*k);
            c.drawImage(auroraCurtain,-1.47,-.97,2.94,1.45);
            c.restore();
        }
        for (let i=0;i<36;i++) {
            const a = i*2.4, d = Math.sqrt((i+.5)/36);
            const size = (i%4 ? .016 : .044)*(.93+.28*cos(i*2.1+7*k));
            chalkStar(c,d*cos(a),d*sin(a),size,.1*sin(i),i%3);
        }
        c.restore();
    }

    // Trace parallel strands along local normals. The central thread is
    // painted last on the exact input path even at a very sharp turn.
    function drawBands(c,points,theme,time) {
        const {id,accent,color,core,rarity} = theme;
        const colors = theme.motion ? (rarity==='mythic' ? [color,accent,core] : [color,accent]) :
            id==='lives' ? rainbow : id==='aurora' ?
            ['#7effc9bd','#47e8ecdb','#ae9affd4','#e8b1ffca'] : ['#61deff','#ff739c'];
        const bands = colors.map(()=>new Path2D());
        sampleLine(points,6,(x,y,dx,dy,n,d)=>{
            for (let i=0;i<bands.length;i++) {
                const s = theme.motion ? (rarity==='mythic' ? 9 : 6)*sin(d*.067-time*3+TAU*i/bands.length) :
                    id==='lives' ? (i-2.5)*2.12 :
                    id==='aurora' ? (i-1.5)*3.1 + 3.5*sin(d*.041 + i*1.2 - time*2.1) :
                    (i ? 7 : -7)*sin(d*.082-time*2.75);
                const px = x-dy*s, py = y+dx*s;
                if (n) bands[i].lineTo(px,py);
                else bands[i].moveTo(px,py);
            }
        });
        for (let i=0;i<bands.length;i++) {
            if (theme.motion) {
                const w = i===2 ? 2.8 : 3.8;
                stroke(c,bands[i],colors[i]+'d9',w*.71);
                stroke(c,bands[i],crayon(theme,colors[i],true),w+.92);
                continue;
            }
            if (id==='ribbon') stroke(c,bands[i],'#301c7655',5.7);
            stroke(c,bands[i],colors[i],id==='lives' ? 2.8 : id==='aurora' ? 4.8 : 3.8);
        }
    }

    // Cache a crayon dab with a bright tip, waxy sides and broken edges.
    // It can also be pressed on its own for the starting mark or pointer.
    const crayons = new Map();
    function crayon(theme,tint,band=false) {
        const key = theme.id+tint+(band ? 'strand' : '');
        if (crayons.has(key)) return crayons.get(key);
        const dab = document.createElement('canvas');
        const n = dab.width = dab.height = 48;
        const ctx = dab.getContext('2d'), paper = ctx.createImageData(n,n);
        const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
        const colors = [theme.core,tint,theme.edge].map(rgb);
        let seed = 8732;
        const random = () => (seed=(1664525*seed+1013904223)>>>0)/4294967296;
        for (let y=0;y<n;y++) {
            const drag = (random()-.5)*.09;
            for (let x=0;x<n;x++) {
                const p = 4*(x+y*n), tooth=random();
                const d = band ? .2+.48*random() : Math.hypot(x-24,y-24)/24+drag+(random()-.5)*.21;
                const pigment = colors[d<.23 ? 0 : d<.6 ? 1 : 2];
                const light = (tooth-.6)*68 + (tooth>.93 ? 63 : 0);
                for (let j=0;j<3;j++) paper.data[p+j]=pigment[j]+light;
                paper.data[p+3] = 255*clamp((.78-d)*4)*(tooth<.1 ? .32 : .98);
            }
        }
        ctx.putImageData(paper,0,0);
        const paint = band ? ctx.createPattern(dab,'repeat') : dab;
        if (band) paint.setTransform(new DOMMatrix().scale(.53));
        crayons.set(key,paint);
        return paint;
    }

    function drawCrayon(c,points,path,theme,time,hot,previewHeight) {
        const {color,core,edge,accent,rarity} = theme;
        const tip = crayon(theme,color);
        const second = rarity==='epic' && crayon(theme,accent);
        // A continuous underdrawing and final glint on the exact path keep
        // a thin swipe readable, even between widely spaced touch samples.
        stroke(c,path,'#14295554',10);
        if (hot) stroke(c,path,color+'56',15);
        stroke(c,path,edge,7.2);
        stroke(c,path,color,5.8);
        sampleLine(points,4.1,(x,y,dx,dy,i,d)=>{
            const r = 6.98+.63*sin(d*.13)+.46*cos(i*2.79);
            const mark = second && sin(d*.19-time*4.5+.43*sin(d*.07))>.24 ? second : tip;
            c.drawImage(mark,x-r,y-r,r*2,r*2);
        });
        if (rarity==='legendary' || rarity==='mythic') drawBands(c,points,theme,time);
        stroke(c,path,core+'cf',1.65);
        drawStamps(c,points,theme,time,previewHeight);
        const {x,y} = points[0];
        c.drawImage(tip,x-10,y-10,20,20);
        dot(c,x,y,3.2,core);
    }

    function drawTrail(c, points, theme, time, grain, hot, previewHeight=0) {
        if (points.length < 2) return;
        const {id,color,edge,core} = theme;
        const path = linePath(points);
        if (theme.motion) return drawCrayon(c,points,path,theme,time,hot,previewHeight);
        const width = id==='honey' ? 5.7 : id==='galaxy' ? 10 : 8;
        stroke(c,path,'#14295556',width+2);
        stroke(c,path,color + (hot ? '64' : '38'),width+7);
        stroke(c,path,edge,width);
        stroke(c,path,color,width-1.7);
        if (grain && id!=='aurora') stroke(c,path,grain,width+1);
        if (id==='bubblegum') {
            c.save();
            c.lineCap = 'butt';
            c.setLineDash([5,9]);
            c.lineDashOffset = time*9;
            stroke(c,path,core,6.2);
            c.restore();
        }
        if (id==='ribbon' || id==='aurora' || id==='lives') drawBands(c,points,theme,time);
        if (grain && id==='aurora') stroke(c,path,grain,width+5);
        stroke(c,path,core,id==='lives' ? 1.6 : id==='bluebell' ? 3.8 : 2.5);
        if (id==='honey') softTail(c,points,color);
        else if (id!=='bubblegum' && id!=='bluebell') drawMotifs(c,points,theme,time);
        const start = points[0];
        dot(c,start.x,start.y,id==='honey' ? 6 : 7.5,color);
        dot(c,start.x,start.y,4.5,ink);
        dot(c,start.x,start.y,2.4,core);
    }

    // Freeze the whole painted stroke once, in the original direction.
    // Cutting it into two freshly painted paths would flip the rainbow,
    // move all the paw prints and put a new start bead at the break.
    function freezeInk(c,cut,grain,reduced) {
        const scale = min(2,c.getTransform().a);
        let l=Infinity, r=-Infinity, t=Infinity, base=-Infinity;
        for (const {x,y} of cut.trail) {
            l=min(l,x); r=max(r,x); t=min(t,y); base=max(base,y);
        }
        const left = max(0,Math.floor(l-32)), top = max(0,Math.floor(t-32));
        const canvas = document.createElement('canvas');
        canvas.width = max(1,min(c.canvas.width,Math.ceil(scale*(r+32-left))));
        canvas.height = max(1,min(c.canvas.height,Math.ceil(scale*(base+32-top))));
        const ctx = canvas.getContext('2d');
        ctx.scale(scale,scale);
        ctx.translate(-left,-top);
        ctx.lineJoin = ctx.lineCap = 'round';
        drawTrail(ctx,cut.trail,cut.theme,reduced ? 0 : cut.time,grain,cut.hot);
        return {canvas,left,top,w:canvas.width/scale,h:canvas.height/scale};
    }

    function drawSnap(c,cut,reduced,grain) {
        const {x,y,trail,theme,segment} = cut;
        const {color,core} = theme;
        const size = clamp((cut.cat?.size || 48)/48,.75,1.2);
        const age = cut.age/.48, k = reduced ? .43 : age;
        const recoil = 1-(1-k)**4;
        const gap = size*(6+32*recoil);
        const fade = clamp((1-age)*2.3)*(reduced ? .68 : 1);
        c.save();
        if (trail.length>1) {
            const {canvas,left,top,w,h} = cut.ink ||= freezeInk(c,cut,grain,reduced);
            c.save();
            c.beginPath();
            c.rect(left,top,w,h);
            c.moveTo(x+gap,y);
            c.arc(x,y,gap,0,TAU);
            c.clip('evenodd');
            c.globalAlpha = fade*(1-.72*k);
            c.drawImage(canvas,left,top,w,h);
            c.restore();
            // Follow the actual curves as both loose ends spring back.
            // A stroke cut at its tip has only one retreating end.
            c.globalAlpha = fade;
            for (const dir of [-1,1]) {
                let a = cut;
                for (let i=dir<0 ? segment-1 : segment; i>=0 && i<trail.length; i+=dir) {
                    const b = trail[i];
                    if (Math.hypot(b.x-x,b.y-y) < gap) { a=b; continue; }
                    const dx=b.x-a.x, dy=b.y-a.y, len=dx*dx+dy*dy;
                    const along = (x-a.x)*dx+(y-a.y)*dy;
                    const rest = gap*gap-(x-a.x)**2-(y-a.y)**2;
                    const u = (along+Math.sqrt(max(0,along*along+len*rest)))/len;
                    const px=a.x+u*dx, py=a.y+u*dy;
                    halo(c,px,py,17*size,color+'ed');
                    dot(c,px,py,5*size,color);
                    dot(c,px,py,3.2*size,core);
                    break;
                }
            }
        }
        // The tip breaks into little flecks of its own ink.
        c.translate(x,y);
        c.scale(size,size);
        c.globalAlpha = fade;
        const pulse = max(0,1-4*k);
        if (pulse) {
            halo(c,0,0,31*pulse,color+'ba');
            dot(c,0,0,6*pulse,core);
        }
        const next = trail[segment] || cut, prev = trail[segment-1] || cut;
        c.rotate(Math.atan2(next.y-prev.y,next.x-prev.x));
        // At a tip hit, let the flecks follow the receding tip away from
        // the cat's face. A cut in the middle opens in both directions.
        if (segment === trail.length-1 && x === next.x && y === next.y) c.translate(-16*recoil,0);
        for (let i=0;i<(reduced ? 2 : 6);i++) {
            const side = i%2 ? -1 : 1;
            const px = (i<2 ? 6*side : 18*sin(2*i))*recoil;
            const py = side*(i<2 ? 26 : 17+14*cos(i*4))*recoil;
            if (i<2) motif(c,theme,px,py,6.7*(1-k*k),side*(.32+k),i);
            else dot(c,px,py,(2.3-.16*i)*(1-k*k),i%2 ? core : color);
        }
        c.restore();
    }

    function drawPointer(c, {x,y}, time, theme, preview=false) {
        // The light breathes. Its bright centre stays on the actual input.
        if (theme.id==='aurora') {
            halo(c,x,y,preview ? 23 : 35,'#60ffcdac');
            chalkStar(c,x,y,17.3+.6*sin(4*time),.14*sin(3*time)-.1,3);
            chalkStar(c,x+14,y-12,4.3+sin(5*time),.12,0);
            chalkStar(c,x-14,y+10,3.8+cos(5*time),-.16,2);
        } else if (theme.motion) {
            const r = (theme.companion ? theme.rarity==='rare' ? 13 : 15 : 10)+.46*sin(5*time);
            halo(c,x,y,r*(preview ? 1.9 : 2.5),(theme.companion ? theme.accent : theme.color)+'d5');
            if (theme.companion) {
                halo(c,x,y,1.48*r,theme.core);
                motif(c,theme,x,y,r,.18*sin(time*4),0);
            } else {
                const w = r*1.52;
                c.drawImage(crayon(theme,theme.color),x-w,y-w,2*w,2*w);
                dot(c,x,y,r*.63,theme.core);
            }
            if (theme.rarity==='mythic') {
                for (let i=0;i<3;i++) {
                    const a = time*1.92+TAU*i/3;
                    shape(c,spark,x+18*cos(a),y+18*sin(a),4.4,theme.core,a);
                }
            }
        } else if (theme.stars < 85) {
            const r = 9.8 + .42*sin(5*time);
            halo(c,x,y,r*(preview ? 2.3 : 2.7),theme.color+'e6');
            dot(c,x,y,r+1,theme.edge);
            dot(c,x,y,r,theme.color);
            dot(c,x,y,r*.76,theme.core);
        } else {
            comet(c,x,y,14.6+.55*sin(5.4*time),.13*sin(3.6*time)-.08,theme,preview ? 1.54 : 2.7);
            shape(c,spark,x+14,y-12,3.9+1.6*sin(5*time),theme.core,.13);
            shape(c,spark,x-15,y+8,3.1+1.3*cos(5*time),theme.color,-.18);
        }
    }

    // As the caught cat lifts, a constellation of its face is left in the
    // ink. The threads disappear before the individual points go dark.
    const constellation = [
        [-.72,-.61],[-.24,-.37],[.24,-.37],[.72,-.61],[.67,.2],[.4,.54],
        [0,.65],[-.4,.54],[-.67,.2],[-.28,.04],[.28,.04],[0,.22],
    ];
    // Small, cached paintings give a wake and its flecks the same grain as
    // the stamps. Stretch only the field, keeping the swimmers in proportion.
    function washTile(c,tile,x,y,w,h,angle=0) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.drawImage(tile,-w*1.25,-h*1.25,w*2.5,h*2.5);
        c.restore();
    }

    function wake(g,rand) {
        for (let j=0;j<3;j++) {
            for (const side of [0,Math.PI]) {
                const arc = new Path2D();
                const x = .55+.2*j;
                arc.ellipse(0,0,x,x*.38,.05,side+.31*j,side+2.4-rand()*.47);
                stroke(g,arc,j===1 ? '#a8ffffd7' : '#fff5eac4',.07-.014*j);
            }
        }
        for (let i=0;i<19;i++) {
            const a = i*2.4;
            dot(g,cos(a),.45*sin(a),.011+.021*rand(),ivory);
        }
    }

    function starMap(c,r,t) {
        const size = clamp(r*.07,3.6,7.6);
        const thread = new Path2D();
        for (const i of [0,1,2,3,4,5,6,7,8,0]) {
            const [x,y] = constellation[i];
            thread.lineTo(x*r,y*r);
        }
        c.save();
        c.globalAlpha *= clamp((.82-t)*2.4);
        stroke(c,thread,'#c2bbff',3);
        stroke(c,thread,ivory,1.25);
        c.restore();
        constellation.forEach(([x,y],i)=>{
            const s = size*(1+.31*sin(t*16+2.42*i));
            if (i===11) shape(c,heart,0,y*r,size,ivory);
            else chalkStar(c,x*r,y*r,s*1.44,.11,i<9 ? 0 : 2);
        });
    }

    // A dry, tapered brush that uncoils from the centre. The last dab sits
    // exactly under the head, so the two creatures can turn as a single mark.
    function paintTail(g,rand,dragon,cool) {
        const dark = dragon ? '#069f9c' : cool ? '#497fea' : '#ee4765';
        const light = dragon ? '#58ffd1' : cool ? '#73faff' : '#ffb744';
        for (let i=0;i<=120;i++) {
            const t = i/120;
            const a = (t-1)*(dragon ? 4.98 : 2.7);
            const d = dragon ? .67+.053*sin(6*a) : .18+.46*t;
            const h = .01+.128*t;
            dot(g,d*cos(a),d*sin(a),h,dark);
            dot(g,(d-.19*h)*cos(a),(d-.19*h)*sin(a),h*.89,light);
            dot(g,(d-.54*h)*cos(a),(d-.54*h)*sin(a),h*.39,'#fffad0');
            for (let n=0;n<6;n++) {
                const q = d+h*(rand()-.5)*3.8;
                dot(g,q*cos(a),q*sin(a),rand()*.022,n%3 ? light : ivory);
            }
            if (dragon && i%7===0) {
                shape(g,star,(d+h)*cos(a),(d+h)*sin(a),h*.79,gold,a);
            }
        }
    }

    function mythicWash(c,theme,r,k) {
        const {id} = theme;
        if (id==='dragon' || id==='phoenix') {
            const dragon = id==='dragon';
            for (let i=0;i<(dragon ? 1 : 2);i++) {
                const a = k*(dragon ? 3.8 : 4.5)+i*Math.PI;
                const body = painting(id+i,(g,rand)=>paintTail(g,rand,dragon,i));
                washTile(c,body,0,0,r,r,a);
                const x = r*(dragon ? .67 : .64)*cos(a), y = r*(dragon ? .67 : .64)*sin(a);
                if (i) companion(c,theme,x,y,r*.21,a);
                else motif(c,theme,x,y,r*.255,a+(dragon ? 1.57 : 3.14),0);
            }
        } else if (id==='dream') {
            const surf = painting('surf',(g,rand)=>{
                for (let i=0;i<4;i++) {
                    const wave = new Path2D();
                    for (let j=-42;j<=42;j++) {
                        const x = j/34;
                        const y = i*.127+.09*sin(6*x+1.8*i);
                        wave.lineTo(x,y);
                        if (rand()<.48) dot(g,x,y-.19*rand(),.028*rand(),ivory);
                    }
                    stroke(g,wave,['#bb8aff','#9274ee','#4aa9e8','#75fbff'][i],.18);
                    stroke(g,wave,'#fff0ddba',.024);
                }
            });
            washTile(c,surf,(.5-k)*.32*r,.32*r,r,r);
            motif(c,theme,(k-.5)*r,r*(.14-.55*sin(k*Math.PI)),r*.44,-.65*cos(k*Math.PI),0);
        } else {
            washTile(c,painting('sky-arch',paintRainbow),0,0,r*.92,r);
            const y = -.13*r*sin(4*k);
            motif(c,theme,0,y,r*.48,0,0);
            for (let j=-1;j<=1;j++) companion(c,theme,r*j*.37,y+r*.38,r*.27,.14*j);
        }
        for (let i=0;i<10;i++) {
            const a = TAU*i/10+.17;
            chalkStar(c,.83*r*cos(a),.83*r*sin(a),r*(.062+.04*sin(i+10*k)),.1,i%3);
        }
    }

    function legendWash(c,theme,r,k,w,h) {
        const {id,color,core,accent} = theme;
        if (id==='eclipse') {
            const corona = painting(id,(g,rand)=>{
                dot(g,0,0,1.2,'#36206fb3');
                halo(g,0,0,.98,'#ff8630');
                for (let i=0;i<85;i++) {
                    const a = 2.4*i;
                    const d = .54+rand()*.4;
                    const ray = new Path2D();
                    ray.moveTo(.3*cos(a),.3*sin(a));
                    ray.quadraticCurveTo(.53*cos(a+.12),.53*sin(a+.12),d*cos(a),d*sin(a));
                    stroke(g,ray,i%3 ? '#ffbf448d' : '#fff099e7',rand()*.044+.008);
                }
                dot(g,0,0,.46,core);
                dot(g,.022,-.018,.43,'#250d64');
            });
            washTile(c,corona,0,0,r,r,k*.67);
            const a = 2.63+1.3*k;
            chalkStar(c,.44*r*cos(a),.44*r*sin(a),.23*r,.15,0);
        } else if (id==='dawn') {
            const lake = painting(id,(g,rand)=>{
                halo(g,0,-.18,1.32,'#ff8b48');
                for (let i=0;i<240;i++) {
                    const y=rand()*.84, x=(rand()-.5)*2;
                    const l=(1-y)*.76;
                    g.fillStyle = Math.abs(x)<l*.4 && i%2 ? core : i%3 ? accent+'ac' : color;
                    g.fillRect(x-.15,y,.017+rand()*.31,.008+.03*rand());
                }
            });
            washTile(c,lake,0,.12*h,w,h);
            motif(c,theme,0,-.17*h-.16*h*k,.51*r,0,0);
            for (let i=0;i<4;i++) {
                const side = i%2 ? -1 : 1;
                companion(c,theme,side*(.49+.14*sin(i+k*4))*w,(-.19+.33*cos(i+k*3))*h,.116*r,side*.21);
            }
        } else if (id==='runes') {
            motif(c,theme,0,.52*h-.07*h*sin(6*k),.33*r,0,0);
            for (let i=0;i<21;i++) {
                const p = (i/21+k*.61)%1;
                const x = w*(.17+.49*p)*sin(p*7+i%2*Math.PI);
                chalkStar(c,x,(.37-1.06*p)*h,r*(.03+.09*sin(p*Math.PI)),p,i%3);
            }
        } else if (id==='koi') {
            for (let i=0;i<3;i++) {
                const a = i*TAU/3 + 2.84*k;
                const d = .61+.057*sin(a*4);
                const x = w*d*cos(a), y = h*d*sin(a);
                const angle = Math.atan2(h*cos(a),-w*sin(a));
                const q = a-.45;
                washTile(c,painting('wake',wake,176),w*d*cos(q),h*d*sin(q),r*.29,r*.29,angle);
                motif(c,theme,x,y,r*.238,angle+.22*sin(k*18+i),i);
                companion(c,theme,w*.76*cos(q-.5),h*.76*sin(q-.5),r*.093,.12);
            }
        } else if (id==='neon') {
            for (let i=0;i<7;i++) {
                const x = w*((i%2 ? -.17 : .17)+.37*sin(i*.61-2.54));
                const y = h*(.71-.218*i-.16*k);
                const scale = 1+.14*sin(k*12-i);
                halo(c,x,y,.28*r*scale,(i%2 ? color : accent)+'9b');
                motif(c,theme,x,y,.115*r*scale,.26*cos(i*.61-2.54),i);
            }
        } else if (id==='glacier') {
            for (let i=-3;i<=3;i++) {
                const s = .14+.21*cos(i*1.98)**2;
                const y = .69-.035*i*i;
                motif(c,theme,w*i*.238,h*(y-s*.23+.1*cos(i*2+k*5)),r*s,.19*i,i);
            }
            for (let i=0;i<13;i++) {
                const a = 2.4*i, d = .8*Math.sqrt((i+1)/13);
                companion(c,theme,w*d*cos(a),h*(d*sin(a)-.22+.33*k),r*(.059+.034*cos(i)),a+k);
            }
        } else if (id==='crown') {
            for (let i=-3;i<=3;i++) {
                const d = .49+.065*sin(7*k);
                companion(c,theme,i*.24*w,h*(d-i*i*.065),r*(.135-.012*Math.abs(i)),i*.19);
            }
            motif(c,theme,0,-.28*h,.4*r,.12*sin(6*k),0);
        } else return false; // Moon Garden shares the flower wreath.
        if (id!=='runes') for (let i=0;i<9;i++) {
            const a = TAU*(i+.38)/9;
            chalkStar(c,w*.81*cos(a),h*.81*sin(a),r*(.056+.035*sin(i*4+11*k)),.07,i%3);
        }
        return true;
    }

    function gardenWash(g,rand) {
        const vine = new Path2D();
        for (let i=0;i<=96;i++) {
            const a = TAU*i/96;
            const d = .69+.047*sin(6*a);
            vine.lineTo(d*cos(a),d*sin(a));
        }
        stroke(g,vine,'#80e9acba',.04);
        stroke(g,vine,'#ffeb9196',.012);
        for (let i=0;i<25;i++) {
            const a = i*2.4, d = .69+.047*sin(6*a);
            g.save();
            g.translate(d*cos(a),d*sin(a));
            g.rotate(a+(i%2 ? .66 : 2.38));
            const s = .7+rand()*.68;
            g.scale(s,s);
            g.fillStyle = i%3 ? '#87f899' : '#fff399';
            g.fill(new Path2D('M0 0 Q.025 -.067 .115 .002 Q.04 .064 0 0'));
            g.restore();
        }
    }

    function stampWash(c,theme,r,size,k,{aspect=1}) {
        const {motion,rarity,id,core,color} = theme;
        const w = r*aspect, h = r/aspect;
        const short = Math.min(w,h);
        const scale = Math.sqrt(r*short);
        if (rarity==='mythic') return mythicWash(c,theme,scale,k);
        const rich = rarity==='legendary';
        if (rich && legendWash(c,theme,scale,k,w,h)) return;
        const epic = rarity==='epic', simple = rarity==='common';
        const s = clamp(size+(.1*scale-size)*.46,5,17)*(rich ? 1.98 : epic ? 1.63 : simple ? 1.27 : 1.43);
        if (motion==='garden') {
            washTile(c,painting('vine',gardenWash,256),0,0,w,h);
            for (let i=0;i<6;i++) {
                const a = i*TAU/6+.13;
                const u = a+.51+.15*sin(i+6*k);
                motif(c,theme,w*.71*cos(a),h*.71*sin(a),s*(1+.14*sin(7*k+i)),.24*sin(a+3*k),i);
                if (theme.companion) companion(c,theme,w*.59*cos(u),h*.59*sin(u),s*.71,.29*sin(a+4*k));
            }
            return;
        }
        // A staggered patch of water, with a broken ripple under each boat
        // or fin. Keep these upright wherever the loop starts.
        if (motion==='tide') {
            const pool = painting('wake',wake,176);
            for (let i=0;i<5;i++) {
                const a = i*TAU/5-.38;
                const x = w*(.61*cos(a)+.18*(k-.49));
                const y = h*(.58*sin(a)+.037*sin(9*k+i*4));
                const u = s*(1.05+.25*sin(i*2));
                const d = u*(1.49+.37*sin(k*7+i));
                washTile(c,pool,x-u*.31,y+.56*u,d,d);
                motif(c,theme,x,y,u,.15*sin(7*k+i),i);
                if (theme.companion) companion(c,theme,w*.71*cos(a+.58),h*.71*sin(a+.58),s*.54,-.23);
            }
            return;
        }
        const roll = motion==='roll', fly = motion==='glide', hop = motion==='skip';
        const drift = motion==='float' || motion==='fall';
        const count = drift ? 9 : simple ? 7 : 5;
        for (let i=0;i<count;i++) {
            const q = 2.4*i;
            const a = i*TAU/count+(fly ? 1.63 : roll ? .86 : .24)*k+.13*sin(q);
            let x, y, tilt;
            const pulse = sin(i*2.4+6*k);
            const u = s*(1+.19*sin(q+5*k))*(id==='dragonfly' ? 1.42 : 1);
            if (drift) {
                // A puff of scattered rising balloons or a gust of snowfall.
                const d = .76*Math.sqrt((i+.8)/count);
                x = d*cos(q)+.091*sin(i+4*k);
                y = d*sin(q)+(motion==='fall' ? 1 : -1)*(.57*k-.22);
                tilt = .33*pulse;
                if (epic) halo(c,w*x,h*y,2.14*u,color+'ad');
            } else {
                const d = .63+.086*sin(q+5*k);
                x = d*cos(a);
                y = d*sin(a);
                tilt = roll ? a+4*k : .33*pulse;
                if (hop) {
                    y -= .19*Math.abs(pulse)-.068;
                    if (id==='sherbet') {
                        // Tiny pink and cream bubbles rise off the floats.
                        for (let n=0;n<4;n++) {
                            const fizz = (n*.27+k*1.22+.41*i)%1;
                            dot(c,w*x+u*.69*cos(i+4*n),h*y-u*(.77+fizz),u*.13*(1-fizz),n%2 ? core : color);
                        }
                    }
                }
                if (fly) {
                    const bearing = Math.atan2(h*cos(a),-w*sin(a));
                    if (id==='rocket' || id==='plane') tilt = bearing+.82;
                    if (id==='dragonfly' || id==='crayon') tilt = bearing;
                    for (let j=1;j<=5;j++) {
                        const b = a-.107*j;
                        const m = d-(5-j)*.02*sin(q+j);
                        dot(c,m*w*cos(b),m*h*sin(b),u*(.16-.019*j),j%2 ? color : core);
                    }
                }
            }
            motif(c,theme,w*x,h*y,u,tilt,i);
            if (theme.companion && (!drift || i%2)) {
                const b = a+.58;
                const d = .6+.14*cos(q+k*4);
                companion(c,theme,d*w*cos(b),d*h*sin(b),s*(.66+.13*pulse),-.34*pulse);
            }
        }
    }

    // A few larger paintings move as a whole in the ink. Dapple each once
    // so the chalk grain moves with the paint, even on a very small loop.
    const washes = new Map();
    function painting(id, draw, side=384) {
        if (washes.has(id)) return washes.get(id);
        const tile = document.createElement('canvas');
        tile.width = tile.height = side;
        const g = tile.getContext('2d',{willReadFrequently:true});
        g.translate(side/2,side/2);
        g.scale(side/2.5,side/2.5);
        g.lineCap = g.lineJoin = 'round';
        let seed = 1143;
        const rand = () => (seed=(1664525*seed+1013904223)>>>0)/4294967296;
        draw(g,rand,id);
        const paper = g.getImageData(0,0,side,side);
        const ink = paper.data, copy = ink.slice();
        for (let i=0;i<ink.length;i+=4) {
            seed = (1664525*seed+1013904223)>>>0;
            const dx = ((seed>>>8)&3)-1, dy = ((seed>>>13)&3)-1;
            const q = i+(dy*side+dx)*(seed%8 ? 4 : 12);
            const tooth = (seed>>>24)/255;
            const light = (tooth-.48)*84;
            for (let j=0;j<3;j++) ink[i+j] = copy[q+j]+light;
            ink[i+3] = copy[q+3]*(.66+tooth*.72);
        }
        g.putImageData(paper,0,0);
        washes.set(id,tile);
        return tile;
    }

    function bubble(g,rand,id) {
        const pink = id==='bubblegum';
        const light = g.createRadialGradient(-.06,-.11,.1,0,0,1);
        light.addColorStop(0,pink ? '#ffcbe53a' : '#53d2ef38');
        light.addColorStop(.64,pink ? '#ff69b092' : '#39d4e267');
        light.addColorStop(.92,pink ? '#ff8ecfe9' : '#69ffcfec');
        light.addColorStop(1,'#fff3e5');
        dot(g,0,0,1,light);
        stroke(g,new Path2D('M-.77 -.31 Q-.62 -.64 -.29 -.75'),'#fffdef',.13);
        stroke(g,new Path2D('M.77 .34 Q.59 .7 .12 .81'),pink ? '#ffc7fa' : '#ecff9a',.1);
        dot(g,-.1,-.82,.068,ivory);
        if (pink) shape(g,heart,-.06,.02,.39,'#ffecdf',-.23);
    }

    function paintPond(g,rand) {
        halo(g,0,-.6,.68,'#c8dafe');
        dot(g,0,-.59,.25,'#fff2ad');
        dot(g,-.02,-.62,.22,ivory);
        for (let j=0;j<190;j++) {
            const u = rand()*1.52;
            const x = (rand()-.5)*(.65+.32*u);
            g.fillStyle = j%3 ? '#e8fcff94' : '#fff19a';
            g.fillRect(x-.06,u-.4,.12+rand()*.08,.009+rand()*.02);
        }
        const leaf = new Path2D('M0 0 L-1 -.1 C-.89 -.78 1 -.8 1 0 C.85 .67 -.91 .64 -.95 .09Z');
        for (const [x,y,r] of [[-.65,.39,.28],[-.39,.57,.15],[.68,-.45,.19],[.53,-.34,.11]]) {
            shape(g,leaf,x,y+.04,r,'#194884');
            shape(g,leaf,x,y,r,'#57ddb4');
            for (let j=-2;j<=2;j++) {
                shape(g,petal,x+r*.31*j,y-r*(.84-.16*Math.abs(j)),r*.49,j%2 ? '#ff78a0' : '#ffd8dd',.57*j);
            }
            dot(g,x,y-r*.45,.18*r,gold);
        }
    }

    function blossom(g) {
        for (let j=0;j<5;j++) {
            const a = TAU*j/5;
            shape(g,petal,.58*sin(a),-.58*cos(a),.62,j%2 ? '#fff2ed' : '#ffbdd6',a);
            dot(g,.27*sin(a),-.27*cos(a),.12,'#ff6599');
        }
        dot(g,0,0,.16,gold);
    }

    function paintSilk(g,side) {
        const band = new Path2D('M-1.3 .31 C-.91 .04 -.83 -.81 -.43 -.73 C.06 -.63 .05 .44 .52 .49 C.81 .51 .88 -.49 1.3 -.51 L1.3 -.36 C1 -.31 .93 .84 .44 .71 C-.1 .57 -.08 -.52 -.47 -.57 C-.74 -.6 -.88 .48 -1.3 .54Z');
        g.fillStyle = side ? '#87eeff' : '#ff79ae';
        g.fill(band);
        g.clip(band);
        stroke(g,new Path2D('M-1.3 .54 C-.88 .48 -.74 -.6 -.47 -.57 C-.08 -.52 -.1 .57 .44 .71 C.93 .84 1 -.31 1.3 -.36'),side ? '#3e91de' : '#e53883',.099);
        stroke(g,new Path2D('M-1.3 .34 C-.91 .07 -.83 -.78 -.43 -.70 C.06 -.60 .05 .47 .52 .52 C.81 .54 .88 -.46 1.3 -.48'),'#fff4cd',.032);
    }

    function paintRainbow(g,rand) {
        for (const [i,tint] of rainbow.entries()) {
            const arc = new Path2D();
            arc.arc(0,.46,1.17-.095*i,Math.PI,TAU);
            stroke(g,arc,tint,.115);
            stroke(g,arc,'#fff8b748',.031);
        }
        for (const s of [-1,1]) {
            for (let j=0;j<22;j++) {
                const d = .26*(rand()-.5);
                const x = s*(.83+d*2), y = .41+.18*rand()+.6*Math.abs(d);
                dot(g,x,y,.095+.09*rand(),j<12 ? '#9a94fa' : '#fff5e5');
            }
        }
    }

    function spiral(g,rand) {
        halo(g,0,0,.89,'#bb8bff83');
        halo(g,0,0,.35,'#fff4b1');
        for (let i=0;i<12500;i++) {
            const r = rand()*1.21;
            const a = 4.35*r+TAU*(i%3)/3+.041*sin(17*r);
            const fuzz = .07+.13*rand()+(i%7 ? 0 : .72);
            const x = r*cos(a)+fuzz*(rand()+rand()-1);
            const y = r*sin(a)+fuzz*(rand()+rand()-1);
            g.fillStyle = i%6 ? i%3 ? '#ff88eb8c' : '#56efffbf' : '#fff6c2d8';
            const h = .003+.018*rand();
            g.fillRect(x,y,h,h);
        }
    }

    // Render the wash through the actual closed path, including narrow or
    // many-cat loops. Anchor the pattern to the cats instead of the pointer.
    function loopWash(c, f, t, reduced) {
        const {path,theme,r,x,y,caught} = f;
        const {id,color} = theme;
        const k = reduced ? .29 : t;
        const sky = id==='map' || id==='galaxy' || id==='lives';
        c.save();
        c.globalAlpha = (caught ? .76 : .59) * (1-t*t);
        c.fillStyle = id==='aurora' ? '#0c165ec0' : id==='moon' ? '#0a3f79c7' :
            id==='firefly' ? '#033426ae' : sky ? '#1f164998' : color+'36';
        c.fill(path);
        c.clip(path);
        c.translate(x,y);
        if (id==='aurora') {
            auroraWash(c,r,k);
            c.restore();
            return;
        }
        halo(c,0,0,r*1.2,id==='lives' ? '#9b6ffb63' : color+'58');
        // A small wash for each successful wrap. Let the last one linger
        // under the airborne cat, with a brighter pattern on the catch.
        c.globalAlpha *= (caught ? .9 : .66) * (reduced ? .75 : 1);
        const size = clamp(.085*r,4.5,10.5);
        if (theme.motion) {
            stampWash(c,theme,r,size,k,f);
        } else if (id==='honey') {
            halo(c,0,0,r*(.65+.42*k),'#fff7ab68');
        } else if (id==='bubblegum' || id==='mint') {
            const puff = painting(id,bubble,120);
            const mint = id==='mint', count = mint ? 32 : 13;
            for (let i=0;i<count;i++) {
                const a = 2.4*i, d = Math.sqrt((i+1)/count)*r;
                const h = r*(mint ? .077+.057*cos(4*i+k) : .133+.077*cos(5*i+k));
                const x = d*cos(a)+.05*r*sin(4*k+i);
                const y = d*sin(a)+r*(.17-k*.53);
                c.drawImage(puff,x-h,y-h,2*h,2*h);
                if (mint) dot(c,x+h*1.29,y-h,h*.17,'#ecffb7');
            }
        } else if (id==='map') {
            starMap(c,r,k);
        } else if (id==='galaxy') {
            c.rotate(-.34);
            c.scale(r,r*.79);
            c.rotate(-.83*k);
            c.drawImage(painting(id,spiral),-1.25,-1.25,2.5,2.5);
            for (let i=0;i<48;i++) {
                const d = i/47;
                const a = 4.35*d+TAU*(i%3)/3+.21*sin(113*i);
                const h = (i%4 ? .017 : .056)*(.87+.29*cos(k*9+i));
                chalkStar(c,d*cos(a),d*sin(a),h,.34+.83*k,i%2 ? 0 : 2);
            }
        } else if (id==='moon') {
            c.drawImage(painting(id,paintPond),-1.25*r,(-1.25+.017*cos(k*7))*r,2.5*r,2.5*r);
            for (let i=0;i<9;i++) {
                const x = .26*r*sin(i*4), y = (.16*i-.39)*r;
                chalkStar(c,x,y,size*(.85+.46*sin(i*3+k*9)),.07,i%2);
            }
            for (let i=0;i<2;i++) {
                const a = k*2.7+i*Math.PI-.4;
                const x = cos(a)*.65*r, y = sin(a)*.58*r;
                ripple(c,x,y+r*.021,r*(.13+.09*sin(7*k+i)),'#b7efffb8');
                motif(c,theme,x,y,size*1.58,a+1.57,i);
            }
        } else if (id==='ribbon') {
            c.rotate(-.33+k*.34);
            c.scale(r,r);
            for (let i=0;i<2;i++) {
                const silk = painting(id+i,g=>paintSilk(g,i));
                c.scale(1,i ? -1 : 1);
                c.drawImage(silk,-1.25+.12*sin(5*k+i),-1.25+.08*cos(4*k+i),2.5,2.5);
                for (let j=0;j<5;j++) {
                    chalkStar(c,.81*cos(3*j+i),.66*sin(4*j+i),.043+.015*sin(k*9+j),.14,i);
                }
            }
        } else if (id==='lives') {
            c.rotate(-.18);
            c.scale(r,r);
            c.drawImage(painting(id,paintRainbow),-1.25,-1.15-.29*k,2.5,2.5);
            for (let i=0;i<29;i++) {
                const a = i*2.4,d = Math.sqrt((i+1)/29);
                chalkStar(c,d*cos(a),d*sin(a),.039+.023*cos(9*k+i),.18,i%3);
            }
        } else if (id==='paws') {
            const pad = painting(id,g=>shape(g,paw,0,0,1,'#ffda92'),108);
            c.rotate(.54);
            for (let i=0;i<12;i++) {
                const h = r*(.13+.023*cos(i*2+6*k));
                const x = r*((i%2 ? .17 : -.17)+.16*sin(i*.58));
                c.drawImage(pad,x-h,r*(1.13-.18*i-.49*k)-h,2*h,2*h);
            }
        } else {
            const bloom = id==='cherry' && painting(id,blossom,120);
            for (let i=0;i<14;i++) {
                const a = 2.4*i+.43*k, d = r*Math.sqrt((i+1)/14);
                const h = size*(1.1+.37*cos(i*3.4+k*9));
                const x = d*cos(a), y = d*sin(a);
                if (bloom && i%3===0) c.drawImage(bloom,x-h*2,y-h*2,4*h,4*h);
                else motif(c,theme,x,y,h,bloom ? i+3*k : .42*sin(i+2*k),i);
                if (id==='firefly') chalkStar(c,x+h*2,y-h*3,h*.51,.13,0);
            }
        }
        c.restore();
    }

    const spiritHead = new Path2D('M-.86 -.18 Q-1.18 -1.58 -.35 -.83 Q0 -.94 .35 -.83 Q1.18 -1.58 .86 -.18 C1.25 .89 -1.25 .89 -.86 -.18');
    const spiritTail = new Path2D('M-.58 .19 Q-.43 1.26 .91 1.13 Q.24 .81 .6 .14');
    const spiritSmile = new Path2D('M-.24 .16 Q-.11 .32 0 .14 Q.11 .32 .24 .16');
    function spirit(c,x,y,r,i,k) {
        c.save();
        c.translate(x,y);
        c.rotate(.23*sin(4*i+6*k));
        c.scale(r,r);
        const tint = rainbow[i%6];
        shape(c,spiritTail,0,0,1,tint);
        stroke(c,spiritHead,'#302151',.3);
        stroke(c,spiritHead,tint,.21);
        shape(c,spiritHead,0,0,1,'#fffce8');
        for (const s of [-1,1]) {
            dot(c,.57*s,.12,.12,'#ffafa3');
            dot(c,.35*s,-.13,.114,ink);
        }
        stroke(c,spiritSmile,ink,.083);
        c.restore();
    }

    function catchBurst(c,f,t,reduced) {
        const {theme,x,y,r,caught} = f;
        const {id,core,color} = theme;
        const ghosts = id==='lives' && caught;
        const n = ghosts ? 9 : caught ? 12 : 5;
        const k = reduced ? .36 : t;
        const out = 1 - (1-k)**3;
        c.globalAlpha = (reduced ? .61 : 1) * clamp((1-t)*3.4);
        const size = clamp(.17*r,5.7,11.5);
        for (let i=0;i<n;i++) {
            const a = TAU*i/n + (ghosts ? Math.PI*.5 + .26*(k-.5) : .13+.13*k);
            const d = ghosts ? r*(1.17+out*.68) : r*(1.03+out*(caught ? 1.07+.31*sin(i*8) : .42));
            const px = x+d*cos(a), py = y+d*sin(a);
            const h = size*(1-.6*k*k)*(1+.28*sin(i*2.4));
            if (id==='aurora') {
                const drift = -k*r*.3;
                chalkStar(c,px,py+drift,h*(1+.26*sin(k*9+i*5)),.17*sin(i),i%3);
                if (caught) {
                    const d2 = d-r*(.21+.17*cos(4*i));
                    chalkStar(c,x+d2*cos(a-.12),y+d2*sin(a-.12)+drift,h*.38,.2,(i+1)%3);
                }
                continue;
            }
            if (ghosts) {
                const s = clamp(r*.27,8,18)*(.63+.45*clamp(k*5));
                spirit(c,px,py-s*.51*sin(i*3+k*8),s,i,k);
            } else if (theme.motion) {
                const angle = theme.motion==='roll' ? a+3*k : theme.motion==='glide' ? a : .48*sin(i+k*5);
                const drop = theme.motion==='float' ? -r*.48*k :
                    theme.motion==='fall' || theme.motion==='skip' ? r*.65*k*k : 0;
                if (theme.companion && i%2) companion(c,theme,px,py+drop,h*.89,-angle);
                else motif(c,theme,px,py+drop,h*1.16,angle,i);
                if (theme.rarity==='mythic') {
                    const tail = d-r*.4;
                    shape(c,spark,x+tail*cos(a),y+tail*sin(a),h*.7,theme.accent,k+i);
                }
            } else if (id==='honey' && caught && i%2) {
                shape(c,i%3 ? star : heart,px,py,h*1.26,i%3 ? gold : '#ff9689',k*1.5);
            } else if ((id==='moon' && i%3) || (id==='galaxy' && i%4)) {
                shape(c,spark,px,py,h,core,a);
            } else {
                const angle = id==='paws' ? a+1.57 : id==='cherry' ? a+4*k : .4*sin(i+k*4);
                const drop = id==='cherry' ? r*.62*k*k : id==='mint' ? -r*.51*k : 0;
                motif(c,theme,px,py+drop,h,angle,i);
            }
            if (caught && !reduced) {
                const b = a + .17, spread = d + r*(.38+.25*cos(i));
                dot(c,x+cos(b)*spread,y+sin(b)*spread,h*.28,i%2 ? core : color);
            }
        }
    }

    // The picker renders the same ink, decorations and light as a real
    // gesture. It never needs to create a game or request its own frame.
    function trailPreview(canvas,id,time=0,reducedMotion=false) {
        const c = canvas.getContext('2d');
        const scale = min(canvas.width/160,canvas.height/54);
        if (!scale) return;
        const w = canvas.width/scale, h = canvas.height/scale;
        const theme = themeFor(id);
        const wave = theme.motion ? 5.2 : 8;
        const points = Array.from({length:34},(_,i)=>{
            const u = i/33;
            return {x:12+(w-34)*u, y:h*.5+wave*cos(u*TAU*1.32)};
        });
        c.save();
        c.setTransform(scale,0,0,scale,0,0);
        c.clearRect(0,0,w,h);
        c.lineJoin = c.lineCap = 'round';
        const t = reducedMotion ? 0 : time;
        drawTrail(c,points,theme,t,null,false,h);
        drawPointer(c,points.at(-1),t,theme,true);
        c.restore();
    }

    return { trails, themeFor, drawTrail, drawPointer, trailPreview, comet, loopWash, catchBurst, drawSnap };
};
