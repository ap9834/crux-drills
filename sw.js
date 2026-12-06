// Crux Drills offline support (written by publish_site.py). Version: 5107d0582dfa
const SHELL = "crux-shell-5107d0582dfa";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0076bc43fd.json", "deck/c001-3f48b368b5.json", "deck/c002-fc123cd126.json", "deck/c003-a0c39671ee.json", "deck/c004-7efd4610f3.json", "deck/c005-3c55e38da9.json", "deck/c006-e1705f09ad.json", "deck/c007-40569b5a93.json", "deck/c008-de9b59b1a8.json", "deck/c009-718b547989.json", "deck/c010-9cf0045cda.json", "deck/c011-507afa592d.json", "deck/c012-76a9bc448a.json", "deck/c013-d6d87c3a3f.json", "deck/c014-b8ae19fc6b.json", "deck/c015-f04f8ce3cc.json", "deck/c016-8bf5aeea04.json", "deck/c017-c004381ce1.json", "deck/c018-71912a3594.json", "deck/c019-d52560aaa7.json", "deck/c020-091d061e29.json", "deck/c021-82c736f28b.json", "deck/c022-d803ef1071.json", "deck/c023-2eed9a6ec5.json", "deck/c024-d36260f6b2.json", "deck/c025-b5f9c9481c.json", "deck/c026-7f5c086ea0.json", "deck/c027-46863ed536.json", "deck/c028-b845faa0e6.json", "deck/c029-6d4b8416ff.json", "deck/c030-722717d1ad.json", "deck/c031-d63f5ec1bf.json", "deck/c032-709c8463e2.json", "deck/c033-2450fe4ab9.json", "deck/c034-4c1e0fc233.json", "deck/c035-a1dde19acb.json", "deck/c036-ea2e732be0.json", "deck/c037-cd22b816af.json", "deck/c038-057429a786.json", "deck/c039-7b7f24f5e6.json", "deck/c040-03f3b837fc.json", "deck/c041-4dad5e37f5.json", "deck/c042-a0120ce958.json", "deck/c043-82d349815a.json", "deck/c044-94bc0661f7.json", "deck/c045-d5e219b2d7.json", "deck/c046-3ae67832d6.json", "deck/c047-e3c35509ea.json", "deck/c048-f3d5ea8dd9.json", "deck/c049-f7124afb76.json", "deck/c050-636897d2e1.json", "deck/c051-a1a604f7eb.json", "deck/c052-5d592a394f.json", "deck/c053-72567c2175.json", "deck/c054-f6676f51a7.json", "deck/c055-a8fe6e820d.json", "deck/c056-dc28a90b4d.json", "deck/c057-b66087c073.json", "deck/c058-2b18c92811.json", "deck/c059-c2cb3a4e60.json", "deck/c060-5620ef9549.json", "deck/p000-1cb4a0422b.json", "deck/p001-30790ee832.json", "deck/p002-bb815d9221.json", "deck/p003-a3866d6eb7.json", "deck/p004-a7e077883f.json", "deck/p005-cd299147d6.json", "deck/p006-a054fe63f7.json", "deck/p007-e59fb09997.json", "deck/p008-19821727e3.json", "deck/p009-25428f4695.json", "deck/p010-4076ad8794.json", "deck/p011-28018077b6.json", "deck/p012-37dec3dba0.json", "deck/p013-cba2bab327.json", "deck/p014-60b26ba85f.json", "deck/p015-6c20d16e3c.json", "deck/p016-2ff2e998e5.json", "deck/p017-f3df2753be.json", "deck/p018-2bc2d902b2.json", "deck/p019-ba14bc23fa.json", "deck/p020-7c8bd80a11.json", "deck/p021-f5a360c761.json", "deck/p022-eb3fba3e6d.json", "deck/p023-d67e105eba.json", "deck/p024-06cd2d963c.json", "deck/p025-6aa10875d4.json", "deck/p026-cd05b3e0e7.json", "deck/p027-74aba16514.json", "deck/p028-490cf0830a.json", "deck/p029-f5bde1f773.json", "deck/p030-b87f79c510.json", "deck/p031-08c315e664.json", "deck/p032-fec50dab4a.json", "deck/p033-4ef686e9e9.json", "deck/p034-2fe422ae0d.json"];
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
