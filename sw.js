// Crux Drills offline support (written by publish_site.py). Version: 7c484397ef3c
const SHELL = "crux-shell-7c484397ef3c";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0b7d67e51d.json", "deck/c001-110736c5ff.json", "deck/c002-01484f4c0b.json", "deck/c003-180985f36e.json", "deck/c004-e3e734feed.json", "deck/c005-1396e16482.json", "deck/c006-03a81a1be9.json", "deck/c007-77aeacdd0c.json", "deck/c008-adc93fddf2.json", "deck/c009-7d6c89d3f1.json", "deck/c010-1e89fb31ac.json", "deck/c011-5fdb05cdeb.json", "deck/c012-65a8f69fee.json", "deck/c013-3314082972.json", "deck/c014-0d833540da.json", "deck/c015-ff34e35cd7.json", "deck/c016-10e7d18191.json", "deck/c017-c42e9f2376.json", "deck/c018-62a82c420b.json", "deck/c019-c90dffa4e9.json", "deck/c020-6095879476.json", "deck/c021-dde0b48ceb.json", "deck/c022-4e74f63611.json", "deck/c023-58aab07b37.json", "deck/c024-391de1a91c.json", "deck/c025-60dcd500a7.json", "deck/c026-630d0cf39d.json", "deck/c027-67e76b2e20.json", "deck/c028-7d763138ce.json", "deck/c029-9573313bd1.json", "deck/c030-48e09c70ff.json", "deck/c031-64941d4adb.json", "deck/c032-7333eb595e.json", "deck/c033-fc5aee9210.json", "deck/c034-1fce4cc553.json", "deck/c035-cea5863349.json", "deck/c036-d24aac15d3.json", "deck/c037-905c2cce6c.json", "deck/c038-78a6cf426f.json", "deck/c039-b3fa38126b.json", "deck/c040-7fa78ad655.json", "deck/c041-ed0a06ad36.json", "deck/c042-7efc2e89c3.json", "deck/c043-6ee6c73071.json", "deck/c044-2f0541e954.json", "deck/c045-22baf5bc83.json", "deck/c046-a30f070184.json", "deck/c047-ea2e9c65a5.json", "deck/c048-4aa473f3b4.json", "deck/c049-a9c6cb0a50.json", "deck/c050-b422d36a1c.json", "deck/c051-174baa11d1.json", "deck/c052-b37df50403.json", "deck/c053-10abec06a4.json", "deck/c054-b5293308c5.json", "deck/c055-05679ee731.json", "deck/c056-b8d04ec3cb.json", "deck/c057-f20a5660ae.json", "deck/c058-79dd334ab4.json", "deck/c059-91d07f1a87.json", "deck/c060-075f8e0c34.json", "deck/c061-a3e181e2ea.json", "deck/c062-f6001e165e.json", "deck/p000-12e078bb90.json", "deck/p001-31fcdc0547.json", "deck/p002-65ecb26ee2.json", "deck/p003-3e1423b006.json", "deck/p004-be3042fb1a.json", "deck/p005-9f2c4202bf.json", "deck/p006-2e9ce43914.json", "deck/p007-6105ccc51f.json", "deck/p008-cfc5103ccc.json", "deck/p009-dfc14d7326.json", "deck/p010-d7aa932cc1.json", "deck/p011-26d0b86b34.json", "deck/p012-225d50cc0f.json", "deck/p013-f4d435286f.json", "deck/p014-c217979e64.json", "deck/p015-b0cb219f12.json", "deck/p016-e469f8b311.json", "deck/p017-695615117c.json", "deck/p018-bf9884a8c5.json", "deck/p019-f0d9baf114.json", "deck/p020-c18c878ada.json", "deck/p021-0e9a425940.json", "deck/p022-ca873f4fd3.json", "deck/p023-490795ecc8.json", "deck/p024-670efbf0fd.json", "deck/p025-a1af07712d.json", "deck/p026-ee8e93bd01.json", "deck/p027-038552e627.json", "deck/p028-66ff839bcf.json", "deck/p029-76c07bfede.json", "deck/p030-5a3e9a4463.json", "deck/p031-7c9ea273a5.json", "deck/p032-3bb5ed9752.json", "deck/p033-345437dc49.json", "deck/p034-d66b6caa8d.json", "deck/p035-c72538a2eb.json", "deck/p036-5bb54e28dc.json"];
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
