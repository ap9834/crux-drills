// Crux Drills offline support (written by publish_site.py). Version: b2b94947304d
const SHELL = "crux-shell-b2b94947304d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cfeef24d30.json", "deck/c001-3066fdf59d.json", "deck/c002-cf7507976e.json", "deck/c003-2b268afbcd.json", "deck/c004-cb4b4cf776.json", "deck/c005-f52b08419f.json", "deck/c006-8d65fa439c.json", "deck/c007-d042b2ba30.json", "deck/c008-ca06c5f060.json", "deck/c009-aeb26d4bd5.json", "deck/c010-3fb6c87f37.json", "deck/c011-59e11f6ec8.json", "deck/c012-9413828247.json", "deck/c013-92007d3dd9.json", "deck/c014-b675457580.json", "deck/c015-cba7e15271.json", "deck/c016-a03d70949c.json", "deck/c017-1b8515ca58.json", "deck/c018-da54f94517.json", "deck/c019-af42c93e0e.json", "deck/c020-30e262f709.json", "deck/c021-96376f58d0.json", "deck/c022-d26dfae89b.json", "deck/c023-8117f69ac6.json", "deck/c024-5369ab37ff.json", "deck/c025-c68fe56629.json", "deck/c026-17b5cf5522.json", "deck/c027-ad46af0fa9.json", "deck/c028-75feb3aa1f.json", "deck/c029-c72d9a71f8.json", "deck/c030-6f6d389bb4.json", "deck/c031-e0a78cbb14.json", "deck/c032-eb04588efb.json", "deck/c033-687167b27b.json", "deck/c034-699031d968.json", "deck/c035-7a82fbebc9.json", "deck/c036-2b90fe5911.json", "deck/c037-6d6baac80f.json", "deck/c038-4135d5bb72.json", "deck/c039-c16f45516b.json", "deck/c040-c62efc966f.json", "deck/c041-1b493168f2.json", "deck/c042-b1d251165b.json", "deck/p000-6b6fa18d31.json", "deck/p001-eb59045fce.json", "deck/p002-a376ad32ca.json", "deck/p003-a16423ec32.json", "deck/p004-c95cb2cd39.json", "deck/p005-72d33dce10.json", "deck/p006-d0aa547cdf.json", "deck/p007-72341c286c.json", "deck/p008-27d2dd4c89.json", "deck/p009-0719aeb5b8.json", "deck/p010-cf02046652.json", "deck/p011-98a53c553d.json", "deck/p012-d790c1d8c1.json", "deck/p013-56c3cf4dbc.json", "deck/p014-c3936c929a.json", "deck/p015-771ae66b2e.json", "deck/p016-4fd32b2889.json", "deck/p017-f5335651cd.json", "deck/p018-9e87ce2f8c.json"];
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
