// Crux Drills offline support (written by publish_site.py). Version: ac4c5ba8f248
const SHELL = "crux-shell-ac4c5ba8f248";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5b22d9286a.json", "deck/c001-a24e88c5eb.json", "deck/c002-ec6bb938d7.json", "deck/c003-d2ab2080bb.json", "deck/c004-80eb158e8c.json", "deck/c005-c7d03196a1.json", "deck/c006-3b9ce39cd9.json", "deck/c007-0d7944f435.json", "deck/c008-689e1a92f7.json", "deck/c009-4a4bba53b0.json", "deck/c010-c5adebad02.json", "deck/c011-9db6063a29.json", "deck/c012-eb69878a45.json", "deck/c013-094d7eb5ef.json", "deck/c014-6acf43f33a.json", "deck/c015-ff05263884.json", "deck/c016-384f8915f6.json", "deck/c017-3b39bb98ba.json", "deck/c018-369a07797a.json", "deck/c019-122a93db89.json", "deck/c020-042e268c87.json", "deck/c021-4aee118824.json", "deck/c022-7fa931aa0e.json", "deck/c023-e4633405f5.json", "deck/c024-03665d062c.json", "deck/c025-f3223c8ef5.json", "deck/c026-3a50dac5d0.json", "deck/c027-4ac15df84e.json", "deck/c028-11a9aa4453.json", "deck/c029-64b5257b31.json", "deck/c030-8773655269.json", "deck/c031-642a789149.json", "deck/c032-06a18fc43d.json", "deck/c033-0b266b9a27.json", "deck/c034-303081c74d.json", "deck/c035-fa87f625e6.json", "deck/c036-d47f4e6fe8.json", "deck/c037-4f3527cf0c.json", "deck/c038-bf9875b8e3.json", "deck/c039-e2e98232bf.json", "deck/c040-24a917b835.json", "deck/c041-6616971227.json", "deck/c042-880b4ff859.json", "deck/c043-b402a55cc7.json", "deck/c044-3fd8937b51.json", "deck/c045-df41064ad9.json", "deck/c046-1bba6738df.json", "deck/p000-33688ad4e2.json", "deck/p001-8d1ca902ca.json", "deck/p002-7fb24bbbdf.json", "deck/p003-063dbc173b.json", "deck/p004-3614d4f285.json", "deck/p005-7565f263aa.json", "deck/p006-7c68e593bb.json", "deck/p007-9042b15749.json", "deck/p008-657058218e.json", "deck/p009-944877b760.json", "deck/p010-b0f8839822.json", "deck/p011-3728c8a8f6.json", "deck/p012-d5b17c5f75.json", "deck/p013-d2052eab16.json", "deck/p014-ae816cc6ba.json", "deck/p015-047479030d.json", "deck/p016-51c7350ab3.json", "deck/p017-eacc81ae9e.json", "deck/p018-e4c0ca7a91.json", "deck/p019-d3fdbc4c41.json", "deck/p020-04e9f938bc.json", "deck/p021-22155e0a73.json"];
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
