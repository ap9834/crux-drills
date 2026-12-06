// Crux Drills offline support (written by publish_site.py). Version: ff9f9390af65
const SHELL = "crux-shell-ff9f9390af65";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cf9ced8f30.json", "deck/c001-6b58a00d9d.json", "deck/c002-3e619a9263.json", "deck/c003-967748561e.json", "deck/c004-15a28593c7.json", "deck/c005-8561a1a54a.json", "deck/c006-696157ebd0.json", "deck/c007-cafabff6e6.json", "deck/c008-e9d0de0d4c.json", "deck/c009-5d2b94748d.json", "deck/c010-c7c71d9073.json", "deck/c011-1da6cfd1c4.json", "deck/c012-5adce01d60.json", "deck/c013-d8bc4de95a.json", "deck/c014-27d95a88ca.json", "deck/c015-efdae91c47.json", "deck/c016-009cf53ff2.json", "deck/c017-b1a5a0a5b3.json", "deck/c018-80154e4372.json", "deck/c019-c3f32981f3.json", "deck/c020-8b2eb9a81c.json", "deck/c021-d82bc5fdee.json", "deck/c022-8130ac0b1e.json", "deck/c023-e115d6b9c6.json", "deck/c024-b098a38d6b.json", "deck/c025-3a5272c626.json", "deck/c026-fcb48ff1ad.json", "deck/c027-fca20cb798.json", "deck/c028-96846b51e7.json", "deck/c029-3e76e2b4db.json", "deck/c030-b73b9727e4.json", "deck/c031-961f45976c.json", "deck/c032-e3988f158e.json", "deck/c033-82b4203f81.json", "deck/c034-c43b995c59.json", "deck/c035-06c8f207cd.json", "deck/c036-4bcb8b8dc3.json", "deck/c037-eb13e43b02.json", "deck/c038-535a0ce193.json", "deck/c039-bc24f03161.json", "deck/c040-afe8bf2d90.json", "deck/c041-45c66a4159.json", "deck/c042-f835db434e.json", "deck/c043-266f762df6.json", "deck/c044-a8073fefda.json", "deck/c045-7a92eccfb6.json", "deck/c046-b1f7bf0e54.json", "deck/c047-d23951cffa.json", "deck/c048-0378a16f9c.json", "deck/c049-581c76933f.json", "deck/c050-798cd1a9cc.json", "deck/c051-cbd9f4d61a.json", "deck/c052-719b8a44a2.json", "deck/c053-50073ceb3f.json", "deck/c054-ca2b036759.json", "deck/c055-33b03214c5.json", "deck/c056-e165bbc7a1.json", "deck/c057-9331a6c253.json", "deck/c058-67a514deeb.json", "deck/c059-cf29cf2f5e.json", "deck/c060-1f33357eda.json", "deck/c061-2739a71f2d.json", "deck/c062-35211fa2c2.json", "deck/c063-186f72fc3a.json", "deck/p000-bcd338a306.json", "deck/p001-e5ad5d2f40.json", "deck/p002-4a9da85066.json", "deck/p003-f9b2c900ee.json", "deck/p004-026a52a8ca.json", "deck/p005-1fe8721b3f.json", "deck/p006-d1ccb389c8.json", "deck/p007-7aea2f4545.json", "deck/p008-ef995b9622.json", "deck/p009-2cebd4841b.json", "deck/p010-8b06457fe4.json", "deck/p011-0686b9dae3.json", "deck/p012-7290d4b129.json", "deck/p013-dcb8fd0781.json", "deck/p014-3150d0784b.json", "deck/p015-7dc8b68446.json", "deck/p016-68e93df02b.json", "deck/p017-3f1dc7dbad.json", "deck/p018-edc32f7603.json", "deck/p019-3ccfd20ac2.json", "deck/p020-c923157353.json", "deck/p021-c7dd05d96c.json", "deck/p022-2915669457.json", "deck/p023-5ae1d94565.json", "deck/p024-9d61097036.json", "deck/p025-147586bfbd.json", "deck/p026-0912fa4922.json", "deck/p027-79e8c01e2b.json", "deck/p028-61973a1224.json", "deck/p029-91ccc0fcc7.json", "deck/p030-edddf26814.json", "deck/p031-b80c981ae3.json", "deck/p032-25b91b9778.json", "deck/p033-af3392c50f.json", "deck/p034-1f6da4c74d.json", "deck/p035-6b0ddb2d90.json", "deck/p036-2273f783c2.json", "deck/p037-4b824530d6.json"];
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
