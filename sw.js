// Crux Drills offline support (written by publish_site.py). Version: d44d874deac6
const SHELL = "crux-shell-d44d874deac6";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-247d89828c.json", "deck/c001-769779aae7.json", "deck/c002-e6b70d3625.json", "deck/c003-dca8002844.json", "deck/c004-50469481d8.json", "deck/c005-eb59f98e39.json", "deck/c006-f08b3269a6.json", "deck/c007-440a3da7ed.json", "deck/c008-3613b103cc.json", "deck/c009-569b06cc58.json", "deck/c010-fc298d16cc.json", "deck/c011-cf9e574919.json", "deck/c012-5506372f24.json", "deck/c013-927fdfa715.json", "deck/c014-cdaaa31e32.json", "deck/c015-8d5d512358.json", "deck/c016-aec5d53cc0.json", "deck/c017-6608ac3efb.json", "deck/c018-1ce3f6acf6.json", "deck/c019-fa5ae56a3b.json", "deck/c020-36ce44db78.json", "deck/c021-bf6a1ae028.json", "deck/c022-7d617ff365.json", "deck/c023-aec800ff67.json", "deck/c024-5d43a7ca20.json", "deck/c025-6a6f221671.json", "deck/c026-0deca1ce84.json", "deck/c027-f7713e8dac.json", "deck/c028-faf2ff8c1c.json", "deck/c029-c19db6d270.json", "deck/c030-3549024165.json", "deck/c031-ff49090674.json", "deck/c032-828b000ecd.json", "deck/c033-97e0602132.json", "deck/c034-4beb435761.json", "deck/c035-bbad46a093.json", "deck/c036-72caf5a8c7.json", "deck/c037-94be2f4e93.json", "deck/c038-1e1f7a1ea8.json", "deck/c039-aa1359b783.json", "deck/c040-b780e53d76.json", "deck/c041-c80f9b2de0.json", "deck/c042-53587e8f4e.json", "deck/c043-55c18f9828.json", "deck/c044-5b87853df7.json", "deck/c045-c4fbcc23c4.json", "deck/c046-ef84d8793a.json", "deck/c047-2a29a92049.json", "deck/c048-f285c58954.json", "deck/c049-c31a52d394.json", "deck/c050-e82ecaad61.json", "deck/c051-1c8258a987.json", "deck/c052-7a1c9f98b3.json", "deck/c053-b5eb87e281.json", "deck/c054-9f5d103a7f.json", "deck/c055-b9a6029076.json", "deck/c056-ecf3b5724a.json", "deck/c057-e6fa2d9d52.json", "deck/c058-39d61d570b.json", "deck/c059-9b5c41c39d.json", "deck/c060-1d670fcbe2.json", "deck/c061-644096d807.json", "deck/c062-5664e8e85a.json", "deck/c063-7b659eee53.json", "deck/c064-9eda4a4fad.json", "deck/c065-6139e58cf5.json", "deck/c066-6cb15a835f.json", "deck/p000-5c12bf4f3e.json", "deck/p001-20d0c7ddc0.json", "deck/p002-d08d901176.json", "deck/p003-4a68d65d9c.json", "deck/p004-07219105aa.json", "deck/p005-a58c417350.json", "deck/p006-5d61e22d3f.json", "deck/p007-5889a35822.json", "deck/p008-fd6f06aa70.json", "deck/p009-36901a1126.json", "deck/p010-ba316fd031.json", "deck/p011-b5544d001a.json", "deck/p012-b5098093e5.json", "deck/p013-396ef65821.json", "deck/p014-197d00410f.json", "deck/p015-c2a5fb4786.json", "deck/p016-cc37272e7a.json", "deck/p017-63f9efb336.json", "deck/p018-b389c1eb30.json", "deck/p019-d88c7c4431.json", "deck/p020-3078968ec7.json", "deck/p021-e5095f2ab9.json", "deck/p022-d6ba3399e2.json", "deck/p023-38f3e9c4e4.json", "deck/p024-63964239e2.json", "deck/p025-e33cf334d8.json", "deck/p026-e0211f8fc3.json", "deck/p027-314dbf6836.json", "deck/p028-1d94c7d987.json", "deck/p029-10ab293d00.json", "deck/p030-93a66e279d.json", "deck/p031-f54536a5ca.json", "deck/p032-1390a88a4d.json", "deck/p033-b693d7f9fc.json", "deck/p034-e8a75b7ecd.json", "deck/p035-dafaf9e352.json", "deck/p036-4221b4f537.json", "deck/p037-0b74fe59e9.json", "deck/p038-ceb7d2aa24.json", "deck/p039-ae6ed94d5f.json"];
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
