// Crux Drills offline support (written by publish_site.py). Version: a55cde50ed73
const SHELL = "crux-shell-a55cde50ed73";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-44c2adffa6.json", "deck/c001-c75b2ba2c7.json", "deck/c002-45610aed47.json", "deck/c003-a911fc6aff.json", "deck/c004-a5af3e1d99.json", "deck/c005-06aa641b3e.json", "deck/c006-3ccd801d21.json", "deck/c007-a20e6d9522.json", "deck/c008-6235a4d391.json", "deck/c009-380351f15a.json", "deck/c010-5593acd323.json", "deck/c011-704a7da0ca.json", "deck/c012-c224e030f9.json", "deck/c013-4ebd7000f0.json", "deck/c014-fb4449e8a2.json", "deck/c015-f09e7a8aac.json", "deck/c016-0b8a88f8db.json", "deck/c017-9c7b32a217.json", "deck/c018-8198a02296.json", "deck/c019-7073311471.json", "deck/c020-74cca45a61.json", "deck/c021-66a9901a8a.json", "deck/c022-ba646d4797.json", "deck/c023-598e4e3507.json", "deck/c024-3c19e913e1.json", "deck/c025-583d638fee.json", "deck/c026-6e1535ee77.json", "deck/c027-aa7ade8d07.json", "deck/c028-b21149e82a.json", "deck/c029-fae47ecc06.json", "deck/c030-d4e84be8ab.json", "deck/c031-9c86707e9a.json", "deck/c032-a5e2686b81.json", "deck/c033-c4dcabe33f.json", "deck/c034-c9cb6f5735.json", "deck/c035-8eab9d1c00.json", "deck/c036-6e773b86de.json", "deck/c037-65900f5fbd.json", "deck/c038-45ac0ca50a.json", "deck/c039-668a0abdbd.json", "deck/c040-1d3b5e3f33.json", "deck/c041-ae858c81d5.json", "deck/c042-6ce486ce77.json", "deck/c043-0445d9977a.json", "deck/c044-472c1b86d2.json", "deck/c045-d32aa636cf.json", "deck/c046-3a437a4b97.json", "deck/p000-2b2de41e2e.json", "deck/p001-dc6baace5f.json", "deck/p002-8609c22ebe.json", "deck/p003-7d59487fb7.json", "deck/p004-cacdf4cfca.json", "deck/p005-59935978d4.json", "deck/p006-95ad405374.json", "deck/p007-ec352ed3b6.json", "deck/p008-261cb462b3.json", "deck/p009-0445ec5bad.json", "deck/p010-b85ab8d1e6.json", "deck/p011-4c61c7a244.json", "deck/p012-b0aaad7837.json", "deck/p013-3fac30aeeb.json", "deck/p014-d249f774f4.json", "deck/p015-1669a266ee.json", "deck/p016-cdec8e00e8.json", "deck/p017-829a4b94cc.json", "deck/p018-11fa78fc1b.json", "deck/p019-3f6b1c3ce8.json", "deck/p020-617ed8b4e1.json", "deck/p021-80bf3a0a8a.json", "deck/p022-5a6d0a9007.json"];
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
