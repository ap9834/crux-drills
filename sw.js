// Crux Drills offline support (written by publish_site.py). Version: 1a078ca1ae3a
const SHELL = "crux-shell-1a078ca1ae3a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-81f1b15b8e.json", "deck/c001-dc1a39105d.json", "deck/c002-4aa17f3409.json", "deck/c003-1540bbcad3.json", "deck/c004-11825d8c8a.json", "deck/c005-7781b52cd8.json", "deck/c006-48814b1c09.json", "deck/c007-0db9876745.json", "deck/c008-2e089362be.json", "deck/c009-4f93496dbc.json", "deck/c010-97f5998313.json", "deck/c011-6c942d32ba.json", "deck/c012-44c534756e.json", "deck/c013-32cd94d734.json", "deck/c014-20e78356bd.json", "deck/c015-00ad8ae701.json", "deck/c016-4cb6711d50.json", "deck/c017-10dce74673.json", "deck/c018-acef4500d6.json", "deck/c019-c478db4e37.json", "deck/c020-db6c007ea5.json", "deck/c021-b8908506f2.json", "deck/c022-7e04089cf6.json", "deck/c023-e9fbc950d9.json", "deck/c024-3352ebe692.json", "deck/c025-fa2d66025c.json", "deck/c026-7b61646d88.json", "deck/c027-16ea79b56a.json", "deck/c028-1364434246.json", "deck/c029-21c946c26e.json", "deck/c030-0464326fd7.json", "deck/c031-6f3c2153d4.json", "deck/c032-21302f8ffd.json", "deck/c033-53fe94e519.json", "deck/c034-7032592396.json", "deck/c035-0ce17758a5.json", "deck/c036-83fc69c4e5.json", "deck/c037-75c74538d6.json", "deck/c038-00f4d3bec1.json", "deck/c039-85534ddd8b.json", "deck/c040-cc9f8a4e37.json", "deck/c041-6825d2395a.json", "deck/c042-7d7ca8d259.json", "deck/c043-fac17cfa4e.json", "deck/c044-c2dea12f6d.json", "deck/c045-7c7324fea9.json", "deck/c046-b340d13de3.json", "deck/c047-5d94a072b1.json", "deck/c048-20b6963a2b.json", "deck/c049-6b7403b4fc.json", "deck/c050-176e91d9f4.json", "deck/c051-5afb650816.json", "deck/p000-3012b7ea23.json", "deck/p001-d1014103cb.json", "deck/p002-2d1beb6844.json", "deck/p003-5dd9e501b2.json", "deck/p004-04c7bcf998.json", "deck/p005-d70b24ef3f.json", "deck/p006-55e79e17a8.json", "deck/p007-8756d55e83.json", "deck/p008-dc45d60730.json", "deck/p009-05f5f5ebd4.json", "deck/p010-84a2f0df1e.json", "deck/p011-8322ff0f72.json", "deck/p012-7d80aebf6a.json", "deck/p013-f21bb8dc0a.json", "deck/p014-505df1d1d5.json", "deck/p015-1eb6c80a45.json", "deck/p016-9527f7e493.json", "deck/p017-7943fae4fe.json", "deck/p018-d7b9f9a4a1.json", "deck/p019-657775c532.json", "deck/p020-08e42642bd.json", "deck/p021-b6976bee3a.json", "deck/p022-00de566d68.json", "deck/p023-4a853ade0c.json", "deck/p024-e8553cd463.json", "deck/p025-577a31c7d0.json", "deck/p026-af49f2ab46.json"];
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
