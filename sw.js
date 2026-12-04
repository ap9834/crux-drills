// Crux Drills offline support (written by publish_site.py). Version: f864333289be
const SHELL = "crux-shell-f864333289be";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9a23c27693.json", "deck/c001-178c192b60.json", "deck/c002-4c61495baa.json", "deck/c003-7ff59bac18.json", "deck/c004-cce2e5f66c.json", "deck/c005-a89bf9c66d.json", "deck/c006-90ccd624d1.json", "deck/c007-baac6fd088.json", "deck/c008-20d1fc03e2.json", "deck/c009-4912eaae22.json", "deck/c010-6a54ac36e3.json", "deck/c011-08eb896703.json", "deck/c012-5cdad2cdde.json", "deck/c013-cb770cdc8a.json", "deck/c014-136fea2568.json", "deck/c015-03ba307fa0.json", "deck/c016-be316e51b3.json", "deck/c017-8c7c7520bd.json", "deck/c018-13d36f67e7.json", "deck/c019-e93540d5c4.json", "deck/c020-4b9f39c03b.json", "deck/c021-6934b17c1b.json", "deck/c022-9b4d81ad5b.json", "deck/c023-a5d4acf56e.json", "deck/c024-ea5f537d81.json", "deck/c025-412ee79c6e.json", "deck/c026-32ef7191b1.json", "deck/c027-bba2b1420f.json", "deck/c028-3faa2a31ba.json", "deck/c029-a854bc9a90.json", "deck/c030-1c9a96e4fc.json", "deck/c031-065361b890.json", "deck/c032-edb44f557f.json", "deck/c033-945254f4b4.json", "deck/c034-948e411587.json", "deck/c035-c2e4579254.json", "deck/c036-361a8b8ea9.json", "deck/c037-98326797e2.json", "deck/c038-cc2656032f.json", "deck/c039-19bba372db.json", "deck/c040-e25825c2f0.json", "deck/c041-3895b97b8e.json", "deck/c042-efd6e3957f.json", "deck/c043-42b84d7030.json", "deck/c044-df03e55213.json", "deck/c045-647cfd736f.json", "deck/c046-2a79b3c719.json", "deck/c047-2059c87cad.json", "deck/c048-0c222b3656.json", "deck/c049-c8af762fb8.json", "deck/c050-620e5b11d3.json", "deck/c051-dedfa58ff0.json", "deck/p000-221853020e.json", "deck/p001-f3d673875f.json", "deck/p002-6c97a45743.json", "deck/p003-c4e509132c.json", "deck/p004-d04cc2092e.json", "deck/p005-8e9f12337d.json", "deck/p006-aa9e40d2a8.json", "deck/p007-f2b74eefc7.json", "deck/p008-41a9968cab.json", "deck/p009-1c92ea5146.json", "deck/p010-84a2f0df1e.json", "deck/p011-d38716e8ee.json", "deck/p012-3b3ebf7343.json", "deck/p013-d0345df06c.json", "deck/p014-d486c9fe16.json", "deck/p015-06a931d654.json", "deck/p016-9527f7e493.json", "deck/p017-3fc7b615a6.json", "deck/p018-595f150196.json", "deck/p019-0d4a518a76.json", "deck/p020-45180a382c.json", "deck/p021-03156716f3.json", "deck/p022-fba305c3ab.json", "deck/p023-fa481f2e1f.json", "deck/p024-ddb32f46d6.json", "deck/p025-da94f126e0.json", "deck/p026-d6da2b4086.json"];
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
