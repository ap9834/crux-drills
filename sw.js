// Crux Drills offline support (written by publish_site.py). Version: 80cfea6eab4d
const SHELL = "crux-shell-80cfea6eab4d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5cb456a106.json", "deck/c001-45382eed7e.json", "deck/c002-4fb83834d4.json", "deck/c003-00d0c2a664.json", "deck/c004-f8b5d46991.json", "deck/c005-dffc49cdc9.json", "deck/c006-b092707186.json", "deck/c007-3c4166257d.json", "deck/c008-00b7e03063.json", "deck/c009-2e65c216bf.json", "deck/c010-c568739e03.json", "deck/c011-8abe7b9b60.json", "deck/c012-2812479197.json", "deck/c013-c98bb68973.json", "deck/c014-acaea334ea.json", "deck/c015-d4aac78eb7.json", "deck/c016-58b8a22e06.json", "deck/c017-c91d1b8eeb.json", "deck/c018-199cea2015.json", "deck/c019-bc6f8e3fd4.json", "deck/c020-c93d5f20e2.json", "deck/c021-be7fad0e56.json", "deck/c022-8fec6a3900.json", "deck/c023-b546dae3a0.json", "deck/c024-146d97456c.json", "deck/c025-8eb4f368b4.json", "deck/c026-504b856d9d.json", "deck/c027-3e0ba97bc1.json", "deck/c028-47d041cb10.json", "deck/c029-b69cf0217f.json", "deck/c030-c90ff9f8ed.json", "deck/c031-99b57ae877.json", "deck/c032-e7ff1286b7.json", "deck/c033-32511b3b73.json", "deck/c034-82423a07f5.json", "deck/c035-3c24b89b87.json", "deck/c036-bcb68ea316.json", "deck/c037-daed3ee9a9.json", "deck/c038-bae20854bd.json", "deck/c039-a04d7d6a02.json", "deck/c040-61ede079f1.json", "deck/c041-d512fa2c5f.json", "deck/c042-cf8658de3e.json", "deck/c043-df2be01442.json", "deck/c044-4cecf54407.json", "deck/c045-8252bd25cb.json", "deck/c046-14caef4487.json", "deck/c047-573c564d0b.json", "deck/c048-baf6a4fd11.json", "deck/c049-9f20a34d35.json", "deck/c050-3c36c902a6.json", "deck/c051-2181922fbc.json", "deck/c052-0c80a67882.json", "deck/c053-cff4d26e36.json", "deck/c054-291aa1d821.json", "deck/p000-d276397873.json", "deck/p001-4ed369218e.json", "deck/p002-773c4db614.json", "deck/p003-d5716df9ce.json", "deck/p004-ab6e718e09.json", "deck/p005-263aed3197.json", "deck/p006-e3342ab7b6.json", "deck/p007-fa64c47b22.json", "deck/p008-bad0ab08b7.json", "deck/p009-571bfc28f8.json", "deck/p010-907e5bf179.json", "deck/p011-beac048df7.json", "deck/p012-a3dc7f0114.json", "deck/p013-b980a90383.json", "deck/p014-5d5799ef18.json", "deck/p015-f17e339ea1.json", "deck/p016-c0a4d1dccc.json", "deck/p017-953a3aabb4.json", "deck/p018-abe0f86e14.json", "deck/p019-4800ebf6ba.json", "deck/p020-ad8e28bb59.json", "deck/p021-c5ca2e811f.json", "deck/p022-a416981e39.json", "deck/p023-a608b20b3c.json", "deck/p024-243ed07af1.json", "deck/p025-32e03d82fc.json", "deck/p026-9538d6f768.json", "deck/p027-04d27c9494.json", "deck/p028-100a98cc3b.json", "deck/p029-83b89113eb.json"];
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
