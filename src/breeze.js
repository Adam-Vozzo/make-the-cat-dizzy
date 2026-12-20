// Restore the source texture of each part with the alpha of its hidden
// backing paint. A pixel belongs either to one moving part or to the plate.
(() => {
    'use strict';
    const atlas = new Image();
    atlas.src = 'assets/roots.webp';
    // A failed mask download leaves the intact foreground in place.
    const ready = atlas.decode().then(() => true, () => false);
    const { sin, cos } = Math;
    function paper(w,h) {
        const tile = document.createElement('canvas');
        tile.width = w;
        tile.height = h;
        return tile.getContext('2d', {willReadFrequently:true});
    }
    async function create(image, scene, edge) {
        if (!await ready) return () => {};
        const rows = DizzyRoots[scene];
        const width = image.naturalWidth, height = image.naturalHeight;
        const y0 = Math.min(...rows.map(row => row[1])) - 18;
        const base = paper(width,height - y0);
        base.drawImage(image,0,-y0);
        const parts = rows.map(([x,y,w,h,u,v,bend,joint],i) => {
            const part = paper(w,h);
            part.drawImage(image,-x,-y);
            part.globalCompositeOperation = 'destination-in';
            part.drawImage(atlas,u,v,w,h,0,0,w,h);
            base.drawImage(atlas,u,v,w,h,x,y-y0,w,h);
            // The root stays planted and a supple neck carries the bloom.
            // Flexibility depends on the stem length and exposed plant area.
            const hanging = joint !== undefined;
            const root = hanging ? y : Math.min(height + 12, y + h * 1.32);
            const nx = joint ?? Math.round(w * .5), ny = Math.round(h * .64);
            const length = root-y-ny;
            const phase = (x+nx) / width * 8.6 + .2 * sin(i*31);
            return {sprite:part.canvas, x:x+nx, nx, ny, length, root, phase, bend, hanging};
        });
        let dirty = true;
        function drawParts(c) {
            for (const p of parts) {
                c.save();
                c.translate(p.cx, p.cy);
                c.rotate(p.nod);
                c.drawImage(p.sprite,-p.nx,-p.ny);
                c.restore();
            }
        }
        function garden(c,t) {
            c.drawImage(base.canvas,0,y0);
            const amplitude = Math.min(1,t*1.5);
            for (const p of parts) {
                const phase = p.phase;
                const wind = .68 * sin(1.65*t-phase) + .23 * sin(2.54*t-phase*1.3) +
                    .27 * cos(.73*t-phase*.47);
                const tilt = wind * amplitude * p.bend / 1000;
                p.nod = p.hanging ? tilt : .43 * tilt + amplitude * .013 * sin(2.06*t-phase-.4);
                p.cx = p.x + p.length*sin(tilt);
                p.cy = p.root - p.length*cos(tilt);
            }
            drawParts(c);
            dirty = true;
        }
        if (edge) {
            // Combine stationary contours with the exact same flower cutouts
            // and pivots as the last visible frame. Only their alpha matters.
            let matte;
            garden.mask = () => {
                if (!matte) matte = paper(width,edge.naturalHeight);
                if (dirty) {
                    matte.globalCompositeOperation = 'copy';
                    matte.drawImage(edge,0,0);
                    matte.globalCompositeOperation = 'source-over';
                    matte.save();
                    matte.translate(0,edge.naturalHeight-height);
                    drawParts(matte);
                    matte.restore();
                    dirty = false;
                }
                return matte.canvas;
            };
            // For phones, lift the moving plants off the painting and tip
            // the two ends gently down into the bottom corners. The screen
            // edge hides their roots. Each flower keeps its native shape.
            let blooms, taper;
            const h = edge.naturalHeight;
            garden.corners = t => {
                if (!blooms) {
                    blooms = paper(width,h);
                    taper = blooms.createLinearGradient(0,0,width,0);
                    for (const at of [0,.205,.795,1]) taper.addColorStop(at,'black');
                    for (const at of [.29,.71]) taper.addColorStop(at,'transparent');
                }
                blooms.save();
                blooms.translate(0,h-height);
                // Some shrubs and mushrooms stand taller than the flowers.
                if (y0 > height-h) blooms.drawImage(image,0,height-h,width,h,0,height-h,width,h);
                garden(blooms,t);
                blooms.restore();
                blooms.globalCompositeOperation = 'destination-in';
                blooms.drawImage(garden.mask(),0,0);
                blooms.fillStyle = taper;
                blooms.fillRect(0,0,width,h);
                blooms.globalCompositeOperation = 'source-over';
            };
            garden.drawCorners = (c,w,viewHeight) => {
                const scale = Math.min(w*.83,viewHeight*.7)/height;
                const tilt = scene === 'reef' ? .37 : .206;
                for (const right of [false,true]) {
                    c.save();
                    c.translate(right ? w : 0,viewHeight);
                    c.scale(scale,scale);
                    c.translate((right ? 1 : -1)*sin(tilt)*h,0);
                    c.rotate(right ? -tilt : tilt);
                    const x = right ? width/2 : 0;
                    c.drawImage(blooms.canvas,x,0,width/2,h,-x,-h,width/2,h);
                    c.restore();
                }
            };
        }
        return garden;
    }
    window.DizzyBreeze = {create};
})();
