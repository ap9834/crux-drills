// Crux Drills offline support (written by publish_site.py). Version: e55300189bb7
const SHELL = "crux-shell-e55300189bb7";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-fe1799c023.json", "deck/c001-7cb0588320.json", "deck/c002-c4b80414f9.json", "deck/c003-d5127cc6aa.json", "deck/c004-765bcb2374.json", "deck/c005-38599e6c6b.json", "deck/c006-e3ac07ebe6.json", "deck/c007-a650c4f071.json", "deck/c008-33287259a2.json", "deck/c009-c1b95929d5.json", "deck/c010-795a238962.json", "deck/c011-8529196c81.json", "deck/c012-830fa9cf0b.json", "deck/c013-5b4b8ef936.json", "deck/c014-ff0c55ee2c.json", "deck/c015-92e47f5b05.json", "deck/c016-3490b17839.json", "deck/c017-41d0649479.json", "deck/c018-ff2855088c.json", "deck/c019-870fd5cdbf.json", "deck/c020-6e7a99a2c2.json", "deck/c021-db00c447a8.json", "deck/c022-d310430744.json", "deck/c023-f386bed417.json", "deck/c024-94539628ae.json", "deck/c025-c2925718db.json", "deck/c026-a2951491f7.json", "deck/c027-4e670a6062.json", "deck/c028-a9d1f83cff.json", "deck/c029-1f96112983.json", "deck/c030-5834a0acf0.json", "deck/c031-3a6a596315.json", "deck/c032-7e0cfde922.json", "deck/c033-7130bafd81.json", "deck/c034-17f7d103b3.json", "deck/c035-5e79c19401.json", "deck/c036-a0511be026.json", "deck/c037-dcc28698b8.json", "deck/c038-a206b09cab.json", "deck/c039-906235dd3b.json", "deck/c040-14586def05.json", "deck/c041-4eb0eeb9d5.json", "deck/p000-565f53b38c.json", "deck/p001-a2fa14be31.json", "deck/p002-0f4b3de174.json", "deck/p003-70a95fc6fa.json", "deck/p004-97d3893b20.json", "deck/p005-434ef9725a.json", "deck/p006-8a284dcf0a.json", "deck/p007-899c58e399.json", "deck/p008-301931f185.json", "deck/p009-f72df60ecb.json", "deck/p010-8920b0e7d9.json", "deck/p011-11f07075ae.json", "deck/p012-6f5287476e.json", "deck/p013-8b71a96714.json", "deck/p014-caff1d1b76.json", "deck/p015-680f2e435f.json", "deck/p016-12533f5f83.json", "deck/p017-e2feda3015.json"];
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
