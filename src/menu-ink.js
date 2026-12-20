// A practice stroke on the title screen. The input owner supplies viewport
// coordinates and the equipped ink at the start of each gesture.
(() => {
    'use strict';

    const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);

    function create(canvas) {
        const c = canvas.getContext('2d');
        const points = [];
        let paint, ink, reduced, width, height, limit;
        let frame, started, released, length;

        function clear() {
            cancelAnimationFrame(frame);
            frame = 0;
            if (points.length) c.clearRect(0,0,width,height);
            points.length = 0;
            canvas.style.opacity = '';
        }

        function draw(now) {
            frame = 0;
            if (released !== null) {
                // The pointer is already gone. Fade the finished painting as
                // one layer, keeping overlapping strokes the same brightness.
                const left = 1 - (now-released)/145;
                if (left <= 0) return clear();
                canvas.style.opacity = left * left;
            } else {
                c.clearRect(0,0,width,height);
                paint(points, ink, reduced ? 0 : (now-started)/1000, true);
            }
            if (!reduced) frame = requestAnimationFrame(draw);
        }

        function start(x,y,id,still) {
            clear();
            width = canvas.clientWidth || innerWidth;
            height = canvas.clientHeight || innerHeight;
            const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4e6/(width*height)));
            const w = Math.round(width*scale), h = Math.round(height*scale);
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
            c.setTransform(w/width,0,0,h/height,0,0);
            paint ||= DizzyRenderer.createTrailPainter(c);
            ink = id;
            reduced = still;
            length = 0;
            limit = Math.min(3600,2*Math.hypot(width,height));
            points.push({x,y});
            started = performance.now();
            released = null;
            draw(started);
        }

        function move(x,y) {
            if (!points.length || released !== null) return;
            // Keep the tip exactly under the finger while merging tiny
            // samples from high-rate styluses into a single short segment.
            if (points.length > 1) {
                const d = distance(points.at(-2),points.at(-1));
                if (d < 2) {
                    points.pop();
                    length -= d;
                }
            }
            const tip = {x,y};
            length += distance(points.at(-1),tip);
            points.push(tip);
            // A long scribble should keep its newest loops and all of their
            // decorations, even if the player never lifts their finger.
            while (points.length > 768 || length > limit) {
                const [a,b] = points;
                const d = distance(a,b);
                if (points.length <= 768 && length-limit < d) {
                    const k = (length-limit)/d;
                    a.x += (b.x-a.x)*k;
                    a.y += (b.y-a.y)*k;
                    length = limit;
                } else {
                    length -= d;
                    points.shift();
                }
            }
            if (!frame) frame = requestAnimationFrame(draw);
        }

        function end() {
            if (!points.length || released !== null) return;
            if (reduced || points.length < 2) return clear();
            released = performance.now();
            c.clearRect(0,0,width,height);
            paint(points,ink,(released-started)/1000,false);
        }

        return { start, move, end, clear };
    }

    window.DizzyMenuInk = { create };
})();
