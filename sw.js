// Crux Drills offline support (written by publish_site.py). Version: 8a965b7ca4e8
const SHELL = "crux-shell-8a965b7ca4e8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8b64e7e498.json", "deck/c001-673a2a0f6c.json", "deck/c002-fda55f9cf6.json", "deck/c003-b0d020f984.json", "deck/c004-1359b998b7.json", "deck/c005-2f6249b3b1.json", "deck/c006-cbb0a22382.json", "deck/c007-473006bae3.json", "deck/c008-da5045d741.json", "deck/c009-4f1ab3e32b.json", "deck/c010-921ae3e3a7.json", "deck/c011-dee85ddf3d.json", "deck/c012-6f2d161399.json", "deck/c013-00ccbc2251.json", "deck/c014-281c59af50.json", "deck/c015-d672a4296b.json", "deck/c016-8fcadc9d04.json", "deck/c017-d3ac201caa.json", "deck/c018-1d48335f45.json", "deck/c019-4c4fa33299.json", "deck/c020-ffd9c57e00.json", "deck/c021-636e4b78de.json", "deck/c022-01095563ce.json", "deck/c023-3ed89cb7a2.json", "deck/c024-e752e3302b.json", "deck/c025-7d1c2a0fbf.json", "deck/c026-653ef10702.json", "deck/c027-b590341951.json", "deck/c028-9cbb9169ba.json", "deck/c029-4a32411057.json", "deck/c030-875df7ac21.json", "deck/c031-4f96773c54.json", "deck/c032-2fc02efc41.json", "deck/c033-b00b3c5f83.json", "deck/c034-8cb5698627.json", "deck/c035-e7868938e6.json", "deck/c036-bf20e198c4.json", "deck/c037-3d9bd0a1a0.json", "deck/c038-53e23ec5ae.json", "deck/c039-ab16593c16.json", "deck/c040-93918086a9.json", "deck/c041-25416f058a.json", "deck/c042-4b5c83d8ca.json", "deck/p000-e8afdfbaec.json", "deck/p001-d15449c1f2.json", "deck/p002-144ca9f3cf.json", "deck/p003-e8e37aaa19.json", "deck/p004-c65449f719.json", "deck/p005-961d9f68a3.json", "deck/p006-8d69792d04.json", "deck/p007-b6df15d0fc.json", "deck/p008-a46a945b57.json", "deck/p009-12556d2dd3.json", "deck/p010-d3dbe79acd.json", "deck/p011-e4938c2de2.json", "deck/p012-1fce854596.json", "deck/p013-37d0f9a0cc.json", "deck/p014-5cac893ac5.json", "deck/p015-8d5e990a28.json", "deck/p016-cead889373.json", "deck/p017-356cd5480b.json", "deck/p018-f6db307f5a.json"];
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
