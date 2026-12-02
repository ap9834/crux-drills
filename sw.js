// Crux Drills offline support (written by publish_site.py). Version: c1228e4cddbe
const SHELL = "crux-shell-c1228e4cddbe";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e7cb906778.json", "deck/c001-8be78507c7.json", "deck/c002-1ee22116c1.json", "deck/c003-b70529fc59.json", "deck/c004-1595695078.json", "deck/c005-082a93c812.json", "deck/c006-5e084060f2.json", "deck/c007-63f829cd66.json", "deck/c008-b9ce3c03b8.json", "deck/c009-df1449f9d7.json", "deck/c010-8fefa0c09f.json", "deck/c011-4fcfdbf135.json", "deck/c012-92fac15b23.json", "deck/c013-2614d2bb98.json", "deck/c014-b2f71865f3.json", "deck/c015-c3013c788a.json", "deck/c016-ce3982c1ab.json", "deck/c017-10445790a1.json", "deck/c018-a7dded76be.json", "deck/c019-a64427d56d.json", "deck/c020-9a3bef9de0.json", "deck/c021-d8014e6c5f.json", "deck/c022-f4672d1a35.json", "deck/c023-767c417a4f.json", "deck/c024-1611dca3a2.json", "deck/c025-f2efc42b0c.json", "deck/c026-d2029a9f41.json", "deck/c027-2c85437e89.json", "deck/c028-8af7ffbab6.json", "deck/c029-36c2a5df12.json", "deck/c030-319db385d9.json", "deck/c031-c338ba09c8.json", "deck/c032-e1467fb879.json", "deck/c033-62e0316ab6.json", "deck/c034-e562cf15d5.json", "deck/c035-9a6561808b.json", "deck/c036-afea44d6d2.json", "deck/c037-c7f11ead87.json", "deck/c038-13fb618a45.json", "deck/c039-236874aea8.json", "deck/c040-c01b2db48f.json", "deck/c041-66fda66865.json", "deck/c042-4ec075a258.json", "deck/p000-ed753f1359.json", "deck/p001-f85607aa77.json", "deck/p002-a32f3c879e.json", "deck/p003-501bb2a1c3.json", "deck/p004-99ce2af20e.json", "deck/p005-3cffc0a7d0.json", "deck/p006-dcf6931477.json", "deck/p007-8af1466025.json", "deck/p008-284263fc58.json", "deck/p009-b75a485fae.json", "deck/p010-4f46f62f4b.json", "deck/p011-1bcaf19ff0.json", "deck/p012-c095bcc324.json", "deck/p013-b2aa89046e.json", "deck/p014-72575bc12a.json", "deck/p015-23ed08e5f9.json", "deck/p016-a706ac3432.json", "deck/p017-10fabffa1d.json", "deck/p018-a34ea2aa7a.json"];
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
