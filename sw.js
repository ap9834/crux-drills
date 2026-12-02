// Crux Drills offline support (written by publish_site.py). Version: 6a74b76cb2c9
const SHELL = "crux-shell-6a74b76cb2c9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-d45941031f.json", "deck/c001-be2560f798.json", "deck/c002-e8696df445.json", "deck/c003-8616c0f143.json", "deck/c004-9f677ee6ca.json", "deck/c005-33cef4d988.json", "deck/c006-4eceeed9f9.json", "deck/c007-0b72527337.json", "deck/c008-ef2ab8029f.json", "deck/c009-0b9793e4fb.json", "deck/c010-905615df2d.json", "deck/c011-5e3f2e2bce.json", "deck/c012-beaced3083.json", "deck/c013-cff096bb9a.json", "deck/c014-66c3b438c4.json", "deck/c015-d7a49f3b6d.json", "deck/c016-c59e38588d.json", "deck/c017-48a0c002ec.json", "deck/c018-434be7b11a.json", "deck/c019-32490328dd.json", "deck/c020-d753a13ca8.json", "deck/c021-f58dd8d276.json", "deck/c022-16829eab5a.json", "deck/c023-b297758123.json", "deck/c024-b24c1c7937.json", "deck/c025-f922b8b645.json", "deck/c026-9e324f423f.json", "deck/c027-254255aa61.json", "deck/c028-d94dd0e573.json", "deck/c029-d5b6432afd.json", "deck/c030-6772b428a9.json", "deck/c031-f4b0322887.json", "deck/c032-47d9470e10.json", "deck/c033-924a5f8eed.json", "deck/c034-6ddaf5d8bb.json", "deck/c035-d76f629a30.json", "deck/c036-7748d6e459.json", "deck/c037-9729215cf5.json", "deck/c038-3674d36337.json", "deck/c039-38a69998c3.json", "deck/c040-2443af9f92.json", "deck/c041-03f9d0036a.json", "deck/c042-2a4f2d9845.json", "deck/c043-16ef275c95.json", "deck/c044-b1cfab2fa7.json", "deck/p000-401a8b5ee6.json", "deck/p001-a474697f29.json", "deck/p002-8b83e8b4a2.json", "deck/p003-57099a3da2.json", "deck/p004-e6067768f8.json", "deck/p005-6e64646d24.json", "deck/p006-a590105659.json", "deck/p007-ea19f8a019.json", "deck/p008-d599a10ae1.json", "deck/p009-c79dc58ced.json", "deck/p010-cdd4beea7c.json", "deck/p011-53c7d5fa55.json", "deck/p012-387f6d01b6.json", "deck/p013-58d75cdb91.json", "deck/p014-cf09fe93f0.json", "deck/p015-85e3879b18.json", "deck/p016-0c0e9f2229.json", "deck/p017-7ec5797177.json", "deck/p018-8b30e102a1.json", "deck/p019-621b89678a.json", "deck/p020-91031c3fa8.json"];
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
