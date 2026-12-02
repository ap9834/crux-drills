// Crux Drills offline support (written by publish_site.py). Version: 915afa1c9284
const SHELL = "crux-shell-915afa1c9284";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-babd0ecb5e.json", "deck/c001-8825bbd078.json", "deck/c002-fa09ba0da8.json", "deck/c003-72617d4434.json", "deck/c004-a90ba51567.json", "deck/c005-e79da396b5.json", "deck/c006-ac5824a145.json", "deck/c007-5204ab67e4.json", "deck/c008-c2176a387d.json", "deck/c009-f1f95ba944.json", "deck/c010-0771c1ce05.json", "deck/c011-e4eb0223d1.json", "deck/c012-9779b7ee68.json", "deck/c013-77e828eba7.json", "deck/c014-875c3d7548.json", "deck/c015-399bb944b7.json", "deck/c016-d2648632c1.json", "deck/c017-01e6d6633b.json", "deck/c018-ef3f200f0c.json", "deck/c019-72e74f5b6a.json", "deck/c020-bca77b48dc.json", "deck/c021-e4e1df0f86.json", "deck/c022-1ed5ab03e4.json", "deck/c023-e821470abc.json", "deck/c024-14a337b2dc.json", "deck/c025-3036aaaa78.json", "deck/c026-eada217cf2.json", "deck/c027-5065ec6ed2.json", "deck/c028-71455d8483.json", "deck/c029-6917799024.json", "deck/c030-a87045c535.json", "deck/c031-5059d8aa6d.json", "deck/c032-8fa27cc52e.json", "deck/c033-1dc59a34ec.json", "deck/c034-89fcbe1542.json", "deck/c035-ce2d8e77c8.json", "deck/c036-7d11eaee94.json", "deck/c037-b137282fb0.json", "deck/c038-3f6a686ccf.json", "deck/c039-9bf55b6506.json", "deck/c040-cfff0db018.json", "deck/c041-29d2bb76cd.json", "deck/c042-5a5a25c576.json", "deck/c043-7d4a40b9ba.json", "deck/c044-a14e33a239.json", "deck/c045-adee1a9a00.json", "deck/p000-509a5cbdb8.json", "deck/p001-c6acd11334.json", "deck/p002-b72860aae5.json", "deck/p003-0ed0c1922a.json", "deck/p004-e266882553.json", "deck/p005-5d41144a3d.json", "deck/p006-72ad8959f2.json", "deck/p007-5d48e82ca7.json", "deck/p008-0daeb99c31.json", "deck/p009-6688df4921.json", "deck/p010-f2d124ac97.json", "deck/p011-04e5e0da3c.json", "deck/p012-ea097fc3ea.json", "deck/p013-823f205fc6.json", "deck/p014-7a0bf93cdf.json", "deck/p015-7eb8c96a10.json", "deck/p016-d791901a94.json", "deck/p017-7bd519eac0.json", "deck/p018-8c0c523af8.json", "deck/p019-68b534af61.json", "deck/p020-a6194e555c.json", "deck/p021-b4904cd01b.json"];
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
