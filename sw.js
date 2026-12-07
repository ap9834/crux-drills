// Crux Drills offline support (written by publish_site.py). Version: fdd161d3a725
const SHELL = "crux-shell-fdd161d3a725";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-53e3a77e13.json", "deck/c001-f729744559.json", "deck/c002-88f9a2e059.json", "deck/c003-5fa4e36994.json", "deck/c004-7d3ae32ab2.json", "deck/c005-ec06274da9.json", "deck/c006-dba95ba850.json", "deck/c007-f9aed47300.json", "deck/c008-43735fd107.json", "deck/c009-2ddb3fda99.json", "deck/c010-6cc675a009.json", "deck/c011-ffca264aa1.json", "deck/c012-9eaa1322a0.json", "deck/c013-70435de3ff.json", "deck/c014-d94ce30a23.json", "deck/c015-12c4e0dc19.json", "deck/c016-f4f9b24502.json", "deck/c017-bd15ef7352.json", "deck/c018-5e001a2d79.json", "deck/c019-77b246f873.json", "deck/c020-abc4648e21.json", "deck/c021-aeac291c8a.json", "deck/c022-e5ddf9edbe.json", "deck/c023-fde52be1e2.json", "deck/c024-b5f5844436.json", "deck/c025-9658747f8e.json", "deck/c026-1dedebcabe.json", "deck/c027-d05d2e38a5.json", "deck/c028-1d11870a2a.json", "deck/c029-65a9598eb2.json", "deck/c030-71df159aab.json", "deck/c031-5954407288.json", "deck/c032-2ff3e0832d.json", "deck/c033-917caed469.json", "deck/c034-59db1cb7a4.json", "deck/c035-3190a1d6bc.json", "deck/c036-4d31ab3d08.json", "deck/c037-3589ddc3f3.json", "deck/c038-da4ee5b82d.json", "deck/c039-ab2e0aacd9.json", "deck/c040-d8379336d2.json", "deck/c041-de7251cc17.json", "deck/c042-251c557ffd.json", "deck/c043-84c10c82db.json", "deck/c044-9b4fb0cec7.json", "deck/c045-0d5b15636e.json", "deck/c046-3780926adf.json", "deck/c047-7061162ae0.json", "deck/c048-68b32a43c2.json", "deck/c049-730a2c17b2.json", "deck/c050-6f7144c5b0.json", "deck/c051-501a7f03e0.json", "deck/c052-3b72ff867c.json", "deck/c053-ff14823154.json", "deck/c054-a0333db535.json", "deck/c055-08659f19f7.json", "deck/c056-8d88d53290.json", "deck/c057-504c172aa1.json", "deck/c058-6dafef5b86.json", "deck/c059-5d69d7b8aa.json", "deck/c060-94e8eaf478.json", "deck/c061-3c6dfead69.json", "deck/c062-560201496a.json", "deck/c063-990c703c16.json", "deck/c064-0d3d7579a2.json", "deck/c065-0a78fbefb2.json", "deck/c066-d4c7c26c2e.json", "deck/p000-5c12bf4f3e.json", "deck/p001-a9c40bbbcc.json", "deck/p002-bd590af0b9.json", "deck/p003-18d620c0c3.json", "deck/p004-07219105aa.json", "deck/p005-a58c417350.json", "deck/p006-5d61e22d3f.json", "deck/p007-a5b82086e7.json", "deck/p008-f2d5ccdb12.json", "deck/p009-82482ca7a8.json", "deck/p010-3c88a27e35.json", "deck/p011-b5544d001a.json", "deck/p012-883c6064d4.json", "deck/p013-1f90707fee.json", "deck/p014-3b46c3ddeb.json", "deck/p015-728036b827.json", "deck/p016-036d8062db.json", "deck/p017-d3c67abba5.json", "deck/p018-60fd863173.json", "deck/p019-603b19cbc0.json", "deck/p020-4e7bb7695e.json", "deck/p021-5c459dab8f.json", "deck/p022-2ed1a970f9.json", "deck/p023-ec9d158d9d.json", "deck/p024-e0cfa22142.json", "deck/p025-187bf6d5c1.json", "deck/p026-e20600c06b.json", "deck/p027-4d9fcb4fba.json", "deck/p028-ac204287a5.json", "deck/p029-f843940261.json", "deck/p030-72650066cc.json", "deck/p031-9525cc47ef.json", "deck/p032-ddfbce3915.json", "deck/p033-9509ceac21.json", "deck/p034-6944830976.json", "deck/p035-4c2bfb0ece.json", "deck/p036-14c020fbb3.json", "deck/p037-abe20d751c.json", "deck/p038-f6e8d9de4a.json", "deck/p039-2c89c13fef.json"];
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
