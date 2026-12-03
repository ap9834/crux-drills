// Crux Drills offline support (written by publish_site.py). Version: 06921df564db
const SHELL = "crux-shell-06921df564db";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-89e61b1428.json", "deck/c001-a66fd8c625.json", "deck/c002-509188705f.json", "deck/c003-80b4992deb.json", "deck/c004-78f7bf93a3.json", "deck/c005-5c1009f0c6.json", "deck/c006-b9980b6bdc.json", "deck/c007-d0637bf691.json", "deck/c008-6a3605a0bc.json", "deck/c009-1238763966.json", "deck/c010-e4280e2ef8.json", "deck/c011-5417bab85a.json", "deck/c012-499f0b6564.json", "deck/c013-ffd44bd5d5.json", "deck/c014-0d81ad9825.json", "deck/c015-0a83f508e5.json", "deck/c016-0af739ed4a.json", "deck/c017-f35094a14f.json", "deck/c018-780e134a61.json", "deck/c019-102d42c4b1.json", "deck/c020-2d8d98421f.json", "deck/c021-f78b26bc58.json", "deck/c022-c0dec7badb.json", "deck/c023-79eb360cda.json", "deck/c024-72283fcbda.json", "deck/c025-7c2c88140e.json", "deck/c026-fec11bb26e.json", "deck/c027-ec0de36b32.json", "deck/c028-ec4c22f656.json", "deck/c029-94cf6309b2.json", "deck/c030-ee151efc98.json", "deck/c031-04694dd7e8.json", "deck/c032-e19435e0f8.json", "deck/c033-fc211547ac.json", "deck/c034-954158be2b.json", "deck/c035-3b81671909.json", "deck/c036-c0cc4fd57b.json", "deck/c037-5f302de81a.json", "deck/c038-94df88cbda.json", "deck/c039-9f09dc660a.json", "deck/c040-5275d88270.json", "deck/c041-71d349250b.json", "deck/c042-96f46f569c.json", "deck/c043-d96a549219.json", "deck/c044-8965ff56ed.json", "deck/c045-fae54a7620.json", "deck/c046-0c7ab748a4.json", "deck/c047-48b97e8f5e.json", "deck/c048-3c2d755e94.json", "deck/p000-5c835c4d75.json", "deck/p001-1f27f8223c.json", "deck/p002-ab8bc51f2e.json", "deck/p003-a74bc04588.json", "deck/p004-332b8f0f82.json", "deck/p005-070ed75784.json", "deck/p006-0f84c7961a.json", "deck/p007-434f15b8d2.json", "deck/p008-a895240e15.json", "deck/p009-5b2933ce8a.json", "deck/p010-a07ee60839.json", "deck/p011-43d8c873f2.json", "deck/p012-53de28e92f.json", "deck/p013-1758526e4f.json", "deck/p014-b16d56bcd5.json", "deck/p015-e14fa3d351.json", "deck/p016-e68f3e92fc.json", "deck/p017-8641c67084.json", "deck/p018-4a543774df.json", "deck/p019-e6a69d0786.json", "deck/p020-0d06ebe979.json", "deck/p021-51ee364416.json", "deck/p022-22b5e52875.json", "deck/p023-c1b7199b18.json", "deck/p024-ca7aa8faf3.json"];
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
