// Crux Drills offline support (written by publish_site.py). Version: 06cc02c053bc
const SHELL = "crux-shell-06cc02c053bc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c2121baf9c.json", "deck/c001-efbd846ba0.json", "deck/c002-3a6378e837.json", "deck/c003-3336d9f3b9.json", "deck/c004-304fe7c1ab.json", "deck/c005-e01b02b5f6.json", "deck/c006-94202fb996.json", "deck/c007-afaa1bfbb5.json", "deck/c008-b71893a290.json", "deck/c009-0859714bdc.json", "deck/c010-528332fff0.json", "deck/c011-21b38c22e3.json", "deck/c012-c2b7a9f4d9.json", "deck/c013-02d408ff4e.json", "deck/c014-d438c15133.json", "deck/c015-c57d049710.json", "deck/c016-8536e772d1.json", "deck/c017-037c270fba.json", "deck/c018-095dab619c.json", "deck/c019-92185e7ae7.json", "deck/c020-ceaecd94b3.json", "deck/c021-a7f27c9563.json", "deck/c022-67e8771653.json", "deck/c023-d104cd1654.json", "deck/c024-811b576e84.json", "deck/c025-d286e0195d.json", "deck/c026-97ccfba137.json", "deck/c027-31c629c027.json", "deck/c028-7700d998dc.json", "deck/c029-f818f46621.json", "deck/c030-1e7e22c7e2.json", "deck/c031-d63f5ec1bf.json", "deck/c032-6fc40f4774.json", "deck/c033-924563cc3f.json", "deck/c034-b0eb18474b.json", "deck/c035-54b44fa3c8.json", "deck/c036-b376cf6756.json", "deck/c037-0081c75f20.json", "deck/c038-b490c9b8e6.json", "deck/c039-ac368ae805.json", "deck/c040-d97925b335.json", "deck/c041-b5a9b2c2f1.json", "deck/c042-c5dfdf7de8.json", "deck/c043-da167c6061.json", "deck/c044-b8ca12fe6f.json", "deck/c045-ea115cb857.json", "deck/c046-e655f558a2.json", "deck/c047-19ee17b9ed.json", "deck/c048-b55f89c2d2.json", "deck/c049-a1fb7db387.json", "deck/c050-f562fd2331.json", "deck/c051-c5ce45cf02.json", "deck/c052-8dd9ebeea2.json", "deck/c053-04a3f3d01a.json", "deck/c054-ee4d79c9fd.json", "deck/c055-321795e8ad.json", "deck/c056-2537fc91bb.json", "deck/c057-7f011f6cb6.json", "deck/c058-c90c89eccb.json", "deck/c059-aa52eca8e7.json", "deck/c060-841b59ec58.json", "deck/p000-861a2f2200.json", "deck/p001-042adae3bc.json", "deck/p002-d784689f35.json", "deck/p003-06c4d2420c.json", "deck/p004-20fc1e3d44.json", "deck/p005-cd299147d6.json", "deck/p006-ad9dbc9f61.json", "deck/p007-0fd583c563.json", "deck/p008-19821727e3.json", "deck/p009-25428f4695.json", "deck/p010-d56bc6e593.json", "deck/p011-394167619e.json", "deck/p012-8869f7326a.json", "deck/p013-b46bd0770a.json", "deck/p014-8cf85bd554.json", "deck/p015-12d78455f8.json", "deck/p016-5bccb77546.json", "deck/p017-56736e91cb.json", "deck/p018-2bc2d902b2.json", "deck/p019-17017e9226.json", "deck/p020-7c8bd80a11.json", "deck/p021-cbc6dfad8d.json", "deck/p022-33fc4001f8.json", "deck/p023-99564d92ae.json", "deck/p024-06cd2d963c.json", "deck/p025-00c702df7b.json", "deck/p026-da1af05947.json", "deck/p027-74aba16514.json", "deck/p028-b3d8b92d86.json", "deck/p029-799334a8ba.json", "deck/p030-b87f79c510.json", "deck/p031-b338eaebe5.json", "deck/p032-98a8428ceb.json", "deck/p033-e4c168f161.json", "deck/p034-b0414a61b4.json"];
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
