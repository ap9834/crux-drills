// Crux Drills offline support (written by publish_site.py). Version: a641a787cb70
const SHELL = "crux-shell-a641a787cb70";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f9f3bcbfb3.json", "deck/c001-c69a69b1e0.json", "deck/c002-141fbe127c.json", "deck/c003-cd69d88422.json", "deck/c004-672421ca59.json", "deck/c005-cd00f03c9f.json", "deck/c006-82cb11311a.json", "deck/c007-dbf6a2fdaf.json", "deck/c008-bc5cf611ea.json", "deck/c009-5b9dd5c333.json", "deck/c010-205d668e3c.json", "deck/c011-7c856783bf.json", "deck/c012-0bc1a1ed0b.json", "deck/c013-dda70f7974.json", "deck/c014-a16f4ac0ed.json", "deck/c015-e053ce511c.json", "deck/c016-f5f65ac015.json", "deck/c017-a876be2f1d.json", "deck/c018-cf88b43cd3.json", "deck/c019-101d116099.json", "deck/c020-621053dbde.json", "deck/c021-f9714d71f8.json", "deck/c022-8ca6f7cc42.json", "deck/c023-5d8ca23734.json", "deck/c024-5372c10ec4.json", "deck/c025-26c2e8a7e9.json", "deck/c026-0882d0ace6.json", "deck/c027-d2bcf90863.json", "deck/c028-ea0b118453.json", "deck/c029-35a1660e80.json", "deck/c030-9d420c6045.json", "deck/c031-4332dd86ce.json", "deck/c032-bdd98a7885.json", "deck/c033-dc01fc6da8.json", "deck/c034-e11db673aa.json", "deck/c035-7d06e7c90b.json", "deck/c036-6db90e9dde.json", "deck/c037-2376708d12.json", "deck/c038-63615dd458.json", "deck/c039-3dcf53178c.json", "deck/c040-4aac67d8c2.json", "deck/c041-21e8c3c9ed.json", "deck/c042-242b3ba72e.json", "deck/c043-2187eb2287.json", "deck/c044-a3b0a6f837.json", "deck/c045-2219d67125.json", "deck/c046-b16cefa16a.json", "deck/c047-7e5bd89dac.json", "deck/c048-5d3a5267a2.json", "deck/c049-643321e995.json", "deck/c050-4b6936cbc7.json", "deck/c051-536f89e0a2.json", "deck/c052-86e4bde559.json", "deck/c053-fedea448fd.json", "deck/c054-a2ba127b7a.json", "deck/c055-f75e027c13.json", "deck/c056-7d2cce6184.json", "deck/c057-e1f3958ebe.json", "deck/p000-2e70956d48.json", "deck/p001-18743f0708.json", "deck/p002-554c2d45ac.json", "deck/p003-a187e85dcc.json", "deck/p004-04963d1e45.json", "deck/p005-a2aea7b2be.json", "deck/p006-36a32f9602.json", "deck/p007-27b6f717dd.json", "deck/p008-08d7597b39.json", "deck/p009-558318c773.json", "deck/p010-1ca2fa4544.json", "deck/p011-9a7abbcfba.json", "deck/p012-7ad66beb0f.json", "deck/p013-b402635a5e.json", "deck/p014-dd5d0b9321.json", "deck/p015-3b30dfe281.json", "deck/p016-47616e22c6.json", "deck/p017-a1121c3918.json", "deck/p018-24c3e7f3e5.json", "deck/p019-d756e0089d.json", "deck/p020-1d4680be0e.json", "deck/p021-fab62ee41e.json", "deck/p022-3a2ab30bec.json", "deck/p023-64016112bb.json", "deck/p024-700f7bf4e5.json", "deck/p025-595030f287.json", "deck/p026-1f11db7085.json", "deck/p027-ca9c22e007.json", "deck/p028-484091298f.json", "deck/p029-fd55c9645a.json", "deck/p030-d87eae0d71.json", "deck/p031-fd6e103cc7.json", "deck/p032-6b764dee7f.json"];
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
