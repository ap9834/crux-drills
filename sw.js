// Crux Drills offline support (written by publish_site.py). Version: f676de7f2023
const SHELL = "crux-shell-f676de7f2023";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-3072ab5f10.json", "deck/c001-9c3a68e396.json", "deck/c002-f83a3f67d3.json", "deck/c003-97e4c16526.json", "deck/c004-0ff07bea6f.json", "deck/c005-21b27ad299.json", "deck/c006-c60c02830f.json", "deck/c007-d2a896926f.json", "deck/c008-e36060ccbf.json", "deck/c009-f3230b429e.json", "deck/c010-a6f84851cf.json", "deck/c011-e5e735d569.json", "deck/c012-bfea985f19.json", "deck/c013-667506aa8c.json", "deck/c014-71a30a9e41.json", "deck/c015-8d9ad3b9a4.json", "deck/c016-3ed13de28c.json", "deck/c017-db4bf98658.json", "deck/c018-62ddd6d955.json", "deck/c019-b1df31a570.json", "deck/c020-50deed3397.json", "deck/c021-a552db5ae8.json", "deck/c022-6da8693097.json", "deck/c023-17c765098f.json", "deck/c024-3ff6e524b2.json", "deck/c025-c163ea25c2.json", "deck/c026-f16beb259e.json", "deck/c027-1a017bd6aa.json", "deck/c028-c14d474f8d.json", "deck/c029-f66fd86c05.json", "deck/c030-a68e115411.json", "deck/c031-31aef1e9ed.json", "deck/c032-a2ef677095.json", "deck/c033-18872ac13c.json", "deck/c034-1d31979620.json", "deck/c035-c0856e512e.json", "deck/c036-ed24d13803.json", "deck/c037-ecf9a1a257.json", "deck/c038-2f69d9dfa0.json", "deck/c039-65f7dcee8f.json", "deck/c040-b86a69bf68.json", "deck/p000-587db81e83.json", "deck/p001-510db54a08.json", "deck/p002-b8ecbffa60.json", "deck/p003-ed920c56d7.json", "deck/p004-d05ce484b1.json", "deck/p005-723cdcbfdb.json", "deck/p006-4bde83833e.json", "deck/p007-999ecd73ff.json", "deck/p008-37f93ff382.json", "deck/p009-b26e42d3b3.json", "deck/p010-e915a57d2e.json", "deck/p011-28ccb6c96e.json", "deck/p012-421d0158ef.json", "deck/p013-fb153c9dab.json", "deck/p014-148cc68b9a.json", "deck/p015-06ea566f9b.json", "deck/p016-f4a11d1760.json"];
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
