// Crux Drills offline support (written by publish_site.py). Version: ca64138e94cf
const SHELL = "crux-shell-ca64138e94cf";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b07f9470b1.json", "deck/c001-10d245ea7e.json", "deck/c002-1f1e5c28cb.json", "deck/c003-732bd520e3.json", "deck/c004-0bcd5a7f5e.json", "deck/c005-0f4d90b041.json", "deck/c006-c8834a4952.json", "deck/c007-1b601e8c9e.json", "deck/c008-5c658a090a.json", "deck/c009-21e615eb79.json", "deck/c010-90984f1014.json", "deck/c011-45544a4db0.json", "deck/c012-383e9b4827.json", "deck/c013-48929256c8.json", "deck/c014-39ebbc7274.json", "deck/c015-672a36b3bb.json", "deck/c016-deab993f54.json", "deck/c017-0d8d405db8.json", "deck/c018-7ce8a3c9ae.json", "deck/c019-cd97803c50.json", "deck/c020-9693fffcf9.json", "deck/c021-75c22ea81d.json", "deck/c022-b48fffbf6a.json", "deck/c023-e550e52290.json", "deck/c024-15e93fd809.json", "deck/c025-b53218438a.json", "deck/c026-f91ba336bf.json", "deck/c027-aa0d2e9fbd.json", "deck/c028-f45a50b002.json", "deck/c029-c00eaca8a9.json", "deck/c030-383ddd7bb0.json", "deck/c031-16eebdf31e.json", "deck/c032-0f255649c3.json", "deck/c033-0b41d7009a.json", "deck/c034-d9696d385f.json", "deck/c035-caa90f0dff.json"];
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
