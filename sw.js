// Crux Drills offline support (written by publish_site.py). Version: 1f48300dba69
const SHELL = "crux-shell-1f48300dba69";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-90340d0e52.json", "deck/c001-43314cfd57.json", "deck/c002-359984b5da.json", "deck/c003-a4844e724d.json", "deck/c004-73970e1917.json", "deck/c005-08943bf57a.json", "deck/c006-895046034a.json", "deck/c007-8142ff88e6.json", "deck/c008-970a219aa8.json", "deck/c009-3c3f201b68.json", "deck/c010-263eaeaab2.json", "deck/c011-ac0da76346.json", "deck/c012-e258eb5f86.json", "deck/c013-d4e622fb78.json", "deck/c014-b383d5d740.json", "deck/c015-ccaaae7288.json", "deck/c016-0961011e31.json", "deck/c017-d5942e3c35.json", "deck/c018-e08b6e32b3.json", "deck/c019-e8c408c8b6.json", "deck/c020-09271c2b95.json", "deck/c021-dcd39f593b.json", "deck/c022-4bea76a975.json", "deck/c023-76e3e8fdce.json", "deck/c024-37ced375ed.json", "deck/c025-45d6b980e6.json", "deck/c026-1796604cfe.json", "deck/c027-64982e779f.json", "deck/c028-a45b6d8742.json", "deck/c029-51fa9863ac.json", "deck/c030-9dd79b1ca7.json", "deck/c031-988b597e26.json", "deck/c032-ce40b34ca0.json", "deck/c033-89d233e1b5.json", "deck/c034-a4d3b7aad8.json", "deck/c035-357e9af6d1.json", "deck/c036-571f384578.json", "deck/c037-6b51218643.json", "deck/c038-a19b857ad9.json", "deck/c039-d9d5f1469f.json", "deck/c040-28acdde6fa.json", "deck/c041-f6ee950cf0.json", "deck/c042-307b645ff8.json", "deck/c043-e563e3efd9.json", "deck/c044-7ca3396940.json", "deck/c045-d1c3bb854b.json", "deck/c046-d9593553b0.json", "deck/c047-a6415f53b5.json", "deck/c048-67eef6942f.json", "deck/c049-1974709e92.json", "deck/c050-dad5a190a5.json", "deck/c051-7f1595f238.json", "deck/c052-fdf7f8e2ee.json", "deck/c053-eadce5fa8e.json", "deck/c054-1f9596178f.json", "deck/c055-ee12aa38d0.json", "deck/c056-8cf76ae967.json", "deck/c057-150da6877f.json", "deck/c058-da773a7c37.json", "deck/c059-898f63e270.json", "deck/c060-5d66a93650.json", "deck/p000-0cfe8ca756.json", "deck/p001-737da28919.json", "deck/p002-a9fb90fbdc.json", "deck/p003-423d543fcd.json", "deck/p004-eb19963e0f.json", "deck/p005-c7a339b094.json", "deck/p006-c2d9d510f4.json", "deck/p007-3a3d10938a.json", "deck/p008-a9cc9631e1.json", "deck/p009-a418b24265.json", "deck/p010-7e6e9fbb4b.json", "deck/p011-a2a82284f9.json", "deck/p012-37e825c773.json", "deck/p013-db3ca94bd1.json", "deck/p014-581ad9648a.json", "deck/p015-e4de4b711d.json", "deck/p016-cc7dea4fb0.json", "deck/p017-72b566dc1c.json", "deck/p018-b536dc7b3a.json", "deck/p019-b1371f1cb4.json", "deck/p020-5df207ece6.json", "deck/p021-7a93dd0f84.json", "deck/p022-2235812ad1.json", "deck/p023-2e592169bf.json", "deck/p024-1de3ffbcb0.json", "deck/p025-a64dc2834d.json", "deck/p026-e7b229a8aa.json", "deck/p027-2b751006b3.json", "deck/p028-990212c37b.json", "deck/p029-1bf8dee002.json", "deck/p030-ff567d8609.json", "deck/p031-9ff3c0c10b.json", "deck/p032-532782a888.json", "deck/p033-3b65a577d7.json", "deck/p034-c85d224108.json"];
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
