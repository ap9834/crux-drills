// Crux Drills offline support (written by publish_site.py). Version: 92c4de1eccbd
const SHELL = "crux-shell-92c4de1eccbd";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4eb15c32fc.json", "deck/c001-f491551c92.json", "deck/c002-e2dd03407e.json", "deck/c003-e85f44897a.json", "deck/c004-602021788c.json", "deck/c005-3baa1c29f3.json", "deck/c006-ddc1df33d9.json", "deck/c007-4675cd6c42.json", "deck/c008-4a63b54ffc.json", "deck/c009-fb08bd6997.json", "deck/c010-e90730791e.json", "deck/c011-ee0c0aef89.json", "deck/c012-b27eba0525.json", "deck/c013-d2c80e7ecf.json", "deck/c014-e3aae6817b.json", "deck/c015-4efcd2bcfb.json", "deck/c016-ad46989d3c.json", "deck/c017-4cf102b55f.json", "deck/c018-b605dc7909.json", "deck/c019-9d63bffaaf.json", "deck/c020-8c4f35fe0a.json", "deck/c021-d339949226.json", "deck/c022-4717e7729e.json", "deck/c023-12fa985fe9.json", "deck/c024-cc32b112d3.json", "deck/c025-acedae360e.json", "deck/c026-ba7212b770.json", "deck/c027-d3186a1708.json", "deck/c028-fa99509314.json", "deck/c029-671a069716.json", "deck/c030-85e2412fb4.json", "deck/c031-5f9e3a7872.json", "deck/c032-4d96b510c6.json", "deck/c033-dce23fd894.json", "deck/c034-f62b213d90.json", "deck/c035-48a3456379.json", "deck/c036-538f129e69.json", "deck/c037-dacdb72f8c.json", "deck/c038-b2a47ff987.json", "deck/c039-294e54d9b7.json", "deck/c040-6b93add97c.json", "deck/c041-0c98846cfc.json", "deck/c042-f2fbb810a6.json", "deck/c043-46e45ed28a.json", "deck/c044-16cc21afca.json", "deck/c045-96e0032ab1.json", "deck/c046-69977850bd.json", "deck/c047-292107bf83.json", "deck/c048-e68d834ac4.json", "deck/c049-d5b4a1aee2.json", "deck/c050-6fa209b0bf.json", "deck/c051-70eada3ad8.json", "deck/c052-555477f0f0.json", "deck/c053-e2d58bcdd8.json", "deck/c054-f9b7773377.json", "deck/c055-557fdc644b.json", "deck/c056-eb2f222906.json", "deck/p000-76f583890b.json", "deck/p001-83d7a8d02f.json", "deck/p002-93ae443453.json", "deck/p003-81e53f330a.json", "deck/p004-1bc4c0a0f9.json", "deck/p005-6d9c642b12.json", "deck/p006-277a3d664b.json", "deck/p007-c0019cd3dc.json", "deck/p008-29af667531.json", "deck/p009-1606e4975c.json", "deck/p010-3bdb9b48fb.json", "deck/p011-a6736ec975.json", "deck/p012-008671272d.json", "deck/p013-c583efdc57.json", "deck/p014-fa92ada234.json", "deck/p015-11b8bc5d22.json", "deck/p016-58c74f967e.json", "deck/p017-c3886d5941.json", "deck/p018-6547decc7c.json", "deck/p019-5414504ea9.json", "deck/p020-533425689d.json", "deck/p021-9dc6bba512.json", "deck/p022-900d5f0ce3.json", "deck/p023-dbd61c14d1.json", "deck/p024-d3426f3273.json", "deck/p025-cf6c331462.json", "deck/p026-216fc4713a.json", "deck/p027-226f2eedb1.json", "deck/p028-1854446c0e.json", "deck/p029-c112c4bc4d.json", "deck/p030-3cbc62755c.json"];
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
