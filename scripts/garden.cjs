// Build the scenery rig from the *shipped* WebPs. Each atlas tile holds
// the binary silhouette of an original bloom, leaf or seed head. The RGB
// underneath is the paint that would be revealed as it swings to one side.
// Keep the color of the moving part in the source painting so its texture
// never takes a second compression pass.
const sharp = require('sharp');
const fs = require('node:fs');

const originals = ['meadow','grove','afterglow','moon','cover','portrait'];
const chapters = ['mill','orchard','fair','brook','lantern','willow','mesa','canyon',
    'summit','dunes','beacon','reef','snow','aurora','observatory','eclipse'];

// These six drooping petals blend into the snow behind them. Limit the
// selection to the bell at each stem tip and pivot at its green cap.
const snowdrops = [
    [212,582,254,613,239], [277,569,311,599,289],
    [591,603,624,632,614], [648,588,682,618,659],
    [890,563,926,595,918], [925,581,960,614,946],
];

function pigment(scene, r, g, b) {
    // Local palettes keep the carpet, rocks, shell fragments and mushrooms
    // fixed. Split the differently colored inks before finding components.
    if (scene === 'snow') return r>96 && r>g*.89 && r>b*.59 && g>85 ? 1 : 0;
    if (scene === 'reef') return r > 158 && b > g+31 ? 1 : g > 106 && r > b*1.35 && b < 112 ? 2 : 0;
    if (scene === 'aurora') return r > 160 && g > 122 && b > 159 ? 1 : 0;
    if (scene === 'moon') {
        if (r < 103 || r < g*.94 || r < b*.45) return 0;
        return b > r*1.15 ? 3 : g < r*.7 ? 4 : 1;
    }
    if (scene === 'afterglow' && b > 142 && r > 109 && r < b*1.04) return 2;
    if (scene === 'dunes') return r>135 && b>g*1.05 ? 1 : r>161 && g>123 && b<143 ? 2 : 0;
    if (scene === 'beacon') return r>134 && b>g*1.05 ? 1 : 0;
    if (scene === 'brook' && r>140 && g<128 && b<105) return 0;
    if (scene === 'summit') return r>152 && g<112 && b<85 ? 1 : 0;
    if (['cover','portrait','meadow','mill','fair','brook','grove','lantern'].includes(scene) &&
        g > 102 && g > b*1.25 && g > r*1.02) return 2;
    if (['cover','portrait','meadow','grove','fair'].includes(scene)) {
        if (b>150 && b>g*1.65 && r>50) return 3;
        if (r>145 && g<.48*r && b<120) return 4;
    }
    if (r>143 && (r>g*.89 || g>162) && (r>b*.71 || scene === 'willow')) return 1;
    return 0;
}

