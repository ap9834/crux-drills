// Crux Drills offline support (written by publish_site.py). Version: 056673b1a402
const SHELL = "crux-shell-056673b1a402";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-10739cca60.json", "deck/c001-5f9ce8dc0f.json", "deck/c002-3c1c78fcac.json", "deck/c003-318dcc76eb.json", "deck/c004-f6a5b9a0d0.json", "deck/c005-3030a8f898.json", "deck/c006-72b4d159b6.json", "deck/c007-35cedeca19.json", "deck/c008-84888945ae.json", "deck/c009-50394f1138.json", "deck/c010-270506b105.json", "deck/c011-e1729f9ed9.json", "deck/c012-e9e9de8c7c.json", "deck/c013-d7d49d3226.json", "deck/c014-b6c27fefd2.json", "deck/c015-5d652d3e00.json", "deck/c016-5002952164.json", "deck/c017-62a0cb7a98.json", "deck/c018-601086221e.json", "deck/c019-9450a86802.json", "deck/c020-b62400a3b3.json", "deck/c021-a034ab7390.json", "deck/c022-89216ef99a.json", "deck/c023-8e8f24eab6.json", "deck/c024-9144afffab.json", "deck/c025-d86c386349.json", "deck/c026-ab114606eb.json", "deck/c027-594b2c5719.json", "deck/c028-8ec5720644.json", "deck/c029-7ea3faf27e.json", "deck/c030-db0a410d53.json", "deck/c031-6feed893d4.json", "deck/c032-a742d45f79.json", "deck/c033-e47d058676.json", "deck/c034-2feca42f37.json", "deck/c035-e9fdffefac.json", "deck/c036-3b0002407b.json", "deck/c037-abdf651fbb.json", "deck/c038-a380ae1486.json", "deck/c039-e2db9a490f.json", "deck/c040-e835a1460f.json", "deck/c041-45d9f65707.json", "deck/c042-f978dac746.json", "deck/c043-dbe5dac9af.json", "deck/c044-afb71a762a.json", "deck/c045-5812f5b4df.json", "deck/c046-646648f70a.json", "deck/c047-0445d9959a.json", "deck/c048-8ee2509020.json", "deck/c049-1b60a81b47.json", "deck/c050-0f073d58e4.json", "deck/c051-20851637e3.json", "deck/c052-80bcfe6394.json", "deck/c053-9f95fa6f5a.json", "deck/c054-4940297b9a.json", "deck/c055-9b7b76a3df.json", "deck/c056-dddca7c5c6.json", "deck/c057-cee1aa1780.json", "deck/p000-c9368f852a.json", "deck/p001-60a9e71344.json", "deck/p002-94ae97e1f2.json", "deck/p003-da40e79253.json", "deck/p004-04963d1e45.json", "deck/p005-b1520da5bd.json", "deck/p006-361ea5c0cd.json", "deck/p007-0354e01d21.json", "deck/p008-095b63d9de.json", "deck/p009-c79520fe3b.json", "deck/p010-f0d33dc8b9.json", "deck/p011-b3a40519ca.json", "deck/p012-cfd5992993.json", "deck/p013-61081d2fe5.json", "deck/p014-b3a78bf54f.json", "deck/p015-b3bbf6183b.json", "deck/p016-b08a9a08c7.json", "deck/p017-22766a81c1.json", "deck/p018-82661a0511.json", "deck/p019-557eddc09b.json", "deck/p020-7d421f910a.json", "deck/p021-cf20b3a764.json", "deck/p022-5c8263f32b.json", "deck/p023-02c3f2e7b0.json", "deck/p024-43afae576a.json", "deck/p025-ae5f2ea653.json", "deck/p026-4cbc3ee12f.json", "deck/p027-07f3e29734.json", "deck/p028-de17cdcefe.json", "deck/p029-d6baa2360f.json", "deck/p030-d9236dc30b.json", "deck/p031-d67a9878c3.json"];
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
