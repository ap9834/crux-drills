// Crux Drills offline support (written by publish_site.py). Version: 1321225d9169
const SHELL = "crux-shell-1321225d9169";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6943427724.json", "deck/c001-732dbfed1b.json", "deck/c002-34a5497b9b.json", "deck/c003-0d190e80c8.json", "deck/c004-0462e2544c.json", "deck/c005-0b4e8693a0.json", "deck/c006-85494a3749.json", "deck/c007-c6f3738ae1.json", "deck/c008-cf42b49350.json", "deck/c009-c1a0eef6b7.json", "deck/c010-a5b68a2190.json", "deck/c011-2f2c2abe55.json", "deck/c012-27d5388c83.json", "deck/c013-7790ba6252.json", "deck/c014-4852c2becb.json", "deck/c015-cf08e17e25.json", "deck/c016-00b3815822.json", "deck/c017-f84d6b5c20.json", "deck/c018-0f227bd863.json", "deck/c019-7ba4f58acc.json", "deck/c020-9ee2399f0b.json", "deck/c021-906928805f.json", "deck/c022-329e37afa0.json", "deck/c023-1cc1cdc768.json", "deck/c024-c3f99fea3a.json", "deck/c025-b6a2b13195.json", "deck/c026-51b507179f.json", "deck/c027-8e5e7eaa9a.json", "deck/c028-6b10a2b955.json", "deck/c029-a38c6dd66a.json", "deck/c030-f0ec47021d.json", "deck/c031-413f99dad5.json", "deck/c032-f2615fd988.json", "deck/c033-9b6782a978.json", "deck/c034-dcf881beb4.json", "deck/c035-259d479e87.json", "deck/c036-87b3b67de4.json", "deck/c037-da1e3c7d97.json", "deck/c038-a6d3c00c8f.json", "deck/c039-bec0261e07.json", "deck/c040-efcce78a54.json", "deck/c041-c0f30f65ee.json", "deck/c042-9710a0d303.json", "deck/c043-bcb56a28e7.json", "deck/c044-5833f4bb39.json", "deck/c045-2ce69c93dc.json", "deck/c046-6eca41faa3.json", "deck/c047-795d09e729.json", "deck/c048-823d24701b.json", "deck/c049-808ed135f3.json", "deck/c050-83d4362454.json", "deck/p000-02a072e0c3.json", "deck/p001-76f887bcaa.json", "deck/p002-4e0810f7bf.json", "deck/p003-6e96842ba2.json", "deck/p004-65c4421372.json", "deck/p005-c0a1700c5a.json", "deck/p006-282e502d2f.json", "deck/p007-b709c703fc.json", "deck/p008-b273b05e21.json", "deck/p009-de1517ebea.json", "deck/p010-b449dd83e6.json", "deck/p011-1041a2f12c.json", "deck/p012-b6aaa74b5a.json", "deck/p013-87bcf30a5c.json", "deck/p014-6e1b0c6bda.json", "deck/p015-eab130ecf0.json", "deck/p016-c962ae0b79.json", "deck/p017-6db6b004d6.json", "deck/p018-e130f10fe8.json", "deck/p019-cc3545f628.json", "deck/p020-058064503a.json", "deck/p021-7acb3fc391.json", "deck/p022-d60763bfe9.json", "deck/p023-103767f0ea.json", "deck/p024-3968d750a4.json", "deck/p025-bb4fefa31f.json"];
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
