// Crux Drills offline support (written by publish_site.py). Version: 2e172e4bec25
const SHELL = "crux-shell-2e172e4bec25";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6dca7a52ad.json", "deck/c001-058908a27f.json", "deck/c002-370d7b0b18.json", "deck/c003-a5b12ff87f.json", "deck/c004-47cb5f3c62.json", "deck/c005-10ac4ffc00.json", "deck/c006-3605b0aa3c.json", "deck/c007-3f9499c754.json", "deck/c008-bea6332442.json", "deck/c009-a6c373c0f2.json", "deck/c010-aba9157f3f.json", "deck/c011-0cf39b1baa.json", "deck/c012-4078aacac4.json", "deck/c013-185f5381b1.json", "deck/c014-df990f7fe2.json", "deck/c015-b32afa45fc.json", "deck/c016-16663e8039.json", "deck/c017-6a87c9a992.json", "deck/c018-3372ab7599.json", "deck/c019-c33d3d0616.json", "deck/c020-0701adfc7b.json", "deck/c021-873d08b779.json", "deck/c022-63da78f3c7.json", "deck/c023-da1e5f0f5e.json", "deck/c024-bafef11bd8.json", "deck/c025-fa4e3e8750.json", "deck/c026-34caae03be.json", "deck/c027-5c67ecf559.json", "deck/c028-53532b3dff.json", "deck/c029-940e342ab6.json", "deck/c030-418243c512.json", "deck/c031-73be1476f1.json", "deck/c032-1a951c3faa.json", "deck/c033-6a2ee26c4a.json", "deck/c034-261dfb6168.json", "deck/c035-7d8077ba89.json", "deck/c036-b8b8e96b8e.json", "deck/c037-df56f12630.json", "deck/c038-b0d54d8e91.json", "deck/c039-4549510954.json", "deck/c040-25d2b8f755.json", "deck/c041-8426f2c8b6.json", "deck/c042-ccba3256fc.json", "deck/c043-7ca7fc81c9.json", "deck/c044-67ddd71c93.json", "deck/c045-c9d39dc3a5.json", "deck/c046-17c287f204.json", "deck/c047-ef0bff6a33.json", "deck/c048-3f13ad58e8.json", "deck/c049-1eb513d485.json", "deck/c050-d059bf770e.json", "deck/c051-5c2c115b90.json", "deck/c052-504fd09b37.json", "deck/c053-c7bb1542a8.json", "deck/c054-fd095f0baf.json", "deck/c055-37268d1fed.json", "deck/p000-3cc43b0be1.json", "deck/p001-aa864d9953.json", "deck/p002-82b6406db3.json", "deck/p003-49e6c21672.json", "deck/p004-422785fd50.json", "deck/p005-610e01450c.json", "deck/p006-c94a5df997.json", "deck/p007-4143f8c1f8.json", "deck/p008-f930ae4723.json", "deck/p009-a0ce39b13d.json", "deck/p010-8945b2f6cd.json", "deck/p011-955ba0b69a.json", "deck/p012-8839f60885.json", "deck/p013-9bd2cb25b4.json", "deck/p014-1b2a47666c.json", "deck/p015-4fd8d30428.json", "deck/p016-1ca5c91b55.json", "deck/p017-141ee11bd8.json", "deck/p018-6cb2a0ae16.json", "deck/p019-e25603c6a2.json", "deck/p020-17d132fcd7.json", "deck/p021-8b6a6437a4.json", "deck/p022-29a538b266.json", "deck/p023-ff8240e0b8.json", "deck/p024-83a15a2722.json", "deck/p025-6a047b3250.json", "deck/p026-1fbd014d33.json", "deck/p027-4272d2fd20.json", "deck/p028-a65e4b78d2.json", "deck/p029-6dab24ae23.json", "deck/p030-d4b1239433.json"];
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
