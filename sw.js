// Crux Drills offline support (written by publish_site.py). Version: b9f9daf10e5e
const SHELL = "crux-shell-b9f9daf10e5e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-237299be7d.json", "deck/c001-816f6f7aa9.json", "deck/c002-1d040e19ca.json", "deck/c003-5dcd90ccdf.json", "deck/c004-74dac2792b.json", "deck/c005-8b47faa8e9.json", "deck/c006-baf948c1d9.json", "deck/c007-7fe154415a.json", "deck/c008-3060dbec70.json", "deck/c009-82d0c6d002.json", "deck/c010-34283f35b6.json", "deck/c011-1a123dd17c.json", "deck/c012-e0b459ca24.json", "deck/c013-54034388d7.json", "deck/c014-bfb509c7ff.json", "deck/c015-716f8a35e7.json", "deck/c016-3e19ff4bc0.json", "deck/c017-87323e737a.json", "deck/c018-94d9e9dad5.json", "deck/c019-a43516203c.json", "deck/c020-5337f124e3.json", "deck/c021-4c253154b4.json", "deck/c022-bc24c19822.json", "deck/c023-63ff243b00.json", "deck/c024-aba0a3418b.json", "deck/c025-19a6d7eb13.json", "deck/c026-9c6f9f0135.json", "deck/c027-08fe89ad0a.json", "deck/c028-5eb06a01a0.json", "deck/c029-84c3cc7817.json", "deck/c030-401462654f.json", "deck/c031-1d8ece7efa.json", "deck/c032-4fd6cb68b0.json", "deck/c033-1a248066b5.json", "deck/c034-e1b6868a95.json", "deck/c035-29014901c4.json", "deck/c036-f286b3edc8.json", "deck/c037-9d2bbca907.json", "deck/c038-c5808786cd.json", "deck/c039-e11cf5d020.json", "deck/c040-20704361e4.json", "deck/c041-86342ebb16.json", "deck/c042-45bd390d9b.json", "deck/c043-717f93b1f9.json", "deck/c044-e76256f76b.json", "deck/c045-9b327ee501.json", "deck/c046-916f9246d4.json", "deck/c047-53cdbc5c86.json", "deck/c048-e48c946f13.json", "deck/c049-f23992904c.json", "deck/c050-e8cdfde841.json", "deck/c051-ee77dec643.json", "deck/c052-3c9da6a104.json", "deck/c053-3842974447.json", "deck/c054-50ad35123a.json", "deck/p000-d276397873.json", "deck/p001-84f41ba6b8.json", "deck/p002-773c4db614.json", "deck/p003-ec6c101a6f.json", "deck/p004-b40db93735.json", "deck/p005-18f84a3928.json", "deck/p006-1c14d03fb9.json", "deck/p007-adabe46e04.json", "deck/p008-f8b3c42e22.json", "deck/p009-aaad4b7cb1.json", "deck/p010-01adff025c.json", "deck/p011-beac048df7.json", "deck/p012-10f2f0cd6f.json", "deck/p013-68cbb2f533.json", "deck/p014-0e87f6be81.json", "deck/p015-f17e339ea1.json", "deck/p016-a7587ef123.json", "deck/p017-953a3aabb4.json", "deck/p018-448493f762.json", "deck/p019-7f0e9a0740.json", "deck/p020-7cc3144a12.json", "deck/p021-ce707fb891.json", "deck/p022-e050c94185.json", "deck/p023-59de93b94c.json", "deck/p024-243ed07af1.json", "deck/p025-cb58b21934.json", "deck/p026-eebb522049.json", "deck/p027-6bb5207eed.json", "deck/p028-8205a6a6a4.json", "deck/p029-53809d6da6.json"];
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
