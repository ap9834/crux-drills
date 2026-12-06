// Crux Drills offline support (written by publish_site.py). Version: 5a5b79c62621
const SHELL = "crux-shell-5a5b79c62621";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-1b670487f4.json", "deck/c001-6a5bc250c4.json", "deck/c002-028370cc1a.json", "deck/c003-f16f89ebd8.json", "deck/c004-a4404d4a84.json", "deck/c005-4ef095575f.json", "deck/c006-3671638558.json", "deck/c007-c3f4192022.json", "deck/c008-49fcdeca13.json", "deck/c009-a211f4b2b8.json", "deck/c010-fa86ba1e0a.json", "deck/c011-cd3c3848be.json", "deck/c012-2895290e90.json", "deck/c013-8c29164371.json", "deck/c014-aadcef0d78.json", "deck/c015-32aac34ff4.json", "deck/c016-4083b793d4.json", "deck/c017-b6f20419a6.json", "deck/c018-85c882ffcf.json", "deck/c019-a468f7695f.json", "deck/c020-0410b9e651.json", "deck/c021-9ffeb5f4d5.json", "deck/c022-911d112e85.json", "deck/c023-8664cc723c.json", "deck/c024-631e286ffa.json", "deck/c025-17ded78c83.json", "deck/c026-50a01e28fa.json", "deck/c027-8b057d8b19.json", "deck/c028-03f6336aee.json", "deck/c029-1ed452b608.json", "deck/c030-1adac8c84b.json", "deck/c031-4df616516c.json", "deck/c032-521fef030a.json", "deck/c033-b3752a8733.json", "deck/c034-718d5ac29e.json", "deck/c035-6a71378b43.json", "deck/c036-22fc34ae3d.json", "deck/c037-07fab6378e.json", "deck/c038-53e6b48d83.json", "deck/c039-9e0f1e625a.json", "deck/c040-0989fd00ac.json", "deck/c041-1a22e8546c.json", "deck/c042-6e440e1502.json", "deck/c043-c17796a8c8.json", "deck/c044-3a5f94b04c.json", "deck/c045-c48027a116.json", "deck/c046-6db53b3d70.json", "deck/c047-c4993637c3.json", "deck/c048-df6f095538.json", "deck/c049-e232150e9b.json", "deck/c050-c18433c65d.json", "deck/c051-b4ad4dfbab.json", "deck/c052-69c2ed51de.json", "deck/c053-c44de7cc5e.json", "deck/c054-ee6d1f6be1.json", "deck/c055-65c48449af.json", "deck/c056-cc1fb95480.json", "deck/c057-3e3f81a15c.json", "deck/c058-2a1d09006f.json", "deck/c059-0666d2dc25.json", "deck/c060-8a4e471cf7.json", "deck/c061-c18380ff64.json", "deck/p000-79bc53c227.json", "deck/p001-115bea18cf.json", "deck/p002-7a03dd16a3.json", "deck/p003-a1331b20ba.json", "deck/p004-4381bc4c96.json", "deck/p005-8a2d68f974.json", "deck/p006-db2a4d68e1.json", "deck/p007-738630f08e.json", "deck/p008-ce69c34182.json", "deck/p009-63b06c3cbd.json", "deck/p010-03da2022d1.json", "deck/p011-538dcc5322.json", "deck/p012-8e818a81b6.json", "deck/p013-aa8e507910.json", "deck/p014-c4c269aced.json", "deck/p015-4566863cd7.json", "deck/p016-ffbb45d223.json", "deck/p017-e11d2d2200.json", "deck/p018-528d248cb3.json", "deck/p019-62eefdd355.json", "deck/p020-de1e134a3f.json", "deck/p021-7fd81083ed.json", "deck/p022-524f3da172.json", "deck/p023-7a1fad5ccd.json", "deck/p024-400856cc84.json", "deck/p025-27fec7a81c.json", "deck/p026-7f17b561cb.json", "deck/p027-aba04b9d2c.json", "deck/p028-7b5c8123f3.json", "deck/p029-15798e201e.json", "deck/p030-c3b12f1054.json", "deck/p031-12365eaee1.json", "deck/p032-5be1afdc5f.json", "deck/p033-a622db747a.json", "deck/p034-42226272ec.json", "deck/p035-b051740ef6.json"];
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
