// Crux Drills offline support (written by publish_site.py). Version: 36ddf4d882d2
const SHELL = "crux-shell-36ddf4d882d2";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5e00c83718.json", "deck/c001-b0aef111b6.json", "deck/c002-9f8ea6a15e.json", "deck/c003-6f6d2bae98.json", "deck/c004-43595e34bf.json", "deck/c005-64e18dca6b.json", "deck/c006-5c0dce65a0.json", "deck/c007-3056a6f850.json", "deck/c008-63150ddf0c.json", "deck/c009-d01117ca90.json", "deck/c010-c00390b15e.json", "deck/c011-751bedf38e.json", "deck/c012-634d3c0bca.json", "deck/c013-8c6c2fa1e2.json", "deck/c014-82c8aad470.json", "deck/c015-6091577ff8.json", "deck/c016-d01833d518.json", "deck/c017-8719b558a7.json", "deck/c018-52e2bb0839.json", "deck/c019-2a63c8cf34.json", "deck/c020-253a0448f2.json", "deck/c021-5052e26461.json", "deck/c022-f8fc82d46e.json", "deck/c023-97ee3cc9b4.json", "deck/c024-701fa971c6.json", "deck/c025-0fb8e0073a.json", "deck/c026-8e7513d28b.json", "deck/c027-01ac151f7c.json", "deck/c028-3e4a249a18.json", "deck/c029-71ff55cbdf.json", "deck/c030-c0bcaba36c.json", "deck/c031-8e9893491a.json", "deck/c032-07ca9d920d.json", "deck/c033-6dafc06a7c.json", "deck/c034-f21ae95a18.json", "deck/c035-2f286a04a8.json", "deck/c036-1bdab31f71.json", "deck/c037-d598943ec7.json", "deck/c038-5a29ba1a2a.json", "deck/c039-a50e86c772.json", "deck/c040-3549f38bbb.json", "deck/c041-47f03c2b75.json", "deck/c042-647ffcc457.json", "deck/c043-3f3ad973eb.json", "deck/p000-b5936d91e3.json", "deck/p001-b60708248c.json", "deck/p002-cfa3165738.json", "deck/p003-13dc86bb45.json", "deck/p004-0114e2a99b.json", "deck/p005-7f1281f6ed.json", "deck/p006-502442d9bf.json", "deck/p007-d27da61ece.json", "deck/p008-ad25c25559.json", "deck/p009-41e353e6b8.json", "deck/p010-4f38a89fca.json", "deck/p011-015a9f48fd.json", "deck/p012-55c3673883.json", "deck/p013-46e0b3b236.json", "deck/p014-917b36beb4.json", "deck/p015-dd138a5b28.json", "deck/p016-5d2b9a0c2a.json", "deck/p017-6107d52d7b.json", "deck/p018-683897e551.json", "deck/p019-4d6fc51742.json"];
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
