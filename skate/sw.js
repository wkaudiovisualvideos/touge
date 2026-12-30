/* Guarda o jogo no aparelho para abrir sem internet. Mude VERSAO a cada atualização. */
const VERSAO='skate-2',ARQUIVOS=["./", "index.html", "mundo.js", "luz.js", "jogo.js", "manifest.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png", "a/carros.js", "a/corpo.js", "a/flor.png", "a/folha.png", "a/ground.jpg", "a/marca.png", "a/mat.jpg", "a/road.jpg"];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('skate-')&&n!==VERSAO).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.open(VERSAO).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
