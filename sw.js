// Crux Drills offline support (written by publish_site.py). Version: df4e7f73647c
const SHELL = "crux-shell-df4e7f73647c";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6e15826b08.json", "deck/c001-b01fbffb74.json", "deck/c002-9f4414b5d5.json", "deck/c003-b4104561b1.json", "deck/c004-1bad505367.json", "deck/c005-4e1ae4c45d.json", "deck/c006-f20b96da80.json", "deck/c007-98087b7ac6.json", "deck/c008-eb9b2dc3ad.json", "deck/c009-bc403e6ca6.json", "deck/c010-983a8e471a.json", "deck/c011-390baecff5.json", "deck/c012-0ecc186322.json", "deck/c013-8daeff1050.json", "deck/c014-62f838e3cc.json", "deck/c015-7c7d8735af.json", "deck/c016-8db44e9727.json", "deck/c017-ee31cea5c7.json", "deck/c018-ef336806cf.json", "deck/c019-045db6e209.json", "deck/c020-cf3ce9b60c.json", "deck/c021-15012af44d.json", "deck/c022-f894beece8.json", "deck/c023-f7e3799fea.json", "deck/c024-def3f29c64.json", "deck/c025-8ae409490f.json", "deck/c026-7a9a826f31.json", "deck/c027-26ff7868d4.json", "deck/c028-f78b5c6180.json", "deck/c029-f20d8e3e1c.json", "deck/c030-7c785ff768.json", "deck/c031-1aa63b4556.json", "deck/c032-b97c390fe1.json", "deck/c033-3906b035fe.json", "deck/c034-d3960181d6.json", "deck/c035-bce43e23b3.json", "deck/c036-72ab00ae93.json", "deck/c037-4e596efc5c.json", "deck/c038-a6773c7b46.json", "deck/c039-cde08d68e6.json", "deck/c040-9bbfb491be.json", "deck/c041-09ae132cc1.json", "deck/c042-21b6fdc0f4.json", "deck/c043-2f36bf7c77.json", "deck/c044-aa6c4bb482.json", "deck/c045-6d6c206646.json", "deck/c046-6efc9f73aa.json", "deck/c047-181329c72a.json", "deck/c048-1c58e13f8b.json", "deck/c049-64e4a5e931.json", "deck/c050-a14311ce8f.json", "deck/c051-ddb1427f9f.json", "deck/c052-19c3afb7dc.json", "deck/c053-3a24d41171.json", "deck/c054-70fc75827b.json", "deck/p000-e37fec3293.json", "deck/p001-ee05596294.json", "deck/p002-df6be754ba.json", "deck/p003-95c61382bb.json", "deck/p004-96888e3313.json", "deck/p005-4aa624f380.json", "deck/p006-7751a65018.json", "deck/p007-a2c3c21aa5.json", "deck/p008-cdf589a799.json", "deck/p009-5db880409e.json", "deck/p010-c4da05b757.json", "deck/p011-6d8159f1f7.json", "deck/p012-66a970b210.json", "deck/p013-bd3a812fd5.json", "deck/p014-d5bae80bab.json", "deck/p015-6ff47fa6c6.json", "deck/p016-6c4ebec883.json", "deck/p017-f746aafaf7.json", "deck/p018-3a088d243c.json", "deck/p019-c15f554e22.json", "deck/p020-50c91a46bc.json", "deck/p021-bc702f5baa.json", "deck/p022-9b3ba83c44.json", "deck/p023-5f18713b1c.json", "deck/p024-98d1f78476.json", "deck/p025-24c4c6a0b1.json", "deck/p026-71eb7fc23a.json", "deck/p027-1b145b21bc.json", "deck/p028-c509a776fc.json", "deck/p029-76ecf5671e.json"];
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
