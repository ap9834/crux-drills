// Crux Drills offline support (written by publish_site.py). Version: ff0de384d602
const SHELL = "crux-shell-ff0de384d602";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-749eff259f.json", "deck/c001-0ad5265203.json", "deck/c002-0560b86b49.json", "deck/c003-2b71d17f42.json", "deck/c004-6a176d410b.json", "deck/c005-6adc8ae5da.json", "deck/c006-39c64ecfdb.json", "deck/c007-51de13dc84.json", "deck/c008-abdb1b0356.json", "deck/c009-ea93a39c36.json", "deck/c010-7a73691590.json", "deck/c011-f4b8262c8a.json", "deck/c012-629dcb5434.json", "deck/c013-39efa98c44.json", "deck/c014-d6a04a0aaf.json", "deck/c015-08b1ccc6ea.json", "deck/c016-d8ad026eeb.json", "deck/c017-c94bbe83f2.json", "deck/c018-6749ef8e73.json", "deck/c019-2f9f02df48.json", "deck/c020-40aad2b82f.json", "deck/c021-35534ee5d7.json", "deck/c022-6fa48be8e1.json", "deck/c023-bdde1faedc.json", "deck/c024-c7d94092be.json", "deck/c025-99200aadc2.json", "deck/c026-99504f5893.json", "deck/c027-46a49fda9a.json", "deck/c028-27eabf8eb0.json", "deck/c029-780bcecb73.json", "deck/c030-c31ff2131c.json", "deck/c031-263df22eda.json", "deck/c032-d8cba4d220.json", "deck/c033-6a107085c4.json", "deck/c034-b92bbb62f1.json", "deck/c035-0f60f9bd23.json", "deck/c036-de930c3181.json", "deck/c037-f730fc8360.json", "deck/c038-2cca8beabe.json", "deck/c039-f1b750d9c9.json", "deck/c040-dc1a86beb3.json", "deck/c041-2046436902.json", "deck/c042-9c8cc93ca3.json", "deck/c043-f62a2ca275.json", "deck/c044-241899793f.json", "deck/c045-34fb98f26e.json", "deck/c046-949112a840.json", "deck/c047-187e1d50e2.json", "deck/c048-53b90205bd.json", "deck/c049-e4086f8239.json", "deck/c050-eb0d0ad70a.json", "deck/c051-ba6174d570.json", "deck/p000-4c4295559e.json", "deck/p001-4bdc503276.json", "deck/p002-1321fef4e0.json", "deck/p003-1d8e040438.json", "deck/p004-ce0b7c945d.json", "deck/p005-d0a9351d2e.json", "deck/p006-e4f2241e3b.json", "deck/p007-eecaf26bcc.json", "deck/p008-96025a1949.json", "deck/p009-34752e0f30.json", "deck/p010-d5ef9f4aff.json", "deck/p011-1a9f4d4b69.json", "deck/p012-21a28cc999.json", "deck/p013-707b5f70b3.json", "deck/p014-e728710400.json", "deck/p015-534b6aa26a.json", "deck/p016-94fa914884.json", "deck/p017-6e4a2a7a56.json", "deck/p018-38116fa286.json", "deck/p019-c7260dcc66.json", "deck/p020-a89914b3c7.json", "deck/p021-fdaea0081a.json", "deck/p022-5f31d0e058.json", "deck/p023-410844d667.json", "deck/p024-77399baf86.json", "deck/p025-47df546aca.json", "deck/p026-87d81c36f5.json"];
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
