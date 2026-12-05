// Crux Drills offline support (written by publish_site.py). Version: abff3111b885
const SHELL = "crux-shell-abff3111b885";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b2bfc1ce82.json", "deck/c001-b12366c14c.json", "deck/c002-dba7648985.json", "deck/c003-b8a0ce16e9.json", "deck/c004-cf58a30f17.json", "deck/c005-d55fe00bd6.json", "deck/c006-92b5f7d478.json", "deck/c007-2a853041ef.json", "deck/c008-40506ee04f.json", "deck/c009-2c10b606ea.json", "deck/c010-ab267599b5.json", "deck/c011-b5caffc4a8.json", "deck/c012-ad446a4d0c.json", "deck/c013-2ab2f81503.json", "deck/c014-022b5e35bd.json", "deck/c015-4754548f75.json", "deck/c016-d32dea1d4b.json", "deck/c017-c3e1b245e1.json", "deck/c018-77452bc2b3.json", "deck/c019-1425700ce8.json", "deck/c020-9ee3b2b768.json", "deck/c021-cc6a3eda16.json", "deck/c022-7a1d7ab797.json", "deck/c023-5e7ad08db6.json", "deck/c024-b3e1a77889.json", "deck/c025-9eaa83cbad.json", "deck/c026-5bcfda746c.json", "deck/c027-143d60b01e.json", "deck/c028-be18eefb8b.json", "deck/c029-c001d0b090.json", "deck/c030-44506dbabb.json", "deck/c031-af2d5c9d8c.json", "deck/c032-d0de842b37.json", "deck/c033-9cc15a2a7a.json", "deck/c034-07feb8dfe3.json", "deck/c035-94fb0fecf1.json", "deck/c036-7def47725c.json", "deck/c037-186e8ebaa3.json", "deck/c038-436c2d426c.json", "deck/c039-8b0cc1ff8a.json", "deck/c040-a2834295e8.json", "deck/c041-550a2e94d3.json", "deck/c042-c17da4ec6b.json", "deck/c043-2fe3b46fed.json", "deck/c044-36ec3fa3ae.json", "deck/c045-1f47e0a041.json", "deck/c046-c3f28bb4c2.json", "deck/c047-6b7e5c9e13.json", "deck/c048-ee1fba648a.json", "deck/c049-c1a84d4a10.json", "deck/c050-c03cfa84a6.json", "deck/c051-823c930b14.json", "deck/c052-3598cfe28c.json", "deck/c053-66386e2e39.json", "deck/c054-28e11b1103.json", "deck/c055-bbc42a80e7.json", "deck/c056-5ec9b25bff.json", "deck/c057-ec49344d69.json", "deck/p000-2e70956d48.json", "deck/p001-b2edfd3834.json", "deck/p002-554c2d45ac.json", "deck/p003-7dd1417f67.json", "deck/p004-170caa5305.json", "deck/p005-78a6337e92.json", "deck/p006-aace25d89f.json", "deck/p007-27b6f717dd.json", "deck/p008-f3a48d6d28.json", "deck/p009-e1330e4d89.json", "deck/p010-82c9ba1618.json", "deck/p011-9a7abbcfba.json", "deck/p012-7ad66beb0f.json", "deck/p013-518409d23a.json", "deck/p014-f866da3fac.json", "deck/p015-3b30dfe281.json", "deck/p016-e611bdc509.json", "deck/p017-f4cb5d5b90.json", "deck/p018-842abb649c.json", "deck/p019-dd4a38cf0c.json", "deck/p020-cd46d30f38.json", "deck/p021-ada9c570c6.json", "deck/p022-ddc32d34cc.json", "deck/p023-4121099b71.json", "deck/p024-700f7bf4e5.json", "deck/p025-3a8e2712ca.json", "deck/p026-c5497ce035.json", "deck/p027-0598bd38a0.json", "deck/p028-aac0794c41.json", "deck/p029-34f29e807e.json", "deck/p030-fba88d1786.json", "deck/p031-1a98f7208e.json", "deck/p032-998f942b7f.json"];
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
