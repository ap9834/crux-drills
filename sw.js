// Crux Drills offline support (written by publish_site.py). Version: a1bf219454e1
const SHELL = "crux-shell-a1bf219454e1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-1e95fecd03.json", "deck/c001-9f05576291.json", "deck/c002-ec2b1f3332.json", "deck/c003-24dc68dd95.json", "deck/c004-aaae44f769.json", "deck/c005-26c83f6ef5.json", "deck/c006-99c58ee590.json", "deck/c007-8935a2009b.json", "deck/c008-f5cfbfd35c.json", "deck/c009-faad110794.json", "deck/c010-98cf17d3ae.json", "deck/c011-60f3a7fd5b.json", "deck/c012-64fc351730.json", "deck/c013-286f6c16ab.json", "deck/c014-95fdc380ba.json", "deck/c015-99b93fb3a8.json", "deck/c016-58319956ec.json", "deck/c017-1a2714cb95.json", "deck/c018-86a0be8993.json", "deck/c019-088d74b251.json", "deck/c020-ca28495457.json", "deck/c021-7e6e82ec94.json", "deck/c022-5f638a5fb9.json", "deck/c023-326e4d9130.json", "deck/c024-4cdf46409d.json", "deck/c025-03e5c03fc2.json", "deck/c026-f492beefe8.json", "deck/c027-c989fba59d.json", "deck/c028-d001dd0ccf.json", "deck/c029-1de8491bdd.json", "deck/c030-ab4d4f9b0d.json", "deck/c031-51f847586d.json", "deck/c032-d3d8a0377b.json", "deck/c033-337409b188.json", "deck/c034-7f9879ab62.json", "deck/c035-daf46120ff.json", "deck/c036-c384541690.json", "deck/c037-660a30bbe6.json", "deck/c038-b25f944641.json", "deck/c039-ddae5cfd9c.json", "deck/c040-1964fa9d01.json", "deck/c041-0231970587.json", "deck/c042-ae4dd2e177.json", "deck/c043-17b1eefe16.json", "deck/c044-f7ffaa2135.json", "deck/c045-3b017bc755.json", "deck/c046-22f20600c3.json", "deck/c047-afe31c0f0e.json", "deck/c048-1721749f2f.json", "deck/p000-4cb297db0e.json", "deck/p001-e246259a55.json", "deck/p002-858bfc8958.json", "deck/p003-c694b2f6a7.json", "deck/p004-9c1244c86f.json", "deck/p005-87d2115078.json", "deck/p006-55c0fc716a.json", "deck/p007-24cc9cc5ce.json", "deck/p008-cb2aed2fb3.json", "deck/p009-e716fb6d6d.json", "deck/p010-57b6b99820.json", "deck/p011-3c9cd25fe7.json", "deck/p012-1035262394.json", "deck/p013-d8577e9366.json", "deck/p014-c304c6106e.json", "deck/p015-6c95d3b79b.json", "deck/p016-2aaa63edb0.json", "deck/p017-d768cf4be7.json", "deck/p018-55eefadb2c.json", "deck/p019-1965ea4b23.json", "deck/p020-486da65220.json", "deck/p021-09c34f2115.json", "deck/p022-10dacde1a2.json", "deck/p023-35ecf9cec2.json"];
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
