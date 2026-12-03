// Crux Drills offline support (written by publish_site.py). Version: 4c9b6657639f
const SHELL = "crux-shell-4c9b6657639f";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b90685e3a0.json", "deck/c001-fd49c89792.json", "deck/c002-fd6ec4cf0c.json", "deck/c003-73bca2ff18.json", "deck/c004-ab8abce6af.json", "deck/c005-a39bd80b59.json", "deck/c006-75c4505940.json", "deck/c007-ed56e5a9f6.json", "deck/c008-6c092abe5e.json", "deck/c009-aff3167154.json", "deck/c010-f7c05dfa0e.json", "deck/c011-dd8010a478.json", "deck/c012-e60e75cbfe.json", "deck/c013-2ae3e7e167.json", "deck/c014-b93209d35f.json", "deck/c015-e417a55438.json", "deck/c016-4ffda81b5a.json", "deck/c017-ed6630cf13.json", "deck/c018-58def164c6.json", "deck/c019-345c3dae68.json", "deck/c020-7760d13c94.json", "deck/c021-ad73f25b11.json", "deck/c022-ab623d1038.json", "deck/c023-fd61c43fe5.json", "deck/c024-869267c2b5.json", "deck/c025-b2e94c1ccf.json", "deck/c026-c2f0b5505b.json", "deck/c027-4e85420046.json", "deck/c028-9afe85a6ab.json", "deck/c029-98a7f80b83.json", "deck/c030-014c190ed3.json", "deck/c031-9c89bba7ad.json", "deck/c032-8799cbb139.json", "deck/c033-4640f33d47.json", "deck/c034-fbcf653b67.json", "deck/c035-29c2a578cd.json", "deck/c036-b09f3ecdb6.json", "deck/c037-fecfcfd224.json", "deck/c038-87accec907.json", "deck/c039-a85f3b97b7.json", "deck/c040-761ba0dcbd.json", "deck/c041-ca314bcca3.json", "deck/c042-8c272a5b49.json", "deck/c043-8740a3fbe0.json", "deck/c044-4aee43c0bd.json", "deck/c045-20f9bcf3de.json", "deck/c046-41bd2d0b70.json", "deck/c047-32f0691378.json", "deck/c048-4d287c0167.json", "deck/c049-acc9e49537.json", "deck/p000-4fb3a91a85.json", "deck/p001-ea38d0fc08.json", "deck/p002-7473e8120a.json", "deck/p003-55b3c00692.json", "deck/p004-1491d4675f.json", "deck/p005-8914d24a4a.json", "deck/p006-2f9debb702.json", "deck/p007-514c932166.json", "deck/p008-6c410a146a.json", "deck/p009-e8dc077ff1.json", "deck/p010-5c818a423f.json", "deck/p011-53ba0ecbcc.json", "deck/p012-dd31ec628d.json", "deck/p013-3caef483fd.json", "deck/p014-558f28ec90.json", "deck/p015-c06d394774.json", "deck/p016-47a9546cf3.json", "deck/p017-487b3a58dd.json", "deck/p018-bdba70f91a.json", "deck/p019-4e3b493b01.json", "deck/p020-1ac02e8a2d.json", "deck/p021-d0088bfae4.json", "deck/p022-1255acd0c3.json", "deck/p023-cd030901b8.json", "deck/p024-6baf78494f.json"];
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
