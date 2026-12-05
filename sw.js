// Crux Drills offline support (written by publish_site.py). Version: ac6ac712b025
const SHELL = "crux-shell-ac6ac712b025";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-26e39738cf.json", "deck/c001-77864851d5.json", "deck/c002-69c676af9e.json", "deck/c003-e1a6cba699.json", "deck/c004-04e58a7333.json", "deck/c005-2ca2936b35.json", "deck/c006-6cfd61c6b6.json", "deck/c007-2e98bf5ba8.json", "deck/c008-ba6c41770e.json", "deck/c009-2efd16233a.json", "deck/c010-895a682425.json", "deck/c011-481ba85d52.json", "deck/c012-69e0466ff0.json", "deck/c013-f06cebfa48.json", "deck/c014-d896ab2f70.json", "deck/c015-d970db0997.json", "deck/c016-d7f48a3058.json", "deck/c017-71e84279d5.json", "deck/c018-2602e0b9de.json", "deck/c019-4c3c0ada91.json", "deck/c020-e1ebd4940c.json", "deck/c021-40dce74b86.json", "deck/c022-df2f3805fa.json", "deck/c023-c0c706dc9d.json", "deck/c024-58ba265449.json", "deck/c025-520c2fc94e.json", "deck/c026-40392b2b64.json", "deck/c027-29eae8757a.json", "deck/c028-de51d166f8.json", "deck/c029-4217e897cb.json", "deck/c030-29c7a88993.json", "deck/c031-0dc4e45d7c.json", "deck/c032-ebfa426688.json", "deck/c033-b8d5fd65b2.json", "deck/c034-ea01319c51.json", "deck/c035-0e18737769.json", "deck/c036-7e3599d43d.json", "deck/c037-c4030b5e52.json", "deck/c038-ed31617a21.json", "deck/c039-b6a8207cc9.json", "deck/c040-9cfd2b35c9.json", "deck/c041-3af4468fff.json", "deck/c042-f4df853985.json", "deck/c043-5eee97fd6b.json", "deck/c044-3f620724a8.json", "deck/c045-d81b31862d.json", "deck/c046-ec2d184513.json", "deck/c047-7b8fe9d56f.json", "deck/c048-797c5d6b0d.json", "deck/c049-f779c0462a.json", "deck/c050-b321cc925e.json", "deck/c051-f7a818956a.json", "deck/c052-c86bb8573a.json", "deck/c053-660b79f04d.json", "deck/c054-d443db92b7.json", "deck/c055-f60229a247.json", "deck/c056-29f9288eba.json", "deck/p000-66c54361b8.json", "deck/p001-ec271282ae.json", "deck/p002-0f7cb82139.json", "deck/p003-81e53f330a.json", "deck/p004-1bc4c0a0f9.json", "deck/p005-add2d8f3e8.json", "deck/p006-3f308286f7.json", "deck/p007-4d557f7817.json", "deck/p008-5d683bd2fe.json", "deck/p009-5b52d2f26d.json", "deck/p010-7accb88ba2.json", "deck/p011-74bf55ac24.json", "deck/p012-558abc33f4.json", "deck/p013-61ae7fc5d0.json", "deck/p014-5ba55d9a97.json", "deck/p015-0d5b17cc83.json", "deck/p016-430a11b59b.json", "deck/p017-fc18dc77f8.json", "deck/p018-4e4472b0ea.json", "deck/p019-ad63c46035.json", "deck/p020-1ecfe0c989.json", "deck/p021-e2b9b1dd64.json", "deck/p022-eba1972bde.json", "deck/p023-1eb4702e64.json", "deck/p024-9e1675a1e5.json", "deck/p025-af95ad1d25.json", "deck/p026-e397dfb3a6.json", "deck/p027-403e1b3d86.json", "deck/p028-f0a6332f51.json", "deck/p029-734c92c54e.json", "deck/p030-ebfbba7648.json", "deck/p031-0d7b6362cf.json"];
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
