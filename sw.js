// Crux Drills offline support (written by publish_site.py). Version: 601ddf708ae2
const SHELL = "crux-shell-601ddf708ae2";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cb9ca06ee5.json", "deck/c001-83d72acdc4.json", "deck/c002-6bf25f7432.json", "deck/c003-eb62768bc1.json", "deck/c004-a930e6b451.json", "deck/c005-87666d9c1d.json", "deck/c006-98813c6bdf.json", "deck/c007-d7680b0528.json", "deck/c008-94cfaae203.json", "deck/c009-82557c72f6.json", "deck/c010-8675646738.json", "deck/c011-35126eda3b.json", "deck/c012-faecf9bf3d.json", "deck/c013-1a748da305.json", "deck/c014-f08c396292.json", "deck/c015-99887d0172.json", "deck/c016-769d82eba0.json", "deck/c017-b85c2881b2.json", "deck/c018-2c622bbd30.json", "deck/c019-336ff5b7f5.json", "deck/c020-f21b44b9d7.json", "deck/c021-44565ab69c.json", "deck/c022-4a5098ec40.json", "deck/c023-f91f67b195.json", "deck/c024-48d1f614a5.json", "deck/c025-a99b0e4ccc.json", "deck/c026-b1c8d52ca4.json", "deck/c027-d9f8e58e0f.json", "deck/c028-2625c6135d.json", "deck/c029-0ccaf5d259.json", "deck/c030-86fc056e0c.json", "deck/c031-b0429070ba.json", "deck/c032-bba5a5d047.json", "deck/c033-34eed597fc.json", "deck/c034-3db3b7a249.json", "deck/c035-dab3cb4b39.json", "deck/c036-c7f235fa59.json", "deck/c037-de988fb9b0.json", "deck/c038-b4c57de7d6.json", "deck/c039-7329c63fb9.json", "deck/c040-30fa997733.json", "deck/c041-6bba2b5fbb.json", "deck/c042-c2147c728e.json", "deck/c043-feaa50105a.json", "deck/c044-1c3513d0d0.json", "deck/p000-c1ef4ce541.json", "deck/p001-bce310a5a6.json", "deck/p002-d95a1ed84b.json", "deck/p003-49954bde15.json", "deck/p004-d43e665fea.json", "deck/p005-cf1d734884.json", "deck/p006-946e380c2d.json", "deck/p007-8a1dfc6ace.json", "deck/p008-814b2077fb.json", "deck/p009-88f9d9a17e.json", "deck/p010-9938c3b4ce.json", "deck/p011-1b53013d6b.json", "deck/p012-50ab917d7a.json", "deck/p013-155bdac076.json", "deck/p014-e8b6eb212d.json", "deck/p015-81f7fa13b2.json", "deck/p016-6a41ce369e.json", "deck/p017-ae19d836da.json", "deck/p018-846117f883.json", "deck/p019-6dc6c99ee4.json", "deck/p020-fcb1a8150a.json"];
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
