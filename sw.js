// Crux Drills offline support (written by publish_site.py). Version: 3619aee2f144
const SHELL = "crux-shell-3619aee2f144";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-1c37d30981.json", "deck/c001-8065d8c287.json", "deck/c002-76a0ea58f3.json", "deck/c003-50f00f1643.json", "deck/c004-de8de6b4bd.json", "deck/c005-ed6b56edfd.json", "deck/c006-7999562b48.json", "deck/c007-7bb41359b0.json", "deck/c008-72a610e03c.json", "deck/c009-3c411d0965.json", "deck/c010-10433b283e.json", "deck/c011-8f057b88a0.json", "deck/c012-2d50a2e47b.json", "deck/c013-49b9802424.json", "deck/c014-a92c60e621.json", "deck/c015-c9f2664b18.json", "deck/c016-93bb85e645.json", "deck/c017-d261297202.json", "deck/c018-8a82d2d9be.json", "deck/c019-ba950bca17.json", "deck/c020-91a979bb43.json", "deck/c021-4085dda6c4.json", "deck/c022-6e4eeac531.json", "deck/c023-5695e78095.json", "deck/c024-8920d79952.json", "deck/c025-97047e3e2e.json", "deck/c026-2e609c316b.json", "deck/c027-90f825028b.json", "deck/c028-5d6aadfcb3.json", "deck/c029-9181000bc3.json", "deck/c030-c1ce54a58a.json", "deck/c031-0bc3b016d2.json", "deck/c032-121d674859.json", "deck/c033-4cc1663920.json", "deck/c034-29f43bfc7d.json", "deck/c035-da1a77d410.json", "deck/c036-88d1c70139.json", "deck/c037-8c7ced8204.json", "deck/c038-091e400a66.json", "deck/c039-63544b2a5f.json", "deck/c040-3f90f3ff44.json", "deck/c041-2dffaf2c94.json", "deck/c042-b4b8d7b100.json", "deck/c043-477190c2fb.json", "deck/c044-28122b1af1.json", "deck/p000-bf05bdb15e.json", "deck/p001-1cac550b93.json", "deck/p002-d1efa04d0e.json", "deck/p003-1842c4f815.json", "deck/p004-b31e7ac0db.json", "deck/p005-15fcd78b0f.json", "deck/p006-cff1608a6e.json", "deck/p007-551c84ac04.json", "deck/p008-5e324c5e7e.json", "deck/p009-46dc4e06ff.json", "deck/p010-402a75b29a.json", "deck/p011-ce6245bfab.json", "deck/p012-ff2e090197.json", "deck/p013-955b69be9a.json", "deck/p014-8dbceeb639.json", "deck/p015-8d7dc2d7da.json", "deck/p016-cb6547c75a.json", "deck/p017-1b3b2b95cb.json", "deck/p018-5a1921f5e1.json", "deck/p019-9c96b93c3d.json"];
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