async function decompose(scene) {
    const image = sharp('assets/'+scene+'.webp');
    const {width:w,height} = await image.metadata();
    const h = Math.ceil(height * (scene === 'portrait' ? .11 : .31));
    const pixels = await image.extract({left:0,top:height-h,width:w,height:h}).removeAlpha().raw().toBuffer();
    const n = w*h, type = new Uint8Array(n), group = new Uint16Array(n);
    const pieces = [];
    for (let i=0; i<n; i++) {
        const color = pigment(scene,pixels[i*3],pixels[i*3+1],pixels[i*3+2]);
        if (scene==='snow' && color) {
            const x=i%w, y=Math.floor(i/w)+height-h;
            if (!snowdrops.some(([l,t,r,b])=>x>=l && x<r && y>=t && y<b)) continue;
        }
        type[i] = color;
    }
    // Group close pastel flecks while retaining the dry edges of each petal.
    function neighbors(p, range, visit) {
        const x = p%w, y = Math.floor(p/w);
        for (let dy=Math.max(-range,-y);dy<=Math.min(range,h-1-y);dy++)
            for (let dx=Math.max(-range,-x);dx<=Math.min(range,w-1-x);dx++)
                visit(p+dx+dy*w);
    }
    for (let i=0; i<n; i++) {
        const color = type[i];
        if (!color) continue;
        let x0=w,x1=0,y0=h,y1=0;
        const ids = [i];
        type[i]=0;
        for (const p of ids) {
            const x=p%w,y=Math.floor(p/w);
            x0=Math.min(x,x0); x1=Math.max(x,x1);
            y0=Math.min(y,y0); y1=Math.max(y,y1);
            neighbors(p,2,q=>{
                if (type[q]===color) {
                    ids.push(q);
                    type[q]=0;
                }
            });
        }
        const width=x1-x0+1, tall=y1-y0+1;
        if (width<13 || tall<11 || width>w*.16 || x1>w-3 || x0<3 ||
            ids.length<160 || y0===0 || y0>h-19) continue;
        if (scene === 'brook' && color===1 && pixels[i*3+2]<125) continue;
        // Keep the star trail, paws and the two grass marks in the playfield still.
        if (scene === 'cover' && x0>600 && x1<1520 && y0+height-h<780) continue;
        if (scene === 'grove' && x0>220 && x1<1220 && y1+height-h<800) continue;
        if (scene === 'moon' && width>220) continue;
        const bend = scene==='snow' ? 155 : scene==='reef' ? 66 : scene==='moon' ? 64 :
            color===2 ? 112 : tall>90 ? 82 : 104;
        const joint = scene==='snow' ? snowdrops.find(([l,,r])=>x0>=l && x0<r)[4] : null;
        pieces.push({scene,ids,bend,x0,y0,x1,y1,joint});
    }
    // Keep the seed head and petals together even when they use different inks.
    pieces.sort((a,b)=>b.ids.length-a.ids.length);
    for (let i=pieces.length-1;i>0;i--) {
        const p=pieces[i];
        const area=(p.x1-p.x0+1)*(p.y1-p.y0+1);
        const host=pieces.find((a,j)=>j<i &&
            Math.max(0,Math.min(p.x1,a.x1)-Math.max(p.x0,a.x0)+1) *
            Math.max(0,Math.min(p.y1,a.y1)-Math.max(p.y0,a.y0)+1) > area*.63);
        if (!host) continue;
        for (const q of p.ids) host.ids.push(q);
        pieces.splice(i,1);
    }
    for (const [i,part] of pieces.entries()) {
        for (const p of part.ids) group[p]=i+1;
    }
    // Allow a narrow fringe to follow the color. This also covers dark seeds
    // inside a flower. Fill larger enclosed gaps by scanning from the outside.
    for (const [i,part] of pieces.entries()) {
        for (const p of part.ids) neighbors(p,1,q=>{ if (!group[q]) group[q]=i+1; });
    }
    const seen = new Uint8Array(n);
    for (let p=0;p<n;p++) {
        if (group[p] || seen[p]) continue;
        const hole = [p];
        seen[p]=1;
        let owner=0, edge=false;
        for (const a of hole) {
            if (!a || a%w===0 || a%w===w-1 || a<w || a>=n-w) edge=true;
            for (const b of [a-1,a+1,a-w,a+w]) {
                if (b<0 || b>=n) continue;
                if (group[b]) {
                    if (owner && group[b]!==owner) edge=true;
                    owner=group[b];
                } else if (!seen[b]) {
                    seen[b]=1;
                    hole.push(b);
                }
            }
        }
        if (!edge && hole.length<3700) for (const a of hole) group[a]=owner;
    }
    // Grow the neighboring paint under each cutout, using a few extra texels
    // beyond the fringe to avoid leaking the original color into a moving edge.
    const nearest = new Int32Array(n).fill(-1);
    const queue=[];
    for (let p=0;p<n;p++) {
        if (group[p]) {
            const part=pieces[group[p]-1];
            const x=p%w,y=Math.floor(p/w);
            part.left=Math.min(part.left??w,x);
            part.top=Math.min(part.top??h,y);
            part.right=Math.max(part.right??0,x);
            part.bottom=Math.max(part.bottom??0,y);
            continue;
        }
        nearest[p]=p;
        if (group[p-1] || group[p+1] || group[p-w] || group[p+w]) queue.push(p);
    }
    for (const p of queue) {
        for (const q of [p-1,p+1,p-w,p+w]) {
            if (nearest[q]!==-1 || Math.abs(q%w - p%w)>1) continue;
            nearest[q]=nearest[p];
            queue.push(q);
        }
    }
    for (const [i,part] of pieces.entries()) {
        const {left,top,right,bottom}=part;
        const width=right-left+1, tall=bottom-top+1;
        part.rect=[left,top+height-h,width,tall];
        part.buffer=Buffer.alloc(width*tall*4);
        for (let y=0;y<tall;y++) for (let x=0;x<width;x++) {
            const p=(top+y)*w+left+x;
            if (group[p]!==i+1) continue;
            const s=nearest[p], d=(y*width+x)*4;
            const dx=Math.sign(s%w - p%w), dy=Math.sign(Math.floor(s/w) - Math.floor(p/w));
            const q=s+(dx+w*dy)*(2+(p*7%3));
            const k=(q>=0 && q<n && !group[q] && Math.abs(q%w-s%w)<6 ? q : s)*3;
            part.buffer.set([pixels[k],pixels[k+1],pixels[k+2],255],d);
        }
        delete part.ids;
    }
    console.log(scene, pieces.length, 'parts');
    return pieces;
}

async function compile() {
    const pieces = [];
    const rows = {};
    for (const id of [...originals,...chapters]) {
        rows[id]=[];
        pieces.push(...await decompose(id));
    }
    pieces.sort((a,b)=>b.rect[3]-a.rect[3]);
    const width=2048, tiles=[];
    let x=0,y=0,tall=0;
    for (const {rect,scene,buffer,bend,joint} of pieces) {
        const [, ,w,h] = rect;
        if (x+w>width) {x=0;y+=tall+2;tall=0;}
        const row = [...rect,x,y,bend];
        if (joint) row.push(joint - rect[0]);
        rows[scene].push(row);
        tiles.push({input:buffer,raw:{width:w,height:h,channels:4},left:x,top:y});
        x+=w+2;
        tall=Math.max(tall,h);
    }
    await sharp({create:{width,height:y+tall,channels:4,background:'#00000000'}})
        .composite(tiles).webp({quality:84,alphaQuality:100,effort:6}).toFile('assets/roots.webp');
    const entries=Object.entries(rows).map(([name,data])=>'    '+name+': '+JSON.stringify(data)+',');
    fs.writeFileSync('src/roots.js','// Generated by scripts/garden.cjs. Each row is source x,y,w,h, tile x,y, bend and optional hanging pivot.\n'+
        'window.DizzyRoots = {\n'+entries.join('\n')+'\n};\n');
}
compile().catch(error=>{ console.error(error); process.exitCode=1; });
