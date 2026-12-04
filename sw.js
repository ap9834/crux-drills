// Crux Drills offline support (written by publish_site.py). Version: 3a26bcabc5a6
const SHELL = "crux-shell-3a26bcabc5a6";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6942eb4309.json", "deck/c001-f59a394171.json", "deck/c002-079b289cae.json", "deck/c003-089ed176e4.json", "deck/c004-2b697cd34e.json", "deck/c005-c30db17c94.json", "deck/c006-1544899138.json", "deck/c007-2d9ebb9bc8.json", "deck/c008-3f0657133a.json", "deck/c009-031f0d00cb.json", "deck/c010-19631d9b5c.json", "deck/c011-e02f4c421b.json", "deck/c012-bbc102b997.json", "deck/c013-1d4348b523.json", "deck/c014-d76bbb7da7.json", "deck/c015-cb8f5a23bf.json", "deck/c016-ce6466bdb7.json", "deck/c017-050407859b.json", "deck/c018-d30cc21175.json", "deck/c019-b70676ecd3.json", "deck/c020-b56621fc6a.json", "deck/c021-b4deb27c06.json", "deck/c022-ef71a30fc6.json", "deck/c023-514f158d44.json", "deck/c024-45457db345.json", "deck/c025-8048c831e1.json", "deck/c026-942284c19c.json", "deck/c027-43dfad8837.json", "deck/c028-f528c7f037.json", "deck/c029-83f81c60b9.json", "deck/c030-a1c041855d.json", "deck/c031-d8b3cbf753.json", "deck/c032-b51fd7ee5e.json", "deck/c033-77df31a006.json", "deck/c034-611fd31f6d.json", "deck/c035-3c0fac8045.json", "deck/c036-23cf0b6aea.json", "deck/c037-2a26d4bd53.json", "deck/c038-cb0f077769.json", "deck/c039-af6162871d.json", "deck/c040-640b0f8884.json", "deck/c041-073996d1e1.json", "deck/c042-a95a249766.json", "deck/c043-cd964898f2.json", "deck/c044-94cf23234e.json", "deck/c045-177102ba46.json", "deck/c046-0bdddc78c5.json", "deck/c047-9d9408835c.json", "deck/c048-0a285fe070.json", "deck/c049-83a497ffe2.json", "deck/c050-9f49057b0a.json", "deck/c051-b105870770.json", "deck/c052-788fbaf357.json", "deck/c053-f355109027.json", "deck/c054-888fad9f01.json", "deck/c055-b649825af4.json", "deck/p000-76f583890b.json", "deck/p001-192082537b.json", "deck/p002-9e44f64e62.json", "deck/p003-dd6c049201.json", "deck/p004-11d6651035.json", "deck/p005-e720262cee.json", "deck/p006-bbfe5937b8.json", "deck/p007-f3460702f5.json", "deck/p008-3c16ef9b85.json", "deck/p009-a7fa58b87b.json", "deck/p010-c3a34e859c.json", "deck/p011-4759a71482.json", "deck/p012-b767200156.json", "deck/p013-6f956c1d2c.json", "deck/p014-31b3c79438.json", "deck/p015-46d7670503.json", "deck/p016-a788003433.json", "deck/p017-12798bf811.json", "deck/p018-88f523d015.json", "deck/p019-cf49440fed.json", "deck/p020-b748bc6946.json", "deck/p021-bdffba944e.json", "deck/p022-16c62fa475.json", "deck/p023-7f1338dcd9.json", "deck/p024-8e6d8fbfce.json", "deck/p025-7718c5d478.json", "deck/p026-6ea9ca8f4e.json", "deck/p027-78e8df2ba2.json", "deck/p028-77005d4252.json", "deck/p029-d230d680d0.json", "deck/p030-8d627a4c56.json"];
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
