// Crux Drills offline support (written by publish_site.py). Version: 904e4957b7fa
const SHELL = "crux-shell-904e4957b7fa";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8daad5cad3.json", "deck/c001-bdfc1c70c6.json", "deck/c002-e2f65b1dc4.json", "deck/c003-bf1ba62206.json", "deck/c004-cb75959df7.json", "deck/c005-a7d2032c95.json", "deck/c006-0b82d9dfe0.json", "deck/c007-de6c78f150.json", "deck/c008-ca51adc836.json", "deck/c009-3e5602c8e5.json", "deck/c010-b2adc9d492.json", "deck/c011-bb7dc8d550.json", "deck/c012-fec1057957.json", "deck/c013-d18e9453fc.json", "deck/c014-6531122a29.json", "deck/c015-27731b1b6c.json", "deck/c016-57b0f87262.json", "deck/c017-86854b269b.json", "deck/c018-576bf07f31.json", "deck/c019-441265032e.json", "deck/c020-be2d8c4943.json", "deck/c021-6d9dbc14e8.json", "deck/c022-8cf480e110.json", "deck/c023-9db8799e1f.json", "deck/c024-c33cd529c2.json", "deck/c025-f98e225bb8.json", "deck/c026-6618b5a835.json", "deck/c027-8968adfeb0.json", "deck/c028-a269127873.json", "deck/c029-602e0334fd.json", "deck/c030-f5e5f0be8b.json", "deck/c031-879a67f9b1.json", "deck/c032-fa58ba19ec.json", "deck/c033-df7404b4b2.json", "deck/c034-8a8dc5c23b.json", "deck/c035-a52aa63428.json", "deck/c036-b596cb2266.json", "deck/c037-c18af2830c.json", "deck/c038-967911602b.json", "deck/c039-fd96b244bb.json", "deck/c040-2461f7b55e.json", "deck/c041-59bb804ed9.json", "deck/c042-7bfcf82848.json", "deck/c043-5647e6bec5.json", "deck/c044-193ecafae9.json", "deck/c045-b1b2b65fba.json", "deck/c046-ac814604a1.json", "deck/c047-3aa677d242.json", "deck/c048-1f6bea5ca2.json", "deck/c049-c67151975b.json", "deck/c050-eec8d7d3ef.json", "deck/c051-0684ba12fa.json", "deck/c052-ec4106a1aa.json", "deck/c053-989ad97e19.json", "deck/c054-bd2887b54d.json", "deck/c055-d5c8a2aa60.json", "deck/c056-ccffdade79.json", "deck/c057-6709c301b6.json", "deck/c058-a4f9849c2f.json", "deck/c059-c14c1a5d87.json", "deck/c060-afd4977b2c.json", "deck/c061-aa9e0f97b7.json", "deck/c062-ee2d01ad59.json", "deck/c063-2d14c6d3c1.json", "deck/c064-57101b5645.json", "deck/c065-e0de97cce4.json", "deck/p000-d94aab4c9b.json", "deck/p001-5df3242969.json", "deck/p002-081f1aebdf.json", "deck/p003-26f0aae228.json", "deck/p004-58e65b5fee.json", "deck/p005-58f9963a1f.json", "deck/p006-4a26ce00c0.json", "deck/p007-09a7a07933.json", "deck/p008-fd6f06aa70.json", "deck/p009-02c962d318.json", "deck/p010-32da5c6478.json", "deck/p011-e536b455c7.json", "deck/p012-a90c7fec4a.json", "deck/p013-ddb789db0e.json", "deck/p014-d88ecd6301.json", "deck/p015-f87912b8a2.json", "deck/p016-540564b585.json", "deck/p017-662761219c.json", "deck/p018-cb6d833ae2.json", "deck/p019-6d3dbe3ec1.json", "deck/p020-0d124a6e03.json", "deck/p021-5a89dc8e6b.json", "deck/p022-64d4adfbab.json", "deck/p023-b996f121aa.json", "deck/p024-d99fe4486e.json", "deck/p025-0384e75249.json", "deck/p026-b96aea56cc.json", "deck/p027-26605c65c4.json", "deck/p028-b751529ae4.json", "deck/p029-b3d9c2c6f6.json", "deck/p030-13f921c760.json", "deck/p031-db6234b12e.json", "deck/p032-b003e82be8.json", "deck/p033-2913e2ddbe.json", "deck/p034-6ee9f278a0.json", "deck/p035-27d509dd89.json", "deck/p036-641d96df53.json", "deck/p037-f4b537285e.json", "deck/p038-ded3ac34f4.json", "deck/p039-0de1addd1d.json"];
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
