// Crux Drills offline support (written by publish_site.py). Version: c3c10fac2837
const SHELL = "crux-shell-c3c10fac2837";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9510cd13db.json", "deck/c001-b11b2b8e1e.json", "deck/c002-45c06bbafd.json", "deck/c003-52496408e5.json", "deck/c004-2210fc9d35.json", "deck/c005-156e5aa8e4.json", "deck/c006-848c6bbb67.json", "deck/c007-65071799be.json", "deck/c008-73eb4c6af9.json", "deck/c009-9280e900c4.json", "deck/c010-536fb75068.json", "deck/c011-d4bcd92ee8.json", "deck/c012-a6db0daabc.json", "deck/c013-cbec821054.json", "deck/c014-c8a29c70db.json", "deck/c015-d7d48a90cd.json", "deck/c016-877ba4e8b4.json", "deck/c017-85df408314.json", "deck/c018-edca900d80.json", "deck/c019-554da51097.json", "deck/c020-9b9bb4ba36.json", "deck/c021-0c4a967410.json", "deck/c022-660835ac63.json", "deck/c023-d62f26bef9.json", "deck/c024-3ed7fe1515.json", "deck/c025-3bdb2ce2de.json", "deck/c026-da8835207b.json", "deck/c027-c81dc92861.json", "deck/c028-22f361aa59.json", "deck/c029-a37c003ec0.json", "deck/c030-554a60d644.json", "deck/c031-15f3007316.json", "deck/c032-cbe9746075.json", "deck/c033-f2603046c5.json", "deck/c034-c5950803c9.json", "deck/c035-3463da822f.json", "deck/c036-fde1866a0f.json", "deck/c037-84ee0045cf.json", "deck/c038-1135dd373d.json", "deck/c039-c91faaef5b.json", "deck/c040-da3baff4bb.json", "deck/c041-1fe2ce4058.json", "deck/c042-464d9dff7b.json", "deck/c043-d231bc3af8.json", "deck/c044-a4d53bddaf.json", "deck/c045-1e62d4d26b.json", "deck/c046-2618f7586d.json", "deck/c047-c408ebd0c4.json", "deck/p000-ef69971175.json", "deck/p001-eecad553ab.json", "deck/p002-627960e985.json", "deck/p003-438ea16f3d.json", "deck/p004-1f0d58ecbd.json", "deck/p005-e184ccb4a4.json", "deck/p006-1841f68d96.json", "deck/p007-7ac2dcc6f0.json", "deck/p008-cf8e3601e6.json", "deck/p009-891fc854d5.json", "deck/p010-ff32c404b1.json", "deck/p011-76204de657.json", "deck/p012-20cb0b9939.json", "deck/p013-0385214c24.json", "deck/p014-1e22248d20.json", "deck/p015-a662910f57.json", "deck/p016-e144b3ea21.json", "deck/p017-d2bba31a69.json", "deck/p018-2220f56f96.json", "deck/p019-cc0af47b12.json", "deck/p020-eda62cf09a.json", "deck/p021-0e0931526e.json", "deck/p022-1e55d2753d.json", "deck/p023-b9379eaad2.json"];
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
