// Crux Drills offline support (written by publish_site.py). Version: f1335a0d2017
const SHELL = "crux-shell-f1335a0d2017";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-773b09f1a7.json", "deck/c001-dc6cc31b13.json", "deck/c002-4064731479.json", "deck/c003-4e18f163d5.json", "deck/c004-0f3ad8708f.json", "deck/c005-1723f45fd1.json", "deck/c006-fec09f6444.json", "deck/c007-a54ec11c4c.json", "deck/c008-552b8113cb.json", "deck/c009-dd302e3079.json", "deck/c010-e96b5aae34.json", "deck/c011-3399d8b934.json", "deck/c012-70595018ae.json", "deck/c013-c74dff7cd3.json", "deck/c014-8bd6fd7bff.json", "deck/c015-d114ca625e.json", "deck/c016-534cca9998.json", "deck/c017-5dcc29e6dc.json", "deck/c018-31f276d38f.json", "deck/c019-9f06e724b6.json", "deck/c020-fd791dafc1.json", "deck/c021-72e035a4b0.json", "deck/c022-88461b8c9d.json", "deck/c023-e7ac0eec62.json", "deck/c024-6146a3b350.json", "deck/c025-2091bad6e3.json", "deck/c026-a9c1d822e1.json", "deck/c027-e46c07c00a.json", "deck/c028-aa3febf107.json", "deck/c029-2e48c8ceff.json", "deck/c030-cbbe9b4292.json", "deck/c031-f70c00cc1f.json", "deck/c032-29726f2041.json", "deck/c033-9cba3e00d5.json", "deck/c034-f0e7bc51b8.json", "deck/c035-060acffe7c.json", "deck/c036-9e39e37d76.json", "deck/c037-cc8c7a9ccc.json", "deck/p000-d8d657762e.json", "deck/p001-2a01bb3e85.json", "deck/p002-5a5c3bc350.json", "deck/p003-27024dc0f0.json", "deck/p004-2ac9442781.json", "deck/p005-2ce13b37f5.json", "deck/p006-32d3d447ed.json", "deck/p007-b43522a41f.json", "deck/p008-8f04096261.json", "deck/p009-6a9df341f8.json", "deck/p010-4f02b70f81.json", "deck/p011-8fc9c4d5c4.json", "deck/p012-abc7578aac.json", "deck/p013-b17c36820a.json", "deck/p014-9abd1833e1.json"];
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
