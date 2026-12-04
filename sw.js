// Crux Drills offline support (written by publish_site.py). Version: 44a0a2de1f97
const SHELL = "crux-shell-44a0a2de1f97";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-1445750e7d.json", "deck/c001-e6bd3fc7a2.json", "deck/c002-ec35136721.json", "deck/c003-2b8658c403.json", "deck/c004-38c0e2081f.json", "deck/c005-02860f5000.json", "deck/c006-e13ce53dfa.json", "deck/c007-d18fc5296c.json", "deck/c008-70bf34fd80.json", "deck/c009-ef3062b83e.json", "deck/c010-e5321b49fb.json", "deck/c011-54a6e305d2.json", "deck/c012-6442d81700.json", "deck/c013-f2724ca88b.json", "deck/c014-ab6c5fa6e4.json", "deck/c015-6092d03c4c.json", "deck/c016-d36ac9c9bb.json", "deck/c017-797bd478bb.json", "deck/c018-c798cae5ac.json", "deck/c019-23af2562b9.json", "deck/c020-e0f6413729.json", "deck/c021-ea14fa1fe9.json", "deck/c022-9303ec88d6.json", "deck/c023-22800a2e14.json", "deck/c024-24e23e1058.json", "deck/c025-4449815d72.json", "deck/c026-a5267e83c5.json", "deck/c027-63c5df4075.json", "deck/c028-84ad0a6df9.json", "deck/c029-47765c1eef.json", "deck/c030-19cfdd9281.json", "deck/c031-7a2e759d24.json", "deck/c032-2849605830.json", "deck/c033-8efd37c332.json", "deck/c034-13f72d9b76.json", "deck/c035-0a736c2255.json", "deck/c036-ea3fcb5bf4.json", "deck/c037-3ba60e22b1.json", "deck/c038-7c2bb57d36.json", "deck/c039-b9042da12c.json", "deck/c040-5bfa920c69.json", "deck/c041-76ab6d679f.json", "deck/c042-b1d687999f.json", "deck/c043-69d5809dbe.json", "deck/c044-7340ee6dc5.json", "deck/c045-bce26cfa63.json", "deck/c046-903158cd9e.json", "deck/c047-06b6b2dad7.json", "deck/c048-5e76a01f20.json", "deck/c049-52a9dc4e29.json", "deck/c050-3adc6b36cf.json", "deck/c051-9c43023369.json", "deck/c052-5770fd1a42.json", "deck/c053-a5f2b97159.json", "deck/c054-13c796fb2a.json", "deck/c055-5d10252e95.json", "deck/c056-1298a06c7c.json", "deck/p000-9e427ec9ee.json", "deck/p001-8dcb242787.json", "deck/p002-93ae443453.json", "deck/p003-cfa128e8cc.json", "deck/p004-18b988ca93.json", "deck/p005-552c6ea5b3.json", "deck/p006-9d0dfab24a.json", "deck/p007-e11721c739.json", "deck/p008-b96752f3b9.json", "deck/p009-81ce1d9854.json", "deck/p010-7accb88ba2.json", "deck/p011-8e753b60f7.json", "deck/p012-c6f128cab6.json", "deck/p013-1eb759dcd1.json", "deck/p014-d27afe282e.json", "deck/p015-cffce72fda.json", "deck/p016-ff7ebd25bd.json", "deck/p017-67607a4206.json", "deck/p018-b77a00a163.json", "deck/p019-fe3d45cc36.json", "deck/p020-533425689d.json", "deck/p021-c43f3a5174.json", "deck/p022-76bfa114ee.json", "deck/p023-ef9e65d8d7.json", "deck/p024-263461707e.json", "deck/p025-284aabdd10.json", "deck/p026-b76ce6b8e6.json", "deck/p027-40af640523.json", "deck/p028-69760908df.json", "deck/p029-3158021836.json", "deck/p030-24196c976f.json"];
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
