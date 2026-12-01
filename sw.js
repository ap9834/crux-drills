// Crux Drills offline support (written by publish_site.py). Version: 00395e8373d6
const SHELL = "crux-shell-00395e8373d6";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7460caa97c.json", "deck/c001-da745dc079.json", "deck/c002-a6666c93c9.json", "deck/c003-99081a4d11.json", "deck/c004-470cc6873b.json", "deck/c005-6ca27d8c9d.json", "deck/c006-b0fde3c3b9.json", "deck/c007-afbe3241b5.json", "deck/c008-19d0c003f8.json", "deck/c009-0f001ef48a.json", "deck/c010-1459b34449.json", "deck/c011-a7e0100eee.json", "deck/c012-c2c4fde271.json", "deck/c013-2b5be5ff71.json", "deck/c014-aa3aebd2dc.json", "deck/c015-31ee5b5603.json", "deck/c016-637078c358.json", "deck/c017-7dc1652d68.json", "deck/c018-18d4ecd777.json", "deck/c019-7f82e38a98.json", "deck/c020-9ec4ee497f.json", "deck/c021-549f72a395.json", "deck/c022-63db908ddc.json", "deck/c023-65c71ea6a0.json", "deck/c024-9f37281dd4.json", "deck/c025-f8199a14be.json", "deck/c026-ad182ff376.json", "deck/c027-1d0320419b.json", "deck/c028-d219a4145d.json", "deck/c029-30810a8e20.json", "deck/c030-9db038b8f7.json", "deck/c031-27e9aa44ad.json", "deck/c032-6fc4fccbe4.json", "deck/c033-023114ff50.json", "deck/c034-0bb95ba9e7.json", "deck/c035-81b0030fc6.json"];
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
  const cacheName = rel.startsWith("engine/") ? ENGINE_CACHE : rel.startsWith("deck/c") ? DECK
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
