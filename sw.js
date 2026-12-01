// Crux Drills offline support (written by publish_site.py). Version: f68867c3d456
const SHELL = "crux-shell-f68867c3d456";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c3ed11ab69.json", "deck/c001-5539a4af71.json", "deck/c002-8766602a5f.json", "deck/c003-6959536292.json", "deck/c004-c9a4135aee.json", "deck/c005-951d24df0f.json", "deck/c006-a072d2e06f.json", "deck/c007-50f2a730fb.json", "deck/c008-7cfa7dd397.json", "deck/c009-b8c6165f9f.json", "deck/c010-20c94e8593.json", "deck/c011-4f3c2a0fa2.json", "deck/c012-f11c3d3aac.json", "deck/c013-472b9dd059.json", "deck/c014-2897c6b74c.json", "deck/c015-5308864b7e.json", "deck/c016-e93ec74e12.json", "deck/c017-73aa247770.json", "deck/c018-5494ee0c13.json", "deck/c019-08ff6740d8.json", "deck/c020-4fa6308acf.json", "deck/c021-1324d97351.json", "deck/c022-3c5d68ed27.json", "deck/c023-7a991e61d0.json", "deck/c024-439e830e59.json", "deck/c025-fd0b0d55a7.json", "deck/c026-4b0409fc7b.json", "deck/c027-48a41f27ba.json", "deck/c028-7b2bcf5afa.json", "deck/c029-019c01373c.json", "deck/c030-537953a567.json", "deck/c031-be1549c898.json", "deck/c032-404a31a938.json", "deck/c033-8579380ffb.json", "deck/c034-74b103316b.json", "deck/c035-005fe4de77.json", "deck/c036-c26b7fd55d.json", "deck/c037-e38fb98d83.json", "deck/p000-d7a94ce868.json", "deck/p001-f9b74882f1.json", "deck/p002-c264273978.json", "deck/p003-6c4e6b23d2.json", "deck/p004-05e34da4ed.json", "deck/p005-5180be2c16.json", "deck/p006-5c0429a535.json", "deck/p007-e563966f8e.json", "deck/p008-3d60c01631.json", "deck/p009-0d9363dc9a.json", "deck/p010-aec7470bd8.json", "deck/p011-94f474684b.json", "deck/p012-82d26a3098.json", "deck/p013-2ea2adf0e7.json"];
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
