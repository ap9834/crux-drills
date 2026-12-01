// Crux Drills offline support (written by publish_site.py). Version: a18e43aaa8cc
const SHELL = "crux-shell-a18e43aaa8cc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7ec66631ea.json", "deck/c001-6f7efaa51c.json", "deck/c002-81154ecf1e.json", "deck/c003-84ed71b1d3.json", "deck/c004-4b708b49d8.json", "deck/c005-9f7220eda0.json", "deck/c006-f51dbdca25.json", "deck/c007-29c261192b.json", "deck/c008-87cf1c103e.json", "deck/c009-11bdec00f3.json", "deck/c010-948bb2d767.json", "deck/c011-4d2f7a9d96.json", "deck/c012-ec80ba3d6b.json", "deck/c013-a3013d75d5.json", "deck/c014-2ea4a2c514.json", "deck/c015-9ac869cc22.json", "deck/c016-973db40be7.json", "deck/c017-d8ae87b4ac.json", "deck/c018-e260cd051a.json", "deck/c019-957de7809c.json", "deck/c020-af41116a3f.json", "deck/c021-2ef567629c.json", "deck/c022-615c977822.json", "deck/c023-9393ba5a1b.json", "deck/c024-560875201e.json", "deck/c025-6ab8b051d0.json", "deck/c026-3474625189.json", "deck/c027-922d2a2442.json", "deck/c028-24a1147f95.json", "deck/c029-945c7e8a24.json", "deck/c030-924dd885f8.json", "deck/c031-60146c148c.json", "deck/c032-4294c62ff0.json", "deck/c033-ef840aa864.json", "deck/c034-8fe0def9ca.json", "deck/c035-547d39aeea.json", "deck/c036-188c81b8ff.json", "deck/c037-2c1ecf4ff2.json", "deck/c038-faebd49caa.json", "deck/p000-92a4270e78.json", "deck/p001-16aee6242a.json", "deck/p002-62395ed694.json", "deck/p003-6658dc3f91.json", "deck/p004-13aa37fd99.json", "deck/p005-445531d532.json", "deck/p006-09689d243d.json", "deck/p007-6899b64c5d.json", "deck/p008-f93703415c.json", "deck/p009-7cd143977a.json", "deck/p010-7662230309.json", "deck/p011-c301976725.json", "deck/p012-faaa2ce338.json", "deck/p013-187574aa04.json", "deck/p014-628d88669f.json"];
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
