// Crux Drills offline support (written by publish_site.py). Version: 2bca44932fcb
const SHELL = "crux-shell-2bca44932fcb";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0c97d6006f.json", "deck/c001-acabcc8a1e.json", "deck/c002-3ef8cba6c2.json", "deck/c003-c19da88536.json", "deck/c004-98ef62b104.json", "deck/c005-6080d80665.json", "deck/c006-fb5def4cc8.json", "deck/c007-be40ba6774.json", "deck/c008-bf67197cd5.json", "deck/c009-7e94f1f4c3.json", "deck/c010-0fc1450dd2.json", "deck/c011-42051b14bc.json", "deck/c012-c193eecbd3.json", "deck/c013-3ecc58cd5d.json", "deck/c014-4fd3a7deaa.json", "deck/c015-6ccf82c666.json", "deck/c016-0541ba741c.json", "deck/c017-3f90924efc.json", "deck/c018-0acff53d40.json", "deck/c019-ebf59b0189.json", "deck/c020-5dc5505186.json", "deck/c021-1c9ba35c1d.json", "deck/c022-7418a31a15.json", "deck/c023-9c08c261b3.json", "deck/c024-ae14f6b188.json", "deck/c025-46ba2751ee.json", "deck/c026-f065e5618d.json", "deck/c027-1815371390.json", "deck/c028-b0e8e7355b.json", "deck/c029-20113fa50b.json", "deck/c030-cc415677a3.json", "deck/c031-0272056a9a.json", "deck/c032-d33b1e1b55.json", "deck/c033-d33ea7cef6.json", "deck/c034-b0ae69b43b.json", "deck/c035-e6ae2eebad.json", "deck/c036-bcd092f46f.json", "deck/c037-d8f3fc8dfd.json", "deck/c038-d42e1507ee.json", "deck/c039-0a0ac563b9.json", "deck/c040-c7b56311f3.json", "deck/c041-7e15b552d6.json", "deck/c042-8bddb49588.json", "deck/c043-675cd87a38.json", "deck/c044-0ce0b0ab87.json", "deck/c045-20d7d21a22.json", "deck/c046-bed2a95678.json", "deck/c047-026ae3a96b.json", "deck/c048-3c7624f562.json", "deck/c049-8ff43118bc.json", "deck/c050-0826ec514a.json", "deck/c051-ca9e3f722b.json", "deck/c052-2a51141898.json", "deck/c053-975bcbad9d.json", "deck/c054-be447c9c8d.json", "deck/c055-4634efe1c9.json", "deck/c056-bb00fd20ca.json", "deck/c057-d48ed75730.json", "deck/c058-2ba91fd64f.json", "deck/c059-f3d51daf5d.json", "deck/p000-7aa2181b6b.json", "deck/p001-dd9fc56d32.json", "deck/p002-8e97e82f16.json", "deck/p003-08353f9588.json", "deck/p004-96cb39a3f9.json", "deck/p005-73bd082446.json", "deck/p006-33d2b7f40a.json", "deck/p007-2d2b714849.json", "deck/p008-ae8edba1ba.json", "deck/p009-1e224cd431.json", "deck/p010-745e5f6c55.json", "deck/p011-c4804847b6.json", "deck/p012-58c362287a.json", "deck/p013-ddfe153c24.json", "deck/p014-8510ed0a04.json", "deck/p015-443610f522.json", "deck/p016-d139f70255.json", "deck/p017-37e1a20999.json", "deck/p018-b729d7c0f4.json", "deck/p019-f65f460f35.json", "deck/p020-ce874ef122.json", "deck/p021-9ab617d400.json", "deck/p022-1bd33fcbc5.json", "deck/p023-f33120004c.json", "deck/p024-1c85d3fa70.json", "deck/p025-cd5f1e114d.json", "deck/p026-5e6ea65418.json", "deck/p027-da78ad2395.json", "deck/p028-12b2e29fd0.json", "deck/p029-3d498694d0.json", "deck/p030-1e0e5af87b.json", "deck/p031-bdfcf3593f.json", "deck/p032-1c06a8b056.json", "deck/p033-dc856ca452.json", "deck/p034-4bea2d7acf.json"];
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
