// Crux Drills offline support (written by publish_site.py). Version: 7d8d84bfcb2d
const SHELL = "crux-shell-7d8d84bfcb2d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4bebcf5953.json", "deck/c001-d35cfbc8e3.json", "deck/c002-88253a2937.json", "deck/c003-34e2cff301.json", "deck/c004-f8ccb96e7c.json", "deck/c005-44efbcba45.json", "deck/c006-1461da192e.json", "deck/c007-04be92c7d3.json", "deck/c008-b3eef40d7d.json", "deck/c009-e501d33c29.json", "deck/c010-724ac2c24b.json", "deck/c011-7ab71afb7c.json", "deck/c012-9a9524c9a9.json", "deck/c013-31dd42c2df.json", "deck/c014-ec165a405c.json", "deck/c015-0037fdc472.json", "deck/c016-eef0dd7a9b.json", "deck/c017-0a553b2dde.json", "deck/c018-567988e5e8.json", "deck/c019-20f03749c9.json", "deck/c020-74eb0e1709.json", "deck/c021-e862651615.json", "deck/c022-013e4191a8.json", "deck/c023-347e05bcc3.json", "deck/c024-e123689960.json", "deck/c025-b16b87e9ee.json", "deck/c026-add95302bc.json", "deck/c027-ee0110a1be.json", "deck/c028-f97a215be4.json", "deck/c029-0aab966604.json", "deck/c030-c13f47dda4.json", "deck/c031-4ad8cb2fc4.json", "deck/c032-30ee3b0821.json", "deck/c033-e095b5f552.json", "deck/c034-322e0722ad.json", "deck/c035-ccdd83643a.json", "deck/c036-e79a771bca.json", "deck/c037-995bd11366.json", "deck/c038-012ca788a7.json", "deck/c039-5a3f41b852.json", "deck/c040-f196b1a7c0.json", "deck/c041-306c0f7b28.json", "deck/c042-ea7dcb2784.json", "deck/c043-f99b80920b.json", "deck/c044-a380715bf0.json", "deck/c045-d333a23225.json", "deck/c046-65d32e8d15.json", "deck/c047-8e1c815af6.json", "deck/c048-925d80a4a6.json", "deck/c049-59d4668e3b.json", "deck/c050-bb79d6a1cc.json", "deck/c051-b5813b22f8.json", "deck/c052-f1534e5917.json", "deck/c053-9dd6a3afd3.json", "deck/c054-a9738e8237.json", "deck/c055-81db0ee333.json", "deck/c056-1fec652d0d.json", "deck/c057-897433bdd7.json", "deck/c058-95d501cc2e.json", "deck/c059-f4fa11af29.json", "deck/c060-6971f3a4d5.json", "deck/c061-b8083a0580.json", "deck/c062-ddbbd59d62.json", "deck/c063-6f7911280e.json", "deck/p000-ef2b2173cc.json", "deck/p001-2c632f0519.json", "deck/p002-4b57365f65.json", "deck/p003-f55a0f95b9.json", "deck/p004-a0fa1120f6.json", "deck/p005-8bbbb75c92.json", "deck/p006-79bde1e4f8.json", "deck/p007-79d34fe604.json", "deck/p008-32c487778e.json", "deck/p009-be9e3a0ac7.json", "deck/p010-8b06457fe4.json", "deck/p011-e1e35d3d32.json", "deck/p012-eff4074119.json", "deck/p013-dcb8fd0781.json", "deck/p014-a5da43341c.json", "deck/p015-ff54eb9165.json", "deck/p016-1895504e3c.json", "deck/p017-2c868a88bf.json", "deck/p018-4317ff7be4.json", "deck/p019-3ccfd20ac2.json", "deck/p020-94c217bf52.json", "deck/p021-d816282060.json", "deck/p022-acf9b1f313.json", "deck/p023-e1d0b3a187.json", "deck/p024-414654584e.json", "deck/p025-538b164e68.json", "deck/p026-495211bb6c.json", "deck/p027-306691a33d.json", "deck/p028-1634032e7e.json", "deck/p029-589cb04ad1.json", "deck/p030-b174854365.json", "deck/p031-b80c981ae3.json", "deck/p032-25b91b9778.json", "deck/p033-c12e65a148.json", "deck/p034-86b68f2dfc.json", "deck/p035-cdad30451d.json", "deck/p036-73edcb48c1.json", "deck/p037-3752169bb6.json"];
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
