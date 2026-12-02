// Crux Drills offline support (written by publish_site.py). Version: 95bd8253bf30
const SHELL = "crux-shell-95bd8253bf30";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e9d1177e59.json", "deck/c001-8a3da334d2.json", "deck/c002-99582dcedf.json", "deck/c003-76187d9318.json", "deck/c004-6a048d9808.json", "deck/c005-6c1f2e2c61.json", "deck/c006-e0edb08e2a.json", "deck/c007-363fd4e2ae.json", "deck/c008-2afc5ad05e.json", "deck/c009-3b1b9e1325.json", "deck/c010-3119f75027.json", "deck/c011-6fe33008b5.json", "deck/c012-84f61c59e0.json", "deck/c013-59c1c2d5eb.json", "deck/c014-0df9062f36.json", "deck/c015-f629f922ed.json", "deck/c016-47c1ba39fb.json", "deck/c017-00af185566.json", "deck/c018-698248f577.json", "deck/c019-ab94438269.json", "deck/c020-c6cb7ddf9b.json", "deck/c021-4840ddd010.json", "deck/c022-dab022a345.json", "deck/c023-c5030ad221.json", "deck/c024-58f75a48f0.json", "deck/c025-ebb820b8c6.json", "deck/c026-572593bc1a.json", "deck/c027-5138ef7098.json", "deck/c028-86e70b27a2.json", "deck/c029-1cfba37775.json", "deck/c030-c11ab07596.json", "deck/c031-c574b75087.json", "deck/c032-37d49cbddf.json", "deck/c033-dd3caf656e.json", "deck/c034-4442d04173.json", "deck/c035-2e8b861bdb.json", "deck/c036-dcc086c24f.json", "deck/c037-b9b61fc077.json", "deck/c038-e7c2c371d5.json", "deck/c039-2a1b29ac76.json", "deck/c040-9fdd283056.json", "deck/c041-46bb242b82.json", "deck/c042-40579c3e28.json", "deck/c043-e2ace62849.json", "deck/c044-c00698f3eb.json", "deck/p000-5a92e2e769.json", "deck/p001-21387f5a07.json", "deck/p002-1ead3e5f21.json", "deck/p003-49954bde15.json", "deck/p004-c9f5ec2587.json", "deck/p005-81dca32901.json", "deck/p006-0379e5e587.json", "deck/p007-7ffd8f7ddd.json", "deck/p008-c3ba5e6599.json", "deck/p009-b0e1586a80.json", "deck/p010-9ae5d1eab1.json", "deck/p011-0e62c1ac48.json", "deck/p012-a9086855bd.json", "deck/p013-155bdac076.json", "deck/p014-642fcf64d9.json", "deck/p015-638b99b9fb.json", "deck/p016-6885f1cddc.json", "deck/p017-b853e36551.json", "deck/p018-9d15f1430d.json", "deck/p019-e6e17aea87.json", "deck/p020-e40926c617.json"];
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
