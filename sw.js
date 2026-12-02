// Crux Drills offline support (written by publish_site.py). Version: 79572c38f8e6
const SHELL = "crux-shell-79572c38f8e6";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2c0decd410.json", "deck/c001-305a391a5c.json", "deck/c002-befdfaae98.json", "deck/c003-193b0827b6.json", "deck/c004-7fd503041a.json", "deck/c005-049335951c.json", "deck/c006-6bf74d1c63.json", "deck/c007-816f722404.json", "deck/c008-cf5e9ba93a.json", "deck/c009-99ef0f1528.json", "deck/c010-07592588e7.json", "deck/c011-c0916ccee8.json", "deck/c012-b2534d5f3a.json", "deck/c013-26c821c771.json", "deck/c014-91f15a0627.json", "deck/c015-f4f001a2a3.json", "deck/c016-cda0d878b6.json", "deck/c017-e1cfd00585.json", "deck/c018-ee8896a431.json", "deck/c019-4b02ddbe51.json", "deck/c020-1ed55240cd.json", "deck/c021-57295db11d.json", "deck/c022-ad80195f0e.json", "deck/c023-78d444fa87.json", "deck/c024-fe0df6993d.json", "deck/c025-b3f03943a5.json", "deck/c026-30fcf3291b.json", "deck/c027-7db83236b8.json", "deck/c028-e03afac023.json", "deck/c029-dcbff1247c.json", "deck/c030-93716464bd.json", "deck/c031-36ec531397.json", "deck/c032-058fe167e9.json", "deck/c033-9254ab79b4.json", "deck/c034-e3a4361234.json", "deck/c035-856f925d76.json", "deck/c036-eb1cf9c427.json", "deck/c037-85c02d41de.json", "deck/c038-fe4a5052fc.json", "deck/c039-2517e25e52.json", "deck/c040-add37abd7e.json", "deck/c041-d61d25592b.json", "deck/c042-2fe0f6bd19.json", "deck/p000-9fd489c091.json", "deck/p001-225e08c227.json", "deck/p002-4af5ece779.json", "deck/p003-e3a6ffb449.json", "deck/p004-7a6f021c0f.json", "deck/p005-9b343e7943.json", "deck/p006-d69d095e79.json", "deck/p007-0bc21894ea.json", "deck/p008-0f12a59f45.json", "deck/p009-22485feb0d.json", "deck/p010-9d2331b34a.json", "deck/p011-e4938c2de2.json", "deck/p012-1bfa34b47f.json", "deck/p013-85978715cc.json", "deck/p014-f30837f906.json", "deck/p015-e2dab4c386.json", "deck/p016-88cae94d3c.json", "deck/p017-3e3a9ab9a4.json", "deck/p018-b4d169b706.json"];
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
