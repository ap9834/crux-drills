// Crux Drills offline support (written by publish_site.py). Version: 0f480548dde3
const SHELL = "crux-shell-0f480548dde3";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-fbe93cacde.json", "deck/c001-4b5ced2438.json", "deck/c002-5c079c71ca.json", "deck/c003-12590bbf6f.json", "deck/c004-3a8db44178.json", "deck/c005-2503cb728d.json", "deck/c006-03323ea825.json", "deck/c007-c724482758.json", "deck/c008-f2b9e69d3d.json", "deck/c009-e46d8f6628.json", "deck/c010-7fae247f07.json", "deck/c011-df80f2492d.json", "deck/c012-6baea3fc07.json", "deck/c013-a3161d04a2.json", "deck/c014-778fee7f59.json", "deck/c015-fe61dc6366.json", "deck/c016-a9873ef500.json", "deck/c017-4fd37c6bd0.json", "deck/c018-620467f198.json", "deck/c019-8617dd9395.json", "deck/c020-8a7263d563.json", "deck/c021-bad2fed996.json", "deck/c022-b370e46434.json", "deck/c023-d429d9fe8d.json", "deck/c024-a5b8fed86c.json", "deck/c025-f676e702ac.json", "deck/c026-f3ff0eb8ee.json", "deck/c027-c67c466a01.json", "deck/c028-a6dd85d224.json", "deck/c029-21b1ddaea9.json", "deck/c030-71a2899b01.json", "deck/c031-b84ccc7d92.json", "deck/c032-77e4c77d43.json", "deck/c033-27e7732ba8.json", "deck/c034-af3c9335b2.json", "deck/c035-b804ee3f5c.json", "deck/c036-0c1907bc15.json", "deck/c037-bcdd4a8afa.json", "deck/c038-8a546e53da.json", "deck/c039-7f2a042c38.json", "deck/c040-f28c1b1f9c.json", "deck/c041-dc3f888a1c.json", "deck/c042-ac49c3f490.json", "deck/c043-216b61970f.json", "deck/c044-b1d50c3320.json", "deck/c045-6de3d55c90.json", "deck/c046-7943e44027.json", "deck/c047-8d9daf889e.json", "deck/c048-c251ae8e53.json", "deck/c049-84cb5b982e.json", "deck/c050-5eae837dbb.json", "deck/p000-e37ef5b7ab.json", "deck/p001-74c97ece1e.json", "deck/p002-2689fe17fc.json", "deck/p003-cf190a0215.json", "deck/p004-65c4421372.json", "deck/p005-c0a1700c5a.json", "deck/p006-6b92e738b1.json", "deck/p007-d953c4adf7.json", "deck/p008-ba5e2373c2.json", "deck/p009-62c0b8d3c7.json", "deck/p010-9ea1765184.json", "deck/p011-39bed770bc.json", "deck/p012-6216d5e5fe.json", "deck/p013-5f3a70e753.json", "deck/p014-55e31e1494.json", "deck/p015-269c129ce4.json", "deck/p016-4b61ab88d8.json", "deck/p017-83fc898d3c.json", "deck/p018-847d678b15.json", "deck/p019-c7d3fb69d9.json", "deck/p020-7a31ae378a.json", "deck/p021-91642c268d.json", "deck/p022-28ec6ed38f.json", "deck/p023-9e2aa6e38f.json", "deck/p024-799e16adda.json", "deck/p025-3dcf4ce8a5.json"];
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
