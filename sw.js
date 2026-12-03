// Crux Drills offline support (written by publish_site.py). Version: 06752fdc88d5
const SHELL = "crux-shell-06752fdc88d5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-d542d40d7e.json", "deck/c001-c0d7913ea6.json", "deck/c002-7d4fb769e3.json", "deck/c003-774c577a61.json", "deck/c004-b39d4a2ba5.json", "deck/c005-368f9b2fd6.json", "deck/c006-f72260b61e.json", "deck/c007-844b7ad747.json", "deck/c008-715efd639d.json", "deck/c009-e0f128375e.json", "deck/c010-eb7f92ea86.json", "deck/c011-501616cc93.json", "deck/c012-631334a0f2.json", "deck/c013-34b3c4ea02.json", "deck/c014-bb1634ea1a.json", "deck/c015-bad0776081.json", "deck/c016-a6462d322a.json", "deck/c017-ae549c9dc4.json", "deck/c018-cc34fe011d.json", "deck/c019-56eb0437ad.json", "deck/c020-941d0a47a8.json", "deck/c021-bb30934310.json", "deck/c022-cc33e4cb39.json", "deck/c023-00403dc503.json", "deck/c024-b92304d75b.json", "deck/c025-93d9cb6db2.json", "deck/c026-c5bff70a8b.json", "deck/c027-0a78d772ac.json", "deck/c028-ba0ce4e238.json", "deck/c029-a7694111a0.json", "deck/c030-02d680dc80.json", "deck/c031-c9441e6cf0.json", "deck/c032-bc2220d7b1.json", "deck/c033-f90685d1b1.json", "deck/c034-479dedf2ea.json", "deck/c035-9cf51737de.json", "deck/c036-1373442526.json", "deck/c037-a987d8d396.json", "deck/c038-2c4a8417fe.json", "deck/c039-b00e5d0ea6.json", "deck/c040-15c2e091cf.json", "deck/c041-e53449d83e.json", "deck/c042-0812fa41fa.json", "deck/c043-0d5c1bb2f8.json", "deck/c044-225596ff04.json", "deck/c045-cede8b5fee.json", "deck/c046-2e1d93aef8.json", "deck/p000-0f58d362e6.json", "deck/p001-a367bce19f.json", "deck/p002-bb1c647e1e.json", "deck/p003-4acf9ff593.json", "deck/p004-a9249277b8.json", "deck/p005-7565f263aa.json", "deck/p006-ca854a3ec9.json", "deck/p007-829d8362ef.json", "deck/p008-657058218e.json", "deck/p009-944877b760.json", "deck/p010-8177e6e043.json", "deck/p011-dcd5e04960.json", "deck/p012-d5b17c5f75.json", "deck/p013-10d6e772e3.json", "deck/p014-8f485074bf.json", "deck/p015-0968a37035.json", "deck/p016-c6b585e0e9.json", "deck/p017-5469fa8dc9.json", "deck/p018-973f9a2631.json", "deck/p019-f61ff8277f.json", "deck/p020-6b93f65e7f.json", "deck/p021-cbdb5349b1.json", "deck/p022-540710a39c.json"];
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
