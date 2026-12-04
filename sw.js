// Crux Drills offline support (written by publish_site.py). Version: 327b8182cb8b
const SHELL = "crux-shell-327b8182cb8b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6e951900dc.json", "deck/c001-b9930bcce0.json", "deck/c002-72b4313d65.json", "deck/c003-497e78281c.json", "deck/c004-9b76f0b07c.json", "deck/c005-d371850e4e.json", "deck/c006-d4d484a73f.json", "deck/c007-9cbe9280f0.json", "deck/c008-9184109bdb.json", "deck/c009-08994b5b11.json", "deck/c010-7b70ebfe8c.json", "deck/c011-000670f839.json", "deck/c012-395cc2ecb4.json", "deck/c013-39eba3c669.json", "deck/c014-c774cbdbff.json", "deck/c015-cd4992506e.json", "deck/c016-5b3030b004.json", "deck/c017-2e952875c2.json", "deck/c018-a8fc67954d.json", "deck/c019-4a5135b4f1.json", "deck/c020-3ca908aff6.json", "deck/c021-38a20f2210.json", "deck/c022-99b9faa035.json", "deck/c023-88bfe877d1.json", "deck/c024-12e680c0f1.json", "deck/c025-b19e026aa0.json", "deck/c026-51d5b10cca.json", "deck/c027-97bcec1e30.json", "deck/c028-1ddd57b837.json", "deck/c029-926ddc06f2.json", "deck/c030-dbc6b7767c.json", "deck/c031-70c5f6b48a.json", "deck/c032-ffec0919a6.json", "deck/c033-6bbf3b1918.json", "deck/c034-0bda0dde36.json", "deck/c035-21b0b9d6a2.json", "deck/c036-9ddd0d2ecc.json", "deck/c037-aec5920a5a.json", "deck/c038-b17c2137ae.json", "deck/c039-58f48612a5.json", "deck/c040-0d8c763fe4.json", "deck/c041-828a9b6650.json", "deck/c042-8a4fb77d6a.json", "deck/c043-80991d7faf.json", "deck/c044-35659a88a3.json", "deck/c045-28fec2ad6e.json", "deck/c046-479daf8847.json", "deck/c047-f180eb96ad.json", "deck/c048-215cad1d03.json", "deck/c049-e1d3a11c2a.json", "deck/c050-558cd7b481.json", "deck/c051-bb44e4e129.json", "deck/c052-fce8dddbf0.json", "deck/c053-dcb7024578.json", "deck/c054-d219890d16.json", "deck/c055-34cff37b2b.json", "deck/p000-786d2ef246.json", "deck/p001-c1fcb7224a.json", "deck/p002-e05c28b2e4.json", "deck/p003-e2583c879d.json", "deck/p004-2911e0441d.json", "deck/p005-b03eddedc5.json", "deck/p006-32b00da92a.json", "deck/p007-9e8ed7c16b.json", "deck/p008-87c59a789f.json", "deck/p009-9ae13fd43b.json", "deck/p010-34bd8b1f21.json", "deck/p011-51e7dfc687.json", "deck/p012-983101459b.json", "deck/p013-9dd9099b3b.json", "deck/p014-69ca6be718.json", "deck/p015-f20e36fa1d.json", "deck/p016-76e2ff9ab2.json", "deck/p017-1dbcb15ef4.json", "deck/p018-c5026e6991.json", "deck/p019-bb301e8105.json", "deck/p020-1a1ec39a50.json", "deck/p021-6b5ecca152.json", "deck/p022-754d3aef86.json", "deck/p023-2daa7e372c.json", "deck/p024-f08452619b.json", "deck/p025-b064c038f9.json", "deck/p026-c6bb036acf.json", "deck/p027-cca233d182.json", "deck/p028-f87da08c37.json", "deck/p029-a7890810af.json", "deck/p030-8dcdeb8c54.json"];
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
