// Crux Drills offline support (written by publish_site.py). Version: d29c6844639a
const SHELL = "crux-shell-d29c6844639a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-042279af09.json", "deck/c001-1fcf874669.json", "deck/c002-734af7cae9.json", "deck/c003-5dc3c8318b.json", "deck/c004-41eba8bf79.json", "deck/c005-6ea9d4ab70.json", "deck/c006-d601537d6e.json", "deck/c007-cd12525f35.json", "deck/c008-4ecb189807.json", "deck/c009-9749d5a42e.json", "deck/c010-809413239e.json", "deck/c011-d948dd7a71.json", "deck/c012-a60b22b362.json", "deck/c013-0337c6e981.json", "deck/c014-1911790a49.json", "deck/c015-35f1134fba.json", "deck/c016-cf7d353dae.json", "deck/c017-ad8c07432a.json", "deck/c018-866908d6d6.json", "deck/c019-a2ec75bde8.json", "deck/c020-1d289fe2c3.json", "deck/c021-d9ef257b66.json", "deck/c022-d164ac519b.json", "deck/c023-ff757b727e.json", "deck/c024-409c4e649e.json", "deck/c025-aefd507a85.json", "deck/c026-91ddcd803e.json", "deck/c027-6636f70da3.json", "deck/c028-c43860946d.json", "deck/c029-8c35004700.json", "deck/c030-69ed39dad7.json", "deck/c031-daced8d8a0.json", "deck/c032-411ce2335d.json", "deck/c033-b2272578ca.json", "deck/c034-1d9dcfa321.json", "deck/c035-cdd2bf4a25.json", "deck/c036-9fc4a94de8.json", "deck/c037-db00341dac.json", "deck/p000-6623d228d6.json", "deck/p001-8b479406bb.json", "deck/p002-8bf6079ccb.json", "deck/p003-5f71d2b78e.json", "deck/p004-28d70f83e1.json", "deck/p005-d7a2acc1ef.json", "deck/p006-484adda74e.json", "deck/p007-61f720b3c1.json", "deck/p008-17da356216.json", "deck/p009-6dadacea47.json", "deck/p010-6c7e0a79b4.json", "deck/p011-781aeefba3.json", "deck/p012-0890c97b72.json", "deck/p013-3715911139.json", "deck/p014-954308ca0c.json"];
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
