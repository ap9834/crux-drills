// Crux Drills offline support (written by publish_site.py). Version: 3a6c2626ce3a
const SHELL = "crux-shell-3a6c2626ce3a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-70411f1b54.json", "deck/c001-53e4e93783.json", "deck/c002-c1aa4b80bf.json", "deck/c003-0e1df9f93b.json", "deck/c004-c199c34427.json", "deck/c005-230ed00ca8.json", "deck/c006-58cfc36ce0.json", "deck/c007-e6bcbfd34c.json", "deck/c008-d2e9508d67.json", "deck/c009-daee08f751.json", "deck/c010-fe50f8069d.json", "deck/c011-c0df1ce203.json", "deck/c012-2eb699edf1.json", "deck/c013-3ce56bf8b4.json", "deck/c014-7e55c861b1.json", "deck/c015-9ced5ca103.json", "deck/c016-47a4542c53.json", "deck/c017-a3347b46f1.json", "deck/c018-4f76e28838.json", "deck/c019-9125bed68c.json", "deck/c020-9edc2a9de6.json", "deck/c021-a91d8cd759.json", "deck/c022-c6f1e23042.json", "deck/c023-f0dac4403d.json", "deck/c024-4094f5afd4.json", "deck/c025-0fe0d9124e.json", "deck/c026-e31ad88ec2.json", "deck/c027-b4ca36af33.json", "deck/c028-a18ddcf572.json", "deck/c029-d3c3c748a4.json", "deck/c030-e7e9813817.json", "deck/c031-900608661a.json", "deck/c032-2568e4e476.json", "deck/c033-b56087218d.json", "deck/c034-c8668e0e72.json", "deck/c035-ebfcbf5c1b.json", "deck/c036-a310a0ecc7.json", "deck/c037-79d5e3ada9.json", "deck/p000-ba5180b911.json", "deck/p001-1378dac492.json", "deck/p002-f3d0ff8c5b.json", "deck/p003-de0327c287.json", "deck/p004-ec76f1874a.json", "deck/p005-298552e2c5.json", "deck/p006-c6e54a941f.json", "deck/p007-8ed1b3ec39.json", "deck/p008-a4662d945a.json", "deck/p009-0552a5cff2.json", "deck/p010-4ac7fe3d49.json", "deck/p011-2484c002a6.json", "deck/p012-3a523c20c1.json", "deck/p013-3b708f5a7a.json"];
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
