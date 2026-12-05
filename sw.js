// Crux Drills offline support (written by publish_site.py). Version: 77dd401c91bd
const SHELL = "crux-shell-77dd401c91bd";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f194acabd4.json", "deck/c001-2eba1a6301.json", "deck/c002-864effecd7.json", "deck/c003-ae2add595d.json", "deck/c004-1c3d88f9fa.json", "deck/c005-c76b6cfb59.json", "deck/c006-bcd8aa633e.json", "deck/c007-dd49b2bfc3.json", "deck/c008-d096f87376.json", "deck/c009-7422d4a8b2.json", "deck/c010-ec38134feb.json", "deck/c011-6cd3f8d2f6.json", "deck/c012-1515b4e56d.json", "deck/c013-c0e88d9b19.json", "deck/c014-5cd6ec34dc.json", "deck/c015-f7a4083fd6.json", "deck/c016-f5f2e244f5.json", "deck/c017-53592a8a86.json", "deck/c018-4a0a5b784d.json", "deck/c019-e1356279ed.json", "deck/c020-1dcb136af9.json", "deck/c021-204989cdd7.json", "deck/c022-a3d42eb1a9.json", "deck/c023-57e6fc5bfb.json", "deck/c024-80ecf474e2.json", "deck/c025-7479fc2c7b.json", "deck/c026-dc6f5bd110.json", "deck/c027-91307ded17.json", "deck/c028-70e2a59fa6.json", "deck/c029-efae0582a3.json", "deck/c030-37e6fe061e.json", "deck/c031-b2b8ac1fdc.json", "deck/c032-e4cac623ec.json", "deck/c033-c5c49e6959.json", "deck/c034-c7d3913c6b.json", "deck/c035-fc65e118e9.json", "deck/c036-a9e6fda229.json", "deck/c037-bb8210b431.json", "deck/c038-811e148f15.json", "deck/c039-92e96583d4.json", "deck/c040-baf72e6997.json", "deck/c041-ce58bae074.json", "deck/c042-e8767b9ac5.json", "deck/c043-413c81090e.json", "deck/c044-84680349cb.json", "deck/c045-b134604099.json", "deck/c046-f1e71245db.json", "deck/c047-025f5b316f.json", "deck/c048-a24b333ddc.json", "deck/c049-b2b413608d.json", "deck/c050-4147316bb5.json", "deck/c051-00e4c5ae44.json", "deck/c052-0b429fe1b1.json", "deck/c053-93a708a0d8.json", "deck/c054-c1aa6d7cc8.json", "deck/c055-24b3910c17.json", "deck/c056-ed7366ebea.json", "deck/c057-5cf1bf90d9.json", "deck/c058-e4acdcd3f8.json", "deck/c059-7b2850d11b.json", "deck/p000-c2cea03369.json", "deck/p001-acc96d5261.json", "deck/p002-cd7ecbcb4a.json", "deck/p003-2e4bba15ab.json", "deck/p004-fa8f31bcac.json", "deck/p005-0db7848ba0.json", "deck/p006-e801eb4bc1.json", "deck/p007-95147cded4.json", "deck/p008-8b0b703b5d.json", "deck/p009-bca7af1c49.json", "deck/p010-d61e97c460.json", "deck/p011-8473653e19.json", "deck/p012-305594e0ec.json", "deck/p013-407f70ebdb.json", "deck/p014-933e4989cd.json", "deck/p015-02d032793f.json", "deck/p016-84f29d9ea1.json", "deck/p017-6da020aa61.json", "deck/p018-c91df9d5c5.json", "deck/p019-5d88b90b97.json", "deck/p020-3cb0b67564.json", "deck/p021-fb022984ed.json", "deck/p022-b3f1513fa8.json", "deck/p023-ee34558f73.json", "deck/p024-46a85fc768.json", "deck/p025-83246a3c55.json", "deck/p026-9c5c7a8ff7.json", "deck/p027-03f3cbb4e6.json", "deck/p028-18d02b8b34.json", "deck/p029-033123286f.json", "deck/p030-a309b6d492.json", "deck/p031-df5df31c35.json", "deck/p032-cebabaaddc.json", "deck/p033-f9d4d1956b.json"];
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
