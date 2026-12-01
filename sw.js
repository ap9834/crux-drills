// Crux Drills offline support (written by publish_site.py). Version: b58259de2c29
const SHELL = "crux-shell-b58259de2c29";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7fcba9920b.json", "deck/c001-25500d00c9.json", "deck/c002-b54808d0e0.json", "deck/c003-075845309c.json", "deck/c004-1fd1c22b40.json", "deck/c005-073cf44b35.json", "deck/c006-60c9738788.json", "deck/c007-1a2609693f.json", "deck/c008-526731b22f.json", "deck/c009-17ac0fa9bb.json", "deck/c010-c7ad5e6114.json", "deck/c011-6bbec822bd.json", "deck/c012-036c98a948.json", "deck/c013-c119db3f07.json", "deck/c014-46dc4658f9.json", "deck/c015-55f9bc918d.json", "deck/c016-e8bc873119.json", "deck/c017-82b56e6ed2.json", "deck/c018-aade9a3460.json", "deck/c019-84a20c01a1.json", "deck/c020-f337a82198.json", "deck/c021-f960e7f90b.json", "deck/c022-a9da21034b.json", "deck/c023-5d5219af8f.json", "deck/c024-87d6e4f203.json", "deck/c025-1fa5cb4ac2.json", "deck/c026-176163fd69.json", "deck/c027-d7fac47a9d.json", "deck/c028-dd12f4ca45.json", "deck/c029-b6d55c5f96.json", "deck/c030-c60c6b5e9e.json", "deck/c031-885881faa2.json", "deck/c032-e6bf7b1436.json", "deck/c033-fa4b91c11d.json", "deck/c034-9f19dbd2a8.json", "deck/c035-5c04e231ed.json", "deck/c036-5ff46e756b.json", "deck/p000-d7f934f3c1.json", "deck/p001-0912fc5a26.json", "deck/p002-1ad8e56561.json", "deck/p003-a890f1d11a.json", "deck/p004-adf4ab3d75.json", "deck/p005-0ddf30a7c4.json", "deck/p006-40b1714971.json", "deck/p007-14e00c9f51.json", "deck/p008-086726df0e.json", "deck/p009-1869fcd82b.json", "deck/p010-a07418f0f9.json", "deck/p011-88479f82ca.json", "deck/p012-83c02c375f.json", "deck/p013-bba262cc0f.json"];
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
