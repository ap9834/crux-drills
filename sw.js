// Crux Drills offline support (written by publish_site.py). Version: 8c90f97b8869
const SHELL = "crux-shell-8c90f97b8869";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-224bfa3a2e.json", "deck/c001-73e7c52747.json", "deck/c002-fa38c71dbc.json", "deck/c003-46cc724f6e.json", "deck/c004-28f626d53d.json", "deck/c005-de153eff02.json", "deck/c006-ca36af112c.json", "deck/c007-fffcb472bc.json", "deck/c008-ea148990e2.json", "deck/c009-32105504fc.json", "deck/c010-4547134479.json", "deck/c011-b3886587b7.json", "deck/c012-1601f23642.json", "deck/c013-9dc1d628c6.json", "deck/c014-7606b834a7.json", "deck/c015-70ae610327.json", "deck/c016-1a260b41f3.json", "deck/c017-2ec9bfbb36.json", "deck/c018-dab2286ff1.json", "deck/c019-3fd02758fc.json", "deck/c020-347bca61ca.json", "deck/c021-a983119b9f.json", "deck/c022-4cb985e236.json", "deck/c023-07b80f977e.json", "deck/c024-41d56d6f03.json", "deck/c025-52ae5eed86.json", "deck/c026-01a09fd888.json", "deck/c027-8d8636c851.json", "deck/c028-3fd9544cd4.json", "deck/c029-e22202381b.json", "deck/c030-ec0c81c405.json", "deck/c031-44fe6f19fe.json", "deck/c032-013b1175e4.json", "deck/c033-9c6744e018.json", "deck/c034-28332e008a.json", "deck/c035-8f5660ae91.json", "deck/c036-c78c6eeb86.json", "deck/c037-76b783e27e.json", "deck/c038-c38581a50b.json", "deck/c039-d3a1257383.json", "deck/c040-d8358ab86f.json", "deck/c041-17f3af6f33.json", "deck/c042-481087951d.json", "deck/c043-4c3efd3070.json", "deck/c044-6c851d3c6e.json", "deck/c045-b66e2676ce.json", "deck/c046-a5a0e7d76a.json", "deck/c047-3a22d2b80c.json", "deck/c048-4c1c9d4b24.json", "deck/c049-6af70d77ad.json", "deck/c050-88b52f7711.json", "deck/c051-4b56dd257d.json", "deck/c052-c9b522ce1b.json", "deck/c053-69cee1e906.json", "deck/c054-2a65f39c07.json", "deck/c055-956827c3c3.json", "deck/c056-f913e18c25.json", "deck/c057-98c19644ad.json", "deck/c058-be0844cb9b.json", "deck/c059-d7573a9aee.json", "deck/p000-9e962c22bf.json", "deck/p001-dc2cdce9fc.json", "deck/p002-36ca17520e.json", "deck/p003-8f8b02734e.json", "deck/p004-906fed5f05.json", "deck/p005-99d45141f2.json", "deck/p006-c5695327de.json", "deck/p007-95147cded4.json", "deck/p008-d2290cf18d.json", "deck/p009-6d78b30e0f.json", "deck/p010-3894acf86b.json", "deck/p011-3dd8144866.json", "deck/p012-c0455682b1.json", "deck/p013-6989ae2685.json", "deck/p014-61f0a5a98d.json", "deck/p015-7715863883.json", "deck/p016-177ad070aa.json", "deck/p017-f85fab5d35.json", "deck/p018-d67b8596cc.json", "deck/p019-e18c00c6c1.json", "deck/p020-5fa7735780.json", "deck/p021-13b59a937d.json", "deck/p022-06bc2d17fa.json", "deck/p023-c0d098db30.json", "deck/p024-8e3f58ed5e.json", "deck/p025-b8e27f7584.json", "deck/p026-0320cbc301.json", "deck/p027-7d2302a3d3.json", "deck/p028-938132de4a.json", "deck/p029-306fc18530.json", "deck/p030-a309b6d492.json", "deck/p031-92013468ab.json", "deck/p032-79723e4a03.json", "deck/p033-7c95304740.json"];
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
