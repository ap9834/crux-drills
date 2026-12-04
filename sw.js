// Crux Drills offline support (written by publish_site.py). Version: a2ed03fcc531
const SHELL = "crux-shell-a2ed03fcc531";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e6ba71d58a.json", "deck/c001-39e4f6d69d.json", "deck/c002-2bb60ba201.json", "deck/c003-3ac0e0c9c5.json", "deck/c004-dafb506d7d.json", "deck/c005-1a0c400968.json", "deck/c006-2ac1cac331.json", "deck/c007-0652ada2df.json", "deck/c008-764be8049c.json", "deck/c009-f9025c30a7.json", "deck/c010-5168ada2c7.json", "deck/c011-62058cb6e8.json", "deck/c012-b0ff13ab2c.json", "deck/c013-c2c8a4b2ef.json", "deck/c014-df53fc3f3d.json", "deck/c015-04ea238e7e.json", "deck/c016-75636f3f4d.json", "deck/c017-5bdf1acb42.json", "deck/c018-79d22adb3e.json", "deck/c019-524027d286.json", "deck/c020-365e2a5da1.json", "deck/c021-d787848915.json", "deck/c022-c263aa6842.json", "deck/c023-57b8146ff8.json", "deck/c024-bd49037653.json", "deck/c025-896ae1cdb7.json", "deck/c026-9d9e739f7b.json", "deck/c027-9de38b788b.json", "deck/c028-a35c2ac3cd.json", "deck/c029-659a0962c6.json", "deck/c030-7d6a80ee79.json", "deck/c031-4862401dac.json", "deck/c032-990c8e7268.json", "deck/c033-1dab506075.json", "deck/c034-1033a0f74c.json", "deck/c035-38c2d859a8.json", "deck/c036-336697e538.json", "deck/c037-bf7d9c2c01.json", "deck/c038-22e8d4e60d.json", "deck/c039-4a06be572b.json", "deck/c040-5d95c49df7.json", "deck/c041-962df6fd7d.json", "deck/c042-ea776933c5.json", "deck/c043-47a850b8a1.json", "deck/c044-75de671e38.json", "deck/c045-832c785b32.json", "deck/c046-abf56006e8.json", "deck/c047-68557eef4b.json", "deck/c048-8e94e091f1.json", "deck/c049-5fb060a03d.json", "deck/c050-2f33b3ac53.json", "deck/c051-14295188b9.json", "deck/c052-f5ed838e3e.json", "deck/p000-2353b347e5.json", "deck/p001-74ae1a4a11.json", "deck/p002-216a0ba29e.json", "deck/p003-ee4551514f.json", "deck/p004-87cd7b1477.json", "deck/p005-8371a642b4.json", "deck/p006-e1cfbc64c8.json", "deck/p007-b95d1edcd3.json", "deck/p008-25a81fdea3.json", "deck/p009-2e30002de1.json", "deck/p010-37bdf52cb5.json", "deck/p011-66296c9bb8.json", "deck/p012-4b645a017b.json", "deck/p013-44d0ddd705.json", "deck/p014-d4f08579e9.json", "deck/p015-e6be453074.json", "deck/p016-5c14521996.json", "deck/p017-bd91febcdb.json", "deck/p018-b9a3d6d523.json", "deck/p019-1b57c49a00.json", "deck/p020-3d7310b499.json", "deck/p021-03156716f3.json", "deck/p022-7598a2c580.json", "deck/p023-39df207704.json", "deck/p024-886d334b0e.json", "deck/p025-89d286e211.json", "deck/p026-f0d865231e.json", "deck/p027-d94539550d.json"];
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
