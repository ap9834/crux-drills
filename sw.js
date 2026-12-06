// Crux Drills offline support (written by publish_site.py). Version: f65efa873921
const SHELL = "crux-shell-f65efa873921";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8248f908fb.json", "deck/c001-698a93a31d.json", "deck/c002-59144b1976.json", "deck/c003-09a7c2cece.json", "deck/c004-ec53d57986.json", "deck/c005-147b30ead9.json", "deck/c006-1c09146c21.json", "deck/c007-4c1d59bef7.json", "deck/c008-08ecda04f5.json", "deck/c009-c28422ad70.json", "deck/c010-48c9a45e03.json", "deck/c011-fcf37febd1.json", "deck/c012-afd05e1516.json", "deck/c013-406a2700b8.json", "deck/c014-6e101d7479.json", "deck/c015-8fd2aae98a.json", "deck/c016-6c73ea219c.json", "deck/c017-22a3ba4c25.json", "deck/c018-11b37191af.json", "deck/c019-2a637c31a4.json", "deck/c020-21ab8cd20c.json", "deck/c021-f40ac4be21.json", "deck/c022-78ef168600.json", "deck/c023-658f05ac79.json", "deck/c024-bcb622aea0.json", "deck/c025-4c731d3a2b.json", "deck/c026-bf6c65ae75.json", "deck/c027-e66b90df93.json", "deck/c028-2cf43290f8.json", "deck/c029-324c94d4a3.json", "deck/c030-4eb360440f.json", "deck/c031-6f8149c348.json", "deck/c032-80288f264e.json", "deck/c033-dab7194045.json", "deck/c034-20f2b0d418.json", "deck/c035-58e6ef6b90.json", "deck/c036-79bb360378.json", "deck/c037-aab51448bd.json", "deck/c038-bbe2bc8356.json", "deck/c039-cd7c1c7efb.json", "deck/c040-7d44f0978f.json", "deck/c041-6dc0da8497.json", "deck/c042-792aa0954b.json", "deck/c043-0b16935201.json", "deck/c044-5376fd24ec.json", "deck/c045-02b7b27fcf.json", "deck/c046-e57b2b8b25.json", "deck/c047-c5e4c176ee.json", "deck/c048-10b46ede6f.json", "deck/c049-fae05084c8.json", "deck/c050-34fc5707bb.json", "deck/c051-19d22257e4.json", "deck/c052-c7ac680dd1.json", "deck/c053-3f8c442b28.json", "deck/c054-868c484d03.json", "deck/c055-4cc4140357.json", "deck/c056-e148ce4aee.json", "deck/c057-249f6f0a62.json", "deck/c058-58a09ef309.json", "deck/c059-3c5265a3b5.json", "deck/c060-39507b18cd.json", "deck/c061-a907e88e2b.json", "deck/p000-e49b0aaee2.json", "deck/p001-6af239250b.json", "deck/p002-fd6ca0213b.json", "deck/p003-f44ac3cef6.json", "deck/p004-be3042fb1a.json", "deck/p005-a403d862f4.json", "deck/p006-186394a4c9.json", "deck/p007-45b51867c6.json", "deck/p008-ba882ebbfe.json", "deck/p009-6c366ecf18.json", "deck/p010-6baea165c0.json", "deck/p011-538dcc5322.json", "deck/p012-781683e957.json", "deck/p013-a9286226ae.json", "deck/p014-b0f2824655.json", "deck/p015-c1895cf727.json", "deck/p016-b777f497db.json", "deck/p017-e1cf837566.json", "deck/p018-d9a9afeeab.json", "deck/p019-a075324f8c.json", "deck/p020-02d3f473d5.json", "deck/p021-65fa00de20.json", "deck/p022-660467337f.json", "deck/p023-6df92e5f7d.json", "deck/p024-4be39b8fcb.json", "deck/p025-edb10a2424.json", "deck/p026-fc014340fd.json", "deck/p027-c495914942.json", "deck/p028-ab08db01be.json", "deck/p029-4a1bce3500.json", "deck/p030-ce96418375.json", "deck/p031-dcd10f3af2.json", "deck/p032-8dda6eb686.json", "deck/p033-9c5fd05a30.json", "deck/p034-a6c8de80c0.json", "deck/p035-b9ad31ada7.json", "deck/p036-6ebea30240.json"];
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
