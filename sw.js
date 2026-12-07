// Crux Drills offline support (written by publish_site.py). Version: ea46200f28eb
const SHELL = "crux-shell-ea46200f28eb";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ed9fbdbd84.json", "deck/c001-72beb5fd34.json", "deck/c002-5fffb31056.json", "deck/c003-5d4faedb89.json", "deck/c004-863352a9db.json", "deck/c005-b5e09d6afd.json", "deck/c006-a4173ce308.json", "deck/c007-df6f1b2450.json", "deck/c008-c4218f24f1.json", "deck/c009-f70015f78f.json", "deck/c010-9928c2a540.json", "deck/c011-152ba560be.json", "deck/c012-8c956079c6.json", "deck/c013-a6ecf8e88e.json", "deck/c014-6d325cfd8f.json", "deck/c015-e84264ae2a.json", "deck/c016-d96f7d6e9a.json", "deck/c017-564bb7248f.json", "deck/c018-3492caa201.json", "deck/c019-f3402ee1eb.json", "deck/c020-52f729ed71.json", "deck/c021-d7631e1a9c.json", "deck/c022-4c0cf148c6.json", "deck/c023-57fbb3c419.json", "deck/c024-2586418fcf.json", "deck/c025-df79c73b8a.json", "deck/c026-d6466ae1a1.json", "deck/c027-3a5db99392.json", "deck/c028-1e4857cc4b.json", "deck/c029-23fb41d22e.json", "deck/c030-be533261df.json", "deck/c031-b5d40b53e3.json", "deck/c032-06daf70c6c.json", "deck/c033-6fa7107a83.json", "deck/c034-1203d8cd04.json", "deck/c035-dde5320bda.json", "deck/c036-087c432b55.json", "deck/c037-3efccabe71.json", "deck/c038-af9e940346.json", "deck/c039-803dbd549d.json", "deck/c040-8785b63fe3.json", "deck/c041-c940b38310.json", "deck/c042-cae08b9429.json", "deck/c043-cdabd47532.json", "deck/c044-a46401925a.json", "deck/c045-10b9952f63.json", "deck/c046-e57e86cb70.json", "deck/c047-3b67ac239a.json", "deck/c048-ec04e2cf0b.json", "deck/c049-87f4fbe3de.json", "deck/c050-bab9913bc0.json", "deck/c051-71a7c5ca7d.json", "deck/c052-4c9da418fc.json", "deck/c053-3a0180af41.json", "deck/c054-050acd4c6b.json", "deck/c055-03c4827ddd.json", "deck/c056-12ce007c5b.json", "deck/c057-f875aaeb3b.json", "deck/c058-54f9ed8703.json", "deck/c059-d295f52265.json", "deck/c060-ecb0479d6c.json", "deck/c061-368ec1fd45.json", "deck/c062-8a4d634bad.json", "deck/c063-35ecacc870.json", "deck/c064-4bbb590e55.json", "deck/p000-b19d741c7b.json", "deck/p001-7180d711f8.json", "deck/p002-7a32fce0f7.json", "deck/p003-e6894d335e.json", "deck/p004-b6a5f6b8f3.json", "deck/p005-1484961e04.json", "deck/p006-5b45f86a04.json", "deck/p007-5296aa0d95.json", "deck/p008-0f0d749ee4.json", "deck/p009-c0cdad625a.json", "deck/p010-476dd099fc.json", "deck/p011-143f674f72.json", "deck/p012-0462b8c278.json", "deck/p013-64260c4c2e.json", "deck/p014-68fb84fabd.json", "deck/p015-b395fa80c3.json", "deck/p016-dc20270bd6.json", "deck/p017-2b7fa264c5.json", "deck/p018-9a870a1b82.json", "deck/p019-7df2bbb58a.json", "deck/p020-d876709968.json", "deck/p021-64bfed68b6.json", "deck/p022-77551902ba.json", "deck/p023-1080f38d15.json", "deck/p024-deb2d0e826.json", "deck/p025-d1c6855ea9.json", "deck/p026-ddf34e8834.json", "deck/p027-a7b863924c.json", "deck/p028-c58df4ecdc.json", "deck/p029-e6afc7a22e.json", "deck/p030-0ce6e377a3.json", "deck/p031-a4a7e2d655.json", "deck/p032-a8d53a2b7e.json", "deck/p033-3beff408de.json", "deck/p034-264e7a7a4e.json", "deck/p035-4effd31803.json", "deck/p036-7d8dadae3f.json", "deck/p037-56cae01e8e.json", "deck/p038-82fc4df801.json"];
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
