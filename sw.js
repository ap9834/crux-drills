// Crux Drills offline support (written by publish_site.py). Version: 0ae4d16b1cac
const SHELL = "crux-shell-0ae4d16b1cac";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7021379451.json", "deck/c001-c98be97c2a.json", "deck/c002-9d65529358.json", "deck/c003-f1568e7f96.json", "deck/c004-e2dfa21a9e.json", "deck/c005-3935dde47a.json", "deck/c006-1a00395fa9.json", "deck/c007-61fa69deed.json", "deck/c008-ba300cfd7f.json", "deck/c009-328f5e1ca4.json", "deck/c010-bc4f454191.json", "deck/c011-1481d6f067.json", "deck/c012-6566e33c85.json", "deck/c013-d81c70915a.json", "deck/c014-ace9af634a.json", "deck/c015-73d235befe.json", "deck/c016-da3b38e9d1.json", "deck/c017-2b64259e21.json", "deck/c018-16cc7298dd.json", "deck/c019-c2e8e7301f.json", "deck/c020-605fd5a536.json", "deck/c021-e9ce42a6dc.json", "deck/c022-35f4e9e646.json", "deck/c023-b698372bef.json", "deck/c024-98bc0cebcb.json", "deck/c025-d330bda541.json", "deck/c026-11f75787f8.json", "deck/c027-27976b4ddc.json", "deck/c028-6de25d5c29.json", "deck/c029-ddc4339da5.json", "deck/c030-c045c52eab.json", "deck/c031-cb204bdd2c.json", "deck/c032-c954c71268.json", "deck/c033-cc70690858.json", "deck/c034-8c081eea8c.json", "deck/c035-dd1b332715.json", "deck/c036-e211c10ab6.json", "deck/c037-742246158f.json", "deck/c038-fb44129bf8.json", "deck/c039-03d4e9f4fd.json", "deck/c040-99ab9a3d2a.json", "deck/c041-039a06da84.json", "deck/c042-9a83bf9fc9.json", "deck/c043-a74f4ae242.json", "deck/c044-08c024bc0f.json", "deck/c045-76b7ae22b5.json", "deck/c046-e80ffeaaed.json", "deck/c047-a87e06f03f.json", "deck/c048-f302b0c2a4.json", "deck/c049-47f7db6c0a.json", "deck/c050-e8a441d741.json", "deck/c051-18afcf7e0d.json", "deck/c052-db96116e7d.json", "deck/c053-8f1ee5cbb0.json", "deck/c054-16c889f360.json", "deck/c055-23ffb9d1d2.json", "deck/c056-90b9b2c928.json", "deck/c057-c2ea861328.json", "deck/c058-c82cfc39f9.json", "deck/c059-7a9825b9c5.json", "deck/c060-4865d68e7a.json", "deck/c061-7054048a13.json", "deck/p000-79bc53c227.json", "deck/p001-4b1a2f9528.json", "deck/p002-806f656c76.json", "deck/p003-154fa58526.json", "deck/p004-b5a48032cc.json", "deck/p005-cdde6968b2.json", "deck/p006-39c668a0b7.json", "deck/p007-678391fd93.json", "deck/p008-ce69c34182.json", "deck/p009-f2ac31b0a3.json", "deck/p010-03da2022d1.json", "deck/p011-2db36865b2.json", "deck/p012-52f50a9af6.json", "deck/p013-aa8e507910.json", "deck/p014-6c10a630ec.json", "deck/p015-9ba6142036.json", "deck/p016-278e49bfbc.json", "deck/p017-6119504066.json", "deck/p018-13d6060f57.json", "deck/p019-48d5ea2994.json", "deck/p020-de1e134a3f.json", "deck/p021-c8f3f3f8f2.json", "deck/p022-6d138f6b8d.json", "deck/p023-00d41297fc.json", "deck/p024-76c825460d.json", "deck/p025-57d0f21cf4.json", "deck/p026-b18fb50731.json", "deck/p027-5f103e572b.json", "deck/p028-546761fa29.json", "deck/p029-f19bedde41.json", "deck/p030-1a658f4cbb.json", "deck/p031-3fbac42ab7.json", "deck/p032-5be1afdc5f.json", "deck/p033-80f7cc8dff.json", "deck/p034-89b6aab8b7.json", "deck/p035-bbe416ac28.json"];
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
