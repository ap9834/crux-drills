// Crux Drills offline support (written by publish_site.py). Version: 190da3559473
const SHELL = "crux-shell-190da3559473";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9fdc8cf6d9.json", "deck/c001-c7db265fd2.json", "deck/c002-ac0b03d55f.json", "deck/c003-a245c0b5ed.json", "deck/c004-6e6e99336c.json", "deck/c005-2297ad72e4.json", "deck/c006-26e21c203c.json", "deck/c007-b7959bc265.json", "deck/c008-b6bf4e571d.json", "deck/c009-b610a7483e.json", "deck/c010-2ae5a90dbe.json", "deck/c011-236482b925.json", "deck/c012-d81e622728.json", "deck/c013-3b6f93e1f6.json", "deck/c014-106a048753.json", "deck/c015-b7dd487218.json", "deck/c016-fcb4a43439.json", "deck/c017-4ca19e35e1.json", "deck/c018-a09f31da51.json", "deck/c019-acd458c240.json", "deck/c020-99055a8a6f.json", "deck/c021-1554530bc6.json", "deck/c022-19d28437bd.json", "deck/c023-1810b0bf21.json", "deck/c024-a5351a4500.json", "deck/c025-d9429e7727.json", "deck/c026-1843d3c39d.json", "deck/c027-f977e5b4d4.json", "deck/c028-a9bfc17c0d.json", "deck/c029-5b99623dfc.json", "deck/c030-2efe500112.json", "deck/c031-794378d397.json", "deck/c032-78fc2d1b95.json", "deck/c033-580f6960c9.json", "deck/c034-47a332ba14.json", "deck/c035-9ed21110ad.json", "deck/c036-e59b142e4c.json", "deck/c037-9bc7cdd05a.json", "deck/c038-c083a375c4.json", "deck/c039-9898849a20.json", "deck/c040-c1324161b7.json", "deck/c041-4cd0da6da9.json", "deck/c042-098199d467.json", "deck/c043-b102043bd7.json", "deck/c044-8fb97faafa.json", "deck/c045-fd85ed33b1.json", "deck/c046-80250f7408.json", "deck/c047-7e66ea9e0d.json", "deck/c048-5ecac8bb83.json", "deck/c049-3cbdf7fc99.json", "deck/c050-1cd7168f30.json", "deck/c051-a349f6ddc0.json", "deck/c052-0fce617008.json", "deck/c053-21dad9d3dd.json", "deck/c054-ed72438fa1.json", "deck/c055-e4fbef12c2.json", "deck/c056-76c7d895a8.json", "deck/c057-a0c4d87acf.json", "deck/c058-420c7fbb24.json", "deck/c059-d748777dcc.json", "deck/c060-2f6109b903.json", "deck/c061-0d426a6afa.json", "deck/c062-b2db006901.json", "deck/c063-66f0c1d5f5.json", "deck/c064-295e43a734.json", "deck/p000-0d481c3037.json", "deck/p001-5a5b86c184.json", "deck/p002-920fdedf3f.json", "deck/p003-528fd524aa.json", "deck/p004-dcd15fb6f2.json", "deck/p005-9d7efca955.json", "deck/p006-342aa92473.json", "deck/p007-60ecc5a74f.json", "deck/p008-8f91860194.json", "deck/p009-c0cdad625a.json", "deck/p010-8b06457fe4.json", "deck/p011-4daf955223.json", "deck/p012-eff4074119.json", "deck/p013-0dc385d63c.json", "deck/p014-3c22fe9ae4.json", "deck/p015-cf601d2e58.json", "deck/p016-5b19102d87.json", "deck/p017-8340b72212.json", "deck/p018-0644f77f68.json", "deck/p019-0599a14505.json", "deck/p020-dd11b2f063.json", "deck/p021-74817ae321.json", "deck/p022-901d745f63.json", "deck/p023-926909e410.json", "deck/p024-9a3195beca.json", "deck/p025-8556f6c4c0.json", "deck/p026-c613beb4ca.json", "deck/p027-7e3a554a75.json", "deck/p028-a5aa671ae4.json", "deck/p029-15d9bdce5f.json", "deck/p030-0f5afd816e.json", "deck/p031-0fd2201154.json", "deck/p032-c790067685.json", "deck/p033-4f96e01a42.json", "deck/p034-eca767ae04.json", "deck/p035-836416d652.json", "deck/p036-b31e1613bd.json", "deck/p037-6f0c329696.json", "deck/p038-cfafd435d5.json"];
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
