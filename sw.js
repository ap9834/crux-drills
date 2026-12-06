// Crux Drills offline support (written by publish_site.py). Version: 78998b033b33
const SHELL = "crux-shell-78998b033b33";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-df0530ab2b.json", "deck/c001-cd23a012c7.json", "deck/c002-b3a1f62c48.json", "deck/c003-3a2cf8bcb4.json", "deck/c004-5b60753470.json", "deck/c005-0c79d30a43.json", "deck/c006-e1e0f47d80.json", "deck/c007-cff85c2bf1.json", "deck/c008-a96e53b6e6.json", "deck/c009-0a9f62c857.json", "deck/c010-c6d8b2767f.json", "deck/c011-88f3d7b90c.json", "deck/c012-90cb3a87cd.json", "deck/c013-a7f4b722ee.json", "deck/c014-cbc92e8dc2.json", "deck/c015-455e98349f.json", "deck/c016-9763529288.json", "deck/c017-2cdf5635b7.json", "deck/c018-995e6be7a3.json", "deck/c019-93c4abd952.json", "deck/c020-2d75ec2015.json", "deck/c021-053c898315.json", "deck/c022-930e4548e4.json", "deck/c023-ba576e0bc4.json", "deck/c024-82eff52b8c.json", "deck/c025-fbab96ca42.json", "deck/c026-105e929cf7.json", "deck/c027-43fdbc4d18.json", "deck/c028-36d8c8e66b.json", "deck/c029-9c92178cbc.json", "deck/c030-c450495fc2.json", "deck/c031-581ba82d54.json", "deck/c032-2d3746db6b.json", "deck/c033-e8d9c9cbcd.json", "deck/c034-62114ff924.json", "deck/c035-6e8596ab0f.json", "deck/c036-a5ff56e3cc.json", "deck/c037-7c5f112c7f.json", "deck/c038-790f5c9e51.json", "deck/c039-2a48705db0.json", "deck/c040-44386cf3fb.json", "deck/c041-cd713f19e0.json", "deck/c042-07df1291e3.json", "deck/c043-85291b8266.json", "deck/c044-24902b3977.json", "deck/c045-71f27ee69e.json", "deck/c046-7fc30fbf56.json", "deck/c047-beaa6ebfbf.json", "deck/c048-8cfbdb03ea.json", "deck/c049-7d44483b39.json", "deck/c050-15db7bc629.json", "deck/c051-062499d621.json", "deck/c052-ac4447e137.json", "deck/c053-db28902907.json", "deck/c054-192b8124fd.json", "deck/c055-1dd3cf06c1.json", "deck/c056-73959e2e86.json", "deck/c057-8a19770b28.json", "deck/c058-5c0b8b7e1a.json", "deck/c059-f49fac0137.json", "deck/c060-e6b6c313ee.json", "deck/c061-22da914f8c.json", "deck/c062-65d81969aa.json", "deck/c063-b2a6d4771c.json", "deck/p000-a811d1982b.json", "deck/p001-502d2a84b0.json", "deck/p002-9c29bf4ac4.json", "deck/p003-aaeccb86f1.json", "deck/p004-4695b00e7a.json", "deck/p005-d033561101.json", "deck/p006-1dfc049dc0.json", "deck/p007-4e4a9818aa.json", "deck/p008-de1602bb3b.json", "deck/p009-61e576ce49.json", "deck/p010-882c5c2d8b.json", "deck/p011-32602ad416.json", "deck/p012-274691321f.json", "deck/p013-45d97ea745.json", "deck/p014-aeabd4cb33.json", "deck/p015-397b97d553.json", "deck/p016-702159cd79.json", "deck/p017-c927ca7c3a.json", "deck/p018-22d24c2d80.json", "deck/p019-e5f247d20d.json", "deck/p020-9288274cde.json", "deck/p021-3bd4e54635.json", "deck/p022-c83dcd49dc.json", "deck/p023-2c6a63340b.json", "deck/p024-06df313a91.json", "deck/p025-5c09f86015.json", "deck/p026-f5995e1158.json", "deck/p027-c265cb8511.json", "deck/p028-629c26d09c.json", "deck/p029-244f1d82b1.json", "deck/p030-ffd61a1542.json", "deck/p031-05c1b41fc7.json", "deck/p032-4eeda78339.json", "deck/p033-b99e72eda3.json", "deck/p034-37304be979.json", "deck/p035-5441985646.json", "deck/p036-4ac956cc99.json", "deck/p037-3eda1c62c0.json"];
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
