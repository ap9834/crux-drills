// Crux Drills offline support (written by publish_site.py). Version: c59f130d72d9
const SHELL = "crux-shell-c59f130d72d9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7b7368ec07.json", "deck/c001-d3052bef7e.json", "deck/c002-95c1947719.json", "deck/c003-21aba4d8ac.json", "deck/c004-8bee2113a4.json", "deck/c005-cda612b5e2.json", "deck/c006-279f3678d3.json", "deck/c007-0542eb27a0.json", "deck/c008-146ad0cb59.json", "deck/c009-20d1b734c5.json", "deck/c010-58b2c85fe3.json", "deck/c011-b0ca240da7.json", "deck/c012-e4003624db.json", "deck/c013-80331f2da0.json", "deck/c014-e3a8123776.json", "deck/c015-fdce2962bc.json", "deck/c016-44c923fc5f.json", "deck/c017-20c56840c9.json", "deck/c018-1f82832399.json", "deck/c019-6ab438bf25.json", "deck/c020-437b22bdb7.json", "deck/c021-8216e5b698.json", "deck/c022-0f486525fc.json", "deck/c023-486e75d1e1.json", "deck/c024-bbd9abba32.json", "deck/c025-0ffadca939.json", "deck/c026-41e2b14494.json", "deck/c027-daef29d05f.json", "deck/c028-118bd24c5e.json", "deck/c029-8b9e0e64f4.json", "deck/c030-2bd211d1b1.json", "deck/c031-b265e71d9e.json", "deck/c032-360c7e6e5e.json", "deck/c033-469fc896d1.json", "deck/c034-e1ac80eacf.json", "deck/c035-d247bcf565.json", "deck/c036-bb670d26a0.json", "deck/c037-f1d1f111d2.json", "deck/c038-357f60c5f8.json", "deck/c039-7b60dfc8f0.json", "deck/c040-6251b94e30.json", "deck/c041-1fd061b889.json", "deck/c042-6c9f8f298c.json", "deck/c043-daaf788f2f.json", "deck/c044-1d842bd37e.json", "deck/c045-e424e32f98.json", "deck/c046-2177774cfb.json", "deck/c047-4392459a83.json", "deck/c048-1bc90ccae7.json", "deck/c049-f55ff8852f.json", "deck/c050-dc7126a0ff.json", "deck/c051-7dc87e24f8.json", "deck/c052-181f343825.json", "deck/c053-1574d8c715.json", "deck/c054-ea9c292a04.json", "deck/c055-75638013db.json", "deck/c056-d3b23333eb.json", "deck/c057-fb54f357ff.json", "deck/p000-7958691d52.json", "deck/p001-f9571d8c5b.json", "deck/p002-baa98393e1.json", "deck/p003-da40e79253.json", "deck/p004-04963d1e45.json", "deck/p005-b1520da5bd.json", "deck/p006-ec32fe7522.json", "deck/p007-0354e01d21.json", "deck/p008-f08a95b793.json", "deck/p009-558318c773.json", "deck/p010-65fd325abf.json", "deck/p011-f801abced3.json", "deck/p012-5ae1709873.json", "deck/p013-b402635a5e.json", "deck/p014-00bb15dbc0.json", "deck/p015-6267a76453.json", "deck/p016-7e51ab2c4f.json", "deck/p017-a4e0673667.json", "deck/p018-5ce7a5a53d.json", "deck/p019-ac287be4d5.json", "deck/p020-7d421f910a.json", "deck/p021-04c7374b20.json", "deck/p022-52d0073466.json", "deck/p023-b2f4fad8f8.json", "deck/p024-700f7bf4e5.json", "deck/p025-19f6356429.json", "deck/p026-aa1264baf1.json", "deck/p027-06be602f23.json", "deck/p028-195b1896a9.json", "deck/p029-c866f7c004.json", "deck/p030-ed4a9ceb75.json", "deck/p031-6241c41be5.json", "deck/p032-4e93b46718.json"];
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
