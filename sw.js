// Crux Drills offline support (written by publish_site.py). Version: 23220a201f78
const SHELL = "crux-shell-23220a201f78";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2407afa7bf.json", "deck/c001-48a8cd9d1f.json", "deck/c002-f7111da636.json", "deck/c003-c2a41ab26c.json", "deck/c004-2803f5f54e.json", "deck/c005-de5dcccfc1.json", "deck/c006-dc055f7e5d.json", "deck/c007-78bc3bfaeb.json", "deck/c008-7123459692.json", "deck/c009-9580d9386a.json", "deck/c010-c4f44a4fff.json", "deck/c011-c91951e572.json", "deck/c012-8719940109.json", "deck/c013-8a951a52eb.json", "deck/c014-b67796f993.json", "deck/c015-edc7a76e73.json", "deck/c016-65a29584eb.json", "deck/c017-69913f0d12.json", "deck/c018-2c3bee43b2.json", "deck/c019-7dc6aab7ee.json", "deck/c020-1613e06fbd.json", "deck/c021-bd4b3f4060.json", "deck/c022-74cbb57c68.json", "deck/c023-36fe2c8915.json", "deck/c024-eea22599a0.json", "deck/c025-1a0a80c3a4.json", "deck/c026-66749cac60.json", "deck/c027-9d870127f7.json", "deck/c028-f1405733f5.json", "deck/c029-9fb3810cb5.json", "deck/c030-b7460bfaa5.json", "deck/c031-8dfee2460a.json", "deck/c032-423b56beb6.json", "deck/c033-60eb57c764.json", "deck/c034-dff62281d9.json", "deck/c035-89b9a6ff4f.json", "deck/c036-ce1fa6b7ab.json", "deck/c037-86d119c895.json", "deck/c038-99e05aa795.json", "deck/c039-5b73f7a89c.json", "deck/c040-348db7a936.json", "deck/c041-c62440d2ec.json", "deck/c042-5fb36ef248.json", "deck/c043-835738ceed.json", "deck/c044-4f2eda38c8.json", "deck/c045-41e7ade6b9.json", "deck/c046-c64b5fe30e.json", "deck/c047-02029819ec.json", "deck/c048-a51141610b.json", "deck/c049-e5e4464824.json", "deck/c050-8f09ba52cd.json", "deck/c051-5931f0c24a.json", "deck/c052-458bc6d4d8.json", "deck/c053-48b3a9c122.json", "deck/c054-183c3c6a0a.json", "deck/c055-6e2d760ab7.json", "deck/c056-1e44a05951.json", "deck/c057-8e0a3493d8.json", "deck/c058-80c529017a.json", "deck/c059-78ac7bde8e.json", "deck/c060-9573f4bb23.json", "deck/c061-5101343b35.json", "deck/c062-a73325e269.json", "deck/p000-96e141b843.json", "deck/p001-76c3c6b861.json", "deck/p002-607004626f.json", "deck/p003-c38532a048.json", "deck/p004-319ae6ca8c.json", "deck/p005-b8ec83d10e.json", "deck/p006-16c71a122d.json", "deck/p007-ea686c4e6e.json", "deck/p008-19d19fcb31.json", "deck/p009-346f316901.json", "deck/p010-d20f7d4143.json", "deck/p011-8f1c20b15a.json", "deck/p012-a317fdf154.json", "deck/p013-4b6c716cb2.json", "deck/p014-e00b9d957d.json", "deck/p015-c7a34e32c9.json", "deck/p016-c6a09f5bab.json", "deck/p017-69b66c06a3.json", "deck/p018-91aee4fc77.json", "deck/p019-8137b7ad7c.json", "deck/p020-49bd819dad.json", "deck/p021-adec47cd3d.json", "deck/p022-2ff3595364.json", "deck/p023-c3f11fcbf9.json", "deck/p024-c2a836f16d.json", "deck/p025-4cf0ca72c5.json", "deck/p026-bc340dd0bc.json", "deck/p027-819c2d89f4.json", "deck/p028-ba3b4ab55f.json", "deck/p029-18a65002ed.json", "deck/p030-95d9316a02.json", "deck/p031-802069aac8.json", "deck/p032-6cf6b27bbd.json", "deck/p033-5e2d563f72.json", "deck/p034-1904570505.json", "deck/p035-117de4b00e.json", "deck/p036-7999ad07dc.json"];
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
