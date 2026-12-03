// Crux Drills offline support (written by publish_site.py). Version: b74da46d2e6e
const SHELL = "crux-shell-b74da46d2e6e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f19ef27157.json", "deck/c001-d857c4ef24.json", "deck/c002-e6120009f5.json", "deck/c003-427bb83c78.json", "deck/c004-35bdb50a3a.json", "deck/c005-699de07c36.json", "deck/c006-802f57f54e.json", "deck/c007-64242263d1.json", "deck/c008-989220beaf.json", "deck/c009-650d3ad76e.json", "deck/c010-ac819e0f3f.json", "deck/c011-ae5e765222.json", "deck/c012-a9fa2adb45.json", "deck/c013-e5e9de9d0f.json", "deck/c014-e5a4b4672a.json", "deck/c015-3fe998ec83.json", "deck/c016-041deb3909.json", "deck/c017-e515a71b2a.json", "deck/c018-0bd7a32a24.json", "deck/c019-c311e58659.json", "deck/c020-10385f6864.json", "deck/c021-20bee0efc6.json", "deck/c022-fd17d847f2.json", "deck/c023-91c5a415dd.json", "deck/c024-09301ef1e2.json", "deck/c025-57a7a277d5.json", "deck/c026-d85c181b23.json", "deck/c027-7495a2aa5f.json", "deck/c028-68c98d669d.json", "deck/c029-e9a345a089.json", "deck/c030-e178a7beac.json", "deck/c031-c4597d508e.json", "deck/c032-34ae730c22.json", "deck/c033-3f33faeffa.json", "deck/c034-4a4da508dd.json", "deck/c035-618d9006b3.json", "deck/c036-f2b693ce56.json", "deck/c037-b9245d9cb9.json", "deck/c038-508575fb11.json", "deck/c039-afde350a29.json", "deck/c040-e2529dd8d8.json", "deck/c041-2a4e8bd8e0.json", "deck/c042-8471f77ba5.json", "deck/c043-b36a6c30be.json", "deck/c044-b5edc9b2b6.json", "deck/c045-f2dc944dd0.json", "deck/c046-a07ff09c17.json", "deck/c047-60e69d2458.json", "deck/c048-464a2e83e0.json", "deck/p000-4cb297db0e.json", "deck/p001-8098b8afab.json", "deck/p002-28f55e29dd.json", "deck/p003-49b0d056e1.json", "deck/p004-ce1b6b4f22.json", "deck/p005-93aa5c9110.json", "deck/p006-d45032e97c.json", "deck/p007-24cc9cc5ce.json", "deck/p008-b95200dea8.json", "deck/p009-69cb3efc8b.json", "deck/p010-57b6b99820.json", "deck/p011-68a9a472ce.json", "deck/p012-31e230c8ab.json", "deck/p013-f43a7b5450.json", "deck/p014-c6a112a20a.json", "deck/p015-71031b8e62.json", "deck/p016-7a446cf99d.json", "deck/p017-a621f1dd1c.json", "deck/p018-a8bb407603.json", "deck/p019-045ee7ac34.json", "deck/p020-4aea8b3738.json", "deck/p021-7f05fbfa38.json", "deck/p022-c7d6efe134.json", "deck/p023-ebf991474b.json", "deck/p024-6c19ed2d51.json"];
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
