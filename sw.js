// Crux Drills offline support (written by publish_site.py). Version: ca4c65fb9927
const SHELL = "crux-shell-ca4c65fb9927";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a12219e0be.json", "deck/c001-b67df8044e.json", "deck/c002-69bb9c74e7.json", "deck/c003-7ddcc0a678.json", "deck/c004-e72263a6c2.json", "deck/c005-e8f1b9e528.json", "deck/c006-6ef5050f24.json", "deck/c007-6ad41caf93.json", "deck/c008-ffd43b47d7.json", "deck/c009-8d1a60f93e.json", "deck/c010-bcc20ad9b6.json", "deck/c011-9428284c2f.json", "deck/c012-82b362ce55.json", "deck/c013-4a8c5dbefd.json", "deck/c014-6794a13f94.json", "deck/c015-7a6f266140.json", "deck/c016-b4f027a0c9.json", "deck/c017-f5d98e33e6.json", "deck/c018-941ab24c71.json", "deck/c019-50fb1e20bd.json", "deck/c020-de29d364a8.json", "deck/c021-02f7e1502e.json", "deck/c022-04ecc467d7.json", "deck/c023-2f64611366.json", "deck/c024-e0e6c84057.json", "deck/c025-063bdaaf92.json", "deck/c026-80a5550794.json", "deck/c027-1b7f59a3c4.json", "deck/c028-9b4a49159a.json", "deck/c029-1d5667ced4.json", "deck/c030-a738a13328.json", "deck/c031-3d5ba2baa7.json", "deck/c032-b1d0bb1d85.json", "deck/c033-63ba9a16b1.json", "deck/c034-df05bda999.json", "deck/c035-c894769e28.json", "deck/c036-108538c570.json", "deck/c037-e6e5329bc6.json", "deck/c038-8a1e2b0e27.json", "deck/c039-f317d7881b.json", "deck/c040-ac2c8e6a9a.json", "deck/c041-8bf895f4a3.json", "deck/c042-b5f5028082.json", "deck/c043-ba9ff1f7d9.json", "deck/c044-5e29b1595d.json", "deck/c045-77336ab32a.json", "deck/c046-9f10e1703a.json", "deck/c047-721e557f9c.json", "deck/c048-2f370f3c7d.json", "deck/c049-3e27a26c0f.json", "deck/c050-8fc124cee0.json", "deck/c051-f728a5380f.json", "deck/c052-3c582fc385.json", "deck/c053-bf3e847ddf.json", "deck/c054-86a01d0a87.json", "deck/c055-e755c63b08.json", "deck/c056-a95c23395d.json", "deck/c057-8568a0287c.json", "deck/c058-75de68d62d.json", "deck/p000-39ad8201de.json", "deck/p001-7ce251fe63.json", "deck/p002-09e8e591bb.json", "deck/p003-07997f53c5.json", "deck/p004-9f1ecdad70.json", "deck/p005-c0b0baf9f6.json", "deck/p006-9eadba2a73.json", "deck/p007-8420963d0e.json", "deck/p008-1e7ba8707e.json", "deck/p009-0ae9fe37aa.json", "deck/p010-ff09f4aaf2.json", "deck/p011-bbc766bd0d.json", "deck/p012-125d03623e.json", "deck/p013-469b24ccda.json", "deck/p014-ef7460f12a.json", "deck/p015-d3ce96d071.json", "deck/p016-925a96384e.json", "deck/p017-813f888c99.json", "deck/p018-7dad4314d6.json", "deck/p019-01518993aa.json", "deck/p020-abb5b7b75c.json", "deck/p021-9459bf008d.json", "deck/p022-fea9eebc48.json", "deck/p023-1bf2a8be44.json", "deck/p024-ed5f436c31.json", "deck/p025-6f8bd22adf.json", "deck/p026-33d3f50689.json", "deck/p027-d5e44d40f3.json", "deck/p028-3bb624cf3a.json", "deck/p029-27cbafc375.json", "deck/p030-939c248542.json", "deck/p031-8ba9d4dcec.json", "deck/p032-ba3bb35c0e.json", "deck/p033-ebf6431a87.json"];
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
