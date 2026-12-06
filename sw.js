// Crux Drills offline support (written by publish_site.py). Version: b79e8a996801
const SHELL = "crux-shell-b79e8a996801";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-83a54a37ae.json", "deck/c001-bb5e121145.json", "deck/c002-99a03b976a.json", "deck/c003-53719e1964.json", "deck/c004-bb645457a2.json", "deck/c005-e805e19e69.json", "deck/c006-f024bc2a9e.json", "deck/c007-82b54056dc.json", "deck/c008-c9899a5ec0.json", "deck/c009-9de2de7027.json", "deck/c010-9b5f7d824a.json", "deck/c011-b5d920755a.json", "deck/c012-ac7977d52a.json", "deck/c013-fa868c9b4a.json", "deck/c014-193dde4e5c.json", "deck/c015-c225a1b0d1.json", "deck/c016-97969d28a0.json", "deck/c017-dae74db3fc.json", "deck/c018-cf624750a8.json", "deck/c019-f46fd6cbc8.json", "deck/c020-a38651f435.json", "deck/c021-ffc7cae90d.json", "deck/c022-a5c377297b.json", "deck/c023-fc1d088dad.json", "deck/c024-c12bffb48c.json", "deck/c025-f97b571aa4.json", "deck/c026-3a4435606c.json", "deck/c027-67b6cb4c9a.json", "deck/c028-fb8034ac5a.json", "deck/c029-12d3117090.json", "deck/c030-7b1b995767.json", "deck/c031-9dee7f48b7.json", "deck/c032-6c2844480f.json", "deck/c033-2e4e8b170d.json", "deck/c034-3f25a0060f.json", "deck/c035-bf16fc7c9d.json", "deck/c036-e438378c78.json", "deck/c037-74e213e22c.json", "deck/c038-1bf48ca4ab.json", "deck/c039-f4133db84c.json", "deck/c040-b02603fbb4.json", "deck/c041-b8fd9ee7f8.json", "deck/c042-0ea1d0bbad.json", "deck/c043-868fa58947.json", "deck/c044-5bd00025ad.json", "deck/c045-743aecf1bd.json", "deck/c046-38109cd54d.json", "deck/c047-11f17aeac2.json", "deck/c048-0db99e314d.json", "deck/c049-a63b18ca36.json", "deck/c050-6bb11e5c54.json", "deck/c051-9ffc5e9b7d.json", "deck/c052-ab4123068f.json", "deck/c053-38339d5d91.json", "deck/c054-5f62a64a9e.json", "deck/c055-227f2691cd.json", "deck/c056-6912837d85.json", "deck/c057-f977a1dfa6.json", "deck/c058-63789c3b12.json", "deck/c059-57b6c01de7.json", "deck/c060-2d189c8a79.json", "deck/c061-6ef46d0803.json", "deck/p000-20847be572.json", "deck/p001-4b1a2f9528.json", "deck/p002-0eba073c94.json", "deck/p003-a1331b20ba.json", "deck/p004-5ba00dd5b4.json", "deck/p005-e1dcd571d6.json", "deck/p006-8f7dc8977e.json", "deck/p007-10df354d40.json", "deck/p008-8c48313001.json", "deck/p009-63b06c3cbd.json", "deck/p010-46e5d9022b.json", "deck/p011-538dcc5322.json", "deck/p012-d7f5a73f53.json", "deck/p013-aa8e507910.json", "deck/p014-118e81195b.json", "deck/p015-daa8509e03.json", "deck/p016-41b0ea56d9.json", "deck/p017-5376d74dd0.json", "deck/p018-b9d0849ba7.json", "deck/p019-e02426bad6.json", "deck/p020-de1e134a3f.json", "deck/p021-ea8cf2e21a.json", "deck/p022-2f7d763063.json", "deck/p023-eb7301e41b.json", "deck/p024-906037596e.json", "deck/p025-27fec7a81c.json", "deck/p026-82c1b0f546.json", "deck/p027-14126a59f5.json", "deck/p028-6c2e17e26d.json", "deck/p029-a84b576be2.json", "deck/p030-891335e4e5.json", "deck/p031-2902171fe1.json", "deck/p032-ef2446ec10.json", "deck/p033-b88c1b48df.json", "deck/p034-fba73b3cbd.json", "deck/p035-750f980d86.json"];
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
