// Crux Drills offline support (written by publish_site.py). Version: 0766c9bf776f
const SHELL = "crux-shell-0766c9bf776f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6bb0edb5d8.json", "deck/c001-98184e9665.json", "deck/c002-344ba70ce9.json", "deck/c003-f733ebd6d9.json", "deck/c004-50ed3ef697.json", "deck/c005-a59d518763.json", "deck/c006-506cdf37aa.json", "deck/c007-a4a956c409.json", "deck/c008-555fca8b12.json", "deck/c009-211e316fb5.json", "deck/c010-cf8f5aa313.json", "deck/c011-3735645a31.json", "deck/c012-2d39ad8307.json", "deck/c013-5a1b37bb27.json", "deck/c014-621dd40604.json", "deck/c015-5d0f962995.json", "deck/c016-6ed3fe6443.json", "deck/c017-82c884a39a.json", "deck/c018-4f8344766f.json", "deck/c019-318f3f5f4a.json", "deck/c020-4d2a156a76.json", "deck/c021-04bee8c420.json", "deck/c022-b35d260f1a.json", "deck/c023-9bb34e5828.json", "deck/c024-b233cb6339.json", "deck/c025-51b462a680.json", "deck/c026-eab5608c99.json", "deck/c027-e8a9c2a8b8.json", "deck/c028-da67831e75.json", "deck/c029-fa2668977a.json", "deck/c030-5361d5c823.json", "deck/c031-27ff04980b.json", "deck/c032-25ee9dce81.json", "deck/c033-1f146edf6b.json", "deck/c034-935efb5735.json", "deck/c035-01e31b0be5.json", "deck/c036-fffc3b663a.json", "deck/c037-6b2da2a670.json", "deck/c038-5a6241642f.json", "deck/c039-3ea114894a.json", "deck/c040-1b76c7a940.json", "deck/c041-e1c56b8bee.json", "deck/c042-3ae6d8288e.json", "deck/c043-e14871828d.json", "deck/c044-81332b98d1.json", "deck/c045-256e1a5934.json", "deck/c046-2a357cb81e.json", "deck/c047-079d992e7b.json", "deck/c048-6997c928eb.json", "deck/c049-b4df9a06b6.json", "deck/c050-4235af9c7e.json", "deck/c051-a29253ebcb.json", "deck/c052-0281083371.json", "deck/c053-4bd7a46cea.json", "deck/c054-f50ecd0139.json", "deck/c055-14df7b10bc.json", "deck/c056-e3ddc06f41.json", "deck/c057-f50c23d347.json", "deck/c058-75e04f9fb0.json", "deck/c059-69d34be062.json", "deck/c060-59b60b462b.json", "deck/c061-36366a7d35.json", "deck/c062-ce2f6af714.json", "deck/c063-bd64f8b5ce.json", "deck/p000-32cca266b5.json", "deck/p001-502d2a84b0.json", "deck/p002-8d84885760.json", "deck/p003-40e01e1354.json", "deck/p004-6d85ed502c.json", "deck/p005-eac419c209.json", "deck/p006-79bde1e4f8.json", "deck/p007-b143e28ea6.json", "deck/p008-d2ada15889.json", "deck/p009-dd5ad0d8a7.json", "deck/p010-6295533e9c.json", "deck/p011-32602ad416.json", "deck/p012-c08108b4dc.json", "deck/p013-f4cd8ba16e.json", "deck/p014-dae782cb16.json", "deck/p015-f52f2ebc79.json", "deck/p016-209dc595e6.json", "deck/p017-3dde6228fc.json", "deck/p018-3cd87b6621.json", "deck/p019-d24bebb44c.json", "deck/p020-ff62a967e1.json", "deck/p021-3bd4e54635.json", "deck/p022-a59154c011.json", "deck/p023-f77534a423.json", "deck/p024-3acc3f2997.json", "deck/p025-260c7d732a.json", "deck/p026-f5995e1158.json", "deck/p027-e8f1acdf19.json", "deck/p028-a0817e2be0.json", "deck/p029-4ec1267ffa.json", "deck/p030-bfe18d673f.json", "deck/p031-5a7393cdae.json", "deck/p032-ff3c6950c0.json", "deck/p033-e816813045.json", "deck/p034-ff0d890d53.json", "deck/p035-1e75978dea.json", "deck/p036-87d6b0c286.json", "deck/p037-6e43cce6ec.json"];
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
