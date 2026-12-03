// Crux Drills offline support (written by publish_site.py). Version: 9c1ba18d8671
const SHELL = "crux-shell-9c1ba18d8671";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8810ebfee6.json", "deck/c001-19727d62c5.json", "deck/c002-1d553c63c5.json", "deck/c003-8f71ff69cc.json", "deck/c004-eed2b80d3f.json", "deck/c005-a00918c734.json", "deck/c006-c09d2f4164.json", "deck/c007-f76591a54e.json", "deck/c008-0bd3c19420.json", "deck/c009-c13ee045a8.json", "deck/c010-92cb98fc16.json", "deck/c011-c2c3479190.json", "deck/c012-69146cbd7d.json", "deck/c013-34d2791633.json", "deck/c014-5a259e90ef.json", "deck/c015-e13ec8523b.json", "deck/c016-6a87fd60dc.json", "deck/c017-c82f9444d3.json", "deck/c018-6cb0336620.json", "deck/c019-8b9c8f4255.json", "deck/c020-e9d9116889.json", "deck/c021-8d44dacfa6.json", "deck/c022-32e573b392.json", "deck/c023-004c584557.json", "deck/c024-1c5a48ae3a.json", "deck/c025-558146537c.json", "deck/c026-a2bb7b3289.json", "deck/c027-4e305afad1.json", "deck/c028-bc06421bb2.json", "deck/c029-00bc06d33e.json", "deck/c030-448ec4b2c0.json", "deck/c031-c249dd4def.json", "deck/c032-800ef1cc31.json", "deck/c033-c1e8dc7104.json", "deck/c034-dd95dac87c.json", "deck/c035-2cc48db463.json", "deck/c036-d2abe33bac.json", "deck/c037-b07a4119da.json", "deck/c038-301734de88.json", "deck/c039-69d9ac14d9.json", "deck/c040-9f67a7a16e.json", "deck/c041-c4743de6c1.json", "deck/c042-7c10cb0339.json", "deck/c043-0f88439a82.json", "deck/c044-b2d44f3d82.json", "deck/c045-43cd909727.json", "deck/c046-1ba6d5c541.json", "deck/c047-dd7ce44abf.json", "deck/p000-4c998c21e4.json", "deck/p001-5856b929fe.json", "deck/p002-9be6c66da0.json", "deck/p003-72199fd389.json", "deck/p004-a8e7417475.json", "deck/p005-36ca616310.json", "deck/p006-dfb941bc8b.json", "deck/p007-334fcb63a1.json", "deck/p008-10040bff1d.json", "deck/p009-9ac67364ac.json", "deck/p010-d4439b7362.json", "deck/p011-55c13ed7b7.json", "deck/p012-b43badf92d.json", "deck/p013-652eb1c0cb.json", "deck/p014-df6ef5737d.json", "deck/p015-8fb5bddacd.json", "deck/p016-554aece132.json", "deck/p017-7c03840001.json", "deck/p018-0c594aeaae.json", "deck/p019-40285af1bc.json", "deck/p020-68c5434c4e.json", "deck/p021-350c40850e.json", "deck/p022-1bddef255e.json"];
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
