// Crux Drills offline support (written by publish_site.py). Version: 6b520364acd5
const SHELL = "crux-shell-6b520364acd5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-11378263a4.json", "deck/c001-efe656257c.json", "deck/c002-77e927f004.json", "deck/c003-37bdc97ee8.json", "deck/c004-2564c24459.json", "deck/c005-6379923591.json", "deck/c006-02ec1e7342.json", "deck/c007-9d09adfc0f.json", "deck/c008-8125a60dff.json", "deck/c009-cbf4be5ad3.json", "deck/c010-2ab41684bf.json", "deck/c011-8cb0dc5798.json", "deck/c012-7676555d60.json", "deck/c013-9503414110.json", "deck/c014-84358cefe1.json", "deck/c015-deb657dd9b.json", "deck/c016-a585115fa0.json", "deck/c017-b3f679ddf9.json", "deck/c018-d48b94c590.json", "deck/c019-d432e5b3e6.json", "deck/c020-184d9d141e.json", "deck/c021-b3fb6ed473.json", "deck/c022-c5d384ff87.json", "deck/c023-9799295cfc.json", "deck/c024-c986926b8d.json", "deck/c025-31c5a096c6.json", "deck/c026-40a89de24f.json", "deck/c027-266e0dd343.json", "deck/c028-dfede2e1d3.json", "deck/c029-68e74554da.json", "deck/c030-1f9832a962.json", "deck/c031-fed3ed19bc.json", "deck/c032-23fb2d9be0.json", "deck/c033-2b8add89c2.json", "deck/c034-3d87d17191.json", "deck/c035-ebeed8a4ed.json", "deck/c036-01811597aa.json", "deck/c037-beac6d61a7.json", "deck/c038-af22f10c9d.json", "deck/p000-7a0441ccf0.json", "deck/p001-9ecc259943.json", "deck/p002-b788186430.json", "deck/p003-bcffbfc428.json", "deck/p004-35f6fe7d4e.json", "deck/p005-11ba091f62.json", "deck/p006-60db93145c.json", "deck/p007-6fa23f649a.json", "deck/p008-e67cbe7f90.json", "deck/p009-81dbe90836.json", "deck/p010-0a0d5c0de5.json", "deck/p011-eca8f1ace7.json", "deck/p012-d24193ec21.json", "deck/p013-ec9122b9de.json", "deck/p014-571c3fca60.json", "deck/p015-97770225d1.json"];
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
