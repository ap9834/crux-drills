// Crux Drills offline support (written by publish_site.py). Version: 3a68dbf6f746
const SHELL = "crux-shell-3a68dbf6f746";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cdff1e12ea.json", "deck/c001-5494a551aa.json", "deck/c002-279fea0130.json", "deck/c003-5e1664b049.json", "deck/c004-4631cb64f3.json", "deck/c005-7784a29de1.json", "deck/c006-1b796ad015.json", "deck/c007-af0018e066.json", "deck/c008-17d76beae7.json", "deck/c009-9d204ccb17.json", "deck/c010-a0266ad022.json", "deck/c011-cc67c0baf2.json", "deck/c012-09d4a26b34.json", "deck/c013-6030e59a3e.json", "deck/c014-9e3f8aa476.json", "deck/c015-95e7a1011e.json", "deck/c016-d1cb5990ee.json", "deck/c017-c7a89f35b9.json", "deck/c018-bf5f01cf78.json", "deck/c019-505f105632.json", "deck/c020-6b5ca1428c.json", "deck/c021-0739a91f73.json", "deck/c022-5562a8d97d.json", "deck/c023-74a293112c.json", "deck/c024-764116f8ca.json", "deck/c025-3b98ee7713.json", "deck/c026-b29dad43ff.json", "deck/c027-5806c19074.json", "deck/c028-8ec9dbc555.json", "deck/c029-be22ea9b85.json", "deck/c030-f8fdcd225a.json", "deck/c031-be8879b2ea.json", "deck/c032-f3946ac3cc.json", "deck/c033-46bfc46cb4.json", "deck/c034-2cd81b4a01.json", "deck/c035-faae11d677.json", "deck/c036-8e769a47fb.json", "deck/c037-a5a5eff621.json", "deck/c038-f4e10effca.json", "deck/c039-58a87b608d.json", "deck/c040-786fff5821.json", "deck/c041-775165256a.json", "deck/c042-af9d341e1f.json", "deck/c043-cadeff5a99.json", "deck/c044-77dce5c8bd.json", "deck/c045-f9d3c9ebe2.json", "deck/c046-b4151b45d9.json", "deck/c047-bda804a563.json", "deck/c048-56d644cd81.json", "deck/c049-9ef7d35346.json", "deck/c050-dbe88a6897.json", "deck/c051-6604a1b5c0.json", "deck/c052-7ff8092e44.json", "deck/c053-b19b29fca0.json", "deck/c054-fb18fd775c.json", "deck/c055-4908007fcc.json", "deck/c056-89d8467c26.json", "deck/c057-9340869513.json", "deck/c058-8639f8a872.json", "deck/c059-ce36a26b9f.json", "deck/c060-6312c3431c.json", "deck/c061-8b12cf3a29.json", "deck/c062-e435369219.json", "deck/c063-1318eac0bf.json", "deck/c064-91b847deba.json", "deck/c065-e9cc3a8cc0.json", "deck/p000-47681025ef.json", "deck/p001-4c504978f0.json", "deck/p002-b8228c7554.json", "deck/p003-c43848d5a9.json", "deck/p004-b1d6f272f2.json", "deck/p005-cc5bdb590f.json", "deck/p006-baa1e08881.json", "deck/p007-0c9e42755d.json", "deck/p008-51af0db07c.json", "deck/p009-fb075622a4.json", "deck/p010-2caeb5f27d.json", "deck/p011-22c6e0a605.json", "deck/p012-ac93507f4c.json", "deck/p013-33ff612147.json", "deck/p014-2a2d3023c6.json", "deck/p015-67ea0511f2.json", "deck/p016-5827f1eb8f.json", "deck/p017-37b7e2038a.json", "deck/p018-27529e1c93.json", "deck/p019-34f6e87f7e.json", "deck/p020-b961bc9c19.json", "deck/p021-d2320f7cf8.json", "deck/p022-79ed1039f6.json", "deck/p023-663fd00b6e.json", "deck/p024-b8046ea984.json", "deck/p025-93cf060510.json", "deck/p026-f80a785281.json", "deck/p027-c5be123f82.json", "deck/p028-5eb29395af.json", "deck/p029-2d83efdba2.json", "deck/p030-88bb6b77af.json", "deck/p031-de1fa899f7.json", "deck/p032-d7f68b87ba.json", "deck/p033-68e3aa3191.json", "deck/p034-eeba06520e.json", "deck/p035-00d6b73e70.json", "deck/p036-cb6a54ed4a.json", "deck/p037-1cb83fc6cb.json", "deck/p038-850a0c0186.json"];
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
