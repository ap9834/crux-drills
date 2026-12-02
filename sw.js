// Crux Drills offline support (written by publish_site.py). Version: 26950763676b
const SHELL = "crux-shell-26950763676b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e4d6880cb0.json", "deck/c001-6ab6373d04.json", "deck/c002-0296616a21.json", "deck/c003-587480472d.json", "deck/c004-060120ee48.json", "deck/c005-e544926db1.json", "deck/c006-cae7b95024.json", "deck/c007-59b7d1dced.json", "deck/c008-1bf044e278.json", "deck/c009-c3ddfbdeb1.json", "deck/c010-204516a42f.json", "deck/c011-fccdf020ed.json", "deck/c012-aa1dd2f431.json", "deck/c013-e9bbab969a.json", "deck/c014-5a16e421c4.json", "deck/c015-823cb5701d.json", "deck/c016-0f43b6c8e6.json", "deck/c017-c7afc37c50.json", "deck/c018-063086f3bc.json", "deck/c019-46e41dd3b3.json", "deck/c020-665266a948.json", "deck/c021-802657e237.json", "deck/c022-33cf8c3e8b.json", "deck/c023-d6c99363a2.json", "deck/c024-d27228bb03.json", "deck/c025-dd11f68b69.json", "deck/c026-31a035c4ca.json", "deck/c027-9b477f0efe.json", "deck/c028-321437a24d.json", "deck/c029-1085a2d4b4.json", "deck/c030-ba1f182018.json", "deck/c031-084f058192.json", "deck/c032-0879a1aa92.json", "deck/c033-b38084584c.json", "deck/c034-0269242a01.json", "deck/c035-4480cb2188.json", "deck/c036-84e8567d02.json", "deck/c037-f17e4fbd5e.json", "deck/c038-bb3b042d12.json", "deck/c039-fe9f2a8d21.json", "deck/c040-1c6a4899b5.json", "deck/c041-43b0d5731f.json", "deck/c042-a7a76f70be.json", "deck/c043-04bc5b776f.json", "deck/c044-381a2f2eeb.json", "deck/p000-f3eb2d0d1c.json", "deck/p001-254bac94e5.json", "deck/p002-c6bc7303d5.json", "deck/p003-af5f4b1c77.json", "deck/p004-d43e665fea.json", "deck/p005-deb04dd767.json", "deck/p006-8c7b2020d7.json", "deck/p007-6e2c6365b1.json", "deck/p008-3e1cda20d7.json", "deck/p009-78b6b48ad3.json", "deck/p010-7f53902920.json", "deck/p011-9ab502ddba.json", "deck/p012-d24b3fe872.json", "deck/p013-a3f2654236.json", "deck/p014-19be0f0b60.json", "deck/p015-c8cb9c4e44.json", "deck/p016-57e45930d8.json", "deck/p017-a43181fad8.json", "deck/p018-aa1cf0b428.json", "deck/p019-12665751ec.json", "deck/p020-d7394c8019.json"];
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
