// Crux Drills offline support (written by publish_site.py). Version: c06aa1634cc5
const SHELL = "crux-shell-c06aa1634cc5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9ec6926680.json", "deck/c001-e5177ad4ee.json", "deck/c002-37479e9f6f.json", "deck/c003-dfb50e55b5.json", "deck/c004-4e23c6db2e.json", "deck/c005-9fd11f03f1.json", "deck/c006-5ba34f0a52.json", "deck/c007-934a7ddd3e.json", "deck/c008-4433ddb611.json", "deck/c009-74629fd16b.json", "deck/c010-89b07b2bd2.json", "deck/c011-104c6c1132.json", "deck/c012-5897c1aa54.json", "deck/c013-dda3a4bd52.json", "deck/c014-c056248935.json", "deck/c015-b468c44934.json", "deck/c016-57b09db698.json", "deck/c017-9ee5c09ae4.json", "deck/c018-fb8f341126.json", "deck/c019-b252007e8c.json", "deck/c020-a9583df92c.json", "deck/c021-48a839ac8c.json", "deck/c022-ec11f3dab5.json", "deck/c023-93b69eda41.json", "deck/c024-d739668c18.json", "deck/c025-48a1407255.json", "deck/c026-8eb252f985.json", "deck/c027-51c4fd7727.json", "deck/c028-9bfad295f0.json", "deck/c029-64b0952b81.json", "deck/c030-a06652aaf4.json", "deck/c031-91c8836142.json", "deck/c032-6b9f8a1d0d.json", "deck/c033-8af6c49cf3.json", "deck/c034-ed4c0857f4.json", "deck/c035-5d7bb76e45.json", "deck/c036-039bcbdf82.json", "deck/c037-38f10d27e5.json", "deck/c038-c41192c245.json", "deck/c039-d0e9f4db51.json", "deck/c040-1f2baef23a.json", "deck/c041-4be08ce2f5.json", "deck/c042-d1decf9e90.json", "deck/c043-da70778e47.json", "deck/c044-90a41b3ae9.json", "deck/c045-d05d27bef9.json", "deck/c046-84755b1878.json", "deck/c047-3b9bea0883.json", "deck/c048-3586aefe84.json", "deck/c049-bfb33f8ac6.json", "deck/c050-9538a8daef.json", "deck/c051-633b0bd48a.json", "deck/c052-d06eb03fb9.json", "deck/c053-170357e96f.json", "deck/c054-621db97c13.json", "deck/c055-69f8dcbab4.json", "deck/c056-71b49ff0dc.json", "deck/c057-117bf9dce7.json", "deck/c058-f38ce41164.json", "deck/c059-e28b8092f8.json", "deck/c060-21926e4de7.json", "deck/c061-4f0f0dcfb0.json", "deck/c062-8d8cf1e5e7.json", "deck/p000-2a68669e24.json", "deck/p001-968faa3018.json", "deck/p002-925b410cdb.json", "deck/p003-b41624e0d7.json", "deck/p004-fc8fe372be.json", "deck/p005-bed4b656d8.json", "deck/p006-9c6d92236b.json", "deck/p007-962e0b3a5c.json", "deck/p008-e1ade35ec4.json", "deck/p009-a0eeff93e8.json", "deck/p010-f07514b688.json", "deck/p011-59f1ce9d16.json", "deck/p012-7bde20a039.json", "deck/p013-d99e42a214.json", "deck/p014-515e8094a1.json", "deck/p015-50509331c1.json", "deck/p016-c6a09f5bab.json", "deck/p017-cd940ad316.json", "deck/p018-fa34c14352.json", "deck/p019-27cc8ad6bf.json", "deck/p020-56935ba753.json", "deck/p021-e5a377b112.json", "deck/p022-70e610302e.json", "deck/p023-2a1471713a.json", "deck/p024-bf6f9795f2.json", "deck/p025-89890305db.json", "deck/p026-55dcbb89d1.json", "deck/p027-a9d13ab378.json", "deck/p028-c46fa57d77.json", "deck/p029-9b66bc6828.json", "deck/p030-d20d8df6ea.json", "deck/p031-1a74b2ca35.json", "deck/p032-aca4730acc.json", "deck/p033-fbcececb74.json", "deck/p034-0639d56ded.json", "deck/p035-12fe1b7e98.json", "deck/p036-3d72324497.json"];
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
