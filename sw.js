// Crux Drills offline support (written by publish_site.py). Version: d4f54d10b101
const SHELL = "crux-shell-d4f54d10b101";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-bf5103103c.json", "deck/c001-26dbca5a1a.json", "deck/c002-fef6f5c98a.json", "deck/c003-faa20217cc.json", "deck/c004-d3b3d32cd3.json", "deck/c005-286fc67151.json", "deck/c006-958e3a90e1.json", "deck/c007-b69acd0df3.json", "deck/c008-2cf3d6b247.json", "deck/c009-ab0777d6c8.json", "deck/c010-5804d0a7f3.json", "deck/c011-4557dea870.json", "deck/c012-88a858a8ec.json", "deck/c013-a4b28a5dae.json", "deck/c014-9d78635ccc.json", "deck/c015-b4f4c5b7dd.json", "deck/c016-6edd35309c.json", "deck/c017-c0c8aaede0.json", "deck/c018-a4d92dc158.json", "deck/c019-ff8ac37885.json", "deck/c020-6b02932aeb.json", "deck/c021-c156e17881.json", "deck/c022-b6467ba769.json", "deck/c023-32fca78e77.json", "deck/c024-72bd55d69a.json", "deck/c025-fd41d559aa.json", "deck/c026-0408f32ece.json", "deck/c027-4d4c24cd17.json", "deck/c028-cd6ebac243.json", "deck/c029-18ff0ae964.json", "deck/c030-1f6bec7fb4.json", "deck/c031-c10c265952.json", "deck/c032-e3508ceece.json", "deck/c033-e2b1138e34.json", "deck/c034-cd42c519c2.json", "deck/c035-ebc546315a.json", "deck/c036-64b01cc553.json", "deck/c037-63f8c4c059.json", "deck/c038-61dc04c8af.json", "deck/c039-2c84fdbcf9.json", "deck/c040-671223a630.json", "deck/c041-6fe1ffd899.json", "deck/c042-8e4b1df814.json", "deck/c043-27806a430f.json", "deck/c044-6d813f9d6a.json", "deck/c045-51a37a7b6e.json", "deck/c046-8683a0fd1f.json", "deck/p000-082bd0cc26.json", "deck/p001-82661e1264.json", "deck/p002-d5273ec2b7.json", "deck/p003-25b98c45ee.json", "deck/p004-adb3e37158.json", "deck/p005-c8f012b19c.json", "deck/p006-3a771fb984.json", "deck/p007-964dbe198a.json", "deck/p008-7fd73bbae6.json", "deck/p009-346e641af7.json", "deck/p010-f333784c6e.json", "deck/p011-2f2d5a62b0.json", "deck/p012-1ae1a4385e.json", "deck/p013-8eda223425.json", "deck/p014-012d6ebe37.json", "deck/p015-d53506110b.json", "deck/p016-c458771979.json", "deck/p017-a09c354a60.json", "deck/p018-142e7108c8.json", "deck/p019-677684efeb.json", "deck/p020-a59c608d3e.json", "deck/p021-850e098b6e.json", "deck/p022-5d62e1ee84.json"];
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
