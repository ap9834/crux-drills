// Crux Drills offline support (written by publish_site.py). Version: f5c3f6728f28
const SHELL = "crux-shell-f5c3f6728f28";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-fc6a75703c.json", "deck/c001-098ce2a33e.json", "deck/c002-2cb7129c4a.json", "deck/c003-2bbb9ed9d7.json", "deck/c004-365192f38b.json", "deck/c005-8a4482906b.json", "deck/c006-4489cb16c0.json", "deck/c007-feab12d642.json", "deck/c008-01b841e946.json", "deck/c009-cf2c47033b.json", "deck/c010-3fc3ac0bad.json", "deck/c011-37075706ee.json", "deck/c012-f03cd6eaae.json", "deck/c013-63378310b8.json", "deck/c014-aacf27fe52.json", "deck/c015-89eca053f7.json", "deck/c016-c59cce2664.json", "deck/c017-9b10ac3139.json", "deck/c018-fecc7ad905.json", "deck/c019-af5aefdd68.json", "deck/c020-52af19d555.json", "deck/c021-fa139e951e.json", "deck/c022-845cabc555.json", "deck/c023-ab96549c71.json", "deck/c024-a4c3133ebd.json", "deck/c025-6f77834b3a.json", "deck/c026-48a55584e4.json", "deck/c027-693f31c240.json", "deck/c028-8443a890d1.json", "deck/c029-d29b6ce07e.json", "deck/c030-634ec11e56.json", "deck/c031-8c4164ec86.json", "deck/c032-ff77fe77b7.json", "deck/c033-1fe46debed.json", "deck/c034-fe69a1060f.json", "deck/c035-35ce3b249a.json", "deck/c036-e6934745b1.json", "deck/c037-68ea6b4b30.json", "deck/c038-77519e1642.json", "deck/c039-cc803e61aa.json", "deck/c040-eb1bc80e36.json", "deck/c041-b7e2d7afd0.json", "deck/c042-ecd77fcf16.json", "deck/c043-f3e4374e06.json", "deck/c044-f946cc3d16.json", "deck/c045-edcd6a7bd2.json", "deck/c046-889e87d5ed.json", "deck/c047-7acc987f28.json", "deck/c048-1774c27967.json", "deck/c049-c3acb4db17.json", "deck/c050-2ad3f79ea5.json", "deck/c051-1c6babb365.json", "deck/c052-1378d8525f.json", "deck/c053-28ad891f0a.json", "deck/c054-bf4c9b7680.json", "deck/c055-56ad9db434.json", "deck/c056-e365fa8fe5.json", "deck/c057-33407fb1b2.json", "deck/c058-f13edd7565.json", "deck/c059-42ebca966e.json", "deck/p000-28badd4a2b.json", "deck/p001-9f9306a9fb.json", "deck/p002-c4b4adf930.json", "deck/p003-423d543fcd.json", "deck/p004-126b2a2d12.json", "deck/p005-44786407bb.json", "deck/p006-7a6f2c60cb.json", "deck/p007-fa427c5f07.json", "deck/p008-3c1737c184.json", "deck/p009-4ec3c9f422.json", "deck/p010-7e6e9fbb4b.json", "deck/p011-c4804847b6.json", "deck/p012-d0fa7fc359.json", "deck/p013-d907be23d8.json", "deck/p014-fbd737daf9.json", "deck/p015-3e7779fbe5.json", "deck/p016-e680e36f34.json", "deck/p017-72b566dc1c.json", "deck/p018-d22121c2ae.json", "deck/p019-56acecac59.json", "deck/p020-b11f944089.json", "deck/p021-3d7a4fe08c.json", "deck/p022-cbd98af304.json", "deck/p023-097b2d777a.json", "deck/p024-e2bd9de5ee.json", "deck/p025-8d6a67b24e.json", "deck/p026-e7b229a8aa.json", "deck/p027-865645d88e.json", "deck/p028-de27df6ae6.json", "deck/p029-2c636d8cbf.json", "deck/p030-f425bee3c7.json", "deck/p031-9ff3c0c10b.json", "deck/p032-5dc57a3660.json", "deck/p033-92aff55c29.json", "deck/p034-7e3b103b1b.json"];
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
