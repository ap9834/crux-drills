// Crux Drills offline support (written by publish_site.py). Version: ab083d8f8bc8
const SHELL = "crux-shell-ab083d8f8bc8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8fc2be6441.json", "deck/c001-9e3091b87d.json", "deck/c002-c0ebbdd1bf.json", "deck/c003-9380c6d2ad.json", "deck/c004-b416ce2c3a.json", "deck/c005-5858d78f1d.json", "deck/c006-4aa3d3b7f5.json", "deck/c007-89ca8e50c2.json", "deck/c008-70e382afcb.json", "deck/c009-ff49a54397.json", "deck/c010-33dfdcb98b.json", "deck/c011-c326bc6a2f.json", "deck/c012-3ef4d0c5ba.json", "deck/c013-a03a907329.json", "deck/c014-fe994a27fe.json", "deck/c015-5140cd51a8.json", "deck/c016-7c9368480a.json", "deck/c017-f3d8e17158.json", "deck/c018-d9b858caa8.json", "deck/c019-df2da0a8e2.json", "deck/c020-6ffd01c6c7.json", "deck/c021-4811204620.json", "deck/c022-6a455c1556.json", "deck/c023-f72809f456.json", "deck/c024-9fd41c93a3.json", "deck/c025-b2e074aae7.json", "deck/c026-50f3e05473.json", "deck/c027-9abab584a2.json", "deck/c028-b94f5148d3.json", "deck/c029-d71d4dfff7.json", "deck/c030-fcc16cc737.json", "deck/c031-d19aa5e2f7.json", "deck/c032-be635206fa.json", "deck/c033-055e535c5a.json", "deck/c034-b9b4b2156b.json", "deck/c035-497aae2815.json", "deck/c036-cce21c921a.json", "deck/c037-f3c9a41f5b.json", "deck/c038-ec5b2af5b9.json", "deck/c039-0333c6351f.json", "deck/c040-f26f4759c0.json", "deck/c041-a3e69d4f58.json", "deck/p000-0736ba062e.json", "deck/p001-485610e57c.json", "deck/p002-3a1b24c1b6.json", "deck/p003-dd465b4c13.json", "deck/p004-e31eaffcfe.json", "deck/p005-8310403d67.json", "deck/p006-d85df75806.json", "deck/p007-b49c6f3d21.json", "deck/p008-74a094d682.json", "deck/p009-0688827443.json", "deck/p010-d3dbe79acd.json", "deck/p011-9806d396ff.json", "deck/p012-fb3b9c53c6.json", "deck/p013-a7ade961ff.json", "deck/p014-1a2094584e.json", "deck/p015-09d9327d11.json", "deck/p016-6ca4432e37.json", "deck/p017-61b296c683.json", "deck/p018-6b359de99b.json"];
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
