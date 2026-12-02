// Crux Drills offline support (written by publish_site.py). Version: f4eb0f4c4c4f
const SHELL = "crux-shell-f4eb0f4c4c4f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f46673048b.json", "deck/c001-ad1ff6d723.json", "deck/c002-a36c7219b2.json", "deck/c003-3557a62f3b.json", "deck/c004-8d4591e5d8.json", "deck/c005-727aa75639.json", "deck/c006-a17c797c37.json", "deck/c007-ede82561a5.json", "deck/c008-3fc700d521.json", "deck/c009-c7abab03b9.json", "deck/c010-cf08c22ff8.json", "deck/c011-53902ee9bf.json", "deck/c012-97a0f556a4.json", "deck/c013-ccd4f65bad.json", "deck/c014-9dc54c632f.json", "deck/c015-21ca9cef5e.json", "deck/c016-5ddbc6d49b.json", "deck/c017-71a9c1fe96.json", "deck/c018-7b945c621e.json", "deck/c019-fcd30ecff8.json", "deck/c020-0142c5e556.json", "deck/c021-4915247e24.json", "deck/c022-1b529c02bc.json", "deck/c023-5e486c0ed5.json", "deck/c024-8d8758b1e6.json", "deck/c025-9701ab48a7.json", "deck/c026-0d678359ee.json", "deck/c027-b72b82f83d.json", "deck/c028-30511677d0.json", "deck/c029-d9c52853c7.json", "deck/c030-257c424d11.json", "deck/c031-c73faf8629.json", "deck/c032-c31bc6c9a1.json", "deck/c033-37c43c71ba.json", "deck/c034-0bef526208.json", "deck/c035-ae20cf6ac7.json", "deck/c036-3763bffd7c.json", "deck/c037-8c3c9a1eea.json", "deck/c038-bba98101c5.json", "deck/c039-e49934c0ea.json", "deck/c040-8e90bb16df.json", "deck/c041-ffe85f1699.json", "deck/c042-210f4202a4.json", "deck/c043-0b66735149.json", "deck/c044-aa3a13c528.json", "deck/p000-e213dc403e.json", "deck/p001-aa9553c413.json", "deck/p002-5749e32eae.json", "deck/p003-c767866720.json", "deck/p004-f09b7d31e4.json", "deck/p005-8920ed4ddf.json", "deck/p006-6b03e08eba.json", "deck/p007-a5daebb6be.json", "deck/p008-d599a10ae1.json", "deck/p009-8734d2ce72.json", "deck/p010-cc18f7bf40.json", "deck/p011-2b7b2cc6c7.json", "deck/p012-bd7dbd06e6.json", "deck/p013-58d75cdb91.json", "deck/p014-e02934f2b6.json", "deck/p015-85e3879b18.json", "deck/p016-757f065a79.json", "deck/p017-5a50f39ec1.json", "deck/p018-2fd8a35295.json", "deck/p019-90520433db.json", "deck/p020-50dcc97693.json"];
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
