// Crux Drills offline support (written by publish_site.py). Version: edfe8cc522ad
const SHELL = "crux-shell-edfe8cc522ad";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-eac48294e3.json", "deck/c001-7862ecc5db.json", "deck/c002-abe4168aac.json", "deck/c003-92a8b4a170.json", "deck/c004-e40e505330.json", "deck/c005-3a692ff6a2.json", "deck/c006-225ed53d07.json", "deck/c007-f8ddfe0e33.json", "deck/c008-9e9a886a58.json", "deck/c009-04374fdc28.json", "deck/c010-d71a273afb.json", "deck/c011-91a721cae3.json", "deck/c012-cd905716e8.json", "deck/c013-183068bded.json", "deck/c014-78578227e0.json", "deck/c015-fe6cd0e214.json", "deck/c016-540ff91d6f.json", "deck/c017-e60413768d.json", "deck/c018-cbe493a3ba.json", "deck/c019-7dbe9e2d43.json", "deck/c020-cfbf7a1fea.json", "deck/c021-d95d4759df.json", "deck/c022-a4dceee896.json", "deck/c023-cb19f2e57e.json", "deck/c024-37894bb535.json", "deck/c025-396c7b6d2d.json", "deck/c026-6a20542673.json", "deck/c027-4627df81cc.json", "deck/c028-95c27698ea.json", "deck/c029-78908878fd.json", "deck/c030-2a76aea1cc.json", "deck/c031-6e60f14f65.json", "deck/c032-d473c2e6da.json", "deck/c033-42b2dbfef6.json", "deck/c034-a372cb700f.json", "deck/c035-c683d19c15.json", "deck/c036-d426000539.json", "deck/c037-06dd8cd2ed.json", "deck/c038-0798eb024a.json", "deck/c039-e02b64a02c.json", "deck/c040-79fc4e83b0.json", "deck/c041-21b15237e5.json", "deck/c042-9e16e71c42.json", "deck/c043-8fd2accea7.json", "deck/c044-b28c6da621.json", "deck/c045-8694795a40.json", "deck/c046-019c3f7194.json", "deck/c047-c301ab2864.json", "deck/c048-1e26eb0577.json", "deck/c049-072031812c.json", "deck/c050-a90c2e8b01.json", "deck/p000-26d1f7b88f.json", "deck/p001-9dc25eecd2.json", "deck/p002-e5f1f0985d.json", "deck/p003-1d8e040438.json", "deck/p004-c8f9b217d2.json", "deck/p005-4f6e03eb8c.json", "deck/p006-f05d5a130d.json", "deck/p007-714c733b19.json", "deck/p008-1e7ce7b025.json", "deck/p009-2370e3aab5.json", "deck/p010-92ab970b47.json", "deck/p011-c458bc85c0.json", "deck/p012-f68880aec1.json", "deck/p013-764f013217.json", "deck/p014-c386ecf310.json", "deck/p015-cc87a920da.json", "deck/p016-cb47a44afd.json", "deck/p017-15c84eb75a.json", "deck/p018-53d4216b23.json", "deck/p019-ae0f382c00.json", "deck/p020-4b766f166d.json", "deck/p021-3dbb1853e2.json", "deck/p022-f594f530a6.json", "deck/p023-d043cef051.json", "deck/p024-67cbba4b5a.json", "deck/p025-72e8e8fbd0.json"];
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
