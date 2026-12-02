// Crux Drills offline support (written by publish_site.py). Version: 18a3ad899f98
const SHELL = "crux-shell-18a3ad899f98";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c45351b3ab.json", "deck/c001-da887439f8.json", "deck/c002-c60f7bbf9a.json", "deck/c003-2930692071.json", "deck/c004-d1aa0e8855.json", "deck/c005-cc99f0ca7a.json", "deck/c006-d216f00212.json", "deck/c007-bf5e236592.json", "deck/c008-0b8aaec11d.json", "deck/c009-1512842ff3.json", "deck/c010-21073172bc.json", "deck/c011-bebf7df875.json", "deck/c012-6e9c85741e.json", "deck/c013-938f199049.json", "deck/c014-4a27ba9a85.json", "deck/c015-7201074cf9.json", "deck/c016-71b3d8bef1.json", "deck/c017-a64b8b4d3c.json", "deck/c018-4a022078a1.json", "deck/c019-b07189f752.json", "deck/c020-0930a3a38e.json", "deck/c021-67dd38c860.json", "deck/c022-b971804648.json", "deck/c023-b19eadce1e.json", "deck/c024-cd268c27d3.json", "deck/c025-6ef458eac8.json", "deck/c026-b6f6a926eb.json", "deck/c027-b287b77b04.json", "deck/c028-647a417aca.json", "deck/c029-fe3dd481ca.json", "deck/c030-25feab2bfe.json", "deck/c031-e6035da348.json", "deck/c032-b61e41ce2d.json", "deck/c033-f6c0a23002.json", "deck/c034-e5d0edd713.json", "deck/c035-67e9f438db.json", "deck/c036-fbb9b80d03.json", "deck/c037-8b914fcdc6.json", "deck/c038-87bd98a1d1.json", "deck/c039-14e7839269.json", "deck/c040-29bf8da69d.json", "deck/c041-6dbbfd3da2.json", "deck/c042-1ee7e1190f.json", "deck/c043-7e5bdbdfb4.json", "deck/c044-00121936d0.json", "deck/c045-312bbb6704.json", "deck/p000-bb221c896e.json", "deck/p001-8ab3e31053.json", "deck/p002-03fa9df3df.json", "deck/p003-e8f8502f77.json", "deck/p004-b23ac291f1.json", "deck/p005-55224a2478.json", "deck/p006-9b2c82f399.json", "deck/p007-3de4b9cc15.json", "deck/p008-a139de9c08.json", "deck/p009-d8cb9b601a.json", "deck/p010-7a92637538.json", "deck/p011-7da7a4c943.json", "deck/p012-052a0f80a7.json", "deck/p013-0eb12b5e0f.json", "deck/p014-7a0bf93cdf.json", "deck/p015-b096b59d47.json", "deck/p016-84daa3ebda.json", "deck/p017-7bd519eac0.json", "deck/p018-1c1e3f422b.json", "deck/p019-c8efdb2d49.json", "deck/p020-80ccadcca3.json", "deck/p021-362d46b03e.json"];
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
