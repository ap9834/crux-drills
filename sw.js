// Crux Drills offline support (written by publish_site.py). Version: 821b70873405
const SHELL = "crux-shell-821b70873405";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-edc883e9fc.json", "deck/c001-5bd22a8825.json", "deck/c002-82546086a2.json", "deck/c003-9999cb6568.json", "deck/c004-c1c2bd3055.json", "deck/c005-11aba55b21.json", "deck/c006-42d3b5a79f.json", "deck/c007-fa1452beee.json", "deck/c008-c4067685c8.json", "deck/c009-9ae80ff514.json", "deck/c010-21109c352b.json", "deck/c011-0fdb0d7369.json", "deck/c012-7e30ac554b.json", "deck/c013-f571ca4d70.json", "deck/c014-1708bfa087.json", "deck/c015-e491082521.json", "deck/c016-cf38b034a3.json", "deck/c017-aeda368241.json", "deck/c018-f9dea93e04.json", "deck/c019-6662a31015.json", "deck/c020-b98a2b7907.json", "deck/c021-740383770c.json", "deck/c022-ce13f405ae.json", "deck/c023-3cc39accc9.json", "deck/c024-7ddb318482.json", "deck/c025-7394452d78.json", "deck/c026-cc4823ac24.json", "deck/c027-8b32079481.json", "deck/c028-07240c2137.json", "deck/c029-57b8af35bf.json", "deck/c030-9b99475078.json", "deck/c031-809125fe92.json", "deck/c032-6e969641a6.json", "deck/c033-c0b13e9bb1.json", "deck/c034-b390f6e945.json", "deck/c035-58a66a0008.json", "deck/c036-31aef472c0.json", "deck/c037-b298d845cc.json", "deck/c038-170e66e049.json", "deck/c039-dcfbad0761.json", "deck/c040-344ad265b5.json", "deck/c041-8acda1409c.json", "deck/c042-91db074a0b.json", "deck/c043-7a22a7271f.json", "deck/c044-9d76fb400f.json", "deck/c045-5c39a1ea78.json", "deck/c046-2e79f3259d.json", "deck/c047-0c92ab432d.json", "deck/c048-f9a549eef4.json", "deck/c049-2a7b8ea57f.json", "deck/c050-5886f44505.json", "deck/c051-0a5758fc70.json", "deck/c052-4a53f8d037.json", "deck/c053-894ab3e872.json", "deck/c054-dd74a7d6bc.json", "deck/c055-9a5709e1d5.json", "deck/c056-a9eadf5df4.json", "deck/c057-b7c260a1df.json", "deck/p000-2e70956d48.json", "deck/p001-b2edfd3834.json", "deck/p002-554c2d45ac.json", "deck/p003-7dd1417f67.json", "deck/p004-170caa5305.json", "deck/p005-9720edfc8b.json", "deck/p006-259044f904.json", "deck/p007-b28ab04416.json", "deck/p008-962e16942f.json", "deck/p009-bc5cbc754d.json", "deck/p010-2f5f411195.json", "deck/p011-a0d50900fc.json", "deck/p012-79c6e03de8.json", "deck/p013-fa0a100bee.json", "deck/p014-9cb63accf6.json", "deck/p015-d0e5454a98.json", "deck/p016-81879669ff.json", "deck/p017-1151bef811.json", "deck/p018-d6112cd7b0.json", "deck/p019-dd4a38cf0c.json", "deck/p020-ff4834588e.json", "deck/p021-0870f0f3cb.json", "deck/p022-ddc32d34cc.json", "deck/p023-a16589e1c7.json", "deck/p024-2c3a3efa30.json", "deck/p025-c39b904fd2.json", "deck/p026-9f9af8f5f1.json", "deck/p027-635fc2959f.json", "deck/p028-aac0794c41.json", "deck/p029-ac144ee2d8.json", "deck/p030-aa2391a72f.json", "deck/p031-00255c547d.json", "deck/p032-23b68ff77e.json"];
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
