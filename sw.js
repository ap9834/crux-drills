// Crux Drills offline support (written by publish_site.py). Version: 649b53d30659
const SHELL = "crux-shell-649b53d30659";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4dc73896a3.json", "deck/c001-f3e94b4e5a.json", "deck/c002-e0e08b0412.json", "deck/c003-9232d690d3.json", "deck/c004-bd5a574163.json", "deck/c005-791e55c51b.json", "deck/c006-f4d763a7dc.json", "deck/c007-9a168cbc6b.json", "deck/c008-d92181b3a8.json", "deck/c009-70d4b9a149.json", "deck/c010-d6ca6d33a4.json", "deck/c011-1f5596c717.json", "deck/c012-3bab2f34e4.json", "deck/c013-e6d4ea0755.json", "deck/c014-273f0311ff.json", "deck/c015-fdb0e861c7.json", "deck/c016-5bd7686343.json", "deck/c017-2d4f9dd52b.json", "deck/c018-8e2d119e0a.json", "deck/c019-2882ca77c2.json", "deck/c020-9ab490b327.json", "deck/c021-2d9da9716a.json", "deck/c022-0df11d1e29.json", "deck/c023-d2454939eb.json", "deck/c024-1440bec314.json", "deck/c025-5e4d8f204c.json", "deck/c026-487b5b9ba1.json", "deck/c027-1591583e42.json", "deck/c028-655a48709f.json", "deck/c029-8499fbc5c8.json", "deck/c030-f36bff5f43.json", "deck/c031-9367a4d60d.json", "deck/c032-d65d8a1925.json", "deck/c033-6cc79ef130.json", "deck/c034-b85be63961.json", "deck/c035-46c45e553a.json", "deck/c036-1bf8d5094b.json", "deck/c037-3ea9c0acb5.json", "deck/c038-40c398f064.json", "deck/c039-eb17ed4245.json", "deck/c040-47f05a6d8e.json", "deck/c041-dc2d346061.json", "deck/c042-20b75c8a1f.json", "deck/c043-62cdb4c4f0.json", "deck/c044-10a65fce87.json", "deck/c045-bb19dd8ffb.json", "deck/c046-37bd500724.json", "deck/c047-e63efe3a5a.json", "deck/c048-1317793e4b.json", "deck/c049-fb76d3949a.json", "deck/c050-3f7b97a16b.json", "deck/c051-cd0450d194.json", "deck/c052-daa47a76de.json", "deck/c053-d8e85bb6c0.json", "deck/p000-910506e2ea.json", "deck/p001-73c432c04f.json", "deck/p002-ca118dedc9.json", "deck/p003-ecf9678621.json", "deck/p004-abe1d1803a.json", "deck/p005-747adef182.json", "deck/p006-e010c2117a.json", "deck/p007-fda8e03354.json", "deck/p008-85b689c328.json", "deck/p009-bd391c59c1.json", "deck/p010-e12ea41430.json", "deck/p011-df8821fdfe.json", "deck/p012-38e7842be7.json", "deck/p013-4f36d0c452.json", "deck/p014-1d77f969f8.json", "deck/p015-d41f0dd872.json", "deck/p016-f410c3a402.json", "deck/p017-aa27e2c060.json", "deck/p018-2cc6b36ac8.json", "deck/p019-41b12cdd96.json", "deck/p020-6bb2ad6613.json", "deck/p021-a8b2cae85b.json", "deck/p022-82cdf4a8e9.json", "deck/p023-fba65fca0f.json", "deck/p024-22ffe5b9bf.json", "deck/p025-f7feb04b84.json", "deck/p026-b96eb32a53.json", "deck/p027-33e7e33fa5.json", "deck/p028-8cfa7ce501.json"];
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
