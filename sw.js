// Crux Drills offline support (written by publish_site.py). Version: 3ac92e9e1624
const SHELL = "crux-shell-3ac92e9e1624";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c4b42b9ea1.json", "deck/c001-bfd37bd3ae.json", "deck/c002-b507f88d70.json", "deck/c003-11d9935bf9.json", "deck/c004-046af2fb2a.json", "deck/c005-ecbab55358.json", "deck/c006-b0b7ac3908.json", "deck/c007-7bc92b2064.json", "deck/c008-a7e707c48d.json", "deck/c009-b8b624be6f.json", "deck/c010-41f17e0c87.json", "deck/c011-aa3d7b5d68.json", "deck/c012-6e2e94c867.json", "deck/c013-b2cf4557dd.json", "deck/c014-cd30f5e776.json", "deck/c015-91887361cb.json", "deck/c016-5f65cceccc.json", "deck/c017-6a9efbeeb8.json", "deck/c018-cf668db19c.json", "deck/c019-69582497a3.json", "deck/c020-204c2b9416.json", "deck/c021-354a8ea39c.json", "deck/c022-34f1e88bf3.json", "deck/c023-0b42893e15.json", "deck/c024-d2241fd0df.json", "deck/c025-9adf0f993c.json", "deck/c026-008ad452d5.json", "deck/c027-e64a9080c5.json", "deck/c028-b1991870cc.json", "deck/c029-8ca0691393.json", "deck/c030-5d3173ffc1.json", "deck/c031-3cf6b848c5.json", "deck/c032-f45cfe59b7.json", "deck/c033-ef08ccf2ee.json", "deck/c034-2551abed3b.json", "deck/c035-3f7fa78510.json", "deck/c036-f6864666d3.json", "deck/c037-009f709d1d.json", "deck/c038-f180a56cec.json", "deck/c039-79d9e9f505.json", "deck/c040-ca5bd6a4fc.json", "deck/c041-39e234994f.json", "deck/c042-b02656a0e3.json", "deck/c043-d489d4033d.json", "deck/c044-4933b851aa.json", "deck/c045-d814203697.json", "deck/c046-e1b2db033f.json", "deck/p000-80021e7b70.json", "deck/p001-d604c5b1d4.json", "deck/p002-97402129d0.json", "deck/p003-eeb5cb5949.json", "deck/p004-adb3e37158.json", "deck/p005-9f0da60131.json", "deck/p006-b2f598a179.json", "deck/p007-adaa8bffa4.json", "deck/p008-7fd73bbae6.json", "deck/p009-d56fb3b399.json", "deck/p010-0a18c1a8e9.json", "deck/p011-b8f5aaa42d.json", "deck/p012-c4d8772436.json", "deck/p013-3fac30aeeb.json", "deck/p014-c16c527815.json", "deck/p015-781e64b73e.json", "deck/p016-431b72b7fb.json", "deck/p017-0e134b5f3b.json", "deck/p018-4506a0928a.json", "deck/p019-9915aa1e98.json", "deck/p020-3bfd7f6290.json", "deck/p021-850e098b6e.json", "deck/p022-603b0d566f.json"];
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
