// Crux Drills offline support (written by publish_site.py). Version: e87f2c9e1a5a
const SHELL = "crux-shell-e87f2c9e1a5a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7be061e2dc.json", "deck/c001-ace2a087ae.json", "deck/c002-922dd2b741.json", "deck/c003-4e16cbe501.json", "deck/c004-5b0e23ff27.json", "deck/c005-238bce1b93.json", "deck/c006-46bcf3874d.json", "deck/c007-c728e73f0d.json", "deck/c008-8544cd9ed8.json", "deck/c009-542a1e8335.json", "deck/c010-00acd8bc47.json", "deck/c011-abb9ce5d12.json", "deck/c012-2e7df603f0.json", "deck/c013-f2dbd12227.json", "deck/c014-9f18903cf8.json", "deck/c015-2cd2733ad5.json", "deck/c016-89071f4e15.json", "deck/c017-c52eb2e3a5.json", "deck/c018-323a238559.json", "deck/c019-d736973e21.json", "deck/c020-6fe6be5c06.json", "deck/c021-e667f2d2d2.json", "deck/c022-7086a478d5.json", "deck/c023-2bcbd6f6cc.json", "deck/c024-0b88cc121c.json", "deck/c025-d9066d6b25.json", "deck/c026-5cd65a1aee.json", "deck/c027-a63e606725.json", "deck/c028-f17737cab0.json", "deck/c029-f14d492c37.json", "deck/c030-4d006de8a3.json", "deck/c031-f7799dc1aa.json", "deck/c032-2829bbf26f.json", "deck/c033-2938491203.json", "deck/c034-b942d30015.json", "deck/c035-c7bf143277.json", "deck/c036-dcd45747fa.json", "deck/c037-93d1eacde8.json", "deck/c038-abffb2520a.json", "deck/c039-42fc173fe6.json", "deck/c040-e83ee31ae2.json", "deck/c041-25f3859b73.json", "deck/c042-ff2f36349f.json", "deck/c043-39388874f3.json", "deck/c044-f5386d7c16.json", "deck/c045-8b1f15ce7a.json", "deck/c046-ff47123921.json", "deck/c047-1f908cd17f.json", "deck/c048-2ad1e8df7d.json", "deck/c049-6d2ddb6ab8.json", "deck/c050-6d59b88c81.json", "deck/c051-17d8c3afd6.json", "deck/c052-b2889ee17a.json", "deck/c053-2f62f9a8df.json", "deck/c054-d51ae99e69.json", "deck/c055-8b488852af.json", "deck/c056-138071a63f.json", "deck/c057-ca48df9148.json", "deck/c058-76955221df.json", "deck/c059-d05a37e383.json", "deck/c060-8fb6ed2bf1.json", "deck/c061-fc2366ffda.json", "deck/c062-381a2c7808.json", "deck/c063-55966cd2c4.json", "deck/c064-0b105f5de6.json", "deck/c065-9a11ee69b7.json", "deck/c066-69452d2929.json", "deck/c067-b997bc7ca7.json", "deck/p000-e8c0494e2d.json", "deck/p001-4b33921ed5.json", "deck/p002-503fe05a95.json", "deck/p003-b64d26cb8b.json", "deck/p004-faeb86f262.json", "deck/p005-46a306450a.json", "deck/p006-8342c457ee.json", "deck/p007-1789f73280.json", "deck/p008-95aa5dfd57.json", "deck/p009-548292e50c.json", "deck/p010-aa328aeb07.json", "deck/p011-ab74336d22.json", "deck/p012-0496ffdf28.json", "deck/p013-df545a0bac.json", "deck/p014-31a707b466.json", "deck/p015-5a1b282c2c.json", "deck/p016-e52964dbf1.json", "deck/p017-c9662462c7.json", "deck/p018-ce36681220.json", "deck/p019-bde7fea034.json", "deck/p020-cdb0f299c0.json", "deck/p021-382cb85154.json", "deck/p022-e0c8908771.json", "deck/p023-b6dde19518.json", "deck/p024-1506597ab6.json", "deck/p025-540d6bc61f.json", "deck/p026-d76e32ac04.json", "deck/p027-7404aa8660.json", "deck/p028-1122b21872.json", "deck/p029-af3fbc8eaa.json", "deck/p030-3f44039aa3.json", "deck/p031-1cc28eeb61.json", "deck/p032-b02bb991d8.json", "deck/p033-c7b7ca672d.json", "deck/p034-efb15cc1cb.json", "deck/p035-77ac8a6449.json", "deck/p036-b423ce255c.json", "deck/p037-0cb6ef29ab.json", "deck/p038-c67d3a4851.json", "deck/p039-ca69b0ebc2.json", "deck/p040-064f9f3550.json", "deck/p041-86de06b984.json"];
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
