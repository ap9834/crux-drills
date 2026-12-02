// Crux Drills offline support (written by publish_site.py). Version: 2c8602af4b2d
const SHELL = "crux-shell-2c8602af4b2d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0434257862.json", "deck/c001-c0c807110b.json", "deck/c002-ee71738a3c.json", "deck/c003-eafef57f7b.json", "deck/c004-d7faaf2f57.json", "deck/c005-53644f2514.json", "deck/c006-e933bac66a.json", "deck/c007-5cb4015648.json", "deck/c008-bf94b98262.json", "deck/c009-479dd2bf2d.json", "deck/c010-7125f196d1.json", "deck/c011-dd8a1e8c6f.json", "deck/c012-143114fa9b.json", "deck/c013-512fedaba1.json", "deck/c014-edb3cd2cb8.json", "deck/c015-651205ed96.json", "deck/c016-49a288eb2b.json", "deck/c017-512cd2b0ed.json", "deck/c018-5b44168df3.json", "deck/c019-b633119719.json", "deck/c020-15d2b277cf.json", "deck/c021-810ab9db01.json", "deck/c022-9f87d3186e.json", "deck/c023-350ce4377f.json", "deck/c024-f04d4bd6b5.json", "deck/c025-2147af8fe8.json", "deck/c026-3326062d40.json", "deck/c027-2e5de58499.json", "deck/c028-263a8cca7c.json", "deck/c029-5dd8fdd7db.json", "deck/c030-45a1f6d907.json", "deck/c031-0eafb8a65a.json", "deck/c032-77540f2b07.json", "deck/c033-080a07ab30.json", "deck/c034-84ad72d56c.json", "deck/c035-775fbaf764.json", "deck/c036-e0390c0bb8.json", "deck/c037-a7fa559d46.json", "deck/c038-1bc9d68731.json", "deck/c039-acd9ff267f.json", "deck/c040-8be751bdb8.json", "deck/c041-6952105a81.json", "deck/c042-e8dd07f623.json", "deck/c043-fef8c8ad9d.json", "deck/p000-b5936d91e3.json", "deck/p001-1dc1c44673.json", "deck/p002-eedfa70851.json", "deck/p003-336885694c.json", "deck/p004-9a537a279e.json", "deck/p005-9a264270ff.json", "deck/p006-c659aac248.json", "deck/p007-7b6270632c.json", "deck/p008-1331d9a350.json", "deck/p009-b59e0c51dd.json", "deck/p010-d8abee283f.json", "deck/p011-0a341b1ca9.json", "deck/p012-449bc46909.json", "deck/p013-8a67280660.json", "deck/p014-9e685c9a31.json", "deck/p015-64ce06f117.json", "deck/p016-61262e2def.json", "deck/p017-8b8aeb1834.json", "deck/p018-5f556d752b.json", "deck/p019-6edd2df260.json"];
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
