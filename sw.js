// Crux Drills offline support (written by publish_site.py). Version: ff4a2ba90798
const SHELL = "crux-shell-ff4a2ba90798";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-744153b813.json", "deck/c001-deb73b8e21.json", "deck/c002-f3b5d937bf.json", "deck/c003-3fa32eac81.json", "deck/c004-996d5199db.json", "deck/c005-6c53f4daee.json", "deck/c006-34a536fcf3.json", "deck/c007-8d10299508.json", "deck/c008-c3f93a4cc1.json", "deck/c009-1cbda5d9e3.json", "deck/c010-b7c4de25db.json", "deck/c011-7a7495f289.json", "deck/c012-cea4c92e6b.json", "deck/c013-d45656ccd1.json", "deck/c014-a6177ab87f.json", "deck/c015-3461cb149f.json", "deck/c016-cc297fe4d2.json", "deck/c017-e1e1fc7171.json", "deck/c018-eaa82374d2.json", "deck/c019-0b27682f8b.json", "deck/c020-3ccd0dd45a.json", "deck/c021-7cd0ba23bc.json", "deck/c022-70dcb81615.json", "deck/c023-54fbb98f4b.json", "deck/c024-6f5263f405.json", "deck/c025-872d6825b0.json", "deck/c026-533cc7f6ee.json", "deck/c027-12e1b12ffe.json", "deck/c028-7525b22be8.json", "deck/c029-dfe73d4a7e.json", "deck/c030-b8eda985f8.json", "deck/c031-ccabf16673.json", "deck/c032-ff7cf19985.json", "deck/c033-d73da84fee.json", "deck/c034-7a37c16ace.json", "deck/c035-b050dacbd7.json", "deck/c036-2593c8f0a3.json", "deck/c037-6100e21ea5.json", "deck/c038-7e7f830d40.json", "deck/c039-9c3d40042f.json", "deck/c040-9b708b1098.json", "deck/c041-7098c2fcea.json", "deck/c042-546db1a3eb.json", "deck/c043-f4c27cf427.json", "deck/p000-b5936d91e3.json", "deck/p001-b60708248c.json", "deck/p002-b8ef446910.json", "deck/p003-1eddb3ec5f.json", "deck/p004-a70b991e60.json", "deck/p005-e30d01d93a.json", "deck/p006-3786014def.json", "deck/p007-d27da61ece.json", "deck/p008-c8b95abbf2.json", "deck/p009-42d9cebe1a.json", "deck/p010-4f38a89fca.json", "deck/p011-6b29362b7a.json", "deck/p012-fdf56205ee.json", "deck/p013-40b1ac3dfd.json", "deck/p014-e722176dda.json", "deck/p015-74f1b52f2d.json", "deck/p016-dabdc7d840.json", "deck/p017-8072721823.json", "deck/p018-c0ffe20bbd.json", "deck/p019-3d737c3a11.json"];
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
