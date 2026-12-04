// Crux Drills offline support (written by publish_site.py). Version: eabfc969a1bf
const SHELL = "crux-shell-eabfc969a1bf";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e9f7630c38.json", "deck/c001-cd7415822f.json", "deck/c002-8cead9077c.json", "deck/c003-bf5a406692.json", "deck/c004-f61ca7a503.json", "deck/c005-05ec9842aa.json", "deck/c006-06a699c742.json", "deck/c007-1da269a4d4.json", "deck/c008-6c6f045886.json", "deck/c009-e5dc5584e0.json", "deck/c010-c5b7aff08c.json", "deck/c011-cced7fa2e0.json", "deck/c012-ba574455be.json", "deck/c013-59a978ff9f.json", "deck/c014-f68a4a7e64.json", "deck/c015-8d5194194a.json", "deck/c016-91f8543786.json", "deck/c017-bf47cf5e6f.json", "deck/c018-cb0bea9695.json", "deck/c019-80e6967ea5.json", "deck/c020-ab726c32db.json", "deck/c021-8da58b68cd.json", "deck/c022-14e022df51.json", "deck/c023-82b5d0ff95.json", "deck/c024-4d7257d838.json", "deck/c025-31eb10ee37.json", "deck/c026-6556796334.json", "deck/c027-8fd12c3b08.json", "deck/c028-8184d3d69c.json", "deck/c029-d30e7c086f.json", "deck/c030-ce16f49609.json", "deck/c031-36499b564b.json", "deck/c032-9e274c4165.json", "deck/c033-7768bc68e4.json", "deck/c034-99584b103d.json", "deck/c035-1c733ee723.json", "deck/c036-c3b9afd458.json", "deck/c037-092edb202a.json", "deck/c038-acf93c8e82.json", "deck/c039-64732a8597.json", "deck/c040-a09ffdf3f7.json", "deck/c041-4fa38f81d4.json", "deck/c042-14b99aacff.json", "deck/c043-72e00339c8.json", "deck/c044-041835edc0.json", "deck/c045-67d17b1e71.json", "deck/c046-3bd618d037.json", "deck/c047-588de65ea4.json", "deck/c048-8ed334436f.json", "deck/c049-de7b48f25e.json", "deck/c050-d3e58af45d.json", "deck/c051-4fa5dd3a73.json", "deck/c052-8150931a0e.json", "deck/c053-7c836f2ae6.json", "deck/p000-fc3eba91ce.json", "deck/p001-08fd6c2ca3.json", "deck/p002-ecf1641f71.json", "deck/p003-c93d343cbd.json", "deck/p004-abe1d1803a.json", "deck/p005-cc2858da83.json", "deck/p006-e09cd83352.json", "deck/p007-96f26376f4.json", "deck/p008-e1a762275d.json", "deck/p009-fb9b0a66c9.json", "deck/p010-e12ea41430.json", "deck/p011-abe20def6c.json", "deck/p012-5cafed2f10.json", "deck/p013-cee6c8ab5f.json", "deck/p014-1d77f969f8.json", "deck/p015-6b1a0b9efe.json", "deck/p016-bc46340ac7.json", "deck/p017-4079aaecc5.json", "deck/p018-8afc6c7ec5.json", "deck/p019-ab93b9a3de.json", "deck/p020-33736c6cad.json", "deck/p021-c0bc7743ea.json", "deck/p022-062f0c01ad.json", "deck/p023-d55c6b9142.json", "deck/p024-c5784334d7.json", "deck/p025-82087f989e.json", "deck/p026-9beea55a9d.json", "deck/p027-de9f68df04.json", "deck/p028-e0df42ed1f.json"];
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
