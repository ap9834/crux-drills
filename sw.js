// Crux Drills offline support (written by publish_site.py). Version: cbe042c34589
const SHELL = "crux-shell-cbe042c34589";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a53741532e.json", "deck/c001-4421292abe.json", "deck/c002-b370e5fcab.json", "deck/c003-80ceeb3e63.json", "deck/c004-9905969cd7.json", "deck/c005-14ba390b82.json", "deck/c006-fb7795ad7f.json", "deck/c007-f87f9c9d3a.json", "deck/c008-afdf2b47ba.json", "deck/c009-8d8af332cb.json", "deck/c010-72ff762d58.json", "deck/c011-4d36e135fd.json", "deck/c012-9a850b25cb.json", "deck/c013-5ebf335f14.json", "deck/c014-229e935b1b.json", "deck/c015-f92f805b22.json", "deck/c016-7d9b2bb95b.json", "deck/c017-6d2bb20e2e.json", "deck/c018-a110e30ae2.json", "deck/c019-d0ab2b2f2a.json", "deck/c020-a6d14ceee4.json", "deck/c021-5a6c8e1459.json", "deck/c022-eeb3c68387.json", "deck/c023-5d9882321a.json", "deck/c024-2329514aab.json", "deck/c025-53ba20b0ac.json", "deck/c026-29181f3619.json", "deck/c027-a16c1ee19a.json", "deck/c028-13662de00d.json", "deck/c029-e26caaf5b8.json", "deck/c030-df91681ca4.json", "deck/c031-f208473714.json", "deck/c032-13b8aaee9e.json", "deck/c033-df7d025f42.json", "deck/c034-0773c88a3b.json", "deck/c035-96983b3f1c.json", "deck/c036-e05de14b11.json", "deck/c037-a96a23f4ac.json", "deck/c038-6a5b313191.json", "deck/c039-a7987b980b.json", "deck/c040-9cf4e30c30.json", "deck/c041-5ca54b9f81.json", "deck/c042-a8d1a065d8.json", "deck/c043-afccabdb0b.json", "deck/c044-8769cd6988.json", "deck/c045-76168d9740.json", "deck/c046-76e8b50170.json", "deck/c047-7c3498d1a6.json", "deck/c048-7895b5ee8a.json", "deck/c049-64cfec303e.json", "deck/c050-9d45e7b3c2.json", "deck/c051-237bb12b8a.json", "deck/c052-6825eb8206.json", "deck/c053-87bb9deb81.json", "deck/p000-910506e2ea.json", "deck/p001-4086ec99c1.json", "deck/p002-0351a2c8f3.json", "deck/p003-a7a8b9e26b.json", "deck/p004-a2e350d0db.json", "deck/p005-5a5602ac88.json", "deck/p006-e010c2117a.json", "deck/p007-3991eac9b9.json", "deck/p008-43d8f2b1a7.json", "deck/p009-284123ba54.json", "deck/p010-907e5bf179.json", "deck/p011-7b1bbbc7fc.json", "deck/p012-73fef41c07.json", "deck/p013-1b5098f867.json", "deck/p014-4cedfe8459.json", "deck/p015-7d167b8189.json", "deck/p016-6988b7bbde.json", "deck/p017-2b112cc214.json", "deck/p018-64fe66e69b.json", "deck/p019-e0bdaa30f8.json", "deck/p020-ad8e28bb59.json", "deck/p021-c5ca2e811f.json", "deck/p022-15b226191a.json", "deck/p023-c6ba62410a.json", "deck/p024-b235176523.json", "deck/p025-49d2e6e137.json", "deck/p026-3e1de193af.json", "deck/p027-831739314f.json", "deck/p028-3bbcc7792c.json"];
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
