// Crux Drills offline support (written by publish_site.py). Version: 8a10a4f94ffe
const SHELL = "crux-shell-8a10a4f94ffe";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-121aa218d9.json", "deck/c001-8b4940de9a.json", "deck/c002-c2b86339da.json", "deck/c003-8d4c3b5637.json", "deck/c004-5c82e6d496.json", "deck/c005-3b34491301.json", "deck/c006-1854710449.json", "deck/c007-079bfaa178.json", "deck/c008-0869f5e32c.json", "deck/c009-70b4bdcc81.json", "deck/c010-a5eea601ba.json", "deck/c011-d4d79579f4.json", "deck/c012-1d50848aff.json", "deck/c013-dc26e8edb4.json", "deck/c014-60a165eefe.json", "deck/c015-13e422f2dd.json", "deck/c016-7cf7b1a659.json", "deck/c017-d33dabc1a1.json", "deck/c018-c5ed27b49d.json", "deck/c019-5339ce818b.json", "deck/c020-b40ffc6ef3.json", "deck/c021-540c0cff5d.json", "deck/c022-c98f618919.json", "deck/c023-40e8fb9144.json", "deck/c024-108726c0ad.json", "deck/c025-501358ee65.json", "deck/c026-e2bd5d9ddd.json", "deck/c027-2c9afbe289.json", "deck/c028-3780a95891.json", "deck/c029-0d5d3009f6.json", "deck/c030-22a20be0cb.json", "deck/c031-650e26e323.json", "deck/c032-b1fa43f4bd.json", "deck/c033-d08e24d4a0.json", "deck/c034-ee69fb1aca.json", "deck/c035-db52ea8179.json", "deck/c036-f6e531778d.json", "deck/c037-62721b71b8.json", "deck/c038-a1ba0c5755.json", "deck/c039-8025fcd2fe.json", "deck/c040-fc1c35bdbe.json", "deck/c041-d73f4f0e57.json", "deck/c042-f56ebdf240.json", "deck/c043-d8f659cfd4.json", "deck/c044-b7ec92f2d7.json", "deck/c045-466bc918ac.json", "deck/c046-a4702c122f.json", "deck/c047-b8bfd2bf20.json", "deck/c048-9d2870899c.json", "deck/c049-ed966f3ba5.json", "deck/c050-462e4e11fa.json", "deck/c051-45165a5af5.json", "deck/c052-a91bd45bd6.json", "deck/c053-7acc055feb.json", "deck/c054-c6b890d034.json", "deck/c055-cd3ccc556e.json", "deck/c056-92c841a310.json", "deck/c057-a33d4db23d.json", "deck/c058-0527663b6c.json", "deck/c059-5484cffbc9.json", "deck/c060-9ce9a934e0.json", "deck/c061-b0bcc31557.json", "deck/c062-1459dd03cd.json", "deck/c063-ec43fc5929.json", "deck/p000-55fbc3540d.json", "deck/p001-f350528fed.json", "deck/p002-8e57ec521b.json", "deck/p003-5bce0b3f8e.json", "deck/p004-ae8a17fe68.json", "deck/p005-945063baf5.json", "deck/p006-2db451e9da.json", "deck/p007-e0b243044e.json", "deck/p008-b51ad62c23.json", "deck/p009-ccb08a3f12.json", "deck/p010-0ec1db492e.json", "deck/p011-a94910da97.json", "deck/p012-8329729d0e.json", "deck/p013-7b10861df8.json", "deck/p014-be622cf501.json", "deck/p015-051666743c.json", "deck/p016-2963a1a67b.json", "deck/p017-b64d293dbb.json", "deck/p018-afc1651b91.json", "deck/p019-f8080df298.json", "deck/p020-162fce094e.json", "deck/p021-43f94ae2b5.json", "deck/p022-2e8185858e.json", "deck/p023-2a1471713a.json", "deck/p024-89df5e50f3.json", "deck/p025-0222da25ba.json", "deck/p026-f8f045d0b3.json", "deck/p027-340899decb.json", "deck/p028-ec315e18d8.json", "deck/p029-d68c61530b.json", "deck/p030-a3cc0208fd.json", "deck/p031-965d3049d2.json", "deck/p032-43215a4ba8.json", "deck/p033-f5a51b6108.json", "deck/p034-725971b2ec.json", "deck/p035-c0afdf3c64.json", "deck/p036-6cabeb23d3.json", "deck/p037-ea52268bde.json"];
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
