// Crux Drills offline support (written by publish_site.py). Version: 7e33316a7e82
const SHELL = "crux-shell-7e33316a7e82";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2e11728afe.json", "deck/c001-2e9bf5017e.json", "deck/c002-b1a98c08ff.json", "deck/c003-3b14d84c34.json", "deck/c004-eb8f0172fa.json", "deck/c005-296f21d91d.json", "deck/c006-c9afa1734a.json", "deck/c007-bc5cee2876.json", "deck/c008-3a8f837dd4.json", "deck/c009-747d4ed592.json", "deck/c010-a7c2d9b94a.json", "deck/c011-0f4a97d5d1.json", "deck/c012-87beb691c3.json", "deck/c013-f300e2e510.json", "deck/c014-5a209f8689.json", "deck/c015-d99187f635.json", "deck/c016-79faa3706d.json", "deck/c017-f43c683b4b.json", "deck/c018-eb292e80b5.json", "deck/c019-aaed516ee8.json", "deck/c020-956d64da7d.json", "deck/c021-17c4ea91c0.json", "deck/c022-9b5dea8dba.json", "deck/c023-e95c177617.json", "deck/c024-0f0235f53e.json", "deck/c025-5e7cf289e7.json", "deck/c026-b845ac6802.json", "deck/c027-166fb3dff5.json", "deck/c028-4c23a05c44.json", "deck/c029-954fc0017a.json", "deck/c030-643fbdc1e0.json", "deck/c031-5b53f858af.json", "deck/c032-7fe3ba0f70.json", "deck/c033-3e39bebf53.json", "deck/c034-e435e0b523.json", "deck/c035-c329b0dac1.json", "deck/c036-f726018b9a.json", "deck/c037-b1f97db3a2.json", "deck/c038-2ec3c53da9.json", "deck/c039-855058f7c4.json", "deck/c040-44dcecfabc.json", "deck/c041-21437b9f06.json", "deck/c042-7abd846f50.json", "deck/c043-0ee03cbc09.json", "deck/c044-435bff8cad.json", "deck/c045-eef7b6b27d.json", "deck/c046-259d84a9f9.json", "deck/c047-439b638b8b.json", "deck/c048-434e9f5c0c.json", "deck/c049-e317ef12bd.json", "deck/c050-bdb5f740db.json", "deck/c051-781b224af8.json", "deck/c052-eae544afd9.json", "deck/c053-8656e64d41.json", "deck/c054-4f96a43098.json", "deck/c055-c1f776278f.json", "deck/c056-2c1945dd2a.json", "deck/c057-d5a8a37cc8.json", "deck/c058-b6ba6ca35e.json", "deck/p000-96488d6021.json", "deck/p001-b9186aa1d7.json", "deck/p002-6f42c7d500.json", "deck/p003-7dd1417f67.json", "deck/p004-170caa5305.json", "deck/p005-247d0a8fd8.json", "deck/p006-6d6d478051.json", "deck/p007-a4c771cbae.json", "deck/p008-c54bc750c9.json", "deck/p009-986ded9214.json", "deck/p010-c92bd77c97.json", "deck/p011-913d84a4fa.json", "deck/p012-dfcf586d69.json", "deck/p013-f24a2067f9.json", "deck/p014-887905d0d6.json", "deck/p015-e0408ceb4f.json", "deck/p016-31dabe64d2.json", "deck/p017-96d5bea141.json", "deck/p018-576130412b.json", "deck/p019-55526cb121.json", "deck/p020-a7c9d6962e.json", "deck/p021-00f1190e30.json", "deck/p022-54aa3a47ea.json", "deck/p023-9434a7f379.json", "deck/p024-14566a824c.json", "deck/p025-b584278f10.json", "deck/p026-0acecb6cf4.json", "deck/p027-a412dee893.json", "deck/p028-0c019001e3.json", "deck/p029-fbf671cd63.json", "deck/p030-61f6eb7f78.json", "deck/p031-a92ba63867.json", "deck/p032-fe3840b189.json"];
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
