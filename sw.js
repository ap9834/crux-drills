// Crux Drills offline support (written by publish_site.py). Version: 745582317011
const SHELL = "crux-shell-745582317011";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-220b7eae1a.json", "deck/c001-92e6bcba38.json", "deck/c002-9865a16e62.json", "deck/c003-f99376064d.json", "deck/c004-747fd01887.json", "deck/c005-aa178e0ec4.json", "deck/c006-de9faba7a2.json", "deck/c007-bf5049bc3d.json", "deck/c008-09bd5cd161.json", "deck/c009-f5ad0680a5.json", "deck/c010-19e09b18e5.json", "deck/c011-589e66b0e4.json", "deck/c012-c01280dacb.json", "deck/c013-23239180b6.json", "deck/c014-a1b126acaf.json", "deck/c015-99647f4987.json", "deck/c016-f5fbd4cc89.json", "deck/c017-4e6acdbafa.json", "deck/c018-72132af0d3.json", "deck/c019-948eaf0b90.json", "deck/c020-b98ec297dc.json", "deck/c021-20bb067a5b.json", "deck/c022-58a2a80ac1.json", "deck/c023-1f0fb1e2e5.json", "deck/c024-13d9480df7.json", "deck/c025-b0071239d6.json", "deck/c026-90620da429.json", "deck/c027-78d356e64d.json", "deck/c028-cd41055145.json", "deck/c029-c1674b1a10.json", "deck/c030-1aa58c6b3e.json", "deck/c031-8df5be0849.json", "deck/c032-658633c242.json", "deck/c033-4ad7d5ade3.json", "deck/c034-9f500a4317.json", "deck/c035-170d11e996.json", "deck/c036-ecce58aa38.json", "deck/c037-e3b181798a.json", "deck/c038-7d3d2a799c.json", "deck/c039-c12cdbeaeb.json", "deck/c040-f965ab39d8.json", "deck/c041-72e6d4e015.json", "deck/c042-fdb9458a33.json", "deck/c043-c367b8f07d.json", "deck/c044-2299aec7d8.json", "deck/c045-27f35342eb.json", "deck/c046-ccb2d63c5d.json", "deck/c047-e8655f5d42.json", "deck/c048-655148a5d3.json", "deck/c049-11195a0d1d.json", "deck/c050-298513e71c.json", "deck/c051-2f437b42ac.json", "deck/c052-3ce1db692f.json", "deck/p000-47ffd30f76.json", "deck/p001-535d26cb7f.json", "deck/p002-b72047dfa8.json", "deck/p003-6e4295ff55.json", "deck/p004-e7ff916a14.json", "deck/p005-e3f4b29eea.json", "deck/p006-8334febd78.json", "deck/p007-b1a199e900.json", "deck/p008-1b732051a7.json", "deck/p009-e7c47e5d85.json", "deck/p010-3abdba87e1.json", "deck/p011-ee1a0ad538.json", "deck/p012-958b2ab3d9.json", "deck/p013-d5f4a0b42a.json", "deck/p014-71cf2f5bd3.json", "deck/p015-9ffa993580.json", "deck/p016-0e35511aa3.json", "deck/p017-b13f5b8ba1.json", "deck/p018-f49c4dfd7c.json", "deck/p019-11ab432d86.json", "deck/p020-ac38cd42f8.json", "deck/p021-ed7f354e98.json", "deck/p022-1eb364a1d8.json", "deck/p023-ac79412b43.json", "deck/p024-0ad8df1fa9.json", "deck/p025-b1ab565d28.json", "deck/p026-b9020091e0.json", "deck/p027-5e20688051.json"];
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
