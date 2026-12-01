// Crux Drills offline support (written by publish_site.py). Version: 01481f2ae837
const SHELL = "crux-shell-01481f2ae837";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f08b70cc88.json", "deck/c001-f673bbf12f.json", "deck/c002-d67066b9cb.json", "deck/c003-75b5645149.json", "deck/c004-d4d58dbac5.json", "deck/c005-430c362961.json", "deck/c006-c5995b8f5e.json", "deck/c007-2be383970b.json", "deck/c008-c4df5a46b4.json", "deck/c009-7e1e5eda00.json", "deck/c010-3608bd101d.json", "deck/c011-d5c20dd983.json", "deck/c012-74ce741340.json", "deck/c013-b9c31c9c59.json", "deck/c014-a0428ac023.json", "deck/c015-8acebafece.json", "deck/c016-7aa112cc5f.json", "deck/c017-465fb4c08c.json", "deck/c018-10bff3befb.json", "deck/c019-4f0a392d9f.json", "deck/c020-6918497ba3.json", "deck/c021-61a5395a3e.json", "deck/c022-f39fab5e69.json", "deck/c023-69592120ef.json", "deck/c024-7ec9e12edf.json", "deck/c025-7df0df36ef.json", "deck/c026-6cb968807d.json", "deck/c027-1b91194115.json", "deck/c028-0bfd7b22fd.json", "deck/c029-beaa8298d0.json", "deck/c030-17054f5edf.json", "deck/c031-3833d6db14.json", "deck/c032-7ff181fee7.json", "deck/c033-8daeb4022c.json", "deck/c034-6595d1293b.json", "deck/c035-67963c7087.json", "deck/c036-f78cf7d300.json", "deck/c037-ad94cd6c79.json", "deck/c038-2f4bdeae55.json", "deck/c039-38729a16b8.json", "deck/c040-2edae63265.json", "deck/p000-72658059db.json", "deck/p001-862da736a3.json", "deck/p002-e7713537f3.json", "deck/p003-6601f8eade.json", "deck/p004-81ead1fdd9.json", "deck/p005-696a6a344c.json", "deck/p006-989237172e.json", "deck/p007-855808f73e.json", "deck/p008-df85c86188.json", "deck/p009-2de3074865.json", "deck/p010-543f5ea063.json", "deck/p011-c685fb16e9.json", "deck/p012-3c070021c7.json", "deck/p013-a155bb4ef4.json", "deck/p014-f72a9d65c5.json", "deck/p015-ab0b686bae.json", "deck/p016-da1b00672d.json"];
const ENGINE_FILES = ["engine/stockfish-19-lite-single.js", "engine/stockfish-19-lite-single.wasm"];
const scope = () => new URL(self.registration.scope);
const abs = f => new URL(f, scope()).href;

async function fill(cacheName, files, fresh) {
  const cache = await caches.open(cacheName);
  for (const f of files) {
    const url = abs(f);
    if (!fresh && await cache.match(url)) continue;     // already on the device
    const res = await fetch(new Request(url, { cache: fresh ? "no-cache" : "default" }));
    if (!res.ok) throw new Error(url + " " + res.status);
    await cache.put(url, res);
  }
}
self.addEventListener("install", ev => {
  ev.waitUntil((async () => {
    await fill(SHELL, SHELL_FILES, true);
    await fill(DECK, CHUNKS, false);
    // Stockfish too, so analysis works offline; not fatal if it can't be fetched now.
    try { await fill(ENGINE_CACHE, ENGINE_FILES, false); } catch (e) { /* fetched on first use instead */ }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", ev => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if ((k.startsWith("crux-shell-") && k !== SHELL) || k.startsWith("crux-drills-")
          || (k.startsWith("crux-engine-") && k !== ENGINE_CACHE)) await caches.delete(k);
    }
    const deck = await caches.open(DECK), keep = new Set(CHUNKS.map(abs));
    for (const req of await deck.keys()) if (!keep.has(req.url)) await deck.delete(req);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", ev => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const root = scope().pathname;
  if (!url.pathname.startsWith(root)) return;
  let rel = url.pathname.slice(root.length);
  const cacheName = rel.startsWith("engine/") ? ENGINE_CACHE : (rel.startsWith("deck/c") || rel.startsWith("deck/p")) ? DECK
                  : (rel === "" || req.mode === "navigate") ? SHELL : SHELL_FILES.includes(rel) ? SHELL : null;
  if (!cacheName) return;
  if (cacheName === SHELL && (rel === "" || req.mode === "navigate")) rel = "index.html";
  ev.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = cacheName === SHELL ? abs(rel) : url.origin + url.pathname;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && cacheName !== SHELL) cache.put(key, res.clone());
    return res;
  })());
});
