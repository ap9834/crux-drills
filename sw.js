// Crux Drills offline support (written by publish_site.py). Version: e8623ebd13ae
const SHELL = "crux-shell-e8623ebd13ae";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e2b75e9e55.json", "deck/c001-984da1e514.json", "deck/c002-fecc013734.json", "deck/c003-30e3d2ef25.json", "deck/c004-ec96bf2805.json", "deck/c005-1884d85cd2.json", "deck/c006-0798ac89a4.json", "deck/c007-4f734ba1d3.json", "deck/c008-b6d2d799a0.json", "deck/c009-ca35ab881f.json", "deck/c010-3c9e111dc6.json", "deck/c011-08ef901b5e.json", "deck/c012-354cda7ad2.json", "deck/c013-36b717ef43.json", "deck/c014-0af25cbec8.json", "deck/c015-35404ccef6.json", "deck/c016-c9a26d57fa.json", "deck/c017-a2649720ff.json", "deck/c018-52e18b81df.json", "deck/c019-2519b0f79a.json", "deck/c020-105b6dcfb4.json", "deck/c021-52d4a9142c.json", "deck/c022-1a323a7ce5.json", "deck/c023-01c8b4a1b4.json", "deck/c024-da4178e3ae.json", "deck/c025-31172aa3b4.json", "deck/c026-ffe9da96b0.json", "deck/c027-a73f7be2be.json", "deck/c028-4666485cd7.json", "deck/c029-c93311db35.json", "deck/c030-764a257a56.json", "deck/c031-73031dc9d2.json", "deck/c032-4a78e0881f.json", "deck/c033-8b52087ac5.json", "deck/c034-68228ad83a.json", "deck/c035-d05c09e754.json", "deck/c036-612c656515.json", "deck/c037-a9344c8c6b.json", "deck/c038-8087fdbc2e.json", "deck/c039-cf9f768418.json", "deck/c040-2a1df0d6c1.json", "deck/c041-03db7fd113.json", "deck/c042-cb62ceeb89.json", "deck/c043-edc3be53b5.json", "deck/c044-a9b0f310ab.json", "deck/c045-44ceb41d92.json", "deck/c046-f5f50acf3f.json", "deck/c047-9e2875e16a.json", "deck/c048-3ff8406ea1.json", "deck/c049-646f3db6c0.json", "deck/c050-7628587066.json", "deck/c051-96f0cb325e.json", "deck/c052-262986fe95.json", "deck/p000-e266e776ad.json", "deck/p001-62810b4126.json", "deck/p002-19a6683cda.json", "deck/p003-fe4b06a58b.json", "deck/p004-fe6f2bcea0.json", "deck/p005-a3431875fe.json", "deck/p006-7152e5c191.json", "deck/p007-7ee21d50fb.json", "deck/p008-bdb584db45.json", "deck/p009-2eab2df354.json", "deck/p010-bc4298d7f1.json", "deck/p011-d742a09b4d.json", "deck/p012-305e62129b.json", "deck/p013-5de917e3be.json", "deck/p014-bae748d5a9.json", "deck/p015-6676902e75.json", "deck/p016-29608a384c.json", "deck/p017-4a36d1b4f2.json", "deck/p018-98dee2e5b8.json", "deck/p019-9251617fdb.json", "deck/p020-79eeace95e.json", "deck/p021-b8384c11f5.json", "deck/p022-961b240cd8.json", "deck/p023-0a47129ee7.json", "deck/p024-374a2ec6c2.json", "deck/p025-7482f2e001.json", "deck/p026-3557beaf0b.json", "deck/p027-e64d597ca5.json"];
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
