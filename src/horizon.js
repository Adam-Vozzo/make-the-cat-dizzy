// Every moving mark is cut from its painting in native pixel coordinates.
// The hidden parts of the horizon are prepared once when a scene is loaded.
// This also works from file:// without reading pixels from a tainted canvas.
(() => {
    'use strict';
    const { sin, cos, PI } = Math;

    function surface(w, h) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        return canvas.getContext('2d', {willReadFrequently:true});
    }

    function polygon(points) {
        const p = new Path2D();
        for (let i = 0; i < points.length; i += 2) p.lineTo(points[i], points[i+1]);
        p.closePath();
        return p;
    }

    // Keep a hard, native-pixel matte, including the loose tooth of the
    // pastel edges. The plate and cutout then own whole, complementary
    // samples. Applying alpha twice would leave a rim of the old silhouette.
    function matte(x, y, w, h, outline, fade = 0, expand = 0) {
        const mask = new Path2D(), probe = surface(1,1);
        probe.lineWidth = expand * 2;
        let seed = 7;
        for (let j = y; j < y + h; j++) {
            let left = null;
            for (let i = x; i <= x + w; i++) {
                let inside = i < x + w && (probe.isPointInPath(outline, i + .5, j + .5) ||
                    expand && probe.isPointInStroke(outline, i + .5, j + .5));
                if (inside && fade) {
                    seed = (1664525 * seed + 1013904223) >>> 0;
                    const a = seed * (2 * PI / 4294967296);
                    inside = probe.isPointInPath(outline, i + fade*cos(a), j + fade*sin(a));
                }
                if (inside && left === null) left = i;
                if (!inside && left !== null) {
                    mask.rect(left, j, i - left, 1);
                    left = null;
                }
            }
        }
        return mask;
    }

    // Extend the picture past the frame for branches which sway onscreen.
    function cut(image, x, y, w, h, edge, softness = 0) {
        const b = surface(w, h);
        b.translate(-x, -y);
        b.save();
        b.clip(softness > 0 ? matte(x,y,w,h,edge,softness) : edge);
        b.drawImage(image, 0, 0);
        if (x < 0 || x + w > image.naturalWidth) {
            b.save();
            if (x >= 0) b.translate(2 * image.naturalWidth, 0);
            b.scale(-1, 1);
            b.drawImage(image, 0, 0);
            b.restore();
        }
        if (y < 0) {
            b.scale(1, -1);
            b.drawImage(image, 0, 0);
        }
        b.restore();
        return b.canvas;
    }

    function create(image, scene) {
        const width = image.naturalWidth, height = Math.ceil(image.naturalHeight / 4);
        const plate = surface(width, height);
        plate.drawImage(image, 0, 0);
        const parts = [];
        const bounds = new Path2D();
        bounds.rect(0,0,width,height);

        // Each limb pivots at its own fork. Cloud banks have no pivot and
        // drift horizontally against the fixed ridgeline.
        function limb(points, size, anchorX, anchorY) {
            const xs = points.filter((_,i) => !(i % 2)), ys = points.filter((_,i) => i % 2);
            const x = Math.min(...xs), y = Math.min(...ys);
            const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
            const sprite = cut(image, x, y, w, h, polygon(points), anchorY ? Math.min(h / 7, 2) : 1);
            const phase = x / width * 4.5;
            parts.push((c,t) => {
                const wind = sin(t * (anchorY ? 1.33 : .21)) * cos(phase) +
                    sin(t * (anchorY ? .87 : .32)) * sin(phase);
                if (anchorY) {
                    c.save();
                    c.translate(anchorX, anchorY);
                    c.rotate(size * (wind + .18 * sin(t * 2.4)));
                    c.drawImage(sprite, x - anchorX, y - anchorY);
                    c.restore();
                } else {
                    c.drawImage(sprite, x + size * wind, y);
                }
            });
        }

        // Dim the actual lamps or stars against a darkened copy of the same
        // paper, so the light keeps its irregular outline and brush grain.
        function lamps(points, radius = 7) {
            for (const [x,y,r = radius] of points) {
                const u = x - r, v = y - r, side = r * 2;
                const dim = plate.createRadialGradient(x,y,0, x,y,r);
                dim.addColorStop(0, '#100d37ca');
                dim.addColorStop(.6, '#28103b82');
                dim.addColorStop(1, '#28103b00');
                plate.fillStyle = dim;
                plate.fillRect(u, v, side, side);
                const rate = .65 + (x % 37) * .022;
                parts.push((c,t) => {
                    c.globalAlpha = 1 - sin(t * rate) ** 2 * (.66 + .33 * sin(t * 1.77 + x));
                    c.drawImage(image, u, v, side, side, u, v, side, side);
                    c.globalAlpha = 1;
                });
            }
        }

        // A reed, lantern or firefly has an exposed background when it
        // moves. Replace its footprint with nearby paint from the same depth.
        function pendant(x, y, r, sampleX, sampleY, joint, ry = r, tassel = 0) {
            const top = joint || y - ry;
            const outline = new Path2D();
            outline.ellipse(x, y, r, ry, 0, 0, 2 * PI);
            if (joint) outline.rect(x - 2, joint, 4, y - joint);
            if (tassel) outline.rect(x - 4, y, 8, ry + tassel);
            const length = y + ry + tassel - top;
            const mask = matte(x - r, top, 2 * r, length, outline);
            const tile = cut(image, x - r, top, 2 * r, length, mask);
            plate.save();
            plate.clip(mask);
            plate.drawImage(image, x - sampleX, y - sampleY);
            plate.restore();
            const pace = .9 + (x % 29) / 37;
            parts.push((c,t) => {
                c.save();
                if (joint) {
                    c.translate(x, joint);
                    c.rotate(.19 * sin(t * 1.56) + .055 * sin(t * pace * 2));
                    c.drawImage(tile, -r, 0);
                } else {
                    c.globalAlpha = 1 - .86 * sin(t * pace) ** 2;
                    c.drawImage(tile, x - r + 4 * sin(t * pace * 1.6), top + 4 * sin(t * pace * 1.1));
                }
                c.restore();
            });
        }

        // The bounds follow individual lines of reflected light. Adjoining
        // wavelets move out of phase and the banks remain completely still.
        function water(x, w, edges, travel = 4) {
            for (let i = 1; i < edges.length; i++) {
                const y = edges[i-1], h = edges[i] - y;
                plate.clearRect(x + 8, y, w - 16, h);
                parts.push((c,t) => {
                    const phase = i * 1.38 + x;
                    const d = travel * (.78 * sin(t * 2.3) * cos(phase) + .56 * sin(t * 3.5) * sin(phase));
                    c.drawImage(image, x, y, w, h, x + d, y, w, h);
                });
            }
        }

        if (scene === 'meadow') {
            limb([-15,5, 120,-8, 228,4, 268,90, 210,115, 154,133, 39,137, -15,104], .026,128,137);
            limb([1394,55, 1457,8, 1527,-12, 1690,-10, 1690,139, 1544,151, 1410,119], .024,1542,156);
            limb([444,85,491,15,541,80,510,110,464,102], .035,490,100);
            limb([1322,114,1372,29,1417,99,1393,139,1324,136], .033,1372,130);
            lamps([[303,130,12],[329,132,11],[291,25],[619,44,9],[785,90],[1048,29,9],[1297,51,9]]);
        }
        if (scene === 'grove') {
            const lights = [
                [61,78,58,62],[72,88,82,75],[99,89,98,104],[115,67,114,49],
                [126,82,142,85],[134,53,150,45],[144,69,152,82],[164,59,183,58],
                [376,93,376,75],[402,92,416,79],[407,110,387,110],[433,101,433,83],
                [1250,108,1233,108],[1268,94,1252,87],[1273,116,1294,116],[1291,94,1291,76],
                [1303,97,1319,98],[1583,85,1573,65],[1608,76,1591,67],[1610,91,1596,104],
                [1612,111,1629,115],[1634,95,1634,78],
            ];
            for (const [x,y,sx,sy] of lights) pendant(x,y,9,sx,sy);
            limb([482,95,527,12,551,66,598,-12,660,84,611,112,527,124], .029,574,116);
            limb([1049,119,1104,7,1136,57,1181,-8,1215,56,1162,112], .032,1122,113);
        }
        if (scene === 'afterglow') {
            limb([-40,17,168,16,239,38,299,48,277,74,128,78,-40,81], 7);
            limb([572,41,708,12,826,18,936,43,925,62,756,67,591,59], 8);
            limb([1064,69,1180,47,1290,31,1397,46,1368,80,1238,86,1076,85], 6);
            limb([1543,42,1614,14,1700,10,1700,63,1551,57], 7);
            lamps([[213,23],[580,17],[992,23],[1208,24],[1537,21]]);
            water(990, 78, [178,181,185,188,192], 3);
        }
        if (scene === 'moon') {
            lamps([[333,36,12],[683,41,9],[898,61,14],[1069,36,10],[1301,58,10],[1619,52],
                [401,90,13],[439,106],[465,81],[493,106],[513,109],[543,87,11],[565,100],
                [601,86],[643,102,11],[679,103],[718,105],[757,82,10]]);
            limb([-15,35,133,-8,230,4,292,106,191,111,12,125,-15,109], .021,141,122);
            water(505, 84, [153,157,162,168,174,181]);
            water(589, 162, [153,157,162,166,171,178,182,188]);
            water(1380, 204, [144,149,155,163,168,175], 6);
            water(1428, 111, [175,184,191], 5);
            water(1450, 62, [191,197,201], 3);
        }
        if (scene === 'mill') {
            limb([7,70,56,14,140,-2,180,22,207,91,98,102,28,98], .03,106,106);
            limb([191,9,340,2,392,26,392,46,271,60,193,54,171,33], 8);
            limb([510,70,572,33,735,9,821,28,867,60,687,76,542,83], 8);
            windmill(image, plate, parts);
        }
        if (scene === 'orchard') {
            pendant(158,89,14,191,89,69);
            pendant(239,86,14,204,86,63);
            pendant(969,90,13,996,91,70);
            pendant(1022,89,13,996,91,68);
            limb([470,53,642,5,754,12,753,53,619,62,528,75], 9);
            lamps([[289,16],[436,21],[805,21]]);
        }
        if (scene === 'fair') {
            // Each gondola rocks beneath its bulb while the wheel is stopped.
            const cars = [[405,68],[411,45],[425,27],[451,19],[478,27],[496,45],[498,68],[489,91],[415,90]];
            for (const [x,y] of cars)
                limb([x-9,y+1, x+9,y+1, x+12,y+19, x,y+23, x-12,y+18], .095,x,y);
            lamps(cars);
            lamps([[451,65,12],[239,13],[341,81],[284,69],[143,91],[763,26],[929,49]]);
            limb([4,70,25,32,99,14,145,57,151,83,89,115,8,98], .045,82,111);
            limb([1028,73,1087,24,1161,21,1197,61,1197,119,1045,111], .036,1107,120);
        }
        if (scene === 'brook') {
            limb([343,59,363,-9,400,53,376,91], .035,365,83);
            limb([397,67,439,-24,501,60,456,90], .024,447,81);
            limb([188,-9,288,-7,382,98,329,106,250,36], .026,228,-12);
            for (const [x,y] of [[945,85],[914,105]]) {
                for (let i = 0; i < 5; i++) {
                    const px = x + i * 11;
                    parts.push((c,t) => {
                        const d = sin(t * 5 + i) * sin(t * 3.4) * 1.7;
                        c.drawImage(image, px, y + 4, 11,13, px - d * .35, y + 4 + d,11,13);
                    });
                }
            }
            water(858,143,[125,128,131,134],4);
        }
        if (scene === 'lantern') {
            pendant(96,74,11,73,74,46,15,13);
            pendant(254,97,13,277,101,70,17,14);
            pendant(298,90,9,315,96,71,12,13);
            pendant(342,74,12,371,78,47,15,14);
            limb([984,5,1074,-10,1142,10,1107,98,1052,93], .045,1092,17);
            limb([399,27,490,4,564,31,532,74,495,49,445,91], .044,494,20);
        }
        if (scene === 'willow') {
            for (const [x,y,length] of [[642,52,72],[659,57,65],[687,29,99],[720,23,88],[739,21,88],
                [761,5,111],[776,55,70],[794,0,77],[817,1,91],[832,42,64],[860,38,67],[880,11,63],
                [1041,22,71],[1062,21,82],[1078,0,62],[1099,1,99],[1117,20,84],[1145,21,89]]) {
                limb([x-10,y, x+11,y, x+9,y+length, x,y+length+4, x-10,y+length], .028,x,y || -1);
            }
            lamps([[904,94,12],[961,113,20],[1009,96,11],[326,32,14],[460,22,12],[77,15]]);
        }
        if (scene === 'mesa') {
            limb([-12,39,81,13,155,23,200,43,189,65,30,57,-12,53], 6);
            limb([203,33,342,5,425,12,551,41,528,57,331,54,215,47], 8);
            limb([630,40,747,29,819,16,911,39,908,60,697,60], 8);
            limb([1087,39,1170,14,1209,17,1203,56,1091,51], 6);
            lamps([[68,15],[195,18],[517,20],[657,18],[893,22],[1082,17]]);
        }
        if (scene === 'canyon') {
            limb([-15,6,79,-4,136,8,155,31,36,39,-18,32], 5);
            limb([338,53,400,19,458,7,519,11,549,55,514,67,411,68,348,63], 5);
            limb([469,76,546,54,599,19,674,-7,735,1,805,41,912,67,904,80,713,87,487,84], 5);
            limb([809,23,915,6,977,18,978,32,809,39], 8);
            limb([899,61,1035,14,1072,9,1200,22,1198,65,978,68], 6);
        }
        if (scene === 'summit') {
            limb([-15,41,91,-3,157,7,245,34,182,50,111,55,-15,46], 6);
            limb([346,39,524,7,594,-5,762,2,742,26,489,53,359,58], 7);
            limb([975,28,1029,-20,1197,-13,1197,9,1103,22,1019,50,985,58], .056,982,57);
            lamps([[984,52,16],[967,77,11],[953,99,10],[931,111,14],[1069,94,10],[844,112,14]]);
        }
        if (scene === 'dunes') {
            limb([337,21,454,-8,539,5,573,41,457,51,348,42], 5);
            limb([798,18,897,7,990,-14,1071,-12,1041,43,937,57,843,44], 6);
            limb([861,104,887,55,916,105,906,113,870,111], .069,886,102);
            limb([562,102,574,78,590,103], .12,575,101);
            limb([1021,102,1038,72,1055,101], .1,1039,98);
            water(644,202,[93,97,101,106,111,116,120,124,128],5);
        }
        if (scene === 'beacon') {
            limb([680,15,984,21,983,37,720,90,678,88], .042,989,30);
            limb([363,113,383,74,402,114,372,119], .083,382,111);
            limb([694,111,708,79,726,113,706,118], .09,708,110);
            lamps([[1000,30,12],[975,124],[1047,89,9],[1084,22],[676,22],[273,30],[105,25]]);
            water(441,141,[110,115,120,125,129,133,138,144]);
            water(951,64,[133,136,140,146,151]);
        }
        if (scene === 'reef') {
            limb([8,36,27,20,54,26,58,58,38,66,15,53], .045,32,62);
            limb([67,62,94,50,111,59,106,79,82,83,67,75], .04,87,79);
            limb([300,47,331,33,351,48,342,68,319,75,308,63], .036,326,73);
            limb([385,58,415,47,434,64,429,80,392,78], .061,408,77);
            water(155,58,[81,83,85],2);
            water(312,145,[2,4,8,10,14],3);
            // Each shoal rocks in the current at a different depth.
            for (const [x,y] of [[471,53],[492,65],[499,47],[512,59],[532,56],[527,71],[553,65],
                [1086,61],[1072,69],[1104,63],[1116,50],[1114,71],[1135,60],[1092,73]]) {
                const outline = new Path2D();
                outline.ellipse(x,y,12,4,0,0,2*PI);
                const mask = matte(x-12,y-4,24,8,outline);
                const tile = cut(image, x-12,y-4,24,8,mask);
                plate.save();
                plate.clip(mask);
                plate.drawImage(image, x - (x < 700 ? 454 : 1158), 0);
                plate.restore();
                parts.push((c,t) => {
                    const pace = x < 700 ? .53 : -.69;
                    c.drawImage(tile, x - 12 + 16 * sin(t * pace) + 2 * sin(t * (1 + x % 11 / 10)),
                        y - 4 + 2 * sin(t * (1.3 + y % 4 / 10)));
                });
            }
            water(540,603,[2,6,10,15,19,23,28,32],4);
            limb([714,36,825,31,765,85,662,91], .1,821,34);
            limb([852,40,940,34,919,102,847,92], .097,886,35);
        }
        if (scene === 'snow') {
            lamps([[164,93],[196,93,10],[206,76,9],[216,93],[249,34,11],[309,114],[326,114],
                [317,100],[385,36,9],[553,32,11],[625,60,17],[901,85,15]]);
            water(524,106,[129,132,136,139,143,146,149]);
            water(994,111,[119,123,127,131,136,140,145,148]);
        }
        if (scene === 'aurora') {
            limb([187,45,210,-20,350,-18,339,28,217,59,197,60], 5);
            limb([324,30,372,-18,648,-18,639,31,593,51,480,90,385,85,315,73], 5);
            limb([589,59,664,36,746,-18,936,-16,926,33,747,100,575,95], 5);
            limb([907,-10,962,-18,1133,-14,1081,27,950,56,920,32], 5);
            lamps([[40,35,15],[291,58,9],[668,24,11],[1041,49,10],[1137,36,15]]);
            water(514,79,[115,119,123,126,132,136,140],4);
            water(765,83,[114,118,122,127,131,136],3);
        }
        if (scene === 'observatory') {
            telescope(image, plate, parts);
            lamps([[948,75,10],[969,78,13],[995,74,10],[1016,74,8],[1064,88],
                [149,30],[201,75],[447,60,11],[734,36],[1142,36]]);
            water(260,160,[113,116,119,124,128,132,136,140,144]);
        }
        if (scene === 'eclipse') {
            limb([465,118,539,72,608,79,718,49,787,56,861,107,852,112,632,123], 5);
            limb([1025,96,1097,47,1196,31,1196,103,1111,112,1026,109], 5);
            lamps([[166,27],[212,58],[238,54,11],[269,62],[295,93],[310,76],[441,55,13],[841,35],
                [999,50,48]]);
            water(817,262,[113,117,121,125,129,133,138],5);
        }

        if (scene === 'cover') {
            limb([560,119,740,-19,857,-22,823,56,643,104], 14);
            limb([849,109,1048,-18,1277,-20,1211,49,948,119], 17);
            lamps([[65,48],[469,67],[600,133,10],[828,159,22],[1315,53,22],[1421,56],[1576,98,22],[1617,139,13]]);
        }
        if (scene === 'portrait') lamps([[66,51],[201,112],[787,85],[98,229],[687,141],[872,273]]);

        return (c,t) => {
            c.save();
            c.clip(bounds);
            c.drawImage(plate.canvas, 0, 0);
            for (const layer of parts) layer(c,t);
            c.restore();
        };
    }

    // The telescope slews on its mount, leaving the dome and shutter fixed.
    function telescope(image, plate, parts) {
        const outline = polygon([915,24, 915,18, 920,9, 926,6, 933,9, 951,24,
            962,32, 962,46, 953,42, 939,35, 919,26]);
        const mask = matte(914,5,49,43,outline);
        const lens = cut(image, 914,5,49,43,mask);
        plate.save();
        plate.clip(mask);
        plate.drawImage(image, 54, 0);
        plate.clip(polygon([940,48,943,37,952,24,964,15,964,47]));
        plate.drawImage(image, 955,20,9,9, 942,21,23,27);
        plate.restore();
        parts.push((c,t) => {
            c.save();
            c.translate(961,40);
            c.rotate(.115 * sin(.68*t) + .04 * sin(1.13*t));
            c.drawImage(lens,-47,-35);
            c.restore();
        });
    }

    // Lift the four painted sails as one balanced wheel. Behind the axle,
    // continue the tiled roof and plaster wall using samples of their paint.
    function windmill(image, plate, parts) {
        const x = 937, y = 50;
        const outline = polygon([
            936,46, 943,41, 943,36, 969,7, 985,19, 953,44, 950,44, 942,50,
            949,56, 955,54, 986,74, 973,87, 945,64, 945,60, 938,54,
            930,61, 931,65, 905,90, 891,80, 922,54, 925,56, 931,50,
            925,45, 922,47, 891,28, 905,14, 930,38, 929,41,
        ]);
        // Both layers own whole pixels along their common edge. An
        // antialiased hole keeps a red trace when the sail moves away.
        const sails = matte(888,4,102,90,outline,0,1.1);
        const rotor = cut(image, 888, 4, 102, 90, sails);
        plate.save();
        plate.clip(sails);
        plate.drawImage(image, 820,4,63,90, 888,4,102,90);
        plate.save();
        plate.clip(polygon([916,101,922,59,973,62,975,101]));
        plate.drawImage(image, 941,72,11,20, 920,56,34,42);
        plate.drawImage(image, 953,92,19,5, 954,56,21,42);
        plate.restore();
        plate.save();
        plate.clip(polygon([916,63,938,37,951,41,976,64]));
        plate.drawImage(image, 933,42,5,4, 916,37,58,27);
        plate.restore();
        plate.restore();
        parts.push((c,t) => {
            c.save();
            c.translate(x,y);
            c.rotate(.48 * t + .13 * sin(.86 * t));
            c.drawImage(rotor, 888 - x, 4 - y);
            c.restore();
        });
    }

    window.DizzyHorizon = { create };
})();
