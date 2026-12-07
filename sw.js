// Crux Drills offline support (written by publish_site.py). Version: 6207e22cd196
const SHELL = "crux-shell-6207e22cd196";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-3a1d88c158.json", "deck/c001-b61fca60f8.json", "deck/c002-104c48e79b.json", "deck/c003-0154ce18b1.json", "deck/c004-8e8b48ef39.json", "deck/c005-cd46e469a8.json", "deck/c006-f23b2c7afc.json", "deck/c007-8690180d78.json", "deck/c008-e9cd78397d.json", "deck/c009-3acc102156.json", "deck/c010-f92e43e974.json", "deck/c011-2c050f2eb1.json", "deck/c012-7d4def65f0.json", "deck/c013-1481683b52.json", "deck/c014-b3ff02a4db.json", "deck/c015-442fe9b69f.json", "deck/c016-6a921cd9e3.json", "deck/c017-3d987f867b.json", "deck/c018-da36154555.json", "deck/c019-5b5f21ddef.json", "deck/c020-5fb5f86b66.json", "deck/c021-07df705398.json", "deck/c022-15abf7ce06.json", "deck/c023-23bd619f58.json", "deck/c024-ae211b949d.json", "deck/c025-625a969f60.json", "deck/c026-1c7827fce0.json", "deck/c027-f6100d1d9c.json", "deck/c028-4d4e62b7c9.json", "deck/c029-ebd56e37eb.json", "deck/c030-36721f22fe.json", "deck/c031-d9ad352161.json", "deck/c032-900dcdd089.json", "deck/c033-adb9c4a2f7.json", "deck/c034-a428d03d2b.json", "deck/c035-15723650ec.json", "deck/c036-93208f29c3.json", "deck/c037-72580e6e3f.json", "deck/c038-47695d6206.json", "deck/c039-a5b4538306.json", "deck/c040-7a7c4c1b96.json", "deck/c041-8f975e60eb.json", "deck/c042-d2f32d45d6.json", "deck/c043-138c79ca44.json", "deck/c044-d40fdbc12c.json", "deck/c045-21000437dd.json", "deck/c046-31f7f709a0.json", "deck/c047-79ceb066f7.json", "deck/c048-e867c730b9.json", "deck/c049-cd91f97da3.json", "deck/c050-db7dfea5aa.json", "deck/c051-70c5830c31.json", "deck/c052-cfed9f8115.json", "deck/c053-8e06cd42dd.json", "deck/c054-0b4a710b2f.json", "deck/c055-253e7e8d61.json", "deck/c056-63c39e144e.json", "deck/c057-8589d68618.json", "deck/c058-90a38ca132.json", "deck/c059-cd55d9a3ed.json", "deck/c060-cd327ced74.json", "deck/c061-413bb7036e.json", "deck/c062-fa1d9b9e86.json", "deck/c063-b1370ae49b.json", "deck/c064-5733d37bf4.json", "deck/p000-b19d741c7b.json", "deck/p001-739c43faec.json", "deck/p002-cd906f956a.json", "deck/p003-c43848d5a9.json", "deck/p004-b605ab5a89.json", "deck/p005-67d951de6e.json", "deck/p006-baa1e08881.json", "deck/p007-8218e36553.json", "deck/p008-cb214265cf.json", "deck/p009-304445e68d.json", "deck/p010-2caeb5f27d.json", "deck/p011-929a9e1062.json", "deck/p012-b4372a2670.json", "deck/p013-df0eac013e.json", "deck/p014-71da9b784b.json", "deck/p015-18e4a7e874.json", "deck/p016-0dd22b57cc.json", "deck/p017-455dc3bbb2.json", "deck/p018-5054a95aad.json", "deck/p019-ca19348f6a.json", "deck/p020-4760500b41.json", "deck/p021-c5f14dec45.json", "deck/p022-077ea0d3af.json", "deck/p023-051478c73b.json", "deck/p024-b8046ea984.json", "deck/p025-1c82aa6a5d.json", "deck/p026-02075c1484.json", "deck/p027-625a7a365c.json", "deck/p028-07b1c25922.json", "deck/p029-2d83efdba2.json", "deck/p030-5dbf621a1d.json", "deck/p031-de1fa899f7.json", "deck/p032-b40b924c04.json", "deck/p033-4d938f18bc.json", "deck/p034-bfb8022224.json", "deck/p035-84b63c5048.json", "deck/p036-a60e1c7ebf.json", "deck/p037-3bfec122be.json", "deck/p038-d4fdb627a9.json"];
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
