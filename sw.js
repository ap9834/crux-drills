// Crux Drills offline support (written by publish_site.py). Version: a503f051c71e
const SHELL = "crux-shell-a503f051c71e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5734a7bc01.json", "deck/c001-a4d902090c.json", "deck/c002-c3538feab3.json", "deck/c003-f9d91e4f1a.json", "deck/c004-3e9b76c4b4.json", "deck/c005-b621a8e7b9.json", "deck/c006-5274fb9119.json", "deck/c007-3e48b1f57a.json", "deck/c008-f20ab69293.json", "deck/c009-3c7b1f2b39.json", "deck/c010-d92ab5e1ad.json", "deck/c011-64c84a8281.json", "deck/c012-be53710bbd.json", "deck/c013-067a5e911a.json", "deck/c014-863f0c46d4.json", "deck/c015-05bc680388.json", "deck/c016-817be436cc.json", "deck/c017-bbf7b69d59.json", "deck/c018-8d87041620.json", "deck/c019-3f4f5a6e52.json", "deck/c020-14c4a1b83c.json", "deck/c021-261fccc61c.json", "deck/c022-c88ed291e6.json", "deck/c023-740b1dd0d2.json", "deck/c024-fc3edce9de.json", "deck/c025-130c73fdbe.json", "deck/c026-f9e79d5eee.json", "deck/c027-7506f2a74b.json", "deck/c028-6fcde0766d.json", "deck/c029-51a63a779e.json", "deck/c030-253439da00.json", "deck/c031-e496b70581.json", "deck/c032-1369c69d2a.json", "deck/c033-8f17c0f6d1.json", "deck/c034-7adb3a55d4.json", "deck/c035-f1866bb91e.json", "deck/c036-a8d6ad6b24.json", "deck/c037-2af3e6cb69.json", "deck/c038-08cfc17049.json", "deck/c039-092716e3c5.json", "deck/c040-110a7c0985.json", "deck/c041-4bf45b240e.json", "deck/c042-a6d56a7c20.json", "deck/c043-e1045f8cc7.json", "deck/p000-b5936d91e3.json", "deck/p001-5a78f89d76.json", "deck/p002-eedfa70851.json", "deck/p003-1ac5649150.json", "deck/p004-a7c27a018c.json", "deck/p005-8dcc7bff49.json", "deck/p006-30ea59f6ce.json", "deck/p007-7b6270632c.json", "deck/p008-351ccdcac1.json", "deck/p009-7a9828c116.json", "deck/p010-fca99126d3.json", "deck/p011-7f4578d716.json", "deck/p012-449bc46909.json", "deck/p013-c65cae9acc.json", "deck/p014-eb0e5ad306.json", "deck/p015-64ce06f117.json", "deck/p016-5f2bbebd04.json", "deck/p017-8072721823.json", "deck/p018-e029d16d48.json", "deck/p019-86e500ac4f.json"];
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
