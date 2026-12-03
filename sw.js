// Crux Drills offline support (written by publish_site.py). Version: 9ab756804fd9
const SHELL = "crux-shell-9ab756804fd9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6458bb2b23.json", "deck/c001-a8604fc620.json", "deck/c002-b3df5fd3bf.json", "deck/c003-f5b585a31b.json", "deck/c004-5f1e8f822e.json", "deck/c005-216a72b617.json", "deck/c006-1cd69bcfca.json", "deck/c007-f3e3a7cd18.json", "deck/c008-2bf5c0f16d.json", "deck/c009-9d2aac5a4d.json", "deck/c010-3c5bbc4d54.json", "deck/c011-54523e46ec.json", "deck/c012-07b98f5d3c.json", "deck/c013-96eb38bd23.json", "deck/c014-56c7f9c3c2.json", "deck/c015-14b34f39aa.json", "deck/c016-01b040b934.json", "deck/c017-29f691f822.json", "deck/c018-23f6fef592.json", "deck/c019-c9364d970e.json", "deck/c020-9f53e59a73.json", "deck/c021-175fe085bb.json", "deck/c022-8b1c0d62b2.json", "deck/c023-0b68ab10f7.json", "deck/c024-fc8a541557.json", "deck/c025-79900f4784.json", "deck/c026-b43d696852.json", "deck/c027-6e00e6006d.json", "deck/c028-f3972c2fbf.json", "deck/c029-12d2368d48.json", "deck/c030-c0e186f990.json", "deck/c031-5ef75082c6.json", "deck/c032-a5c6571c1d.json", "deck/c033-26610c2259.json", "deck/c034-8d6a9e033b.json", "deck/c035-eeffb33f01.json", "deck/c036-c0b5762a6c.json", "deck/c037-613433c29e.json", "deck/c038-b65aa53149.json", "deck/c039-55763039d2.json", "deck/c040-893b9d1d8d.json", "deck/c041-2108e96da7.json", "deck/c042-4b32e3ab79.json", "deck/c043-e9ec182091.json", "deck/c044-8358e4ba9e.json", "deck/c045-9520271c1d.json", "deck/c046-82ffb12acc.json", "deck/p000-10a50298dc.json", "deck/p001-9e666b1da7.json", "deck/p002-cd4ef07e9b.json", "deck/p003-4e9511a2aa.json", "deck/p004-04e443bd9c.json", "deck/p005-112b60d2eb.json", "deck/p006-bdcc67cf18.json", "deck/p007-d21a79f2d0.json", "deck/p008-e0ba60c3d9.json", "deck/p009-bebcb57984.json", "deck/p010-26de65386f.json", "deck/p011-a847efabd1.json", "deck/p012-ddfa1b9f33.json", "deck/p013-fbdd45cddc.json", "deck/p014-6d69732f7c.json", "deck/p015-01c992fa32.json", "deck/p016-eb5c3c10f8.json", "deck/p017-d72ce8d64f.json", "deck/p018-9968326ad8.json", "deck/p019-7172cb04e3.json", "deck/p020-9d9ff892ad.json", "deck/p021-730fb4a1a9.json", "deck/p022-435ec0baea.json"];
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
