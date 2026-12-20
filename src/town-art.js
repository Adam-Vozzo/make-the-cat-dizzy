// A small, painted panorama for each stop on the trip. Draw in paper
// coordinates so a narrow viewport crops the two margins, never the cats.
(() => {
    'use strict';
    const W = 1500, H = 500;
    const {sin, cos, PI, max, min} = Math;
    const turn = 2*PI;
    const gold = '#ffca4a', cream = '#fff3ca', ink = '#19224c';
    const pink = '#ff8193', coral = '#f4513e', cyan = '#80e9fc';
    const clamp = n => min(1,max(0,n));
    const ease = n => clamp(n)**2 * (3 - 2*clamp(n));
    const glint = new Path2D('M0 -1 Q.2 -.15 .8 0 Q.13 .08 0 1 Q-.1 .14 -.78 0 Q-.18 -.14 0 -1');
    const star = new Path2D('M-.12 -.91 Q0 -1.16 .13 -.91 L.36 -.4 L.86 -.29 Q1.08 -.24 .9 -.04 L.52 .32 L.59 .78 Q.65 1.08 .4 .94 L0 .71 L-.41 .9 Q-.7 1.04 -.62 .74 L-.53 .27 L-.91 -.11 Q-1.09 -.32 -.84 -.37 L-.32 -.43Z');
    // Sky, horizon, hills, foliage, sunlit turf and flowers. The two local
    // cats gather on the left or right bank, facing a little wishing star.
    const places = [
        ['#325bc2','#ffc68c','#8871b2','#244773','#1e7761','#94be46','#fff7db', 855,'kitten','maine'],
        ['#332974','#fe8b9a','#9b598f','#362d6a','#963e70','#4761a2','#ff9dba', 641,'tuxedo','persianBoss'],
        ['#144b80','#bff9cd','#428d95','#104164','#11756e','#6cb86b','#f5eff4', 900,'sprout','scout'],
        ['#211952','#f59597','#594381','#102353','#155567','#438787','#d9acff', 642,'berry','lynx'],
        ['#7e4197','#ffbc70','#db6162','#693758','#a94344','#eda053','#ffdf54', 846,'mocha','ginger'],
        ['#42297a','#ff9766','#be4d68','#493263','#86345b','#cf6957','#ffbc5f', 641,'flare','siamese'],
        ['#2d67bc','#ffe096','#6486ae','#264979','#197784','#adc362','#ff8797', 904,'ragdoll','bengal'],
        ['#151759','#af86ca','#5457a3','#212867','#144576','#638bc6','#ff9fbb', 664,'russianblue','calico'],
        ['#172476','#73eac7','#657ac0','#263974','#355ea3','#d5eeff','#d44662', 869,'frost','black'],
        ['#10153e','#8b6ee3','#514095','#241f5c','#593898','#6777d0','#ffe58e', 649,'eclipse','white'],
    ];

    function dab(c,x,y,w,h,color,a = 0) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x,y,w,h,a,0,turn);
        c.fill();
    }
    function mark(c,path,x,y,size,color,angle = 0) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.scale(size,size);
        c.fillStyle = color;
        c.fill(path);
        c.restore();
    }
    function glow(c,x,y,r,color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,color.slice(0,7)+'00');
        c.fillStyle = g;
        c.fillRect(x-r,y-r,2*r,2*r);
    }

    // Separate the dry grains along the edges of the cut paper. The unlit
    // blue print has the exact same grain, avoiding shimmer on the reveal.
    function print(c) {
        const src = c.getImageData(0,0,W,H).data;
        const day = c.createImageData(W,H), night = c.createImageData(W,H);
        const a=day.data, b=night.data;
        let s=1729;
        for (let i=0; i<src.length; i+=4) {
            s = (Math.imul(s,1664525)+1013904223) >>> 0;
            const d = (s&3)===0 ? 2 : 1;
            const n = i + (((s>>>4)%3-1) + ((s>>>13)%3-1)*W)*d*4;
            const j = n<0 || n>=src.length || (s&8) ? i : n;
            const grain = ((s>>>24)-128) * (s&128 ? .16 : .06);
            const r = a[i] = src[j]+grain, g = a[i+1] = src[j+1]+grain, v = a[i+2] = src[j+2]+grain;
            b[i] = 6 + r*.18 + v*.08;
            b[i+1] = 12 + g*.28;
            b[i+2] = 39 + v*.36 + r*.1;
            a[i+3]=b[i+3]=255;
        }
        c.putImageData(day,0,0);
        const shade = document.createElement('canvas');
        shade.width=W; shade.height=H;
        shade.getContext('2d').putImageData(night,0,0);
        return shade;
    }

    function paint(index) {
        const [sky,horizon,ridge,dark,leaf,grass,bloom,center,left,right] = places[index];
        const snow = index===8, coast = index===6 || index===7;
        const paper = document.createElement('canvas');
        paper.width=W; paper.height=H;
        const c = paper.getContext('2d',{willReadFrequently:true});
        c.lineCap = c.lineJoin = 'round';
        let seed = 2186 + index;
        const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
        const pick = a => a[Math.floor(rand()*a.length)];
        const rect = (color,x,y,w,h) => {c.fillStyle=color; c.fillRect(x,y,w,h);};
        const oval = (...args) => dab(c,...args);
        function path(color,...p) {
            c.beginPath();
            for(let i=0;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
            c.fillStyle=color; c.fill();
        }
        function line(color,w,...p) {
            c.beginPath();
            for(let i=0;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
            c.strokeStyle=color; c.lineWidth=w; c.stroke();
        }
        function gradient(from,to,start,end) {
            const g=c.createLinearGradient(0,start,0,end);
            g.addColorStop(0,from); g.addColorStop(1,to);
            return g;
        }
        function strokes(x,y,w,h,color,n) {
            for(let i=0;i<n;i++) {
                const px=x+rand()*w,py=y+rand()*h;
                line(color,1+rand()*3,px,py,px+.07*w*rand()+3,py-rand()*2);
            }
        }
        const lights=[], moving=[], smoke=[];
        function lamp(x,y,r) {
            lights.push({x,y,r});
            glow(c,x,y,r*2.5,'#ff9a4b9c');
            oval(x,y,r*.48,r*.48,cream);
        }
        function windowAt(x,y,w,h) {
            const warm = gradient('#ff9c3a',cream,y-h/2,y+h/2);
            rect(ink,x-w/2-3,y-h/2-4,w+6,h+9);
            rect(warm,x-w/2,y-h/2,w,h);
            rect('#ae4836',x-1.4,y-h/2,2.8,h);
            rect('#ae4836',x-w/2,y-h*.13,w,2.4);
            line(cream,2,x-w*.68,y+h*.5+4,x+w*.68,y+h*.5+4);
            lights.push({x,y,r:w*1.22});
        }
        function garland(x,y,x2,y2,depth,flags = false) {
            const count=Math.ceil((x2-x)/35);
            let px=x,py=y;
            for(let i=1;i<=count;i++) {
                const t=i/count, xx=x+t*(x2-x), yy=y+(y2-y)*t+4*depth*t*(1-t);
                line(ink,2,px,py,xx,yy);
                if(flags) path(pick([coral,cream,gold,cyan]),px,py,xx,yy,(px+xx)/2-3,(py+yy)/2+22);
                else {
                    line(ink,2,xx,yy,xx,yy+10);
                    oval(xx,yy+14,7,9,i%2 ? gold : coral);
                    lamp(xx,yy+14,7);
                }
                px=xx; py=yy;
            }
        }
        function cloud(x,y,size) {
            const color='#fff3ce35';
            c.beginPath();
            for(let i=0;i<12;i++) {
                const u=rand()*2-1;
                c.moveTo(x+u*size,y);
                c.ellipse(x+u*size,y,size*.38,size*(.04+.15*rand())*(1-u*u)+.5,0,0,turn);
            }
            c.fillStyle=color; c.fill();
            strokes(x-size,y+size*.08,size*2,10,'#fff5de46',8);
        }
        function hill(y,amp,k,color,evergreen) {
            const points=[-10,H];
            for(let x=-10;x<=W+15;x+=6) {
                const py=y+amp*(sin(x/147+k)+.28*sin(x/49+k))+rand()*4;
                points.push(x,py);
                if(evergreen) {
                    const h=9+rand()*26;
                    path(color,x-9,py+4,x,py-h,x+9,py+7);
                }
            }
            path(color,...points,W+10,H);
        }
        function pine(x,y,h) {
            const w=h*.25;
            line(ink, max(2,w*.16),x,y,x,y-h*.84);
            for(let i=0;i<5;i++) {
                const width=w*(1-i*.14), yy=y-h*(.09+i*.156);
                for(const side of [-1,1]) {
                    const dx=side*width;
                    path(side===1 ? dark : leaf,x,yy-h*.29,x+dx,yy,x+dx*.48,yy-4,x+dx*.61,yy+h*.03,x,yy+3);
                    if(snow) path('#ddf2ff',x,yy-h*.29,x+dx,yy,x+dx*.4,yy-h*.035,x+dx*.12,yy-h*.085,x,yy-h*.065);
                }
            }
        }
        function crown(x,y,w,h,base,bright) {
            oval(x,y,w,h,base);
            for(let i=0;i<38;i++) {
                const a=i/38*turn;
                oval(x+w*.84*cos(a),y+h*.86*sin(a),w*(.1+.17*rand()),h*(.12+.15*rand()),sin(a)<-.29 ? bright : base);
            }
            for(let i=0;i<38;i++) {
                const a=rand()*PI,v=rand();
                oval(x+w*v*cos(a),y-h*v*sin(a),w*.056,h*.033,bright,-a);
            }
        }
        function tree(x,y,h) {
            const w=h*.25;
            path(ink,x-w*.18,y,x-w*.01,y-h*.81,x+w*.11,y);
            for(const side of [-1,1]) line(ink,h*.026,x,y-h*.32,x+side*w*.75,y-h*.58);
            const bright = index===1 ? '#ffb6c0' : index===5 ? '#f77950' : leaf;
            const base = index===1 ? '#da4974' : index===5 ? '#af2d4c' : dark;
            for(const side of [-1,1]) crown(x+side*w*.58,y-h*.61,w*.7,w*.76,base,bright);
            crown(x,y-h*.82,w*.87,w,base,bright);
        }
        function cottage(x,y,s,roof,wall) {
            // A pitched front gable and a little return wall catch different light.
            c.save(); c.translate(x,y); c.scale(s,s);
            oval(8,0,111,12,'#17224d66');
            rect(wall,-70,-84,115,86);
            path(wall,-70,-82,-10,-152,46,-82);
            rect(roof,45,-84,43,86);
            rect('#3d255377',45,-84,43,86);
            line(dark,8,-72,-1,86,-1);
            rect(dark,42,-146,18,49);
            rect(ink,39,-151,24,9);
            path(roof,-12,-159,41,-151,107,-74,48,-74);
            for(let i=0;i<6;i++) line('#ffce9660',3,1+i*10,-148+i*12,38+i*10,-143+i*12);
            const tiles=[-81,-74,-12,-157,54,-74];
            line(ink,16,...tiles);
            line(roof,14,-84,-80,-12,-164,56,-80);
            line(snow ? cream : '#ffe5ad',snow ? 10 : 3,-88,-82,-12,-169,56,-85);
            if(snow) path(cream,-12,-167,43,-158,106,-84,57,-84);
            // Recessed eaves, small shutters and a path worn to the door.
            line('#923f444e',6,-69,-81,-12,-150,46,-81);
            line('#923f444e',7,46,-75,86,-75);
            for(const dx of [-50,25]) {
                for(const side of [-1,1]) rect(roof,dx+side*15-3,-60,6,28);
                rect(dark,dx-12,-27,24,5);
                for(let i=-1;i<=1;i++) {
                    oval(dx+7*i,-30,6,4,leaf);
                    oval(dx+7*i,-31,3,3,i ? gold : cream);
                }
            }
            rect(ink,-26,-36,29,36);
            oval(-11,-37,14.5,14.5,ink);
            rect(roof,-22,-36,21,36);
            oval(-11,-36,10.5,10.5,roof);
            oval(-5,-18,2,2,gold);
            mark(c,star,-11,-36,7,cream);
            for(let i=0;i<5;i++) {
                oval(-12 + (center>x ? 1 : -1)*(i*(i+1)*3),4+9*i,14+i*2,3.8,'#ffdd9685',.04*sin(i*7));
            }
            c.restore();
            for(const d of [-50,25,66]) windowAt(x+d*s,y-46*s,19*s,26*s);
            lamp(x-11*s,y-92*s,17*s);
            smoke.push({x:x+52*s,y:y-152*s,s});
        }
        function windmill(x,y) {
            path('#f1c979',x-62,y,x-34,y-198,x+34,y-198,x+61,y);
            path('#cc7e58',x+26,y,x+12,y-200,x+34,y-198,x+61,y);
            path(coral,x-53,y-183,x,y-232,x+51,y-183);
            rect(dark,x-17,y-46,34,46);
            oval(x,y-46,17,17,dark);
            windowAt(x,y-115,23,30);
            moving.push((g,t)=>{
                g.save(); g.translate(x,y-189); g.rotate(t*.47+.5);
                for(let i=0;i<4;i++) {
                    g.rotate(PI/2);
                    g.fillStyle=DizzyArt.pigment('#8d3d35');
                    g.fillRect(-4,-126,8,126);
                    g.fillStyle=DizzyArt.pigment('#f0472f');
                    g.fillRect(0,-126,28,94);
                    g.fillStyle=DizzyArt.pigment('#ffeec1');
                    g.fillRect(1,-121,27,8); g.fillRect(1,-109,27,4);
                }
                dab(g,0,0,13,13,ink); dab(g,0,0,9,9,gold);
                g.restore();
            });
        }
        function carnival(x,y) {
            const r=114;
            line(ink,10,x-63,y+151,x,y,x+63,y+151);
            for(let i=0;i<12;i++) {
                const a=turn*i/12;
                line('#fff2ce',4,x,y,x+cos(a)*r,y+sin(a)*r);
            }
            for(const size of [r,r*.88]) {
                c.strokeStyle=coral; c.lineWidth=5;
                c.beginPath(); c.arc(x,y,size,0,turn); c.stroke();
            }
            for(let i=0;i<12;i++) {
                const a=turn*i/12;
                const u=x+cos(a)*r,v=y+sin(a)*r;
                oval(u,v+13,16,15,i%2 ? coral : '#4689ca');
                rect(ink,u-12,v+2,24,11);
                lamp(u,v+7,10);
            }
            oval(x,y,27,27,'#bb3452'); mark(c,star,x,y,20,gold);
        }
        function tower(x,y,h,r,roof,cap=false) {
            path('#ffe7bc',x-r,y,x-r*.77,y-h,x+r*.77,y-h,x+r,y);
            if(index===6) for(let i=0;i<3;i++) {
                const dy=h*.3*i, w=r*(.8+i*.07);
                path(coral,x-w,y-h+dy,x+w,y-h+dy,x+w+1,y-h+dy+37,x-w-1,y-h+dy+37);
            }
            path('#4f2a614c',x+r*.22,y,x+r*.15,y-h,x+r*.77,y-h,x+r,y);
            rect(dark,x-r,y-h-9,r*2,15);
            if(cap) {
                rect(gold,x-r*.67,y-h-48,r*1.34,39);
                for(const d of [-1,0,1]) rect(dark,x-2+d*r*.6,y-h-49,4,40);
                path(roof,x-r,y-h-45,x,y-h-84,x+r,y-h-45);
                lamp(x,y-h-29,27);
            } else {
                path(roof,x-r*1.26,y-h-3,x,y-h-95,x+r*1.26,y-h-3);
                line(cream,2,x,y-h-81,x,y-h-122);
                path(coral,x,y-h-122,x+44,y-h-112,x,y-h-100);
                lamp(x,y-h-96,8);
            }
            windowAt(x,y-h*.62,17,27);
        }
        function cactus(x,y,h) {
            const color='#237467';
            line(color,h*.16,x,y,x,y-h);
            for(const side of [-1,1]) {
                const dy=side===1 ? h*.48 : h*.33;
                line(color,h*.13,x,y-dy,x+side*h*.215,y-dy-h*.04,x+side*h*.225,y-dy-h*.3);
            }
            line('#ace195',3,x-2,y,x-2,y-h*.96);
            oval(x,y-h-9,h*.09,h*.055,pink);
        }
        function palm(x,y,h,dir) {
            const u=x+dir*h*.16,v=y-h;
            line('#4b2941',h*.068,x,y,x+dir*h*.04,y-h*.48,u,v);
            for(let i=0;i<9;i++) {
                c.save(); c.translate(u,v); c.rotate((i%2 ? 1 : -1)*(.53+i*.24));
                const r=h*(.44+rand()*.2);
                c.beginPath();
                c.moveTo(0,0); c.quadraticCurveTo(0,-r*.76,r*.56,-r);
                c.quadraticCurveTo(r*.35,-r*.59,0,0);
                c.fillStyle=i%3 ? dark : leaf; c.fill(); c.restore();
            }
            oval(u,v+8,12,9,'#6f3d4d');
        }

        // Distance. Keep a wide, luminous gap between the cats and the
        // horizon, with taller landmarks flanking that negative space.
        rect(gradient(sky,horizon,0,275),0,0,W,H);
        const moonX=[1020,486,622,567,904,664,844,514,479,528][index];
        if(snow || index===9) {
            for(let x=0;x<W;x+=4) {
                const y=39+45*sin(x/125)+32*cos(x/63);
                rect(gradient('#c8f9ff00',snow ? '#7affdc88' : '#e7a8fe55',y-114,y),x,y-115,5,114+rand()*13);
            }
        }
        for(let i=0;i<6;i++) cloud(rand()*W,70+rand()*150,44+rand()*100);
        glow(c,moonX,97,135,'#ffe799a0');
        oval(moonX,97,index===7 ? 66 : 43,index===7 ? 66 : 43,'#fff1be');
        if(index===7 || index===9) {
            const r=index===7 ? 60 : 39;
            oval(moonX+19,82,r,r,gradient(sky,horizon,0,275));
        }
        for(let i=0;i<85;i++) {
            const x=rand()*W,y=rand()*170;
            if(i%7) oval(x,y,1+rand(),1+rand(),cream);
            else mark(c,glint,x,y,4+rand()*5,cream);
        }
        hill(222,43,1.2,ridge,!coast && index!==4);
        if(index===4) {
            for(const [x,w,h] of [[990,91,125],[1124,58,96],[1390,80,178],[146,100,130]]) {
                path('#be4546',x-w,262,x-w*.5,260-h,x+w*.47,260-h,x+w,262);
                path('#f48752',x-w,262,x-w*.5,260-h,x+w*.47,260-h,x-w*.18,283-h,x-w*.5,264);
            }
            // A natural sandstone bridge.
            c.beginPath();
            c.moveTo(198,285); c.bezierCurveTo(217,-8,564,-7,576,303);
            c.lineTo(442,300); c.bezierCurveTo(491,73,263,95,333,309);
            c.closePath(); c.fillStyle='#993448'; c.fill();
            c.beginPath(); c.moveTo(213,258); c.bezierCurveTo(234,17,500,10,544,230);
            c.strokeStyle='#e76941'; c.lineWidth=34; c.stroke();
        }
        if(index===5 || snow) {
            const x=snow ? 823 : 592;
            path(dark,x-310,277,x-92,128,x-35,74,x+35,74,x+116,156,x+332,277);
            path(snow ? '#bcdafa' : '#fe6049',x-146,157,x-39,71,x+35,71,x+118,162,
                x+28,106,x+43,145,x-16,92,x-67,139,x-56,112);
            if(!snow) smoke.push({x,y:71,s:1.7});
        }
        hill(264,22,index*.6,dark,!coast && index!==4);
        if(coast || index===5 || index===2) {
            rect(gradient(index===5 ? '#e38d9f' : '#5aaee0',dark,256,363),0,256,W,108);
            strokes(0,261,W,92,'#ebffff5c',157);
            for(let i=0;i<47;i++) oval(moonX+(rand()-.5)*126,259+rand()*83,rand()*39,1.8,'#ffd98a98');
            if(coast) for (const [x,y,s] of [[584,282,.65],[826,294,.46],[712,315,.81]]) {
                path(ink,x-31*s,y,x+34*s,y,x+20*s,y+9*s,x-17*s,y+9*s);
                path(cream,x,y-4,x,y-60*s,x-25*s,y-4);
                path(gold,x+4,y-5,x+4,y-48*s,x+26*s,y-5);
            }
        } else hill(284,17,index*.3,leaf,false);
        for(const x of [210,1290]) {
            oval(x,326,320,58,dark);
            oval(x,310,303,40,leaf);
        }
        if(!coast && index!==4) for(const x of [197,272,1225,1296,1378]) {
            (snow || index===2 ? pine : tree)(x,307,128+rand()*126);
        }
        switch(index) {
        case 0:
            tree(321,316,132);
            cottage(365,326,.88,'#ce4846','#ffe5ae');
            windmill(556,329);
            cottage(1126,307,1.1,'#c13c39','#ffbc6a');
            cottage(1263,331,.78,'#4274a3','#ffe9c8');
            break;
        case 1:
            carnival(1058,166);
            path(cream,830,319,848,226,918,131,989,221,1004,319);
            for(const x of [841,884,928,970]) path('#dc3942',918,134,x+18,220,x+28,316,x-11,316,x,220);
            path(ink,883,321,918,245,948,320);
            line(ink,3,918,131,918,92); path(gold,918,94,962,105,918,115);
            garland(283,118,918,99,70,true);
            cottage(365,318,.99,'#da3347','#ffae72');
            garland(915,209,1328,166,64);
            break;
        case 2:
            for(const x of [440,578,1065,1129]) pine(x,299,152+rand()*156);
            cottage(460,312,1.24,'#b22c37','#f2a365');
            cottage(1118,290,.74,'#bf3c3b','#f0b458');
            for(let i=0;i<12;i++) {
                const x=483+i*27, y=321-41*sin(PI*i/12);
                line('#573c3f',15,x,y,x+27,321-41*sin(PI*(i+1)/12));
                line('#e8a365',5,x,y,x,y-34,x+27,287-41*sin(PI*(i+1)/12));
            }
            break;
        case 3:
            path('#331f42',913,330,979,205,971,136,846,76,910,75,1001,114,1097,53,1155,66,
                1044,149,1026,206,1096,326);
            for(let i=0;i<28;i++) {
                const x=780+i*16,h=145+rand()*68-78*sin(i/27*PI);
                for(let j=0;j<h;j+=9) oval(x+12*sin(j*.013),j,5,10,pick([leaf,'#397e8b','#6ba38b']),.36);
            }
            for(const x of [863,997,1102]) crown(x,21,135,70,dark,leaf);
            for(let i=0;i<28;i++) {
                const x=768+16*i;
                const length=59+84*sin(i*.19)**2+60*rand();
                for(let j=10; j<length; j+=9) {
                    const dx=x+18*sin(j*.015+i*.3);
                    oval(dx,j,4.4,11,pick(['#398b85','#2b7869','#67a480']),cos(i+j)*.7);
                    if(j+15>length) oval(dx,j+6,5,9,pick(['#a980ef','#c9acff']));
                }
            }
            // A front door cut into the hollow between the willow's roots.
            path('#522d52',884,325,952,233,971,146,1039,141,1051,245,1124,325);
            line('#8f455c',9,906,317,975,230,989,164);
            line('#341e45',11,1035,167,1043,239,1104,319);
            for(const dx of [-1,1]) {oval(995+dx*43,255,14,16,ink); lamp(995+dx*43,255,21);}
            oval(995,278,30,33,ink); rect(ink,965,278,60,48);
            oval(995,280,23,27,'#ef703b'); rect('#ef703b',972,280,46,44);
            mark(c,star,995,272,12,cream); oval(1007,301,4,4,gold);
            lamp(992,209,19);
            cottage(343,329,.88,'#cc4365','#f3b977');
            garland(183,150,986,174,32);
            garland(995,138,1333,95,70);
            break;
        case 4:
            for(const x of [228,323,598,1197,1355]) cactus(x,328,75+rand()*81);
            cottage(409,330,.94,'#872949','#ffd084');
            cottage(518,327,.62,'#c64c40','#ffeac9');
            cottage(1134,314,.99,leaf,'#fa9775');
            garland(272,199,632,190,61,true);
            break;
        case 5:
            tree(1136,288,191);
            for (let i=0;i<3;i++) {
                const y=311-72*i, w=128-28*i;
                rect('#ae3842',1010-w,y-70,2*w,71);
                for(const d of [-.75,-.25,.25,.75]) windowAt(1010+w*d,y-33,21,35);
                path('#221f48',962,y-113,1058,y-113,1010+w+15,y-76,1010+w+50,y-93,1010+w+28,y-62,982-w,y-62,961-w,y-91,997-w,y-76);
                line(gold,4,986-w,y-65,1034+w,y-65);
            }
            cottage(340,323,.93,'#3b315c','#ffbf65');
            smoke.push({x:795,y:317,s:1.8},{x:580,y:325,s:1.4});
            break;
        case 6:
            tower(408,297,172,49,coral,true);
            moving.push((g,t) => {
                const length=470+80*sin(t*.96);
                const beam=g.createLinearGradient(426,0,426+length,0);
                beam.addColorStop(0,'#fff5b9c7'); beam.addColorStop(1,'#ffe37900');
                const end=96+45*sin(t*.76);
                g.fillStyle=beam; g.beginPath();
                g.moveTo(422,89); g.lineTo(403+length,end-52);
                g.lineTo(403+length,end+52); g.lineTo(422,102); g.fill();
            });
            cottage(509,314,.73,'#b93543','#ffdebb');
            cottage(1174,332,1.18,'#c23a35','#ffe4af');
            break;
        case 7:
            palm(938,325,207,1);
            palm(1194,317,157,-1);
            palm(299,315,118,1);
            cottage(1072,328,1.06,'#da614c','#ffcd72');
            cottage(409,292,.66,'#a0325c','#ffd38c');
            garland(914,193,1249,157,43);
            break;
        case 8:
            for(const x of [301,550,622,1022,1233]) pine(x,301,180+rand()*104);
            cottage(481,312,1.21,'#a53654','#ffaf4f');
            cottage(328,341,.76,'#b82740','#ffbf70');
            cottage(1145,321,1,'#b42842','#ff875a');
            break;
        case 9:
            tower(953,291,148,49,'#7342a6');
            tower(1128,308,138,44,'#bd4a7a');
            tower(1049,298,169,51,'#443fa8');
            rect('#e99e9d',923,229,258,93);
            for(let i=0;i<9;i++) rect('#f9ce9f',923+i*30,209,18,26);
            for(let i=0;i<6;i++) windowAt(942+i*42,260,17,25);
            oval(1049,273,22,25,ink); rect(ink,1027,273,44,43);
            oval(1049,275,16,18,'#ad4964'); rect('#ad4964',1033,275,32,41);
            mark(c,star,1049,276,11,gold);
            oval(378,220,85,85,'#eaa24e');
            rect('#edb98a',293,219,170,97);
            for(const x of [321,378,435]) windowAt(x,260,29,40);
            line(dark,26,392,171,473,118); line(gold,35,426,149,474,118);
            line(ink,10,466,101,489,134);
            mark(c,star,490,106,14,cream);
            break;
        }

        // A bank of soft grass, flowers and a little pool of evening light.
        hill(345,14,index*.7,gradient(grass,leaf,360,550),false);
        oval(center,417,337,67,'#fff4bf30');
        for(let i=0;i<220;i++) {
            const x=rand()*W,y=355+rand()*146;
            line(i%4 ? '#fffbd144' : '#20133a34',2+rand()*3,x,y,x+7*rand(),y-rand()*12);
        }
        function flower(x,y,r,color) {
            for(let i=0;i<5;i++) {
                const a=i*turn/5;
                oval(x+cos(a)*r*.62,y+sin(a)*r*.58,r*.56,r*.38,color,a);
            }
            oval(x,y,r*.39,r*.33,gold);
        }
        for(const side of [-1,1]) {
            for(let i=0;i<14;i++) {
                const x=750+side*(385+rand()*464),y=411+rand()*116;
                crown(x,y,54+rand()*76,33+rand()*40,dark,leaf);
            }
            for(let i=0;i<70;i++) {
                const x=750+side*(382+rand()*419),y=387+rand()*133;
                line(leaf,5,x,y+47,x+7,y);
                oval(x-4,y+27,15,6,grass,.68);
                if(i%2) flower(x+7,y,6+rand()*15,pick([bloom,bloom,cream,coral]));
            }
        }
        // Breeze from the left reaches each clump in turn. The stem, its
        // leaves and flower head belong to one joint rooted below the frame.
        for(const x of [302,338,398,442,507,969,1036,1081,1137,1198]) {
            if (Math.abs(x-center)<219) continue;
            const size=7+rand()*11, stem=20+rand()*65;
            const color=pick([cream,bloom,bloom,coral]);
            const rest=rand()*.58-.29;
            moving.push((g,t)=>{
                g.save();
                g.translate(x,H+5);
                g.rotate(rest+.12*sin(t*1.86-x*.006)+.024*sin(4*t+x));
                g.fillStyle=DizzyArt.pigment(leaf);
                g.fillRect(-2.5,-stem,5,stem+3);
                for(const side of [-1,1]) {
                    dab(g,side*size*.72,-stem*.46,size,5,DizzyArt.pigment(grass),-side*.56);
                }
                for(let j=0;j<5;j++) {
                    const a=j*turn/5;
                    dab(g,cos(a)*size*.62,sin(a)*size*.58-stem,size*.57,size*.42,DizzyArt.pigment(color),a);
                }
                dab(g,0,-stem,size*.4,size*.37,gold);
                g.restore();
            });
        }
        for(let i=0;i<22;i++) flower(355+rand()*780,490+rand()*23,5+rand()*8,pick([cream,coral,bloom]));
        return {paper,shade:print(c),center,left,right,lights,moving,smoke,snow};
    }

    function fireworks(c,x,y,r,t,color) {
        if(t<=0 || t>=1) return;
        c.save();
        c.globalAlpha=sin(PI*t)**.64;
        for(let i=0;i<21;i++) {
            const a=i*2.4, d=(1-(1-t)**2)*r*(.48+.52*sin(i*1.7)**2);
            const dx=cos(a)*d,dy=sin(a)*d;
            dab(c,x+dx*.82,y+dy*.82+r*t*t*.32,8,2,i%2 ? color : cream,a);
            mark(c,i%3 ? glint : star,x+dx,y+dy+r*t*t*.32,i%3 ? 6 : 11,i%2 ? cream : color,a+t);
        }
        c.restore();
    }
    function friends(c,scene,t,light) {
        const {left,right,center}=scene;
        const jump=sin(PI*ease((light-.52)/.38));
        for(const side of [-1,1]) {
            c.save();
            const arrival=ease((light-(side<0 ? .33 : .42))/.26);
            if(!arrival) { c.restore(); continue; }
            c.translate(center+side*(128+(1-arrival)*46),443);
            c.scale(-side*arrival,arrival);
            c.translate(0,-70);
            dab(c,0,70,66,11,'#10143566');
            DizzyArt.drawCat(c,side===-1 ? left : right,0,-18*jump,164,undefined,t+side*.71);
            c.restore();
        }
        c.save();
        c.globalAlpha=ease((light-.28)/.34);
        const y=305+10*sin(2.2*t)-48*jump;
        glow(c,center,y,80,'#ffc026dc');
        mark(c,star,center,y,27,gold,sin(t)*.28);
        mark(c,star,center,y-2,18,cream,sin(t)*.28);
        for(let i=0;i<4;i++) {
            const a=t+i*PI*.5;
            mark(c,glint,center+cos(a)*44,y+sin(a)*38,6+3*sin(t*4+i),cream);
        }
        c.restore();
    }

    // Keep only the two panoramas needed for transitions in memory.
    const cache=new Map();
    function draw(canvas,index,time,light,reduced=false) {
        if(!cache.has(index)) {
            if(cache.size>=2) cache.delete(cache.keys().next().value);
            cache.set(index,paint(index));
        }
        const scene=cache.get(index);
        const c=canvas.getContext('2d');
        const t=reduced ? 0 : time;
        light=clamp(light);
        const k=canvas.height/H;
        c.save();
        c.translate(canvas.width/2,0);
        c.scale(max(canvas.width/W,k),k);
        c.translate(-W/2,0);
        c.drawImage(scene.paper,0,0);
        const daylight=ease(light/.88);
        if(light<1) {
            c.globalAlpha=1-daylight;
            c.drawImage(scene.shade,0,0);
        }
        c.globalAlpha=.35+.65*daylight;
        for(const move of scene.moving) move(c,t);
        for(const {x,y,s} of scene.smoke) {
            for(let i=0;i<7;i++) {
                const u=(i/7+t*.19)%1;
                c.globalAlpha=.15*sin(PI*u)*light;
                dab(c,x+(25*u+6*sin(12*u+t))*s,y-(6+64*u)*s,6+u*18*s,7+u*9*s,cream);
            }
        }
        for(const {x,y,r} of scene.lights) {
            const on=ease((light-.5*x/W)/.23);
            if(!on) continue;
            c.globalAlpha=on*(.45+.08*sin(t*2+x)+.47*sin(light*PI));
            glow(c,x,y,r*1.9,'#ffae28da');
        }
        c.globalAlpha=1;
        if(light>.28) friends(c,scene,t,light);
        if(!reduced) {
            fireworks(c,491,107,103,(light-.1)/.59,gold);
            fireworks(c,983,135,127,(light-.29)/.6,cyan);
            fireworks(c,731,107,137,(light-.47)/.53,pink);
            c.globalAlpha=.22+.78*daylight;
            for(let i=0;i<40;i++) {
                const x=(i*381.213 + 18*sin(t+i))%W;
                if(scene.snow) dab(c,x,(i*83+t*(18+i%5*4))%H,2+i%3,2+i%3,'#f6fcffca');
                else mark(c,glint,x,84+(i*79)%315+10*sin(t+i),3+3*sin(t*2+i),i%2 ? gold : cream);
            }
        }
        c.restore();
    }
    window.DizzyTownArt = {draw};
})();
