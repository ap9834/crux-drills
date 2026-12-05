// Crux Drills offline support (written by publish_site.py). Version: e3282bcab10e
const SHELL = "crux-shell-e3282bcab10e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-617a0020e1.json", "deck/c001-c9c2f5dfeb.json", "deck/c002-71c3331fe4.json", "deck/c003-3ac1e6ff0d.json", "deck/c004-caaf1a44f0.json", "deck/c005-07ed7ca152.json", "deck/c006-79dbc244f4.json", "deck/c007-0b205e0e9a.json", "deck/c008-8f44c93cf7.json", "deck/c009-6cc1aaeb7c.json", "deck/c010-de2c9db1da.json", "deck/c011-f8b2aef1ff.json", "deck/c012-2df008cb31.json", "deck/c013-e585472c6c.json", "deck/c014-71135cc505.json", "deck/c015-5881a34514.json", "deck/c016-dba7f4202b.json", "deck/c017-8b12601c06.json", "deck/c018-805fb992fc.json", "deck/c019-865b717681.json", "deck/c020-576f67738e.json", "deck/c021-a943bf0856.json", "deck/c022-1fc06f8051.json", "deck/c023-f282f8429c.json", "deck/c024-2c7d7502b6.json", "deck/c025-460bd85b96.json", "deck/c026-e428c7fbaa.json", "deck/c027-4723c8c071.json", "deck/c028-af3d0f724d.json", "deck/c029-30d5da6740.json", "deck/c030-55a51b339c.json", "deck/c031-4a12697860.json", "deck/c032-52c2217c55.json", "deck/c033-6ba6fd02f5.json", "deck/c034-6d9168752f.json", "deck/c035-cc9776652f.json", "deck/c036-966abd597e.json", "deck/c037-ed907cfbe7.json", "deck/c038-82af9adc38.json", "deck/c039-4b6e810f16.json", "deck/c040-b566baba19.json", "deck/c041-6bd3b5d814.json", "deck/c042-f9a13a5e24.json", "deck/c043-1be9249f1a.json", "deck/c044-d7a6e12649.json", "deck/c045-d4485ecde0.json", "deck/c046-45d9ac296a.json", "deck/c047-facbb85d7a.json", "deck/c048-453c5133eb.json", "deck/c049-889f317863.json", "deck/c050-f6f53cd3bb.json", "deck/c051-740c4cd861.json", "deck/c052-e20b185a0b.json", "deck/c053-c0e05a0920.json", "deck/c054-1574b8d5ef.json", "deck/c055-e529e855ca.json", "deck/c056-acc72e22c6.json", "deck/p000-76f583890b.json", "deck/p001-ec271282ae.json", "deck/p002-a61cd9e96b.json", "deck/p003-dc73b44bb6.json", "deck/p004-1bc4c0a0f9.json", "deck/p005-6d9c642b12.json", "deck/p006-1c812f7ff5.json", "deck/p007-75d0d0a80c.json", "deck/p008-4d2a0d3cfb.json", "deck/p009-5b52d2f26d.json", "deck/p010-7accb88ba2.json", "deck/p011-74716204b7.json", "deck/p012-1f473bc2df.json", "deck/p013-f5a81563ab.json", "deck/p014-faa47ea720.json", "deck/p015-abc18a7837.json", "deck/p016-430a11b59b.json", "deck/p017-c8d4ab2513.json", "deck/p018-1c261f8cf8.json", "deck/p019-25386f0f00.json", "deck/p020-533425689d.json", "deck/p021-c76c3024d4.json", "deck/p022-ea716695ea.json", "deck/p023-a9f821c3ce.json", "deck/p024-7946777533.json", "deck/p025-e771cca6cd.json", "deck/p026-de665f62b5.json", "deck/p027-520bf7f55b.json", "deck/p028-66875dac66.json", "deck/p029-e7af2692c9.json", "deck/p030-3f0183641e.json", "deck/p031-d209e9925e.json"];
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
