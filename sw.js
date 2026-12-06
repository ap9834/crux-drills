// Crux Drills offline support (written by publish_site.py). Version: e38c3d4c4e25
const SHELL = "crux-shell-e38c3d4c4e25";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f5439e4a93.json", "deck/c001-463e9fb85f.json", "deck/c002-470e3f6897.json", "deck/c003-20cf993752.json", "deck/c004-8e77cce4a6.json", "deck/c005-301012af51.json", "deck/c006-13d5ebe4b5.json", "deck/c007-808fbc05d7.json", "deck/c008-8c3bad5f8d.json", "deck/c009-5494e5267f.json", "deck/c010-66c674ae99.json", "deck/c011-34ae0a6159.json", "deck/c012-15c27ac9f3.json", "deck/c013-228371b1bb.json", "deck/c014-b5c63cb908.json", "deck/c015-95bff71f95.json", "deck/c016-f20ff4c987.json", "deck/c017-0e0bd0338b.json", "deck/c018-e4ee62ee8a.json", "deck/c019-de5e3b5628.json", "deck/c020-b066165928.json", "deck/c021-aa0369de1f.json", "deck/c022-054d6c25d5.json", "deck/c023-2d99a37ea9.json", "deck/c024-95aa1ceeb5.json", "deck/c025-d231444d1b.json", "deck/c026-0f0f42c804.json", "deck/c027-465f9880c7.json", "deck/c028-1e7ffc8465.json", "deck/c029-68b9dc468b.json", "deck/c030-5070bc9dfe.json", "deck/c031-7ec7ad517e.json", "deck/c032-9353f639fd.json", "deck/c033-463966060c.json", "deck/c034-5f8bf7c805.json", "deck/c035-399c6f6ed0.json", "deck/c036-95c610463b.json", "deck/c037-68b9350752.json", "deck/c038-95c9600e9e.json", "deck/c039-b623f79644.json", "deck/c040-9d1d301d7c.json", "deck/c041-fc110d4708.json", "deck/c042-aa364491e4.json", "deck/c043-90476a64b9.json", "deck/c044-a98603f32c.json", "deck/c045-62553af94c.json", "deck/c046-08a2088406.json", "deck/c047-9a887098e4.json", "deck/c048-769b1553bb.json", "deck/c049-8bb3b25562.json", "deck/c050-14830a0bae.json", "deck/c051-361e212a81.json", "deck/c052-99c1ec82d6.json", "deck/c053-bab5ae971f.json", "deck/c054-44134152bf.json", "deck/c055-9ebefa87de.json", "deck/c056-b7f8f63ab4.json", "deck/c057-b2690c3a4f.json", "deck/c058-7f77e6bae4.json", "deck/c059-5dd6a56f97.json", "deck/c060-55964a59d6.json", "deck/c061-87620875bd.json", "deck/c062-edf5a8baf4.json", "deck/p000-aa5ebb9a02.json", "deck/p001-8e819a7446.json", "deck/p002-7941acf936.json", "deck/p003-8324cdc1ab.json", "deck/p004-453ad5b16b.json", "deck/p005-4427e9a4dc.json", "deck/p006-ea92ebe2db.json", "deck/p007-8bc9c98fee.json", "deck/p008-19d19fcb31.json", "deck/p009-b6c3ec13b0.json", "deck/p010-d20f7d4143.json", "deck/p011-bef6ffab6a.json", "deck/p012-670c6c6c5a.json", "deck/p013-145ea2c26d.json", "deck/p014-e00b9d957d.json", "deck/p015-795926c145.json", "deck/p016-fab749dcef.json", "deck/p017-69b66c06a3.json", "deck/p018-3886df7ba3.json", "deck/p019-283b26ed49.json", "deck/p020-49bd819dad.json", "deck/p021-dd69edd190.json", "deck/p022-f8120f8f1c.json", "deck/p023-f393d70067.json", "deck/p024-abd3005a93.json", "deck/p025-5f712026a5.json", "deck/p026-5f89cc993f.json", "deck/p027-819c2d89f4.json", "deck/p028-6d85dcb96b.json", "deck/p029-fcd46f63ec.json", "deck/p030-5a98f1287a.json", "deck/p031-ec78cdb0a6.json", "deck/p032-6cf6b27bbd.json", "deck/p033-59e3995b52.json", "deck/p034-43e8784b4c.json", "deck/p035-c72538a2eb.json", "deck/p036-f09e7b7376.json"];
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
