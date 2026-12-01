// Crux Drills offline support (written by publish_site.py). Version: d06535f3b6a3
const SHELL = "crux-shell-d06535f3b6a3";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b7fd57fa14.json", "deck/c001-acac024441.json", "deck/c002-dd84b40065.json", "deck/c003-2a36ee6837.json", "deck/c004-e1b5155dad.json", "deck/c005-94ac729284.json", "deck/c006-2fe9e94a75.json", "deck/c007-da3b4cd7aa.json", "deck/c008-9a54cdeb70.json", "deck/c009-e8249038f2.json", "deck/c010-a687306d61.json", "deck/c011-26176b9538.json", "deck/c012-2a9d5495f9.json", "deck/c013-c176b30b68.json", "deck/c014-1cbae3c28f.json", "deck/c015-d3b1b2256e.json", "deck/c016-09ff482fe9.json", "deck/c017-a0d78c88a0.json", "deck/c018-ece54f2b47.json", "deck/c019-1a720e1b05.json", "deck/c020-5fa3a3ca92.json", "deck/c021-1e2279e019.json", "deck/c022-9bf87042df.json", "deck/c023-4811f0d0e9.json", "deck/c024-2c030572d7.json", "deck/c025-e01770b519.json", "deck/c026-309ae6f7d4.json", "deck/c027-f542b91036.json", "deck/c028-26d6c05428.json", "deck/c029-2561cb3372.json", "deck/c030-8b3600db20.json", "deck/c031-271df5bc1e.json", "deck/c032-45f40485eb.json", "deck/c033-a43d0078ab.json", "deck/c034-1b969c3fc5.json", "deck/c035-3bc435b001.json", "deck/c036-638f03e7a1.json", "deck/c037-1d9ffd4464.json", "deck/c038-3b7260b045.json", "deck/c039-faf7b04e08.json", "deck/p000-cca37a2480.json", "deck/p001-9ecc259943.json", "deck/p002-617dde387a.json", "deck/p003-9ab5f78cbc.json", "deck/p004-13b8b7a90c.json", "deck/p005-8d48d3ab85.json", "deck/p006-8ff428e7ad.json", "deck/p007-3683f9e9c3.json", "deck/p008-6f56d63158.json", "deck/p009-1a4fc39f19.json", "deck/p010-35620709ed.json", "deck/p011-d828f95b4b.json", "deck/p012-e4c232fd4f.json", "deck/p013-71dd25d1fd.json", "deck/p014-2797dca69c.json", "deck/p015-b2d5384bb2.json"];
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
