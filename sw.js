// Crux Drills offline support (written by publish_site.py). Version: 55ba99490f1a
const SHELL = "crux-shell-55ba99490f1a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-21abaeee23.json", "deck/c001-7b5c21b743.json", "deck/c002-b241571e39.json", "deck/c003-d08e48eab7.json", "deck/c004-734d80b9df.json", "deck/c005-293765117a.json", "deck/c006-2acf53471e.json", "deck/c007-d9852835db.json", "deck/c008-3654a01b66.json", "deck/c009-c8df3106be.json", "deck/c010-0c3f5425b1.json", "deck/c011-7f4d00e174.json", "deck/c012-8b6eccd13b.json", "deck/c013-4d21f2c6ca.json", "deck/c014-f10e3b1b97.json", "deck/c015-33eba715ec.json", "deck/c016-ce6e8ce4bf.json", "deck/c017-4dac6d3aaf.json", "deck/c018-9833c1fec6.json", "deck/c019-bbd5474d8d.json", "deck/c020-f4f2b9b117.json", "deck/c021-e694837357.json", "deck/c022-fde724fa50.json", "deck/c023-66712f4abe.json", "deck/c024-d74f270f0c.json", "deck/c025-355dbd746e.json", "deck/c026-95113474a3.json", "deck/c027-9c73004f82.json", "deck/c028-ce1df0b52e.json", "deck/c029-c6d2ab6e36.json", "deck/c030-cf2be6da77.json", "deck/c031-af9ead83f1.json", "deck/c032-7bbfa0b8c3.json", "deck/c033-620af5f5b7.json", "deck/c034-2fd9aad097.json", "deck/c035-63a1b0a48e.json", "deck/c036-9ff775c7ad.json", "deck/c037-c43ce12b04.json", "deck/c038-f5fffb35c3.json", "deck/c039-cc1434e61f.json", "deck/c040-06dcad02a0.json", "deck/c041-82ca6fa5c6.json", "deck/c042-4e6047180e.json", "deck/c043-94a8a611e9.json", "deck/c044-e29737cccc.json", "deck/c045-95affa6e97.json", "deck/c046-fe29320e05.json", "deck/c047-ae40b5aee2.json", "deck/c048-bbe5c271e4.json", "deck/c049-d21e148af5.json", "deck/c050-fd6d74924f.json", "deck/c051-282e682149.json", "deck/c052-760ca1c681.json", "deck/c053-132684b71b.json", "deck/c054-711ad225b7.json", "deck/p000-0acfabe308.json", "deck/p001-5b8426a0f3.json", "deck/p002-958c47404e.json", "deck/p003-e72723c12c.json", "deck/p004-217c0e240a.json", "deck/p005-bb7ace4c66.json", "deck/p006-02a8c661d8.json", "deck/p007-8ef5441f34.json", "deck/p008-0e8e4dedf2.json", "deck/p009-e2ea5db8d8.json", "deck/p010-2c3dadda5e.json", "deck/p011-f19b6aeae5.json", "deck/p012-22c09aecdc.json", "deck/p013-33c4c5936f.json", "deck/p014-b28f8707b6.json", "deck/p015-90f24a89e0.json", "deck/p016-c63f7950ab.json", "deck/p017-7fb663bc20.json", "deck/p018-18f907bed3.json", "deck/p019-a1c586d4f5.json", "deck/p020-e6e7d6317d.json", "deck/p021-6a66f22b46.json", "deck/p022-ad4e3d3a6d.json", "deck/p023-0d994967dc.json", "deck/p024-7ca4f37bb9.json", "deck/p025-b655bda77a.json", "deck/p026-789e28b1a4.json", "deck/p027-59f0e1d2c7.json", "deck/p028-481509aacc.json", "deck/p029-f792c4f3e5.json"];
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
