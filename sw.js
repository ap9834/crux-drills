// Crux Drills offline support (written by publish_site.py). Version: 7e129a993cb7
const SHELL = "crux-shell-7e129a993cb7";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-968e064747.json", "deck/c001-c666558b39.json", "deck/c002-765c3efd47.json", "deck/c003-308cac14c2.json", "deck/c004-a4142c7a72.json", "deck/c005-5dbfb074cc.json", "deck/c006-4a7dcfc647.json", "deck/c007-92fc6f6672.json", "deck/c008-9fdb92929b.json", "deck/c009-7350f82fca.json", "deck/c010-ad780987e8.json", "deck/c011-7c4fa2b8a7.json", "deck/c012-aecfb9d3a2.json", "deck/c013-0d434c1e6a.json", "deck/c014-4f9b7f10fa.json", "deck/c015-6e6448102d.json", "deck/c016-220ad40b47.json", "deck/c017-9dd7a762f8.json", "deck/c018-8d4d0070e6.json", "deck/c019-b886d3fea8.json", "deck/c020-d88e359ed7.json", "deck/c021-d255a43796.json", "deck/c022-5d311addab.json", "deck/c023-ec37af370a.json", "deck/c024-c0aa24bfef.json", "deck/c025-f14f36e5d5.json", "deck/c026-e15d80e8dd.json", "deck/c027-285f34e508.json", "deck/c028-dfd59afa56.json", "deck/c029-80b49fbd82.json", "deck/c030-14ab8624d6.json", "deck/c031-2d5523e0d9.json", "deck/c032-ee1a207804.json", "deck/c033-671f7c0913.json", "deck/c034-fc7a9aab44.json", "deck/c035-cd4ef92230.json", "deck/c036-f3516442e1.json", "deck/c037-4fea68de81.json", "deck/c038-fdf31acad9.json", "deck/c039-f7dcd55713.json", "deck/c040-e66a62ca12.json", "deck/c041-55013bf84c.json", "deck/c042-2e803f06c3.json", "deck/c043-0b925f19cd.json", "deck/c044-1c5845459d.json", "deck/c045-cba499b812.json", "deck/c046-1c26a3fc15.json", "deck/c047-796d287ac4.json", "deck/c048-4d11d477fd.json", "deck/c049-51bef0f4e6.json", "deck/c050-1f2a16f855.json", "deck/c051-b2553bfb21.json", "deck/c052-971e484a61.json", "deck/c053-47b5289f30.json", "deck/c054-276d93a78f.json", "deck/c055-57a59f8def.json", "deck/c056-158b23890b.json", "deck/c057-b884b2a456.json", "deck/c058-384f920a62.json", "deck/c059-0b2cc7401a.json", "deck/p000-c3b4d74bc1.json", "deck/p001-dd9fc56d32.json", "deck/p002-85c1597d80.json", "deck/p003-68d80f71ef.json", "deck/p004-f4ce521872.json", "deck/p005-a97422bb37.json", "deck/p006-85c235f710.json", "deck/p007-95147cded4.json", "deck/p008-29220d4f26.json", "deck/p009-1e224cd431.json", "deck/p010-48187dfad1.json", "deck/p011-a70358f302.json", "deck/p012-9089a3b3a2.json", "deck/p013-7e74e5d8a4.json", "deck/p014-1a6c2b6cd6.json", "deck/p015-a55003ae78.json", "deck/p016-b68a9a3c71.json", "deck/p017-50ced598cb.json", "deck/p018-ded67bc7f9.json", "deck/p019-c5f2e38a1d.json", "deck/p020-7f9ed4d065.json", "deck/p021-42db0db422.json", "deck/p022-bf0485ac87.json", "deck/p023-3bb77e2074.json", "deck/p024-0e645bf816.json", "deck/p025-a61b0ad83d.json", "deck/p026-c989f8a4c8.json", "deck/p027-64d0ffda9e.json", "deck/p028-f0cef0005c.json", "deck/p029-e8c6567e43.json", "deck/p030-1e0e5af87b.json", "deck/p031-9b227ef8a1.json", "deck/p032-0665ea8495.json", "deck/p033-b59301321a.json", "deck/p034-3a35010207.json"];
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
