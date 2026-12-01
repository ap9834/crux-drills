// Crux Drills offline support (written by publish_site.py). Version: 416f61b9aee9
const SHELL = "crux-shell-416f61b9aee9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-abfc7a0be2.json", "deck/c001-af38cf2c89.json", "deck/c002-6868e2cf8c.json", "deck/c003-161eec142b.json", "deck/c004-09f60412fd.json", "deck/c005-5352758259.json", "deck/c006-f1221d2040.json", "deck/c007-ae52b43864.json", "deck/c008-a07e4b42db.json", "deck/c009-18162c0c4f.json", "deck/c010-4908cab4db.json", "deck/c011-ee55ac8f5c.json", "deck/c012-77881bc3f0.json", "deck/c013-609d3bdacd.json", "deck/c014-519f74f13b.json", "deck/c015-38f1d5fafa.json", "deck/c016-e05f5a61bf.json", "deck/c017-7ed142bf4e.json", "deck/c018-ebea851856.json", "deck/c019-daaea648f7.json", "deck/c020-b0ddf7291a.json", "deck/c021-e1c5f2416f.json", "deck/c022-e5c53174b4.json", "deck/c023-10849cf74a.json", "deck/c024-e480a74759.json", "deck/c025-1fdf656b0c.json", "deck/c026-eebaba50c1.json", "deck/c027-9c73340627.json", "deck/c028-28bd6ed512.json", "deck/c029-a3b474bb4b.json", "deck/c030-17eb3125de.json", "deck/c031-fa789cf74b.json", "deck/c032-7e1ec242a5.json", "deck/c033-6a72a671ed.json", "deck/c034-7842ce806b.json", "deck/c035-925e1f943f.json", "deck/c036-dafb84e66d.json", "deck/p000-9166b93356.json", "deck/p001-73d99c81d0.json", "deck/p002-c264273978.json", "deck/p003-5df91b2c89.json", "deck/p004-2dff5102f7.json", "deck/p005-f6512008b6.json", "deck/p006-0485543ad2.json", "deck/p007-0a08e67173.json", "deck/p008-e4c8fe34a4.json", "deck/p009-054acc131c.json", "deck/p010-53a47c8b8d.json", "deck/p011-268e5104f4.json", "deck/p012-65fd1a0f3c.json", "deck/p013-2caaa6d72a.json"];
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
