// Crux Drills offline support (written by publish_site.py). Version: 3f6bd22d743f
const SHELL = "crux-shell-3f6bd22d743f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c98aba8d45.json", "deck/c001-24ac32e381.json", "deck/c002-1f06789d60.json", "deck/c003-e4dec87dd4.json", "deck/c004-4fb68b7412.json", "deck/c005-71e9de6c37.json", "deck/c006-9efdcb8f84.json", "deck/c007-63282a00da.json", "deck/c008-5f90171d3d.json", "deck/c009-cdea0de2e1.json", "deck/c010-a9caf03b23.json", "deck/c011-f266ec176a.json", "deck/c012-2849467297.json", "deck/c013-911ef061de.json", "deck/c014-55e060179f.json", "deck/c015-547d5f95bf.json", "deck/c016-bbe3150bca.json", "deck/c017-81a6e43ac5.json", "deck/c018-0e18dfa674.json", "deck/c019-673f3a3560.json", "deck/c020-8589db8565.json", "deck/c021-3c825d9538.json", "deck/c022-9546d66b1c.json", "deck/c023-2f6d229f9d.json", "deck/c024-6c347c94f1.json", "deck/c025-5985c6d6c6.json", "deck/c026-62c1abf82a.json", "deck/c027-930f7ae25b.json", "deck/c028-792de2a321.json", "deck/c029-8645014a21.json", "deck/c030-b3df2e30fa.json", "deck/c031-16e57e8c67.json", "deck/c032-5b9070a25b.json", "deck/c033-0071f6889e.json", "deck/c034-6561687660.json", "deck/c035-b55a92c853.json", "deck/c036-e4c3110094.json", "deck/c037-4957a50035.json", "deck/c038-cb8da2171b.json", "deck/c039-3c39cab626.json", "deck/c040-4fcdf89b54.json", "deck/c041-5fd6bc1d3c.json", "deck/c042-20e3b8af05.json", "deck/c043-099dc3d4a8.json", "deck/c044-a360730b50.json", "deck/c045-75104a6f0b.json", "deck/c046-eea5f64fd4.json", "deck/c047-4c43c52503.json", "deck/c048-408a81db84.json", "deck/c049-1af842bf9e.json", "deck/c050-a4be5f8391.json", "deck/c051-4ee316e9d7.json", "deck/c052-6ebc1fe9de.json", "deck/c053-0c589258f3.json", "deck/c054-206a4dd12b.json", "deck/p000-b679002515.json", "deck/p001-794c9c6955.json", "deck/p002-3b31a12bd3.json", "deck/p003-f673036b45.json", "deck/p004-ab6e718e09.json", "deck/p005-e07fdc1b6d.json", "deck/p006-da620b2e24.json", "deck/p007-90b8355e4f.json", "deck/p008-f8b3c42e22.json", "deck/p009-756aad878c.json", "deck/p010-907e5bf179.json", "deck/p011-5ad291d556.json", "deck/p012-38d742b9a6.json", "deck/p013-0508422c3b.json", "deck/p014-c8d9f3f561.json", "deck/p015-6ffc934583.json", "deck/p016-d3ff16f056.json", "deck/p017-d96124f24a.json", "deck/p018-c36b9115f9.json", "deck/p019-d50aa09887.json", "deck/p020-ad8e28bb59.json", "deck/p021-c5ca2e811f.json", "deck/p022-a416981e39.json", "deck/p023-0c4bb2c91b.json", "deck/p024-243ed07af1.json", "deck/p025-49d2e6e137.json", "deck/p026-3af3bc826a.json", "deck/p027-d0024cfc40.json", "deck/p028-3a27faaf17.json"];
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
