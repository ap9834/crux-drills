// Crux Drills offline support (written by publish_site.py). Version: 4da73f4293fc
const SHELL = "crux-shell-4da73f4293fc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2c1c3291ad.json", "deck/c001-416f5a9f17.json", "deck/c002-d94bc13e4b.json", "deck/c003-f80a263e2a.json", "deck/c004-352f9dde61.json", "deck/c005-ea27ea88e4.json", "deck/c006-170d396ff0.json", "deck/c007-3cf0965c3c.json", "deck/c008-b7ad8a659c.json", "deck/c009-cce35198f4.json", "deck/c010-22367d7c4a.json", "deck/c011-06abc969bf.json", "deck/c012-0b8e48037e.json", "deck/c013-2dbc317452.json", "deck/c014-e902c1e495.json", "deck/c015-c3b211e327.json", "deck/c016-21b7699a94.json", "deck/c017-b6aadb86ee.json", "deck/c018-27c0b7f6d9.json", "deck/c019-f246b7f202.json", "deck/c020-ab009a3a58.json", "deck/c021-40a7fff655.json", "deck/c022-c80456c501.json", "deck/c023-4579b910a3.json", "deck/c024-c2c28cc4a5.json", "deck/c025-46b440402d.json", "deck/c026-cd8b56a09b.json", "deck/c027-2376ed8966.json", "deck/c028-ca8383f311.json", "deck/c029-150c5efcc7.json", "deck/c030-fdc92efb2c.json", "deck/c031-5a6c093bf2.json", "deck/c032-76964948f5.json", "deck/c033-157db294bc.json", "deck/c034-1f1b172b2b.json", "deck/c035-5399f56651.json", "deck/c036-1bd3b35732.json", "deck/c037-cb8162c910.json", "deck/c038-44180d4c58.json", "deck/c039-f4cdce4117.json", "deck/c040-cb61018fdb.json", "deck/c041-696857b42e.json", "deck/c042-4d111efc15.json", "deck/c043-532dac567e.json", "deck/c044-9883426895.json", "deck/c045-75fb4f435a.json", "deck/c046-68c56a4007.json", "deck/c047-d43798d2a2.json", "deck/c048-d0a92a154c.json", "deck/c049-094c846e78.json", "deck/c050-15906d18e4.json", "deck/c051-f39df5ed52.json", "deck/p000-d3b7ef36a3.json", "deck/p001-8019ff7a57.json", "deck/p002-0423d957c3.json", "deck/p003-55607df6fc.json", "deck/p004-ce0b7c945d.json", "deck/p005-f0519234e0.json", "deck/p006-4cc62c382f.json", "deck/p007-52e0840a6d.json", "deck/p008-96025a1949.json", "deck/p009-62558fe059.json", "deck/p010-9cbab37f2a.json", "deck/p011-9951aef834.json", "deck/p012-622a524950.json", "deck/p013-909e4aef0f.json", "deck/p014-e11aa3a2b3.json", "deck/p015-6cefe22a58.json", "deck/p016-67cbcf973e.json", "deck/p017-bcaf026f82.json", "deck/p018-bc2560e5b3.json", "deck/p019-78f8cac4dd.json", "deck/p020-c403c90051.json", "deck/p021-cdae5fc5c4.json", "deck/p022-6bd36aa1cf.json", "deck/p023-3fdb323907.json", "deck/p024-490acfbd72.json", "deck/p025-3af0e2c79b.json", "deck/p026-c9d70380e8.json"];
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
