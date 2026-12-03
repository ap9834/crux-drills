// Crux Drills offline support (written by publish_site.py). Version: 1398868cb707
const SHELL = "crux-shell-1398868cb707";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-15d77f1c4a.json", "deck/c001-fd6845fec9.json", "deck/c002-e7d78738ce.json", "deck/c003-e02cfeafbd.json", "deck/c004-c4903686fd.json", "deck/c005-e20f87fea2.json", "deck/c006-7a1f67f66d.json", "deck/c007-f5394abb93.json", "deck/c008-bf633ea1f2.json", "deck/c009-53a8b711c6.json", "deck/c010-1baace923e.json", "deck/c011-e1e7d5b736.json", "deck/c012-86490e007d.json", "deck/c013-61c8b0ad0c.json", "deck/c014-cb8e80bee7.json", "deck/c015-fd69918e59.json", "deck/c016-f0d8911341.json", "deck/c017-0e53a665f3.json", "deck/c018-a862c7a953.json", "deck/c019-6e8fedbb2a.json", "deck/c020-b2744771c6.json", "deck/c021-6d83751b43.json", "deck/c022-909a2887b5.json", "deck/c023-d5c5c11d89.json", "deck/c024-b57177ed52.json", "deck/c025-26b477944a.json", "deck/c026-69ce2d71e8.json", "deck/c027-ee206407a4.json", "deck/c028-d31f82ea97.json", "deck/c029-93d21ef387.json", "deck/c030-e3624d1a5c.json", "deck/c031-f7a50d76f7.json", "deck/c032-9b1cd7e1c2.json", "deck/c033-07d17274ab.json", "deck/c034-d337fcefa4.json", "deck/c035-ad5c9b4e20.json", "deck/c036-e59fb62c3a.json", "deck/c037-5201cd9e4c.json", "deck/c038-9fd379b05e.json", "deck/c039-a279f98180.json", "deck/c040-829ad47cb6.json", "deck/c041-9dfdc39501.json", "deck/c042-17ff6c0506.json", "deck/c043-b2cc3cf91a.json", "deck/c044-635397061c.json", "deck/c045-312ba61bd5.json", "deck/c046-956b4ef8f0.json", "deck/c047-93867d9df2.json", "deck/c048-223e680834.json", "deck/c049-ecd5397511.json", "deck/p000-6c9cee9ab6.json", "deck/p001-a2dcf4ca45.json", "deck/p002-3f83c54f9d.json", "deck/p003-40f1e3bb37.json", "deck/p004-088fe139e7.json", "deck/p005-8914d24a4a.json", "deck/p006-6cf05ebf63.json", "deck/p007-877782742e.json", "deck/p008-ffc8a863eb.json", "deck/p009-8d209f4503.json", "deck/p010-5c818a423f.json", "deck/p011-2d19a8a358.json", "deck/p012-4bb6f72078.json", "deck/p013-13553d0b2c.json", "deck/p014-6765a8e2c3.json", "deck/p015-890ac1759d.json", "deck/p016-a8e12ff9a6.json", "deck/p017-71438eec0c.json", "deck/p018-1721b4579b.json", "deck/p019-43fab1591a.json", "deck/p020-8134bccdfb.json", "deck/p021-57208e6db1.json", "deck/p022-6cac86bb51.json", "deck/p023-3f269cf3cd.json", "deck/p024-ad879e0ae7.json"];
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
