// Keep source, QA tooling, credentials and generated archives out of Pages.
// The game needs no transform or server. Copy only its runtime and licenses.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const files = [
    '.nojekyll', 'index.html', 'style.css', 'game.js',
    ...fs.readdirSync(path.join(root, 'src')).filter(file => file.endsWith('.js')).map(file => 'src/' + file),
    ...fs.readdirSync(path.join(root, 'assets')).map(file => 'assets/' + file),
];

fs.rmSync(dist, {recursive: true, force: true});
let bytes = 0;
for (const file of files) {
    const to = path.join(dist, file);
    fs.mkdirSync(path.dirname(to), {recursive: true});
    fs.copyFileSync(path.join(root, file), to);
    bytes += fs.statSync(to).size;
}
console.log('Built ' + files.length + ' files (' + (bytes / 1048576).toFixed(2) + ' MiB) in dist/');


// A separate single-file edition is convenient to open or share offline.
// Keep the original script order, moving deferred scripts after the markup.
const read = file => fs.readFileSync(path.join(dist,file), 'utf8');
const mime = { webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };
function standalone(html) {
    const scripts = [];
    return html
        .replace(/ *<base href="[^"]+">/g, '')
        .replace(/ *<link rel="preload" [^>]+>/g, '')
        .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, file) => `<style>${read(file)}</style>`)
        .replace(/ *<script defer src="([^"]+)"><\/script>/g, (_, file) => {
            scripts.push(read(file));
            return '';
        })
        .replace('</body>', () => `<script>${scripts.join('\n')}</script>\n</body>`)
        .replace(/assets\/[\w-]+\.(webp|woff2|svg)/g, (file, ext) => {
            const data = fs.readFileSync(path.join(dist,file)).toString('base64');
            return `data:${mime[ext]};base64,${data}`;
        });
}

const licenses = files.filter(file => file.endsWith('-license.txt')).map(read);
const release = path.join(root, 'release');
fs.mkdirSync(release, {recursive: true});
function write(name, source) {
    const html = standalone(source) + '\n<!--\n' + licenses.join('\n') + '\n-->\n';
    fs.writeFileSync(path.join(release,name), html);
    console.log('Built release/' + name);
}
write('Make Kitty Dizzy.html', read('index.html'));
// Existing file:// players can keep their original path and its local save.
fs.copyFileSync(path.join(release,'Make Kitty Dizzy.html'),path.join(release,'Make the Cat Dizzy.html'));
write('World gallery.html', fs.readFileSync(path.join(root,'docs','gallery.html'), 'utf8'));
write('Trail gallery.html', fs.readFileSync(path.join(root,'docs','trails.html'), 'utf8'));
