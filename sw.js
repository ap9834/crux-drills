// Crux Drills offline support (written by publish_site.py). Version: 57092999840d
const SHELL = "crux-shell-57092999840d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-3ecd865f56.json", "deck/c001-8e68390ee1.json", "deck/c002-b255c3c42c.json", "deck/c003-9ed47799af.json", "deck/c004-800a2bee6b.json", "deck/c005-3fac4258cc.json", "deck/c006-a99b2da4d4.json", "deck/c007-ac4f40d242.json", "deck/c008-1170c9bc5d.json", "deck/c009-2b6a251cf1.json", "deck/c010-780f24d5ea.json", "deck/c011-f0d319cc6f.json", "deck/c012-bb1181af2b.json", "deck/c013-7d40297bdf.json", "deck/c014-9c2bcb28b1.json", "deck/c015-79999fc828.json", "deck/c016-18a584492a.json", "deck/c017-f8339c1872.json", "deck/c018-2039874703.json", "deck/c019-551091354c.json", "deck/c020-afdfdb9d75.json", "deck/c021-6a2e8b01df.json", "deck/c022-0f70cb332d.json", "deck/c023-9ef4e4d29c.json", "deck/c024-30943b90a2.json", "deck/c025-cc6527243e.json", "deck/c026-db2e299bbb.json", "deck/c027-886d5c8f28.json", "deck/c028-f0c425f89c.json", "deck/c029-dded33eb0e.json", "deck/c030-d0e546d668.json", "deck/c031-92d7df5bed.json", "deck/c032-5d86822f2f.json", "deck/c033-32a0398bb5.json", "deck/c034-019a43abc5.json", "deck/c035-30eef6ca02.json", "deck/c036-3602b8fdf6.json", "deck/c037-d27ed091f7.json", "deck/c038-05322f6f9c.json", "deck/c039-c04706ca43.json", "deck/c040-898d7e3f0a.json", "deck/c041-c11fa0c0f3.json", "deck/c042-e5d42f4afc.json", "deck/c043-5e221c4d53.json", "deck/c044-7d95e3ff9c.json", "deck/c045-05e4a8eef1.json", "deck/c046-f958871ba6.json", "deck/c047-3303a26240.json", "deck/c048-f5ff0c1b70.json", "deck/c049-764fc684ae.json", "deck/c050-116b2eea7d.json", "deck/c051-6013fe17d8.json", "deck/c052-96cea84786.json", "deck/c053-598599c1d6.json", "deck/c054-97462c2a8d.json", "deck/c055-cff2470366.json", "deck/c056-fab9a8750d.json", "deck/c057-ec1612d6a0.json", "deck/c058-af969a8fcf.json", "deck/c059-7d86c27b78.json", "deck/c060-5e2f942894.json", "deck/c061-1ead2df20b.json", "deck/c062-bcd5d37e61.json", "deck/p000-8e083d06e7.json", "deck/p001-6af239250b.json", "deck/p002-67d28d3bd6.json", "deck/p003-b6f9d88c43.json", "deck/p004-f7d23ff437.json", "deck/p005-223272b00c.json", "deck/p006-ca4a1cfe4d.json", "deck/p007-f64adf6a8b.json", "deck/p008-28de47e5e5.json", "deck/p009-b6c3ec13b0.json", "deck/p010-402839f082.json", "deck/p011-c03f0663b3.json", "deck/p012-781683e957.json", "deck/p013-5ed191ed1d.json", "deck/p014-b0f2824655.json", "deck/p015-d8fe313db6.json", "deck/p016-80296f5799.json", "deck/p017-cba4b6b34f.json", "deck/p018-528d248cb3.json", "deck/p019-a16f2b6478.json", "deck/p020-1d7b8f6fb0.json", "deck/p021-0e9a425940.json", "deck/p022-660467337f.json", "deck/p023-f7c1461b14.json", "deck/p024-43043d8127.json", "deck/p025-a1af07712d.json", "deck/p026-12f8e21d8f.json", "deck/p027-85e81fca6b.json", "deck/p028-ab08db01be.json", "deck/p029-5bb9d9854a.json", "deck/p030-21b128b9e1.json", "deck/p031-66a7d1f4a5.json", "deck/p032-e935c38be4.json", "deck/p033-6b7716549d.json", "deck/p034-dd5adf400a.json", "deck/p035-02913841ca.json", "deck/p036-2445dde3f6.json"];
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
