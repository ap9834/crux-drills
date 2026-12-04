// Crux Drills offline support (written by publish_site.py). Version: 7cb6a9eef8c9
const SHELL = "crux-shell-7cb6a9eef8c9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-081bcd6648.json", "deck/c001-5124f6a2b3.json", "deck/c002-78ca845d83.json", "deck/c003-a53b75f92a.json", "deck/c004-068dcb6c88.json", "deck/c005-d10a8c4935.json", "deck/c006-f5aa5d299f.json", "deck/c007-413fda7637.json", "deck/c008-cb6f2d2e7f.json", "deck/c009-4b36998f69.json", "deck/c010-8b31d2683a.json", "deck/c011-2bf3e877e3.json", "deck/c012-24b3dd99e9.json", "deck/c013-aa77eacc1e.json", "deck/c014-be41cf4532.json", "deck/c015-a1e48e83be.json", "deck/c016-7d53ed4387.json", "deck/c017-5b98b9bac4.json", "deck/c018-e46e56771a.json", "deck/c019-7326bb70e3.json", "deck/c020-86deaadf1b.json", "deck/c021-d75ad7a997.json", "deck/c022-cb9b0be5c8.json", "deck/c023-b583cff49a.json", "deck/c024-241e98fab7.json", "deck/c025-25da9bc821.json", "deck/c026-cdfc606afb.json", "deck/c027-55a4a1bfaf.json", "deck/c028-0e3e0e6151.json", "deck/c029-75728a2ac0.json", "deck/c030-84896d6476.json", "deck/c031-3da15aae9b.json", "deck/c032-732c777d74.json", "deck/c033-87d4b92f31.json", "deck/c034-47553332cb.json", "deck/c035-f9563e36b3.json", "deck/c036-1f9e40eb47.json", "deck/c037-507c05a3dd.json", "deck/c038-42fcb451f1.json", "deck/c039-94552f091f.json", "deck/c040-cddca6a3cf.json", "deck/c041-9233eaed61.json", "deck/c042-e389fe4aa5.json", "deck/c043-03c3103387.json", "deck/c044-6fee1e11be.json", "deck/c045-cf9f1946df.json", "deck/c046-206219d0bd.json", "deck/c047-b0775b7b2b.json", "deck/c048-9a5e148f3b.json", "deck/c049-dace5ca0e3.json", "deck/c050-9e04b6558e.json", "deck/c051-1876b5dbb2.json", "deck/p000-221853020e.json", "deck/p001-320f2d126c.json", "deck/p002-97330e95de.json", "deck/p003-9f99bd4b4a.json", "deck/p004-d04cc2092e.json", "deck/p005-4f465586b7.json", "deck/p006-55e79e17a8.json", "deck/p007-009259ba5d.json", "deck/p008-e44118d1b7.json", "deck/p009-f3d96f3a49.json", "deck/p010-84a2f0df1e.json", "deck/p011-d38716e8ee.json", "deck/p012-3b3ebf7343.json", "deck/p013-653853dbc2.json", "deck/p014-8b5129ca93.json", "deck/p015-6e7d2a2c8f.json", "deck/p016-9527f7e493.json", "deck/p017-f0cead116f.json", "deck/p018-4eb40cdd20.json", "deck/p019-a7d8a04de4.json", "deck/p020-41d0c9b57c.json", "deck/p021-05c2bd573e.json", "deck/p022-fba305c3ab.json", "deck/p023-888ea43efa.json", "deck/p024-e8553cd463.json", "deck/p025-481e97d8c3.json", "deck/p026-efc9e3a260.json"];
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
