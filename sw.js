// Crux Drills offline support (written by publish_site.py). Version: e7120b2e3253
const SHELL = "crux-shell-e7120b2e3253";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0525a998d5.json", "deck/c001-ac95a9d029.json", "deck/c002-1f706503ad.json", "deck/c003-728b76907d.json", "deck/c004-5ec8dec795.json", "deck/c005-7ec03bd568.json", "deck/c006-bc5409413e.json", "deck/c007-4989615db6.json", "deck/c008-bd63d055fc.json", "deck/c009-e750ecefeb.json", "deck/c010-c39c724214.json", "deck/c011-980cbacb1e.json", "deck/c012-1a5b4b71e5.json", "deck/c013-461e4a0ca7.json", "deck/c014-e31cdafad0.json", "deck/c015-c823757bb0.json", "deck/c016-d5339226ea.json", "deck/c017-ef1415bf5f.json", "deck/c018-3d30cd9fd7.json", "deck/c019-fc48801259.json", "deck/c020-d11179ebc8.json", "deck/c021-9d43054ae5.json", "deck/c022-23e99e15cc.json", "deck/c023-571060977a.json", "deck/c024-be836422cd.json", "deck/c025-7040281da2.json", "deck/c026-065a3eb45c.json", "deck/c027-1f2645e5ff.json", "deck/c028-23a3620c30.json", "deck/c029-bf1f252b80.json", "deck/c030-c7108f8e46.json", "deck/c031-82876b8e6b.json", "deck/c032-f19834ef43.json", "deck/c033-39295feb9b.json", "deck/c034-142ab5bbed.json", "deck/c035-8aeb747cf1.json", "deck/c036-cfd25dd01d.json", "deck/c037-06f8003db4.json", "deck/c038-45de88bb39.json", "deck/c039-f1a4a347d2.json", "deck/c040-b34e74a7ec.json", "deck/c041-68af57349c.json", "deck/c042-406cf558d9.json", "deck/c043-425ad1500f.json", "deck/c044-4be4a6b5e5.json", "deck/c045-7802004838.json", "deck/c046-58db179f6c.json", "deck/c047-43e7f5c0c6.json", "deck/c048-1a50c7d145.json", "deck/c049-0141279f51.json", "deck/c050-fb418197e8.json", "deck/c051-610e3fbf2a.json", "deck/c052-d2043a8d0b.json", "deck/c053-40eed5129a.json", "deck/c054-7e02aeace9.json", "deck/c055-c36393afc7.json", "deck/c056-56c2c87c2e.json", "deck/c057-be4ef194da.json", "deck/c058-b5abecfbc2.json", "deck/c059-0c1c68bf8a.json", "deck/c060-31bf1f3246.json", "deck/c061-be8cf9d439.json", "deck/c062-9fd3960904.json", "deck/c063-26d9cf455a.json", "deck/c064-07fa52b67a.json", "deck/p000-ac911ed1a9.json", "deck/p001-4c504978f0.json", "deck/p002-7cd35bc0bc.json", "deck/p003-2307af6701.json", "deck/p004-7c6834bf03.json", "deck/p005-cc5bdb590f.json", "deck/p006-9d988cc12c.json", "deck/p007-6b13132a73.json", "deck/p008-cb214265cf.json", "deck/p009-304445e68d.json", "deck/p010-2caeb5f27d.json", "deck/p011-929a9e1062.json", "deck/p012-b4372a2670.json", "deck/p013-df0eac013e.json", "deck/p014-c75356dd9f.json", "deck/p015-29b26ebc25.json", "deck/p016-5827f1eb8f.json", "deck/p017-455dc3bbb2.json", "deck/p018-cbc7b3f92a.json", "deck/p019-a61adfe39f.json", "deck/p020-4760500b41.json", "deck/p021-5e795f0f36.json", "deck/p022-f8fb352509.json", "deck/p023-051478c73b.json", "deck/p024-e8fc8d112b.json", "deck/p025-1c82aa6a5d.json", "deck/p026-2e21488e3f.json", "deck/p027-aa65fbd8d7.json", "deck/p028-0f993d00d5.json", "deck/p029-2362e2285c.json", "deck/p030-72b1afc02c.json", "deck/p031-0b46b469b9.json", "deck/p032-f8c9056028.json", "deck/p033-57c8015b4d.json", "deck/p034-a15ef3dbf2.json", "deck/p035-68fe2ccdaa.json", "deck/p036-84a98afb6c.json", "deck/p037-980682d61d.json", "deck/p038-b87b3eca88.json"];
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
