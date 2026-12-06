// Crux Drills offline support (written by publish_site.py). Version: 3b3132654798
const SHELL = "crux-shell-3b3132654798";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f79725ce5c.json", "deck/c001-c91e248379.json", "deck/c002-f1cc7d3d5b.json", "deck/c003-bf0de8306f.json", "deck/c004-a8cb4310e4.json", "deck/c005-e8487e48f4.json", "deck/c006-324b4ba7c9.json", "deck/c007-566e41886f.json", "deck/c008-1790b23695.json", "deck/c009-93434bd310.json", "deck/c010-ce12b8df72.json", "deck/c011-d072cc3c18.json", "deck/c012-7b75496150.json", "deck/c013-eb409ebbdb.json", "deck/c014-2b1c8e7aaf.json", "deck/c015-1d31b31282.json", "deck/c016-3a2132b12c.json", "deck/c017-75855bf379.json", "deck/c018-1d1e0aa446.json", "deck/c019-086378f648.json", "deck/c020-e865fef0c9.json", "deck/c021-f2736d6dcb.json", "deck/c022-fce5fbf06f.json", "deck/c023-11caaf8033.json", "deck/c024-e8875ad425.json", "deck/c025-e65a7b588c.json", "deck/c026-7c0a020f25.json", "deck/c027-56a639aba4.json", "deck/c028-2ba58f9814.json", "deck/c029-d42dbf3686.json", "deck/c030-9aeb2e4704.json", "deck/c031-1839566051.json", "deck/c032-a2f766080b.json", "deck/c033-1fd726cb3c.json", "deck/c034-0565889581.json", "deck/c035-211d7e55f1.json", "deck/c036-c78835e6b4.json", "deck/c037-f05fad3336.json", "deck/c038-8106f01653.json", "deck/c039-33f87d3e53.json", "deck/c040-b3f3007ef0.json", "deck/c041-0eace4cd27.json", "deck/c042-2a41a92d5d.json", "deck/c043-cfea72ddbf.json", "deck/c044-c19db39c7f.json", "deck/c045-972a870916.json", "deck/c046-f2c00406ca.json", "deck/c047-f657cea3f2.json", "deck/c048-c40a9f3dac.json", "deck/c049-82ab595d79.json", "deck/c050-700e927797.json", "deck/c051-037eaf44a2.json", "deck/c052-df3abb23fc.json", "deck/c053-a4246dffd2.json", "deck/c054-4a10d1306b.json", "deck/c055-d828abe516.json", "deck/c056-01f498ebeb.json", "deck/c057-462a361c9b.json", "deck/c058-bd894c20d3.json", "deck/c059-2258d9313d.json", "deck/c060-09c510799f.json", "deck/c061-7010e23bb5.json", "deck/p000-64526eaa87.json", "deck/p001-57a12211a1.json", "deck/p002-37a33a4b54.json", "deck/p003-154fa58526.json", "deck/p004-2588d8e2ad.json", "deck/p005-7b7eb0ddc2.json", "deck/p006-63454082b7.json", "deck/p007-0007bb4ef5.json", "deck/p008-8c48313001.json", "deck/p009-f2ac31b0a3.json", "deck/p010-9fcc81555a.json", "deck/p011-4511195215.json", "deck/p012-fbf48df656.json", "deck/p013-db44792876.json", "deck/p014-fdff31ec04.json", "deck/p015-0870ece772.json", "deck/p016-775556b420.json", "deck/p017-e9ef580e17.json", "deck/p018-13d6060f57.json", "deck/p019-52bda35e6a.json", "deck/p020-7fd5043f88.json", "deck/p021-998559990c.json", "deck/p022-f2555f1a2f.json", "deck/p023-be5dd7d3df.json", "deck/p024-a7baa3dfef.json", "deck/p025-8eb34779e0.json", "deck/p026-536b43572c.json", "deck/p027-1acf95cc6e.json", "deck/p028-a163562c6d.json", "deck/p029-08c823aa60.json", "deck/p030-8712abb29d.json", "deck/p031-fb7ac82bf7.json", "deck/p032-57a774b9dd.json", "deck/p033-40edbefbb0.json", "deck/p034-a3a6b0556e.json", "deck/p035-e8284b2507.json"];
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
