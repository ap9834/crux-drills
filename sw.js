// Crux Drills offline support (written by publish_site.py). Version: 485bb79edf4f
const SHELL = "crux-shell-485bb79edf4f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-abae1f03e8.json", "deck/c001-61984425b0.json", "deck/c002-687c539490.json", "deck/c003-567de96b85.json", "deck/c004-e3724028ab.json", "deck/c005-8f3c542fca.json", "deck/c006-fc068142b7.json", "deck/c007-16d499ab76.json", "deck/c008-995579bd9a.json", "deck/c009-ad3e3310ad.json", "deck/c010-cb520a4e3f.json", "deck/c011-762d0a5a15.json", "deck/c012-aeb43970b6.json", "deck/c013-b814a0d119.json", "deck/c014-21e778ba0d.json", "deck/c015-1996c8ce4c.json", "deck/c016-55ceeed423.json", "deck/c017-83e14b6c4b.json", "deck/c018-3346ff60a7.json", "deck/c019-3581d9824e.json", "deck/c020-7bc270c2a1.json", "deck/c021-7cfdfbf6e4.json", "deck/c022-09ba03ec60.json", "deck/c023-e6373013e8.json", "deck/c024-19397797ab.json", "deck/c025-0ea9c14cb0.json", "deck/c026-813280bcb0.json", "deck/c027-e378864862.json", "deck/c028-271d771c70.json", "deck/c029-9636fb934b.json", "deck/c030-1872cb47d9.json", "deck/c031-dcb184027b.json", "deck/c032-1df4d25657.json", "deck/c033-e6a59e55a8.json", "deck/c034-6176f107e4.json", "deck/c035-19eccd4a13.json", "deck/c036-9204957b35.json", "deck/c037-e8daee715b.json", "deck/c038-e9aceda2e4.json", "deck/c039-bc6e1becc2.json", "deck/c040-eeb40a0d38.json", "deck/c041-7e2ce40c13.json", "deck/c042-224a3f2b3e.json", "deck/c043-a0517e9b84.json", "deck/c044-276f2bb4aa.json", "deck/c045-e45d4fabe7.json", "deck/c046-344109c703.json", "deck/c047-b2bed33b4f.json", "deck/c048-3282b88a66.json", "deck/c049-16b4044355.json", "deck/c050-f726170217.json", "deck/c051-66837a5905.json", "deck/c052-db7cd14999.json", "deck/c053-6582e53ee1.json", "deck/c054-7663e4f355.json", "deck/c055-f7829168b1.json", "deck/c056-b2388b4bd3.json", "deck/c057-046322ae39.json", "deck/c058-b7b47d71ac.json", "deck/c059-7870fc00b7.json", "deck/c060-67c8a20bb4.json", "deck/c061-494652d281.json", "deck/c062-dcb3201e5e.json", "deck/c063-d06baa19c3.json", "deck/c064-d86b3fe1f4.json", "deck/c065-782b847645.json", "deck/c066-9c2f85bb64.json", "deck/c067-264462b577.json", "deck/p000-f98cfda5d8.json", "deck/p001-b61b5617d9.json", "deck/p002-f835cda0cd.json", "deck/p003-32ddf43e94.json", "deck/p004-59d2c2d753.json", "deck/p005-46a306450a.json", "deck/p006-4ae380edf4.json", "deck/p007-113d21e57f.json", "deck/p008-9dad707c4a.json", "deck/p009-2c889fb46d.json", "deck/p010-70256c3f2a.json", "deck/p011-e7880d9106.json", "deck/p012-f8a93808ee.json", "deck/p013-0cb1805f9a.json", "deck/p014-22d0d68ad5.json", "deck/p015-ff25164b85.json", "deck/p016-3bdeedaa83.json", "deck/p017-821f5ec648.json", "deck/p018-6aa6e20452.json", "deck/p019-e83f4f2562.json", "deck/p020-5118bf7d28.json", "deck/p021-ad8e9349cd.json", "deck/p022-ba970fb17f.json", "deck/p023-ce98b805b2.json", "deck/p024-887f8826c8.json", "deck/p025-461d6db199.json", "deck/p026-b1b0b886c0.json", "deck/p027-fb4c44d0f1.json", "deck/p028-73fb2f4bcd.json", "deck/p029-55c3724843.json", "deck/p030-ccff0f080c.json", "deck/p031-f554c0f114.json", "deck/p032-926210c064.json", "deck/p033-e6729b748b.json", "deck/p034-796673315d.json", "deck/p035-18e842528b.json", "deck/p036-6cbe5b61d0.json", "deck/p037-22ca22e18e.json", "deck/p038-c67d3a4851.json", "deck/p039-955f8f7b91.json", "deck/p040-2edd8fbace.json"];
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
