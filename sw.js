// Crux Drills offline support (written by publish_site.py). Version: bb1edbdb2c40
const SHELL = "crux-shell-bb1edbdb2c40";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-11aaae0a99.json", "deck/c001-cc1e538ab8.json", "deck/c002-7d2b6a0552.json", "deck/c003-83b916cd7b.json", "deck/c004-9fc75f44bf.json", "deck/c005-862b9b1ba6.json", "deck/c006-2c73759a4d.json", "deck/c007-fe4cdcc901.json", "deck/c008-cfa3a659bc.json", "deck/c009-2cc57d640b.json", "deck/c010-f25e34968c.json", "deck/c011-a4336b77e2.json", "deck/c012-f7135def4f.json", "deck/c013-bc5ec7aaac.json", "deck/c014-b2f2da70f7.json", "deck/c015-4f40de413a.json", "deck/c016-ec767808e6.json", "deck/c017-e83771dcdd.json", "deck/c018-09c89214bb.json", "deck/c019-e71b513c2c.json", "deck/c020-c37b64a4b3.json", "deck/c021-8d139de91e.json", "deck/c022-390e2f4d3e.json", "deck/c023-cd96aa9bd3.json", "deck/c024-314209b34d.json", "deck/c025-0f8b63adee.json", "deck/c026-ce2531bfbf.json", "deck/c027-5481263bd6.json", "deck/c028-84677c98e4.json", "deck/c029-0044645f98.json", "deck/c030-abd0715f2d.json", "deck/c031-04f8987e77.json", "deck/c032-a110f83e95.json", "deck/c033-7a26094c37.json", "deck/c034-e90ee0c239.json", "deck/c035-50fca3e41f.json", "deck/c036-8c5df458d4.json", "deck/c037-578efe9899.json", "deck/c038-7a5d1b2680.json", "deck/c039-5c0c56c3d1.json", "deck/p000-55bc7ad8c1.json", "deck/p001-8953fc9ccb.json", "deck/p002-a0ffdc1bcb.json", "deck/p003-a292613906.json", "deck/p004-f2425900d3.json", "deck/p005-3983dddf19.json", "deck/p006-075a154ad0.json", "deck/p007-77541df3f2.json", "deck/p008-db0c17da3b.json", "deck/p009-227cb36e22.json", "deck/p010-9b742c2ac9.json", "deck/p011-c395a48064.json", "deck/p012-d04e0fd42d.json", "deck/p013-ae6cb2c56d.json", "deck/p014-bc13ff1bce.json", "deck/p015-5f86e18e0a.json", "deck/p016-4c33f0fbca.json"];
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
