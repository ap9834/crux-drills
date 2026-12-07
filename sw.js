// Crux Drills offline support (written by publish_site.py). Version: d0d32cd6e3a7
const SHELL = "crux-shell-d0d32cd6e3a7";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8125b00b8f.json", "deck/c001-031d8b6d44.json", "deck/c002-4970907e69.json", "deck/c003-5fb6b626f2.json", "deck/c004-dc72dcfd8e.json", "deck/c005-acac92923a.json", "deck/c006-2eb3599a29.json", "deck/c007-a9a89f3de1.json", "deck/c008-938e65c967.json", "deck/c009-75115d3ab0.json", "deck/c010-4f625b3aa7.json", "deck/c011-09cb25484a.json", "deck/c012-a13d9a606d.json", "deck/c013-e0bdb0362f.json", "deck/c014-f6a30c3793.json", "deck/c015-32dbc5d0b2.json", "deck/c016-1da87cd158.json", "deck/c017-55b34f23dd.json", "deck/c018-c25044de72.json", "deck/c019-170b31d622.json", "deck/c020-00f58baaf5.json", "deck/c021-9b4dc94751.json", "deck/c022-d14c728f89.json", "deck/c023-488d6ed363.json", "deck/c024-d2d4e5729d.json", "deck/c025-858dd12a31.json", "deck/c026-ba867766d3.json", "deck/c027-0ca628d7a3.json", "deck/c028-5e69ce2440.json", "deck/c029-c926880412.json", "deck/c030-7ede81f035.json", "deck/c031-005a67cc48.json", "deck/c032-69ffb9018f.json", "deck/c033-0da31c6fb9.json", "deck/c034-fb5c40eb25.json", "deck/c035-9191cc9a28.json", "deck/c036-408b465c35.json", "deck/c037-c2ab850f9e.json", "deck/c038-ea0cfbd4ad.json", "deck/c039-9cd61ee7cc.json", "deck/c040-156f26f507.json", "deck/c041-5cc639ed2d.json", "deck/c042-f90e464f70.json", "deck/c043-f0f7f10efa.json", "deck/c044-f1563058fd.json", "deck/c045-22326ee339.json", "deck/c046-0ebbdc7f59.json", "deck/c047-fd006b166b.json", "deck/c048-ec42ca4b87.json", "deck/c049-3bfc396c99.json", "deck/c050-57f7d14979.json", "deck/c051-ce7ce87a1a.json", "deck/c052-243e4cc74e.json", "deck/c053-bd16308943.json", "deck/c054-23550064db.json", "deck/c055-a4e6514ec0.json", "deck/c056-573eb67d71.json", "deck/c057-0f1ecf7967.json", "deck/c058-b75a1f6f79.json", "deck/c059-345147358e.json", "deck/c060-11f777d78e.json", "deck/c061-b790f044b4.json", "deck/c062-cec3bc2736.json", "deck/c063-a707a6d4c9.json", "deck/c064-a9cfb604d5.json", "deck/p000-0d481c3037.json", "deck/p001-5a5b86c184.json", "deck/p002-920fdedf3f.json", "deck/p003-6cd61dd8d5.json", "deck/p004-6e78ae5f63.json", "deck/p005-9d7efca955.json", "deck/p006-564c9324a2.json", "deck/p007-c1d09fb7c5.json", "deck/p008-c0f78d2edd.json", "deck/p009-c0cdad625a.json", "deck/p010-8b06457fe4.json", "deck/p011-4daf955223.json", "deck/p012-091c56dfd8.json", "deck/p013-0dc385d63c.json", "deck/p014-3c22fe9ae4.json", "deck/p015-6e99f85f55.json", "deck/p016-5b19102d87.json", "deck/p017-f0a75cf999.json", "deck/p018-c413daec65.json", "deck/p019-81be5e21e1.json", "deck/p020-8a422278ee.json", "deck/p021-0ed0e80971.json", "deck/p022-5c942a3198.json", "deck/p023-1080f38d15.json", "deck/p024-deb2d0e826.json", "deck/p025-f039b2e6b7.json", "deck/p026-c613beb4ca.json", "deck/p027-905044b415.json", "deck/p028-709b3bd383.json", "deck/p029-09e3cbeadf.json", "deck/p030-e3c5463f5e.json", "deck/p031-3a427be171.json", "deck/p032-c790067685.json", "deck/p033-3beff408de.json", "deck/p034-86b68f2dfc.json", "deck/p035-7d5f0167a8.json", "deck/p036-cb01eb9584.json", "deck/p037-56cae01e8e.json", "deck/p038-8ec4bcd5ee.json"];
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
