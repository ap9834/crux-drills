// Crux Drills offline support (written by publish_site.py). Version: 1e2aecc60696
const SHELL = "crux-shell-1e2aecc60696";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7c31a596bf.json", "deck/c001-2cde225ed0.json", "deck/c002-bd8113cd9c.json", "deck/c003-c7a0175a88.json", "deck/c004-9b1ac17966.json", "deck/c005-4e40ec833b.json", "deck/c006-7a059d4d68.json", "deck/c007-cfdbed5095.json", "deck/c008-6ca90254d8.json", "deck/c009-6ea85f0ce2.json", "deck/c010-f805ea0ee5.json", "deck/c011-fe9e23405d.json", "deck/c012-a300c0f5c3.json", "deck/c013-94a19c6eb8.json", "deck/c014-8cb7d4f4dd.json", "deck/c015-f542bceba7.json", "deck/c016-728934f439.json", "deck/c017-b82ea458a8.json", "deck/c018-d0ed13de6b.json", "deck/c019-1c6269babb.json", "deck/c020-70d6328733.json", "deck/c021-5d4b6340d6.json", "deck/c022-85e04c3cec.json", "deck/c023-bc5f3caa13.json", "deck/c024-5c45698b39.json", "deck/c025-72f1b41043.json", "deck/c026-9b78b8e37e.json", "deck/c027-a5dcf77d21.json", "deck/c028-c772447061.json", "deck/c029-57363ec93c.json", "deck/c030-9ade56658c.json", "deck/c031-46f59bb5aa.json", "deck/c032-ead2d4a4fc.json", "deck/c033-deb1a3be63.json", "deck/c034-40f8ec9d17.json", "deck/c035-beadce7b1d.json", "deck/c036-d83a86b7f0.json", "deck/c037-b777163cbf.json", "deck/c038-9ab7c5836a.json", "deck/c039-15fa1474fc.json", "deck/c040-452de62be7.json", "deck/c041-85f005a52c.json", "deck/c042-daced2b98b.json", "deck/c043-d1d4ddfc7e.json", "deck/c044-8a09a147b7.json", "deck/c045-8aa0e77091.json", "deck/c046-e292bc12fa.json", "deck/c047-7d39a74272.json", "deck/c048-59a05237a4.json", "deck/c049-2cb7741fa0.json", "deck/c050-336ad49bce.json", "deck/c051-11e8df5341.json", "deck/c052-24db295feb.json", "deck/c053-bf4d8b35ba.json", "deck/p000-4bfe4ab63e.json", "deck/p001-c722c4a18c.json", "deck/p002-ecf1641f71.json", "deck/p003-f33d886d40.json", "deck/p004-22c37db4da.json", "deck/p005-d1a585957c.json", "deck/p006-e010c2117a.json", "deck/p007-cbe2bd40fa.json", "deck/p008-4d376c78c3.json", "deck/p009-14d7adaf23.json", "deck/p010-e12ea41430.json", "deck/p011-64cf981de0.json", "deck/p012-ab0bb48d46.json", "deck/p013-78ba097121.json", "deck/p014-a5389c8020.json", "deck/p015-1774c9bb1d.json", "deck/p016-b3763c8d5f.json", "deck/p017-4079aaecc5.json", "deck/p018-24d197295d.json", "deck/p019-ce5dc08c22.json", "deck/p020-66593774fd.json", "deck/p021-0c49c653ac.json", "deck/p022-0406e137b0.json", "deck/p023-259a55a9e4.json", "deck/p024-bbcfa5c5c8.json", "deck/p025-5c3aceb4d8.json", "deck/p026-2141d978d3.json", "deck/p027-91dbdfe5ac.json", "deck/p028-94b238cfa5.json"];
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
