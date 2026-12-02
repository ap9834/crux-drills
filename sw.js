// Crux Drills offline support (written by publish_site.py). Version: a90cb9360317
const SHELL = "crux-shell-a90cb9360317";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9b02639b25.json", "deck/c001-4a896e8842.json", "deck/c002-02f1d4881d.json", "deck/c003-58108ae0e7.json", "deck/c004-fbe7de5e4a.json", "deck/c005-9ffbdaa828.json", "deck/c006-baa8abed33.json", "deck/c007-70fb5eaa8f.json", "deck/c008-dc34caca43.json", "deck/c009-61ef2453ff.json", "deck/c010-8a5a7ec223.json", "deck/c011-41f4fd5894.json", "deck/c012-6d5265f90b.json", "deck/c013-de3c3c8353.json", "deck/c014-aa2469c30c.json", "deck/c015-27e5d14696.json", "deck/c016-b8c368efe4.json", "deck/c017-61282d4e48.json", "deck/c018-6c532f3c75.json", "deck/c019-adcbb67885.json", "deck/c020-0459ec9354.json", "deck/c021-726ebc2590.json", "deck/c022-9dc284a6a6.json", "deck/c023-6ab12b4c5f.json", "deck/c024-2f68132c45.json", "deck/c025-6cb21d9bcd.json", "deck/c026-605223e5fe.json", "deck/c027-412aa89c49.json", "deck/c028-5f184e2656.json", "deck/c029-a5e26e37fe.json", "deck/c030-e8278ff26c.json", "deck/c031-a12dedf696.json", "deck/c032-16c9cdad3b.json", "deck/c033-12a12f4677.json", "deck/c034-49b1074f36.json", "deck/c035-daf900a073.json", "deck/c036-6fdfba72ab.json", "deck/c037-8384a5a328.json", "deck/c038-175281cba9.json", "deck/c039-04950be4a3.json", "deck/c040-8372b84ffa.json", "deck/c041-25169757d6.json", "deck/p000-bd541d1491.json", "deck/p001-01dff58bfe.json", "deck/p002-aaa0f02f76.json", "deck/p003-e293f7960f.json", "deck/p004-52cac58884.json", "deck/p005-c439cfdb20.json", "deck/p006-becdf32817.json", "deck/p007-49d50693b7.json", "deck/p008-0a8d58bc3a.json", "deck/p009-19597ba465.json", "deck/p010-d39e1d67d5.json", "deck/p011-76bcd84a5b.json", "deck/p012-98fdd9749b.json", "deck/p013-5ba8ed7949.json", "deck/p014-0d9bb5524e.json", "deck/p015-f68aa655b2.json", "deck/p016-06dd477761.json", "deck/p017-4772a01bae.json"];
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
