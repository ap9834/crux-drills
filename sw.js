// Crux Drills offline support (written by publish_site.py). Version: 23afd41ad331
const SHELL = "crux-shell-23afd41ad331";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a03dd1b2b9.json", "deck/c001-99d8472163.json", "deck/c002-1c7724460b.json", "deck/c003-a67a2176a0.json", "deck/c004-1a28a92846.json", "deck/c005-626b722d8b.json", "deck/c006-71904444b7.json", "deck/c007-6bb48133e5.json", "deck/c008-3a41dba2e0.json", "deck/c009-2f7640ecbb.json", "deck/c010-99d5921aec.json", "deck/c011-c01e2d0cf7.json", "deck/c012-a57eef82ce.json", "deck/c013-e59b7b65b1.json", "deck/c014-b90170b70d.json", "deck/c015-75aeb4cb07.json", "deck/c016-268f391aa0.json", "deck/c017-1de73aa440.json", "deck/c018-d10cbaa9dd.json", "deck/c019-c100786cfc.json", "deck/c020-27d2c1c8dd.json", "deck/c021-f701972a06.json", "deck/c022-220f434bf8.json", "deck/c023-d5558bf60a.json", "deck/c024-e8c98b55c4.json", "deck/c025-288d939665.json", "deck/c026-6dbcc41bc9.json", "deck/c027-dbc671bbaf.json", "deck/c028-6ea9caa5ca.json", "deck/c029-549b8d6bea.json", "deck/c030-35b06f3512.json", "deck/c031-7d278fdb4c.json", "deck/c032-d7c6c07f4c.json", "deck/c033-38160f97b7.json", "deck/c034-2fb9eeb26d.json", "deck/c035-81f97cafe6.json", "deck/c036-20d36dc362.json", "deck/c037-d45ab1e4b4.json", "deck/p000-f56310ad87.json", "deck/p001-9b90634013.json", "deck/p002-cfd2f138b5.json", "deck/p003-678b169559.json", "deck/p004-affb6abfb2.json", "deck/p005-f34e01a877.json", "deck/p006-6515aad1e9.json", "deck/p007-4e89620778.json", "deck/p008-a4662d945a.json", "deck/p009-82ecf59943.json", "deck/p010-7ba197003f.json", "deck/p011-6c76443409.json", "deck/p012-516b40798e.json", "deck/p013-acd3852a55.json"];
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
