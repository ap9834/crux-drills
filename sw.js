// Crux Drills offline support (written by publish_site.py). Version: 16eb97520973
const SHELL = "crux-shell-16eb97520973";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6de7df8b7d.json", "deck/c001-4f644e462f.json", "deck/c002-c4b056c621.json", "deck/c003-bae0ea37eb.json", "deck/c004-a3433b7815.json", "deck/c005-f1c3344f84.json", "deck/c006-e950d99fb3.json", "deck/c007-29da8786b1.json", "deck/c008-31b592865a.json", "deck/c009-53cc16732f.json", "deck/c010-feb189a859.json", "deck/c011-2e0b9257cc.json", "deck/c012-be53a3824a.json", "deck/c013-272a29989e.json", "deck/c014-0459f6087b.json", "deck/c015-5a5f43973f.json", "deck/c016-32f7a2fa79.json", "deck/c017-1ce09223b4.json", "deck/c018-7013c881b0.json", "deck/c019-9461e59ee9.json", "deck/c020-5189bc31c9.json", "deck/c021-e7b9af00e4.json", "deck/c022-d53281415e.json", "deck/c023-dffbc8f3b8.json", "deck/c024-a59c026bac.json", "deck/c025-02035622a0.json", "deck/c026-38b00175bd.json", "deck/c027-3f6cda06c7.json", "deck/c028-3bf02f55f7.json", "deck/c029-f6de0e68da.json", "deck/c030-84d8439f5e.json", "deck/c031-d3a568a105.json", "deck/c032-43f569ab7c.json", "deck/c033-28beaa6bc3.json", "deck/c034-875f36499e.json", "deck/c035-c9dfc2d602.json", "deck/c036-3d648286b8.json", "deck/c037-b693be8826.json", "deck/c038-da97fbeeae.json", "deck/c039-203f41399f.json", "deck/c040-a6fb759f29.json", "deck/c041-37f32aff52.json", "deck/c042-5ed25c5ccc.json", "deck/c043-dc33a6852f.json", "deck/c044-dbafde76d3.json", "deck/c045-62a8549c90.json", "deck/c046-e472466242.json", "deck/c047-b1cb39b98c.json", "deck/c048-0761a29026.json", "deck/c049-8b2a8ca8e4.json", "deck/p000-b3bbb9749d.json", "deck/p001-ce6f4558dc.json", "deck/p002-601cc3033b.json", "deck/p003-99e104a09f.json", "deck/p004-228924c544.json", "deck/p005-c856008e2a.json", "deck/p006-a4c61f1881.json", "deck/p007-877782742e.json", "deck/p008-9dce7d5be8.json", "deck/p009-e7d4b8b065.json", "deck/p010-ead866b0b4.json", "deck/p011-b39a3c38f9.json", "deck/p012-9de86a9acc.json", "deck/p013-923fa3f5a9.json", "deck/p014-978dbbfca4.json", "deck/p015-bc51ddfbf1.json", "deck/p016-b3d9ab4e3f.json", "deck/p017-b41343d347.json", "deck/p018-110f0706d8.json", "deck/p019-8bacb78832.json", "deck/p020-76516fea6d.json", "deck/p021-00f7005366.json", "deck/p022-62718d33e0.json", "deck/p023-96c5ebba90.json", "deck/p024-882c419385.json", "deck/p025-b914a97b5d.json"];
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
