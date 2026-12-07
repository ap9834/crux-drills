// Crux Drills offline support (written by publish_site.py). Version: 3dd0db952323
const SHELL = "crux-shell-3dd0db952323";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-78882044ca.json", "deck/c001-ee953c6968.json", "deck/c002-240ccc4957.json", "deck/c003-b2f38479c1.json", "deck/c004-e4de2773d4.json", "deck/c005-0f5a30a882.json", "deck/c006-e62f783f72.json", "deck/c007-30c8c41f73.json", "deck/c008-6a56f1c7d9.json", "deck/c009-4197f1f6dc.json", "deck/c010-4a2038cba8.json", "deck/c011-bb48da106c.json", "deck/c012-8b3f61829d.json", "deck/c013-d456cb282e.json", "deck/c014-cf4c88c3ec.json", "deck/c015-f7c63808c9.json", "deck/c016-791e747ae2.json", "deck/c017-1721ce9080.json", "deck/c018-b282b4b4d7.json", "deck/c019-c7f9036ff3.json", "deck/c020-5d993d3c79.json", "deck/c021-9d5a04d736.json", "deck/c022-cfe8462fcf.json", "deck/c023-99e0d7ebff.json", "deck/c024-fcbe54626c.json", "deck/c025-66249175c4.json", "deck/c026-546cc48f96.json", "deck/c027-d3ae20dafe.json", "deck/c028-79f9832d51.json", "deck/c029-8dc22f24fe.json", "deck/c030-64535d4be1.json", "deck/c031-9a6b17891f.json", "deck/c032-209e03c33f.json", "deck/c033-bc90e8cd76.json", "deck/c034-f9a251d668.json", "deck/c035-0e671d95de.json", "deck/c036-f24542ce61.json", "deck/c037-547120ff01.json", "deck/c038-fea35ac2d2.json", "deck/c039-d3cb6a445b.json", "deck/c040-885f4a0237.json", "deck/c041-74a7036ec9.json", "deck/c042-57f0444f64.json", "deck/c043-78e8caf5bf.json", "deck/c044-f37b0b962a.json", "deck/c045-b288eb9af3.json", "deck/c046-c02bc1a789.json", "deck/c047-2f60bf20ed.json", "deck/c048-04c5ba8028.json", "deck/c049-145947dd08.json", "deck/c050-ff2ff955d8.json", "deck/c051-0ee3515f96.json", "deck/c052-c0c4904184.json", "deck/c053-fa2807dba7.json", "deck/c054-c8e83c20e4.json", "deck/c055-16ed92f456.json", "deck/c056-7c834b36f3.json", "deck/c057-faf78b78ea.json", "deck/c058-fefddfb6af.json", "deck/c059-4a3de36593.json", "deck/c060-40da97aa5e.json", "deck/c061-1601f252a4.json", "deck/c062-c6c0edaa94.json", "deck/c063-9919c9c124.json", "deck/c064-79cf8cc93b.json", "deck/c065-81df6ffe3a.json", "deck/p000-75a2ceca36.json", "deck/p001-2f97f02270.json", "deck/p002-16581f9192.json", "deck/p003-38a9633fff.json", "deck/p004-f478b28b71.json", "deck/p005-d76ee10935.json", "deck/p006-95f7a2c6fd.json", "deck/p007-b5dd96ae21.json", "deck/p008-2dbd442d9c.json", "deck/p009-748bfbe075.json", "deck/p010-0e60f4fab3.json", "deck/p011-22c6e0a605.json", "deck/p012-f7faed785f.json", "deck/p013-0ca23b5814.json", "deck/p014-9bc810c159.json", "deck/p015-2923741544.json", "deck/p016-4dfe865172.json", "deck/p017-365e4db625.json", "deck/p018-73169030d3.json", "deck/p019-90d7e2dccd.json", "deck/p020-2e80924131.json", "deck/p021-ce769627a2.json", "deck/p022-2a4a550bbd.json", "deck/p023-92717e9670.json", "deck/p024-f3a7e57d2a.json", "deck/p025-5e993a7c4b.json", "deck/p026-0d556f6987.json", "deck/p027-fd2ea8a717.json", "deck/p028-89b51528f6.json", "deck/p029-2d83efdba2.json", "deck/p030-df2ee53f22.json", "deck/p031-db6234b12e.json", "deck/p032-51d9d3b8cb.json", "deck/p033-e68921111b.json", "deck/p034-e8e70a37aa.json", "deck/p035-fb1df6f7f6.json", "deck/p036-c4265450f7.json", "deck/p037-cea6e7f2a6.json", "deck/p038-f5a03a973e.json", "deck/p039-847e74a66c.json"];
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
