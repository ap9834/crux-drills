// Crux Drills offline support (written by publish_site.py). Version: e0ce29545c32
const SHELL = "crux-shell-e0ce29545c32";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5ed68bc067.json", "deck/c001-66b5c78f01.json", "deck/c002-be42adcc6a.json", "deck/c003-60f73840e5.json", "deck/c004-7c0528fe24.json", "deck/c005-44c7e401b9.json", "deck/c006-e75ec8f0a5.json", "deck/c007-64dc9f113d.json", "deck/c008-85f4e2b7a2.json", "deck/c009-9321fe1e47.json", "deck/c010-b325624e92.json", "deck/c011-2467435227.json", "deck/c012-4db1b357da.json", "deck/c013-65933c1a31.json", "deck/c014-534d502b5c.json", "deck/c015-6ee84b04f1.json", "deck/c016-a5b33cf6ef.json", "deck/c017-80bc7b5b30.json", "deck/c018-de4c70bb47.json", "deck/c019-7fd342ef68.json", "deck/c020-f720701f63.json", "deck/c021-a63b803b06.json", "deck/c022-f642533445.json", "deck/c023-6fe8aebf67.json", "deck/c024-c018b1a11d.json", "deck/c025-ede30ac788.json", "deck/c026-d5ae5e96a5.json", "deck/c027-b74ccad4b9.json", "deck/c028-ff104aa869.json", "deck/c029-645c8965ae.json", "deck/c030-9c21089118.json", "deck/c031-479ff13a3e.json", "deck/c032-b93ce685dc.json", "deck/c033-2b59f649be.json", "deck/c034-e555a8ca7a.json"];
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
  const cacheName = rel.startsWith("engine/") ? ENGINE_CACHE : rel.startsWith("deck/c") ? DECK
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
