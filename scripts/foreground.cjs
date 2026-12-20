// Rebuild the foreground opacity masks after scripts/garden.cjs whenever
// the shipped paintings or animated cutouts change. Each mask stores only
// the contour of the stationary leaves and props beneath the moving parts.
const sharp = require('sharp');
global.window = globalThis;
require('../src/roots.js');
require('../src/worlds.js');

async function mask(id, atlas) {
    const image = sharp('assets/' + id + '.webp');
    const {width:w, height} = await image.metadata();
    const h = Math.ceil((id === 'reef' ? .44 : .34) * height), top = height - h;
    const n = w*h;
    const pixels = await image.extract({left:0, top, width:w, height:h}).removeAlpha().raw().toBuffer();
    // Reconstruct Breeze's plate. This keeps old petal silhouettes from
    // showing up when a nod or a gust reveals the paint behind a blossom.
    for (const [x,y,width,tall,u,v] of DizzyRoots[id]) {
        for (let j=Math.max(0,top-y); j<tall; j++) for (let i=0; i<width; i++) {
            const src = (u+i+(v+j)*atlas.info.width)*4;
            if (!atlas.data[src+3]) continue;
            const dst = (x+i+(y-top+j)*w)*3;
            for (let k=0; k<3; k++) pixels[dst+k] = atlas.data[src+k];
        }
    }
    // A little smoothing separates paper grain from thin stems. Sample the
    // open field above the tallest plants to identify that location's ink.
    const rgb = await sharp(pixels,{raw:{width:w,height:h,channels:3}}).blur(.8).raw().toBuffer();
    const background = [0,1,2].map(k => {
        const values = [];
        for (let i=0; i<12*w; i+=3) values.push(rgb[3*i+k]);
        values.sort((a,b)=>a-b);
        return values[Math.floor(values.length/2)];
    });
    const contrast = new Uint8Array(n);
    for (let p=0; p<n; p++) {
        const r=rgb[p*3]-background[0], g=rgb[p*3+1]-background[1], b=rgb[p*3+2]-background[2];
        contrast[p]=Math.min(255,Math.max(r,g,b,0)-Math.min(r,g,b,0));
    }
    // Grow from the bottom edge. Isolated stars, grass marks and playfield
    // decoration above the fringe stay behind the cats.
    const solid = new Uint8Array(n), queue=[];
    function add(p) {
        if (solid[p] || contrast[p] < 19) return;
        solid[p] = 1;
        queue.push(p);
    }
    for (let p=n-8*w; p<n; p++) add(p);
    for (const p of queue) {
        const x=p%w;
        for (let dy=-2; dy<=2; dy++) {
            if (p+dy*w<0 || p+dy*w>=n) continue;
            for (let dx=Math.max(-x,-2); dx<=Math.min(2,w-1-x); dx++) add(p+dy*w+dx);
        }
    }
    // Fill small pinholes punched by flecks of field-colored pigment.
    const seen = new Uint8Array(n);
    for (let i=0; i<n; i++) {
        if (solid[i] || seen[i]) continue;
        const hole = [i];
        seen[i]=1;
        let open=false;
        for (const p of hole) {
            if (p<w || p%w===0 || p%w===w-1) open=true;
            for (const q of [p-1,p+1,p-w,p+w]) {
                if (q<0 || q>=n || seen[q] || solid[q]) continue;
                seen[q]=1;
                hole.push(q);
            }
        }
        if (!open && hole.length<500) for (const p of hole) solid[p]=1;
    }
    const out = Buffer.alloc(n*4);
    for (let p=0; p<n; p++) {
        if (!solid[p]) continue;
        // Fade the thin antialiased boundary into the actual painting.
        // Otherwise each head of a mushroom would show a dark hard rim.
        const edge=!solid[p-1] || !solid[p+1] || !solid[p-w] || !solid[p+w];
        out[p*4+3]=edge ? Math.min(255,Math.max(0,contrast[p]-20)*4) : 255;
    }
    await sharp(out,{raw:{width:w,height:h,channels:4}}).webp({lossless:true,effort:6})
        .toFile('assets/edge-'+id+'.webp');
}

async function compile() {
    const atlas = await sharp('assets/roots.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for (const [id] of DizzyWorlds.scenes) await mask(id,atlas);
}
compile().catch(error=>{console.error(error);process.exitCode=1});
