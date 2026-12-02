// Crux Drills offline support (written by publish_site.py). Version: da442937c00f
const SHELL = "crux-shell-da442937c00f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-01df0f4480.json", "deck/c001-aed2fe3234.json", "deck/c002-3570f26921.json", "deck/c003-e15e36673e.json", "deck/c004-3bb66c538d.json", "deck/c005-92aed8c0c8.json", "deck/c006-cbe4acecdf.json", "deck/c007-6f752f966b.json", "deck/c008-a3c4f37635.json", "deck/c009-88b067d0e6.json", "deck/c010-7653b9aa01.json", "deck/c011-7c7f2c2269.json", "deck/c012-86aa73ae61.json", "deck/c013-1c0e00e964.json", "deck/c014-6cf8939246.json", "deck/c015-8ccfafb417.json", "deck/c016-bda3232866.json", "deck/c017-15ea46fd30.json", "deck/c018-054d484ce1.json", "deck/c019-e69316587c.json", "deck/c020-31bafd59d6.json", "deck/c021-83752346a5.json", "deck/c022-4ea6f5aba2.json", "deck/c023-420707c1c0.json", "deck/c024-dacfb6f0bd.json", "deck/c025-37973b3104.json", "deck/c026-086c42655a.json", "deck/c027-f2b74f8a22.json", "deck/c028-1cbdb312d2.json", "deck/c029-58399bb549.json", "deck/c030-6745ca3f34.json", "deck/c031-57248bf8be.json", "deck/c032-df8e6c0d3a.json", "deck/c033-fbbb8df16f.json", "deck/c034-0a81ecf27c.json", "deck/c035-b4effd5262.json", "deck/c036-2aae1bc5ee.json", "deck/c037-4a3d1a5e98.json", "deck/c038-3205dafd93.json", "deck/c039-79921b95c0.json", "deck/c040-8a0be93dcc.json", "deck/c041-f954f7404c.json", "deck/c042-9aeca519d1.json", "deck/c043-8a4f0c76b4.json", "deck/c044-5ddae874ae.json", "deck/p000-401a8b5ee6.json", "deck/p001-f633a7c582.json", "deck/p002-3bdb6fafb7.json", "deck/p003-45b9dce6f1.json", "deck/p004-e6067768f8.json", "deck/p005-6e64646d24.json", "deck/p006-de10a9001a.json", "deck/p007-cd6490e1ac.json", "deck/p008-3e1cda20d7.json", "deck/p009-a215b4ba70.json", "deck/p010-667b3d216b.json", "deck/p011-b8fafe9d4d.json", "deck/p012-331c68fbd4.json", "deck/p013-58d75cdb91.json", "deck/p014-1dce2a5896.json", "deck/p015-5b38314f94.json", "deck/p016-4abe24d536.json", "deck/p017-8d2ebc357d.json", "deck/p018-8b30e102a1.json", "deck/p019-be932a0915.json", "deck/p020-b6ac5f69c3.json"];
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
