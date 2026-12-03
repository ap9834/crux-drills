// Crux Drills offline support (written by publish_site.py). Version: 89d1fc0360b9
const SHELL = "crux-shell-89d1fc0360b9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cb79bdd228.json", "deck/c001-83029a02be.json", "deck/c002-106366526d.json", "deck/c003-787943909f.json", "deck/c004-b6b07a5edb.json", "deck/c005-096c98c9ab.json", "deck/c006-b59c84e701.json", "deck/c007-0da9c385dd.json", "deck/c008-dd0e6113e4.json", "deck/c009-513721ddc9.json", "deck/c010-4646fe9e30.json", "deck/c011-03dbf9e4f2.json", "deck/c012-6fb0869c0b.json", "deck/c013-67719587af.json", "deck/c014-7d6f4222f3.json", "deck/c015-d650e9b237.json", "deck/c016-89e5d9ae45.json", "deck/c017-043670b2b2.json", "deck/c018-f639ed602d.json", "deck/c019-92f93bd23b.json", "deck/c020-20a6dac60a.json", "deck/c021-7eb72e4050.json", "deck/c022-35e1ecf33a.json", "deck/c023-9e8de720e1.json", "deck/c024-e7e3770852.json", "deck/c025-4320163130.json", "deck/c026-7e92e7e62a.json", "deck/c027-8ba333ea4c.json", "deck/c028-3ea1332e94.json", "deck/c029-a699e82873.json", "deck/c030-cc4156b9c4.json", "deck/c031-ebb29b0876.json", "deck/c032-770a474b82.json", "deck/c033-8c9b998e5b.json", "deck/c034-067a7b7438.json", "deck/c035-dfe5f7d29b.json", "deck/c036-1cbc410441.json", "deck/c037-a590a3c12a.json", "deck/c038-bb7b0b9c60.json", "deck/c039-c39d284a3a.json", "deck/c040-bca1931634.json", "deck/c041-865345ff47.json", "deck/c042-195d41216c.json", "deck/c043-8a4e826a6d.json", "deck/c044-59057b8a17.json", "deck/c045-aac8663386.json", "deck/c046-4661b538e8.json", "deck/c047-1851c39fbe.json", "deck/c048-71625f0871.json", "deck/c049-c77837f018.json", "deck/c050-f7f97129d4.json", "deck/p000-02a072e0c3.json", "deck/p001-9955d88ceb.json", "deck/p002-4e0810f7bf.json", "deck/p003-f8bce408b5.json", "deck/p004-872e56b1de.json", "deck/p005-0dab5c997a.json", "deck/p006-11ccb4be88.json", "deck/p007-eec993fb6d.json", "deck/p008-919cfa7a0a.json", "deck/p009-2ed65886d2.json", "deck/p010-59ac7db5ee.json", "deck/p011-5f8cf90101.json", "deck/p012-76243507f1.json", "deck/p013-f6b68e860b.json", "deck/p014-bbf098c63e.json", "deck/p015-eab130ecf0.json", "deck/p016-dd4cf9b5da.json", "deck/p017-7792b8d1de.json", "deck/p018-eaabf7cc29.json", "deck/p019-ae0f382c00.json", "deck/p020-36ccdfdec5.json", "deck/p021-7acb3fc391.json", "deck/p022-0d96394d58.json", "deck/p023-ccdc0e52f7.json", "deck/p024-3968d750a4.json", "deck/p025-b0afea103c.json"];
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
