/* Isolated offline shell. Never cache the main site, Supabase, private pages or audio. */
const CACHE="fayda-offline-shell-v1311";
const PATHS=["/hors-connexion/index.html","/hors-connexion/audio.html","/hors-connexion/audio.js","/hors-connexion/reader.js","/hors-connexion/reader.css"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PATHS.map(p=>new Request(p,{credentials:"omit",cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("fayda-offline-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET"||url.origin!==self.location.origin||url.search||!PATHS.includes(url.pathname))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(url.pathname))||fetch(event.request)));
});
