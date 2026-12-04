// Crux Drills offline support (written by publish_site.py). Version: 60373cab91fa
const SHELL = "crux-shell-60373cab91fa";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-26ae98a615.json", "deck/c001-fbee783740.json", "deck/c002-b00f9c67ed.json", "deck/c003-1e5a1acea5.json", "deck/c004-8de843121c.json", "deck/c005-384dd4c1ad.json", "deck/c006-846abe7555.json", "deck/c007-84e7e9507e.json", "deck/c008-723bfb76ca.json", "deck/c009-bdc3cf0f7d.json", "deck/c010-bec9960f9f.json", "deck/c011-7be5de2863.json", "deck/c012-720523f2f3.json", "deck/c013-601ba6a6fc.json", "deck/c014-4e1fc7fc7e.json", "deck/c015-f01ee62b44.json", "deck/c016-1ca3e46163.json", "deck/c017-0360cd1ecf.json", "deck/c018-ae8e9b34eb.json", "deck/c019-47052f12ed.json", "deck/c020-09ad42751a.json", "deck/c021-aea0dd89dc.json", "deck/c022-0690e93456.json", "deck/c023-95eab2b507.json", "deck/c024-fda9e9607d.json", "deck/c025-5585578cc2.json", "deck/c026-66e138410f.json", "deck/c027-3de0a57e7b.json", "deck/c028-77b5097e3b.json", "deck/c029-220272cb34.json", "deck/c030-bc2b4dbb4c.json", "deck/c031-022f31e063.json", "deck/c032-913a28fdff.json", "deck/c033-d27ef3a97c.json", "deck/c034-4acdc2e368.json", "deck/c035-022e58ff94.json", "deck/c036-7b001506e3.json", "deck/c037-c8098198e3.json", "deck/c038-ab8af76935.json", "deck/c039-eb3dac85f6.json", "deck/c040-884d3ea1a6.json", "deck/c041-1898a4ab29.json", "deck/c042-f082ee27ed.json", "deck/c043-159b2bde81.json", "deck/c044-f4de4fd36b.json", "deck/c045-5a1c6ee733.json", "deck/c046-869fa40b68.json", "deck/c047-03fac24091.json", "deck/c048-d89df88212.json", "deck/c049-784f96f6da.json", "deck/c050-56ec4c3f5e.json", "deck/c051-8256bed0d5.json", "deck/c052-515ffe533b.json", "deck/c053-7d688fe3f8.json", "deck/c054-4862e3ed13.json", "deck/c055-aeeca923cb.json", "deck/p000-d3518d8dc4.json", "deck/p001-37ae5b8684.json", "deck/p002-a3dba427f8.json", "deck/p003-8a715d34ca.json", "deck/p004-b549e01ba5.json", "deck/p005-b659bf84b0.json", "deck/p006-7d88c313d3.json", "deck/p007-6965640fae.json", "deck/p008-23ba87beed.json", "deck/p009-a0ce39b13d.json", "deck/p010-4caf8c14c9.json", "deck/p011-51e7dfc687.json", "deck/p012-22c09aecdc.json", "deck/p013-150d5e8980.json", "deck/p014-1972d48bd1.json", "deck/p015-909357cce9.json", "deck/p016-57444950e3.json", "deck/p017-a8ae976b10.json", "deck/p018-18f907bed3.json", "deck/p019-09ee49389a.json", "deck/p020-3e4b43d339.json", "deck/p021-2f8b4f0e19.json", "deck/p022-2884464af4.json", "deck/p023-6076e2cc35.json", "deck/p024-f5233883b8.json", "deck/p025-208f37003e.json", "deck/p026-cc65337fcb.json", "deck/p027-fb9925fbb4.json", "deck/p028-e8d8168156.json", "deck/p029-7f65aafbd9.json"];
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
