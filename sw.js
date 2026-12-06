// Crux Drills offline support (written by publish_site.py). Version: d3c6a85914c5
const SHELL = "crux-shell-d3c6a85914c5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-713f5d8012.json", "deck/c001-eecc28154f.json", "deck/c002-f84113b9b0.json", "deck/c003-59d5db16b0.json", "deck/c004-c23838e394.json", "deck/c005-cf130a59fd.json", "deck/c006-3634f2aba4.json", "deck/c007-f10ae50e4a.json", "deck/c008-82e276aed2.json", "deck/c009-105465579d.json", "deck/c010-5884501e0d.json", "deck/c011-89d892cacb.json", "deck/c012-393a709cbf.json", "deck/c013-996abb24e9.json", "deck/c014-ea66dc534b.json", "deck/c015-944dc1c764.json", "deck/c016-af516db555.json", "deck/c017-24b4b3c7ea.json", "deck/c018-efe8d1f2d4.json", "deck/c019-b9483037b7.json", "deck/c020-2f1457aa99.json", "deck/c021-ee8df217b7.json", "deck/c022-ba64fe0894.json", "deck/c023-3ebac82196.json", "deck/c024-9745768c0e.json", "deck/c025-d1c1d70d9f.json", "deck/c026-d2da1ca3cd.json", "deck/c027-82bc10c336.json", "deck/c028-674210773a.json", "deck/c029-49b5c49f92.json", "deck/c030-88df75b7bf.json", "deck/c031-df8d895d5a.json", "deck/c032-53e5e1eb07.json", "deck/c033-fcc57d2371.json", "deck/c034-266b2a8c48.json", "deck/c035-412e8889c6.json", "deck/c036-1570c715a5.json", "deck/c037-5cd37c3044.json", "deck/c038-f6958da715.json", "deck/c039-ffba38de39.json", "deck/c040-8923d79573.json", "deck/c041-d47c3446a9.json", "deck/c042-7397f0fd47.json", "deck/c043-560d2832e0.json", "deck/c044-f1d693496f.json", "deck/c045-7c3c23c751.json", "deck/c046-47bcf15810.json", "deck/c047-604a6758eb.json", "deck/c048-116b51b768.json", "deck/c049-adbf11c508.json", "deck/c050-33e05379ec.json", "deck/c051-40ddc758f5.json", "deck/c052-8ff2c874f2.json", "deck/c053-3825c86352.json", "deck/c054-bbb08cebb8.json", "deck/c055-9d76232160.json", "deck/c056-2e821a170d.json", "deck/c057-f3d268223e.json", "deck/c058-b66078c91a.json", "deck/c059-e6ea6cf10d.json", "deck/c060-bd261627c8.json", "deck/p000-316dcba3cf.json", "deck/p001-16c6b94ce2.json", "deck/p002-37a33a4b54.json", "deck/p003-37b96d68a1.json", "deck/p004-f8736ac0aa.json", "deck/p005-579c0651ee.json", "deck/p006-3c3e27d269.json", "deck/p007-3a03e4cd6c.json", "deck/p008-8de9e95ef8.json", "deck/p009-b614d1e21b.json", "deck/p010-d210af9291.json", "deck/p011-4511195215.json", "deck/p012-e6b949811a.json", "deck/p013-4389dc449c.json", "deck/p014-8cf85bd554.json", "deck/p015-e61cf42a4f.json", "deck/p016-4af07835a9.json", "deck/p017-f3df2753be.json", "deck/p018-90d7fb49e5.json", "deck/p019-361551d766.json", "deck/p020-394d1f4a78.json", "deck/p021-861628a01d.json", "deck/p022-58c613c5d3.json", "deck/p023-decc8477cb.json", "deck/p024-1924c0e26b.json", "deck/p025-4152028772.json", "deck/p026-0459e860a4.json", "deck/p027-802c6e3fad.json", "deck/p028-75b17f96cc.json", "deck/p029-3ad88177e5.json", "deck/p030-182f50a11e.json", "deck/p031-ecca7a9ce9.json", "deck/p032-9b03afe669.json", "deck/p033-553db17dcc.json", "deck/p034-c600298957.json", "deck/p035-e3b8a734f2.json"];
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
