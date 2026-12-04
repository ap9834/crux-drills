// Crux Drills offline support (written by publish_site.py). Version: 007932a9673d
const SHELL = "crux-shell-007932a9673d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a6834789fe.json", "deck/c001-de76b470e5.json", "deck/c002-296ef64b91.json", "deck/c003-f78a231eaf.json", "deck/c004-139cc6b539.json", "deck/c005-815b26314d.json", "deck/c006-3c259544ab.json", "deck/c007-9a911c8d59.json", "deck/c008-36517056c6.json", "deck/c009-09bf1d66a4.json", "deck/c010-05efa30b65.json", "deck/c011-51274e3c85.json", "deck/c012-8ebb4c8c0b.json", "deck/c013-ae1c64fd7d.json", "deck/c014-a07493f018.json", "deck/c015-fd67bcf24e.json", "deck/c016-1a23e6664a.json", "deck/c017-b2568b65b4.json", "deck/c018-8fdfafc72c.json", "deck/c019-1d66bb5944.json", "deck/c020-5f02df4405.json", "deck/c021-4424ad9f61.json", "deck/c022-04a940cc88.json", "deck/c023-332d3cac8b.json", "deck/c024-2b6d2d3e90.json", "deck/c025-9d99bae601.json", "deck/c026-6dfec793c0.json", "deck/c027-30c3350c9c.json", "deck/c028-016221bdb4.json", "deck/c029-85ef795f18.json", "deck/c030-0a52299146.json", "deck/c031-fae888378b.json", "deck/c032-60208e79d9.json", "deck/c033-bca6dae5f3.json", "deck/c034-6bc67481f5.json", "deck/c035-10208f0688.json", "deck/c036-eea27a02db.json", "deck/c037-8ce3409d92.json", "deck/c038-b78c148ee3.json", "deck/c039-f8476bce14.json", "deck/c040-0746241d3c.json", "deck/c041-d240b87cbd.json", "deck/c042-e2f7e62a18.json", "deck/c043-18cffed83c.json", "deck/c044-55261d83d6.json", "deck/c045-89ca961478.json", "deck/c046-5e6399254b.json", "deck/c047-807219a106.json", "deck/c048-f99f9eb9b5.json", "deck/c049-f156483c4c.json", "deck/c050-4594eb4bd8.json", "deck/c051-af0e7f37fa.json", "deck/c052-9a6f67ffaa.json", "deck/p000-47ffd30f76.json", "deck/p001-42b82f4dab.json", "deck/p002-f06b80cffe.json", "deck/p003-6d4e20ba2d.json", "deck/p004-96c121be16.json", "deck/p005-d6fce45064.json", "deck/p006-8334febd78.json", "deck/p007-b1a199e900.json", "deck/p008-b7fbb81635.json", "deck/p009-e7c47e5d85.json", "deck/p010-b2a3c05a90.json", "deck/p011-ee1a0ad538.json", "deck/p012-7269596f56.json", "deck/p013-be62bea215.json", "deck/p014-d8338bf546.json", "deck/p015-99d3e9042e.json", "deck/p016-f9780d0188.json", "deck/p017-b13f5b8ba1.json", "deck/p018-1fa6a0e56e.json", "deck/p019-02d59991b6.json", "deck/p020-5ed9058dd9.json", "deck/p021-deaddb9781.json", "deck/p022-4c4e0438a0.json", "deck/p023-4f2706292b.json", "deck/p024-4eeff58d99.json", "deck/p025-6bb902965d.json", "deck/p026-c4d844b6f3.json", "deck/p027-488dc83f35.json"];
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
