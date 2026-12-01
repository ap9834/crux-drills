// Crux Drills offline support (written by publish_site.py). Version: 5021822f301b
const SHELL = "crux-shell-5021822f301b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f95438be19.json", "deck/c001-d650ee1ec9.json", "deck/c002-ff33260292.json", "deck/c003-a6f69435b0.json", "deck/c004-ce07ae4de4.json", "deck/c005-b0f67c92a9.json", "deck/c006-fcfca749ed.json", "deck/c007-772eca7473.json", "deck/c008-0983b1975f.json", "deck/c009-5e0bab41d3.json", "deck/c010-5fb63429f0.json", "deck/c011-ef14550425.json", "deck/c012-38ec59f3b4.json", "deck/c013-1089a091b5.json", "deck/c014-dce18e899d.json", "deck/c015-36b801df29.json", "deck/c016-7d8f9f71d6.json", "deck/c017-e0f3d67438.json", "deck/c018-e747a8f4b9.json", "deck/c019-a4c35e6037.json", "deck/c020-abc770a5ad.json", "deck/c021-e8e36579a0.json", "deck/c022-2545f3cd87.json", "deck/c023-4780c7b095.json", "deck/c024-25663e676d.json", "deck/c025-0625cbb58e.json", "deck/c026-2ed1fa537e.json", "deck/c027-ecf5f1ca7b.json", "deck/c028-25b4cd5916.json", "deck/c029-af6f130e96.json", "deck/c030-527ffa78bd.json", "deck/c031-906357ec4b.json", "deck/c032-8398f282e9.json", "deck/c033-e9ef9ee7a2.json", "deck/c034-89189cbc61.json", "deck/c035-bb1a9d9f15.json", "deck/c036-1b2233c477.json", "deck/c037-cc496ec61f.json", "deck/c038-a175383107.json", "deck/p000-0a2e2ee76e.json", "deck/p001-d7ee59b1e9.json", "deck/p002-e8a77e3a9a.json", "deck/p003-8acfd16135.json", "deck/p004-f548e5d1f8.json", "deck/p005-20784ae647.json", "deck/p006-199d1dda99.json", "deck/p007-e5af1810e2.json", "deck/p008-8e619a1d2c.json", "deck/p009-984a585d39.json", "deck/p010-10c4deaf81.json", "deck/p011-375d5f7157.json", "deck/p012-8eee34ad58.json", "deck/p013-7a317f3e30.json", "deck/p014-3d0943ffa6.json"];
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
