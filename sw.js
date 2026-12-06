// Crux Drills offline support (written by publish_site.py). Version: 0e2baaebf641
const SHELL = "crux-shell-0e2baaebf641";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e10b9a357a.json", "deck/c001-1d071b460e.json", "deck/c002-3030e17ded.json", "deck/c003-d5838bb38d.json", "deck/c004-a81df27bd2.json", "deck/c005-3c96d73803.json", "deck/c006-46407ab615.json", "deck/c007-3809a62e72.json", "deck/c008-225a2d8b44.json", "deck/c009-ce4f4b4db3.json", "deck/c010-1256c254d8.json", "deck/c011-2c14249414.json", "deck/c012-45fb4f21fa.json", "deck/c013-078c603479.json", "deck/c014-314c5973e2.json", "deck/c015-b85709b182.json", "deck/c016-ecc2cf0b06.json", "deck/c017-4881aec91f.json", "deck/c018-c659bfbfa3.json", "deck/c019-7a370da346.json", "deck/c020-02e6537057.json", "deck/c021-699bd4d9b1.json", "deck/c022-c404602184.json", "deck/c023-f90b5e4eb8.json", "deck/c024-120b9d60b8.json", "deck/c025-ff3ba35b15.json", "deck/c026-6b93adb445.json", "deck/c027-fc99fc25dc.json", "deck/c028-7327c11aef.json", "deck/c029-0488ae5a40.json", "deck/c030-449ac72ab3.json", "deck/c031-c00d8720bf.json", "deck/c032-f7f8c08236.json", "deck/c033-5742357f43.json", "deck/c034-e35a96b06f.json", "deck/c035-8657b29533.json", "deck/c036-3df0854caa.json", "deck/c037-c57e663d04.json", "deck/c038-3fe9501887.json", "deck/c039-cba0bf16ba.json", "deck/c040-40f827eabf.json", "deck/c041-230306d206.json", "deck/c042-5a2099e25a.json", "deck/c043-73dda2ac07.json", "deck/c044-da732423c3.json", "deck/c045-c78903eb0f.json", "deck/c046-b90679ac6f.json", "deck/c047-c878efd6c1.json", "deck/c048-78d16deeb8.json", "deck/c049-35ac239ce6.json", "deck/c050-1215f123df.json", "deck/c051-d0b1673cc6.json", "deck/c052-e6da281eef.json", "deck/c053-56b0f19fba.json", "deck/c054-d6d798ab06.json", "deck/c055-39a630cfa3.json", "deck/c056-537c997575.json", "deck/c057-59ba31258d.json", "deck/c058-3a49fa0fa4.json", "deck/c059-c0837282f8.json", "deck/c060-554958dcc5.json", "deck/c061-216a0c3cd1.json", "deck/p000-ba0eef375c.json", "deck/p001-4b1a2f9528.json", "deck/p002-7a03dd16a3.json", "deck/p003-154fa58526.json", "deck/p004-449519b806.json", "deck/p005-cdde6968b2.json", "deck/p006-c71e9014bf.json", "deck/p007-978294b910.json", "deck/p008-8c48313001.json", "deck/p009-f2ac31b0a3.json", "deck/p010-4a5e796102.json", "deck/p011-2db36865b2.json", "deck/p012-52f50a9af6.json", "deck/p013-f4aaac7570.json", "deck/p014-aace49a6d3.json", "deck/p015-f5a40efa9a.json", "deck/p016-54d380faf6.json", "deck/p017-e2a34191d9.json", "deck/p018-93acb23a46.json", "deck/p019-9913969be2.json", "deck/p020-2631aaa521.json", "deck/p021-a7e977530a.json", "deck/p022-524f3da172.json", "deck/p023-7a1fad5ccd.json", "deck/p024-a476b8c754.json", "deck/p025-50648c6d3d.json", "deck/p026-3c591f9e0f.json", "deck/p027-371af39b7f.json", "deck/p028-546761fa29.json", "deck/p029-003b4c82f4.json", "deck/p030-5bb5409566.json", "deck/p031-3fbac42ab7.json", "deck/p032-08945b23c7.json", "deck/p033-80f7cc8dff.json", "deck/p034-511eb1845f.json", "deck/p035-76189f72df.json"];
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
