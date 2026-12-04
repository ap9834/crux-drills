// Crux Drills offline support (written by publish_site.py). Version: e11b4f29cbc3
const SHELL = "crux-shell-e11b4f29cbc3";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f19fe76032.json", "deck/c001-7a6b3edcdf.json", "deck/c002-3b1324fdfe.json", "deck/c003-547c5c3c32.json", "deck/c004-c0f045fdd8.json", "deck/c005-9389746d90.json", "deck/c006-729fad14c5.json", "deck/c007-83955d34c4.json", "deck/c008-56b284e952.json", "deck/c009-7a8963e712.json", "deck/c010-3c0bab83fa.json", "deck/c011-0f5f0072bc.json", "deck/c012-ccaeedbc34.json", "deck/c013-94b2c69532.json", "deck/c014-ee2e55f12d.json", "deck/c015-bf7517c9bf.json", "deck/c016-028f2c0696.json", "deck/c017-09a05ae0c5.json", "deck/c018-b0ceeb34b8.json", "deck/c019-c21c53c519.json", "deck/c020-1b847db365.json", "deck/c021-cf4ca84bab.json", "deck/c022-6d1b5afb98.json", "deck/c023-2aa636361c.json", "deck/c024-9ef9938c01.json", "deck/c025-a0344056a7.json", "deck/c026-c47d7dfdf7.json", "deck/c027-8e08803898.json", "deck/c028-58195d1110.json", "deck/c029-8536f64d1b.json", "deck/c030-140dd8a738.json", "deck/c031-0adfa2090b.json", "deck/c032-9596edec08.json", "deck/c033-d0aaf3f57d.json", "deck/c034-c6e7a0ad17.json", "deck/c035-db8ef76815.json", "deck/c036-0e5bc7acec.json", "deck/c037-3b5fffe89b.json", "deck/c038-795b572218.json", "deck/c039-4c390aa2ca.json", "deck/c040-8a61fe9acc.json", "deck/c041-ec7732d84c.json", "deck/c042-06221b5ad2.json", "deck/c043-568cbd65a8.json", "deck/c044-0adfc7127d.json", "deck/c045-9b40f9aacf.json", "deck/c046-fd2aa418f3.json", "deck/c047-4b210d465f.json", "deck/c048-e4b18af8f1.json", "deck/c049-2edc7e58c4.json", "deck/c050-9c43441e2b.json", "deck/c051-72db0fb3d6.json", "deck/c052-90e0ade2a8.json", "deck/p000-1ac0754216.json", "deck/p001-7f78851592.json", "deck/p002-f06b80cffe.json", "deck/p003-137b84bdcd.json", "deck/p004-09036b2212.json", "deck/p005-7da8fbd211.json", "deck/p006-8334febd78.json", "deck/p007-3eed79fc0a.json", "deck/p008-f1daead756.json", "deck/p009-a5441906f0.json", "deck/p010-b2a3c05a90.json", "deck/p011-fe361d8257.json", "deck/p012-68ba7c14c9.json", "deck/p013-22ff8e4673.json", "deck/p014-230730eaff.json", "deck/p015-36568b7f6c.json", "deck/p016-50bf5a8a9f.json", "deck/p017-b13f5b8ba1.json", "deck/p018-b5f43b4ac7.json", "deck/p019-415c233b98.json", "deck/p020-5ed9058dd9.json", "deck/p021-01954eee67.json", "deck/p022-4c4e0438a0.json", "deck/p023-65a7ed0c8c.json", "deck/p024-3f29a5bbde.json", "deck/p025-a05b7bfc27.json", "deck/p026-26afe7d593.json", "deck/p027-005346305b.json"];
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
