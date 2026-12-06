// Crux Drills offline support (written by publish_site.py). Version: cbc55d6bb7f1
const SHELL = "crux-shell-cbc55d6bb7f1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-1d27cd8eb5.json", "deck/c001-3b0f4748b3.json", "deck/c002-6837011987.json", "deck/c003-adb34f9cdf.json", "deck/c004-8252f11b3d.json", "deck/c005-9cfc9eee34.json", "deck/c006-0496c0530a.json", "deck/c007-6e5d60379c.json", "deck/c008-b1f5ce0743.json", "deck/c009-f4bada0e85.json", "deck/c010-83efb3d52a.json", "deck/c011-905ff8d8d1.json", "deck/c012-1e5c4df5c2.json", "deck/c013-071193ac81.json", "deck/c014-16e2475875.json", "deck/c015-65307d1729.json", "deck/c016-90d492cb5c.json", "deck/c017-93dc3d80a5.json", "deck/c018-c2a6977c59.json", "deck/c019-c143702bd8.json", "deck/c020-2f24d2f679.json", "deck/c021-37b88c278d.json", "deck/c022-d725b078d2.json", "deck/c023-c667f4c5cc.json", "deck/c024-e359f6243d.json", "deck/c025-aab17efcca.json", "deck/c026-1681552b59.json", "deck/c027-825808e567.json", "deck/c028-a0bafe68fc.json", "deck/c029-5afd4b5325.json", "deck/c030-6f8836e787.json", "deck/c031-5922c46e30.json", "deck/c032-13628d1f93.json", "deck/c033-5d284d8d32.json", "deck/c034-89be1b48cc.json", "deck/c035-8d37e7b40e.json", "deck/c036-9bae1334f0.json", "deck/c037-e9be0b6ced.json", "deck/c038-f2229bb40f.json", "deck/c039-336f764bdb.json", "deck/c040-4f7433ca09.json", "deck/c041-60be26b498.json", "deck/c042-ce22d6e759.json", "deck/c043-f91e4a0961.json", "deck/c044-d0a2234cef.json", "deck/c045-6170144088.json", "deck/c046-fd7bffeba5.json", "deck/c047-fa3601859c.json", "deck/c048-2ab9f0a94b.json", "deck/c049-a8b819492e.json", "deck/c050-019d44dbce.json", "deck/c051-27e4a2072b.json", "deck/c052-852cd0a9d0.json", "deck/c053-9675c5b17f.json", "deck/c054-359bc4bc39.json", "deck/c055-f5f66d2056.json", "deck/c056-8ccad66ef6.json", "deck/c057-d3648c2485.json", "deck/c058-b56aab89be.json", "deck/c059-8520e03877.json", "deck/c060-bc9604a649.json", "deck/c061-07328c876a.json", "deck/c062-ba0aa66905.json", "deck/c063-70abfec4e8.json", "deck/p000-3ada8ec3f4.json", "deck/p001-0eef5d3f6c.json", "deck/p002-4a9da85066.json", "deck/p003-f9b2c900ee.json", "deck/p004-cb5e7ef906.json", "deck/p005-8bbbb75c92.json", "deck/p006-d932c673b0.json", "deck/p007-620ba30e60.json", "deck/p008-b2412406f9.json", "deck/p009-c0cdad625a.json", "deck/p010-8b06457fe4.json", "deck/p011-e1e35d3d32.json", "deck/p012-eff4074119.json", "deck/p013-dcb8fd0781.json", "deck/p014-459cbe532f.json", "deck/p015-a6f95ee84a.json", "deck/p016-68e93df02b.json", "deck/p017-5cf72483ac.json", "deck/p018-8387260379.json", "deck/p019-d4fdc9bc5d.json", "deck/p020-405af23b6e.json", "deck/p021-3bd4e54635.json", "deck/p022-2915669457.json", "deck/p023-e85c39077b.json", "deck/p024-af40b6e89b.json", "deck/p025-be39ae5f00.json", "deck/p026-c2e60e06f1.json", "deck/p027-306691a33d.json", "deck/p028-3012938c0d.json", "deck/p029-589cb04ad1.json", "deck/p030-b174854365.json", "deck/p031-b80c981ae3.json", "deck/p032-cfed6eee7f.json", "deck/p033-503d81583e.json", "deck/p034-eca767ae04.json", "deck/p035-a62b42d16e.json", "deck/p036-d61cbc1966.json", "deck/p037-f953c144ac.json"];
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
