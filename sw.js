// Crux Drills offline support (written by publish_site.py). Version: 2e4bf771ac61
const SHELL = "crux-shell-2e4bf771ac61";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-53d9991c9d.json", "deck/c001-de3de0a776.json", "deck/c002-9dfb57a3aa.json", "deck/c003-dc429c2bdb.json", "deck/c004-be4ca81b80.json", "deck/c005-57b47dad00.json", "deck/c006-acc0a2267a.json", "deck/c007-89159267a7.json", "deck/c008-1637be553b.json", "deck/c009-50e42aeaa0.json", "deck/c010-2dcb83eaae.json", "deck/c011-803695289d.json", "deck/c012-b6fc1c3f0a.json", "deck/c013-26c19e310f.json", "deck/c014-f404c86601.json", "deck/c015-f70038e7f4.json", "deck/c016-859a6cedb6.json", "deck/c017-b95aa0fc1b.json", "deck/c018-1b5ee940ca.json", "deck/c019-fcb99f817f.json", "deck/c020-944a6b1b2b.json", "deck/c021-45d2808f7a.json", "deck/c022-9d2036c693.json", "deck/c023-07f9da8b30.json", "deck/c024-76631f4acc.json", "deck/c025-6ad1fa4cfb.json", "deck/c026-2d25ac79c5.json", "deck/c027-405fbf30aa.json", "deck/c028-4a0e4a5761.json", "deck/c029-505fdcb98c.json", "deck/c030-a87e008d93.json", "deck/c031-36d9f527cf.json", "deck/c032-bacea3a3d8.json", "deck/c033-0eff35db81.json", "deck/c034-383f2407ef.json", "deck/c035-974465366e.json", "deck/c036-b170f37e7c.json", "deck/p000-639957211f.json", "deck/p001-8e7236a814.json", "deck/p002-5bc87af28d.json", "deck/p003-df3b71612d.json", "deck/p004-f232272919.json", "deck/p005-961dc1ef38.json", "deck/p006-46009a3555.json", "deck/p007-6db841b934.json", "deck/p008-b65bce23f9.json", "deck/p009-4ea3cc7237.json", "deck/p010-dfbdb8c12e.json", "deck/p011-617d8f1480.json", "deck/p012-5da8d5a0c1.json"];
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
