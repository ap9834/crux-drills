// Crux Drills offline support (written by publish_site.py). Version: feba86594619
const SHELL = "crux-shell-feba86594619";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-202762e39c.json", "deck/c001-d036eaa222.json", "deck/c002-67378b6433.json", "deck/c003-7137cd631a.json", "deck/c004-f567f5669f.json", "deck/c005-b6e2ea1cfc.json", "deck/c006-d7a83c9a4e.json", "deck/c007-dbeec5b0e7.json", "deck/c008-3531c43b4a.json", "deck/c009-f759b846d1.json", "deck/c010-e0b9a5a112.json", "deck/c011-20fb9e894b.json", "deck/c012-a3d5da760b.json", "deck/c013-01c4a66b08.json", "deck/c014-cc827bcb2d.json", "deck/c015-3238c73ef8.json", "deck/c016-1bd1540d25.json", "deck/c017-4dade47e47.json", "deck/c018-73e5076a4d.json", "deck/c019-2e3f0f20c7.json", "deck/c020-5e5c393321.json", "deck/c021-65204138b3.json", "deck/c022-12929066bf.json", "deck/c023-784e67435e.json", "deck/c024-0318f159dc.json", "deck/c025-5fe0a05e96.json", "deck/c026-29e57b22be.json", "deck/c027-be4cb04f5c.json", "deck/c028-15fd4cb1a9.json", "deck/c029-a3ffce03fc.json", "deck/c030-5a82f4824d.json", "deck/c031-ae65bf49eb.json", "deck/c032-b5f607e592.json", "deck/c033-645e830ad4.json", "deck/c034-8023c67649.json", "deck/c035-5403acac6d.json", "deck/c036-4206cdba61.json", "deck/c037-f0db01ea10.json", "deck/c038-f15f62eb73.json", "deck/c039-7e1869b70e.json", "deck/c040-76d31fabc3.json", "deck/c041-77e429f48f.json", "deck/c042-e065e02b03.json", "deck/c043-0f411938bd.json", "deck/c044-afe3286225.json", "deck/c045-265b15f478.json", "deck/c046-c2cf8221a8.json", "deck/c047-30a50922c1.json", "deck/c048-42847f46a4.json", "deck/c049-4f1c493e15.json", "deck/p000-b3bbb9749d.json", "deck/p001-42127f7520.json", "deck/p002-601cc3033b.json", "deck/p003-99a804db0d.json", "deck/p004-65c4421372.json", "deck/p005-bb22bba30b.json", "deck/p006-6b92e738b1.json", "deck/p007-d953c4adf7.json", "deck/p008-1ccd0fd4b6.json", "deck/p009-0acae2bdab.json", "deck/p010-b5f5c8fa28.json", "deck/p011-d0aa299600.json", "deck/p012-e51cebb052.json", "deck/p013-4894cc179f.json", "deck/p014-978dbbfca4.json", "deck/p015-924289ec90.json", "deck/p016-aca3498a6f.json", "deck/p017-e086eebfad.json", "deck/p018-a66925da18.json", "deck/p019-8302a011dc.json", "deck/p020-08e8929071.json", "deck/p021-60121d81c0.json", "deck/p022-52d6ac84e9.json", "deck/p023-9a00804952.json", "deck/p024-a41ae559c6.json", "deck/p025-dedfeb87cc.json"];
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
