// Crux Drills offline support (written by publish_site.py). Version: 5db39c6e2d87
const SHELL = "crux-shell-5db39c6e2d87";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-354b07bafa.json", "deck/c001-b73ce19ef7.json", "deck/c002-816451e716.json", "deck/c003-28eebe4e2d.json", "deck/c004-f37ab9323c.json", "deck/c005-8f3f974e11.json", "deck/c006-d0260f14b9.json", "deck/c007-fc4ceef09b.json", "deck/c008-d42eec0b2d.json", "deck/c009-ce19a36c6f.json", "deck/c010-c5990d575a.json", "deck/c011-c8e97e1112.json", "deck/c012-77d49842da.json", "deck/c013-4a4cc1e655.json", "deck/c014-7b375ddd1a.json", "deck/c015-f387699905.json", "deck/c016-b1165596fa.json", "deck/c017-fb1c6e5bb0.json", "deck/c018-35736a79d1.json", "deck/c019-6aa1de444d.json", "deck/c020-af50f743bd.json", "deck/c021-1ab04dd669.json", "deck/c022-2523b2036e.json", "deck/c023-e1ed1e5490.json", "deck/c024-4bfc960047.json", "deck/c025-bfac565185.json", "deck/c026-f09241a1e4.json", "deck/c027-4bfe83a62d.json", "deck/c028-4772639637.json", "deck/c029-59d6ad5c43.json", "deck/c030-8a2e03d052.json", "deck/c031-5d465b7fbc.json", "deck/c032-888debb5f9.json", "deck/c033-cad8f255a8.json", "deck/c034-474299a2a7.json", "deck/c035-1362b94c17.json", "deck/c036-e20a5473b3.json", "deck/c037-93c4f3f619.json", "deck/c038-237b15e29e.json", "deck/c039-fd229a7e91.json", "deck/c040-11e4be0a80.json", "deck/c041-2625535f01.json", "deck/c042-c85db6fb6f.json", "deck/p000-933b8e245e.json", "deck/p001-82c8d3b6cc.json", "deck/p002-1c1fd19e97.json", "deck/p003-f6f4697a04.json", "deck/p004-dc1e9bd1a0.json", "deck/p005-ba2146d7dd.json", "deck/p006-ac6f84a31e.json", "deck/p007-294637e299.json", "deck/p008-74770021bd.json", "deck/p009-f023dba955.json", "deck/p010-2e4fe2a709.json", "deck/p011-49a82de4d9.json", "deck/p012-e55746765e.json", "deck/p013-631b8a54e4.json", "deck/p014-d9811b3d55.json", "deck/p015-c5ab4b2b14.json", "deck/p016-481b1dbc1a.json", "deck/p017-cd55702c1f.json", "deck/p018-11c2ae8961.json", "deck/p019-33bca3f087.json"];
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
