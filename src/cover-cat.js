// The two cover paintings have slightly different crops. Rig the face in
// the landscape painting's coordinates, using the displayed canvas bounds
// to aim both eyes at the same point on a phone, tablet or desktop.
(() => {
    'use strict';
    const {sin, PI} = Math;
    const clamp = v => Math.max(0,Math.min(1,v));
    const ease = v => clamp(v)**2*(3-2*clamp(v));
    const rect = {
        cover:    {left:900,top:120,scaleX:1,scaleY:1},
        portrait: {left:302.3,top:684.5,scaleX:.617,scaleY:.608},
    };
    const eyes = [
        {x:1052,y:339,px:1044,py:328,rx:17,ry:15,angle:.27,
            socket:new Path2D('M1060 299 C1098 296 1096 338 1068 364 C1037 392 1002 379 1020 337 Q1033 308 1060 299Z'),
            pupil:new Path2D('M1060 300 C1074 304 1065 328 1052 342 C1035 361 1016 360 1022 336 Q1036 305 1060 300Z')},
        {x:1183,y:382,px:1166,py:367,rx:22,ry:18,angle:.37,
            socket:new Path2D('M1181 336 C1211 333 1234 358 1230 386 C1226 413 1203 431 1175 427 C1149 424 1130 404 1138 377 Q1148 342 1181 336Z'),
            pupil:new Path2D('M1179 337 C1202 337 1194 369 1177 384 C1154 406 1130 396 1144 363 Q1158 342 1179 337Z')},
    ];
    function ear(x,y,tip,endX,endY) {
        return {x,y,path:new Path2D(`M${x} ${y} ${tip} L${endX} ${endY}Z`),angle:Math.atan2(endY-y,endX-x)};
    }
    const leftEar=ear(1000,291,'Q1043 204 1104 154 L1130 135 Q1144 123 1169 144',1210,245);
    const rightEar=ear(1204,268,'Q1306 150 1395 150 Q1414 277 1322 428',1322,428);
    const star = new Path2D('M1114 300 L1108 275 L1137 277 L1160 263 L1168 288 L1188 302 L1169 315 L1164 340 L1142 326 L1106 331Z');
    const mouth = new Path2D('M1055 386 Q1087 381 1128 397 L1104 450 Q1060 481 1054 441Z');

    function layer(w,h) {
        const canvas = document.createElement('canvas');
        canvas.width=w;
        canvas.height=h;
        return canvas;
    }

    // Use the original fur, iris, pupils and highlights as pigments. No
    // pixel readback is needed, including when opened straight from disk.
    function prepare(source,area) {
        const paper=layer(520,440);
        paper.getContext('2d').drawImage(source,area.left,area.top,520*area.scaleX,440*area.scaleY,0,0,520,440);
        function pigment(x,y,w,h) {
            // Mirror the sample at the borders to avoid hard tile seams.
            const tile=layer(w*2,h*2),ctx=tile.getContext('2d');
            for (const sx of [-1,1]) for (const sy of [-1,1]) {
                ctx.setTransform(sx,0,0,sy,w,h);
                ctx.drawImage(paper,x-900,y-120,w,h,0,0,w,h);
            }
            return paper.getContext('2d').createPattern(tile,'repeat');
        }
        const fur=pigment(1234,383,24,31), amber=pigment(1195,365,22,30);
        // Shear along each ear's own base. The last edge of the clip sits
        // on that axis, so every brush mark at the brow stays registered.
        function flickEar(c,{path,x,y,angle},flick) {
            c.save();
            c.translate(x,y);
            c.rotate(angle);
            c.transform(1,0,flick,1,0,0);
            c.rotate(-angle);
            c.translate(-x,-y);
            c.clip(path);
            c.drawImage(paper,900,120);
            c.restore();
        }
        // Stamp the happy eyelids with a broken crayon edge. The flecks
        // stay fixed as the painted arc closes and opens.
        const smile=layer(80,52);
        const lidPaint=smile.getContext('2d');
        lidPaint.translate(40,26);
        lidPaint.fillStyle=amber;
        for (let i=0;i<=88;i++) {
            const t=i/44-1, x=30*t, y=21*t*t-11;
            const r=7.8-4.6*t*t+.8*sin(i*i*.78);
            lidPaint.beginPath();
            lidPaint.arc(x,y+.55*sin(i*97),r,0,2*PI);
            lidPaint.fill();
            const side=i%2 ? 1 : -1;
            lidPaint.fillRect(x-.5-.58*t*side*r,y-.5+side*r*.85,1.6,1.8);
        }
        function part(c,path,x,y,dx,dy,angle,sx=1,sy=sx) {
            c.save();
            c.translate(x+dx,y+dy);
            c.rotate(angle);
            c.scale(sx,sy);
            c.translate(-x,-y);
            c.clip(path);
            c.drawImage(paper,900,120);
            c.restore();
        }
        function eye(c,e,lookX,lookY,mix,lid) {
            c.save();
            c.fillStyle=fur;
            c.strokeStyle=fur;
            c.lineWidth=12;
            c.fill(e.socket);
            c.stroke(e.socket);
            if (lid<.98) {
                c.save();
                c.translate(e.x,e.y);
                c.rotate(e.angle);
                c.scale(1,1-lid);
                c.rotate(-e.angle);
                c.translate(-e.x,-e.y);
                c.clip(e.socket);
                c.fillStyle=amber;
                c.fillRect(e.x-54,e.y-54,108,108);
                part(c,e.pupil,e.px,e.py,mix*(e.x-e.px+e.rx*lookX),mix*(e.y-e.py+e.ry*lookY),0);
                c.restore();
            }
            if (lid>.35) {
                c.translate(e.x,e.y-3*lid);
                c.rotate(e.angle);
                const s=e.rx/21;
                c.scale(s,lid*s);
                c.globalAlpha=clamp((lid-.35)*2);
                c.drawImage(smile,-40,-26);
            }
            c.restore();
        }
        return (c,lookX,lookY,mix,lid,bounce,twitch) => {
            if (bounce) {
                // Hinge the ears at the brow. A second, smaller flick settles
                // after the cheeks relax and the forehead star bobs down.
                flickEar(c,leftEar,twitch*.14);
                flickEar(c,rightEar,-twitch*.15);
                part(c,star,1145,300,0,-2*bounce,-.08*bounce,1+.14*bounce);
                part(c,mouth,1088,391,0,0,.04*bounce,1+.15*bounce,1+.11*bounce);
            }
            for(const e of eyes) eye(c,e,lookX,lookY,mix,lid);
            for(const [x,y,rx,ry] of [[1000,386,22,23],[1197,454,30,23]]) {
                const patch=new Path2D();
                patch.ellipse(x,y,rx,ry,0,0,2*PI);
                part(c,patch,x,y,0,-4*bounce,0,1+.16*bounce);
            }
        };
    }

    function create(source) {
        const canvas=layer(520,440);
        canvas.id='cover-face';
        canvas.setAttribute('aria-hidden','true');
        source.parentElement.after(canvas);
        const c=canvas.getContext('2d');
        c.translate(-900,-120);
        let scene,paint,frame,last,box,sx,sy;
        let lookX=0,lookY=0,targetX=0,targetY=0,mix=0,active=false,petTime=null,still=false;
        function align() {
            const name=source.dataset.ready, area=rect[name];
            if (!area) return false;
            if (scene!==name) {
                scene=name;
                paint=prepare(source,area);
            }
            const view=source.getBoundingClientRect();
            sx=view.width/source.width*area.scaleX;
            sy=view.height/source.height*area.scaleY;
            box={left:view.left+view.width/source.width*area.left,top:view.top+view.height/source.height*area.top};
            Object.assign(canvas.style,{left:box.left+'px',top:box.top+'px',width:sx*520+'px',height:sy*440+'px'});
            return true;
        }
        function reset() {
            cancelAnimationFrame(frame);
            active=false;
            frame=last=mix=0;
            petTime=null;
            canvas.hidden=true;
        }
        function tick(now) {
            frame=0;
            const delta=last ? Math.min(60,now-last) : 16;
            last=now;
            const follow=still ? 1 : 1-Math.exp(-delta/43);
            lookX+=(targetX-lookX)*follow;
            lookY+=(targetY-lookY)*follow;
            mix+=((active?1:0)-mix)*follow;
            const age=petTime===null ? 2 : (now-petTime)/1000;
            if (!active && mix<.01 && age>=.87) return reset();
            const lid=still ? Number(age<.72) : ease(age/.11)*(1-ease((age-.52)/.19));
            const bounce=still ? 0 : ease(age/.16)*(1-ease((age-.42)/.43))*(.82+.18*sin(age*16));
            const flick=bounce*(.85+.34*sin(21*age));
            c.clearRect(900,120,520,440);
            paint(c,lookX,lookY,mix,lid,bounce,flick);
            canvas.hidden=false;
            if (age<.87 || Math.abs(mix-Number(active))>.008 || Math.abs(targetX-lookX)+Math.abs(targetY-lookY)>.008)
                frame=requestAnimationFrame(tick);
        }
        function follow(x,y,reduced) {
            if (!active && !align()) return;
            still=reduced;
            active=true;
            petTime=null;
            const dx=(x-box.left)/sx-216, dy=(y-box.top)/sy-240;
            const d=Math.hypot(dx,dy,66);
            targetX=dx/d;
            targetY=dy/d;
            if (!frame) frame=requestAnimationFrame(tick);
        }
        function release() {
            if (!active) return;
            active=false;
            if (still) reset();
            else if (!frame) frame=requestAnimationFrame(tick);
        }
        function pet(reduced) {
            if (!align()) return;
            reset();
            still=reduced;
            petTime=performance.now();
            tick(petTime);
        }
        reset();
        return { follow, release, reset, pet };
    }
    window.DizzyCoverCat={create};
})();
