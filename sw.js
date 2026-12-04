// Crux Drills offline support (written by publish_site.py). Version: a31a0d7e70c9
const SHELL = "crux-shell-a31a0d7e70c9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f8abc78146.json", "deck/c001-91505c7248.json", "deck/c002-6d2120cc72.json", "deck/c003-a6e2c458d6.json", "deck/c004-fb5da2fa7c.json", "deck/c005-8d22692a9a.json", "deck/c006-8c85c1660d.json", "deck/c007-416822c22d.json", "deck/c008-a207036ca3.json", "deck/c009-379612ee6b.json", "deck/c010-85ab84efc6.json", "deck/c011-452c56315e.json", "deck/c012-96e742094f.json", "deck/c013-baba120fee.json", "deck/c014-16105fe2fb.json", "deck/c015-a2d744fbf4.json", "deck/c016-51ab1a2890.json", "deck/c017-a4013f72c5.json", "deck/c018-c0d9089018.json", "deck/c019-8b3d60937b.json", "deck/c020-4e0b35d2d9.json", "deck/c021-c6e2885877.json", "deck/c022-d284d72d7c.json", "deck/c023-f65e884c1b.json", "deck/c024-8c4456ea16.json", "deck/c025-68b1142672.json", "deck/c026-17a933ae88.json", "deck/c027-0bf9c08704.json", "deck/c028-c9b92409af.json", "deck/c029-dcac2c641f.json", "deck/c030-2144ee5ba4.json", "deck/c031-bc76890b33.json", "deck/c032-abf9d4b439.json", "deck/c033-46db7b4b36.json", "deck/c034-5d2c9dc42d.json", "deck/c035-bc48f79313.json", "deck/c036-0a56a4cd44.json", "deck/c037-abcd552ded.json", "deck/c038-3d22535221.json", "deck/c039-d6bb8919b5.json", "deck/c040-8197528b0b.json", "deck/c041-ffbe1b1e1c.json", "deck/c042-baddcf7e5a.json", "deck/c043-50e87e34f0.json", "deck/c044-dbebc6c4d9.json", "deck/c045-632c07e6c6.json", "deck/c046-f942562c08.json", "deck/c047-3eb89947d6.json", "deck/c048-d65831cb4f.json", "deck/c049-4a87f70110.json", "deck/c050-cc6e7b9728.json", "deck/c051-e0a73b04b8.json", "deck/p000-3012b7ea23.json", "deck/p001-f6b3b9b293.json", "deck/p002-318d35f7c9.json", "deck/p003-5dd9e501b2.json", "deck/p004-673271c687.json", "deck/p005-0ce12adabd.json", "deck/p006-55e79e17a8.json", "deck/p007-1b617e2601.json", "deck/p008-dc45d60730.json", "deck/p009-3b65ac4fc4.json", "deck/p010-84a2f0df1e.json", "deck/p011-9e9ba1cb07.json", "deck/p012-7d80aebf6a.json", "deck/p013-65f19f65f0.json", "deck/p014-176bf68085.json", "deck/p015-b5aa21efdc.json", "deck/p016-8edda875b1.json", "deck/p017-c93a9a4f11.json", "deck/p018-f821657f60.json", "deck/p019-d0b76d4482.json", "deck/p020-04f413393d.json", "deck/p021-b6976bee3a.json", "deck/p022-466b72a046.json", "deck/p023-f5a8c34fd4.json", "deck/p024-00e2000c77.json", "deck/p025-47174e0016.json", "deck/p026-00d4b08fdd.json"];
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
