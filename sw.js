// Crux Drills offline support (written by publish_site.py). Version: f4fa0bf61a91
const SHELL = "crux-shell-f4fa0bf61a91";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-64e4a5f01b.json", "deck/c001-2024b1bd24.json", "deck/c002-34b0d6e68d.json", "deck/c003-3979f1c67b.json", "deck/c004-12c309c1c6.json", "deck/c005-69d4409c6d.json", "deck/c006-14794d6758.json", "deck/c007-53ba3e14c6.json", "deck/c008-4b336fe1bb.json", "deck/c009-f0b69001ce.json", "deck/c010-bdd0e25861.json", "deck/c011-67ee88f8e4.json", "deck/c012-10d5537378.json", "deck/c013-706b966f40.json", "deck/c014-dab7db9833.json", "deck/c015-9cc1a689d4.json", "deck/c016-d0656224b3.json", "deck/c017-34c5ede35f.json", "deck/c018-da4bff99d1.json", "deck/c019-4025920e6f.json", "deck/c020-7d61469ec8.json", "deck/c021-a9c06508d8.json", "deck/c022-40d1bcc2d2.json", "deck/c023-ad2969ebf8.json", "deck/c024-5aa9041976.json", "deck/c025-8636085de4.json", "deck/c026-eda805cb7a.json", "deck/c027-91fc48748a.json", "deck/c028-1f1d025fec.json", "deck/c029-b1a88ee1e7.json", "deck/c030-1986f8ecb1.json", "deck/c031-8ea2294d6f.json", "deck/c032-85cce78983.json", "deck/c033-0a44d66899.json", "deck/c034-aec639dbf5.json", "deck/c035-1a54f9ffe5.json", "deck/c036-1071009aab.json", "deck/c037-12e6b33edb.json", "deck/c038-b4fca94444.json", "deck/c039-13abf45ce1.json", "deck/c040-e461ec0b36.json", "deck/c041-8fbe4ea1e1.json", "deck/c042-f34f224116.json", "deck/c043-b3dc02fa4c.json", "deck/c044-0182769fe4.json", "deck/c045-df1419d943.json", "deck/c046-f5f07cda25.json", "deck/c047-2b0de09622.json", "deck/c048-7054253a2a.json", "deck/c049-6a2411588d.json", "deck/c050-16e4b201d3.json", "deck/c051-7443a19a68.json", "deck/c052-5e8f017dab.json", "deck/c053-40efbd9876.json", "deck/c054-719556dd9c.json", "deck/c055-58f080d92f.json", "deck/c056-c1f48e6bc7.json", "deck/p000-76f583890b.json", "deck/p001-83d7a8d02f.json", "deck/p002-93ae443453.json", "deck/p003-d5757b69ce.json", "deck/p004-1bc4c0a0f9.json", "deck/p005-7adcb36ed8.json", "deck/p006-c0d08f7beb.json", "deck/p007-c160100a3b.json", "deck/p008-1222fb75ed.json", "deck/p009-88c62b1eb4.json", "deck/p010-7accb88ba2.json", "deck/p011-5c27c66a26.json", "deck/p012-7b6c6ad4ea.json", "deck/p013-749792d0ef.json", "deck/p014-b1040e7155.json", "deck/p015-adf44021e7.json", "deck/p016-58c74f967e.json", "deck/p017-1db5b8f692.json", "deck/p018-6547decc7c.json", "deck/p019-5414504ea9.json", "deck/p020-533425689d.json", "deck/p021-e2bf46acc0.json", "deck/p022-9d5308c69c.json", "deck/p023-e5866086a4.json", "deck/p024-1280fab6cd.json", "deck/p025-4d9c1daf9b.json", "deck/p026-f73b575f9d.json", "deck/p027-40af640523.json", "deck/p028-576ba0466b.json", "deck/p029-c30acd3041.json", "deck/p030-1fe251cfd9.json"];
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
