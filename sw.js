// Crux Drills offline support (written by publish_site.py). Version: 4729e7d1b696
const SHELL = "crux-shell-4729e7d1b696";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-898945341b.json", "deck/c001-12da8ba33d.json", "deck/c002-991badad02.json", "deck/c003-31d83c331f.json", "deck/c004-265f63ccf3.json", "deck/c005-134a566c10.json", "deck/c006-3d0739bcbf.json", "deck/c007-e435a4a8af.json", "deck/c008-e391e14286.json", "deck/c009-b12401a8ce.json", "deck/c010-b97d8b051b.json", "deck/c011-9e16dcdd6f.json", "deck/c012-041fd239d7.json", "deck/c013-32d8365da6.json", "deck/c014-cbd53c2d84.json", "deck/c015-a918c75ac9.json", "deck/c016-b7454ccb0c.json", "deck/c017-b6bfee18e8.json", "deck/c018-0a82938d62.json", "deck/c019-06c449464c.json", "deck/c020-c9640dd36b.json", "deck/c021-584d13f6d7.json", "deck/c022-9c6d8af229.json", "deck/c023-961c1369e8.json", "deck/c024-4dd5c869d0.json", "deck/c025-713f68910c.json", "deck/c026-fcdc0abe87.json", "deck/c027-9b25c3989a.json", "deck/c028-6098b9d3a6.json", "deck/c029-420c4b2929.json", "deck/c030-3c2c588808.json", "deck/c031-7f2b722553.json", "deck/c032-19e5a0b047.json", "deck/c033-f0fc2c4f63.json", "deck/c034-029c886295.json", "deck/c035-4cd213c910.json", "deck/c036-1b4fa6d121.json", "deck/c037-c6b2dc7a37.json", "deck/c038-300ffb7073.json", "deck/c039-42b3a89871.json", "deck/c040-6ad22472da.json", "deck/c041-fea90c3b03.json", "deck/c042-5738da6c80.json", "deck/p000-7a151f70e2.json", "deck/p001-2abcde1156.json", "deck/p002-f2fe6f657e.json", "deck/p003-39c59cdf69.json", "deck/p004-716f6cd961.json", "deck/p005-47c6e94877.json", "deck/p006-3698b2d0d2.json", "deck/p007-a73e48551b.json", "deck/p008-00cd5132c6.json", "deck/p009-0394723a05.json", "deck/p010-dd0f519cd7.json", "deck/p011-1188c10680.json", "deck/p012-c095bcc324.json", "deck/p013-99af55d90a.json", "deck/p014-871c861670.json", "deck/p015-cee2ea661d.json", "deck/p016-a8606e0e81.json", "deck/p017-5ac24ca5bf.json", "deck/p018-db8d803f34.json"];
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
