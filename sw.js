// Crux Drills offline support (written by publish_site.py). Version: 9b128024c9d6
const SHELL = "crux-shell-9b128024c9d6";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-db884b2d15.json", "deck/c001-0a96023e88.json", "deck/c002-dbed0f744f.json", "deck/c003-ae76f9be5d.json", "deck/c004-c88dc27759.json", "deck/c005-a203211797.json", "deck/c006-285e3d6a36.json", "deck/c007-be5b6a5dd9.json", "deck/c008-a10c1a4290.json", "deck/c009-1264d822bc.json", "deck/c010-35fe591f4a.json", "deck/c011-0d70562fa3.json", "deck/c012-1303c95077.json", "deck/c013-fb2f402059.json", "deck/c014-e4d143d984.json", "deck/c015-735fb64f6c.json", "deck/c016-86842d5702.json", "deck/c017-9afd793111.json", "deck/c018-6e12dc3380.json", "deck/c019-4fdd6d0238.json", "deck/c020-c8f5ecf0cb.json", "deck/c021-bd63b885b5.json", "deck/c022-d9dabd77c6.json", "deck/c023-7f650f562c.json", "deck/c024-e2e735d182.json", "deck/c025-6ee6995326.json", "deck/c026-c529c7f5fc.json", "deck/c027-51afe49b41.json", "deck/c028-ef02924e98.json", "deck/c029-6461596f03.json", "deck/c030-ef81dd20ef.json", "deck/c031-cb680367da.json", "deck/c032-580097d832.json", "deck/c033-f9df541b58.json", "deck/c034-7c73143f43.json", "deck/c035-31a63b7a31.json", "deck/c036-37abe1efbe.json", "deck/p000-2ad27fa4f7.json", "deck/p001-843517479f.json", "deck/p002-fcd124a557.json", "deck/p003-486d731797.json", "deck/p004-88eca047a6.json", "deck/p005-1b33ab74df.json", "deck/p006-d47213bc87.json", "deck/p007-322edac28f.json", "deck/p008-1e7df155a1.json", "deck/p009-1a8c07bff6.json", "deck/p010-90367b2965.json", "deck/p011-855ed70441.json", "deck/p012-14f596f072.json"];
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
