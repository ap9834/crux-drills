// Crux Drills offline support (written by publish_site.py). Version: 8ebcab3c91b4
const SHELL = "crux-shell-8ebcab3c91b4";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b7a15bc8a1.json", "deck/c001-3ab33405f3.json", "deck/c002-65ebb83114.json", "deck/c003-3830a68fa5.json", "deck/c004-e31c885683.json", "deck/c005-8fa7c13d6a.json", "deck/c006-a636b1fc85.json", "deck/c007-6b48c4631c.json", "deck/c008-656f9424df.json", "deck/c009-6bba80c3c8.json", "deck/c010-bd8487da97.json", "deck/c011-45e878c671.json", "deck/c012-a83eadd31a.json", "deck/c013-b4c706d1f2.json", "deck/c014-36cf9717e4.json", "deck/c015-7534a9d009.json", "deck/c016-54b5529761.json", "deck/c017-34165c5364.json", "deck/c018-b0a641da79.json", "deck/c019-7befe2f884.json", "deck/c020-d837a0fd32.json", "deck/c021-192f19baa3.json", "deck/c022-a968a950e9.json", "deck/c023-889f891c76.json", "deck/c024-d0006a89a3.json", "deck/c025-54955c2a40.json", "deck/c026-683f389cd8.json", "deck/c027-535cc78ba7.json", "deck/c028-c8e3c5fb98.json", "deck/c029-b664ae16a9.json", "deck/c030-123e2a3e76.json", "deck/c031-2658ba8031.json", "deck/c032-ef368c33e1.json", "deck/c033-30f3bd22bf.json", "deck/c034-7a71e47669.json"];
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
  const cacheName = rel.startsWith("engine/") ? ENGINE_CACHE : rel.startsWith("deck/c") ? DECK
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
