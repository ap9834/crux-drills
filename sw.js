// Crux Drills offline support (written by publish_site.py). Version: 8ed29729ab89
const SHELL = "crux-shell-8ed29729ab89";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-142e91ec72.json", "deck/c001-85490afb8a.json", "deck/c002-c00cae05e6.json", "deck/c003-aaca4010ad.json", "deck/c004-0215049983.json", "deck/c005-f304ea4a27.json", "deck/c006-bf2258a662.json", "deck/c007-fcef2c2498.json", "deck/c008-fdcf379817.json", "deck/c009-5ec8d092fb.json", "deck/c010-634c0c3d38.json", "deck/c011-817042712b.json", "deck/c012-9a7f81a7ba.json", "deck/c013-4ac8167c44.json", "deck/c014-a61136da48.json", "deck/c015-f391220495.json", "deck/c016-08eeb48698.json", "deck/c017-9218782c86.json", "deck/c018-d42e7e51ca.json", "deck/c019-c1f2067d6c.json", "deck/c020-4971f325a5.json", "deck/c021-27bf3cf1b5.json", "deck/c022-16280d83bb.json", "deck/c023-70165f967e.json", "deck/c024-11aa26850d.json", "deck/c025-fc1cf4b066.json", "deck/c026-56eb5d1178.json", "deck/c027-e910ffeca8.json", "deck/c028-1b596bf93e.json", "deck/c029-8cdb4a2739.json", "deck/c030-9c6d88b826.json", "deck/c031-20b1c55faa.json", "deck/c032-f6ced3caf2.json", "deck/c033-e3a2e0af46.json", "deck/c034-0d6bf04ccc.json", "deck/c035-a2d1f6eefc.json", "deck/c036-69c1a59708.json", "deck/c037-70d6fb3b02.json", "deck/c038-8ed69733c2.json", "deck/c039-972936e114.json", "deck/c040-a4285db62d.json", "deck/c041-c12f508efb.json", "deck/c042-985948466c.json", "deck/c043-5dff49551d.json", "deck/c044-a24cc80170.json", "deck/c045-e09a68159d.json", "deck/c046-c024d0db8c.json", "deck/c047-a8d6d86bde.json", "deck/c048-be05456416.json", "deck/c049-a39db6289a.json", "deck/c050-265212dc86.json", "deck/c051-c9fc6a68ff.json", "deck/c052-260a52960a.json", "deck/c053-9682a99b54.json", "deck/c054-691b35765b.json", "deck/c055-e0140d8ea6.json", "deck/c056-6f1235f028.json", "deck/p000-9040931d5d.json", "deck/p001-65b44ae4b8.json", "deck/p002-94ae97e1f2.json", "deck/p003-98191da644.json", "deck/p004-04963d1e45.json", "deck/p005-d152279c93.json", "deck/p006-dc08dcfd21.json", "deck/p007-a4d8c4bb52.json", "deck/p008-be771f9ed1.json", "deck/p009-c79520fe3b.json", "deck/p010-05ac811531.json", "deck/p011-36b0c5c56f.json", "deck/p012-264afefe02.json", "deck/p013-3fdec7aa81.json", "deck/p014-9daef2c3cd.json", "deck/p015-b501889129.json", "deck/p016-540615f9e3.json", "deck/p017-67d0114bc2.json", "deck/p018-a5ec9b06a7.json", "deck/p019-26eb35a63f.json", "deck/p020-140c9ad08a.json", "deck/p021-2566a37e37.json", "deck/p022-7cd7b0cda0.json", "deck/p023-e366a0b3ed.json", "deck/p024-2d0a9dab00.json", "deck/p025-c89aa611dd.json", "deck/p026-8e27d0e939.json", "deck/p027-9437eade91.json", "deck/p028-8a60c80341.json", "deck/p029-7bd23150c4.json", "deck/p030-8722b3b3bf.json", "deck/p031-daeef676d1.json"];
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
