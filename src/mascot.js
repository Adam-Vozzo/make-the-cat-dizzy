// The menu stays put. Only the painted title and the shooting star breathe.
(() => {
    'use strict';
    const { sin, cos, PI } = Math;
    const glint = new Path2D('M0 -1 Q.13 -.17 .83 0 Q.13 .14 0 1 Q-.11 .16 -.83 0 Q-.15 -.15 0 -1');

    function shine(c,x,y,size,angle,color) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.scale(size,size);
        c.fillStyle = color;
        c.fill(glint);
        c.restore();
    }

    // This layer shares the cover canvas's CSS crop, including the extra
    // sky on tablets. The coordinates are from the two different paintings.
    function starlight(layer,portrait) {
        const [w,h,x,y,r] = portrait ? [910,1727,215,767,89] : [1672,941,764,269,141];
        layer.width = Math.ceil(w/2);
        layer.height = Math.ceil(h/2);
        const c = layer.getContext('2d');
        c.scale(layer.width/w,layer.height/h);
        const light = c.createRadialGradient(x,y,0,x,y,r);
        light.addColorStop(0,'#fffbdc');
        light.addColorStop(.38,'#ffcd546f');
        light.addColorStop(1,'#ffae2600');
        c.fillStyle = light;
        c.fillRect(x-r,y-r,r*2,r*2);
        shine(c,x,y,r*.85,-.15,'#fff9df92');
        shine(c,x+r*.51,y-r*.42,r*.16,.16,'#fff8d9');
        shine(c,x-r*.49,y+r*.35,r*.09,.02,'#fff6d9');
    }

    // Grain and a few dry flecks around the two lobes, baked once per paint.
    function heart(paint,shade) {
        const stamp = document.createElement('canvas');
        stamp.width = stamp.height = 160;
        const c = stamp.getContext('2d',{willReadFrequently:true});
        const outline = new Path2D('M79 142 C62 123 11 101 10 59 C10 16 55 3 80 38 C101 4 151 14 149 58 Q150 90 118 116 Q103 129 79 142');
        c.lineJoin = 'round';
        c.lineWidth = 8;
        c.strokeStyle = '#fff2bb';
        c.stroke(outline);
        c.fillStyle = shade;
        c.fill(outline);
        c.fillStyle = paint;
        c.fill(new Path2D('M79 123 C56 111 8 78 12 54 C17 15 55 5 80 38 C98 6 148 13 149 54 Q134 96 79 123'));
        c.fillStyle = '#ffdabe';
        c.fill(new Path2D('M25 59 Q23 32 50 30 Q54 32 47 37 Q37 41 34 55 Q30 63 25 59'));
        shine(c,112,46,17,.12,'#fff9d4');
        const image = c.getImageData(0,0,160,160), ink = image.data;
        const source = ink.slice();
        let seed = 117;
        for (let i=0; i<ink.length; i+=4) {
            seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
            const delta = ((seed>>>5)%3-1) + ((seed>>>12)%3-1)*160;
            const j = i + delta*((seed&3) ? 4 : 8);
            const grain = ((seed>>>24)-128)*.19;
            for (let k=0; k<3; k++) ink[i+k] = source[j+k]+grain;
            ink[i+3] = source[j+3];
        }
        c.putImageData(image,0,0);
        return stamp;
    }

    function create(button,logo) {
        const portrait = matchMedia('(orientation: portrait)');
        const sky = document.createElement('div');
        const star = document.createElement('canvas');
        sky.style.cssText = 'position:absolute;inset:0;pointer-events:none';
        sky.append(star);
        document.querySelector('.cover').append(sky);
        const burst = document.createElement('canvas');
        burst.width = burst.height = 640;
        burst.setAttribute('aria-hidden','true');
        burst.style.cssText = 'position:absolute;pointer-events:none;left:50%;top:22%;width:clamp(158px,min(48vw,43vh),430px);transform:translate(-50%,-74%)';
        const c = burst.getContext('2d');
        c.setTransform(2,0,0,2,320,474);
        const taps = [];
        let float, pulse, paints, frame, count = 0;

        function clear() {
            cancelAnimationFrame(frame);
            frame = 0;
            taps.length = 0;
            burst.remove();
        }

        function motion(reduced) {
            if (reduced) {
                float?.cancel();
                pulse?.cancel();
                float = pulse = null;
                sky.hidden = true;
                clear();
            } else if (!float) {
                clear();
                sky.hidden = false;
                starlight(star,portrait.matches);
                const timing = { duration:2600, iterations:Infinity, easing:'ease-in-out', direction:'alternate' };
                float = logo.animate([
                    {transform:'translateY(0) rotate(0deg)'},
                    {transform:'translateY(-1.65%) rotate(-.65deg)'}
                ],timing);
                pulse = star.animate({opacity:[0,.68]},{...timing,duration:1580});
            }
        }
        portrait.addEventListener('change',() => { if (float) starlight(star,portrait.matches); });

        function stamp(index,x,y,size,tilt) {
            c.save();
            c.translate(x,y);
            c.rotate(tilt);
            c.drawImage(paints[index],-size/2,-size/2,size,size);
            c.restore();
        }

        function draw(now) {
            c.clearRect(-160,-237,320,320);
            while (taps.length && now-taps[0].start>=1150) taps.shift();
            if (!taps.length) return clear();
            for (const {start,n,still} of taps) {
                const u = Math.max(0,now-start)/1150;
                c.globalAlpha = Math.min(1,(1-u)*4);
                if (still) {
                    stamp(0,0,-43,72,-.09);
                    continue;
                }
                const side = n%2 ? -1 : 1;
                const pop = Math.min(1,u*5);
                const travel = 1-(1-u)**2;
                for (let i=0; i<12; i++) {
                    const a = (i+n*.23)*PI/6;
                    const d = (52+29*sin(i*7+n))*(1-(1-pop)**2)+u*22;
                    const r = (i%3 ? 7 : 13)*sin(PI*Math.min(1,u*1.55));
                    shine(c,d*cos(a),d*sin(a)*.78-60*u,r,a+u,i%2 ? '#ffdc54' : '#fff8ce');
                }
                for (const s of [-1,1]) {
                    const delay = s===side ? .04 : .1;
                    const f = Math.max(0,(u-delay)/(1-delay));
                    const spread = 1-(1-f)**4;
                    const x = s*(76*spread+8*sin(8*f+n));
                    const y = -(s===side ? 99 : 74)*spread-32*f;
                    stamp(s===side ? 1 : 2,x,y,(s===side ? 43 : 33)*Math.min(1,f*7),.4*s+.18*sin(10*f));
                }
                const size = 81*Math.min(1,pop*1.8)*(1+.26*sin(pop*PI*2)*sin(pop*PI));
                stamp(n%3,side*(17*travel+8*sin(u*8)),-49*pop-105*travel,size,.19*side*sin(7*u));
            }
            frame = requestAnimationFrame(draw);
        }

        function pet(reduced) {
            paints ||= [heart('#ff475d','#ce2342'),heart('#ff81b3','#e44472'),heart('#ff7763','#ef423c')];
            if (reduced) taps.length = 0;
            if (taps.length===4) taps.shift();
            taps.push({start:performance.now(),n:count++,still:reduced});
            if (!frame) {
                button.append(burst);
                draw(performance.now());
            }
        }
        return { motion, pet, clear };
    }

    window.DizzyMascot = { create };
})();
