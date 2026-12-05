// Crux Drills offline support (written by publish_site.py). Version: e30361259172
const SHELL = "crux-shell-e30361259172";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-cc03bde96a.json", "deck/c001-877695a5d4.json", "deck/c002-8fe3808cf8.json", "deck/c003-36f6f8be0c.json", "deck/c004-f3474a2887.json", "deck/c005-e97ce72317.json", "deck/c006-fb97a7fb2f.json", "deck/c007-17f4c120a8.json", "deck/c008-c97a161e1b.json", "deck/c009-82152abfaf.json", "deck/c010-3c644966e0.json", "deck/c011-0b4a8aaad5.json", "deck/c012-30767668a2.json", "deck/c013-32138f4282.json", "deck/c014-04c8c03f21.json", "deck/c015-edc3dd0e4a.json", "deck/c016-24c2e19e54.json", "deck/c017-766bf6dcc9.json", "deck/c018-400f651ad8.json", "deck/c019-d46e7f3a5b.json", "deck/c020-a3b6b595eb.json", "deck/c021-9d5d42ced8.json", "deck/c022-5bef928a06.json", "deck/c023-9695c5e738.json", "deck/c024-6eb2bb2e79.json", "deck/c025-bb21530cfa.json", "deck/c026-53294968ae.json", "deck/c027-f92bacc2a5.json", "deck/c028-c497866fed.json", "deck/c029-30f273319a.json", "deck/c030-999fbb86f7.json", "deck/c031-4880e8b501.json", "deck/c032-aae64e1c84.json", "deck/c033-4c73924076.json", "deck/c034-6a27029697.json", "deck/c035-19f51aafb2.json", "deck/c036-5d88bef9f3.json", "deck/c037-fc5f095541.json", "deck/c038-a46241641e.json", "deck/c039-0791b8f8a8.json", "deck/c040-aca9a83895.json", "deck/c041-a577e2d0ad.json", "deck/c042-436402fece.json", "deck/c043-9b5bdef53c.json", "deck/c044-3850d4aa3a.json", "deck/c045-2ca5b39e95.json", "deck/c046-8e23c5f29e.json", "deck/c047-079c38240b.json", "deck/c048-ac934d6a35.json", "deck/c049-07cf37d683.json", "deck/c050-497a14fc89.json", "deck/c051-3ad8228c77.json", "deck/c052-b8ceb88b51.json", "deck/c053-597ee39188.json", "deck/c054-d76e4d1b6a.json", "deck/c055-63b20120dd.json", "deck/c056-949b69ed92.json", "deck/c057-8a1d52a809.json", "deck/c058-724488bead.json", "deck/c059-e59a491067.json", "deck/c060-4ac9891884.json", "deck/p000-66c9854e25.json", "deck/p001-8a82cefead.json", "deck/p002-d784689f35.json", "deck/p003-1efe53f6e7.json", "deck/p004-f1f686107b.json", "deck/p005-c7a339b094.json", "deck/p006-6950b63968.json", "deck/p007-98d689075a.json", "deck/p008-19821727e3.json", "deck/p009-16781bff08.json", "deck/p010-d56bc6e593.json", "deck/p011-a2a82284f9.json", "deck/p012-94a897335c.json", "deck/p013-fe2516f839.json", "deck/p014-52b53320d4.json", "deck/p015-43735e27e2.json", "deck/p016-f0ef6ed4ab.json", "deck/p017-72b566dc1c.json", "deck/p018-dc52373133.json", "deck/p019-9c28f2b967.json", "deck/p020-d0cca581d9.json", "deck/p021-7a93dd0f84.json", "deck/p022-7a224f1441.json", "deck/p023-68d93cc9a2.json", "deck/p024-e433091276.json", "deck/p025-00c702df7b.json", "deck/p026-969fa47738.json", "deck/p027-d26f2ebfef.json", "deck/p028-e9311bff87.json", "deck/p029-8f3a16bb8f.json", "deck/p030-60604c7da5.json", "deck/p031-fb18c87109.json", "deck/p032-11fe43b88a.json", "deck/p033-6c6fba0d2c.json", "deck/p034-222e81f38c.json"];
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
