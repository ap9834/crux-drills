// Crux Drills offline support (written by publish_site.py). Version: 7445c6340ebb
const SHELL = "crux-shell-7445c6340ebb";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e9bc448852.json", "deck/c001-d8ef099b37.json", "deck/c002-d668b52ee0.json", "deck/c003-abc7e1c2a4.json", "deck/c004-a33fa07782.json", "deck/c005-34f33682ae.json", "deck/c006-a88dc8c44f.json", "deck/c007-778b8b4416.json", "deck/c008-ad624d688f.json", "deck/c009-7d2803aef8.json", "deck/c010-1c4904d943.json", "deck/c011-44d416c538.json", "deck/c012-690e2c697c.json", "deck/c013-fc91bcf7f2.json", "deck/c014-4d66f2d798.json", "deck/c015-36173a2a3d.json", "deck/c016-26b5e82e0c.json", "deck/c017-7d541dac86.json", "deck/c018-2ddffaff04.json", "deck/c019-9d6d16105d.json", "deck/c020-249a807264.json", "deck/c021-06b2ef85ce.json", "deck/c022-027e958890.json", "deck/c023-fbebf4240f.json", "deck/c024-8ea102e8fb.json", "deck/c025-5e724e35ee.json", "deck/c026-8c1db6eda4.json", "deck/c027-2a79517463.json", "deck/c028-3268e2bc5d.json", "deck/c029-ebe70b44c0.json", "deck/c030-19aebcc073.json", "deck/c031-31a8f4bdc3.json", "deck/c032-5c3a2a3995.json", "deck/c033-c96ed94550.json", "deck/c034-014318bd21.json", "deck/c035-5ec8199348.json", "deck/c036-b9418fa06e.json", "deck/c037-fd88d4a1ce.json", "deck/c038-84e9692b3d.json", "deck/c039-e46939fad4.json", "deck/c040-3fdb5c8c75.json", "deck/c041-45d174fc37.json", "deck/c042-2d40a64af3.json", "deck/c043-ff7b3fe6c2.json", "deck/p000-f52d3eb5eb.json", "deck/p001-e6c1153bf5.json", "deck/p002-eedfa70851.json", "deck/p003-07d252e0c8.json", "deck/p004-091da4550a.json", "deck/p005-9f63944812.json", "deck/p006-e01c40498e.json", "deck/p007-0f6db54880.json", "deck/p008-fc9e0dc95b.json", "deck/p009-50fb4af204.json", "deck/p010-63f414fe47.json", "deck/p011-48b4ca3666.json", "deck/p012-20a41ff779.json", "deck/p013-ec3144c5f3.json", "deck/p014-57a21895fe.json", "deck/p015-7bd396e6ab.json", "deck/p016-481b1dbc1a.json", "deck/p017-4c43a651a9.json", "deck/p018-d66713ade3.json", "deck/p019-4447e2c5d6.json"];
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
