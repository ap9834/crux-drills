// Crux Drills offline support (written by publish_site.py). Version: 630f6ca4f7a5
const SHELL = "crux-shell-630f6ca4f7a5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-13019371ea.json", "deck/c001-e2b477d4f0.json", "deck/c002-08158570ec.json", "deck/c003-fec4507541.json", "deck/c004-ae1c4172dc.json", "deck/c005-434d1d5085.json", "deck/c006-951d95ea6c.json", "deck/c007-cfdf557bf6.json", "deck/c008-65066ac954.json", "deck/c009-682340eb52.json", "deck/c010-08a2256c48.json", "deck/c011-42184cb8fa.json", "deck/c012-84fa269f62.json", "deck/c013-4782057cd4.json", "deck/c014-2d6b199388.json", "deck/c015-1a46213e64.json", "deck/c016-d322133765.json", "deck/c017-deab963199.json", "deck/c018-b9d4866fbc.json", "deck/c019-f51107d3d4.json", "deck/c020-e02597a30b.json", "deck/c021-e1e6f734ff.json", "deck/c022-0ed6d250a4.json", "deck/c023-29934b3961.json", "deck/c024-50925b9836.json", "deck/c025-7de92527b6.json", "deck/c026-d0561c3e73.json", "deck/c027-d1227e87ae.json", "deck/c028-20baf794e7.json", "deck/c029-7c04d56ecb.json", "deck/c030-f5cff4dfd0.json", "deck/c031-daf1af9b04.json", "deck/c032-d55e19ce40.json", "deck/c033-904812bc5f.json", "deck/c034-d4a940534e.json", "deck/c035-0a7d581102.json", "deck/c036-dd384246b3.json", "deck/c037-1307030d7d.json", "deck/c038-2f5052abab.json", "deck/c039-35b7c0dbe4.json", "deck/c040-5dd4e095e3.json", "deck/c041-b19eb08c4a.json", "deck/c042-4b3d7126c1.json", "deck/c043-54b8e03451.json", "deck/c044-3f44ed4d89.json", "deck/c045-ddf6adcd4d.json", "deck/c046-6bcf466fc1.json", "deck/c047-391dac3575.json", "deck/c048-63b0dab292.json", "deck/c049-041acf1001.json", "deck/p000-54b6c828a6.json", "deck/p001-baf164bb3c.json", "deck/p002-cc644b8aa9.json", "deck/p003-d40cc8fada.json", "deck/p004-b08c95b325.json", "deck/p005-04bdb341f0.json", "deck/p006-88efc56c76.json", "deck/p007-689e27fe30.json", "deck/p008-d08a116535.json", "deck/p009-e8dc077ff1.json", "deck/p010-5c818a423f.json", "deck/p011-608d4c337b.json", "deck/p012-9e04d9271e.json", "deck/p013-7da386aeff.json", "deck/p014-565bd391c3.json", "deck/p015-d878dc055a.json", "deck/p016-849fe8ab64.json", "deck/p017-a177ed8240.json", "deck/p018-c0fc034323.json", "deck/p019-917185ef12.json", "deck/p020-1ac02e8a2d.json", "deck/p021-58e2132275.json", "deck/p022-8e3b3de757.json", "deck/p023-563ebf713a.json", "deck/p024-488d5eef62.json"];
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
