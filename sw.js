// Crux Drills offline support (written by publish_site.py). Version: 0fa980209da0
const SHELL = "crux-shell-0fa980209da0";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-3755f8f24f.json", "deck/c001-c61b2b1ad0.json", "deck/c002-1ce70f1976.json", "deck/c003-9f219bed72.json", "deck/c004-7b2768a607.json", "deck/c005-26bd31e501.json", "deck/c006-2c14e3f9e2.json", "deck/c007-2015e356dd.json", "deck/c008-ba09edab42.json", "deck/c009-755ddc53dd.json", "deck/c010-4a740e3719.json", "deck/c011-ab6e1d58ad.json", "deck/c012-2b3019c436.json", "deck/c013-6dc340b421.json", "deck/c014-c45740c5c1.json", "deck/c015-60e80121a2.json", "deck/c016-0e3683512f.json", "deck/c017-c5dd01f82d.json", "deck/c018-274a0e489e.json", "deck/c019-f1385c96da.json", "deck/c020-66c78e5c4f.json", "deck/c021-6a46ce0e09.json", "deck/c022-61f4bef7a8.json", "deck/c023-0f95499147.json", "deck/c024-d9750e67ad.json", "deck/c025-31ddc5bc4a.json", "deck/c026-bb06f4d98e.json", "deck/c027-316cbe0763.json", "deck/c028-01a8d168aa.json", "deck/c029-049f42e536.json", "deck/c030-645b142d9f.json", "deck/c031-c272345e36.json", "deck/c032-c8326ece01.json", "deck/c033-b05e78c787.json", "deck/c034-f63df48357.json", "deck/c035-8ce73a9081.json", "deck/c036-f40dccbadd.json", "deck/c037-05384bccf0.json", "deck/c038-19f24b77cf.json", "deck/c039-332be7521d.json", "deck/c040-ec9302f10a.json", "deck/p000-e9ac7684d9.json", "deck/p001-e5a8a6abff.json", "deck/p002-ff00eb1f21.json", "deck/p003-7d23742e3a.json", "deck/p004-3bd02f03c7.json", "deck/p005-45803db2f0.json", "deck/p006-1cf49ad681.json", "deck/p007-999ecd73ff.json", "deck/p008-db0c17da3b.json", "deck/p009-7978bf2622.json", "deck/p010-543f5ea063.json", "deck/p011-d4d370ff96.json", "deck/p012-d89754017a.json", "deck/p013-166eed4588.json", "deck/p014-3b11c8114e.json", "deck/p015-4d7470373d.json", "deck/p016-c579b7372e.json"];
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
