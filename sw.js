// Crux Drills offline support (written by publish_site.py). Version: 9836c938959f
const SHELL = "crux-shell-9836c938959f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-dac6a15b18.json", "deck/c001-cd7802c6dc.json", "deck/c002-c05f040f41.json", "deck/c003-ea56bc341c.json", "deck/c004-ccf4bbedbf.json", "deck/c005-faed28eb8a.json", "deck/c006-a64aefea17.json", "deck/c007-4ff3f23bf4.json", "deck/c008-627fa7a5ab.json", "deck/c009-4b4f659232.json", "deck/c010-d5e57d0f55.json", "deck/c011-b5f0c15302.json", "deck/c012-287ca85b94.json", "deck/c013-1d55745d45.json", "deck/c014-2255fe7783.json", "deck/c015-f53585cc04.json", "deck/c016-68349f3798.json", "deck/c017-117da9d821.json", "deck/c018-d172b5bcba.json", "deck/c019-9cd548da03.json", "deck/c020-11b637cf1e.json", "deck/c021-bf87d948c8.json", "deck/c022-2c0c52c0a2.json", "deck/c023-4957a04daa.json", "deck/c024-d4e2fefb49.json", "deck/c025-01e17c133f.json", "deck/c026-04306cb53f.json", "deck/c027-7cb5650cbd.json", "deck/c028-93d69249ff.json", "deck/c029-2d04f8db38.json", "deck/c030-6ad511eaaf.json", "deck/c031-8a46b8d5f4.json", "deck/c032-2114219861.json", "deck/c033-9f9b573bf5.json", "deck/c034-8facd5c107.json", "deck/c035-7a99617ec6.json", "deck/c036-e6f8221f36.json", "deck/c037-23a8d2bca1.json", "deck/c038-fbef3fc1c0.json", "deck/c039-39539eb3e3.json", "deck/c040-c8cb7a1c7d.json", "deck/c041-5e798095e0.json", "deck/c042-727f6668fb.json", "deck/c043-6d8ed94d25.json", "deck/c044-0f91278f35.json", "deck/c045-847733becc.json", "deck/p000-92ead27741.json", "deck/p001-849df8617b.json", "deck/p002-81fe4776dd.json", "deck/p003-bb9e79fd38.json", "deck/p004-81b09a0c8e.json", "deck/p005-d2f1f3f9e3.json", "deck/p006-9b1b300421.json", "deck/p007-83e257e139.json", "deck/p008-1b3ef20587.json", "deck/p009-5368480d26.json", "deck/p010-495b759cc6.json", "deck/p011-1ebb5ad7da.json", "deck/p012-f7b59d42db.json", "deck/p013-a60bdcd8b6.json", "deck/p014-39a061ff32.json", "deck/p015-638c4b4a1a.json", "deck/p016-cf4d5199ed.json", "deck/p017-eacc81ae9e.json", "deck/p018-a4d3d7a5f5.json", "deck/p019-dceb0e1291.json", "deck/p020-b36c394db8.json", "deck/p021-48c95bfee1.json"];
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
