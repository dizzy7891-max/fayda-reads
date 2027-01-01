/* FayḍaReads PWA: immutable public shell only. Never cache Next pages, API calls, account data, media or Supabase. */
"use strict";
const CACHE="fayda-pwa-shell-v1200";
const PATHS=["/brand/mark.svg","/brand/symbol-copper.svg","/offline.html","/hors-connexion/index.html","/hors-connexion/audio.html","/hors-connexion/audio.js","/hors-connexion/reader.js","/hors-connexion/reader.css","/icons/icon-192.png","/icons/icon-512.png","/icons/icon-maskable-512.png","/icons/apple-touch-icon.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PATHS.map(p=>new Request(p,{credentials:"omit",cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("fayda-pwa-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin)return;
 if(!url.search&&PATHS.includes(url.pathname)){
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(url.pathname))||fetch(request)));return;
 }
 if(request.mode!=="navigate"||url.pathname==="/api"||url.pathname.startsWith("/api/")||url.pathname.startsWith("/_next/"))return;
 // Never store the returned page. A generic public fallback is used only if network fetch fails.
 event.respondWith(fetch(request).catch(async()=>await caches.match("/offline.html",{cacheName:CACHE})||new Response("Connexion indisponible.",{status:503,headers:{"Content-Type":"text/plain;charset=utf-8"}})));
});

self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target="/communaute?onglet=inbox";
 event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async clients=>{
  const match=clients.find(c=>new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname==="/communaute");
  if(match){await match.navigate(target);await match.focus();}else await self.clients.openWindow(target);
 }));
});
