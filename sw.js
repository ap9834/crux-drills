// Crux Drills offline support (written by publish_site.py). Version: 7e50ae1e5bd2
const SHELL = "crux-shell-7e50ae1e5bd2";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-63fced9fb1.json", "deck/c001-a39c096f87.json", "deck/c002-b7d3031f53.json", "deck/c003-a857faf47f.json", "deck/c004-5880ac7ade.json", "deck/c005-0c344ea2fb.json", "deck/c006-1e933f5e27.json", "deck/c007-4ec7e8bd00.json", "deck/c008-ab7c4c9e24.json", "deck/c009-991f49f2df.json", "deck/c010-da6e756011.json", "deck/c011-3e589259e3.json", "deck/c012-bd518012f3.json", "deck/c013-ecde963021.json", "deck/c014-93f0a488e6.json", "deck/c015-2cc67d65a2.json", "deck/c016-92d81546c6.json", "deck/c017-30e5b89475.json", "deck/c018-c3a5516dc7.json", "deck/c019-e78748318d.json", "deck/c020-1a9b87c42c.json", "deck/c021-2115b4c895.json", "deck/c022-75fbcaba1b.json", "deck/c023-dd4d3adb77.json", "deck/c024-83754e87cf.json", "deck/c025-7fc943c526.json", "deck/c026-d047b2f120.json", "deck/c027-c1ec2d669e.json", "deck/c028-322f1998a2.json", "deck/c029-d44b275bcd.json", "deck/c030-8f79796491.json", "deck/c031-42369729bc.json", "deck/c032-7f40068151.json", "deck/c033-1c58062375.json", "deck/c034-14c35feb07.json", "deck/c035-abf0494c25.json", "deck/c036-17ae0380b9.json", "deck/c037-187f3565db.json", "deck/c038-2f53a31205.json", "deck/c039-52bd52d5d0.json", "deck/c040-a92cb2d3d3.json", "deck/c041-c9d4616f49.json", "deck/c042-619ee54c90.json", "deck/c043-c1d79fae71.json", "deck/c044-c9f554eeec.json", "deck/c045-d38efbfdcf.json", "deck/c046-b8ec9f2ce2.json", "deck/c047-89d75d1a0e.json", "deck/c048-56309239da.json", "deck/c049-8a85179ebd.json", "deck/c050-53db37571a.json", "deck/c051-945cbba993.json", "deck/p000-3012b7ea23.json", "deck/p001-308fb4752c.json", "deck/p002-0423d957c3.json", "deck/p003-4236f1fe66.json", "deck/p004-42ab15d2c2.json", "deck/p005-0ce12adabd.json", "deck/p006-55e79e17a8.json", "deck/p007-7dcaec172b.json", "deck/p008-a97ae55391.json", "deck/p009-4232a23c84.json", "deck/p010-84a2f0df1e.json", "deck/p011-022c71e232.json", "deck/p012-7ffed1d9b2.json", "deck/p013-688f34ed66.json", "deck/p014-e11aa3a2b3.json", "deck/p015-64cc47cc0e.json", "deck/p016-bb46fffd91.json", "deck/p017-c93a9a4f11.json", "deck/p018-bc2560e5b3.json", "deck/p019-79d108f964.json", "deck/p020-b0859dc392.json", "deck/p021-7543628464.json", "deck/p022-466b72a046.json", "deck/p023-bdea739461.json", "deck/p024-8555531fa4.json", "deck/p025-19c2d7c029.json", "deck/p026-17dc1e5613.json"];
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
