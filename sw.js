// Crux Drills offline support (written by publish_site.py). Version: 46b2ce2b7160
const SHELL = "crux-shell-46b2ce2b7160";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2ebd0a8330.json", "deck/c001-c7f6cb04d9.json", "deck/c002-2c1d8b1c92.json", "deck/c003-ee9e53902d.json", "deck/c004-1c8dca0f29.json", "deck/c005-71e584e9b7.json", "deck/c006-91084b6e99.json", "deck/c007-8d48d31e1f.json", "deck/c008-1f8a4a0c7d.json", "deck/c009-0938d78856.json", "deck/c010-edb1f5c434.json", "deck/c011-2b84dad6c4.json", "deck/c012-5f5f432eb2.json", "deck/c013-82c9c6eb3f.json", "deck/c014-bf20ad669e.json", "deck/c015-8da27ed9c6.json", "deck/c016-ca7fb074aa.json", "deck/c017-332a766149.json", "deck/c018-e35f42db7f.json", "deck/c019-3dc7395056.json", "deck/c020-38db115824.json", "deck/c021-d57f48013a.json", "deck/c022-efe614e274.json", "deck/c023-68dc2d1aa8.json", "deck/c024-6cda83edf1.json", "deck/c025-e95dce4e79.json", "deck/c026-b92cdd93e3.json", "deck/c027-27126fb1c3.json", "deck/c028-1396c82e05.json", "deck/c029-0fb214cd49.json", "deck/c030-496df9a057.json", "deck/c031-e682631b3b.json", "deck/c032-c7d99d8153.json", "deck/c033-5d8637287d.json", "deck/c034-1a2f2302bc.json", "deck/c035-e31c4e046d.json", "deck/c036-d64126e36f.json", "deck/c037-d05f2919dc.json", "deck/c038-aa16d1c1ff.json", "deck/c039-97b42094bf.json", "deck/c040-8892203533.json", "deck/c041-455a66ce30.json", "deck/c042-71d1f7a29d.json", "deck/c043-54c7881453.json", "deck/c044-aefabf188c.json", "deck/c045-a41d587a86.json", "deck/c046-866afb1aa5.json", "deck/c047-26b18adf32.json", "deck/c048-1e1eca3655.json", "deck/c049-8855d33fbf.json", "deck/c050-67091e671c.json", "deck/c051-fd93a7e922.json", "deck/c052-021cc41786.json", "deck/c053-f213321736.json", "deck/c054-71d647c9b4.json", "deck/c055-1db075d5eb.json", "deck/p000-8cfbbaaddc.json", "deck/p001-c1fcb7224a.json", "deck/p002-e05c28b2e4.json", "deck/p003-49e6c21672.json", "deck/p004-2911e0441d.json", "deck/p005-12a23b1e8e.json", "deck/p006-32b00da92a.json", "deck/p007-246de88169.json", "deck/p008-a9f2ed9652.json", "deck/p009-6b38da52e8.json", "deck/p010-8945b2f6cd.json", "deck/p011-c60ab2b2e9.json", "deck/p012-344bed94d1.json", "deck/p013-33d92a58a5.json", "deck/p014-89ac66042d.json", "deck/p015-c66559930e.json", "deck/p016-007ed451e6.json", "deck/p017-ffb4e1475a.json", "deck/p018-c5026e6991.json", "deck/p019-33f4e7eace.json", "deck/p020-6b2bb09d75.json", "deck/p021-7c7e29c2a0.json", "deck/p022-de1bdff75f.json", "deck/p023-b70b885e70.json", "deck/p024-8c2b8b56e1.json", "deck/p025-b064c038f9.json", "deck/p026-45371e4d46.json", "deck/p027-ea278f7e41.json", "deck/p028-8ff57a6db9.json", "deck/p029-81f2c9c163.json", "deck/p030-e10a56f4ca.json"];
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
