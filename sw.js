// Crux Drills offline support (written by publish_site.py). Version: 3a2817d8e62c
const SHELL = "crux-shell-3a2817d8e62c";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-bf99b761bc.json", "deck/c001-df40464258.json", "deck/c002-9c91f25015.json", "deck/c003-7877329489.json", "deck/c004-646542a263.json", "deck/c005-413882476c.json", "deck/c006-7d4db92c20.json", "deck/c007-4ceffca3d4.json", "deck/c008-92b3c4636a.json", "deck/c009-5b29987606.json", "deck/c010-07ef4a9576.json", "deck/c011-74286d9e18.json", "deck/c012-be7ec7c286.json", "deck/c013-9494ed373b.json", "deck/c014-aedad14b1d.json", "deck/c015-a8b94d812e.json", "deck/c016-f824006c75.json", "deck/c017-26a0ebcd9e.json", "deck/c018-d1f668b7cc.json", "deck/c019-0695918a23.json", "deck/c020-abd9049198.json", "deck/c021-6e659ec3b5.json", "deck/c022-91760f2843.json", "deck/c023-dab0ccf3ad.json", "deck/c024-d40f32abbe.json", "deck/c025-f5bb8ad346.json", "deck/c026-5f6b8e2d91.json", "deck/c027-7ed8e18549.json", "deck/c028-cee1a6a94d.json", "deck/c029-055979c1ca.json", "deck/c030-17a2c853c6.json", "deck/c031-21e6a024a6.json", "deck/c032-8ebe2d8b5d.json", "deck/c033-7a3f8385d9.json", "deck/c034-f1364854fd.json", "deck/c035-49cda0956e.json", "deck/c036-0ca314e4b5.json", "deck/c037-35c67cfe82.json", "deck/c038-cead9663b6.json", "deck/c039-5fc3a2e1f3.json", "deck/c040-6b58be6517.json", "deck/c041-203f10542e.json", "deck/c042-58abd6e9e1.json", "deck/c043-f881c628fd.json", "deck/c044-f85708a885.json", "deck/c045-f87b8f43ed.json", "deck/c046-9c91b503ff.json", "deck/c047-9b6c1bf11d.json", "deck/c048-cee82931ac.json", "deck/c049-e53d86303d.json", "deck/c050-20f78a4db0.json", "deck/c051-1fb137aaa2.json", "deck/c052-00cdfdafe4.json", "deck/c053-eebf463656.json", "deck/c054-7e3fcabb47.json", "deck/c055-62e2a5bbb2.json", "deck/p000-786d2ef246.json", "deck/p001-fa1a427186.json", "deck/p002-1662bf0315.json", "deck/p003-b7889ef373.json", "deck/p004-592984a513.json", "deck/p005-12a23b1e8e.json", "deck/p006-00a8d92d35.json", "deck/p007-7363fc9a62.json", "deck/p008-7537a4885d.json", "deck/p009-13373941a4.json", "deck/p010-4caf8c14c9.json", "deck/p011-51e7dfc687.json", "deck/p012-c9ae344871.json", "deck/p013-fbf09d7494.json", "deck/p014-b2f17354e0.json", "deck/p015-f20e36fa1d.json", "deck/p016-2849468181.json", "deck/p017-141ee11bd8.json", "deck/p018-acee62bbd0.json", "deck/p019-5e474d16e9.json", "deck/p020-0e80ae2062.json", "deck/p021-8df31b9109.json", "deck/p022-250f50fd0d.json", "deck/p023-a944fff01d.json", "deck/p024-84d500ea99.json", "deck/p025-0ecff5dfb2.json", "deck/p026-ca4cd1a0c1.json", "deck/p027-cca233d182.json", "deck/p028-ebc2851078.json", "deck/p029-25fd3940a6.json", "deck/p030-3ed38d034c.json"];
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
