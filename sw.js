// Crux Drills offline support (written by publish_site.py). Version: f75e1841199d
const SHELL = "crux-shell-f75e1841199d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-111888f081.json", "deck/c001-26cc2eca28.json", "deck/c002-b5e6e73d17.json", "deck/c003-b8c9089840.json", "deck/c004-354dbe2328.json", "deck/c005-98b681a54a.json", "deck/c006-915b41887d.json", "deck/c007-bee3a38cac.json", "deck/c008-52b8181c83.json", "deck/c009-18c3893ddc.json", "deck/c010-645ac65765.json", "deck/c011-3d48419f0d.json", "deck/c012-dfd7b16e44.json", "deck/c013-428b008acd.json", "deck/c014-b42387400b.json", "deck/c015-d56b5ec66a.json", "deck/c016-4cf1fe3013.json", "deck/c017-fb5b303728.json", "deck/c018-2e40913b09.json", "deck/c019-81e1126752.json", "deck/c020-627532d85b.json", "deck/c021-c3071c4754.json", "deck/c022-c9bd050451.json", "deck/c023-1ab3a4f7ba.json", "deck/c024-86ef67f66d.json", "deck/c025-e5e0a76ed0.json", "deck/c026-9baf193a3c.json", "deck/c027-01d3a0ddf7.json", "deck/c028-ccf29576f7.json", "deck/c029-05f4b0a8f8.json", "deck/c030-2221b89fad.json", "deck/c031-98d1757a20.json", "deck/c032-895a83ebcd.json", "deck/c033-028ffb5e12.json", "deck/c034-e90b379bc1.json", "deck/c035-5cfaea2d3f.json", "deck/c036-d8aee1dc70.json", "deck/c037-00cacd15de.json", "deck/c038-6378df9e5f.json", "deck/c039-ad53359fb9.json", "deck/c040-485da4fd2f.json", "deck/c041-982a8072c3.json", "deck/p000-e0c69429e6.json", "deck/p001-67094ff5c6.json", "deck/p002-8963b60ed7.json", "deck/p003-35ebce9149.json", "deck/p004-416f80a083.json", "deck/p005-a14838c8fc.json", "deck/p006-4deb155116.json", "deck/p007-1acd869914.json", "deck/p008-39a365f289.json", "deck/p009-0179f42885.json", "deck/p010-da660b820b.json", "deck/p011-f7ddfb2da5.json", "deck/p012-3d109249b2.json", "deck/p013-781fc96404.json", "deck/p014-63ecf5a7ae.json", "deck/p015-30060ed6d4.json", "deck/p016-1c082fa394.json", "deck/p017-b090a5cf4b.json"];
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
