// Crux Drills offline support (written by publish_site.py). Version: 2b4ed17b44ba
const SHELL = "crux-shell-2b4ed17b44ba";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e119bc94ad.json", "deck/c001-f836686728.json", "deck/c002-97b8360cc2.json", "deck/c003-4fb16ac944.json", "deck/c004-20ec6c89a2.json", "deck/c005-5d01755565.json", "deck/c006-6d66cf9031.json", "deck/c007-44d12fbd20.json", "deck/c008-29a477c37c.json", "deck/c009-088532ebe0.json", "deck/c010-0489f379a8.json", "deck/c011-cf67e4bba4.json", "deck/c012-d4ba1bb1cd.json", "deck/c013-fd96bf0258.json", "deck/c014-202fcb752b.json", "deck/c015-c56f5ea7ca.json", "deck/c016-b39ed369e6.json", "deck/c017-87163d2bef.json", "deck/c018-bf64312569.json", "deck/c019-58fb512107.json", "deck/c020-ff6822aa88.json", "deck/c021-939b2afa99.json", "deck/c022-5b24a08579.json", "deck/c023-515538b9c3.json", "deck/c024-c85e3b219a.json", "deck/c025-11386034a3.json", "deck/c026-5caee3a796.json", "deck/c027-a3050bf706.json", "deck/c028-54e25a544a.json", "deck/c029-9f51a319ba.json", "deck/c030-b90b2dfe50.json", "deck/c031-6c03bc50cc.json", "deck/c032-deb594135f.json", "deck/c033-518be88269.json", "deck/c034-bfb559eb04.json", "deck/c035-a615d08867.json", "deck/c036-da54cb565a.json", "deck/c037-463f9d0a9a.json", "deck/c038-d3da1c97a9.json", "deck/p000-682329a7e7.json", "deck/p001-9ecc259943.json", "deck/p002-733c64ca5d.json", "deck/p003-27ec871206.json", "deck/p004-0df3f157e7.json", "deck/p005-11ba091f62.json", "deck/p006-d7f47d26b7.json", "deck/p007-9841c3f509.json", "deck/p008-a0e6425a63.json", "deck/p009-81dbe90836.json", "deck/p010-07a454e860.json", "deck/p011-880db828d1.json", "deck/p012-1a8c64b598.json", "deck/p013-b1b55066bc.json", "deck/p014-7dd72ced3f.json", "deck/p015-a2b6aaf80b.json"];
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
