// Crux Drills offline support (written by publish_site.py). Version: 1ff7c90a52af
const SHELL = "crux-shell-1ff7c90a52af";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-35c51e573a.json", "deck/c001-9de729d253.json", "deck/c002-a28d8a4a74.json", "deck/c003-aba3efcc73.json", "deck/c004-875b5751ab.json", "deck/c005-517b696217.json", "deck/c006-0978a6a9f2.json", "deck/c007-680efcba04.json", "deck/c008-e6c223318c.json", "deck/c009-e0e81a14e6.json", "deck/c010-04db87832f.json", "deck/c011-ef57419d42.json", "deck/c012-92175a94ca.json", "deck/c013-3b5c657558.json", "deck/c014-83471718db.json", "deck/c015-04e6059e59.json", "deck/c016-ae328566c9.json", "deck/c017-1ea940f6a9.json", "deck/c018-6bc5a2050f.json", "deck/c019-fd1688ac3c.json", "deck/c020-40acdb6329.json", "deck/c021-0a572259ae.json", "deck/c022-f6ceb3032f.json", "deck/c023-f6e861e2f4.json", "deck/c024-ab441ed2ca.json", "deck/c025-d9a439c7d3.json", "deck/c026-cf4ab4d719.json", "deck/c027-76cbd7da6e.json", "deck/c028-73eff1894b.json", "deck/c029-e44bc088fb.json", "deck/c030-6e10f3caee.json", "deck/c031-5222b6d1a4.json", "deck/c032-0728f9eea3.json", "deck/c033-0bf8841467.json", "deck/c034-34acccbb6f.json", "deck/c035-ebb13f0542.json", "deck/c036-ba29fca607.json", "deck/c037-3b1ff03200.json", "deck/c038-5a7ec77c8e.json", "deck/c039-b6dc29b6bb.json", "deck/c040-0ddc7bd0a3.json", "deck/p000-0f38a23adb.json", "deck/p001-3fb1d9b691.json", "deck/p002-ff00eb1f21.json", "deck/p003-0cc6a8268f.json", "deck/p004-62997a5451.json", "deck/p005-45803db2f0.json", "deck/p006-69dd4fcbed.json", "deck/p007-999ecd73ff.json", "deck/p008-37f93ff382.json", "deck/p009-8073599b98.json", "deck/p010-3e1852a6d2.json", "deck/p011-91a59741ba.json", "deck/p012-20537186eb.json", "deck/p013-eb8592f566.json", "deck/p014-4169596e96.json", "deck/p015-c9f8208b47.json", "deck/p016-68810fdda8.json"];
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
