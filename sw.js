// Crux Drills offline support (written by publish_site.py). Version: 3e88604c7ad4
const SHELL = "crux-shell-3e88604c7ad4";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-610eb6461e.json", "deck/c001-651c4a5709.json", "deck/c002-323225fcab.json", "deck/c003-d3b2dd0479.json", "deck/c004-a57f517b55.json", "deck/c005-897e00af40.json", "deck/c006-5e73f6bc46.json", "deck/c007-ebf813182a.json", "deck/c008-776dbf0df0.json", "deck/c009-6f8d39684f.json", "deck/c010-6490febd40.json", "deck/c011-38bf45b66f.json", "deck/c012-66a824c232.json", "deck/c013-f36d166cc9.json", "deck/c014-e7465339a3.json", "deck/c015-24382ec995.json", "deck/c016-94994cb75d.json", "deck/c017-94a2ee7e60.json", "deck/c018-dc682bdade.json", "deck/c019-9ec922678a.json", "deck/c020-da73d70e71.json", "deck/c021-315e35e548.json", "deck/c022-ae224eea7e.json", "deck/c023-5a0d14a10b.json", "deck/c024-4d13d06fc7.json", "deck/c025-fbe3ffd5ed.json", "deck/c026-b14691c818.json", "deck/c027-fcdf274acd.json", "deck/c028-f3bf8e5ad4.json", "deck/c029-fca5bccac7.json", "deck/c030-f7cc550e6a.json", "deck/c031-06ed9fa03e.json", "deck/c032-e9a3ba0ae2.json", "deck/c033-69a2ac9c63.json", "deck/c034-8b8b5d4a62.json", "deck/c035-ed0f43f302.json", "deck/c036-236899bfde.json", "deck/c037-cef12d81be.json", "deck/c038-89990aff16.json", "deck/c039-c8f62826e4.json", "deck/c040-c341de2827.json", "deck/c041-eb227732b1.json", "deck/c042-f445d6ee9b.json", "deck/c043-60c5862de0.json", "deck/c044-8f2190a06d.json", "deck/c045-def940c250.json", "deck/c046-7a5404d0a7.json", "deck/c047-e7f7ef5901.json", "deck/c048-31443d2b70.json", "deck/c049-1254de547c.json", "deck/c050-8bad8ab82e.json", "deck/c051-0eede165ac.json", "deck/c052-18edfbf493.json", "deck/c053-298cca7bb6.json", "deck/c054-a9da327d91.json", "deck/c055-ce816ff6d5.json", "deck/c056-89dde3caf9.json", "deck/c057-cdb90879fd.json", "deck/c058-80726fb821.json", "deck/c059-660531cbb2.json", "deck/c060-2f81a3f1cd.json", "deck/c061-c52312e825.json", "deck/p000-c6b804a1d1.json", "deck/p001-fa08af92bf.json", "deck/p002-37a33a4b54.json", "deck/p003-154fa58526.json", "deck/p004-c951296c04.json", "deck/p005-7b7eb0ddc2.json", "deck/p006-5e35e4b767.json", "deck/p007-3a03e4cd6c.json", "deck/p008-5ec01cbcad.json", "deck/p009-b614d1e21b.json", "deck/p010-9fcc81555a.json", "deck/p011-4511195215.json", "deck/p012-fbf48df656.json", "deck/p013-ce5d354e82.json", "deck/p014-a6725a0c3f.json", "deck/p015-f958b5c5e2.json", "deck/p016-a2d025171d.json", "deck/p017-2ad6656f75.json", "deck/p018-ad8cedc864.json", "deck/p019-8d8eda3a2a.json", "deck/p020-394d1f4a78.json", "deck/p021-8bcba26efc.json", "deck/p022-03166fc59d.json", "deck/p023-4829abd967.json", "deck/p024-a8b204875e.json", "deck/p025-8eb34779e0.json", "deck/p026-536b43572c.json", "deck/p027-f1edc323a0.json", "deck/p028-5d998538ed.json", "deck/p029-37f3d1adcc.json", "deck/p030-1ae6de0c18.json", "deck/p031-ea7e6ffa6e.json", "deck/p032-bce6eef34c.json", "deck/p033-74d81e05dd.json", "deck/p034-9d7df1f3da.json", "deck/p035-e296364be1.json"];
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
