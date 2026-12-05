// Crux Drills offline support (written by publish_site.py). Version: 26e71a4e2045
const SHELL = "crux-shell-26e71a4e2045";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-38166b164d.json", "deck/c001-51c1b44fcb.json", "deck/c002-bb91b9a465.json", "deck/c003-cc0cf6f181.json", "deck/c004-7501b60bc0.json", "deck/c005-48010eed98.json", "deck/c006-d53ecc61e9.json", "deck/c007-1ba1c236f1.json", "deck/c008-aa9f20138f.json", "deck/c009-1122f08c82.json", "deck/c010-92945f2138.json", "deck/c011-e17117c7dd.json", "deck/c012-488072f18d.json", "deck/c013-53422a0556.json", "deck/c014-4781c5ddb1.json", "deck/c015-fc196f7dac.json", "deck/c016-75d16b3663.json", "deck/c017-356514bbc4.json", "deck/c018-d7f7e4d570.json", "deck/c019-2900b11713.json", "deck/c020-686606a5b9.json", "deck/c021-7c1663d401.json", "deck/c022-4194ddf2c3.json", "deck/c023-5137cdb6e1.json", "deck/c024-3a000b8b86.json", "deck/c025-2535d47dcb.json", "deck/c026-76c029b562.json", "deck/c027-5f71a3e37b.json", "deck/c028-eef460c7f7.json", "deck/c029-d094aea84b.json", "deck/c030-041115606d.json", "deck/c031-db4af81511.json", "deck/c032-7cd37804b8.json", "deck/c033-23ab586b82.json", "deck/c034-ae831b3527.json", "deck/c035-c0d63e214c.json", "deck/c036-29b5687c4d.json", "deck/c037-8db0325db2.json", "deck/c038-9720a22dec.json", "deck/c039-05b6ce9e6d.json", "deck/c040-d5b2563add.json", "deck/c041-07221db97a.json", "deck/c042-bd1d86ccbb.json", "deck/c043-1f62eab45a.json", "deck/c044-dbff64479e.json", "deck/c045-251828fe81.json", "deck/c046-308c8beb42.json", "deck/c047-1e33ffd1ab.json", "deck/c048-30e11c4eea.json", "deck/c049-ad5e6a08b6.json", "deck/c050-d5a36c1363.json", "deck/c051-7e59717683.json", "deck/c052-c0ffb25ec9.json", "deck/c053-4b14dd5160.json", "deck/c054-f2522bc680.json", "deck/c055-7c6ab34ffc.json", "deck/c056-d1a1c5bd39.json", "deck/c057-d7b88f39f1.json", "deck/c058-0ea0566040.json", "deck/p000-951cebea7d.json", "deck/p001-15bcb307a9.json", "deck/p002-2f1917987b.json", "deck/p003-7dd1417f67.json", "deck/p004-170caa5305.json", "deck/p005-87f026f6f3.json", "deck/p006-8c63e0a799.json", "deck/p007-9b950f1f6b.json", "deck/p008-413df639b3.json", "deck/p009-7469ecccb3.json", "deck/p010-207a75946b.json", "deck/p011-15e7475ab0.json", "deck/p012-0646c9f1e9.json", "deck/p013-60190ae89e.json", "deck/p014-24ec09c1a2.json", "deck/p015-d3ce96d071.json", "deck/p016-bac0c52176.json", "deck/p017-52a9926f1c.json", "deck/p018-1f6fdb6ba1.json", "deck/p019-7396f51d0f.json", "deck/p020-a7c9d6962e.json", "deck/p021-f69a1deada.json", "deck/p022-7bd4f417be.json", "deck/p023-0d2ddd65bc.json", "deck/p024-83206e71d0.json", "deck/p025-a38511619c.json", "deck/p026-f28c77fc1f.json", "deck/p027-7eeb40f347.json", "deck/p028-e95ce91b07.json", "deck/p029-dcb3865d6a.json", "deck/p030-d6322ab317.json", "deck/p031-76b54e213c.json", "deck/p032-303df64e04.json", "deck/p033-cc9b435e21.json"];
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
