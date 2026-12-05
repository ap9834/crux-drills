// Crux Drills offline support (written by publish_site.py). Version: db410bdaa5ec
const SHELL = "crux-shell-db410bdaa5ec";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8bcfa14312.json", "deck/c001-2684a77535.json", "deck/c002-9f25144925.json", "deck/c003-8c65bf262d.json", "deck/c004-97a6f67f01.json", "deck/c005-ae17fd22dc.json", "deck/c006-f20a6d53b2.json", "deck/c007-6b67b8a210.json", "deck/c008-103d11d5d5.json", "deck/c009-1264d6d21f.json", "deck/c010-72c387a179.json", "deck/c011-9b0b4b1196.json", "deck/c012-06ec0504ed.json", "deck/c013-b49367895b.json", "deck/c014-01c5048cfe.json", "deck/c015-74bfbcc8c7.json", "deck/c016-21405e4b47.json", "deck/c017-c377c0c94f.json", "deck/c018-8653eac943.json", "deck/c019-6a39a781a0.json", "deck/c020-eb863f9e66.json", "deck/c021-7c0c986b6e.json", "deck/c022-53e7fe21cb.json", "deck/c023-d50d86783e.json", "deck/c024-750a31f38f.json", "deck/c025-75e16e2900.json", "deck/c026-f41d6f199b.json", "deck/c027-34bf0804f3.json", "deck/c028-67586443f9.json", "deck/c029-7067a2cc21.json", "deck/c030-d92f1dc669.json", "deck/c031-ab33ba3cc0.json", "deck/c032-f8557469d1.json", "deck/c033-569d43003f.json", "deck/c034-bd7adb7788.json", "deck/c035-0b36ffcaf9.json", "deck/c036-ae1881eb37.json", "deck/c037-520655ed44.json", "deck/c038-052004e2c5.json", "deck/c039-d310688d68.json", "deck/c040-bbea328d52.json", "deck/c041-c1aa7886fb.json", "deck/c042-5dbc3916a0.json", "deck/c043-c15eb6172d.json", "deck/c044-291bce0ca6.json", "deck/c045-776aeddbb8.json", "deck/c046-ccd793b9c9.json", "deck/c047-34a277ec88.json", "deck/c048-f5d40986b3.json", "deck/c049-3a4d2b0f8f.json", "deck/c050-35182bb303.json", "deck/c051-b251394547.json", "deck/c052-3f5b4f3c27.json", "deck/c053-97b8754718.json", "deck/c054-d120b33d81.json", "deck/c055-4104975f9d.json", "deck/c056-c060c6d515.json", "deck/c057-37a6944d9e.json", "deck/c058-8d810324a2.json", "deck/p000-39ad8201de.json", "deck/p001-7ce251fe63.json", "deck/p002-09e8e591bb.json", "deck/p003-07997f53c5.json", "deck/p004-170caa5305.json", "deck/p005-f9f8ac0aef.json", "deck/p006-9eadba2a73.json", "deck/p007-10521e905e.json", "deck/p008-c465999f5d.json", "deck/p009-3474cab286.json", "deck/p010-ff09f4aaf2.json", "deck/p011-61122c7436.json", "deck/p012-07f9b2bd3f.json", "deck/p013-60190ae89e.json", "deck/p014-bdb0bf9de7.json", "deck/p015-6b258e511d.json", "deck/p016-925a96384e.json", "deck/p017-86e516e331.json", "deck/p018-c32df23344.json", "deck/p019-95183edeaa.json", "deck/p020-e220d9621a.json", "deck/p021-9459bf008d.json", "deck/p022-20e609cfa5.json", "deck/p023-588ad29f25.json", "deck/p024-4de1dc8fbf.json", "deck/p025-a38511619c.json", "deck/p026-f28c77fc1f.json", "deck/p027-71eae09b1a.json", "deck/p028-a997472d0f.json", "deck/p029-bcadfad3a6.json", "deck/p030-8ac8b45d00.json", "deck/p031-71803b22bb.json", "deck/p032-11c7d63e1f.json", "deck/p033-7af8c0706d.json"];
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
