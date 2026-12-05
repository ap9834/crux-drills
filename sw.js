// Crux Drills offline support (written by publish_site.py). Version: 46c11c5c42f3
const SHELL = "crux-shell-46c11c5c42f3";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0d1e39b865.json", "deck/c001-89acc00d6a.json", "deck/c002-081c462917.json", "deck/c003-7433b023ad.json", "deck/c004-f56e9857cf.json", "deck/c005-d092047a9c.json", "deck/c006-c210149b96.json", "deck/c007-eec104e71f.json", "deck/c008-334779b2ac.json", "deck/c009-66d8b0ef30.json", "deck/c010-c61acac5ae.json", "deck/c011-430fae807a.json", "deck/c012-326dff197f.json", "deck/c013-958978107d.json", "deck/c014-f1a1ed7f89.json", "deck/c015-c3e462d594.json", "deck/c016-55f38125af.json", "deck/c017-ff14ef1cb4.json", "deck/c018-1877168224.json", "deck/c019-bf98e6c42e.json", "deck/c020-2d075cb2d5.json", "deck/c021-2968832437.json", "deck/c022-21dbae3b6c.json", "deck/c023-42ec157edb.json", "deck/c024-731c03f87a.json", "deck/c025-7163baff5b.json", "deck/c026-cc875e24be.json", "deck/c027-946e0bf1bc.json", "deck/c028-a1d637b0d3.json", "deck/c029-07209a9fff.json", "deck/c030-0259358761.json", "deck/c031-22a507ff1e.json", "deck/c032-b33ec0cd74.json", "deck/c033-c208174f14.json", "deck/c034-b3bcd10f46.json", "deck/c035-c838ed3d6c.json", "deck/c036-8be37cd1c0.json", "deck/c037-55c7c71876.json", "deck/c038-9369974476.json", "deck/c039-f3efaa9b2a.json", "deck/c040-c7b84e1fa7.json", "deck/c041-f4bdda1ff6.json", "deck/c042-84e526d79c.json", "deck/c043-89bc8a45d2.json", "deck/c044-9e4b786707.json", "deck/c045-da0cec67be.json", "deck/c046-2039bdbafe.json", "deck/c047-73c122251e.json", "deck/c048-b2e070ceaf.json", "deck/c049-4fd4ece0a0.json", "deck/c050-402121292d.json", "deck/c051-c57111211d.json", "deck/c052-2b932bfcf0.json", "deck/c053-22a4feaa2a.json", "deck/c054-5ca5212b6f.json", "deck/c055-0d9a5f2fe0.json", "deck/c056-a9ae9d8c5c.json", "deck/c057-f9a2c3d93f.json", "deck/p000-c9368f852a.json", "deck/p001-515c467667.json", "deck/p002-895aba8497.json", "deck/p003-da40e79253.json", "deck/p004-04963d1e45.json", "deck/p005-b1520da5bd.json", "deck/p006-ba076f46f2.json", "deck/p007-0354e01d21.json", "deck/p008-095b63d9de.json", "deck/p009-c79520fe3b.json", "deck/p010-4b4119a956.json", "deck/p011-b3a40519ca.json", "deck/p012-9684e4447c.json", "deck/p013-61081d2fe5.json", "deck/p014-882af36450.json", "deck/p015-6dc93a96cd.json", "deck/p016-ad10ce99a8.json", "deck/p017-84de6bf4e8.json", "deck/p018-6134ddc4b5.json", "deck/p019-2fa56ee384.json", "deck/p020-4e7df9c1dc.json", "deck/p021-4750fe4791.json", "deck/p022-b804c26d7f.json", "deck/p023-b51859d792.json", "deck/p024-43afae576a.json", "deck/p025-d15887f949.json", "deck/p026-e394e7eb00.json", "deck/p027-4f9a0c9581.json", "deck/p028-d321ceb4bf.json", "deck/p029-4ff19681d4.json", "deck/p030-cbfeb395c8.json", "deck/p031-e1f6eae152.json"];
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
