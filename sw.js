// Crux Drills offline support (written by publish_site.py). Version: e32975730fb8
const SHELL = "crux-shell-e32975730fb8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-aaa7a26c82.json", "deck/c001-6ba2c7edb2.json", "deck/c002-f6f91078ec.json", "deck/c003-837deef79e.json", "deck/c004-019c600775.json", "deck/c005-f0beabde2a.json", "deck/c006-c6fdbff525.json", "deck/c007-7daee26901.json", "deck/c008-e30a999f77.json", "deck/c009-00d9ebbe61.json", "deck/c010-31d93fd049.json", "deck/c011-f1d5cdb09a.json", "deck/c012-276ee74c9a.json", "deck/c013-abc6a849bc.json", "deck/c014-02b67096a4.json", "deck/c015-cb29c89d59.json", "deck/c016-2c6306a242.json", "deck/c017-8d6a3096a3.json", "deck/c018-430a13e5c9.json", "deck/c019-da9b776b98.json", "deck/c020-fd6255c5ca.json", "deck/c021-b35e0bce74.json", "deck/c022-110af6e65b.json", "deck/c023-b398ad0258.json", "deck/c024-38c302523a.json", "deck/c025-8a944a2d1b.json", "deck/c026-cef93593f6.json", "deck/c027-0ccc741edb.json", "deck/c028-2ef0749f6e.json", "deck/c029-676f3b33a3.json", "deck/c030-efff685854.json", "deck/c031-95b741f070.json", "deck/c032-e761125824.json", "deck/c033-a1245b2f86.json", "deck/c034-76c3a34e1d.json", "deck/c035-dd295600cb.json", "deck/c036-4545b95d65.json", "deck/c037-e05eb6302e.json", "deck/c038-e73f180c8b.json", "deck/c039-dc845debf2.json", "deck/c040-655ea13917.json", "deck/c041-1e679159e6.json", "deck/c042-e338e4a8f8.json", "deck/c043-1c0e55e818.json", "deck/c044-1562ab78b6.json", "deck/c045-282eff1ffe.json", "deck/c046-fc58f95175.json", "deck/c047-4cf04066c1.json", "deck/c048-bc49a93e66.json", "deck/c049-783fbe31a9.json", "deck/c050-7fe23349fe.json", "deck/c051-aa357176b4.json", "deck/c052-6cd27eee0b.json", "deck/c053-9462222f94.json", "deck/c054-6b291d2801.json", "deck/c055-2cc0227121.json", "deck/c056-f287448811.json", "deck/c057-10ef9e2a91.json", "deck/c058-67846f97d5.json", "deck/c059-2bf88355fa.json", "deck/c060-715e02a0ad.json", "deck/c061-c874b62583.json", "deck/c062-10f4014fc0.json", "deck/c063-4fd8e32fa2.json", "deck/c064-9394407471.json", "deck/c065-191531ad19.json", "deck/c066-5754f4b278.json", "deck/p000-f98cfda5d8.json", "deck/p001-9e94b5faa6.json", "deck/p002-888e4fbaf8.json", "deck/p003-26cf21c035.json", "deck/p004-dfc508fb80.json", "deck/p005-0a423d7436.json", "deck/p006-f3e9881f33.json", "deck/p007-a7cc243eed.json", "deck/p008-ab89fb3c68.json", "deck/p009-378524902c.json", "deck/p010-8f9cdf3727.json", "deck/p011-e0d1bffc7b.json", "deck/p012-84d5101d04.json", "deck/p013-af84794249.json", "deck/p014-bfe5a8cc1f.json", "deck/p015-fb252902d6.json", "deck/p016-1ff9116f03.json", "deck/p017-12343c0662.json", "deck/p018-3272c5e435.json", "deck/p019-431f7aa313.json", "deck/p020-0bb9fca97c.json", "deck/p021-e7a8faf719.json", "deck/p022-e7407793fa.json", "deck/p023-87ae78f39d.json", "deck/p024-028007ae1f.json", "deck/p025-1d2cc6e8b2.json", "deck/p026-de1f290d2c.json", "deck/p027-b664e43d30.json", "deck/p028-ae4a3dc35a.json", "deck/p029-429e4297ab.json", "deck/p030-5e44771012.json", "deck/p031-447ce54e67.json", "deck/p032-d9de112b47.json", "deck/p033-bada9d0485.json", "deck/p034-8cf01a0c91.json", "deck/p035-009882cbd6.json", "deck/p036-f8ef019f72.json", "deck/p037-2b5d84032f.json", "deck/p038-9b2141a396.json", "deck/p039-939e3862ff.json", "deck/p040-0f8c118444.json"];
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
