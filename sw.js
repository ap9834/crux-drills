// Crux Drills offline support (written by publish_site.py). Version: 3ccd06dfe37e
const SHELL = "crux-shell-3ccd06dfe37e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-3e8e9248e7.json", "deck/c001-934b874a87.json", "deck/c002-4df9e85bec.json", "deck/c003-7fec18e6d3.json", "deck/c004-ff40b92129.json", "deck/c005-dd48347605.json", "deck/c006-ff8e9665c2.json", "deck/c007-64920bdede.json", "deck/c008-686c700541.json", "deck/c009-91d26e4d80.json", "deck/c010-5a2d7a90c7.json", "deck/c011-da2910463d.json", "deck/c012-ce4f6b7272.json", "deck/c013-e97feaadcb.json", "deck/c014-1dbd84c8de.json", "deck/c015-67a894fecf.json", "deck/c016-7ca78925a6.json", "deck/c017-7394e10b11.json", "deck/c018-2a08b56f8e.json", "deck/c019-6f2574bdfe.json", "deck/c020-d8c8a29ded.json", "deck/c021-855f5220a3.json", "deck/c022-c8bbd19019.json", "deck/c023-db8404fb83.json", "deck/c024-94b2844955.json", "deck/c025-b36c1e3316.json", "deck/c026-6d32fe9eb5.json", "deck/c027-67b028a10b.json", "deck/c028-687ce7dc6e.json", "deck/c029-777f3add36.json", "deck/c030-db5928907e.json", "deck/c031-5e26fd0285.json", "deck/c032-3fd2e27691.json", "deck/c033-c3078f95ea.json", "deck/c034-a9a6e4dfda.json", "deck/c035-7925fa1eed.json", "deck/c036-39eb09460e.json", "deck/c037-56d3caeff4.json", "deck/p000-8a50f8cffd.json", "deck/p001-6fba4c9712.json", "deck/p002-b9e011455c.json", "deck/p003-678b169559.json", "deck/p004-ee72778b9e.json", "deck/p005-f3f57cf9f1.json", "deck/p006-13f00330a0.json", "deck/p007-4844f546ac.json", "deck/p008-91d9c2319e.json", "deck/p009-c5864fdcf3.json", "deck/p010-fb5582d64e.json", "deck/p011-aab720d0c6.json", "deck/p012-1adba2e674.json", "deck/p013-3a5a6459fd.json", "deck/p014-9ab614c851.json"];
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
