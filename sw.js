// Crux Drills offline support (written by publish_site.py). Version: 2801bfc360a9
const SHELL = "crux-shell-2801bfc360a9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-fc7d9c1139.json", "deck/c001-3d073eb60b.json", "deck/c002-2022232532.json", "deck/c003-228f63d6c9.json", "deck/c004-631dc58495.json", "deck/c005-cac64e128c.json", "deck/c006-9ace66c8f6.json", "deck/c007-5d8d2d68d3.json", "deck/c008-edce1c172e.json", "deck/c009-521cb72a2c.json", "deck/c010-bc3aa37817.json", "deck/c011-7e6c40e018.json", "deck/c012-a05bb4c2d8.json", "deck/c013-d507dae08a.json", "deck/c014-b7b7f98887.json", "deck/c015-cdd261dfa5.json", "deck/c016-787eeb468a.json", "deck/c017-d4dd71fe05.json", "deck/c018-d0c5620913.json", "deck/c019-d0acc4a9ff.json", "deck/c020-377a0ab824.json", "deck/c021-2b33eca888.json", "deck/c022-80f6602034.json", "deck/c023-beb5d79769.json", "deck/c024-fa7e2cb846.json", "deck/c025-58c9be4986.json", "deck/c026-3ff8458d6b.json", "deck/c027-d96f79a5a8.json", "deck/c028-bb411da4e7.json", "deck/c029-27cf63a255.json", "deck/c030-07bfe5f717.json", "deck/c031-2a7d33bad5.json", "deck/c032-cd57de7e30.json", "deck/c033-8b9ce7efdb.json", "deck/c034-c8e2d1d742.json", "deck/c035-84eb8707d8.json", "deck/c036-02f8e0f341.json", "deck/c037-1655f50df0.json", "deck/c038-2086b39d07.json", "deck/c039-40b9ac7953.json", "deck/c040-80022eb131.json", "deck/c041-505998d9cd.json", "deck/c042-a1959c8e8c.json", "deck/c043-13e0d03452.json", "deck/c044-fc677a8fc3.json", "deck/c045-4a057a6a94.json", "deck/c046-0220bff1b2.json", "deck/c047-0fa22aa535.json", "deck/c048-3d9c46a3e0.json", "deck/c049-c920d28895.json", "deck/c050-3afd70f730.json", "deck/c051-567b4d9a69.json", "deck/c052-5d00033cbb.json", "deck/c053-e1dfe3f0ac.json", "deck/c054-4001a31334.json", "deck/c055-4e7d5c7cb8.json", "deck/c056-f4f66f68a3.json", "deck/c057-b137a0603a.json", "deck/c058-9d2ae6e770.json", "deck/c059-5e3ff59633.json", "deck/c060-c18e8a8377.json", "deck/c061-1367d3ff9c.json", "deck/c062-302ee95e29.json", "deck/c063-5f04e30512.json", "deck/c064-9ccb6ff1eb.json", "deck/c065-f5060ef0ab.json", "deck/c066-6a0bfd4f52.json", "deck/p000-834d3990ff.json", "deck/p001-a9c40bbbcc.json", "deck/p002-f9bc71b1aa.json", "deck/p003-f5addf5151.json", "deck/p004-dfc508fb80.json", "deck/p005-0a423d7436.json", "deck/p006-f3e9881f33.json", "deck/p007-a681bd9a23.json", "deck/p008-991ddc008c.json", "deck/p009-378524902c.json", "deck/p010-8f9cdf3727.json", "deck/p011-74c095e1fc.json", "deck/p012-e403f43d48.json", "deck/p013-ec78559034.json", "deck/p014-bfe5a8cc1f.json", "deck/p015-e6d51f1f86.json", "deck/p016-1fd071adee.json", "deck/p017-419df40d16.json", "deck/p018-879eda3272.json", "deck/p019-db022e5005.json", "deck/p020-0bb9fca97c.json", "deck/p021-e7a8faf719.json", "deck/p022-96b4b50905.json", "deck/p023-ae9399825a.json", "deck/p024-a7b0e60129.json", "deck/p025-6c183ea411.json", "deck/p026-86fcc25f4f.json", "deck/p027-1432811794.json", "deck/p028-94f83f4374.json", "deck/p029-20e371d2a6.json", "deck/p030-9cfe12b3f3.json", "deck/p031-3e46bf1776.json", "deck/p032-c41d6745b8.json", "deck/p033-405d2b0e42.json", "deck/p034-8cf01a0c91.json", "deck/p035-51eaf704c9.json", "deck/p036-a5036e9b56.json", "deck/p037-50725d7462.json", "deck/p038-9b2141a396.json", "deck/p039-945bfe4bdb.json", "deck/p040-ef1c72304f.json"];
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
