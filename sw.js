// Crux Drills offline support (written by publish_site.py). Version: 3fdea65d3519
const SHELL = "crux-shell-3fdea65d3519";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a3aa2803a3.json", "deck/c001-d62fa9b910.json", "deck/c002-5ad855b8c8.json", "deck/c003-2be3b1de2f.json", "deck/c004-5ef8ee830f.json", "deck/c005-05071c91bd.json", "deck/c006-92fe91fe70.json", "deck/c007-02ce07e32b.json", "deck/c008-980c617f01.json", "deck/c009-7149e5bb32.json", "deck/c010-35f1f62e18.json", "deck/c011-c68c7c41ea.json", "deck/c012-2d369ac279.json", "deck/c013-5307c2e03e.json", "deck/c014-6fca7a367f.json", "deck/c015-7677fce9a2.json", "deck/c016-fb3c4b36d8.json", "deck/c017-bb1e0a4d94.json", "deck/c018-6b3d0358cb.json", "deck/c019-9dba0d491a.json", "deck/c020-7ce563d499.json", "deck/c021-2959ec68be.json", "deck/c022-3ddb96ee79.json", "deck/c023-86471aed22.json", "deck/c024-93db14e1d0.json", "deck/c025-1d5106d5a1.json", "deck/c026-ef0833e904.json", "deck/c027-3061fed370.json", "deck/c028-3735b71bac.json", "deck/c029-4e4469107c.json", "deck/c030-6f74f7c62e.json", "deck/c031-70dddd85f3.json", "deck/c032-32556a2a71.json", "deck/c033-ce930e330f.json", "deck/c034-080d8439d3.json", "deck/c035-7c65d96112.json", "deck/c036-dc75ed7340.json", "deck/c037-2ec057cddb.json", "deck/c038-3caf4852f6.json", "deck/c039-b2e0d7ad2a.json", "deck/c040-c8203f3f92.json", "deck/c041-de4e8f88b9.json", "deck/c042-8fa5c1949f.json", "deck/c043-f029ffce2f.json", "deck/c044-71188160e1.json", "deck/c045-0c9bf07048.json", "deck/c046-5bd75169bd.json", "deck/c047-4eadc78692.json", "deck/c048-4f42dd3037.json", "deck/c049-768cff03e3.json", "deck/c050-e8aed1e5d1.json", "deck/c051-8e0545202d.json", "deck/c052-235ad822d4.json", "deck/c053-ec03e0ae62.json", "deck/c054-5eedc5f92d.json", "deck/c055-dd8accda7b.json", "deck/c056-4ca2ec1bd8.json", "deck/c057-dcc48b1010.json", "deck/c058-01c0a229c6.json", "deck/c059-8cea14c817.json", "deck/c060-2c1a7dde86.json", "deck/c061-f5d3ec2254.json", "deck/c062-8bba0dbf66.json", "deck/c063-313c6c2e9c.json", "deck/c064-08620c081b.json", "deck/c065-c12c07f8f8.json", "deck/p000-2ebfcf3d9a.json", "deck/p001-4c504978f0.json", "deck/p002-45f803552a.json", "deck/p003-869723b2d4.json", "deck/p004-8797f9e071.json", "deck/p005-cc5bdb590f.json", "deck/p006-d83660334e.json", "deck/p007-6cc878b87b.json", "deck/p008-5b743a07e3.json", "deck/p009-4da21a692e.json", "deck/p010-2caeb5f27d.json", "deck/p011-22c6e0a605.json", "deck/p012-49d4d14996.json", "deck/p013-df0eac013e.json", "deck/p014-48f670e3d1.json", "deck/p015-fce5d6d9ad.json", "deck/p016-898d6b450a.json", "deck/p017-c8d8c4d797.json", "deck/p018-b1d7f0fe69.json", "deck/p019-cabb233a51.json", "deck/p020-4760500b41.json", "deck/p021-ce769627a2.json", "deck/p022-bd1d9ff2fd.json", "deck/p023-1a160079bb.json", "deck/p024-e16052cf06.json", "deck/p025-745b849cac.json", "deck/p026-92864cceed.json", "deck/p027-9e0d585c87.json", "deck/p028-653857e0bc.json", "deck/p029-a8b05e6a37.json", "deck/p030-5e270b4841.json", "deck/p031-de1fa899f7.json", "deck/p032-f8c9056028.json", "deck/p033-0847af6ee2.json", "deck/p034-9940b2bb0b.json", "deck/p035-863daf5803.json", "deck/p036-a3de36f8dc.json", "deck/p037-bd46040128.json", "deck/p038-bf54122ec1.json"];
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
