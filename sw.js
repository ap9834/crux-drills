// Crux Drills offline support (written by publish_site.py). Version: 612537cd30d8
const SHELL = "crux-shell-612537cd30d8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8699724fc9.json", "deck/c001-f437ce74c3.json", "deck/c002-5fffb31056.json", "deck/c003-838edf3bcc.json", "deck/c004-dd4f48c8db.json", "deck/c005-66d82d557c.json", "deck/c006-eb8714a79b.json", "deck/c007-9e8a8743f4.json", "deck/c008-515df10b58.json", "deck/c009-4877ddac51.json", "deck/c010-e71e011155.json", "deck/c011-2e3adc7321.json", "deck/c012-35d34aeac1.json", "deck/c013-4129bb09fa.json", "deck/c014-6d325cfd8f.json", "deck/c015-bfa2d8c35a.json", "deck/c016-7c389a532c.json", "deck/c017-a161a87dd4.json", "deck/c018-ef2d6646f7.json", "deck/c019-a52a7801d4.json", "deck/c020-a4bc2670ff.json", "deck/c021-186dee3bba.json", "deck/c022-f2a0a28165.json", "deck/c023-0ea0d409b1.json", "deck/c024-9bc4db0fc4.json", "deck/c025-aeb7de1d98.json", "deck/c026-fdea2d7763.json", "deck/c027-5f152ac7f9.json", "deck/c028-65292b06e7.json", "deck/c029-34a352bda0.json", "deck/c030-f1251f0dc7.json", "deck/c031-b95338cae8.json", "deck/c032-250686d1bf.json", "deck/c033-753c373ff1.json", "deck/c034-d0022a6930.json", "deck/c035-f7199dae83.json", "deck/c036-9c6b12dc73.json", "deck/c037-2c689d6e8a.json", "deck/c038-6867924a86.json", "deck/c039-5639ac2396.json", "deck/c040-08b35023fb.json", "deck/c041-54dedd798b.json", "deck/c042-3592d978d5.json", "deck/c043-8a9772a074.json", "deck/c044-b100238914.json", "deck/c045-3144a9e95b.json", "deck/c046-f4c87f37ad.json", "deck/c047-cf35438d57.json", "deck/c048-3bbfe3e6c4.json", "deck/c049-80686fc15e.json", "deck/c050-d155d37873.json", "deck/c051-c3a3a8d754.json", "deck/c052-cb4c60a3a9.json", "deck/c053-a5a0dbacf1.json", "deck/c054-d3b5412c33.json", "deck/c055-ffc9200aa3.json", "deck/c056-e4bf2eee37.json", "deck/c057-48bf8f58bf.json", "deck/c058-afe7d0c72d.json", "deck/c059-6afabf3ac5.json", "deck/c060-05aea02969.json", "deck/c061-4295bdabcd.json", "deck/c062-20da2afe1f.json", "deck/c063-2f617509ec.json", "deck/c064-780a882426.json", "deck/p000-b19d741c7b.json", "deck/p001-67c827dd07.json", "deck/p002-d2a3ae9a9c.json", "deck/p003-e6894d335e.json", "deck/p004-c8b617cdd1.json", "deck/p005-67d951de6e.json", "deck/p006-baa1e08881.json", "deck/p007-5296aa0d95.json", "deck/p008-32d7012dd3.json", "deck/p009-6c977759ce.json", "deck/p010-476dd099fc.json", "deck/p011-14cef0ea47.json", "deck/p012-276ed0928e.json", "deck/p013-df0eac013e.json", "deck/p014-68fb84fabd.json", "deck/p015-dc976a5249.json", "deck/p016-b4e93034da.json", "deck/p017-cff58ba781.json", "deck/p018-a11e2843f8.json", "deck/p019-7df2bbb58a.json", "deck/p020-515c3341f9.json", "deck/p021-3b1463ebe5.json", "deck/p022-9775ca14bc.json", "deck/p023-1080f38d15.json", "deck/p024-deb2d0e826.json", "deck/p025-d1c6855ea9.json", "deck/p026-583b7dab6e.json", "deck/p027-a4c922fb49.json", "deck/p028-9d5fee458e.json", "deck/p029-d582aa80e5.json", "deck/p030-f90b2de294.json", "deck/p031-f74da1edef.json", "deck/p032-be086ceeb9.json", "deck/p033-59e0375236.json", "deck/p034-807627ad10.json", "deck/p035-84d5516c85.json", "deck/p036-993d323855.json", "deck/p037-29ad7e7c19.json", "deck/p038-d316efaaef.json"];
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
