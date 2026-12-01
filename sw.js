// Crux Drills offline support (written by publish_site.py). Version: 455539192d4d
const SHELL = "crux-shell-455539192d4d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4d36fa6b61.json", "deck/c001-de59f927bb.json", "deck/c002-a7f344cd8f.json", "deck/c003-8a2c32a418.json", "deck/c004-9b4cb8a120.json", "deck/c005-ed39563f4a.json", "deck/c006-d8aca89b38.json", "deck/c007-c708ef0ca9.json", "deck/c008-c6e25e80fb.json", "deck/c009-d5c25d2df5.json", "deck/c010-a4b2f7f3cc.json", "deck/c011-485b1597ea.json", "deck/c012-c5271d0c1c.json", "deck/c013-4fa34d2ab3.json", "deck/c014-7dbbae456e.json", "deck/c015-fa4b8522a1.json", "deck/c016-afbdce6a2a.json", "deck/c017-c401113872.json", "deck/c018-23c2fe4397.json", "deck/c019-f37cf33f16.json", "deck/c020-5e7de0b4df.json", "deck/c021-6082de0be8.json", "deck/c022-6bbe9dc260.json", "deck/c023-3596555a2d.json", "deck/c024-ddec9c4dbb.json", "deck/c025-0972377632.json", "deck/c026-5d6c51b5e2.json", "deck/c027-b70eb745d4.json", "deck/c028-d668ba6122.json", "deck/c029-485ee242a6.json", "deck/c030-c55b48122b.json", "deck/c031-786db1f2c0.json", "deck/c032-dc9ab5fd3f.json", "deck/c033-9050f78d0f.json", "deck/c034-ccdece3c48.json", "deck/c035-6bd1acf6ef.json", "deck/c036-76986161c5.json", "deck/p000-6cb6f68312.json", "deck/p001-ad544b370f.json", "deck/p002-7b35e3ede8.json", "deck/p003-ec59b04222.json", "deck/p004-1e94e38b89.json", "deck/p005-03241d0be2.json", "deck/p006-17e2b49ac1.json", "deck/p007-32469e4582.json", "deck/p008-9e2f46aeba.json", "deck/p009-910854ce1b.json", "deck/p010-4d18e1ff9b.json", "deck/p011-cd7791ea4f.json", "deck/p012-783f4c57e2.json", "deck/p013-5b10df9b93.json"];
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
