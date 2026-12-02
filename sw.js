// Crux Drills offline support (written by publish_site.py). Version: 16bec232a276
const SHELL = "crux-shell-16bec232a276";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-57d5d20274.json", "deck/c001-323261ecbb.json", "deck/c002-6694e1a25f.json", "deck/c003-961450e31b.json", "deck/c004-3c1dadd7bc.json", "deck/c005-b751515c66.json", "deck/c006-b0b014bf68.json", "deck/c007-ed8687bed0.json", "deck/c008-128d305447.json", "deck/c009-ed58a49d8c.json", "deck/c010-7b745b4148.json", "deck/c011-d6f2d13a51.json", "deck/c012-e51b4ee0d0.json", "deck/c013-c310480f07.json", "deck/c014-981c310fbc.json", "deck/c015-10f2f7c118.json", "deck/c016-61e3641852.json", "deck/c017-5ed0b3e915.json", "deck/c018-7573762706.json", "deck/c019-b7be379135.json", "deck/c020-0c730f7f51.json", "deck/c021-ac2d4273cd.json", "deck/c022-8ce014d098.json", "deck/c023-99c4f1ffba.json", "deck/c024-ba5e4695d9.json", "deck/c025-a2dacd9d08.json", "deck/c026-a6c0d9678a.json", "deck/c027-dd2c197f8f.json", "deck/c028-15bfd6b8df.json", "deck/c029-d97f12863d.json", "deck/c030-515aa96e3b.json", "deck/c031-7a4020705a.json", "deck/c032-dfa8e65869.json", "deck/c033-a0a8b2fce1.json", "deck/c034-e4f9501164.json", "deck/c035-91c066d5fd.json", "deck/c036-bdf21101cd.json", "deck/c037-24f9eb79f7.json", "deck/c038-6990482f3a.json", "deck/c039-969b97ea06.json", "deck/c040-7bb412bb62.json", "deck/c041-434d53ec9f.json", "deck/c042-69e7d00816.json", "deck/c043-13bb0f7dca.json", "deck/p000-9b9786fa67.json", "deck/p001-8706a768f2.json", "deck/p002-8c4a734c4d.json", "deck/p003-840b3aaecd.json", "deck/p004-b31e7ac0db.json", "deck/p005-15fcd78b0f.json", "deck/p006-e497ecdc1a.json", "deck/p007-607e5aa9d3.json", "deck/p008-cf97f11e33.json", "deck/p009-1ca693f787.json", "deck/p010-df89741a38.json", "deck/p011-d2128ab3c5.json", "deck/p012-5998077727.json", "deck/p013-06311d530e.json", "deck/p014-dd507b86ba.json", "deck/p015-dd138a5b28.json", "deck/p016-ff19cce59b.json", "deck/p017-302ee29769.json", "deck/p018-220dcef730.json", "deck/p019-b3d6a7b8f9.json"];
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
