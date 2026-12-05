// Crux Drills offline support (written by publish_site.py). Version: b819d6a70676
const SHELL = "crux-shell-b819d6a70676";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-45c47d3cef.json", "deck/c001-22e2f7a53d.json", "deck/c002-0978f8ba53.json", "deck/c003-114f26cc1a.json", "deck/c004-da93d7970f.json", "deck/c005-dc2d3e7a06.json", "deck/c006-88a3787dd4.json", "deck/c007-40acafddc2.json", "deck/c008-dd88facd70.json", "deck/c009-95b8923378.json", "deck/c010-c543e1e5f5.json", "deck/c011-e57b3b782a.json", "deck/c012-f298d1ba8e.json", "deck/c013-3dfc5a7c7d.json", "deck/c014-2add368964.json", "deck/c015-faf8ebe1a4.json", "deck/c016-9ad7f5e06b.json", "deck/c017-c4e99099c7.json", "deck/c018-6ee0c1e6c2.json", "deck/c019-19f6ffb016.json", "deck/c020-cefa90e863.json", "deck/c021-ea0b0efcb8.json", "deck/c022-c845157279.json", "deck/c023-7b09e0ed47.json", "deck/c024-cf5aa6c7a9.json", "deck/c025-0c89c2d46a.json", "deck/c026-f1be644999.json", "deck/c027-94a766e143.json", "deck/c028-17503b866d.json", "deck/c029-cf9be1aa5c.json", "deck/c030-761a055653.json", "deck/c031-089f28d849.json", "deck/c032-224f26b44d.json", "deck/c033-cf84a65a66.json", "deck/c034-ab582ab622.json", "deck/c035-9661a66e77.json", "deck/c036-62c442cc4b.json", "deck/c037-dca1a35ad0.json", "deck/c038-8e120564ef.json", "deck/c039-92609d705f.json", "deck/c040-1b5626b920.json", "deck/c041-a4276ec7b2.json", "deck/c042-891a23f34d.json", "deck/c043-5120b75777.json", "deck/c044-63c9ad2fab.json", "deck/c045-cbe88e5342.json", "deck/c046-a387ddf9f5.json", "deck/c047-62ef824a07.json", "deck/c048-31a33e51b3.json", "deck/c049-e00408cdbf.json", "deck/c050-99540614a1.json", "deck/c051-8d4255961b.json", "deck/c052-d0d8f5a7e3.json", "deck/c053-92edb9a40a.json", "deck/c054-a053b45055.json", "deck/c055-b67d5782a2.json", "deck/c056-761a1c335c.json", "deck/p000-3387819d0f.json", "deck/p001-83d7a8d02f.json", "deck/p002-0f7cb82139.json", "deck/p003-dc73b44bb6.json", "deck/p004-1bc4c0a0f9.json", "deck/p005-17403ccec1.json", "deck/p006-65a5463561.json", "deck/p007-4f5a0231f1.json", "deck/p008-4d2a0d3cfb.json", "deck/p009-bc1cb86352.json", "deck/p010-f75ffba077.json", "deck/p011-309c0b6518.json", "deck/p012-154342f651.json", "deck/p013-25a5b4b509.json", "deck/p014-89497746c6.json", "deck/p015-0d5b17cc83.json", "deck/p016-78dfe1fd79.json", "deck/p017-8c7f7ecfb3.json", "deck/p018-a82f7531aa.json", "deck/p019-9559c55a92.json", "deck/p020-5aafd485f3.json", "deck/p021-c118516837.json", "deck/p022-cee7afb78f.json", "deck/p023-d05c8845fd.json", "deck/p024-105c4e2c68.json", "deck/p025-a7c8231500.json", "deck/p026-065f93dbf7.json", "deck/p027-59542c21a8.json", "deck/p028-26654c07e7.json", "deck/p029-93893de5f9.json", "deck/p030-f6bb0143da.json", "deck/p031-efa204857a.json"];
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
