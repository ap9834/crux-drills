// Crux Drills offline support (written by publish_site.py). Version: 9b25798c5585
const SHELL = "crux-shell-9b25798c5585";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-67a533fb64.json", "deck/c001-3a4ea26a85.json", "deck/c002-6925d349d6.json", "deck/c003-57e8566495.json", "deck/c004-fc21c6ae5c.json", "deck/c005-fe030caa78.json", "deck/c006-6ab1a5482f.json", "deck/c007-45f91d61ae.json", "deck/c008-fa0a993f4e.json", "deck/c009-2bc84753be.json", "deck/c010-49b7d0c788.json", "deck/c011-e7687ac043.json", "deck/c012-2d239de61e.json", "deck/c013-28d69aa75c.json", "deck/c014-b184928884.json", "deck/c015-5129427af9.json", "deck/c016-ba31599a43.json", "deck/c017-58453fab06.json", "deck/c018-4d980f82f7.json", "deck/c019-54ee1f73c0.json", "deck/c020-af99f8f92c.json", "deck/c021-c0a19f6a7f.json", "deck/c022-322bb07112.json", "deck/c023-d8ee1848f2.json", "deck/c024-b13d3c4810.json", "deck/c025-1f4846f8e6.json", "deck/c026-e0e2787320.json", "deck/c027-80e04d4231.json", "deck/c028-94fb47f383.json", "deck/c029-e5271a64f1.json", "deck/c030-88ddf178df.json", "deck/c031-356e0d9460.json", "deck/c032-089ed53922.json", "deck/c033-cad0600e16.json", "deck/c034-c0be612e3d.json", "deck/c035-eae1d4bb0d.json", "deck/c036-519b1f4639.json", "deck/c037-3698c95b97.json", "deck/c038-f574375cad.json", "deck/c039-36225b9b19.json", "deck/c040-54d353c8a0.json", "deck/c041-3b09b59969.json", "deck/c042-7063f7a091.json", "deck/p000-9ae56d3069.json", "deck/p001-6c07621e92.json", "deck/p002-6e01558b60.json", "deck/p003-93a991f20c.json", "deck/p004-496ae0713b.json", "deck/p005-ba2146d7dd.json", "deck/p006-ce9ff8aee8.json", "deck/p007-2c91dc9896.json", "deck/p008-a609e1d4e5.json", "deck/p009-4e7c892bf9.json", "deck/p010-f34c7fd2d7.json", "deck/p011-8bfe28f18a.json", "deck/p012-b1df3ac941.json", "deck/p013-a49a570150.json", "deck/p014-2c20213eb2.json", "deck/p015-3d310c104d.json", "deck/p016-3ebcdc46eb.json", "deck/p017-fc3063a1f6.json", "deck/p018-cb7dccbf52.json"];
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
