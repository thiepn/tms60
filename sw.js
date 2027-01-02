'use strict';
const CACHE='tms60-ds04-2027-01-02';
const CORE=['./','./index.html','./app.html','./translations.js','./hub-entry.js','./p2-5-source-prep.js','./p2-5-shell-runtime.js','./p2-6-theme-sync.js','./runtime-translation-switch.js','./p2-8-localized-tts-reference.js','./niv-service.json','./enhancements.js','./enhancements-legacy.js','./rc3-hardening.js','./language-switch-hardening.js','./guided-learning-chain.js','./qol-fast-recall.js','./qol-cloze-helpers.js','./qol-word-navigation.js','./ux-patch.js','./ux-patch-core.js','./recall-reference-fix.js','./typo-tolerance.js','./typo-scoring-finalizer.js','./enhancements-core.js','./localization-runtime.js','./localization-completion.js','./favicon.svg','./icon-192.png','./icon-512.png','./vendor/supabase-2.116.0.js','./account-sync.js','./manifest.webmanifest'];
// A release is usable only if its entire static runtime is available.
const canonical = new Map(CORE.map(entry=>{
  const url=new URL(entry,self.location.href);
  return [url.pathname,url.href];
}));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    try {
      await cache.addAll(CORE.map(entry=>new Request(new URL(entry,self.location.href),{cache:'reload'})));
    } catch(error) {
      await caches.delete(CACHE);
      throw error; // Keep the installed worker and its complete cache.
    }
    // Intentionally wait for previous clients to close before activation.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(k=>k!==CACHE&&k.startsWith('tms60-')).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  // Query-string cache busters (including runtime script loaders) must
  // resolve to this worker's pinned release, not a mixed network version.
  const key=canonical.get(url.pathname);
  if(!key)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const response=await cache.match(key);
    return response||Response.error();
  })());
});
