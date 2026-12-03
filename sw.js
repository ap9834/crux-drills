// Crux Drills offline support (written by publish_site.py). Version: 7e0785d0d124
const SHELL = "crux-shell-7e0785d0d124";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-596a0138c6.json", "deck/c001-a3f864bb57.json", "deck/c002-7ebd4745fc.json", "deck/c003-89cad1ed89.json", "deck/c004-f512e4e5aa.json", "deck/c005-6e64f4b34c.json", "deck/c006-ee04f3d43b.json", "deck/c007-42c5e5793a.json", "deck/c008-6330a7ab03.json", "deck/c009-359ef23a91.json", "deck/c010-2d3c962723.json", "deck/c011-39626b8b7c.json", "deck/c012-72feb3fc5b.json", "deck/c013-3d4df438bc.json", "deck/c014-e20afed4b7.json", "deck/c015-2fc752c418.json", "deck/c016-75126461fe.json", "deck/c017-a8caa2bbc6.json", "deck/c018-f5554e43dc.json", "deck/c019-adf33d9d79.json", "deck/c020-1208aa66e8.json", "deck/c021-c6a9cc307d.json", "deck/c022-233a1b4a98.json", "deck/c023-e0ee800fb6.json", "deck/c024-b5d569f16f.json", "deck/c025-e3dc364869.json", "deck/c026-7df0fe15b3.json", "deck/c027-a1f8474347.json", "deck/c028-6d03b3fb60.json", "deck/c029-7adaf2e121.json", "deck/c030-05eaa311a2.json", "deck/c031-489c8201b0.json", "deck/c032-150d426e50.json", "deck/c033-93c04eb9e1.json", "deck/c034-291d557567.json", "deck/c035-09d377bd88.json", "deck/c036-a3cb00c953.json", "deck/c037-e7935ef23d.json", "deck/c038-cf973d085f.json", "deck/c039-12dee76a62.json", "deck/c040-738db8aecb.json", "deck/c041-5d887041f4.json", "deck/c042-2fe8c991a9.json", "deck/c043-9a9827a1db.json", "deck/c044-8528c582c8.json", "deck/c045-9a1bd2129b.json", "deck/c046-3a4d3582de.json", "deck/c047-d845049db9.json", "deck/c048-c7670775c8.json", "deck/p000-18539ee57b.json", "deck/p001-b76e4f0541.json", "deck/p002-976904f4d9.json", "deck/p003-be0a7ccd58.json", "deck/p004-4474db8d2f.json", "deck/p005-6dcf660f06.json", "deck/p006-c3c00b2dac.json", "deck/p007-d22e5076e0.json", "deck/p008-e3842b248b.json", "deck/p009-610731473e.json", "deck/p010-9a5abfe323.json", "deck/p011-c640ee72e9.json", "deck/p012-0c1f7c1848.json", "deck/p013-73401d2618.json", "deck/p014-72ddc263b6.json", "deck/p015-73b6bb5502.json", "deck/p016-456b1b88da.json", "deck/p017-94c1be576d.json", "deck/p018-465b87c156.json", "deck/p019-2095160957.json", "deck/p020-8c7e0552c6.json", "deck/p021-7c804a929c.json", "deck/p022-9d7a15f889.json", "deck/p023-5f3e244f27.json"];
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
