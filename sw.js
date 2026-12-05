// Crux Drills offline support (written by publish_site.py). Version: e31a860e3a98
const SHELL = "crux-shell-e31a860e3a98";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e135a2fa2a.json", "deck/c001-df867efa04.json", "deck/c002-db96ba41cb.json", "deck/c003-597a20a603.json", "deck/c004-5a92d72d02.json", "deck/c005-af86cd7f7c.json", "deck/c006-c286a14037.json", "deck/c007-41dd02463e.json", "deck/c008-ce87a5a779.json", "deck/c009-eee92ea37c.json", "deck/c010-46f58b8228.json", "deck/c011-7685320976.json", "deck/c012-0724c522ff.json", "deck/c013-e98e4065c2.json", "deck/c014-766b9726ea.json", "deck/c015-248cf062bf.json", "deck/c016-610387e3e3.json", "deck/c017-29922caced.json", "deck/c018-1f0e200dc6.json", "deck/c019-9f29d55fb8.json", "deck/c020-50fdc86ee1.json", "deck/c021-b546a98353.json", "deck/c022-0a9cbaf9ca.json", "deck/c023-e1f0ee30de.json", "deck/c024-2c1f655f2f.json", "deck/c025-036a7d7cc7.json", "deck/c026-f3d098f7ad.json", "deck/c027-2ba2d5ee98.json", "deck/c028-152490a57c.json", "deck/c029-eb046c1e33.json", "deck/c030-ac14162804.json", "deck/c031-b10d99f49e.json", "deck/c032-5cc1ce61a7.json", "deck/c033-5d75301082.json", "deck/c034-34c799510d.json", "deck/c035-6bdb1d66b9.json", "deck/c036-dcde825f4e.json", "deck/c037-14e56a2f7d.json", "deck/c038-f2c10dfdf2.json", "deck/c039-7a707c5007.json", "deck/c040-6b47acbd84.json", "deck/c041-6f68f27cb4.json", "deck/c042-5fd9f1db63.json", "deck/c043-aebd8313e4.json", "deck/c044-65daba3d2d.json", "deck/c045-15a7be10ab.json", "deck/c046-fceeb9b6ff.json", "deck/c047-5e9842ad68.json", "deck/c048-385725a1f5.json", "deck/c049-7550ca0afc.json", "deck/c050-30e1145205.json", "deck/c051-12ea7b24bd.json", "deck/c052-74a123dd00.json", "deck/c053-44bd1336ae.json", "deck/c054-68c56d2312.json", "deck/c055-4acf7d874e.json", "deck/c056-70a419ff94.json", "deck/c057-da17917e4e.json", "deck/p000-c9368f852a.json", "deck/p001-04e5e6645b.json", "deck/p002-94ae97e1f2.json", "deck/p003-da40e79253.json", "deck/p004-04963d1e45.json", "deck/p005-ac31e02091.json", "deck/p006-d6d2b30d79.json", "deck/p007-3cb8a4ddc3.json", "deck/p008-c107f4f628.json", "deck/p009-c79520fe3b.json", "deck/p010-c00d5bf04d.json", "deck/p011-75b615e1d8.json", "deck/p012-1c4b717d4d.json", "deck/p013-3fdec7aa81.json", "deck/p014-f8a9c71d4b.json", "deck/p015-b3bbf6183b.json", "deck/p016-85533edd25.json", "deck/p017-ce34e884fb.json", "deck/p018-bd958e0a2f.json", "deck/p019-26eb35a63f.json", "deck/p020-4e7df9c1dc.json", "deck/p021-8e4a0819af.json", "deck/p022-7cd7b0cda0.json", "deck/p023-3ef1889c44.json", "deck/p024-d11a7637bd.json", "deck/p025-9ca52c8f31.json", "deck/p026-8e27d0e939.json", "deck/p027-9bbb616cf1.json", "deck/p028-8a60c80341.json", "deck/p029-50be452754.json", "deck/p030-e3ea39745b.json", "deck/p031-f840e42f5a.json"];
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
