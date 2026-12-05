// Crux Drills offline support (written by publish_site.py). Version: ce2d3291614b
const SHELL = "crux-shell-ce2d3291614b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c9abc2ac6d.json", "deck/c001-4bdf1ff3f3.json", "deck/c002-e7ad5c091a.json", "deck/c003-abf2286459.json", "deck/c004-40cfbac07b.json", "deck/c005-bc0559f606.json", "deck/c006-d821395917.json", "deck/c007-a011c369b5.json", "deck/c008-ce77e38a32.json", "deck/c009-a5022a46e9.json", "deck/c010-97be619385.json", "deck/c011-103f6dac7a.json", "deck/c012-a8717b7f19.json", "deck/c013-e4d409c097.json", "deck/c014-383ed9d8a5.json", "deck/c015-e210befb56.json", "deck/c016-e5748be49d.json", "deck/c017-bdb22b9005.json", "deck/c018-a96945ae32.json", "deck/c019-7534f11716.json", "deck/c020-c851e0ce52.json", "deck/c021-a3fc7ec457.json", "deck/c022-2521d6d438.json", "deck/c023-8f1c6a1843.json", "deck/c024-465e3bd6bd.json", "deck/c025-781c79bd9d.json", "deck/c026-c466f278cb.json", "deck/c027-22999c8294.json", "deck/c028-04115c6205.json", "deck/c029-ecde7621e2.json", "deck/c030-4bc4cb95b9.json", "deck/c031-c3d5dcdeef.json", "deck/c032-ccbab16c70.json", "deck/c033-e1612cbe79.json", "deck/c034-4ee66d263f.json", "deck/c035-2cd44611b6.json", "deck/c036-3f62b60450.json", "deck/c037-c33a66a0db.json", "deck/c038-2daded951e.json", "deck/c039-eab7d4c950.json", "deck/c040-12a6b999df.json", "deck/c041-e7c9900d0a.json", "deck/c042-99595245ab.json", "deck/c043-39bc1ab814.json", "deck/c044-367033ec60.json", "deck/c045-d8133b7b40.json", "deck/c046-117aa97ad2.json", "deck/c047-5d845f26cb.json", "deck/c048-c7f473a5fa.json", "deck/c049-339cde7219.json", "deck/c050-027af283b7.json", "deck/c051-3946dba2f0.json", "deck/c052-55d086b0fe.json", "deck/c053-a5c69b6106.json", "deck/c054-3a9c5734da.json", "deck/c055-87af5bae2d.json", "deck/c056-00718203ce.json", "deck/c057-c827c1d7ef.json", "deck/c058-ef551d151b.json", "deck/p000-951cebea7d.json", "deck/p001-7022124f51.json", "deck/p002-0620d9d869.json", "deck/p003-7dd1417f67.json", "deck/p004-170caa5305.json", "deck/p005-df9cb76206.json", "deck/p006-c83e57eeb6.json", "deck/p007-e465bad02e.json", "deck/p008-c54bc750c9.json", "deck/p009-986ded9214.json", "deck/p010-207a75946b.json", "deck/p011-913d84a4fa.json", "deck/p012-eb5f6c9cbb.json", "deck/p013-bbe25ad95f.json", "deck/p014-4af498f5b6.json", "deck/p015-e0737ab633.json", "deck/p016-3a15414c8a.json", "deck/p017-6cd2c1c3cc.json", "deck/p018-ea699f3025.json", "deck/p019-c61c817629.json", "deck/p020-a7c9d6962e.json", "deck/p021-647b8171dc.json", "deck/p022-9cb597ed44.json", "deck/p023-512b52cb55.json", "deck/p024-edd2f72a16.json", "deck/p025-85ad1e345e.json", "deck/p026-b334c11926.json", "deck/p027-fd473d27e1.json", "deck/p028-1356f27e1d.json", "deck/p029-78188401ae.json", "deck/p030-74406a6d19.json", "deck/p031-e90ae1da25.json", "deck/p032-e0b8a35ebe.json"];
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
