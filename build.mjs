// node build.mjs  ->  dist/app (installable web app) and dist/Ontario-G1-Prep.html (one file)
import fs from 'node:fs';
const r = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const font = fs.readFileSync(new URL('src/overpass.woff2', import.meta.url)).toString('base64');
const js = ['src/signs.js', 'src/signs2.js', 'src/signs3.js', 'src/questions.js', 'src/questions2.js', 'src/questions3.js', 'src/official.js', 'src/app.js'].map(r).join('\n');
const page = head => r('src/index.html').replace('<!--HEAD-->', () => head)
  .replace('/*FONT*/', () => `@font-face{font-family:Overpass;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`)
  .replace('/*CSS*/', () => r('src/style.css')).replace('/*JS*/', () => js);
fs.mkdirSync('dist/app', { recursive: true });
const pwa = page(`<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="G1 Prep">`);
fs.writeFileSync('dist/app/index.html', pwa);
fs.writeFileSync('dist/Ontario-G1-Prep.html', page(''));
fs.writeFileSync('dist/app/manifest.webmanifest', JSON.stringify({ name: 'Ontario G1 test prep', short_name: 'G1 Prep', start_url: './', scope: './', display: 'standalone', background_color: '#00633a', theme_color: '#00633a', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
for (const f of fs.readdirSync(new URL('src/icons', import.meta.url))) fs.copyFileSync(new URL('src/icons/' + f, import.meta.url), 'dist/app/' + f);
fs.copyFileSync(new URL('src/INSTALL.txt', import.meta.url), 'dist/app/README.txt');
let h = 5381; for (const c of pwa) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
fs.writeFileSync('dist/app/sw.js', `const C='g1-${h.toString(36)}';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('g1-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(e.request.mode==='navigate')e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put('./',k))}return r}).catch(()=>caches.match('./')));
 else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
`);
