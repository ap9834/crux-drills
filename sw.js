// Crux Drills offline support (written by publish_site.py). Version: 724e11a5136c
const SHELL = "crux-shell-724e11a5136c";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-78250bd3e6.json", "deck/c001-28be8cd708.json", "deck/c002-a7e06534a6.json", "deck/c003-7b40397e0d.json", "deck/c004-a3b911228c.json", "deck/c005-e52916a5a1.json", "deck/c006-cb32eb4c75.json", "deck/c007-a760bf7144.json", "deck/c008-a23f177885.json", "deck/c009-d8ea9930e3.json", "deck/c010-bdeecbe812.json", "deck/c011-dbcc6bbe0e.json", "deck/c012-12a0bab7d4.json", "deck/c013-c2a2c66de9.json", "deck/c014-53d4d7a411.json", "deck/c015-2f6b4d4d75.json", "deck/c016-c0fb707d39.json", "deck/c017-2f6432d48c.json", "deck/c018-0a5863cbdd.json", "deck/c019-6ca1d7f2d7.json", "deck/c020-89940a6012.json", "deck/c021-866b9e7267.json", "deck/c022-f71fd1a151.json", "deck/c023-6c929edc34.json", "deck/c024-28a548eb8f.json", "deck/c025-aa4efa004a.json", "deck/c026-7bc49530b1.json", "deck/c027-40d640b566.json", "deck/c028-6218de437e.json", "deck/c029-4ed8eb9eb3.json", "deck/c030-80bf60a740.json", "deck/c031-38a522982e.json", "deck/c032-465d8979e5.json", "deck/c033-cad65bf01c.json", "deck/c034-bc8ca8c1c9.json", "deck/c035-da15c8d030.json", "deck/c036-a638c7d7a6.json", "deck/c037-355f0be4e9.json", "deck/c038-f9b4db0b2d.json", "deck/p000-e98e7f60de.json", "deck/p001-00e7d309bd.json", "deck/p002-990a83d309.json", "deck/p003-674df01579.json", "deck/p004-fe544ee8f4.json", "deck/p005-3d7583f8ad.json", "deck/p006-fdec31587f.json", "deck/p007-b06e37db37.json", "deck/p008-075a6244ce.json", "deck/p009-1ed9be6a49.json", "deck/p010-7662230309.json", "deck/p011-2090cee55c.json", "deck/p012-5ba62191b9.json", "deck/p013-8f291e89c5.json", "deck/p014-fa606427ec.json", "deck/p015-a44c700a5a.json"];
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
