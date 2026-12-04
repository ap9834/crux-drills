// Crux Drills offline support (written by publish_site.py). Version: 993421c01898
const SHELL = "crux-shell-993421c01898";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-d25b6684b3.json", "deck/c001-7ba6105e01.json", "deck/c002-98cdfed347.json", "deck/c003-6941b4c05b.json", "deck/c004-b74acafdb1.json", "deck/c005-52f5e35142.json", "deck/c006-ab0d8155b9.json", "deck/c007-522df73985.json", "deck/c008-62fc584efc.json", "deck/c009-5a89950f25.json", "deck/c010-f342cc281c.json", "deck/c011-050e9b1bb6.json", "deck/c012-1c9ff7f6ce.json", "deck/c013-05190657bc.json", "deck/c014-40baac87a9.json", "deck/c015-765ec13570.json", "deck/c016-306947d3c4.json", "deck/c017-1cc2b7aa42.json", "deck/c018-04dda71d29.json", "deck/c019-90c00247aa.json", "deck/c020-89729b61d8.json", "deck/c021-f5ce384346.json", "deck/c022-fc2c2abf2b.json", "deck/c023-2043a708b3.json", "deck/c024-7d73e0cfa5.json", "deck/c025-a804530cc4.json", "deck/c026-85662c3255.json", "deck/c027-58a874f5a9.json", "deck/c028-a2d05ac662.json", "deck/c029-cb1473f1cf.json", "deck/c030-f81a51b9bd.json", "deck/c031-8b9c5d8a5c.json", "deck/c032-3923e90c8d.json", "deck/c033-25f7d3a06e.json", "deck/c034-c216f5ab8e.json", "deck/c035-414be8afbc.json", "deck/c036-daefcc1f79.json", "deck/c037-aafc3d1dfa.json", "deck/c038-6395d70d8f.json", "deck/c039-82cb9056c4.json", "deck/c040-a430b87aba.json", "deck/c041-1a37e5fed6.json", "deck/c042-facdc4bc9a.json", "deck/c043-c18ba94518.json", "deck/c044-ad3af0af73.json", "deck/c045-ffff5eec55.json", "deck/c046-977e2710c0.json", "deck/c047-68cd6d4891.json", "deck/c048-f0c48b54f5.json", "deck/c049-7edd65e63a.json", "deck/c050-46d860c81a.json", "deck/c051-fa80d3be5b.json", "deck/c052-ee8b4d7ecb.json", "deck/c053-cae72c3007.json", "deck/c054-c56fd9876e.json", "deck/p000-8f5479255b.json", "deck/p001-5964009f6f.json", "deck/p002-df6be754ba.json", "deck/p003-383e20eff7.json", "deck/p004-b40db93735.json", "deck/p005-4aa624f380.json", "deck/p006-9792b9931c.json", "deck/p007-b7e240286a.json", "deck/p008-9cfb3dd5e9.json", "deck/p009-c95ae2db97.json", "deck/p010-adef159648.json", "deck/p011-beac048df7.json", "deck/p012-1eeb71c2a7.json", "deck/p013-2225ce28ee.json", "deck/p014-bd7cdf5557.json", "deck/p015-a7cb535287.json", "deck/p016-9fe8148622.json", "deck/p017-0f00b981df.json", "deck/p018-51eee1983e.json", "deck/p019-9e6ba6583b.json", "deck/p020-7cc3144a12.json", "deck/p021-cf623cfe63.json", "deck/p022-32c8c14bf4.json", "deck/p023-057e023a67.json", "deck/p024-91bdc4d49f.json", "deck/p025-861b373e6b.json", "deck/p026-3fb1e6099e.json", "deck/p027-a2955236c1.json", "deck/p028-3f6decfcf2.json", "deck/p029-5e1f87c22e.json"];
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
