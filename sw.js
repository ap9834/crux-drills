// Crux Drills offline support (written by publish_site.py). Version: 3712a7668c28
const SHELL = "crux-shell-3712a7668c28";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6763d32e43.json", "deck/c001-5b8ec6a7a1.json", "deck/c002-240f2b83f8.json", "deck/c003-755432e66f.json", "deck/c004-5ef73c71f9.json", "deck/c005-4996d1a859.json", "deck/c006-bdf5ec8623.json", "deck/c007-78c605bc59.json", "deck/c008-771521f1ac.json", "deck/c009-c5b7482e38.json", "deck/c010-2eab12a1c4.json", "deck/c011-7da6e29e25.json", "deck/c012-f2f90a1327.json", "deck/c013-3be56331c5.json", "deck/c014-1761e23b8d.json", "deck/c015-3816dc0723.json", "deck/c016-41503f11ef.json", "deck/c017-60381ddb7b.json", "deck/c018-2562cd73c3.json", "deck/c019-26ebf63c6e.json", "deck/c020-b48f5b8c6d.json", "deck/c021-9f965916fc.json", "deck/c022-f4ef08283d.json", "deck/c023-433c62fc89.json", "deck/c024-f426659cb1.json", "deck/c025-c897feabb1.json", "deck/c026-17e820a57d.json", "deck/c027-7b48ce6b31.json", "deck/c028-82435ad4bd.json", "deck/c029-8807c93f29.json", "deck/c030-a45a7ba8fc.json", "deck/c031-16312a604f.json", "deck/c032-6447323350.json", "deck/c033-6a4fd94bdd.json", "deck/c034-c3692ca63e.json", "deck/c035-15db538c3a.json", "deck/c036-d6f599e2bb.json", "deck/c037-ede222c1f5.json", "deck/c038-db86ade5f2.json", "deck/c039-e7183ce263.json", "deck/c040-4af4732243.json", "deck/c041-df5b410a4b.json", "deck/p000-6ada3fbf2c.json", "deck/p001-a2fa14be31.json", "deck/p002-08dd2b1f3f.json", "deck/p003-28058a050e.json", "deck/p004-27ae400658.json", "deck/p005-bb32a63d00.json", "deck/p006-234100e55e.json", "deck/p007-5f5641a306.json", "deck/p008-b1198701b2.json", "deck/p009-864388bf49.json", "deck/p010-c3350cae38.json", "deck/p011-11f07075ae.json", "deck/p012-881d192271.json", "deck/p013-13effc25a4.json", "deck/p014-d1dbe4aa39.json", "deck/p015-b356006ce6.json", "deck/p016-be85cfc18b.json", "deck/p017-b9a5ab3502.json"];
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
