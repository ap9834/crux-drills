// Crux Drills offline support (written by publish_site.py). Version: 843fb6103347
const SHELL = "crux-shell-843fb6103347";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-adbab2e91f.json", "deck/c001-7495f43fd3.json", "deck/c002-0f672038bb.json", "deck/c003-67eb7eeb8d.json", "deck/c004-41d699eb26.json", "deck/c005-784ba91557.json", "deck/c006-affd92bc6d.json", "deck/c007-c75ffd0cd9.json", "deck/c008-b4f6b66b35.json", "deck/c009-208ab842d5.json", "deck/c010-f9883efde7.json", "deck/c011-beb386db8e.json", "deck/c012-5748c38a4c.json", "deck/c013-56a4cb3df8.json", "deck/c014-39c50e3967.json", "deck/c015-5d8ea2d29f.json", "deck/c016-475507b74b.json", "deck/c017-858e40d174.json", "deck/c018-4d4d017e0a.json", "deck/c019-692085c25f.json", "deck/c020-199a36b9eb.json", "deck/c021-dac0d219cd.json", "deck/c022-ace6f2d522.json", "deck/c023-959e2b9cc8.json", "deck/c024-fea1a8ca5f.json", "deck/c025-5a0e774b81.json", "deck/c026-6c930c7421.json", "deck/c027-c635680829.json", "deck/c028-421e6c24e5.json", "deck/c029-678d889759.json", "deck/c030-299f5db901.json", "deck/c031-1451229e5c.json", "deck/c032-89cfa27c59.json", "deck/c033-d96f06a41a.json", "deck/c034-afa45995fa.json", "deck/c035-e83225201c.json", "deck/c036-0ccf5e5eea.json", "deck/c037-9f20bb9beb.json", "deck/c038-873fa10697.json", "deck/c039-1bb6a82747.json", "deck/c040-117b0c961c.json", "deck/c041-4ea2164224.json", "deck/c042-8cffcf3434.json", "deck/c043-599a5d139f.json", "deck/c044-e0c1200014.json", "deck/c045-29bdcdb78a.json", "deck/c046-93ab9f3ac9.json", "deck/c047-262d372231.json", "deck/c048-1f7317acca.json", "deck/p000-5636b99a04.json", "deck/p001-c13a835624.json", "deck/p002-2e386c0b21.json", "deck/p003-751b11eb2f.json", "deck/p004-332b8f0f82.json", "deck/p005-cf815a13e8.json", "deck/p006-a74cddc0ba.json", "deck/p007-24cc9cc5ce.json", "deck/p008-b646d82f19.json", "deck/p009-24e2fa5c2e.json", "deck/p010-a07ee60839.json", "deck/p011-43d8c873f2.json", "deck/p012-c4ec388fee.json", "deck/p013-d686488443.json", "deck/p014-c6a112a20a.json", "deck/p015-cec43708e4.json", "deck/p016-d2dba01731.json", "deck/p017-33ba15becf.json", "deck/p018-5fef8220eb.json", "deck/p019-9883678c57.json", "deck/p020-8958ad4e69.json", "deck/p021-52b3284057.json", "deck/p022-13de3efdcc.json", "deck/p023-80c6be6be1.json", "deck/p024-bd5e8c4690.json"];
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
