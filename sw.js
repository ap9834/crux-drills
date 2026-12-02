// Crux Drills offline support (written by publish_site.py). Version: 7be26a0dbd19
const SHELL = "crux-shell-7be26a0dbd19";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-02e2a85071.json", "deck/c001-94d57fcfac.json", "deck/c002-f55c9e32a6.json", "deck/c003-03f589b3c8.json", "deck/c004-1bc25e3da4.json", "deck/c005-d04f48b42f.json", "deck/c006-dc1a5b9c01.json", "deck/c007-e3d3d1536f.json", "deck/c008-41a67f74f3.json", "deck/c009-455a2170c6.json", "deck/c010-3fe750a20b.json", "deck/c011-88c703a6bc.json", "deck/c012-de25377a4c.json", "deck/c013-3a1a73cc0f.json", "deck/c014-b495a80dfd.json", "deck/c015-a27d3cf4a7.json", "deck/c016-9d30fc31fa.json", "deck/c017-83d0549c66.json", "deck/c018-aaa2459ba8.json", "deck/c019-8e6ce04f83.json", "deck/c020-fead3539a2.json", "deck/c021-8e6c59b648.json", "deck/c022-d6b9ea252b.json", "deck/c023-a09feb0a75.json", "deck/c024-060301d72f.json", "deck/c025-6bdd071410.json", "deck/c026-9c627b17e4.json", "deck/c027-af75eef8de.json", "deck/c028-b6c31378c8.json", "deck/c029-aa22f30024.json", "deck/c030-d08acbbb89.json", "deck/c031-e39433084a.json", "deck/c032-f5acdbe413.json", "deck/c033-ba208cf982.json", "deck/c034-b10e995364.json", "deck/c035-79e8fea8d7.json", "deck/c036-c4f89fdd4b.json", "deck/c037-d58d9ab697.json", "deck/c038-782392f520.json", "deck/c039-d9fc85ed43.json", "deck/c040-f5b2d10bd5.json", "deck/c041-22405166e2.json", "deck/c042-b041580292.json", "deck/p000-9fd489c091.json", "deck/p001-0ba713f1fc.json", "deck/p002-261c2d4782.json", "deck/p003-93a991f20c.json", "deck/p004-6e79fb89f8.json", "deck/p005-b5b53d35cb.json", "deck/p006-d9464a9017.json", "deck/p007-b6df15d0fc.json", "deck/p008-caf0cc84d1.json", "deck/p009-bd12268daa.json", "deck/p010-ec2dfced8e.json", "deck/p011-84d2f113e3.json", "deck/p012-1bfa34b47f.json", "deck/p013-e1a337b736.json", "deck/p014-32aeb78464.json", "deck/p015-66f90b91d1.json", "deck/p016-bde5635d4f.json", "deck/p017-9c3879cd6e.json", "deck/p018-8569edc71e.json"];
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
