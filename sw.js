// Crux Drills offline support (written by publish_site.py). Version: 55f378c55d0f
const SHELL = "crux-shell-55f378c55d0f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-86fe3dfec4.json", "deck/c001-ad7fe081d7.json", "deck/c002-bc8f7af6b7.json", "deck/c003-a0d7767e3a.json", "deck/c004-cf23d11616.json", "deck/c005-f6138150f0.json", "deck/c006-cb08c3b651.json", "deck/c007-ed7197a92a.json", "deck/c008-33b92eb5f1.json", "deck/c009-000c555c7d.json", "deck/c010-096ae876c9.json", "deck/c011-67dc24cf87.json", "deck/c012-49980de0b3.json", "deck/c013-ee4f6c3b89.json", "deck/c014-82cf9710af.json", "deck/c015-05901e69b8.json", "deck/c016-a46974441f.json", "deck/c017-418cacb059.json", "deck/c018-a53a763e7f.json", "deck/c019-ca3cbc4815.json", "deck/c020-627e9ad85e.json", "deck/c021-6782ff3923.json", "deck/c022-0f94b2ab8b.json", "deck/c023-0301d7dba2.json", "deck/c024-38e6960148.json", "deck/c025-a368af9419.json", "deck/c026-412784a8c9.json", "deck/c027-13d3aebb7b.json", "deck/c028-907ab125f0.json", "deck/c029-05f0ccded1.json", "deck/c030-caedee533f.json", "deck/c031-820463cd1b.json", "deck/c032-b836b3710f.json", "deck/c033-a2448daed5.json", "deck/c034-06855fd665.json", "deck/c035-2cc398cf1a.json", "deck/c036-8056ecc914.json", "deck/c037-0ed009ad7d.json", "deck/c038-7336d87a6f.json", "deck/c039-6900e9f11d.json", "deck/c040-f5aecf7420.json", "deck/c041-cf240ff928.json", "deck/c042-97ea123d55.json", "deck/c043-6a9650fe5c.json", "deck/c044-b86b3985e1.json", "deck/c045-65ce797756.json", "deck/c046-9df8294b99.json", "deck/c047-2074ef3526.json", "deck/c048-a5ef522d32.json", "deck/c049-099e3042af.json", "deck/c050-6bec029819.json", "deck/c051-b0b25a6d2d.json", "deck/c052-8e742a3ddb.json", "deck/c053-d5854716ce.json", "deck/p000-c6d976f8b7.json", "deck/p001-8f1f8d1d18.json", "deck/p002-1db79c4d84.json", "deck/p003-7c3f0fcea0.json", "deck/p004-c6625d5100.json", "deck/p005-0e05d28c2a.json", "deck/p006-8334febd78.json", "deck/p007-3eed79fc0a.json", "deck/p008-1e87ff9460.json", "deck/p009-a44f89ea86.json", "deck/p010-e12ea41430.json", "deck/p011-50910cb91a.json", "deck/p012-8edf58f5dc.json", "deck/p013-a8f47bfd98.json", "deck/p014-5446283ad3.json", "deck/p015-7415976c96.json", "deck/p016-c4f16144cc.json", "deck/p017-d11e1ddaff.json", "deck/p018-beadcd4bc1.json", "deck/p019-3c230efd12.json", "deck/p020-b85d6cbd39.json", "deck/p021-e471d26874.json", "deck/p022-02821d8752.json", "deck/p023-8d0f5ccaf0.json", "deck/p024-94aad44938.json", "deck/p025-831511f0b0.json", "deck/p026-35ee48a54f.json", "deck/p027-fcc1ecc21c.json", "deck/p028-2a318521fa.json"];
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
