// Crux Drills offline support (written by publish_site.py). Version: cb8c954aebfc
const SHELL = "crux-shell-cb8c954aebfc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4ef7a84915.json", "deck/c001-c175643100.json", "deck/c002-0761979356.json", "deck/c003-7843d4d82f.json", "deck/c004-f47901e60c.json", "deck/c005-0f805205bc.json", "deck/c006-1d16b9a315.json", "deck/c007-8a048c60eb.json", "deck/c008-79cbd2de9a.json", "deck/c009-06139b0e20.json", "deck/c010-1f2e129764.json", "deck/c011-1813ea717c.json", "deck/c012-e612788ab4.json", "deck/c013-8578a92bf9.json", "deck/c014-c6fabda7b9.json", "deck/c015-896d426d39.json", "deck/c016-83de285233.json", "deck/c017-ec58e8c48a.json", "deck/c018-2a5ace08e4.json", "deck/c019-32a7f04804.json", "deck/c020-539500cf8c.json", "deck/c021-3271d4cbd8.json", "deck/c022-ef240661e7.json", "deck/c023-3b8b9d6647.json", "deck/c024-f8665e9555.json", "deck/c025-92210886d6.json", "deck/c026-3b75f90dd8.json", "deck/c027-479c84d090.json", "deck/c028-a9cd5ebf0a.json", "deck/c029-fcd41dd547.json", "deck/c030-9762040a46.json", "deck/c031-4cd9a8a245.json", "deck/c032-9192423788.json", "deck/c033-415d08a5a6.json", "deck/c034-af4a678b36.json", "deck/c035-5062db1f08.json", "deck/c036-bd158cf1b1.json", "deck/c037-dcd5a001a3.json", "deck/c038-f748f2c2ca.json", "deck/c039-c1ed36da74.json", "deck/c040-3c184e0da3.json", "deck/c041-8f3a0729f9.json", "deck/c042-db455e983d.json", "deck/c043-f28bba3d30.json", "deck/c044-c0b86667cf.json", "deck/c045-f9b7e3cbf3.json", "deck/c046-b5b8ffed55.json", "deck/c047-8c08aca60f.json", "deck/c048-23038afbcd.json", "deck/c049-c56d9d5cb4.json", "deck/c050-5d36fa0c92.json", "deck/c051-fe4bced661.json", "deck/c052-e36a1f758f.json", "deck/c053-6db479240f.json", "deck/c054-e4af9e8bc8.json", "deck/c055-7ddd732408.json", "deck/c056-f14180ac44.json", "deck/c057-cb058745cb.json", "deck/c058-4716589891.json", "deck/c059-668fd752ac.json", "deck/c060-3a39b8e9cf.json", "deck/c061-9d2731891d.json", "deck/c062-eaf828b304.json", "deck/c063-8286aeb767.json", "deck/c064-76812463f6.json", "deck/c065-7b80e2e5aa.json", "deck/c066-0d532f8c3e.json", "deck/c067-1465af2d6d.json", "deck/p000-b85b2b56f3.json", "deck/p001-2914fb5f9d.json", "deck/p002-9df74323b8.json", "deck/p003-2b4ab89391.json", "deck/p004-e720940268.json", "deck/p005-46a306450a.json", "deck/p006-f6f6d1dfe4.json", "deck/p007-3e84d23f8b.json", "deck/p008-95aa5dfd57.json", "deck/p009-a5e502f1fd.json", "deck/p010-aa328aeb07.json", "deck/p011-ab74336d22.json", "deck/p012-57298825bd.json", "deck/p013-c857195eae.json", "deck/p014-31a707b466.json", "deck/p015-9a96642ce3.json", "deck/p016-1a76ad95ac.json", "deck/p017-1c7e1de308.json", "deck/p018-3272c5e435.json", "deck/p019-bde7fea034.json", "deck/p020-4784434267.json", "deck/p021-2c3e72662d.json", "deck/p022-95579e9dd3.json", "deck/p023-b6dde19518.json", "deck/p024-595450e555.json", "deck/p025-540d6bc61f.json", "deck/p026-de876cc572.json", "deck/p027-e60ee96409.json", "deck/p028-3f92ecad08.json", "deck/p029-96586f0025.json", "deck/p030-0731f649cb.json", "deck/p031-95a4fdeed3.json", "deck/p032-b02bb991d8.json", "deck/p033-8dbdd4a48b.json", "deck/p034-8b1253aaa1.json", "deck/p035-7069fe9d25.json", "deck/p036-852166b0c8.json", "deck/p037-b8dd795589.json", "deck/p038-a093423de2.json", "deck/p039-89fcdffd52.json", "deck/p040-6eda07e62d.json", "deck/p041-de9506ec6e.json"];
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
