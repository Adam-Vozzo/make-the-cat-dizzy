// Little lacquered treasure box. Paint the pieces on paper once, then pivot
// the lid and its lining around the same hinge when the box springs open.
(() => {
    'use strict';

    const { sin, cos, PI } = Math;
    const gold = '#ffcc3d', lemon = '#ffe676', cream = '#fff6cd', orange = '#ef8228';
    const berry = '#852042', red = '#cf3545', coral = '#fb5848', ink = '#341d49';
    const sparkle = new Path2D('M0 -1 Q.13 -.14 .78 0 Q.12 .13 0 1 Q-.13 .13 -.78 0 Q-.13 -.14 0 -1');
    const star = new Path2D('M-.11 -.94 Q-.02 -1.12 .13 -.92 L.37 -.43 L.9 -.32 Q1.11 -.28 .95 -.09 L.52 .32 L.62 .81 Q.68 1.04 .47 .94 L-.01 .69 L-.52 .96 Q-.71 1.02 -.63 .8 L-.54 .29 L-.93 -.11 Q-1.09 -.28 -.88 -.33 L-.33 -.43Z');
    function mark(c,path,x,y,size,color,angle = 0) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.scale(size,size);
        c.fillStyle = color;
        c.fill(path);
        c.restore();
    }
    function dot(c,x,y,w,h,color,angle = 0) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x,y,w,h,angle,0,2*PI);
        c.fill();
    }
    function glow(c,x,y,r,color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,color.slice(0,7)+'00');
        c.fillStyle = g;
        c.fillRect(x-r,y-r,r*2,r*2);
    }
    // Scatter bits of pastel across each edge. The grain belongs to the
    // moving part, so it stays put even while the lid rocks or the lock pops.
    function paper(x,y,w,h,draw) {
        const sheet = document.createElement('canvas');
        sheet.width = 2*w;
        sheet.height = 2*h;
        const c = sheet.getContext('2d',{willReadFrequently:true});
        c.scale(2,2);
        c.translate(-x,-y);
        c.lineCap = c.lineJoin = 'round';
        function fill(color,path) {
            c.fillStyle = color;
            c.fill(new Path2D(path));
        }
        function line(color,width,path) {
            c.strokeStyle = color;
            c.lineWidth = width;
            c.stroke(new Path2D(path));
        }
        function rivet(x,y) {
            dot(c,x,y+1,4.4,4.4,'#c8592c');
            dot(c,x,y-1,4,3.7,lemon);
            dot(c,x-1,y-2,2.1,1.5,cream);
        }
        draw(c,fill,line,rivet);
        const W = sheet.width, H = sheet.height;
        const src = c.getImageData(0,0,W,H).data;
        const print = c.createImageData(W,H), data = print.data;
        let seed = 5611;
        for (let i = 0; i < src.length; i += 4) {
            seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
            const d = (seed & 3) === 0 ? 2 : 1;
            const j = i+4*d*(((seed >>> 6)%3-1) + ((seed >>> 10)%3-1)*W);
            if (!src[j+3]) continue;
            const grain = ((seed >>> 24)-125)*((seed & 16) ? .24 : .09);
            data[i] = src[j]+grain;
            data[i+1] = src[j+1]+grain;
            data[i+2] = src[j+2]+grain;
            data[i+3] = src[j+3];
        }
        c.putImageData(print,0,0);
        return ctx => ctx.drawImage(sheet,x,y,w,h);
    }

    function makePieces() {
        const box = paper(18,119,287,158,(c,fill,line,rivet) => {
            fill(ink,'M27 163 L78 129 L297 129 L291 225 Q291 234 281 240 L247 265 Q241 270 219 269 L48 269 Q34 268 34 255Z');
            fill(berry,'M245 163 L294 132 L288 228 L241 262Z');
            fill('#af283e','M251 170 L286 146 L283 202 L249 228Z');
            fill(coral,'M28 162 L246 161 L242 250 Q190 264 38 256Z');
            fill(red,'M32 201 Q185 226 246 173 L241 256 L38 256Z');
            fill('#ac2541','M36 229 Q142 246 243 218 L241 254 L38 257Z');
            fill('#972541','M30 164 L247 161 L246 181 Q87 184 30 178Z');
            line('#ff8a57',3,'M63 184 Q127 183 193 186 M68 214 Q124 216 152 214');
            line(berry,3,'M37 208 Q116 210 244 207 L287 178 M49 216 Q66 221 78 220 M174 225 L202 225');
            // Rounded, hammered brass corner bands, feet and rim.
            fill(orange,'M35 162 H69 L73 251 L207 251 L209 162 L241 161 L236 265 L49 266 Q37 265 37 254Z');
            fill(gold,'M39 177 L64 177 L68 242 L207 241 L210 173 L233 173 L230 259 Q145 257 44 260Z');
            fill(lemon,'M40 181 L49 182 L52 242 L182 242 L165 247 L42 249Z');
            fill('#ffad28','M230 163 L246 160 L242 255 L229 259Z');
            fill('#d45f28','M245 163 L257 154 L253 235 L282 213 L285 140 L294 135 L289 226 Q288 232 278 239 L242 264Z');
            fill(gold,'M242 242 L286 211 L286 221 L242 254Z');
            line(cream,3,'M41 188 L44 219 M51 245 L87 245 M212 182 L211 199');
            for (const x of [55,221]) {
                rivet(x,190);
                rivet(x,246);
            }
            fill(orange,'M28 161 L76 127 L294 127 L294 139 L244 174 L28 173Z');
            fill(lemon,'M28 160 L76 126 L293 126 L244 163 L28 166Z');
            fill('#7c2440','M48 158 L81 135 L270 135 L238 158Z');
            fill(gold,'M28 162 L244 161 L244 169 L29 171Z');
            line(cream,3.5,'M33 163 L93 163 M179 164 L227 163');
            for (const x of [90,187]) {
                mark(c,sparkle,x,216,13,orange);
                mark(c,sparkle,x,214,12,lemon);
            }
        });
        const lid = paper(14,14,292,158,(c,fill,line,rivet) => {
            // Two little gilt ears grow out of the lid's brass hoops.
            for (const side of [-1,1]) {
                c.save();
                c.translate(156,0);
                c.scale(side,1);
                fill(berry,'M42 64 Q69 30 93 26 Q104 26 98 78Z');
                fill(gold,'M41 63 Q63 33 90 24 Q99 21 95 43 L91 76Z');
                fill('#ff8659','M58 62 Q77 42 86 40 L81 68Z');
                line(cream,3.4,'M60 45 Q71 35 90 28');
                c.restore();
            }
            fill(berry,'M23 159 Q20 55 82 54 L256 53 Q297 53 298 132 L247 166 L27 165Z');
            fill('#b62d44','M227 60 Q284 30 294 129 L242 162Z');
            fill(red,'M26 153 Q23 57 78 55 Q179 51 259 54 Q237 61 244 156Z');
            fill(coral,'M27 133 Q27 58 82 55 L250 55 Q230 72 236 108 Q138 125 27 133Z');
            fill('#ff8961','M34 99 Q46 54 82 55 L238 55 Q194 63 127 63 Q57 65 34 99Z');
            line('#ffaf76',4,'M66 86 Q109 74 206 77 M69 117 L109 117 M167 68 L194 67');
            line('#ca3441',3,'M49 86 Q149 83 224 86 M34 120 Q136 118 235 121');
            line('#ee5646',2.4,'M81 131 Q102 129 116 131 M149 143 L208 140 M151 92 L184 92');
            // Brass wraps around the barrel top. The far end is in shadow.
            fill(orange,'M198 152 Q193 55 240 50 Q295 40 298 123 L289 133 Q282 55 259 62 Q233 65 241 152Z');
            fill(gold,'M199 146 Q196 49 245 50 Q254 49 267 56 Q224 52 231 151Z');
            fill(lemon,'M201 102 Q207 45 254 51 Q230 61 227 88Z');
            fill(orange,'M35 155 Q27 56 79 51 L111 53 Q66 57 71 155Z');
            fill(gold,'M34 150 Q29 46 101 51 Q59 56 65 150Z');
            fill(lemon,'M37 98 Q50 46 98 51 Q74 56 66 82Z');
            line(cream,4,'M46 84 Q58 53 87 53 M39 107 L38 126 M207 86 Q212 64 229 57 M202 119 L202 137');
            fill(orange,'M22 140 L245 141 L295 113 Q299 114 298 132 L246 163 L24 162Z');
            fill(gold,'M22 140 L245 141 L245 155 L24 157Z');
            fill(lemon,'M22 140 L199 142 L181 147 L22 149Z');
            fill('#ffb22c','M245 140 L295 111 L297 123 L246 156Z');
            line(cream,4,'M26 142 L75 142 M175 143 L199 142 M246 142 L267 130');
            for (const x of [50,216]) {
                rivet(x,119);
                rivet(x+8,76);
            }
            for (const [x,y,r,a] of [[141,96,22,-.1],[99,103,9,.18],[180,87,8,.18]]) {
                mark(c,star,x,y+2,r,orange,a);
                mark(c,star,x,y,r,x===141 ? lemon : gold,a);
            }
            line(cream,3.7,'M125 90 L134 89 L139 78');
        });
        const hinge = paper(-56,-8,64,124,(c,fill,line) => {
            fill(berry,'M-51 -1 L-7 -4 Q5 24 -5 76 L-11 111 H-29Z');
            fill(red,'M-46 19 L-11 -1 Q-4 19 -17 77 L-37 89Z');
            fill(orange,'M-14 -1 L-5 -4 Q4 18 -3 68 L-10 111 H-22 Q-10 38 -14 -1');
            line(gold,3,'M-6 4 Q-4 25 -9 57');
        });
        const lining = paper(40,16,256,122,(c,fill,line) => {
            fill(orange,'M50 20 L274 20 L292 131 L78 131Z');
            fill(gold,'M56 24 L267 24 L282 125 L82 125Z');
            fill(berry,'M69 29 L257 29 L270 117 L90 117Z');
            fill('#632252','M77 36 L252 36 L265 107 L95 107Z');
            line(lemon,4,'M59 27 L79 110 M88 126 L241 126');
            for (const [x,y,r] of [[107,62,7],[139,46,4],[218,66,12],[244,51,4],[179,82,7]]) {
                mark(c,sparkle,x,y,r,gold);
            }
        });
        const lock = paper(-52,-52,104,111,(c,fill,line) => {
            dot(c,2,8,45,45,'#5e183a92');
            dot(c,1,3,45,44,'#bb4728');
            dot(c,0,0,45,42,gold);
            fill(orange,'M-45 3 Q-4 22 43 -7 Q42 41 2 43 Q-40 41 -45 3');
            dot(c,0,-1,35,34,lemon);
            dot(c,0,-2,32,31,ink);
            dot(c,0,1,30,28,'#612347');
            line(cream,4,'M-39 -10 Q-35 -29 -15 -35 M-4 -38 L3 -38');
            fill(gold,'M-16 10 Q-17 5 -11 1 C-6 -3 -7 -8 0 -8 C6 -8 7 -2 12 2 C21 11 14 16 8 15 Q0 12 -8 15 Q-16 17 -16 10');
            for (const s of [-1,1]) {
                dot(c,s*7,-17,4.8,6.3,lemon,.17*s);
                dot(c,s*18,-8,4.4,5.9,lemon,.53*s);
            }
            line(cream,2.5,'M-12 7 Q-10 3 -7 2');
        });
        return { box, lid, hinge, lining, lock };
    }

    let pieces;
    function paint(canvas,{ time = 0, open = 0, ready = false, reduced = false } = {}) {
        pieces ||= makePieces();
        const c = canvas.getContext('2d');
        const t = reduced ? 0 : time;
        const p = Math.max(0,Math.min(1,open));
        const bob = ready && !reduced ? 4*sin(3*t)*(1-p) : 0;
        c.save();
        c.clearRect(0,0,canvas.width,canvas.height);
        c.scale(canvas.width/320,canvas.height/320);
        dot(c,155,280,122+bob,13,'#110e384d');
        if (ready || p) glow(c,160,153,155,'#ffb4367a');
        c.transform(1,.055,0,1,0,bob-5);
        pieces.box(c);
        // The lid's front rail moves up and back, exposing its velvet lining.
        const dx = 28*p - 7*sin(PI*p);
        const dy = 132*p;
        const width = 1-.08*p, height = 1-.86*p;
        const cornerX = 24+dx+274*width, cornerY = 163-dy-31*height;
        if (cornerY < 131) {
            c.save();
            c.transform(1,0,(302-cornerX)/110,(131-cornerY)/110,cornerX,cornerY);
            pieces.hinge(c);
            c.restore();
        }
        if (dy>32) {
            c.save();
            c.translate(76,130);
            c.transform(1,0,(28-dx)/110,(dy-32)/110,0,0);
            c.translate(-76,-130);
            pieces.lining(c);
            c.restore();
        }
        c.save();
        c.translate(24+dx,163-dy);
        c.scale(width,height);
        c.translate(-24,-163);
        pieces.lid(c);
        c.restore();
        if (ready || p) {
            c.save();
            c.globalAlpha = Math.min(1,.5+.15*sin(4*t)+p);
            c.translate(138,162);
            c.scale(1,.09+.15*p);
            glow(c,0,0,117,'#fffaa4');
            c.restore();
        }
        if (p>0) {
            c.save();
            c.globalAlpha = Math.min(1,2*p);
            c.translate(157,146);
            c.scale(1,.2+.85*p);
            glow(c,0,-18,143,'#ffbe37');
            glow(c,0,-18,108,'#ffe34f');
            glow(c,0,0,92,'#fffbd8');
            for (let i = 0; i<20; ++i) {
                const u = reduced ? (i*.41)%1 : (t*.53+i*.41)%1;
                const x = sin(i*51)*(51+60*u);
                const y = -u*140;
                const s = (i%4===0 ? 13 : 5)*sin(u*PI);
                mark(c,i%4===0 ? star : sparkle,x,y,s,i%3 ? cream : gold,i*.4+t*.51);
            }
            c.restore();
            // A brief fan of painted paper follows the spring of the lid.
            if (p>.16 && p<1 && !reduced) {
                const flight = (p-.16)/.84;
                const bits = [coral,'#89f6ed',lemon,'#ff9db9'];
                for (let i=0; i<16; i++) {
                    const d = (i%2 ? 1 : -1)*(33+106*((i*17)%19)/19);
                    const lift = 92+37*cos(2.4*i);
                    const s = 3.3*sin(PI*flight);
                    dot(c,160+d*flight*(2-flight),148-lift*sin(PI*flight),s,s*1.8,bits[(i+(i>>2))%4],i+flight*8);
                }
            }
        }
        c.save();
        c.translate(137,163+31*p);
        if (!reduced) c.rotate(sin(p*PI*3)*(1-p)*.41);
        pieces.lock(c);
        c.restore();
        if (ready || p) {
            const flares = [[30,62,15],[288,69,13],[16,195,10],[271,245,13],[96,53,7],[107,137,8]];
            for (const [x,y,r] of flares) {
                const s = r*(.61+.39*sin(t*4+y));
                glow(c,x,y,s*2,'#ffcb4880');
                mark(c,sparkle,x,y,s,cream);
            }
        }
        c.restore();
    }

    window.DizzyChest = { paint };
})();
