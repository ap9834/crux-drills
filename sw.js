// Crux Drills offline support (written by publish_site.py). Version: 256996225875
const SHELL = "crux-shell-256996225875";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6f1250d051.json", "deck/c001-fb556f67b4.json", "deck/c002-17c0056228.json", "deck/c003-6658f643be.json", "deck/c004-3186718bb9.json", "deck/c005-9193ff1d46.json", "deck/c006-4559adb0e3.json", "deck/c007-d860cd76c8.json", "deck/c008-e9270e050a.json", "deck/c009-e4e7a1cafa.json", "deck/c010-ed94a53a4e.json", "deck/c011-9ed4d24d06.json", "deck/c012-787afd7a73.json", "deck/c013-4b2890bce2.json", "deck/c014-c010fab278.json", "deck/c015-fcc04c86f0.json", "deck/c016-6d92bd621a.json", "deck/c017-8fdcfe211b.json", "deck/c018-3b414220ac.json", "deck/c019-01a5c891f2.json", "deck/c020-a800dfa30e.json", "deck/c021-f97175c3d8.json", "deck/c022-f1d5f56f8f.json", "deck/c023-c1e8c8d13b.json", "deck/c024-2596589654.json", "deck/c025-fa4eb783d9.json", "deck/c026-9e1281face.json", "deck/c027-61d8c9b83c.json", "deck/c028-32bf4953c6.json", "deck/c029-bf5c9fe166.json", "deck/c030-7b4361b055.json", "deck/c031-e89d340da0.json", "deck/c032-632f45e409.json", "deck/c033-98942bf321.json", "deck/c034-a1663924a3.json", "deck/c035-9cd3882b4d.json", "deck/c036-9d7c82065f.json", "deck/c037-9da8fcd390.json", "deck/c038-3d4447c08d.json", "deck/p000-bbfe4c296f.json", "deck/p001-39fb966b50.json", "deck/p002-8f92aa1ed5.json", "deck/p003-fd096680c2.json", "deck/p004-1e46cbdfdf.json", "deck/p005-56913fda81.json", "deck/p006-42f946b222.json", "deck/p007-43d89873cf.json", "deck/p008-177e3db004.json", "deck/p009-5feaa56ce8.json", "deck/p010-6c7e0a79b4.json", "deck/p011-5d59a517a6.json", "deck/p012-99550b2d55.json", "deck/p013-1fa931ce46.json", "deck/p014-b85325bbfc.json"];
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
