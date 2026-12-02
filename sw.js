// Crux Drills offline support (written by publish_site.py). Version: 5c2892e08dd6
const SHELL = "crux-shell-5c2892e08dd6";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c7ab435312.json", "deck/c001-f43eb40f1f.json", "deck/c002-58d8769486.json", "deck/c003-6fa94a595a.json", "deck/c004-87bd2af9b9.json", "deck/c005-90ba1aa781.json", "deck/c006-e5d844786c.json", "deck/c007-eab3592324.json", "deck/c008-7779eb0aa4.json", "deck/c009-274a7faf2b.json", "deck/c010-96164b9225.json", "deck/c011-04bd1ca9bb.json", "deck/c012-da215f0e9f.json", "deck/c013-b73545c9f3.json", "deck/c014-e1d6ce0901.json", "deck/c015-86a3020d9f.json", "deck/c016-361cc9ca46.json", "deck/c017-13dc934c04.json", "deck/c018-7e1f447143.json", "deck/c019-3dfd92255d.json", "deck/c020-6b77eb7622.json", "deck/c021-21befdaa25.json", "deck/c022-0d33c98691.json", "deck/c023-8cfe9b4e4d.json", "deck/c024-b0b8841211.json", "deck/c025-b57bb36fd7.json", "deck/c026-19ee141207.json", "deck/c027-0995bb7a0a.json", "deck/c028-b4072ef1c9.json", "deck/c029-907e16be9a.json", "deck/c030-25ebf13424.json", "deck/c031-a4381df773.json", "deck/c032-0108d617fd.json", "deck/c033-2539635f95.json", "deck/c034-6850d3b078.json", "deck/c035-babdff1954.json", "deck/c036-0a5a115a81.json", "deck/c037-23ecec52d5.json", "deck/c038-f5e70d5f63.json", "deck/c039-a961c24070.json", "deck/c040-673038ea54.json", "deck/p000-94666cc61c.json", "deck/p001-d1b597bb00.json", "deck/p002-c219526ade.json", "deck/p003-ccb073dae2.json", "deck/p004-8dacf711f3.json", "deck/p005-71e9edf82a.json", "deck/p006-ea26b60476.json", "deck/p007-5f680eafc0.json", "deck/p008-aa0e2e3919.json", "deck/p009-a0ae1e4278.json", "deck/p010-95a13445d4.json", "deck/p011-6fd6a60b2a.json", "deck/p012-ab2ce11dde.json", "deck/p013-500c5b0999.json", "deck/p014-ba1e10560d.json", "deck/p015-a344613878.json", "deck/p016-2d9ab5be08.json", "deck/p017-19b6f7517b.json"];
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
