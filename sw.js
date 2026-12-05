// Crux Drills offline support (written by publish_site.py). Version: 61c2a196ae11
const SHELL = "crux-shell-61c2a196ae11";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7a423d30b4.json", "deck/c001-a685048528.json", "deck/c002-79c114bd4d.json", "deck/c003-f5417bcfa5.json", "deck/c004-61bce43a9d.json", "deck/c005-1455d95f11.json", "deck/c006-bed42af004.json", "deck/c007-fceca98a29.json", "deck/c008-be6f0ccc7b.json", "deck/c009-37c34e9f2e.json", "deck/c010-9001f8bd49.json", "deck/c011-ac77448638.json", "deck/c012-95bbb3b721.json", "deck/c013-502a3c1898.json", "deck/c014-845d52ddc8.json", "deck/c015-4bb8aaeec7.json", "deck/c016-146e063fc1.json", "deck/c017-481a5e9162.json", "deck/c018-4eff1cfb46.json", "deck/c019-f9898baa5b.json", "deck/c020-71e55221a3.json", "deck/c021-69ea6e7aba.json", "deck/c022-6b021511a9.json", "deck/c023-587fbb2bb5.json", "deck/c024-882883d5e9.json", "deck/c025-b6728e22d5.json", "deck/c026-9bf7e386b8.json", "deck/c027-3624f79b8c.json", "deck/c028-c7ce2fa4b8.json", "deck/c029-501f7dd3f1.json", "deck/c030-79e3ff5e97.json", "deck/c031-69b1aa5df5.json", "deck/c032-3d1a8358f4.json", "deck/c033-be15e83068.json", "deck/c034-61e0bfbe25.json", "deck/c035-87b6b7230a.json", "deck/c036-12359c313a.json", "deck/c037-d174402bbe.json", "deck/c038-a06b8ea619.json", "deck/c039-2e70337466.json", "deck/c040-cc7984dc2a.json", "deck/c041-d110e8e1b7.json", "deck/c042-51a97ca3d2.json", "deck/c043-9d81883bff.json", "deck/c044-0b37d76f0f.json", "deck/c045-6c4cf08919.json", "deck/c046-09641d17e5.json", "deck/c047-60b2411b33.json", "deck/c048-5e1daa19f7.json", "deck/c049-63a4369292.json", "deck/c050-813b9dad88.json", "deck/c051-cbb42b95b8.json", "deck/c052-5301e5999a.json", "deck/c053-fa0aafdb0a.json", "deck/c054-2c401db0a0.json", "deck/c055-e33066dca3.json", "deck/c056-7c125396de.json", "deck/p000-819f9513ef.json", "deck/p001-2df9cdb8d4.json", "deck/p002-50682e07e5.json", "deck/p003-81e53f330a.json", "deck/p004-11d6651035.json", "deck/p005-17403ccec1.json", "deck/p006-a6ca6fde1f.json", "deck/p007-f496a47e4d.json", "deck/p008-44b6b986d0.json", "deck/p009-dce9965f43.json", "deck/p010-7accb88ba2.json", "deck/p011-6163b970cc.json", "deck/p012-337fdf3200.json", "deck/p013-d61e5685ab.json", "deck/p014-71939f742b.json", "deck/p015-1b423607b9.json", "deck/p016-2086434e55.json", "deck/p017-67d0114bc2.json", "deck/p018-8b09c7bab7.json", "deck/p019-187883ebae.json", "deck/p020-b2ef55afb6.json", "deck/p021-e97ea67eb4.json", "deck/p022-b176eddfec.json", "deck/p023-c250cdf5ef.json", "deck/p024-cec84dbce0.json", "deck/p025-6a9b4887b3.json", "deck/p026-8e27d0e939.json", "deck/p027-548e31a580.json", "deck/p028-dad4ad2e21.json", "deck/p029-4b078252cd.json", "deck/p030-a86e0d3778.json", "deck/p031-7bc6eeceb1.json"];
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
