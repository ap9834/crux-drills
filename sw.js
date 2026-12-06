// Crux Drills offline support (written by publish_site.py). Version: 248c5fcf0211
const SHELL = "crux-shell-248c5fcf0211";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-36c8e46f45.json", "deck/c001-3731eb1e5d.json", "deck/c002-4698776af3.json", "deck/c003-d39c33739b.json", "deck/c004-8e965253d9.json", "deck/c005-46cddd4ef2.json", "deck/c006-5f68800cce.json", "deck/c007-22a1b346aa.json", "deck/c008-9505a51996.json", "deck/c009-568fdc3576.json", "deck/c010-54a173cd32.json", "deck/c011-4dd136c519.json", "deck/c012-d0d89c1482.json", "deck/c013-fea047d962.json", "deck/c014-81f613953c.json", "deck/c015-1200395de9.json", "deck/c016-4e8ef17e00.json", "deck/c017-663f3f4376.json", "deck/c018-312b153182.json", "deck/c019-d15e148c97.json", "deck/c020-c069f85045.json", "deck/c021-537e5c9daa.json", "deck/c022-8e0c43dc16.json", "deck/c023-46a4f69207.json", "deck/c024-aa56ac9d70.json", "deck/c025-d6f2e1c654.json", "deck/c026-597aed5224.json", "deck/c027-228c6af6dc.json", "deck/c028-7368ca0429.json", "deck/c029-80752c7f97.json", "deck/c030-042f5d215d.json", "deck/c031-279740046f.json", "deck/c032-bd9d5c4ed8.json", "deck/c033-25f748aa96.json", "deck/c034-c50a39adfb.json", "deck/c035-a3e252ba69.json", "deck/c036-96e47d3f47.json", "deck/c037-c5b0310f49.json", "deck/c038-59738084c8.json", "deck/c039-f2e99d0f35.json", "deck/c040-607109ccdd.json", "deck/c041-f5789cb80c.json", "deck/c042-a1c32891eb.json", "deck/c043-d7f9a65622.json", "deck/c044-5ddf1fffff.json", "deck/c045-c52937e101.json", "deck/c046-24519db34d.json", "deck/c047-96c8990877.json", "deck/c048-b6bc40168d.json", "deck/c049-58dbf90218.json", "deck/c050-c6f47c06ee.json", "deck/c051-9a83a9785a.json", "deck/c052-25ae2a8314.json", "deck/c053-6a2c6a028a.json", "deck/c054-e845abbd4d.json", "deck/c055-4253b10099.json", "deck/c056-a6522be00d.json", "deck/c057-30db95b54f.json", "deck/c058-347a3b00dc.json", "deck/c059-d7f5945637.json", "deck/c060-e03cfe5526.json", "deck/c061-e365bdcaef.json", "deck/c062-5d1245ec04.json", "deck/p000-3ba2d74c10.json", "deck/p001-4b6a7dd72c.json", "deck/p002-f2334a3960.json", "deck/p003-4438b54ed9.json", "deck/p004-9cc6327d41.json", "deck/p005-223272b00c.json", "deck/p006-f9e9fa8896.json", "deck/p007-b24e0efb6f.json", "deck/p008-cfc5103ccc.json", "deck/p009-0ecf01f988.json", "deck/p010-d7aa932cc1.json", "deck/p011-7e3c97cb43.json", "deck/p012-cf63099bf0.json", "deck/p013-11d87c1f1d.json", "deck/p014-e00b9d957d.json", "deck/p015-b0cb219f12.json", "deck/p016-80296f5799.json", "deck/p017-695615117c.json", "deck/p018-c27122c686.json", "deck/p019-283b26ed49.json", "deck/p020-109440adfa.json", "deck/p021-2c17bc7b36.json", "deck/p022-c55f357258.json", "deck/p023-83555e60e5.json", "deck/p024-670efbf0fd.json", "deck/p025-733a5b689f.json", "deck/p026-2cc045181a.json", "deck/p027-819c2d89f4.json", "deck/p028-a4a74a942b.json", "deck/p029-0f2af8096d.json", "deck/p030-25806b7731.json", "deck/p031-5f94bde6bb.json", "deck/p032-9552a34fc7.json", "deck/p033-de73db332e.json", "deck/p034-b1ff53a14c.json", "deck/p035-cfd7cdffb8.json", "deck/p036-56a27a00c2.json"];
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
