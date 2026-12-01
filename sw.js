// Crux Drills offline support (written by publish_site.py). Version: da99a89f19fb
const SHELL = "crux-shell-da99a89f19fb";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8c413f956e.json", "deck/c001-0a4dfde4f4.json", "deck/c002-42f5b35fc0.json", "deck/c003-efdb4bc119.json", "deck/c004-e4995d1274.json", "deck/c005-f5c2c510a3.json", "deck/c006-838a3d832f.json", "deck/c007-1ee3e32b83.json", "deck/c008-55af3d4bea.json", "deck/c009-6205bb166d.json", "deck/c010-710c2606a6.json", "deck/c011-0b5a53138e.json", "deck/c012-e587dc158a.json", "deck/c013-cdc6a84649.json", "deck/c014-98d02ab2ab.json", "deck/c015-ad578a1913.json", "deck/c016-98d599c77d.json", "deck/c017-1737cf6046.json", "deck/c018-35c79295bf.json", "deck/c019-6150c9c6c5.json", "deck/c020-8e42f5bd5d.json", "deck/c021-061b983e6d.json", "deck/c022-65a08df3ff.json", "deck/c023-6690e0b539.json", "deck/c024-60e8109cc4.json", "deck/c025-7b336a1864.json", "deck/c026-82b509f85c.json", "deck/c027-7c6b1b2018.json", "deck/c028-fa5ed16a76.json", "deck/c029-4b57fd35c4.json", "deck/c030-a0c38ac4ec.json", "deck/c031-4a2600f2c1.json", "deck/c032-31a1783e34.json", "deck/c033-e8db155040.json", "deck/c034-3d6cb30ec7.json", "deck/c035-efa85c9878.json", "deck/c036-d1238feb33.json", "deck/c037-8c8d8161fd.json", "deck/c038-dd0955f58f.json", "deck/p000-f8a95b9e85.json", "deck/p001-e4802210cf.json", "deck/p002-8f92aa1ed5.json", "deck/p003-963ef7db3d.json", "deck/p004-7604be9650.json", "deck/p005-8155e139ba.json", "deck/p006-cd5620eec6.json", "deck/p007-4fc07ef377.json", "deck/p008-8e619a1d2c.json", "deck/p009-3bdeef54d9.json", "deck/p010-e40e4df5d9.json", "deck/p011-f8390e25dd.json", "deck/p012-4544613337.json", "deck/p013-7675c680dc.json", "deck/p014-631f1477ff.json"];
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
