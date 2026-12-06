// Crux Drills offline support (written by publish_site.py). Version: 4f014d8ac35f
const SHELL = "crux-shell-4f014d8ac35f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-d31263cf7d.json", "deck/c001-cc3f694e89.json", "deck/c002-95fb0ece6c.json", "deck/c003-b2a2d8cb0e.json", "deck/c004-fdf96175b8.json", "deck/c005-4cdeb999b0.json", "deck/c006-53ca140545.json", "deck/c007-8593cb6709.json", "deck/c008-24e3620156.json", "deck/c009-46e3071541.json", "deck/c010-ce65e59ecf.json", "deck/c011-521206ddb6.json", "deck/c012-48e5fac9c5.json", "deck/c013-66d2e27987.json", "deck/c014-f54e268949.json", "deck/c015-41a9a527db.json", "deck/c016-8677b706b9.json", "deck/c017-31896d38de.json", "deck/c018-80bed385e2.json", "deck/c019-8bf611624a.json", "deck/c020-bc40ca34ae.json", "deck/c021-c9c8a8c6f8.json", "deck/c022-b1f36c99c2.json", "deck/c023-8a98cbaacc.json", "deck/c024-e0621d40b1.json", "deck/c025-4b9c05158f.json", "deck/c026-61f3ec0633.json", "deck/c027-6bc96be0ae.json", "deck/c028-fa1c924d47.json", "deck/c029-c239783a04.json", "deck/c030-f99f9d16a3.json", "deck/c031-478b08bf8b.json", "deck/c032-79aa0e4367.json", "deck/c033-71b181f8f6.json", "deck/c034-83bf8bc7c0.json", "deck/c035-27db451bc9.json", "deck/c036-0511816eab.json", "deck/c037-e14d3fccb0.json", "deck/c038-d829c72a2e.json", "deck/c039-c6024ca2b9.json", "deck/c040-8b0a0c17e5.json", "deck/c041-cad0c92ac7.json", "deck/c042-d46be23ba9.json", "deck/c043-1f178c38ee.json", "deck/c044-9754fd94f3.json", "deck/c045-f1edcb2312.json", "deck/c046-edfe232736.json", "deck/c047-aa373cdbfa.json", "deck/c048-d3ace48530.json", "deck/c049-e0b82adac3.json", "deck/c050-e73216fd58.json", "deck/c051-e338f22b39.json", "deck/c052-f8cd394527.json", "deck/c053-f51db5070b.json", "deck/c054-4d25b32a6c.json", "deck/c055-61f8775681.json", "deck/c056-718ea02244.json", "deck/c057-d43d9ea47c.json", "deck/c058-8ab2cc69c6.json", "deck/c059-5bdc677c84.json", "deck/c060-cba255d9fa.json", "deck/c061-271675abb8.json", "deck/c062-7074b84acd.json", "deck/p000-f00ea11b6f.json", "deck/p001-9342d0d4ca.json", "deck/p002-925b410cdb.json", "deck/p003-c38532a048.json", "deck/p004-0b4f7dbd73.json", "deck/p005-bed4b656d8.json", "deck/p006-9f9e872dd3.json", "deck/p007-83de6720a7.json", "deck/p008-fbf06f4705.json", "deck/p009-8cdc21a1a1.json", "deck/p010-882c5c2d8b.json", "deck/p011-e93e99c971.json", "deck/p012-bb75e20cee.json", "deck/p013-78e6ee5bc2.json", "deck/p014-f8d3905b38.json", "deck/p015-1567e4731c.json", "deck/p016-a28d970867.json", "deck/p017-d4c25c4e9b.json", "deck/p018-2fac49ff43.json", "deck/p019-32bd4c6d9d.json", "deck/p020-35dc81a085.json", "deck/p021-e5a377b112.json", "deck/p022-9226f69af4.json", "deck/p023-2a1471713a.json", "deck/p024-3a4c9015b7.json", "deck/p025-09e121e144.json", "deck/p026-deeb22982b.json", "deck/p027-72df1217d6.json", "deck/p028-cc3c2a526b.json", "deck/p029-eb700cfe2b.json", "deck/p030-be5b4f5cf4.json", "deck/p031-802069aac8.json", "deck/p032-b23559fbce.json", "deck/p033-dd02307c06.json", "deck/p034-cad5acd953.json", "deck/p035-e5def818e0.json", "deck/p036-464e21a683.json"];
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
