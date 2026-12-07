// Crux Drills offline support (written by publish_site.py). Version: 6dce58ef2d52
const SHELL = "crux-shell-6dce58ef2d52";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5b28b50668.json", "deck/c001-bee4d1e779.json", "deck/c002-cb2b0e3a02.json", "deck/c003-1d09f734a6.json", "deck/c004-19a19c877f.json", "deck/c005-7a73ed81ea.json", "deck/c006-abf968f517.json", "deck/c007-412b7aeef7.json", "deck/c008-4a0e1db6c9.json", "deck/c009-3e7b0dec1a.json", "deck/c010-5564512821.json", "deck/c011-284144e1a3.json", "deck/c012-d29395bfc1.json", "deck/c013-f09f53081b.json", "deck/c014-4b1e077862.json", "deck/c015-9f7acfe219.json", "deck/c016-b561cb9ad0.json", "deck/c017-042cfa4fbb.json", "deck/c018-1454149f42.json", "deck/c019-2c57d54d00.json", "deck/c020-be6aaffc68.json", "deck/c021-a32d7f09eb.json", "deck/c022-a13792d7e5.json", "deck/c023-7610c126d1.json", "deck/c024-e29f48acc8.json", "deck/c025-bc372889ba.json", "deck/c026-793ecf16b6.json", "deck/c027-aba99ad95b.json", "deck/c028-4faa0a971b.json", "deck/c029-e603dff17e.json", "deck/c030-7f71dd226b.json", "deck/c031-3c3e21d124.json", "deck/c032-1c6ecb68e6.json", "deck/c033-c6047c53a7.json", "deck/c034-a283761729.json", "deck/c035-c09c3381f1.json", "deck/c036-a60945c008.json", "deck/c037-724fe647a0.json", "deck/c038-f7799fa0b1.json", "deck/c039-f9d2317a43.json", "deck/c040-316ff4893a.json", "deck/c041-2ba57be60f.json", "deck/c042-5a9e4c3bbd.json", "deck/c043-b27082d3de.json", "deck/c044-b3f8f420ba.json", "deck/c045-5896485525.json", "deck/c046-52a07cc413.json", "deck/c047-4ae1b6e59d.json", "deck/c048-75b60e1685.json", "deck/c049-8995433d3f.json", "deck/c050-d0e6d6e6b3.json", "deck/c051-1dfdf60851.json", "deck/c052-bc89627b0f.json", "deck/c053-e25f44f35a.json", "deck/c054-73b61be589.json", "deck/c055-1bc919a513.json", "deck/c056-43f2654d24.json", "deck/c057-aebab7263c.json", "deck/c058-3b9b93a1fa.json", "deck/c059-00aef542c2.json", "deck/c060-a674ebe294.json", "deck/c061-c9656bb856.json", "deck/c062-1ce867dc60.json", "deck/c063-8da56ba3b3.json", "deck/c064-e33c69afe7.json", "deck/c065-68c7eadab4.json", "deck/p000-d94aab4c9b.json", "deck/p001-660cb23244.json", "deck/p002-c123083e98.json", "deck/p003-ba13246778.json", "deck/p004-a7763136ea.json", "deck/p005-9982603582.json", "deck/p006-4a26ce00c0.json", "deck/p007-b5dd96ae21.json", "deck/p008-bbdc8ad77b.json", "deck/p009-ae4d9288bc.json", "deck/p010-0e60f4fab3.json", "deck/p011-962b7f1e7e.json", "deck/p012-3d26c791e7.json", "deck/p013-f1a6f50a27.json", "deck/p014-d88ecd6301.json", "deck/p015-244a14380c.json", "deck/p016-24fce7b28a.json", "deck/p017-b2603829f0.json", "deck/p018-10cc21be64.json", "deck/p019-dd9e507bca.json", "deck/p020-0d124a6e03.json", "deck/p021-2a576a6b04.json", "deck/p022-dae2a0da96.json", "deck/p023-046aa3b053.json", "deck/p024-d99fe4486e.json", "deck/p025-1b31b2d883.json", "deck/p026-bccec475bf.json", "deck/p027-1a940c2e5c.json", "deck/p028-ef2f1b7109.json", "deck/p029-6f796e798b.json", "deck/p030-2e93a5bc4a.json", "deck/p031-db6234b12e.json", "deck/p032-b087e2e1d8.json", "deck/p033-2913e2ddbe.json", "deck/p034-08f17b2716.json", "deck/p035-951f31e81c.json", "deck/p036-def7144821.json", "deck/p037-e68ae103c9.json", "deck/p038-4fe0219f06.json", "deck/p039-98771395bd.json"];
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
