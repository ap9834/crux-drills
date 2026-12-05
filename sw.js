// Crux Drills offline support (written by publish_site.py). Version: 5629d2fc4b16
const SHELL = "crux-shell-5629d2fc4b16";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c4a7897be1.json", "deck/c001-c7df9e25d7.json", "deck/c002-e3fd798e52.json", "deck/c003-8a331e9765.json", "deck/c004-8d42eff603.json", "deck/c005-6a10164c85.json", "deck/c006-56b8da0928.json", "deck/c007-9f18987447.json", "deck/c008-c1cb8b39b7.json", "deck/c009-efff7dec02.json", "deck/c010-d548c3f58e.json", "deck/c011-3aad7ffa60.json", "deck/c012-108f9c8cc5.json", "deck/c013-3488586f20.json", "deck/c014-8fd5b0c12b.json", "deck/c015-c38f422b16.json", "deck/c016-a2c6039c6e.json", "deck/c017-f1a734fd5d.json", "deck/c018-2da95cfebd.json", "deck/c019-f382a7d45b.json", "deck/c020-ee434a152c.json", "deck/c021-f8eb136677.json", "deck/c022-f770be2a95.json", "deck/c023-7177c10194.json", "deck/c024-5c0883e36c.json", "deck/c025-3b987d3fc2.json", "deck/c026-8a22ec95aa.json", "deck/c027-3df6658386.json", "deck/c028-ece623d84b.json", "deck/c029-95e6de9a8c.json", "deck/c030-90a094f7a7.json", "deck/c031-db2d50f9b7.json", "deck/c032-8457da8027.json", "deck/c033-560d82c75c.json", "deck/c034-3a1e243f76.json", "deck/c035-c04b9c55b4.json", "deck/c036-7539eba177.json", "deck/c037-89313797df.json", "deck/c038-8faf5681b5.json", "deck/c039-945a397786.json", "deck/c040-46423a990b.json", "deck/c041-c51f0085b5.json", "deck/c042-ff63fbd676.json", "deck/c043-c64450d4aa.json", "deck/c044-a05c8e5b7a.json", "deck/c045-fed851eaff.json", "deck/c046-4678730083.json", "deck/c047-9c1e327645.json", "deck/c048-f641d4dfdf.json", "deck/c049-6a17bcebab.json", "deck/c050-835e326e82.json", "deck/c051-dc344e95f4.json", "deck/c052-0fe06ae37a.json", "deck/c053-b0374ab42b.json", "deck/c054-74ffffec2d.json", "deck/c055-4bbda41f65.json", "deck/c056-d8e9687061.json", "deck/c057-92c576a8db.json", "deck/c058-9c1162f4e2.json", "deck/c059-502d014a92.json", "deck/p000-7e58e98639.json", "deck/p001-e49eec19a2.json", "deck/p002-0c0de35045.json", "deck/p003-41d3a455ab.json", "deck/p004-0987ab4d80.json", "deck/p005-5c0d3a119f.json", "deck/p006-87a0f0659e.json", "deck/p007-67ff8a0c44.json", "deck/p008-3fca684a82.json", "deck/p009-b40d4ffcec.json", "deck/p010-21ad768e95.json", "deck/p011-2fa2fc2fb0.json", "deck/p012-15573e903f.json", "deck/p013-51cbfcfa1e.json", "deck/p014-760d0239ac.json", "deck/p015-eba05ebd61.json", "deck/p016-3d0c05241a.json", "deck/p017-813f888c99.json", "deck/p018-9e16c90be2.json", "deck/p019-fc0262cdee.json", "deck/p020-ce5647bbf2.json", "deck/p021-08377b78d6.json", "deck/p022-55760c116d.json", "deck/p023-1bb0b319c7.json", "deck/p024-325d1f3c18.json", "deck/p025-ccc39fdfad.json", "deck/p026-c1f3363598.json", "deck/p027-47197c6d6b.json", "deck/p028-f638564906.json", "deck/p029-84ee5aff5d.json", "deck/p030-1ee0ef6738.json", "deck/p031-eef3603f20.json", "deck/p032-70da4a42db.json", "deck/p033-d88c82b0e5.json"];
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
