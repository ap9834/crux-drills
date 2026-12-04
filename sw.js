// Crux Drills offline support (written by publish_site.py). Version: 003cbe3dade7
const SHELL = "crux-shell-003cbe3dade7";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ca57aa6051.json", "deck/c001-f18b1e1ed7.json", "deck/c002-ee8ba0b97a.json", "deck/c003-3c4503e49b.json", "deck/c004-d45830ca5e.json", "deck/c005-b9bff1a02c.json", "deck/c006-2d1dc6baf0.json", "deck/c007-c089d943a9.json", "deck/c008-3acfc6c93b.json", "deck/c009-328e022ec0.json", "deck/c010-10d5ee8f24.json", "deck/c011-ade3e6fd9a.json", "deck/c012-7da4262fd9.json", "deck/c013-952d3f6e3e.json", "deck/c014-2ec55c8ed1.json", "deck/c015-386f3f5642.json", "deck/c016-1d1ce15dd9.json", "deck/c017-999e4050c8.json", "deck/c018-859c4f3808.json", "deck/c019-b362f6acc7.json", "deck/c020-b783a3cb94.json", "deck/c021-c4f387344e.json", "deck/c022-8c64068584.json", "deck/c023-e0f39cec87.json", "deck/c024-67416bd306.json", "deck/c025-28e9f05345.json", "deck/c026-aac0772bfc.json", "deck/c027-919e487615.json", "deck/c028-d0443f89e6.json", "deck/c029-93174c2f71.json", "deck/c030-a7d36b3681.json", "deck/c031-8a3f717582.json", "deck/c032-2e9383154a.json", "deck/c033-2bb21374f3.json", "deck/c034-7b3e83f341.json", "deck/c035-366220beda.json", "deck/c036-6674306cf5.json", "deck/c037-01cfb4fc1b.json", "deck/c038-ad9d9ebbd8.json", "deck/c039-fa3316369f.json", "deck/c040-bbfabd11c0.json", "deck/c041-3b8bbe482a.json", "deck/c042-c56fdca617.json", "deck/c043-b026fbb7e6.json", "deck/c044-b875bfc346.json", "deck/c045-44345d5dd7.json", "deck/c046-47cea6f3a3.json", "deck/c047-67141d57e6.json", "deck/c048-38ec3d2289.json", "deck/c049-a6647e0261.json", "deck/c050-d7361dbfe7.json", "deck/c051-a2c6fbaa7b.json", "deck/c052-75ebc8c7eb.json", "deck/c053-7abc614280.json", "deck/c054-b34458b696.json", "deck/p000-e37fec3293.json", "deck/p001-ee05596294.json", "deck/p002-2ddfa31caa.json", "deck/p003-383e20eff7.json", "deck/p004-3bff3e026f.json", "deck/p005-bb7ace4c66.json", "deck/p006-ae04e0f115.json", "deck/p007-1b535a9916.json", "deck/p008-88ff414ba8.json", "deck/p009-61090cd907.json", "deck/p010-b6f54ea796.json", "deck/p011-f19b6aeae5.json", "deck/p012-621aff8ccf.json", "deck/p013-3610217a6e.json", "deck/p014-8f7baf84c0.json", "deck/p015-b83fe201fc.json", "deck/p016-92a32b31b4.json", "deck/p017-f746aafaf7.json", "deck/p018-c3e5aab6be.json", "deck/p019-e0bd2c5383.json", "deck/p020-cd3af24926.json", "deck/p021-5ce255373c.json", "deck/p022-793dd0dca2.json", "deck/p023-955896d73c.json", "deck/p024-7ca4f37bb9.json", "deck/p025-d654d93e55.json", "deck/p026-789e28b1a4.json", "deck/p027-854115c9a6.json", "deck/p028-0d09f286a2.json", "deck/p029-1f690228cf.json"];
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
