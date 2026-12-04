// Crux Drills offline support (written by publish_site.py). Version: cdf662229d9b
const SHELL = "crux-shell-cdf662229d9b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-576563e158.json", "deck/c001-f5c5add72a.json", "deck/c002-5dd6b41bc0.json", "deck/c003-7cc1a6dcb0.json", "deck/c004-386d6483f6.json", "deck/c005-19909d4d48.json", "deck/c006-df3dfbb1c7.json", "deck/c007-d1777dad86.json", "deck/c008-a994e5ab0e.json", "deck/c009-6cda30a96e.json", "deck/c010-c48be262d7.json", "deck/c011-a62e168e2d.json", "deck/c012-d9c1310114.json", "deck/c013-dff85b7861.json", "deck/c014-f03ec62690.json", "deck/c015-5e2f25eb5e.json", "deck/c016-7930e51036.json", "deck/c017-320aeb4845.json", "deck/c018-8421cc0ff2.json", "deck/c019-d5a0738a5b.json", "deck/c020-a18ae0d258.json", "deck/c021-913743d2db.json", "deck/c022-371f413ad5.json", "deck/c023-98b897b711.json", "deck/c024-ab0c98d9da.json", "deck/c025-1184b156d9.json", "deck/c026-3c9b478d23.json", "deck/c027-dc526d890e.json", "deck/c028-c151614f25.json", "deck/c029-3faaf34d6c.json", "deck/c030-a9ddf88941.json", "deck/c031-773a3f0c38.json", "deck/c032-6507a715c8.json", "deck/c033-e655b5b367.json", "deck/c034-0e3978bf10.json", "deck/c035-673d5cf3a2.json", "deck/c036-03ff8ec532.json", "deck/c037-cd5b187159.json", "deck/c038-041a1dbec2.json", "deck/c039-67f17da147.json", "deck/c040-c4970f358b.json", "deck/c041-8219d9c5a9.json", "deck/c042-349d3e0a9a.json", "deck/c043-62a885690a.json", "deck/c044-61c82376a3.json", "deck/c045-8c54bae0da.json", "deck/c046-fa7f3efe90.json", "deck/c047-180646b6b8.json", "deck/c048-ccd060edbb.json", "deck/c049-cb55ac35da.json", "deck/c050-3abe46aabb.json", "deck/c051-b47a951eaf.json", "deck/c052-7503edce7d.json", "deck/c053-d8117155a6.json", "deck/p000-c6d976f8b7.json", "deck/p001-6e50ad0fd6.json", "deck/p002-ecf1641f71.json", "deck/p003-5b528d6671.json", "deck/p004-9b26320134.json", "deck/p005-3fb55eba60.json", "deck/p006-a4bdfec334.json", "deck/p007-3eed79fc0a.json", "deck/p008-1e87ff9460.json", "deck/p009-86c6654b95.json", "deck/p010-e12ea41430.json", "deck/p011-5e2e9b6d48.json", "deck/p012-1357b6f614.json", "deck/p013-a8f47bfd98.json", "deck/p014-7337cb75d4.json", "deck/p015-bd9d3dca12.json", "deck/p016-b3763c8d5f.json", "deck/p017-774a47c070.json", "deck/p018-6425659b6c.json", "deck/p019-6ee8013f0d.json", "deck/p020-0fb5db4e4b.json", "deck/p021-defa472233.json", "deck/p022-02821d8752.json", "deck/p023-e4c4c5da78.json", "deck/p024-b8b580ebce.json", "deck/p025-71443521af.json", "deck/p026-eda5455b86.json", "deck/p027-ec09473860.json", "deck/p028-df0c897453.json"];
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
