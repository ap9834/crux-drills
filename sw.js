// Crux Drills offline support (written by publish_site.py). Version: c1e3d46d8520
const SHELL = "crux-shell-c1e3d46d8520";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-34b0779311.json", "deck/c001-f46551e23d.json", "deck/c002-834243fb19.json", "deck/c003-5956b89248.json", "deck/c004-122f3a2867.json", "deck/c005-9de9862a5f.json", "deck/c006-6a2c612878.json", "deck/c007-414468fd17.json", "deck/c008-3ca050b538.json", "deck/c009-6cd53daada.json", "deck/c010-59c65e71cb.json", "deck/c011-f63396eef6.json", "deck/c012-5f5ed3fd4d.json", "deck/c013-ce50ca067e.json", "deck/c014-1651107961.json", "deck/c015-d4c864c80e.json", "deck/c016-1cbfea1188.json", "deck/c017-5be09e41e1.json", "deck/c018-14b0d7fb10.json", "deck/c019-22b6dd95d3.json", "deck/c020-e4086fae3b.json", "deck/c021-8841f2a92e.json", "deck/c022-32706c9c0d.json", "deck/c023-68ec9b24a6.json", "deck/c024-b614f9a6aa.json", "deck/c025-feca80803d.json", "deck/c026-c699547b41.json", "deck/c027-ab63dd0fce.json", "deck/c028-6f3146b254.json", "deck/c029-048f890327.json", "deck/c030-1e8cc58c4a.json", "deck/c031-4940c2be66.json", "deck/c032-f17716db8f.json", "deck/c033-6fbe8d1931.json", "deck/c034-bbe2397ae8.json", "deck/c035-2b375eb23e.json", "deck/c036-cd60f7304f.json", "deck/c037-23e72490dc.json", "deck/c038-0b537e8954.json", "deck/c039-0e87297e89.json", "deck/c040-da15fefd2c.json", "deck/c041-b2b3883024.json", "deck/c042-93f3ace108.json", "deck/c043-8acaef1227.json", "deck/c044-8cedad3e87.json", "deck/c045-7e0165d065.json", "deck/c046-c010162fec.json", "deck/p000-e030c4ec6f.json", "deck/p001-6ef3707fb8.json", "deck/p002-5664706dcd.json", "deck/p003-dadae929a9.json", "deck/p004-6bb2cf904c.json", "deck/p005-fe871c5926.json", "deck/p006-9b1b300421.json", "deck/p007-6941471c23.json", "deck/p008-c70e845ee0.json", "deck/p009-944877b760.json", "deck/p010-b0f8839822.json", "deck/p011-3728c8a8f6.json", "deck/p012-fafaca7643.json", "deck/p013-d2cc4e0a2a.json", "deck/p014-e4aca1e4a6.json", "deck/p015-0026b1f5d1.json", "deck/p016-cf4d5199ed.json", "deck/p017-eacc81ae9e.json", "deck/p018-6096792ee4.json", "deck/p019-36b77e5453.json", "deck/p020-e227698b39.json", "deck/p021-2ab83954c3.json"];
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
