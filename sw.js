// Crux Drills offline support (written by publish_site.py). Version: b761ddd75664
const SHELL = "crux-shell-b761ddd75664";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f0d046585a.json", "deck/c001-d94ba21efb.json", "deck/c002-174a36d3ee.json", "deck/c003-11d183b949.json", "deck/c004-17a8aefd1a.json", "deck/c005-6a68f4b38e.json", "deck/c006-ed22b3ff7c.json", "deck/c007-4313b086ef.json", "deck/c008-192c83219a.json", "deck/c009-2a8db2d070.json", "deck/c010-47207ce67e.json", "deck/c011-1c02b36a24.json", "deck/c012-13dec00325.json", "deck/c013-c7b07cda21.json", "deck/c014-b3375c5dfa.json", "deck/c015-da6e87e6dc.json", "deck/c016-97ac286c64.json", "deck/c017-eb4e7040d7.json", "deck/c018-be40a51807.json", "deck/c019-2eadd55b2b.json", "deck/c020-e58eaa2e3d.json", "deck/c021-496e55fbd2.json", "deck/c022-f0df4d8b98.json", "deck/c023-b7ce4ef6b2.json", "deck/c024-68210d0e7a.json", "deck/c025-c609b21b26.json", "deck/c026-7952955412.json", "deck/c027-7e36c90e86.json", "deck/c028-b92f0fe87c.json", "deck/c029-8e7d120666.json", "deck/c030-a7db7e5e20.json", "deck/c031-84f75bcab7.json", "deck/c032-44f1f416e4.json", "deck/c033-a98f22c4a1.json", "deck/c034-cf5b236f8a.json", "deck/c035-a0ce68e615.json", "deck/c036-52cdfdaa0b.json", "deck/c037-8b9deaa657.json", "deck/c038-686fbcbd2e.json", "deck/p000-d215cb087f.json", "deck/p001-e2fcc87f3f.json", "deck/p002-e8a77e3a9a.json", "deck/p003-970984bab8.json", "deck/p004-b708b61bc0.json", "deck/p005-3846fa757c.json", "deck/p006-0f9d45d314.json", "deck/p007-87c0988c5b.json", "deck/p008-39f2bfb5d4.json", "deck/p009-9ca394df67.json", "deck/p010-6dc9b56ee4.json", "deck/p011-c301976725.json", "deck/p012-b0a123d3a9.json", "deck/p013-0fb748e795.json", "deck/p014-0ba4e94193.json"];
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
