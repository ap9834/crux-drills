// Crux Drills offline support (written by publish_site.py). Version: 509a3da6f31e
const SHELL = "crux-shell-509a3da6f31e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-907cd5c633.json", "deck/c001-fb1cea8dd4.json", "deck/c002-cfe2b6f359.json", "deck/c003-12ce22574f.json", "deck/c004-f8c146f694.json", "deck/c005-d52a2ecdaf.json", "deck/c006-b8b45a8841.json", "deck/c007-795d221405.json", "deck/c008-9aed8f5483.json", "deck/c009-5dac9a54c6.json", "deck/c010-3156e2ec6f.json", "deck/c011-ea524734e4.json", "deck/c012-57a138711f.json", "deck/c013-9af9111131.json", "deck/c014-c98a85f501.json", "deck/c015-8fedc14d55.json", "deck/c016-3faf998780.json", "deck/c017-ffcee12bd8.json", "deck/c018-c74cc606c9.json", "deck/c019-10fb22d1b0.json", "deck/c020-31704a7052.json", "deck/c021-d03c295a50.json", "deck/c022-61607d41d9.json", "deck/c023-6fed3cb382.json", "deck/c024-d54b4051bc.json", "deck/c025-2c2f99229a.json", "deck/c026-ea1d8bdefe.json", "deck/c027-27e8025b2a.json", "deck/c028-9589165fe2.json", "deck/c029-f89fdf28e6.json", "deck/c030-6c5e2a0daa.json", "deck/c031-be42bdbf49.json", "deck/c032-0364a49651.json", "deck/c033-e41d069e9b.json", "deck/c034-ff1835f42c.json", "deck/c035-cfec605be6.json", "deck/c036-ddc4e5b51d.json", "deck/c037-a084a897c7.json", "deck/c038-4359fd7db5.json", "deck/c039-1410dd4eac.json", "deck/c040-055b2e1f9f.json", "deck/c041-265a50f8fd.json", "deck/c042-8ba74bf022.json", "deck/c043-d5f1358d8b.json", "deck/c044-9ab8767f66.json", "deck/c045-4bb6f8e3c4.json", "deck/c046-816eaa0fe5.json", "deck/c047-37fe007774.json", "deck/c048-cc82d5bf77.json", "deck/c049-9f6d0681ff.json", "deck/c050-9f6fecd99e.json", "deck/c051-27ab91cdcc.json", "deck/c052-b57821cea8.json", "deck/c053-af34f26037.json", "deck/c054-e55fa6f81d.json", "deck/c055-84b13d2490.json", "deck/c056-6e5a6c0fbc.json", "deck/c057-df4914c208.json", "deck/c058-6b10177900.json", "deck/c059-1bcd259c6a.json", "deck/c060-796d546003.json", "deck/c061-325c965fe5.json", "deck/c062-d8b03341ea.json", "deck/c063-1ae03bba08.json", "deck/c064-f1019a6f2d.json", "deck/c065-ffed2cd51a.json", "deck/c066-621ac2cf69.json", "deck/c067-61171341e8.json", "deck/p000-b85b2b56f3.json", "deck/p001-c17c5c7c1b.json", "deck/p002-c66933f420.json", "deck/p003-b6031fc4e3.json", "deck/p004-44c3977dbd.json", "deck/p005-46a306450a.json", "deck/p006-40c0003db7.json", "deck/p007-0a931364ca.json", "deck/p008-9f85ace6e1.json", "deck/p009-24b3453b87.json", "deck/p010-aa328aeb07.json", "deck/p011-252c15e6a8.json", "deck/p012-274ad6f0d9.json", "deck/p013-b756081963.json", "deck/p014-31a707b466.json", "deck/p015-704e51ca5a.json", "deck/p016-47c9bf17f7.json", "deck/p017-f72dace518.json", "deck/p018-c03c8a5657.json", "deck/p019-8a05961c22.json", "deck/p020-bf3dcbe662.json", "deck/p021-ad8e9349cd.json", "deck/p022-7da6710d19.json", "deck/p023-a99e31ff99.json", "deck/p024-ec288b6b32.json", "deck/p025-af5edabb54.json", "deck/p026-882d250106.json", "deck/p027-3e66591911.json", "deck/p028-f0a64b330c.json", "deck/p029-cb3b28b876.json", "deck/p030-3f44039aa3.json", "deck/p031-9817dfd92f.json", "deck/p032-deafe153af.json", "deck/p033-3121a40d83.json", "deck/p034-a838bc25ca.json", "deck/p035-77ac8a6449.json", "deck/p036-c120ac9e2a.json", "deck/p037-df288fdcdd.json", "deck/p038-38f08a3dbd.json", "deck/p039-828e619a55.json", "deck/p040-f681526418.json"];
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
