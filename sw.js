// Crux Drills offline support (written by publish_site.py). Version: 99493eaf9240
const SHELL = "crux-shell-99493eaf9240";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ee5041295c.json", "deck/c001-f5df646fc1.json", "deck/c002-7aed524bfe.json", "deck/c003-a6a871f858.json", "deck/c004-01625ecd08.json", "deck/c005-ba567efeaa.json", "deck/c006-697b887542.json", "deck/c007-e20917c900.json", "deck/c008-e45943e884.json", "deck/c009-7f23f710d2.json", "deck/c010-2b7ea39cac.json", "deck/c011-05280b8894.json", "deck/c012-d96be5cf71.json", "deck/c013-073e88ea9e.json", "deck/c014-63dea89a79.json", "deck/c015-205bb74602.json", "deck/c016-a7e646dd29.json", "deck/c017-d887e56a5f.json", "deck/c018-3ab19f795a.json", "deck/c019-bb80b0a706.json", "deck/c020-86247bb01b.json", "deck/c021-cf732264ad.json", "deck/c022-4a0f401192.json", "deck/c023-b9d6cb503b.json", "deck/c024-f0b0bbb3ba.json", "deck/c025-6c5bf6e5af.json", "deck/c026-2a6125484d.json", "deck/c027-ed73d05f7d.json", "deck/c028-2fec4e1ac6.json", "deck/c029-d658667917.json", "deck/c030-201a00d2c2.json", "deck/c031-2073122987.json", "deck/c032-f3442b0f96.json", "deck/c033-b94e881125.json", "deck/c034-a7429e8a44.json", "deck/c035-3ca0f5a399.json", "deck/c036-79fd2a4c97.json", "deck/c037-960c1437e6.json", "deck/c038-086958d692.json", "deck/c039-bfdb5b4da6.json", "deck/c040-06821d21fc.json", "deck/c041-8e90fb85b1.json", "deck/c042-6089ca0271.json", "deck/c043-71fcebe410.json", "deck/c044-0bcf0db825.json", "deck/c045-831d6379cf.json", "deck/c046-5df47d699d.json", "deck/c047-f1c1a57171.json", "deck/c048-a5be866334.json", "deck/c049-412969a187.json", "deck/c050-2488b3e23d.json", "deck/c051-12065ecf82.json", "deck/c052-6a05f91109.json", "deck/c053-5e21dc137f.json", "deck/c054-bc64c142b8.json", "deck/c055-6441b77ab2.json", "deck/c056-3c6dc686b9.json", "deck/c057-11f4a2e865.json", "deck/c058-2d72b050bb.json", "deck/c059-86bc281be9.json", "deck/p000-df10520931.json", "deck/p001-cb95aa9bd2.json", "deck/p002-f6f45118dd.json", "deck/p003-41d3a455ab.json", "deck/p004-412fde8cc0.json", "deck/p005-a0d53af837.json", "deck/p006-03225f5f7b.json", "deck/p007-114e33a219.json", "deck/p008-f4155cbdce.json", "deck/p009-63072e8da8.json", "deck/p010-21ad768e95.json", "deck/p011-fa6adbd9e5.json", "deck/p012-7c4c4b2f7e.json", "deck/p013-6f1032f051.json", "deck/p014-01c838635e.json", "deck/p015-443610f522.json", "deck/p016-8942b15584.json", "deck/p017-4567b221c3.json", "deck/p018-cd7fcfc82a.json", "deck/p019-c51cc20ee9.json", "deck/p020-4fe7018790.json", "deck/p021-08377b78d6.json", "deck/p022-5da0e9576f.json", "deck/p023-0d6bcf90d4.json", "deck/p024-cfc89e027c.json", "deck/p025-fc22aef104.json", "deck/p026-c1fa10e8b8.json", "deck/p027-a460bd1bdd.json", "deck/p028-9c38c973d6.json", "deck/p029-d10a289bd3.json", "deck/p030-8732d1fa3f.json", "deck/p031-9c33c6cca9.json", "deck/p032-70da4a42db.json", "deck/p033-70ec8bfdb4.json"];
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
