// Crux Drills offline support (written by publish_site.py). Version: 827555320e2d
const SHELL = "crux-shell-827555320e2d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b6de5c99cb.json", "deck/c001-6a97bb1c72.json", "deck/c002-4a05aba323.json", "deck/c003-026a0e3a20.json", "deck/c004-a3d0f82a3a.json", "deck/c005-5a41ed0a2f.json", "deck/c006-7468016041.json", "deck/c007-68052c99b3.json", "deck/c008-ccb7b70118.json", "deck/c009-fc37679b2c.json", "deck/c010-6eb27b5303.json", "deck/c011-c7428bd13f.json", "deck/c012-325a72abce.json", "deck/c013-347e1c9fc2.json", "deck/c014-0adbae1abe.json", "deck/c015-d44547bbef.json", "deck/c016-ba68146117.json", "deck/c017-7b60432c13.json", "deck/c018-f8ce568119.json", "deck/c019-03d12193d1.json", "deck/c020-3af345b955.json", "deck/c021-0663e334ca.json", "deck/c022-7ba8c08cf9.json", "deck/c023-4238e23e17.json", "deck/c024-cc6075be6f.json", "deck/c025-02ddc3bec2.json", "deck/c026-3fcd32af75.json", "deck/c027-4b6af6a304.json", "deck/c028-db07b5311d.json", "deck/c029-9f2a09fc53.json", "deck/c030-b7896f461f.json", "deck/c031-442833e439.json", "deck/c032-1ba803e67a.json", "deck/c033-d672343395.json", "deck/c034-458dc84c56.json", "deck/c035-840677b5f1.json", "deck/c036-98420bc417.json", "deck/c037-c515b2410c.json", "deck/c038-6115b2013a.json", "deck/c039-7ac3c9fddf.json", "deck/c040-86460426f2.json", "deck/c041-5ebe7e937b.json", "deck/p000-9f32ce81e8.json", "deck/p001-a99580dcac.json", "deck/p002-962f07446f.json", "deck/p003-a7e972c160.json", "deck/p004-74e513da76.json", "deck/p005-e6e4adee79.json", "deck/p006-2a0c2bedc0.json", "deck/p007-316d81a60d.json", "deck/p008-5bb0c3b45b.json", "deck/p009-f72df60ecb.json", "deck/p010-e4acae0a44.json", "deck/p011-2131aa1025.json", "deck/p012-03a1f71612.json", "deck/p013-f9897bb950.json", "deck/p014-298cd3fb5c.json", "deck/p015-641c04d8d9.json", "deck/p016-5c8e9f313a.json", "deck/p017-270d21c9f8.json"];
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
