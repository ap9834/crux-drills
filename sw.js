// Crux Drills offline support (written by publish_site.py). Version: f9d5fd18d0c1
const SHELL = "crux-shell-f9d5fd18d0c1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e1cb3886b9.json", "deck/c001-8bfc20e4c7.json", "deck/c002-d01144c8eb.json", "deck/c003-6cf5805e1c.json", "deck/c004-a9281646c4.json", "deck/c005-564785164e.json", "deck/c006-e02f890037.json", "deck/c007-02e5b3326e.json", "deck/c008-8a6b12e732.json", "deck/c009-ce7593f095.json", "deck/c010-94cb24d118.json", "deck/c011-2e224fa906.json", "deck/c012-1f595eaec9.json", "deck/c013-8cff01802a.json", "deck/c014-9527eb2fe9.json", "deck/c015-8f70eaf8d0.json", "deck/c016-fee3c6b909.json", "deck/c017-ce39a32510.json", "deck/c018-2a3d8a7367.json", "deck/c019-c1e99bff10.json", "deck/c020-ff9099ad65.json", "deck/c021-e25f59f3f0.json", "deck/c022-fef1aaa651.json", "deck/c023-9d90068a42.json", "deck/c024-5361d8ae6a.json", "deck/c025-4318f7087e.json", "deck/c026-6246de2b45.json", "deck/c027-af83fc1ece.json", "deck/c028-2cc4504bd8.json", "deck/c029-e52d160f66.json", "deck/c030-ebe6ecb136.json", "deck/c031-ab32fc62f3.json", "deck/c032-40015f109b.json", "deck/c033-9347ddc8cc.json", "deck/c034-a782e9b8b2.json", "deck/c035-c97336657b.json", "deck/c036-6a3fd48203.json", "deck/c037-51780d76a0.json", "deck/c038-8638e7c832.json", "deck/c039-9a1669d181.json", "deck/c040-e7266a1204.json", "deck/c041-2ef0fe28c9.json", "deck/c042-2033fd024f.json", "deck/c043-d08855ceea.json", "deck/c044-30ce959b4c.json", "deck/c045-15338af8d7.json", "deck/c046-3c570c6748.json", "deck/c047-2151a8aa86.json", "deck/c048-8f2310b475.json", "deck/c049-c429328e00.json", "deck/c050-41277522a3.json", "deck/c051-126239e2ae.json", "deck/c052-184260003e.json", "deck/c053-63d2c5be4b.json", "deck/c054-9d675e43d8.json", "deck/c055-6bc0db98bf.json", "deck/c056-eb97c281fe.json", "deck/p000-9040931d5d.json", "deck/p001-65b44ae4b8.json", "deck/p002-50682e07e5.json", "deck/p003-98191da644.json", "deck/p004-11d6651035.json", "deck/p005-95d42e90a2.json", "deck/p006-95120e5a67.json", "deck/p007-d8f69594a0.json", "deck/p008-93efda0d43.json", "deck/p009-4d2994ae4d.json", "deck/p010-e58e3d9d60.json", "deck/p011-b8316aa718.json", "deck/p012-154342f651.json", "deck/p013-7340796dcf.json", "deck/p014-881149dff8.json", "deck/p015-1b423607b9.json", "deck/p016-9d3bfd003b.json", "deck/p017-67d0114bc2.json", "deck/p018-c5cd53603b.json", "deck/p019-26eb35a63f.json", "deck/p020-9a1a9cf212.json", "deck/p021-51d42a5c67.json", "deck/p022-35b0f31c87.json", "deck/p023-e366a0b3ed.json", "deck/p024-8eeaa5a9b1.json", "deck/p025-6dffea4076.json", "deck/p026-e445c14a50.json", "deck/p027-86a1c9b4f4.json", "deck/p028-8a60c80341.json", "deck/p029-e3cf1e9915.json", "deck/p030-4f1b767418.json", "deck/p031-84fca91d5a.json"];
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
