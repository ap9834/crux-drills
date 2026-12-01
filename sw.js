// Crux Drills offline support (written by publish_site.py). Version: da9048de278f
const SHELL = "crux-shell-da9048de278f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ea4b7155df.json", "deck/c001-9984ef4b49.json", "deck/c002-963ed79c5d.json", "deck/c003-9b2184c5f4.json", "deck/c004-986ab53b3b.json", "deck/c005-ee101b8e22.json", "deck/c006-235bf0fe55.json", "deck/c007-9e011a59ce.json", "deck/c008-af16a8203b.json", "deck/c009-5fe99dd660.json", "deck/c010-30b8f181a7.json", "deck/c011-c1fd2937c4.json", "deck/c012-26d61116b0.json", "deck/c013-70fb6723df.json", "deck/c014-9198a16272.json", "deck/c015-934f3ca8fb.json", "deck/c016-6d9842decf.json", "deck/c017-b0107346d9.json", "deck/c018-098291f39f.json", "deck/c019-decd05b4b3.json", "deck/c020-f47b91900f.json", "deck/c021-949861b3bf.json", "deck/c022-7b0d2a6ab7.json", "deck/c023-df3650652a.json", "deck/c024-57d5806764.json", "deck/c025-769e09ec24.json", "deck/c026-670d447faa.json", "deck/c027-a0d708d57c.json", "deck/c028-6facb616d4.json", "deck/c029-3aaad41c29.json", "deck/c030-f0781ff031.json", "deck/c031-d02f9f4a79.json", "deck/c032-1f63589b8e.json", "deck/c033-ec5f2e1129.json", "deck/c034-6bb7edc229.json", "deck/c035-b405ec6884.json", "deck/c036-bfd9020ffc.json", "deck/c037-1854e8cb5c.json", "deck/c038-e49cedbbeb.json", "deck/c039-cb24994f78.json", "deck/p000-7a0441ccf0.json", "deck/p001-1be366409b.json", "deck/p002-46ec5857c3.json", "deck/p003-9ab5f78cbc.json", "deck/p004-9369a44b7e.json", "deck/p005-11ba091f62.json", "deck/p006-7f02f88e12.json", "deck/p007-dd817e3aa9.json", "deck/p008-6312da3242.json", "deck/p009-81dbe90836.json", "deck/p010-b617e47325.json", "deck/p011-a1242aaf40.json", "deck/p012-a3e6f9f59c.json", "deck/p013-11264300d1.json", "deck/p014-2797dca69c.json", "deck/p015-3cf35d12b2.json"];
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
