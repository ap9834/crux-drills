// Crux Drills offline support (written by publish_site.py). Version: a9342f52a932
const SHELL = "crux-shell-a9342f52a932";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5af512c34e.json", "deck/c001-f5f096054d.json", "deck/c002-0b09d66b04.json", "deck/c003-ebf81c3bcd.json", "deck/c004-524c42c72f.json", "deck/c005-275509d582.json", "deck/c006-cc46e63d63.json", "deck/c007-c9cc078911.json", "deck/c008-030824f74a.json", "deck/c009-f058012993.json", "deck/c010-37b7147397.json", "deck/c011-c9e6c4fcad.json", "deck/c012-c18300fa43.json", "deck/c013-37aee2c9ec.json", "deck/c014-d3317cf833.json", "deck/c015-ece0526f79.json", "deck/c016-0c7f78a006.json", "deck/c017-30141b071b.json", "deck/c018-cac630a2ac.json", "deck/c019-018b34afe8.json", "deck/c020-16c31fd36b.json", "deck/c021-e3055a69e6.json", "deck/c022-2faed3548b.json", "deck/c023-411fe19fe0.json", "deck/c024-92febc28a0.json", "deck/c025-a92a111811.json", "deck/c026-aad109622c.json", "deck/c027-33721767c8.json", "deck/c028-c0aca6e66b.json", "deck/c029-eae3c84faa.json", "deck/c030-1c5d69e836.json", "deck/c031-12913e21ae.json", "deck/c032-947f4743c5.json", "deck/c033-5af970e22c.json", "deck/c034-203255a044.json", "deck/c035-de814730b9.json", "deck/c036-89a1aaac3e.json", "deck/c037-87546d8f48.json", "deck/c038-598f99c765.json", "deck/c039-4d050a1dbc.json", "deck/c040-4a16df97c1.json", "deck/c041-9bd949bddb.json", "deck/c042-89ead9d25e.json", "deck/c043-130e5e4e71.json", "deck/c044-362f0e44d3.json", "deck/c045-40906a1b1f.json", "deck/c046-20a3c6e4bf.json", "deck/c047-c7f7387cf7.json", "deck/c048-d6a7e0957d.json", "deck/c049-8519f77ad9.json", "deck/c050-9b7401cddb.json", "deck/c051-2e95a592ee.json", "deck/c052-b086d979c1.json", "deck/c053-8ef2d5459d.json", "deck/c054-8d5dbea8a7.json", "deck/c055-158e5db19c.json", "deck/c056-83b2ab8d8b.json", "deck/c057-1cb9d66aaf.json", "deck/c058-c81d7f3443.json", "deck/c059-e73dd5f680.json", "deck/c060-e2251e4121.json", "deck/c061-8191daa25c.json", "deck/c062-5709abb73f.json", "deck/c063-5dc07ddfb8.json", "deck/c064-ee408ccd38.json", "deck/c065-aecc578d08.json", "deck/p000-75a2ceca36.json", "deck/p001-4f80bba5e5.json", "deck/p002-f14382e446.json", "deck/p003-a284e683cf.json", "deck/p004-ffbe906473.json", "deck/p005-648da9bfa3.json", "deck/p006-9a47fd0d30.json", "deck/p007-6d197b8a59.json", "deck/p008-526a27d7fb.json", "deck/p009-ca7040c841.json", "deck/p010-b6c157d0c4.json", "deck/p011-22c6e0a605.json", "deck/p012-75b9c7ee61.json", "deck/p013-0ca23b5814.json", "deck/p014-48f670e3d1.json", "deck/p015-37750c3a18.json", "deck/p016-898d6b450a.json", "deck/p017-c8d8c4d797.json", "deck/p018-1c77228499.json", "deck/p019-cb0681f86c.json", "deck/p020-4760500b41.json", "deck/p021-ce769627a2.json", "deck/p022-2a4a550bbd.json", "deck/p023-49f084ddec.json", "deck/p024-7f63b7222b.json", "deck/p025-568118fa29.json", "deck/p026-a2625924c5.json", "deck/p027-446c11d767.json", "deck/p028-82d84649cf.json", "deck/p029-d2acf20f8d.json", "deck/p030-df2ee53f22.json", "deck/p031-de1fa899f7.json", "deck/p032-d34a2cf2de.json", "deck/p033-1e8241c2f2.json", "deck/p034-2baf64f0f0.json", "deck/p035-00d6b73e70.json", "deck/p036-646f42fc32.json", "deck/p037-86bbfd9f16.json", "deck/p038-0602092112.json", "deck/p039-cd1a8ad8d0.json"];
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
