// Crux Drills offline support (written by publish_site.py). Version: f7a18a02abd5
const SHELL = "crux-shell-f7a18a02abd5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-890bdd0c5a.json", "deck/c001-630029a7c6.json", "deck/c002-4a82934c1d.json", "deck/c003-91587f49fa.json", "deck/c004-eff2c73e7f.json", "deck/c005-e8c37491ec.json", "deck/c006-ad773dd0f7.json", "deck/c007-eb8c9f0188.json", "deck/c008-6c47a87380.json", "deck/c009-1c1d03242e.json", "deck/c010-512c38d4f2.json", "deck/c011-a77a14aa80.json", "deck/c012-845af26c32.json", "deck/c013-834d2bb2d7.json", "deck/c014-7009e20ee1.json", "deck/c015-13795a7364.json", "deck/c016-6875d47df4.json", "deck/c017-098425ba88.json", "deck/c018-942e3aafca.json", "deck/c019-458f5a2809.json", "deck/c020-373e77e1cd.json", "deck/c021-2e81acef9b.json", "deck/c022-d128ad3232.json", "deck/c023-3b3fd59b8b.json", "deck/c024-fc318af62a.json", "deck/c025-1669f041e3.json", "deck/c026-660450b00e.json", "deck/c027-ba4a3bdd75.json", "deck/c028-dbda834477.json", "deck/c029-8d6b95914e.json", "deck/c030-fe12e0d4db.json", "deck/c031-d7b4d58ece.json", "deck/c032-3c5d6b9794.json", "deck/c033-40d17bca28.json", "deck/c034-9166e9cfed.json", "deck/c035-8b8880ade1.json", "deck/c036-07521c5108.json", "deck/c037-2e680c1c7e.json", "deck/c038-c3c0bbde75.json", "deck/c039-b284107257.json", "deck/c040-66a4671e54.json", "deck/c041-d4ca477e2b.json", "deck/c042-c4d3f6b98b.json", "deck/c043-2c0310363d.json", "deck/p000-f52d3eb5eb.json", "deck/p001-6bcd43a5f4.json", "deck/p002-55a4145244.json", "deck/p003-a8b18aa5bf.json", "deck/p004-2e9d75b485.json", "deck/p005-ba2146d7dd.json", "deck/p006-9aca7a33a3.json", "deck/p007-e215378bba.json", "deck/p008-11eede9e7b.json", "deck/p009-ef56a9ae95.json", "deck/p010-e7c600975d.json", "deck/p011-032b8f5522.json", "deck/p012-94c806e770.json", "deck/p013-a45db74a0b.json", "deck/p014-9c4fa757eb.json", "deck/p015-6a9299c716.json", "deck/p016-481b1dbc1a.json", "deck/p017-4ef9112d79.json", "deck/p018-f0f9554043.json", "deck/p019-74eac28804.json"];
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
