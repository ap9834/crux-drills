// Crux Drills offline support (written by publish_site.py). Version: 4de16e95e27e
const SHELL = "crux-shell-4de16e95e27e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-eb25cc5529.json", "deck/c001-f28d19f95c.json", "deck/c002-3e8f874e5a.json", "deck/c003-d957a5cc82.json", "deck/c004-95da679498.json", "deck/c005-b6f57585fe.json", "deck/c006-0066938823.json", "deck/c007-388ea19d3c.json", "deck/c008-5f04e1d623.json", "deck/c009-6177a919f5.json", "deck/c010-651f439967.json", "deck/c011-ffffa54489.json", "deck/c012-8c2aa7a5fb.json", "deck/c013-9cd184a479.json", "deck/c014-6f1cdb04fa.json", "deck/c015-64142e4f54.json", "deck/c016-77d2bbce4d.json", "deck/c017-c482bd99c6.json", "deck/c018-03c45f3ba4.json", "deck/c019-7c4d226f69.json", "deck/c020-9d6ec447b4.json", "deck/c021-63fa79344e.json", "deck/c022-86cb70e82a.json", "deck/c023-bd4acdd8c3.json", "deck/c024-90ab03a2ca.json", "deck/c025-647bcf30ca.json", "deck/c026-db4b97e880.json", "deck/c027-12f42c4ab9.json", "deck/c028-3e8bb051f7.json", "deck/c029-5ab7b28906.json", "deck/c030-1fe4353b9c.json", "deck/c031-c557b78339.json", "deck/c032-d30559dae6.json", "deck/c033-3897a832a8.json", "deck/c034-10df1389ee.json", "deck/c035-505a7196d0.json", "deck/c036-c5b427c3bc.json", "deck/c037-7e1409cab1.json", "deck/c038-50afd88d81.json", "deck/c039-59eef774ff.json", "deck/c040-3af9a45169.json", "deck/c041-75a23af62c.json", "deck/c042-eec0cfb7be.json", "deck/c043-f80a868ddf.json", "deck/c044-8364b78d06.json", "deck/c045-ea16b6b3bc.json", "deck/c046-ed887d9983.json", "deck/c047-8a7963dc22.json", "deck/c048-b39fe91863.json", "deck/c049-4430c4de55.json", "deck/p000-85f7e462c9.json", "deck/p001-73d82e44d5.json", "deck/p002-3012e5610c.json", "deck/p003-d40cc8fada.json", "deck/p004-53a9dd23f0.json", "deck/p005-c2d98e4bc9.json", "deck/p006-a94b406c84.json", "deck/p007-877782742e.json", "deck/p008-e8b8ab04c4.json", "deck/p009-4c46bcc604.json", "deck/p010-b73566911c.json", "deck/p011-3ce8ab700c.json", "deck/p012-10efb16e40.json", "deck/p013-635db4b8c9.json", "deck/p014-8f3ba116df.json", "deck/p015-773d25752b.json", "deck/p016-1baaba28e4.json", "deck/p017-71438eec0c.json", "deck/p018-397702b73a.json", "deck/p019-549a69d89d.json", "deck/p020-fb2ae222ba.json", "deck/p021-b690fa64d5.json", "deck/p022-5b0c5e36c6.json", "deck/p023-5b269db505.json", "deck/p024-f99cfc7a7c.json", "deck/p025-3d14a0322b.json"];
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
