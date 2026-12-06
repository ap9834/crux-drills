// Crux Drills offline support (written by publish_site.py). Version: e0547e9b3307
const SHELL = "crux-shell-e0547e9b3307";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f734da50eb.json", "deck/c001-83596fb4e1.json", "deck/c002-b6b21b9946.json", "deck/c003-0ecb4d9779.json", "deck/c004-3feedb854a.json", "deck/c005-5b58795ddd.json", "deck/c006-80cfe4070b.json", "deck/c007-d986492570.json", "deck/c008-f4fe5a2b0f.json", "deck/c009-6919e09124.json", "deck/c010-ac11dedba8.json", "deck/c011-98d05fc2c9.json", "deck/c012-1636b8559d.json", "deck/c013-e1ea260370.json", "deck/c014-de3d8f14d8.json", "deck/c015-58fe890e4e.json", "deck/c016-7c9ac6de7f.json", "deck/c017-42e23bb01d.json", "deck/c018-a4028eda18.json", "deck/c019-dbcf38f6c4.json", "deck/c020-d58e7a65bf.json", "deck/c021-25d17ff6e4.json", "deck/c022-1b563dc5c1.json", "deck/c023-67c1049853.json", "deck/c024-0b49b6c31b.json", "deck/c025-99491e34c5.json", "deck/c026-dfb57eafbf.json", "deck/c027-000cbbe1e1.json", "deck/c028-26a81e6164.json", "deck/c029-ce44fb2f21.json", "deck/c030-4e7b5efcb0.json", "deck/c031-a9e1baf820.json", "deck/c032-a3d73fb1ac.json", "deck/c033-bf097adbc8.json", "deck/c034-d09da122de.json", "deck/c035-fead5b9c58.json", "deck/c036-718fd6c0e5.json", "deck/c037-123fc69650.json", "deck/c038-5147ae619f.json", "deck/c039-57c6b44b25.json", "deck/c040-268c802624.json", "deck/c041-8d8803d563.json", "deck/c042-8440765b20.json", "deck/c043-5175d33abf.json", "deck/c044-872197dafd.json", "deck/c045-c033175738.json", "deck/c046-d7d999e711.json", "deck/c047-da14397ec0.json", "deck/c048-548a126a4f.json", "deck/c049-51804ae254.json", "deck/c050-544809c02c.json", "deck/c051-07db916a98.json", "deck/c052-60b8be82aa.json", "deck/c053-3b5550fe06.json", "deck/c054-059ad49872.json", "deck/c055-1f35f18a79.json", "deck/c056-509205aa79.json", "deck/c057-8e3c9c8e27.json", "deck/c058-ec8daa1779.json", "deck/c059-11aeffdbcb.json", "deck/c060-589fe7614a.json", "deck/c061-29b75e3820.json", "deck/c062-a998925e6a.json", "deck/c063-e00db4fe59.json", "deck/p000-e7797b1679.json", "deck/p001-f2d61b3cba.json", "deck/p002-925b410cdb.json", "deck/p003-752f7f1286.json", "deck/p004-feb750cc6a.json", "deck/p005-9ba21aa1b7.json", "deck/p006-413dc15e33.json", "deck/p007-008d77e3ce.json", "deck/p008-a8179c1456.json", "deck/p009-c38627e941.json", "deck/p010-882c5c2d8b.json", "deck/p011-06aed6b651.json", "deck/p012-c3b1a5df50.json", "deck/p013-b9bf6e36fc.json", "deck/p014-29539844da.json", "deck/p015-dbc5802621.json", "deck/p016-e8d627164b.json", "deck/p017-eb2f45b1cb.json", "deck/p018-35aa92cfae.json", "deck/p019-ad9ed4629e.json", "deck/p020-218c66b108.json", "deck/p021-e5a377b112.json", "deck/p022-eb24f6a341.json", "deck/p023-e561b0b000.json", "deck/p024-378c21eff4.json", "deck/p025-d48b6f9b69.json", "deck/p026-f8f045d0b3.json", "deck/p027-ca8077ca8c.json", "deck/p028-95655fa72a.json", "deck/p029-1140c6cb30.json", "deck/p030-981bb49230.json", "deck/p031-8268323148.json", "deck/p032-2d333006de.json", "deck/p033-4eaee22b90.json", "deck/p034-365959c83d.json", "deck/p035-8cf5181a6d.json", "deck/p036-f29c7749ed.json", "deck/p037-ec6bdc4bf7.json"];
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
