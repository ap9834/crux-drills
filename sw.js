// Crux Drills offline support (written by publish_site.py). Version: 69ee4648ceb4
const SHELL = "crux-shell-69ee4648ceb4";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6ca101e64d.json", "deck/c001-5f74971c9b.json", "deck/c002-cd4e226f39.json", "deck/c003-4bb13f9cc9.json", "deck/c004-f5455e3269.json", "deck/c005-0fc8527dca.json", "deck/c006-2f3e8d5f96.json", "deck/c007-06ccb43999.json", "deck/c008-830a79a34f.json", "deck/c009-51ee80d24c.json", "deck/c010-e543fc3d5a.json", "deck/c011-5e541a058e.json", "deck/c012-682c4a3880.json", "deck/c013-2741ceb46d.json", "deck/c014-fb6789b394.json", "deck/c015-8ab5aeb12d.json", "deck/c016-3c30326e40.json", "deck/c017-63311b8258.json", "deck/c018-5cabf7f138.json", "deck/c019-66a1ea55bb.json", "deck/c020-a915973f27.json", "deck/c021-56b8b34121.json", "deck/c022-3c5b48823c.json", "deck/c023-5fcf09931d.json", "deck/c024-9f22d78112.json", "deck/c025-83af586caa.json", "deck/c026-ffd1790ae5.json", "deck/c027-220c6ed845.json", "deck/c028-fbe8a97ac2.json", "deck/c029-2a34730864.json", "deck/c030-69c903e19c.json", "deck/c031-a74c1d8a0c.json", "deck/c032-e4e127b46e.json", "deck/c033-1223e0e3b4.json", "deck/c034-b9db20940c.json", "deck/c035-c86900f83a.json", "deck/c036-b1efcdcf8e.json", "deck/c037-beb0fd5d5d.json", "deck/c038-863bb079fc.json", "deck/c039-b0b0bb365c.json", "deck/c040-883158921e.json", "deck/c041-f51f48f58a.json", "deck/c042-909b7b228f.json", "deck/c043-2c7f59fc99.json", "deck/c044-3478eaf9ce.json", "deck/c045-b185fe95f2.json", "deck/c046-0ff0b58d0b.json", "deck/c047-a0b211572e.json", "deck/c048-c95915072e.json", "deck/c049-b700a5fa04.json", "deck/c050-48998690f5.json", "deck/c051-5faafa9d33.json", "deck/c052-1894233d01.json", "deck/p000-c6d976f8b7.json", "deck/p001-0564a76b49.json", "deck/p002-55746da53b.json", "deck/p003-d649ee33dc.json", "deck/p004-09036b2212.json", "deck/p005-7da8fbd211.json", "deck/p006-8334febd78.json", "deck/p007-3eed79fc0a.json", "deck/p008-7c92950646.json", "deck/p009-4a4e0019fa.json", "deck/p010-e12ea41430.json", "deck/p011-fe361d8257.json", "deck/p012-baa793e838.json", "deck/p013-5bccb22694.json", "deck/p014-d371a99dc1.json", "deck/p015-4d995ca22e.json", "deck/p016-c4f16144cc.json", "deck/p017-f76472d457.json", "deck/p018-d55493620c.json", "deck/p019-415c233b98.json", "deck/p020-e5669c79ec.json", "deck/p021-0d12fc8883.json", "deck/p022-d09d59b5ea.json", "deck/p023-65a7ed0c8c.json", "deck/p024-3f29a5bbde.json", "deck/p025-a6a209f976.json", "deck/p026-a7cba5059e.json", "deck/p027-7b4dc74de9.json"];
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
