// Crux Drills offline support (written by publish_site.py). Version: bda835203100
const SHELL = "crux-shell-bda835203100";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4217eeb567.json", "deck/c001-606975b547.json", "deck/c002-5081c5bb19.json", "deck/c003-0fa8ff0b8c.json", "deck/c004-2abbbf6237.json", "deck/c005-bab4fe5059.json", "deck/c006-6fd827e1a2.json", "deck/c007-4503937cf3.json", "deck/c008-356a1135c9.json", "deck/c009-9ab8f20f42.json", "deck/c010-1ba892902b.json", "deck/c011-109867163a.json", "deck/c012-75bdee2f1d.json", "deck/c013-19eb35c282.json", "deck/c014-d94dc39651.json", "deck/c015-074d2a1b64.json", "deck/c016-c06c889fe7.json", "deck/c017-f0a8e5a69a.json", "deck/c018-e43800a729.json", "deck/c019-845d34065a.json", "deck/c020-fd31b28b50.json", "deck/c021-aacd7b31b4.json", "deck/c022-90e1098de4.json", "deck/c023-cc7a0b5bdb.json", "deck/c024-416ee111cb.json", "deck/c025-3dcee92dbe.json", "deck/c026-f1fae5707a.json", "deck/c027-e718df4a90.json", "deck/c028-a888c710c6.json", "deck/c029-695f6a721b.json", "deck/c030-396fb9c61d.json", "deck/c031-232ae40d23.json", "deck/c032-0786451356.json", "deck/c033-7ccd007880.json", "deck/c034-f8ae3c0868.json", "deck/c035-5c501265c8.json", "deck/c036-43ccca0788.json", "deck/c037-162d963281.json", "deck/c038-30f75b8faf.json", "deck/c039-6fc2c98353.json", "deck/c040-ed863c8415.json", "deck/c041-26e7b856b4.json", "deck/c042-30bdbd10ff.json", "deck/c043-b19eae2e3c.json", "deck/c044-13dee72b0c.json", "deck/c045-28b36d1c5a.json", "deck/c046-c040574943.json", "deck/c047-017c8f0368.json", "deck/c048-c4997b6a02.json", "deck/c049-0bc5327f61.json", "deck/c050-ce908de611.json", "deck/c051-f33054b60f.json", "deck/c052-f9be28513e.json", "deck/c053-29cd5f5be6.json", "deck/c054-2061ab1d19.json", "deck/c055-32099eeb8a.json", "deck/c056-dad3928a48.json", "deck/c057-00e5d4e464.json", "deck/c058-ae13ceff4d.json", "deck/c059-bbd124bdb1.json", "deck/c060-0da3bec4de.json", "deck/c061-53b7a8510d.json", "deck/c062-8bdccfca98.json", "deck/c063-1b5a9e2bd1.json", "deck/c064-8fa4318ffd.json", "deck/c065-cb7cb10c07.json", "deck/c066-6a20ce44c3.json", "deck/p000-834d3990ff.json", "deck/p001-da5473afdb.json", "deck/p002-862b0283d2.json", "deck/p003-5fa33e2571.json", "deck/p004-f8be1311a5.json", "deck/p005-0a423d7436.json", "deck/p006-386c65acff.json", "deck/p007-02ce8f055e.json", "deck/p008-4047d3ef5c.json", "deck/p009-4ddd6aa18d.json", "deck/p010-32e6911ea6.json", "deck/p011-e0d1bffc7b.json", "deck/p012-7935f3d90a.json", "deck/p013-40c2c0bd2f.json", "deck/p014-6c59ae7150.json", "deck/p015-8c6598ccf5.json", "deck/p016-b9e8d16fbf.json", "deck/p017-ca305ceb57.json", "deck/p018-1e8afcf912.json", "deck/p019-c436803137.json", "deck/p020-2a62adf052.json", "deck/p021-9c82f20a42.json", "deck/p022-96b4b50905.json", "deck/p023-340037103f.json", "deck/p024-a7b0e60129.json", "deck/p025-1cc134135a.json", "deck/p026-c568c7f815.json", "deck/p027-4d9fcb4fba.json", "deck/p028-e66377a3d5.json", "deck/p029-70bd43385e.json", "deck/p030-9cfe12b3f3.json", "deck/p031-0e3e3d1d24.json", "deck/p032-13b26f0c11.json", "deck/p033-cbbdd71fb4.json", "deck/p034-bf113da3c4.json", "deck/p035-e30b9da6f1.json", "deck/p036-10b088b186.json", "deck/p037-50725d7462.json", "deck/p038-4ae57e8f89.json", "deck/p039-1855d5a009.json", "deck/p040-a08291c8d2.json"];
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
