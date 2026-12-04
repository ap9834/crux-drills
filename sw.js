// Crux Drills offline support (written by publish_site.py). Version: 4dbb181a0516
const SHELL = "crux-shell-4dbb181a0516";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b4b682200d.json", "deck/c001-648c16c2f7.json", "deck/c002-84a2b5d60a.json", "deck/c003-e5def45635.json", "deck/c004-ac3641b786.json", "deck/c005-d1686d098e.json", "deck/c006-6210059f7b.json", "deck/c007-3a91dfcc3e.json", "deck/c008-47a54490b4.json", "deck/c009-69d9bf94af.json", "deck/c010-1d997bdf05.json", "deck/c011-e3fa56fb08.json", "deck/c012-aff1d03bd4.json", "deck/c013-87262f9307.json", "deck/c014-bb75fadc5a.json", "deck/c015-2fb48d86fa.json", "deck/c016-d833d7106f.json", "deck/c017-3df020c108.json", "deck/c018-7a98996571.json", "deck/c019-2cb1cf71fe.json", "deck/c020-ec6da520fe.json", "deck/c021-5ea8f96914.json", "deck/c022-a88f8cebf3.json", "deck/c023-33ef86b8c7.json", "deck/c024-cb92862c2b.json", "deck/c025-4c9881b01b.json", "deck/c026-3d17a1815d.json", "deck/c027-44ee4c8124.json", "deck/c028-417a507126.json", "deck/c029-df4cd1db14.json", "deck/c030-5733112033.json", "deck/c031-76aaca967f.json", "deck/c032-f630cb069b.json", "deck/c033-a7f2ebe1c6.json", "deck/c034-793496119b.json", "deck/c035-a76035dbe9.json", "deck/c036-8be74d00e3.json", "deck/c037-f3b786b530.json", "deck/c038-54437c4b0f.json", "deck/c039-feaf339c27.json", "deck/c040-532bc0526d.json", "deck/c041-d46e2ca2fb.json", "deck/c042-b5af9afca2.json", "deck/c043-25071e3bdd.json", "deck/c044-8b3eecd819.json", "deck/c045-95c93929d2.json", "deck/c046-a63ae56080.json", "deck/c047-5af51f4d5f.json", "deck/c048-0571e93472.json", "deck/c049-37c07c80ff.json", "deck/c050-c32426f9a4.json", "deck/c051-2a6c614b69.json", "deck/c052-7f027bf70c.json", "deck/c053-021133f8a5.json", "deck/c054-901b08b6a5.json", "deck/c055-016b4e8a51.json", "deck/p000-3cc43b0be1.json", "deck/p001-5985f5f0e5.json", "deck/p002-caaf37fbe7.json", "deck/p003-c0b5c2aa27.json", "deck/p004-58c07e1ca4.json", "deck/p005-11ffa996d0.json", "deck/p006-ee3feee030.json", "deck/p007-8983532f3d.json", "deck/p008-388b966eb0.json", "deck/p009-9ae13fd43b.json", "deck/p010-8945b2f6cd.json", "deck/p011-9dbeb31e31.json", "deck/p012-c28f4d9145.json", "deck/p013-b350468d61.json", "deck/p014-aa9b3730f9.json", "deck/p015-332f129bba.json", "deck/p016-76eb928cc4.json", "deck/p017-141ee11bd8.json", "deck/p018-db16d8e270.json", "deck/p019-e25603c6a2.json", "deck/p020-dd892dcf51.json", "deck/p021-fd790a6474.json", "deck/p022-d9060da2e8.json", "deck/p023-5214fb8183.json", "deck/p024-8afa9dbc90.json", "deck/p025-a554155711.json", "deck/p026-eee987ec74.json", "deck/p027-eaf251ad88.json", "deck/p028-66664516e1.json", "deck/p029-34463016bc.json", "deck/p030-1962c66c1e.json"];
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
