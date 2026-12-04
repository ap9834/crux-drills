// Crux Drills offline support (written by publish_site.py). Version: 2abb508e8d0a
const SHELL = "crux-shell-2abb508e8d0a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-878ab8629e.json", "deck/c001-46b9f0bb16.json", "deck/c002-f46c1447cd.json", "deck/c003-cfa2132afd.json", "deck/c004-0508465a0e.json", "deck/c005-983f030e75.json", "deck/c006-7675987892.json", "deck/c007-9f878ad605.json", "deck/c008-b5fdbc5763.json", "deck/c009-543d6053ab.json", "deck/c010-3f72101cc4.json", "deck/c011-86d70f9c6b.json", "deck/c012-b856ddf185.json", "deck/c013-8f4a3d3106.json", "deck/c014-ad30ec0d9c.json", "deck/c015-d82bc66c8a.json", "deck/c016-18256c501d.json", "deck/c017-e60947e5c3.json", "deck/c018-627fa3db63.json", "deck/c019-5a8e4cd738.json", "deck/c020-bcedef9407.json", "deck/c021-3b721a4478.json", "deck/c022-4e563f29de.json", "deck/c023-9a5884eb8f.json", "deck/c024-095f242921.json", "deck/c025-a7ddb30c1b.json", "deck/c026-e947c19a0c.json", "deck/c027-9b395ab5a2.json", "deck/c028-ae5de56604.json", "deck/c029-7439bc3c83.json", "deck/c030-b9687ef852.json", "deck/c031-e9eaed09b1.json", "deck/c032-bd8c1ae716.json", "deck/c033-40d5eb62c3.json", "deck/c034-5b6cf06323.json", "deck/c035-91f3e8edf9.json", "deck/c036-4be676b67c.json", "deck/c037-74c779d2ee.json", "deck/c038-389e26617f.json", "deck/c039-23896c0804.json", "deck/c040-917eed2540.json", "deck/c041-271e9f989d.json", "deck/c042-16ba7678b4.json", "deck/c043-d7d566db9f.json", "deck/c044-99e6226d2a.json", "deck/c045-b82fb1ba9c.json", "deck/c046-7a102090ff.json", "deck/c047-32367f2964.json", "deck/c048-6437be6ab2.json", "deck/c049-820eef20ce.json", "deck/c050-54891fd61d.json", "deck/c051-0267efbad4.json", "deck/c052-9f3f0205ac.json", "deck/p000-e266e776ad.json", "deck/p001-a4f6243eaf.json", "deck/p002-216a0ba29e.json", "deck/p003-f92018d473.json", "deck/p004-312062272a.json", "deck/p005-702023e606.json", "deck/p006-72d1136526.json", "deck/p007-7ac71fa5ed.json", "deck/p008-583fe84433.json", "deck/p009-2eab2df354.json", "deck/p010-5ba12eb2a4.json", "deck/p011-830626b63b.json", "deck/p012-9e874d7ae8.json", "deck/p013-025c367c32.json", "deck/p014-e0c2cb42c6.json", "deck/p015-8e6d21d263.json", "deck/p016-e711385d17.json", "deck/p017-4a36d1b4f2.json", "deck/p018-c50cb0eb9f.json", "deck/p019-9251617fdb.json", "deck/p020-8fd0c6775e.json", "deck/p021-b907afd5c6.json", "deck/p022-265a1ad311.json", "deck/p023-0a47129ee7.json", "deck/p024-136055e3f9.json", "deck/p025-9a625c7ea5.json", "deck/p026-36b5fbb773.json", "deck/p027-e8a3823a81.json"];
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
