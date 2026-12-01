// Crux Drills offline support (written by publish_site.py). Version: 48a143423125
const SHELL = "crux-shell-48a143423125";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-df42f10a7b.json", "deck/c001-0339f07291.json", "deck/c002-02d6141b50.json", "deck/c003-3b135460fa.json", "deck/c004-aef20a3c4e.json", "deck/c005-66009aac38.json", "deck/c006-e0c1a89fe1.json", "deck/c007-2b32fa3a9d.json", "deck/c008-be6ca87321.json", "deck/c009-b6dccfb630.json", "deck/c010-a5d685fb26.json", "deck/c011-a520ca7654.json", "deck/c012-b26f746a75.json", "deck/c013-a8beeb46ea.json", "deck/c014-ed1a62985a.json", "deck/c015-2e59801e3d.json", "deck/c016-224a99e429.json", "deck/c017-d7f86cd711.json", "deck/c018-86ca71d101.json", "deck/c019-e4af64cf8c.json", "deck/c020-75d1c53220.json", "deck/c021-aad7f0445a.json", "deck/c022-24542f49e9.json", "deck/c023-679e45ae46.json", "deck/c024-9ce112e92b.json", "deck/c025-fcc2bc0c0f.json", "deck/c026-107ab8e502.json", "deck/c027-8d53ff7943.json", "deck/c028-a0ebb71b86.json", "deck/c029-2629b4cd66.json", "deck/c030-82b416a413.json", "deck/c031-0592e476d9.json", "deck/c032-b23e69466c.json", "deck/c033-2070be3c21.json", "deck/c034-b24c8de8e8.json", "deck/c035-4ebda68512.json", "deck/c036-d0eb757b20.json", "deck/c037-02d0e1ba2f.json", "deck/p000-6623d228d6.json", "deck/p001-52ca8e34f2.json", "deck/p002-c1e45c1c4f.json", "deck/p003-c387d4b40c.json", "deck/p004-b260a419aa.json", "deck/p005-2ce13b37f5.json", "deck/p006-ec66583c12.json", "deck/p007-2b055266cf.json", "deck/p008-7d1ade92fe.json", "deck/p009-97f4b42813.json", "deck/p010-1c9069e929.json", "deck/p011-173dd5d9f6.json", "deck/p012-a19b1a798a.json", "deck/p013-316d14de6d.json", "deck/p014-d248b6b44a.json"];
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
