// Crux Drills offline support (written by publish_site.py). Version: 1458c0816ed4
const SHELL = "crux-shell-1458c0816ed4";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9fc52c7a1e.json", "deck/c001-c3f5544d71.json", "deck/c002-731a7d2a8a.json", "deck/c003-a58b374cfa.json", "deck/c004-ff4b02ffa3.json", "deck/c005-103e70eec1.json", "deck/c006-554a38968f.json", "deck/c007-fdc77e6525.json", "deck/c008-7b6c8e9b10.json", "deck/c009-02c24538a6.json", "deck/c010-1ca181e537.json", "deck/c011-de189e8c26.json", "deck/c012-0081f241e5.json", "deck/c013-872361b6f5.json", "deck/c014-153e0ac922.json", "deck/c015-7a361bd20f.json", "deck/c016-4adc57a937.json", "deck/c017-6bd646504f.json", "deck/c018-140cf92fed.json", "deck/c019-ed99da8d98.json", "deck/c020-607edae278.json", "deck/c021-a1d8c9f8b6.json", "deck/c022-7d617ff365.json", "deck/c023-22b3fb5898.json", "deck/c024-5d43a7ca20.json", "deck/c025-4c30aaff84.json", "deck/c026-34c8ea4eea.json", "deck/c027-9d7ac1e49a.json", "deck/c028-bd96d32eaa.json", "deck/c029-ee94cc0017.json", "deck/c030-33519865d4.json", "deck/c031-1d5ef31d0b.json", "deck/c032-e5d762ac3e.json", "deck/c033-0a92cd1582.json", "deck/c034-9e432754a0.json", "deck/c035-e2803ce64d.json", "deck/c036-7bdf1139ba.json", "deck/c037-d96ef90fe8.json", "deck/c038-5877973244.json", "deck/c039-2073358e8b.json", "deck/c040-529e8d7f29.json", "deck/c041-f8087fc1e7.json", "deck/c042-672aa05ec5.json", "deck/c043-7a96231eba.json", "deck/c044-fe07896199.json", "deck/c045-6d0527a7a0.json", "deck/c046-efb56d3b72.json", "deck/c047-f0adae5e43.json", "deck/c048-f47646de3a.json", "deck/c049-fd1fc9f8dd.json", "deck/c050-f736ad5bc4.json", "deck/c051-2d428ad45c.json", "deck/c052-938723afa4.json", "deck/c053-e1fa41a9a7.json", "deck/c054-e97ffe4a17.json", "deck/c055-68ef983467.json", "deck/c056-f89365a06f.json", "deck/c057-49ee77e880.json", "deck/c058-4dd333e067.json", "deck/c059-044449176f.json", "deck/c060-7dbb03e4f9.json", "deck/c061-60f433886d.json", "deck/c062-ce0440fb35.json", "deck/c063-59da35c097.json", "deck/c064-8e66356ee6.json", "deck/c065-8f4f15f83a.json", "deck/p000-d94aab4c9b.json", "deck/p001-8b1c891494.json", "deck/p002-09f9e063f1.json", "deck/p003-4a68d65d9c.json", "deck/p004-937644d85e.json", "deck/p005-a58c417350.json", "deck/p006-5d61e22d3f.json", "deck/p007-8d2a0f7fe9.json", "deck/p008-fd6f06aa70.json", "deck/p009-36901a1126.json", "deck/p010-4241c51ce2.json", "deck/p011-0210256a56.json", "deck/p012-39a3a1079a.json", "deck/p013-70fad88f8b.json", "deck/p014-3b46c3ddeb.json", "deck/p015-d19ccf7497.json", "deck/p016-cc37272e7a.json", "deck/p017-3ea5b21aa6.json", "deck/p018-d99a58dc8b.json", "deck/p019-4624cac9a5.json", "deck/p020-0d124a6e03.json", "deck/p021-60207f49ab.json", "deck/p022-be7231a2a1.json", "deck/p023-b996f121aa.json", "deck/p024-abc8de45c7.json", "deck/p025-e33cf334d8.json", "deck/p026-bccec475bf.json", "deck/p027-f72e03e9e3.json", "deck/p028-edcb7c71d6.json", "deck/p029-4721bcb63d.json", "deck/p030-b187e105d3.json", "deck/p031-bef225741c.json", "deck/p032-1390a88a4d.json", "deck/p033-5da4beda8f.json", "deck/p034-cb2df8ae67.json", "deck/p035-1633dff0d4.json", "deck/p036-d25919ff01.json", "deck/p037-f03fbb6453.json", "deck/p038-d9c7825d52.json", "deck/p039-34aa3c28b7.json"];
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
