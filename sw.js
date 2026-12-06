// Crux Drills offline support (written by publish_site.py). Version: 0b8aa87eda38
const SHELL = "crux-shell-0b8aa87eda38";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-43a2f1fd6a.json", "deck/c001-5ca8a2b4fc.json", "deck/c002-9aeceba8e1.json", "deck/c003-d43258b606.json", "deck/c004-f63ab07b25.json", "deck/c005-11292402a9.json", "deck/c006-80bacb268d.json", "deck/c007-77ae7e28f5.json", "deck/c008-02f24773f4.json", "deck/c009-ea3ba1437c.json", "deck/c010-86a2df6210.json", "deck/c011-11d0072080.json", "deck/c012-088bdd5fe0.json", "deck/c013-ac00f3fdcc.json", "deck/c014-d962a5a12b.json", "deck/c015-7207555e56.json", "deck/c016-629e8fb571.json", "deck/c017-90081e1199.json", "deck/c018-2fabba2876.json", "deck/c019-4ddc24e358.json", "deck/c020-1448478389.json", "deck/c021-cf470edfb7.json", "deck/c022-f39f723e9c.json", "deck/c023-c7a9de2d3b.json", "deck/c024-e1b5f1ca83.json", "deck/c025-4f02c8e7f2.json", "deck/c026-41a2b89462.json", "deck/c027-3d3d8cef3e.json", "deck/c028-6ea9fd29f7.json", "deck/c029-8f1662e7f9.json", "deck/c030-a3448d3d06.json", "deck/c031-b83b9280f6.json", "deck/c032-fd240865f1.json", "deck/c033-ef06558952.json", "deck/c034-5254276de7.json", "deck/c035-2aa5ff0120.json", "deck/c036-889328fb1e.json", "deck/c037-3ffc32e31b.json", "deck/c038-df7b1dda8d.json", "deck/c039-97a3f9c779.json", "deck/c040-f4d46f44f2.json", "deck/c041-8706673d59.json", "deck/c042-f668a468ab.json", "deck/c043-82fe4206ae.json", "deck/c044-db15e6ce7a.json", "deck/c045-f3f7d12890.json", "deck/c046-429388aab2.json", "deck/c047-994084ff1f.json", "deck/c048-7bd60032ff.json", "deck/c049-6d1cc0cae8.json", "deck/c050-7c7dd9a377.json", "deck/c051-2a072985ed.json", "deck/c052-4a7d4751c9.json", "deck/c053-5ca8148f7e.json", "deck/c054-62c4cca6ca.json", "deck/c055-75b839c2aa.json", "deck/c056-451d87bfe9.json", "deck/c057-6f26b2eaa7.json", "deck/c058-dd1b2a4950.json", "deck/c059-73066c0e61.json", "deck/c060-a2d79b5332.json", "deck/p000-1cb4a0422b.json", "deck/p001-07914369c9.json", "deck/p002-717eb5b0e4.json", "deck/p003-a3866d6eb7.json", "deck/p004-7497294154.json", "deck/p005-ec7287c4db.json", "deck/p006-ea3863196c.json", "deck/p007-18ec7c4a57.json", "deck/p008-19821727e3.json", "deck/p009-25428f4695.json", "deck/p010-baaf01e18a.json", "deck/p011-845c8d0da8.json", "deck/p012-be36eca8d2.json", "deck/p013-46f7084caa.json", "deck/p014-8cf85bd554.json", "deck/p015-0af97e4626.json", "deck/p016-464e3479de.json", "deck/p017-f3df2753be.json", "deck/p018-fda9a863c6.json", "deck/p019-24ba0967aa.json", "deck/p020-7cebb33b15.json", "deck/p021-6d960e97da.json", "deck/p022-be64e2262d.json", "deck/p023-6b19af4db4.json", "deck/p024-0d379eb261.json", "deck/p025-4f05c6a5d6.json", "deck/p026-961a5debbc.json", "deck/p027-74aba16514.json", "deck/p028-8f8716b1af.json", "deck/p029-3ad88177e5.json", "deck/p030-b87f79c510.json", "deck/p031-bc321ba151.json", "deck/p032-7cf6aee97a.json", "deck/p033-d7efab028b.json", "deck/p034-b95f62289d.json"];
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
