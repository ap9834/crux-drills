// Crux Drills offline support (written by publish_site.py). Version: 4ed1ebd08f69
const SHELL = "crux-shell-4ed1ebd08f69";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ddaf81a4be.json", "deck/c001-259fb3277f.json", "deck/c002-722b0ce63a.json", "deck/c003-aed4616561.json", "deck/c004-62526e7d28.json", "deck/c005-093cdce41e.json", "deck/c006-fc5b10f7b5.json", "deck/c007-c1a4dc50fd.json", "deck/c008-24116d3fd9.json", "deck/c009-e25af70a50.json", "deck/c010-4b93c7de0b.json", "deck/c011-29bac8a278.json", "deck/c012-6d9073f648.json", "deck/c013-bb9052b195.json", "deck/c014-d5dcfc1f17.json", "deck/c015-12c30da77a.json", "deck/c016-0a6b5e914d.json", "deck/c017-94a15e4c80.json", "deck/c018-c5991fb157.json", "deck/c019-7e90f0ef87.json", "deck/c020-69529b033c.json", "deck/c021-90c9319b1c.json", "deck/c022-44b27b6124.json", "deck/c023-271acd0f39.json", "deck/c024-945d96d216.json", "deck/c025-4e0113d208.json", "deck/c026-f8b478a929.json", "deck/c027-54b7304fc0.json", "deck/c028-998c1bbc7d.json", "deck/c029-da54cf4c12.json", "deck/c030-f8a6fe0369.json", "deck/c031-903a3ebe5d.json", "deck/c032-31b8a6fd69.json", "deck/c033-7ebca641e4.json", "deck/c034-19132c4604.json", "deck/c035-54e4ba707e.json", "deck/c036-efaf8c6a18.json", "deck/c037-a5e250338d.json", "deck/c038-4d7a0811de.json", "deck/c039-f2d389d224.json", "deck/c040-1fb4bef02e.json", "deck/c041-be348ded03.json", "deck/c042-7b791efa52.json", "deck/p000-c5de3c21ab.json", "deck/p001-3e84b60da2.json", "deck/p002-979ef4b2a9.json", "deck/p003-552c98b38f.json", "deck/p004-0ea4e9f4ed.json", "deck/p005-ba2146d7dd.json", "deck/p006-25e110aa92.json", "deck/p007-b3625c974b.json", "deck/p008-7728ed64e8.json", "deck/p009-bd12268daa.json", "deck/p010-a1cad27716.json", "deck/p011-c9400b4124.json", "deck/p012-028593753b.json", "deck/p013-261611fda9.json", "deck/p014-a9e17e6456.json", "deck/p015-0c451da2b4.json", "deck/p016-6dec930431.json", "deck/p017-d654d35d55.json", "deck/p018-fbdc6c6ff7.json"];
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
