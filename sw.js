// Crux Drills offline support (written by publish_site.py). Version: 375e5e568575
const SHELL = "crux-shell-375e5e568575";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9b47549cd2.json", "deck/c001-4091b21e5d.json", "deck/c002-d5bf62b692.json", "deck/c003-77a38176c5.json", "deck/c004-f3bcdf41d4.json", "deck/c005-e6e7aac485.json", "deck/c006-8b8baf1642.json", "deck/c007-9b5b16ba48.json", "deck/c008-45f18c20ae.json", "deck/c009-6d24a9222f.json", "deck/c010-783dcf4c42.json", "deck/c011-1af3a38c95.json", "deck/c012-b1dd1a2747.json", "deck/c013-7d28ed6f73.json", "deck/c014-ab8059589d.json", "deck/c015-9dcbdf425f.json", "deck/c016-306943cb85.json", "deck/c017-093a531a80.json", "deck/c018-260dfd4428.json", "deck/c019-893ec341ad.json", "deck/c020-d40463d744.json", "deck/c021-de3464432b.json", "deck/c022-12d5fbd891.json", "deck/c023-fb3479ff9e.json", "deck/c024-2e8f0338c1.json", "deck/c025-64d8f8dd8e.json", "deck/c026-3435d0688e.json", "deck/c027-fa489c15c6.json", "deck/c028-9c293667cc.json", "deck/c029-5179d0632e.json", "deck/c030-196f6989c2.json", "deck/c031-d789f39766.json", "deck/c032-f96ff44c6b.json", "deck/c033-fea4acf4b4.json", "deck/c034-2855a70285.json", "deck/c035-9bdeb56a05.json", "deck/c036-ee53c98f93.json", "deck/c037-87732798d5.json", "deck/c038-81f5fe1190.json", "deck/c039-1508d18faa.json", "deck/c040-05aae262ea.json", "deck/c041-0015dc29c4.json", "deck/c042-b6b978667a.json", "deck/c043-d085028b2e.json", "deck/c044-4f1f95443b.json", "deck/c045-e5860c2a77.json", "deck/c046-bc786a2f17.json", "deck/c047-e7de5b7394.json", "deck/c048-4580c99454.json", "deck/c049-a2c5fdc8cd.json", "deck/c050-357509ca62.json", "deck/c051-fde3a71677.json", "deck/c052-64da25b220.json", "deck/c053-862157f9aa.json", "deck/c054-e969a5e5cf.json", "deck/c055-c3ab3130c1.json", "deck/c056-1f7fcf3516.json", "deck/c057-f52b6d330b.json", "deck/c058-df121008d3.json", "deck/c059-a171626073.json", "deck/c060-105a762069.json", "deck/c061-a75f71df8d.json", "deck/c062-62ffb3372d.json", "deck/c063-78fa39fe51.json", "deck/c064-61d610f746.json", "deck/c065-8c8d72bde6.json", "deck/c066-0e04944164.json", "deck/p000-5c12bf4f3e.json", "deck/p001-a9c40bbbcc.json", "deck/p002-5bf8de4484.json", "deck/p003-e44919b964.json", "deck/p004-7a17336cdc.json", "deck/p005-0a423d7436.json", "deck/p006-5d61e22d3f.json", "deck/p007-42d2848267.json", "deck/p008-58e0f662a7.json", "deck/p009-4ddd6aa18d.json", "deck/p010-171a6d6475.json", "deck/p011-b5544d001a.json", "deck/p012-883c6064d4.json", "deck/p013-846a25874e.json", "deck/p014-aeacda6a9d.json", "deck/p015-625bdfeee3.json", "deck/p016-cf89d4a063.json", "deck/p017-164a9f195c.json", "deck/p018-a3062bbc56.json", "deck/p019-431f7aa313.json", "deck/p020-893ccf7c79.json", "deck/p021-fb840d06be.json", "deck/p022-cb48669998.json", "deck/p023-aad3efcb5b.json", "deck/p024-425d3a1d45.json", "deck/p025-d3a112ff88.json", "deck/p026-e2db25aa44.json", "deck/p027-f4294dd28e.json", "deck/p028-4a5690a243.json", "deck/p029-ae59d8870a.json", "deck/p030-d33e669850.json", "deck/p031-88a8b570d1.json", "deck/p032-399bf2e7c8.json", "deck/p033-87e15aeb42.json", "deck/p034-356e09ef04.json", "deck/p035-4c2bfb0ece.json", "deck/p036-10523a03f7.json", "deck/p037-9cab70678c.json", "deck/p038-6115c5c986.json", "deck/p039-8587d45919.json", "deck/p040-ec7af48e68.json"];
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
