// Crux Drills offline support (written by publish_site.py). Version: cd3479ee5f1f
const SHELL = "crux-shell-cd3479ee5f1f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-668bbd1b8a.json", "deck/c001-c5055b1812.json", "deck/c002-12c4114021.json", "deck/c003-50cf9dce50.json", "deck/c004-8f2edb2450.json", "deck/c005-e050d84fc5.json", "deck/c006-34e105b1a6.json", "deck/c007-746bdc2e40.json", "deck/c008-e702259440.json", "deck/c009-aa498a0075.json", "deck/c010-0fe338dd68.json", "deck/c011-0248b4c772.json", "deck/c012-47e6c55e27.json", "deck/c013-0f4fea85f6.json", "deck/c014-e4eaac8a29.json", "deck/c015-9e1e2adac4.json", "deck/c016-c784b21be9.json", "deck/c017-d759ead043.json", "deck/c018-eca25c2943.json", "deck/c019-9c462f0a80.json", "deck/c020-dadd158d2d.json", "deck/c021-5137cb508d.json", "deck/c022-cf8d0c2894.json", "deck/c023-48874c90ff.json", "deck/c024-3ddad56f6d.json", "deck/c025-7877ac60d1.json", "deck/c026-3c327784fd.json", "deck/c027-4410e3d6d0.json", "deck/c028-dcf46f255c.json", "deck/c029-e58dd6997d.json", "deck/c030-58d6656b0b.json", "deck/c031-d37f884fed.json", "deck/c032-447eae338a.json", "deck/c033-485c720790.json", "deck/c034-420d228228.json", "deck/c035-8e1838cb56.json", "deck/c036-74db257339.json", "deck/c037-69365568bc.json", "deck/c038-9ea245d9fb.json", "deck/c039-c872ecfa42.json", "deck/p000-04efdd70aa.json", "deck/p001-501c1f00bf.json", "deck/p002-0ac102194d.json", "deck/p003-0132604049.json", "deck/p004-2ec1d7cb1f.json", "deck/p005-b89deea5f3.json", "deck/p006-80b6f13393.json", "deck/p007-504f38513b.json", "deck/p008-56accd1dd4.json", "deck/p009-1a4fc39f19.json", "deck/p010-a2b379cf4c.json", "deck/p011-6b0d5d3c45.json", "deck/p012-0001c98b6c.json", "deck/p013-208d1c4a1a.json", "deck/p014-2797dca69c.json", "deck/p015-6f402c4746.json"];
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
