// Crux Drills offline support (written by publish_site.py). Version: c1b70a2eab4d
const SHELL = "crux-shell-c1b70a2eab4d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f04cce81a6.json", "deck/c001-5d64b73da5.json", "deck/c002-e7842d2304.json", "deck/c003-08160be23a.json", "deck/c004-719cfd814d.json", "deck/c005-a455edd308.json", "deck/c006-7876fd7319.json", "deck/c007-98d0fc0b5e.json", "deck/c008-aa07baffa5.json", "deck/c009-d05ee0a49a.json", "deck/c010-5216fb44a7.json", "deck/c011-309cfbc67e.json", "deck/c012-23b4827dd5.json", "deck/c013-a736792072.json", "deck/c014-2d183d9f46.json", "deck/c015-08fef87142.json", "deck/c016-adbff05ed6.json", "deck/c017-6bb86e6b4f.json", "deck/c018-aef1dc3837.json", "deck/c019-5e327cccdc.json", "deck/c020-5d4bd908d8.json", "deck/c021-465d56d29e.json", "deck/c022-59a7baae9f.json", "deck/c023-bc0e8f96b5.json", "deck/c024-56381f7150.json", "deck/c025-bde62e7b28.json", "deck/c026-318a1ad9af.json", "deck/c027-1cedf15309.json", "deck/c028-d6b99efee5.json", "deck/c029-e740961bca.json", "deck/c030-812455a74a.json", "deck/c031-8789a9fce1.json", "deck/c032-67fe6b563b.json", "deck/c033-ca2e6ac9e6.json", "deck/c034-d859b1b05c.json", "deck/c035-6dd7a61a71.json", "deck/c036-2fa2db3bf7.json", "deck/c037-28b945bb6b.json", "deck/c038-e1b0355809.json", "deck/c039-737e74f4a6.json", "deck/c040-d8a02f4c1a.json", "deck/c041-92f52e7933.json", "deck/c042-26d340c211.json", "deck/c043-1a8edd2354.json", "deck/c044-aac70997a5.json", "deck/c045-bad6e92750.json", "deck/c046-fa9e86e7d9.json", "deck/c047-f1ddd029a0.json", "deck/c048-f5e5923004.json", "deck/c049-48f9e13ea0.json", "deck/c050-9df7ae309c.json", "deck/c051-51e1b5dbf2.json", "deck/c052-d6c89a915b.json", "deck/c053-0181e97bc5.json", "deck/c054-7d70a4ced6.json", "deck/c055-caa2f701bd.json", "deck/c056-7e2343e1ce.json", "deck/c057-b02e753ddb.json", "deck/c058-f6137392b6.json", "deck/c059-8d338545a2.json", "deck/c060-6c43611a4c.json", "deck/c061-6200828afb.json", "deck/p000-b8990f310c.json", "deck/p001-115bea18cf.json", "deck/p002-2366d0c80b.json", "deck/p003-4f20bfcaa5.json", "deck/p004-5ba00dd5b4.json", "deck/p005-8a2d68f974.json", "deck/p006-45e4d333e3.json", "deck/p007-375165c1ce.json", "deck/p008-5f7b49315e.json", "deck/p009-2452be3635.json", "deck/p010-444191aec0.json", "deck/p011-aa57af2ce7.json", "deck/p012-27988a7bad.json", "deck/p013-154e100a9e.json", "deck/p014-7f9e51e044.json", "deck/p015-80e4f29f10.json", "deck/p016-9d022bc3a7.json", "deck/p017-6119504066.json", "deck/p018-d9a9afeeab.json", "deck/p019-38be6c5273.json", "deck/p020-986a4fc3ca.json", "deck/p021-070abff674.json", "deck/p022-e16cde9217.json", "deck/p023-13a8d80a3a.json", "deck/p024-d006d286f7.json", "deck/p025-e080fb6adf.json", "deck/p026-f7786eb7ff.json", "deck/p027-c495914942.json", "deck/p028-2943801109.json", "deck/p029-6ad5398e89.json", "deck/p030-bf8f21ebda.json", "deck/p031-beee579fe5.json", "deck/p032-8d4f98897d.json", "deck/p033-8ed9b5522c.json", "deck/p034-e42cd52628.json", "deck/p035-2b44845f32.json"];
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
