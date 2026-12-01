// Crux Drills offline support (written by publish_site.py). Version: e0fcee270314
const SHELL = "crux-shell-e0fcee270314";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f1fc4a3714.json", "deck/c001-ea3153bc30.json", "deck/c002-78f04eabfa.json", "deck/c003-d1cb132e6c.json", "deck/c004-e4e29f4b1d.json", "deck/c005-05365302ee.json", "deck/c006-77d7be1407.json", "deck/c007-18d5f0bf92.json", "deck/c008-9ed55fbfb4.json", "deck/c009-34a458e226.json", "deck/c010-5c1983337c.json", "deck/c011-2500e5688c.json", "deck/c012-9188cd6711.json", "deck/c013-f69983eb53.json", "deck/c014-ebe0a0ac43.json", "deck/c015-acce116c4e.json", "deck/c016-0b5a999782.json", "deck/c017-434fd9e915.json", "deck/c018-43e5442752.json", "deck/c019-bb92e0fdae.json", "deck/c020-bbe4a13234.json", "deck/c021-6a8402df5a.json", "deck/c022-34da423ce8.json", "deck/c023-0838d6befd.json", "deck/c024-d6ef79bd1f.json", "deck/c025-585ee42349.json", "deck/c026-fdd24a5c5a.json", "deck/c027-549905ea71.json", "deck/c028-1c4bde609a.json", "deck/c029-04d8fa777b.json", "deck/c030-6dae8597f0.json", "deck/c031-d0290bb6f3.json", "deck/c032-0502bbf968.json", "deck/c033-af5ed98961.json", "deck/c034-ed91d8f2b0.json", "deck/c035-e65ee4e6c8.json", "deck/c036-969df92022.json", "deck/c037-86fd9d5ef1.json", "deck/c038-0c3efa9d6d.json", "deck/c039-12f57b8421.json", "deck/c040-a04b323ea5.json", "deck/p000-72658059db.json", "deck/p001-cec723e122.json", "deck/p002-994342c651.json", "deck/p003-21d9d61307.json", "deck/p004-563a2b0482.json", "deck/p005-d65a54cbb0.json", "deck/p006-68ef731e30.json", "deck/p007-22c630c32e.json", "deck/p008-ef100437d7.json", "deck/p009-0a7af790ff.json", "deck/p010-05beb96fe3.json", "deck/p011-a89ac682b0.json", "deck/p012-e26408822c.json", "deck/p013-f71b15f993.json", "deck/p014-e60de146c5.json", "deck/p015-f072a85579.json", "deck/p016-8fee8a82c0.json"];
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
