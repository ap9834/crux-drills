// Crux Drills offline support (written by publish_site.py). Version: 4f7f9d88ecc4
const SHELL = "crux-shell-4f7f9d88ecc4";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-52ab9fc97c.json", "deck/c001-da362e7fe9.json", "deck/c002-580544bc5a.json", "deck/c003-ecd89bf132.json", "deck/c004-351647087f.json", "deck/c005-08c76d6c20.json", "deck/c006-abb248b076.json", "deck/c007-da99c562fe.json", "deck/c008-2ec6e21471.json", "deck/c009-c3931e05b8.json", "deck/c010-c7aeb1c931.json", "deck/c011-a59136037e.json", "deck/c012-629df8885e.json", "deck/c013-60ddaec1b8.json", "deck/c014-9964a0e24d.json", "deck/c015-fae6eabb8b.json", "deck/c016-e393053384.json", "deck/c017-f0a845316c.json", "deck/c018-addcfe239d.json", "deck/c019-b89a1766fa.json", "deck/c020-8c96571762.json", "deck/c021-ac25627d14.json", "deck/c022-70b73db0d5.json", "deck/c023-e3d10779b5.json", "deck/c024-627487a534.json", "deck/c025-310ebe73c7.json", "deck/c026-cd149bfa05.json", "deck/c027-c4c906acb4.json", "deck/c028-69dcfaa557.json", "deck/c029-8fe0e652c5.json", "deck/c030-2a83b8cac6.json", "deck/c031-58c44fde0b.json", "deck/c032-bc615ce02d.json", "deck/c033-94d1bd962d.json", "deck/c034-d553406ea4.json", "deck/c035-da2e602023.json", "deck/c036-1f86b9bbde.json", "deck/c037-2b3aa0c9af.json", "deck/c038-fb74483b38.json", "deck/c039-e41c08e3a7.json", "deck/c040-f853ac33b0.json", "deck/c041-2845bce746.json", "deck/c042-9425e9c309.json", "deck/c043-649df6d3a5.json", "deck/c044-79be78be20.json", "deck/c045-0a6d8a1d76.json", "deck/c046-5f16bcaeae.json", "deck/c047-439343e67b.json", "deck/c048-63b7a47396.json", "deck/c049-c0f61cb8cc.json", "deck/p000-52f423bdd2.json", "deck/p001-a906fdbefa.json", "deck/p002-81d4986fb3.json", "deck/p003-a20f970afb.json", "deck/p004-332b8f0f82.json", "deck/p005-8914d24a4a.json", "deck/p006-7904f94e94.json", "deck/p007-161d65a6bd.json", "deck/p008-6c410a146a.json", "deck/p009-ffd74a31af.json", "deck/p010-48f74ef1cd.json", "deck/p011-e2a65d742e.json", "deck/p012-88eff30ef8.json", "deck/p013-3262c6fe1b.json", "deck/p014-54a1277783.json", "deck/p015-18ae9e7b2a.json", "deck/p016-e9efdf0e4f.json", "deck/p017-2bcb55d55d.json", "deck/p018-cf0bcef8cb.json", "deck/p019-a3bc28c8f6.json", "deck/p020-1ac02e8a2d.json", "deck/p021-d0088bfae4.json", "deck/p022-1502ee2b98.json", "deck/p023-efddfc29c7.json", "deck/p024-dad6465cb5.json"];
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
