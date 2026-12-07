// Crux Drills offline support (written by publish_site.py). Version: a8f1950c1bad
const SHELL = "crux-shell-a8f1950c1bad";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e4fcdc66d5.json", "deck/c001-c5481d1bd0.json", "deck/c002-bbf150accd.json", "deck/c003-a12bb72400.json", "deck/c004-474f05eaf7.json", "deck/c005-98c4ff8640.json", "deck/c006-c5c3d29252.json", "deck/c007-10e8c0bb15.json", "deck/c008-c1c321c96d.json", "deck/c009-f31c0a36a8.json", "deck/c010-0d339155bd.json", "deck/c011-b468f82fcb.json", "deck/c012-c58887c3a6.json", "deck/c013-b1541c584c.json", "deck/c014-55cc357ca1.json", "deck/c015-9c705d0cf1.json", "deck/c016-4de74cae13.json", "deck/c017-bc49ab40f4.json", "deck/c018-d3bfde61de.json", "deck/c019-9eb621db89.json", "deck/c020-fe32a5522b.json", "deck/c021-9ad6ef0383.json", "deck/c022-64c83eab9b.json", "deck/c023-9a62489e7b.json", "deck/c024-5a9075c244.json", "deck/c025-e09f62bbf8.json", "deck/c026-229469a376.json", "deck/c027-1f40fb51e3.json", "deck/c028-c6e4dbb79b.json", "deck/c029-cd4e0fd1cb.json", "deck/c030-3513b388a2.json", "deck/c031-81fe2bc474.json", "deck/c032-3edb55662d.json", "deck/c033-cd95e8b6a1.json", "deck/c034-40288342fb.json", "deck/c035-abc21f2b38.json", "deck/c036-8ddac019a0.json", "deck/c037-173c5929a1.json", "deck/c038-467395f855.json", "deck/c039-f3536c336e.json", "deck/c040-1461c1c05d.json", "deck/c041-7df463f301.json", "deck/c042-17b29eb423.json", "deck/c043-6c64a04a5a.json", "deck/c044-a4a0d57e67.json", "deck/c045-3f923ea64a.json", "deck/c046-61a87ae8fe.json", "deck/c047-0640a7992a.json", "deck/c048-405b498b69.json", "deck/c049-738833542d.json", "deck/c050-50f2eee0e7.json", "deck/c051-5db1eb629f.json", "deck/c052-6089aff106.json", "deck/c053-d7ea36a6d1.json", "deck/c054-5779d4954e.json", "deck/c055-bd87448d9b.json", "deck/c056-fb826a4ba2.json", "deck/c057-22ed0eee40.json", "deck/c058-54cc6edf1c.json", "deck/c059-100cad7447.json", "deck/c060-2909e88cf8.json", "deck/c061-ad30352346.json", "deck/c062-681ebdb237.json", "deck/c063-af5fdceb68.json", "deck/c064-d2a15a56c7.json", "deck/c065-513c811dc8.json", "deck/c066-9fe8be4c48.json", "deck/c067-348ecc624f.json", "deck/p000-a1bea5624c.json", "deck/p001-bc93d8626a.json", "deck/p002-be5a86f938.json", "deck/p003-f7d06261e3.json", "deck/p004-d6c7e84d3a.json", "deck/p005-10f63c5386.json", "deck/p006-3164badde1.json", "deck/p007-6b79d3af9b.json", "deck/p008-9f85ace6e1.json", "deck/p009-b9fe3b7ca2.json", "deck/p010-c2f4983499.json", "deck/p011-35f57ac2a9.json", "deck/p012-c5717a69e0.json", "deck/p013-c0393883e3.json", "deck/p014-4dbfb0b16b.json", "deck/p015-9a96642ce3.json", "deck/p016-861e663bff.json", "deck/p017-23628912de.json", "deck/p018-3d544ba1c4.json", "deck/p019-cece4ab2af.json", "deck/p020-1f736d386c.json", "deck/p021-ee7e8312e4.json", "deck/p022-3877f8da47.json", "deck/p023-1957236edf.json", "deck/p024-c796620910.json", "deck/p025-5facb099d4.json", "deck/p026-fd0b403ea2.json", "deck/p027-6b7f5b0a2e.json", "deck/p028-15d8095854.json", "deck/p029-fa948b0a55.json", "deck/p030-8abc7031f7.json", "deck/p031-bae1e6a93c.json", "deck/p032-9ea5a5e1a3.json", "deck/p033-dead6cb7fc.json", "deck/p034-f0ef73b51a.json", "deck/p035-73d29569e7.json", "deck/p036-0260e3bc82.json", "deck/p037-b8506fee1a.json", "deck/p038-2b48cccd30.json", "deck/p039-270688ddf5.json", "deck/p040-eb10be4874.json", "deck/p041-1c13fff1e5.json"];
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
