// Crux Drills offline support (written by publish_site.py). Version: 93fa22447795
const SHELL = "crux-shell-93fa22447795";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-83fe88ebf6.json", "deck/c001-005a621cac.json", "deck/c002-1f69858dde.json", "deck/c003-fdaa0d8392.json", "deck/c004-6c6c6d09c7.json", "deck/c005-239d74cb6a.json", "deck/c006-d5ee0c8a23.json", "deck/c007-8a862233ba.json", "deck/c008-f707cc8604.json", "deck/c009-8222793aea.json", "deck/c010-47bc9d8cd9.json", "deck/c011-fcd9876b98.json", "deck/c012-fcc805ee24.json", "deck/c013-07ab49196d.json", "deck/c014-079c7a94f8.json", "deck/c015-05e3008399.json", "deck/c016-0232fafcc8.json", "deck/c017-54fb03a0d0.json", "deck/c018-86dc7e4a2b.json", "deck/c019-390a13be72.json", "deck/c020-6b5967187c.json", "deck/c021-6c9b348537.json", "deck/c022-81007e4d5f.json", "deck/c023-2711f123a0.json", "deck/c024-3fe100578a.json", "deck/c025-0329bd5c45.json", "deck/c026-03b33fda26.json", "deck/c027-da50ba4c32.json", "deck/c028-cd229e31cc.json", "deck/c029-f808d921c2.json", "deck/c030-c39d4991bf.json", "deck/c031-40acddd7a2.json", "deck/c032-4bf8be5e66.json", "deck/c033-bd560dd934.json", "deck/c034-f37e568a59.json", "deck/c035-e4179cf462.json", "deck/c036-f46dd810fc.json", "deck/c037-a0461f83b5.json", "deck/c038-fb0748a59b.json", "deck/c039-900deee3aa.json", "deck/c040-40bfbe96a2.json", "deck/p000-c985e9680b.json", "deck/p001-abd6b47d07.json", "deck/p002-f4a95bed91.json", "deck/p003-005335719d.json", "deck/p004-f2425900d3.json", "deck/p005-935b097608.json", "deck/p006-c4ad483ecf.json", "deck/p007-acad19a2b6.json", "deck/p008-b268bdb3db.json", "deck/p009-61284831b4.json", "deck/p010-f6d4aa6aac.json", "deck/p011-0ca8be7e14.json", "deck/p012-375d273733.json", "deck/p013-6fde0346ae.json", "deck/p014-fe2f0705fa.json", "deck/p015-2c843f7edd.json", "deck/p016-345faa0e16.json"];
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
