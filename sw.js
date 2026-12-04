// Crux Drills offline support (written by publish_site.py). Version: 05ad006873fe
const SHELL = "crux-shell-05ad006873fe";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7fce43955e.json", "deck/c001-82af0a752d.json", "deck/c002-aae1ccf489.json", "deck/c003-1fbfe71a63.json", "deck/c004-f07802423f.json", "deck/c005-6d08209407.json", "deck/c006-07b0c5cd5f.json", "deck/c007-0b1b1f5c55.json", "deck/c008-a8a8126d59.json", "deck/c009-22de2f80de.json", "deck/c010-10288511ad.json", "deck/c011-e9f91c777b.json", "deck/c012-9c39c527e7.json", "deck/c013-fda850f729.json", "deck/c014-5d907d048d.json", "deck/c015-0a46a827f3.json", "deck/c016-ffe4870f67.json", "deck/c017-9a7f5ae89b.json", "deck/c018-f7f91f9a1e.json", "deck/c019-70a9616a90.json", "deck/c020-0bd7b1ff36.json", "deck/c021-9382c8891c.json", "deck/c022-0d70bc1882.json", "deck/c023-baf3d42a3a.json", "deck/c024-e6f72889f1.json", "deck/c025-0cc8e0e881.json", "deck/c026-9144e07084.json", "deck/c027-d8837683dd.json", "deck/c028-99562dff7f.json", "deck/c029-76c211011e.json", "deck/c030-a5eaa54d2f.json", "deck/c031-7f2c3d3793.json", "deck/c032-be3ea4f2b6.json", "deck/c033-9ae313b4ef.json", "deck/c034-e7ea4ef2a1.json", "deck/c035-3eebda652f.json", "deck/c036-0ec5e91658.json", "deck/c037-34a792268e.json", "deck/c038-860fe1d25e.json", "deck/c039-30deea93f9.json", "deck/c040-6536c2eec8.json", "deck/c041-20be77a4b1.json", "deck/c042-3c9fd70ea2.json", "deck/c043-1fc77b291f.json", "deck/c044-c3784e965c.json", "deck/c045-b91f81c392.json", "deck/c046-6a2f195ef7.json", "deck/c047-596dd5907c.json", "deck/c048-f5e01465fd.json", "deck/c049-626d705972.json", "deck/c050-448c080f0c.json", "deck/c051-75d7fc05fa.json", "deck/c052-98647df22b.json", "deck/c053-1854dec653.json", "deck/p000-674a1fc7d8.json", "deck/p001-3c87f1ca89.json", "deck/p002-ecf1641f71.json", "deck/p003-82d94ae5b5.json", "deck/p004-306f3b0221.json", "deck/p005-d1a585957c.json", "deck/p006-e010c2117a.json", "deck/p007-a1f8e29619.json", "deck/p008-c1aecffbbd.json", "deck/p009-8bb1b15217.json", "deck/p010-e12ea41430.json", "deck/p011-2947d4521c.json", "deck/p012-cd69398e13.json", "deck/p013-5cd3475b4a.json", "deck/p014-a2fbfd3709.json", "deck/p015-e2a87f9a66.json", "deck/p016-98b4a3850f.json", "deck/p017-4842973410.json", "deck/p018-24d197295d.json", "deck/p019-0286645246.json", "deck/p020-df644a883b.json", "deck/p021-0c49c653ac.json", "deck/p022-df31902a3b.json", "deck/p023-483ad5ea86.json", "deck/p024-bbcfa5c5c8.json", "deck/p025-ce41e4a892.json", "deck/p026-9632ccd4fa.json", "deck/p027-d9a1eccf02.json", "deck/p028-3786942862.json"];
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
