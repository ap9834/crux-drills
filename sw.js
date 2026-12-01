// Crux Drills offline support (written by publish_site.py). Version: 4defe24bb93f
const SHELL = "crux-shell-4defe24bb93f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-37b2eebb6c.json", "deck/c001-7b704d1ffa.json", "deck/c002-4c743cbf0e.json", "deck/c003-6bdec7ab17.json", "deck/c004-d970077888.json", "deck/c005-16235e7d4b.json", "deck/c006-212be8854f.json", "deck/c007-7191f084c7.json", "deck/c008-cd82faa3f3.json", "deck/c009-cf46534c63.json", "deck/c010-81513584cd.json", "deck/c011-d02732661d.json", "deck/c012-205eb50fdc.json", "deck/c013-82050ebb4c.json", "deck/c014-9dad05935a.json", "deck/c015-7885997614.json", "deck/c016-09a02593ab.json", "deck/c017-27e1c62c27.json", "deck/c018-79b4a535cd.json", "deck/c019-c46f12fb84.json", "deck/c020-b9d9338df1.json", "deck/c021-6eb5c24e85.json", "deck/c022-b6d6cd9d05.json", "deck/c023-fa17009242.json", "deck/c024-ffdeac4505.json", "deck/c025-93725144e1.json", "deck/c026-13a4501a30.json", "deck/c027-44cb875063.json", "deck/c028-54b1fa12c6.json", "deck/c029-e560ededa1.json", "deck/c030-31d22ee3a0.json", "deck/c031-a717185471.json", "deck/c032-363e52fe83.json", "deck/c033-9001cc49e4.json", "deck/c034-15a71fa4ff.json", "deck/c035-c754b9b909.json", "deck/c036-74ba81bb0c.json", "deck/c037-ed9058d189.json", "deck/c038-bb6524953c.json", "deck/c039-ab3d7d1dcc.json", "deck/p000-2e2ca7b0d0.json", "deck/p001-ec79d950f2.json", "deck/p002-cbbd0e6db8.json", "deck/p003-7c1e0aeeba.json", "deck/p004-dbfc7c3ba9.json", "deck/p005-9c5c19f173.json", "deck/p006-d00b067fa7.json", "deck/p007-d9cbfe3bc7.json", "deck/p008-97ab808394.json", "deck/p009-94e295cbaf.json", "deck/p010-4b1a55e39c.json", "deck/p011-020b6d9319.json", "deck/p012-fe451845fd.json", "deck/p013-bbcd029658.json", "deck/p014-8666750356.json", "deck/p015-5a46ab0380.json"];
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
