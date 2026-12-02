// Crux Drills offline support (written by publish_site.py). Version: f7688c08b5e0
const SHELL = "crux-shell-f7688c08b5e0";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ca8ac463e9.json", "deck/c001-833433e60f.json", "deck/c002-2edff086eb.json", "deck/c003-9e49ac75e1.json", "deck/c004-3b8a8a0499.json", "deck/c005-6b69415bb1.json", "deck/c006-008aabb10e.json", "deck/c007-f8a9392199.json", "deck/c008-6549f06a5e.json", "deck/c009-712f3a1c55.json", "deck/c010-d611c9e974.json", "deck/c011-0f4b0c8008.json", "deck/c012-1c5345bf78.json", "deck/c013-0b3c360bac.json", "deck/c014-a72f5b8656.json", "deck/c015-33bda314e7.json", "deck/c016-2bec140097.json", "deck/c017-e3d01e072f.json", "deck/c018-93758fb441.json", "deck/c019-898d624cae.json", "deck/c020-ed0611bbc8.json", "deck/c021-1afa5a6e06.json", "deck/c022-4e92c66ca9.json", "deck/c023-7a6cf6510a.json", "deck/c024-c3099831c5.json", "deck/c025-6494eb57a3.json", "deck/c026-20e9b26301.json", "deck/c027-b92cd6c6e2.json", "deck/c028-1cf03d8b05.json", "deck/c029-640d639a89.json", "deck/c030-4df63c0a36.json", "deck/c031-28b43b19cf.json", "deck/c032-749d2484e4.json", "deck/c033-464ee30238.json", "deck/c034-1c755d6634.json", "deck/c035-fe963e4b8c.json", "deck/c036-02ed865a18.json", "deck/c037-624fa75293.json", "deck/c038-11a2a3bc05.json", "deck/c039-83c286e1fa.json", "deck/c040-30ae9fc15c.json", "deck/c041-f6b753b6d2.json", "deck/c042-21fafd69a8.json", "deck/c043-6b7549754e.json", "deck/c044-0eb329d82e.json", "deck/p000-5a92e2e769.json", "deck/p001-4ae44e9935.json", "deck/p002-1ead3e5f21.json", "deck/p003-d2cfbbd12e.json", "deck/p004-d43e665fea.json", "deck/p005-81dca32901.json", "deck/p006-b0b0724b13.json", "deck/p007-10561b1fb3.json", "deck/p008-1a49f1f61a.json", "deck/p009-2c4ca858cf.json", "deck/p010-65b524d478.json", "deck/p011-f97f14ac03.json", "deck/p012-6f1364b3fa.json", "deck/p013-155bdac076.json", "deck/p014-19be0f0b60.json", "deck/p015-3d38191d91.json", "deck/p016-13ac017758.json", "deck/p017-5283abb4d7.json", "deck/p018-1b7bc1680e.json", "deck/p019-601ee977cf.json", "deck/p020-ded0412e09.json"];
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
