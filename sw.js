// Crux Drills offline support (written by publish_site.py). Version: 1519cec343a3
const SHELL = "crux-shell-1519cec343a3";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e231dd7fee.json", "deck/c001-4624947559.json", "deck/c002-976afa52e6.json", "deck/c003-73f9d041e2.json", "deck/c004-e3f7a01e69.json", "deck/c005-4e8c6c6409.json", "deck/c006-54feb6fe5b.json", "deck/c007-20ad96d8ff.json", "deck/c008-00e62bfaa2.json", "deck/c009-285a737051.json", "deck/c010-9669500acc.json", "deck/c011-a81914febb.json", "deck/c012-83a02d83f3.json", "deck/c013-2135c2bc71.json", "deck/c014-bce373ae94.json", "deck/c015-1e86ab14e8.json", "deck/c016-00587a706f.json", "deck/c017-61786fae7b.json", "deck/c018-231e4ce496.json", "deck/c019-0d35e0f141.json", "deck/c020-92e3d51838.json", "deck/c021-1db9db9a4f.json", "deck/c022-45bb505bf5.json", "deck/c023-106909dbd4.json", "deck/c024-be94ad9d92.json", "deck/c025-1ca8d1ecfa.json", "deck/c026-3ccb2ee25b.json", "deck/c027-6cfc368f04.json", "deck/c028-e8b74a150b.json", "deck/c029-622b6f1a52.json", "deck/c030-e5868d4b9d.json", "deck/c031-2f00650388.json", "deck/c032-5602f31413.json", "deck/c033-ead7fa10d3.json", "deck/c034-ac147a21f2.json", "deck/c035-0cf8aabb63.json", "deck/c036-deaaa55558.json", "deck/c037-fd1afe1dbf.json", "deck/c038-d4eb4fa434.json", "deck/c039-f487ad7d17.json", "deck/c040-dfeb8283c9.json", "deck/p000-7409771972.json", "deck/p001-7bc92a1060.json", "deck/p002-23722f5920.json", "deck/p003-22a409219c.json", "deck/p004-aae08c7c85.json", "deck/p005-71e9edf82a.json", "deck/p006-8b3d01c42e.json", "deck/p007-d4885f2c9f.json", "deck/p008-bfec6c9373.json", "deck/p009-227d88527f.json", "deck/p010-f454f73158.json", "deck/p011-bac429a3d5.json", "deck/p012-112e34c03f.json", "deck/p013-124e7b717e.json", "deck/p014-bead065a3d.json", "deck/p015-79a7cb91d0.json", "deck/p016-31552853a1.json", "deck/p017-0970f2cbe4.json"];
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
