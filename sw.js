// Crux Drills offline support (written by publish_site.py). Version: 6fbecf8a0d3b
const SHELL = "crux-shell-6fbecf8a0d3b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-eed47ded19.json", "deck/c001-10b8e71975.json", "deck/c002-fc26fe5b96.json", "deck/c003-2292b26675.json", "deck/c004-373a4ff026.json", "deck/c005-60b4f9315e.json", "deck/c006-57c98c88ab.json", "deck/c007-841cb3da67.json", "deck/c008-73b9e9bb34.json", "deck/c009-4f35cc3be8.json", "deck/c010-be74a2501a.json", "deck/c011-d56bec044f.json", "deck/c012-c2d6b0956a.json", "deck/c013-522b321bde.json", "deck/c014-92ba1045fb.json", "deck/c015-5bc6d9897d.json", "deck/c016-96201ed2a5.json", "deck/c017-2aaf4a34bd.json", "deck/c018-aa3f5b0d43.json", "deck/c019-76beb1a33b.json", "deck/c020-4739292c25.json", "deck/c021-79d7176f7b.json", "deck/c022-1a3dcf7001.json", "deck/c023-08d0b793a3.json", "deck/c024-0f13279f5d.json", "deck/c025-8288b54fee.json", "deck/c026-e840fa6bc6.json", "deck/c027-14435fbfe1.json", "deck/c028-a59630171b.json", "deck/c029-173463470f.json", "deck/c030-316013a208.json", "deck/c031-385b543074.json", "deck/c032-7dc0883c09.json", "deck/c033-b4614f0052.json", "deck/c034-ed55a604c2.json", "deck/c035-83d24a9cfc.json", "deck/c036-f9a24b5d69.json", "deck/p000-dedebde25d.json", "deck/p001-13c1a91a55.json", "deck/p002-a4423c4377.json", "deck/p003-2518aa041c.json", "deck/p004-a2eeeb1e82.json", "deck/p005-7d801625fc.json", "deck/p006-a61849f393.json", "deck/p007-8e0508e7d2.json", "deck/p008-4b48953fee.json", "deck/p009-481ba547e9.json", "deck/p010-8b073de938.json", "deck/p011-b2dfcb5d68.json", "deck/p012-f92f262f51.json", "deck/p013-4049ec6e0d.json"];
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
