// Crux Drills offline support (written by publish_site.py). Version: 99005fe9006b
const SHELL = "crux-shell-99005fe9006b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-1a280b53e9.json", "deck/c001-8ec91bd634.json", "deck/c002-d45d3bb8c3.json", "deck/c003-2448cf1e9d.json", "deck/c004-2b475e0c68.json", "deck/c005-edc976fde5.json", "deck/c006-167ca89007.json", "deck/c007-750b051ad8.json", "deck/c008-9d0fac9bd0.json", "deck/c009-31ffcbf8a0.json", "deck/c010-e96e66773d.json", "deck/c011-ce3c313b1b.json", "deck/c012-3eda1b3cdd.json", "deck/c013-4ec6d10a79.json", "deck/c014-9486ddf959.json", "deck/c015-1e2a13fcd7.json", "deck/c016-ade9f8ab57.json", "deck/c017-5f8e92680f.json", "deck/c018-8c5abbb7e8.json", "deck/c019-b7ea459536.json", "deck/c020-58a2807635.json", "deck/c021-ae398baddb.json", "deck/c022-686bc6a00f.json", "deck/c023-874b7a78c7.json", "deck/c024-2cc4102a40.json", "deck/c025-32acc3c8ef.json", "deck/c026-875e49670c.json", "deck/c027-1a7f10a498.json", "deck/c028-d9a7357d13.json", "deck/c029-920ae9a511.json", "deck/c030-e435a21947.json", "deck/c031-ab6036eb80.json", "deck/c032-e28f0cdd6d.json", "deck/c033-ce6bc90c28.json", "deck/c034-b1773f84eb.json", "deck/c035-ec08544929.json", "deck/c036-b7219dc5d2.json", "deck/c037-21e60fa798.json", "deck/c038-ed9f42ea3d.json", "deck/c039-0216fe2991.json", "deck/c040-51481669b2.json", "deck/c041-c046281e9d.json", "deck/c042-2fb9c4168e.json", "deck/c043-38d603dd4f.json", "deck/c044-f455002a75.json", "deck/c045-c2b08308b7.json", "deck/c046-b9be322122.json", "deck/c047-c3d203a704.json", "deck/c048-2263616f8c.json", "deck/c049-785b71e6ec.json", "deck/c050-323fec1f31.json", "deck/c051-68f5130d5d.json", "deck/c052-ff28cf814a.json", "deck/c053-b8d7b00c87.json", "deck/c054-47e2f7340b.json", "deck/c055-9f9b86bc74.json", "deck/c056-699235cc1c.json", "deck/c057-a13bf90de0.json", "deck/c058-dc72e8412a.json", "deck/c059-a035e76f90.json", "deck/c060-df06cd5922.json", "deck/c061-c2e2084cfc.json", "deck/c062-4b56826e17.json", "deck/p000-3d11423a37.json", "deck/p001-b1ad84d73d.json", "deck/p002-7028b69e3f.json", "deck/p003-2bd4882d47.json", "deck/p004-f1fda2b93f.json", "deck/p005-9f2d2f4d74.json", "deck/p006-8b66eaff38.json", "deck/p007-1b9ede0b2d.json", "deck/p008-f022bf9b20.json", "deck/p009-a989bc1869.json", "deck/p010-d20f7d4143.json", "deck/p011-c8b404fae0.json", "deck/p012-bb75e20cee.json", "deck/p013-700b81650b.json", "deck/p014-99df2e4baf.json", "deck/p015-c5fe7cf487.json", "deck/p016-c6a09f5bab.json", "deck/p017-69b66c06a3.json", "deck/p018-ffdbdf205e.json", "deck/p019-4a3ef005c6.json", "deck/p020-35dc81a085.json", "deck/p021-f1a08ae7d4.json", "deck/p022-65d226f9de.json", "deck/p023-c3f11fcbf9.json", "deck/p024-51bc9fd2fa.json", "deck/p025-aa4fc02e8f.json", "deck/p026-9f0c8a36a3.json", "deck/p027-525ac7fd21.json", "deck/p028-ba3b4ab55f.json", "deck/p029-9bcb40d9e9.json", "deck/p030-b81235b8a0.json", "deck/p031-f2ae53aeda.json", "deck/p032-8b3d9f7588.json", "deck/p033-164416c850.json", "deck/p034-96a3abf362.json", "deck/p035-aa3e61a822.json", "deck/p036-d760660d8e.json"];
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
