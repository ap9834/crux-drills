// Crux Drills offline support (written by publish_site.py). Version: 6456eeaa32c4
const SHELL = "crux-shell-6456eeaa32c4";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-eba3965733.json", "deck/c001-64c3a24161.json", "deck/c002-62c452e07f.json", "deck/c003-272e063ead.json", "deck/c004-d3b094ac8b.json", "deck/c005-77fe8410cc.json", "deck/c006-12c97176e3.json", "deck/c007-07ec464794.json", "deck/c008-d88a261d2a.json", "deck/c009-40927be566.json", "deck/c010-736ee15535.json", "deck/c011-b69286fc10.json", "deck/c012-17bca06835.json", "deck/c013-66940132cd.json", "deck/c014-f895baa875.json", "deck/c015-5cf1129c3d.json", "deck/c016-706605b32a.json", "deck/c017-0f13c36e1c.json", "deck/c018-a5f20706b9.json", "deck/c019-cd3ce922fe.json", "deck/c020-f5d3ec3991.json", "deck/c021-87f0dd39b4.json", "deck/c022-b9e7500205.json", "deck/c023-5012f355b1.json", "deck/c024-e95e49c0f9.json", "deck/c025-e892f599d3.json", "deck/c026-b0ac76b6da.json", "deck/c027-414db11a6a.json", "deck/c028-e504ae16c0.json", "deck/c029-853ab577ba.json", "deck/c030-73d9dedc4a.json", "deck/c031-06dfa5eb59.json", "deck/c032-f6e7c13010.json", "deck/c033-27c60bdad8.json", "deck/c034-7200140a41.json", "deck/c035-37552749a0.json", "deck/c036-aa915bc685.json", "deck/c037-584f330d26.json", "deck/c038-9c5e79383c.json", "deck/c039-5419a3990e.json", "deck/c040-849d55b077.json", "deck/c041-1289a099af.json", "deck/c042-0aaa140bbd.json", "deck/c043-d8828ccd02.json", "deck/c044-3a4581933b.json", "deck/c045-0641811aa0.json", "deck/c046-9792d8af55.json", "deck/c047-686b960a22.json", "deck/c048-3e07f0baeb.json", "deck/c049-a65becc090.json", "deck/c050-a8e5f3594a.json", "deck/c051-9359921830.json", "deck/c052-cbf94c70dd.json", "deck/c053-0ca9f7cb48.json", "deck/c054-31b049b82d.json", "deck/p000-e37fec3293.json", "deck/p001-fa1a427186.json", "deck/p002-2b3bd18d5d.json", "deck/p003-383e20eff7.json", "deck/p004-96888e3313.json", "deck/p005-e1b2ca1809.json", "deck/p006-9072629ed8.json", "deck/p007-226e89cd87.json", "deck/p008-88ff414ba8.json", "deck/p009-a6b5167514.json", "deck/p010-c4da05b757.json", "deck/p011-a73ef675fd.json", "deck/p012-66a970b210.json", "deck/p013-bd3a812fd5.json", "deck/p014-bc5e25c6d7.json", "deck/p015-6648f8e583.json", "deck/p016-92a32b31b4.json", "deck/p017-6a79fc236f.json", "deck/p018-ea30b8ea1f.json", "deck/p019-d03e6b1478.json", "deck/p020-cd3af24926.json", "deck/p021-3ef7caa10c.json", "deck/p022-bcaebf1dbb.json", "deck/p023-d233004e45.json", "deck/p024-3d497b2378.json", "deck/p025-191b01bf68.json", "deck/p026-e1ba10914b.json", "deck/p027-a886571794.json", "deck/p028-f148d23ed5.json", "deck/p029-e6e2e894da.json"];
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
