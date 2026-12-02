// Crux Drills offline support (written by publish_site.py). Version: 15e081d2c892
const SHELL = "crux-shell-15e081d2c892";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-633130cf91.json", "deck/c001-b2f06bbc88.json", "deck/c002-e77187f27d.json", "deck/c003-4d221ed642.json", "deck/c004-af0b5a70fa.json", "deck/c005-4b9f4ddd5d.json", "deck/c006-7871c75aae.json", "deck/c007-7e17b05c76.json", "deck/c008-06266972cf.json", "deck/c009-e989fc886e.json", "deck/c010-7413f03e83.json", "deck/c011-c1c876c83c.json", "deck/c012-918c1b0326.json", "deck/c013-39d29691dd.json", "deck/c014-3b9ba7e7b0.json", "deck/c015-e5b4370eb1.json", "deck/c016-8415185b84.json", "deck/c017-fa0b10bb67.json", "deck/c018-86aaebd8b2.json", "deck/c019-ce6e606747.json", "deck/c020-0fff3a9266.json", "deck/c021-3dbdb40465.json", "deck/c022-1b2149e8ff.json", "deck/c023-b85ee1d6ae.json", "deck/c024-c89c41883c.json", "deck/c025-03f8ffd21c.json", "deck/c026-ba75ea6496.json", "deck/c027-02a38c15aa.json", "deck/c028-903743cc82.json", "deck/c029-baadcf95c3.json", "deck/c030-73981567ac.json", "deck/c031-4515c8fccc.json", "deck/c032-314a4b852d.json", "deck/c033-596cf0fd13.json", "deck/c034-84f9a63970.json", "deck/c035-7e90f72c22.json", "deck/c036-b16d140dc9.json", "deck/c037-ece4fc3bdf.json", "deck/c038-fc14ae2926.json", "deck/c039-a5c3049a3b.json", "deck/c040-2bf44869f7.json", "deck/c041-d1ae5c047d.json", "deck/p000-ab43f7b8e2.json", "deck/p001-d4dc6bbe19.json", "deck/p002-f9facb143e.json", "deck/p003-ed61181e4d.json", "deck/p004-2c458fa943.json", "deck/p005-510f99e0fb.json", "deck/p006-7ee3f63dad.json", "deck/p007-5cca984732.json", "deck/p008-5831efbe25.json", "deck/p009-831eb32c5f.json", "deck/p010-cee9730463.json", "deck/p011-e364ff05bf.json", "deck/p012-03e0d66e35.json", "deck/p013-4a677d1d8c.json", "deck/p014-c31bbd7613.json", "deck/p015-1a0ddb3be3.json", "deck/p016-5f23019b38.json", "deck/p017-2c8582df54.json", "deck/p018-c5c239bd70.json"];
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
