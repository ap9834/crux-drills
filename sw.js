// Crux Drills offline support (written by publish_site.py). Version: 714f211b9227
const SHELL = "crux-shell-714f211b9227";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f5a3b23f9c.json", "deck/c001-e11cf607bf.json", "deck/c002-98b0f28f6b.json", "deck/c003-3bd36a3b72.json", "deck/c004-6002bee0f2.json", "deck/c005-e5d33fc0fe.json", "deck/c006-cb6d91e93d.json", "deck/c007-1c327a73a1.json", "deck/c008-1d6eaa1cde.json", "deck/c009-b16c8c2a99.json", "deck/c010-9e66091f96.json", "deck/c011-9a74815718.json", "deck/c012-604c8d52a4.json", "deck/c013-3a7992faa8.json", "deck/c014-a3e8b8bf50.json", "deck/c015-ca94358a08.json", "deck/c016-24706504db.json", "deck/c017-4fdd41f571.json", "deck/c018-13c4f7bf51.json", "deck/c019-fcebb4da43.json", "deck/c020-28daa1c6f9.json", "deck/c021-ad0ab229f5.json", "deck/c022-78b1b8a258.json", "deck/c023-3264da38c5.json", "deck/c024-0d8154a910.json", "deck/c025-81e334b85e.json", "deck/c026-147f25b136.json", "deck/c027-0fe242380e.json", "deck/c028-7a9b122771.json", "deck/c029-f10a4b44e6.json", "deck/c030-d7dd35e968.json", "deck/c031-e55f0ecac1.json", "deck/c032-7ea616b0bc.json", "deck/c033-81de5d2cb5.json", "deck/c034-e32c1db361.json", "deck/c035-41f7631603.json", "deck/c036-bde1ba0c2a.json", "deck/c037-17e295dddb.json", "deck/c038-a3948b05a7.json", "deck/c039-c5138d4852.json", "deck/c040-fd96aa9ccb.json", "deck/c041-b75e6f8997.json", "deck/c042-f0c2b8ffaf.json", "deck/c043-a624987c27.json", "deck/c044-bb9b285805.json", "deck/c045-481645d221.json", "deck/c046-8c8a7cf8a4.json", "deck/c047-639233edec.json", "deck/c048-f71d4fcd6b.json", "deck/c049-8efacd09af.json", "deck/c050-4219c76393.json", "deck/c051-4afa2f55bc.json", "deck/c052-1b8e179739.json", "deck/c053-f18fe1704b.json", "deck/c054-70cd7ab66c.json", "deck/c055-e28884f92c.json", "deck/p000-9e427ec9ee.json", "deck/p001-b964a2ccf7.json", "deck/p002-93ae443453.json", "deck/p003-d5757b69ce.json", "deck/p004-11d6651035.json", "deck/p005-51c87c8d0d.json", "deck/p006-afdda0fc78.json", "deck/p007-ec99576c9d.json", "deck/p008-8c78beed01.json", "deck/p009-4354677b0b.json", "deck/p010-c3a34e859c.json", "deck/p011-7499db688e.json", "deck/p012-5d42da3719.json", "deck/p013-6f956c1d2c.json", "deck/p014-d015c1b9f2.json", "deck/p015-f308b6e7a0.json", "deck/p016-ff7ebd25bd.json", "deck/p017-12798bf811.json", "deck/p018-88f523d015.json", "deck/p019-cf49440fed.json", "deck/p020-893ffbbe25.json", "deck/p021-3d8e735b81.json", "deck/p022-61fd9f7a9b.json", "deck/p023-21f0ae1fb0.json", "deck/p024-476139a4cb.json", "deck/p025-9f467fc447.json", "deck/p026-b171ad3f9f.json", "deck/p027-efddc55f9c.json", "deck/p028-69760908df.json", "deck/p029-8e12f6f6a4.json", "deck/p030-db41acc185.json"];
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
