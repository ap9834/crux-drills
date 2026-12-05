// Crux Drills offline support (written by publish_site.py). Version: 34b84469554f
const SHELL = "crux-shell-34b84469554f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-eb91263b10.json", "deck/c001-bb61f3fffc.json", "deck/c002-57c8624914.json", "deck/c003-35bf07a8be.json", "deck/c004-1fd1d0c259.json", "deck/c005-efb3b2f231.json", "deck/c006-934f2c3f89.json", "deck/c007-e5c0397794.json", "deck/c008-955f421ce6.json", "deck/c009-d756e8c456.json", "deck/c010-50ea5db52b.json", "deck/c011-67e242154a.json", "deck/c012-6c08763e9a.json", "deck/c013-260aedbde5.json", "deck/c014-f42fccb960.json", "deck/c015-c7b5fac6e9.json", "deck/c016-8cedffafef.json", "deck/c017-602da40ca7.json", "deck/c018-0fab428f88.json", "deck/c019-0cc05fe86c.json", "deck/c020-10f9bef1c9.json", "deck/c021-b85cae1779.json", "deck/c022-b2376e8515.json", "deck/c023-df7db02caf.json", "deck/c024-a02ca7fd20.json", "deck/c025-8d1b8017ec.json", "deck/c026-ca352c45aa.json", "deck/c027-577c5ba5a8.json", "deck/c028-c54c8d40c7.json", "deck/c029-02819adb16.json", "deck/c030-2364e1541f.json", "deck/c031-78475efa50.json", "deck/c032-2bfd2ecce9.json", "deck/c033-c70d89a125.json", "deck/c034-2f2c200c6f.json", "deck/c035-014786b05b.json", "deck/c036-81c8d5177b.json", "deck/c037-37b463de4f.json", "deck/c038-53468cdbce.json", "deck/c039-e7eff0b28c.json", "deck/c040-843d13702b.json", "deck/c041-fd2f443d9a.json", "deck/c042-f3548e8219.json", "deck/c043-a0c33f2cfe.json", "deck/c044-71b66d7d6e.json", "deck/c045-10092da0d9.json", "deck/c046-53f4598240.json", "deck/c047-1ccba19f83.json", "deck/c048-12e199d5a8.json", "deck/c049-aa7ddda8ab.json", "deck/c050-135cadf1af.json", "deck/c051-64cb94c386.json", "deck/c052-e7c7d0d088.json", "deck/c053-50f79f8660.json", "deck/c054-2b306822a9.json", "deck/c055-d2f39eef4d.json", "deck/c056-c0a5192725.json", "deck/c057-0bf6257e84.json", "deck/c058-d6e680e131.json", "deck/p000-e39e4c7e95.json", "deck/p001-7022124f51.json", "deck/p002-b8e666c088.json", "deck/p003-7dd1417f67.json", "deck/p004-1220a7ce4a.json", "deck/p005-dd5f5c0a44.json", "deck/p006-4517a94f12.json", "deck/p007-a4c771cbae.json", "deck/p008-2f86f6beb6.json", "deck/p009-bc5cbc754d.json", "deck/p010-82c9ba1618.json", "deck/p011-24ac1a4613.json", "deck/p012-d36415c9c7.json", "deck/p013-f24a2067f9.json", "deck/p014-ee8306eb99.json", "deck/p015-31f8b34936.json", "deck/p016-bf09311652.json", "deck/p017-f8ffa86e7c.json", "deck/p018-d6112cd7b0.json", "deck/p019-a8bfe8990a.json", "deck/p020-ff4834588e.json", "deck/p021-d75b6ed787.json", "deck/p022-3678605299.json", "deck/p023-0ef4f480c6.json", "deck/p024-cd696a46d2.json", "deck/p025-f884467029.json", "deck/p026-a24831d9e3.json", "deck/p027-8944c5a5d5.json", "deck/p028-d1fa48e010.json", "deck/p029-2fa12ba22f.json", "deck/p030-7ede53b66f.json", "deck/p031-ad3b92dfce.json", "deck/p032-72a48ef3f4.json"];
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
