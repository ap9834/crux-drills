// Crux Drills offline support (written by publish_site.py). Version: 0cbcf3a0fa9f
const SHELL = "crux-shell-0cbcf3a0fa9f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-21c41d067b.json", "deck/c001-0b37c16cc2.json", "deck/c002-507234687c.json", "deck/c003-7f591a79c9.json", "deck/c004-12c8001954.json", "deck/c005-eb6fef9ae9.json", "deck/c006-75615a748d.json", "deck/c007-635fb24e74.json", "deck/c008-61b7017c3b.json", "deck/c009-22a9d46aad.json", "deck/c010-588fd17fb9.json", "deck/c011-1ebcca8c7a.json", "deck/c012-afc461e57b.json", "deck/c013-3be1ab10a7.json", "deck/c014-9028c3247f.json", "deck/c015-97a3724d5d.json", "deck/c016-c58f5d8de4.json", "deck/c017-b145369019.json", "deck/c018-59805a644d.json", "deck/c019-80240fdcf0.json", "deck/c020-e1a7219879.json", "deck/c021-a5644c323c.json", "deck/c022-f0f99b8e84.json", "deck/c023-f6ea080954.json", "deck/c024-364bdb63a4.json", "deck/c025-c0a7c0d01a.json", "deck/c026-14c6da804f.json", "deck/c027-c4182b7968.json", "deck/c028-fe69a8c7ae.json", "deck/c029-cc02cc0ecf.json", "deck/c030-eef2722589.json", "deck/c031-8627141b79.json", "deck/c032-b64c743ae4.json", "deck/c033-2632cca190.json", "deck/c034-ad1c374e75.json", "deck/c035-cfe12d1886.json", "deck/c036-6a3e5d5444.json", "deck/c037-c815ced5d3.json", "deck/p000-f1db8eb1ca.json", "deck/p001-80a0328ab3.json", "deck/p002-9ac4dc4c8b.json", "deck/p003-d1eda5f9d0.json", "deck/p004-ec76f1874a.json", "deck/p005-a2616602b8.json", "deck/p006-c6e54a941f.json", "deck/p007-00fbd0cdee.json", "deck/p008-a7d25720b0.json", "deck/p009-8794337276.json", "deck/p010-76eef43a00.json", "deck/p011-4492c86a7d.json", "deck/p012-a046ea5219.json", "deck/p013-2295b78d09.json"];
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
