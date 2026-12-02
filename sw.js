// Crux Drills offline support (written by publish_site.py). Version: d0d0b36426de
const SHELL = "crux-shell-d0d0b36426de";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cbbe882e6c.json", "deck/c001-f7c2b9e1cf.json", "deck/c002-05f36b7f67.json", "deck/c003-9520f8c558.json", "deck/c004-58be3f23e8.json", "deck/c005-119f14f152.json", "deck/c006-a3601d697f.json", "deck/c007-b306577c52.json", "deck/c008-91b95dc39b.json", "deck/c009-b95463d562.json", "deck/c010-e2849588d4.json", "deck/c011-768d7e1f38.json", "deck/c012-d543cc76d7.json", "deck/c013-bc49e7cfc2.json", "deck/c014-d10984d855.json", "deck/c015-76df920084.json", "deck/c016-1bf700e7c0.json", "deck/c017-70095e583e.json", "deck/c018-dd320ff725.json", "deck/c019-849551345e.json", "deck/c020-3715fd2d99.json", "deck/c021-6792e1cf30.json", "deck/c022-bab2f0c6fe.json", "deck/c023-294cf43d11.json", "deck/c024-615da41152.json", "deck/c025-44305990cc.json", "deck/c026-2abc87e350.json", "deck/c027-9ecbb0d381.json", "deck/c028-9624f17b67.json", "deck/c029-e24374917b.json", "deck/c030-4141c81c41.json", "deck/c031-ee27b9d5bc.json", "deck/c032-e5f9118870.json", "deck/c033-7806e6a895.json", "deck/c034-6c26e05e18.json", "deck/c035-7d6e53d766.json", "deck/c036-0640d51e71.json", "deck/c037-1393ffdcb7.json", "deck/c038-5bf413afa6.json", "deck/c039-40809cbf71.json", "deck/c040-66be7b0ee2.json", "deck/c041-ec13a7fdca.json", "deck/c042-8317583003.json", "deck/c043-53507f7f87.json", "deck/c044-79cd962487.json", "deck/c045-1df6422ba7.json", "deck/p000-a7085276b6.json", "deck/p001-8797dd5989.json", "deck/p002-c2bf60333a.json", "deck/p003-063dbc173b.json", "deck/p004-81b09a0c8e.json", "deck/p005-c911ba2f3d.json", "deck/p006-67c87b4b10.json", "deck/p007-83e257e139.json", "deck/p008-d58f0226c8.json", "deck/p009-5368480d26.json", "deck/p010-495b759cc6.json", "deck/p011-3728c8a8f6.json", "deck/p012-c8d529216f.json", "deck/p013-db21be500f.json", "deck/p014-ae816cc6ba.json", "deck/p015-28295412f7.json", "deck/p016-37d3d1e7a6.json", "deck/p017-1709cffd53.json", "deck/p018-3dda2ad7ea.json", "deck/p019-80454d9a12.json", "deck/p020-b36c394db8.json", "deck/p021-61c6aa296c.json"];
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
