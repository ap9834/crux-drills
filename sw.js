// Crux Drills offline support (written by publish_site.py). Version: 33b8b70988d1
const SHELL = "crux-shell-33b8b70988d1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-d3eec2a2ea.json", "deck/c001-cb4a864864.json", "deck/c002-e88f5e92e3.json", "deck/c003-441b16a44d.json", "deck/c004-03cda99134.json", "deck/c005-579dfe9e59.json", "deck/c006-e0aabcd724.json", "deck/c007-c51d4228cc.json", "deck/c008-5b8d5069cc.json", "deck/c009-8f02d5a99f.json", "deck/c010-29833dabe1.json", "deck/c011-c05183e783.json", "deck/c012-f00e7cbe8f.json", "deck/c013-fa5aa60a31.json", "deck/c014-899072f452.json", "deck/c015-29003e9d0d.json", "deck/c016-488db3f796.json", "deck/c017-b15623ac62.json", "deck/c018-97543cb99e.json", "deck/c019-cb079b5a21.json", "deck/c020-70d05ed6c6.json", "deck/c021-966aafc3db.json", "deck/c022-4d16d65679.json", "deck/c023-b8b66dad47.json", "deck/c024-cf7d1bddc5.json", "deck/c025-0e630ebfb6.json", "deck/c026-fbf282a9fa.json", "deck/c027-bb4210b341.json", "deck/c028-201f45c9e4.json", "deck/c029-70559c7c69.json", "deck/c030-e87d7e8f14.json", "deck/c031-00838371e1.json", "deck/c032-f6f1658fcc.json", "deck/c033-76fde9f400.json", "deck/c034-55e3074d6e.json", "deck/c035-ab2a9ac48c.json", "deck/c036-2165c9224d.json", "deck/c037-3bb016337a.json", "deck/c038-85262e4dcd.json", "deck/c039-523ef922a4.json", "deck/c040-d889eed9e8.json", "deck/c041-9f5b1af43e.json", "deck/c042-e3e492e236.json", "deck/c043-a2741d9f53.json", "deck/c044-8efe2ae417.json", "deck/c045-07800d4ad6.json", "deck/c046-459994927d.json", "deck/c047-6cdc3e244d.json", "deck/c048-af868da8ee.json", "deck/c049-75e1e1f8ba.json", "deck/p000-4fb3a91a85.json", "deck/p001-9ac5683be0.json", "deck/p002-cc644b8aa9.json", "deck/p003-55b3c00692.json", "deck/p004-1491d4675f.json", "deck/p005-8914d24a4a.json", "deck/p006-b8a1c018e6.json", "deck/p007-46af274450.json", "deck/p008-6c410a146a.json", "deck/p009-2614869f56.json", "deck/p010-5c818a423f.json", "deck/p011-a1e370ba10.json", "deck/p012-a117bae6ea.json", "deck/p013-378116c5ae.json", "deck/p014-688180385a.json", "deck/p015-5aa1bca064.json", "deck/p016-849fe8ab64.json", "deck/p017-d5bb0343c3.json", "deck/p018-af7c11c656.json", "deck/p019-5c5fe5af1b.json", "deck/p020-1ac02e8a2d.json", "deck/p021-38d93baecb.json", "deck/p022-cff871a8df.json", "deck/p023-47ebc7fd6d.json", "deck/p024-2c92e46541.json"];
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
