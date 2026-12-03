// Crux Drills offline support (written by publish_site.py). Version: 5682535f3757
const SHELL = "crux-shell-5682535f3757";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-dcd015a719.json", "deck/c001-f3e8790447.json", "deck/c002-d064154a3c.json", "deck/c003-1fcf0b437c.json", "deck/c004-efbb13b6f3.json", "deck/c005-6459ee9dd4.json", "deck/c006-00585dab1e.json", "deck/c007-a70db4a74f.json", "deck/c008-1c15d54380.json", "deck/c009-3774ae0e9d.json", "deck/c010-f9bc93f7d2.json", "deck/c011-98ed60742b.json", "deck/c012-384658a2cd.json", "deck/c013-a197183e4b.json", "deck/c014-c15a4eed90.json", "deck/c015-8b1e82a438.json", "deck/c016-13a1296b4c.json", "deck/c017-93637a47d4.json", "deck/c018-894ff04266.json", "deck/c019-f620a4b1ee.json", "deck/c020-6105a659d6.json", "deck/c021-be54f29ffd.json", "deck/c022-e336143c02.json", "deck/c023-125d3fbea1.json", "deck/c024-bb3cf7bc4c.json", "deck/c025-113ec614b7.json", "deck/c026-d11ebe9854.json", "deck/c027-7c9d6bc9d4.json", "deck/c028-5d7ec6f6f9.json", "deck/c029-fff0395963.json", "deck/c030-21675bc975.json", "deck/c031-790be891f9.json", "deck/c032-e00a9e367e.json", "deck/c033-d2a48c0a3b.json", "deck/c034-f31c4533f0.json", "deck/c035-0b91789eb3.json", "deck/c036-19982fb762.json", "deck/c037-32aee338f1.json", "deck/c038-149456441e.json", "deck/c039-5641badf31.json", "deck/c040-4a0ac74c3a.json", "deck/c041-213d4c1832.json", "deck/c042-bd1aa46c9c.json", "deck/c043-98beb8c1ac.json", "deck/c044-e715a81250.json", "deck/c045-cdbc7cc878.json", "deck/c046-4265e05660.json", "deck/p000-95d03d791d.json", "deck/p001-40ce9fdcb8.json", "deck/p002-a6214d0ee6.json", "deck/p003-81acafe083.json", "deck/p004-5a1524fbf5.json", "deck/p005-c7936ff0cd.json", "deck/p006-80d1f96c44.json", "deck/p007-ec352ed3b6.json", "deck/p008-7fd73bbae6.json", "deck/p009-e6eccabc0d.json", "deck/p010-b85ab8d1e6.json", "deck/p011-4c61c7a244.json", "deck/p012-d5b17c5f75.json", "deck/p013-a649e9f8c6.json", "deck/p014-1523181d92.json", "deck/p015-09df27aff4.json", "deck/p016-4ebd33f247.json", "deck/p017-661f7ba87c.json", "deck/p018-4506a0928a.json", "deck/p019-9915aa1e98.json", "deck/p020-617ed8b4e1.json", "deck/p021-a2aa4ac805.json", "deck/p022-3101ee31f0.json"];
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
