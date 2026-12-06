// Crux Drills offline support (written by publish_site.py). Version: 4afd50960ac9
const SHELL = "crux-shell-4afd50960ac9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-be41ce339a.json", "deck/c001-24b9eaac62.json", "deck/c002-851498fc7e.json", "deck/c003-12098cbe67.json", "deck/c004-f0f3356cb5.json", "deck/c005-7b927d9fa3.json", "deck/c006-d5bb630054.json", "deck/c007-f3e0d8b822.json", "deck/c008-acf6a91b05.json", "deck/c009-4f0adb44d5.json", "deck/c010-a1db3faa40.json", "deck/c011-891185c706.json", "deck/c012-67c42e6cf2.json", "deck/c013-8d27294d4d.json", "deck/c014-4e4e489e07.json", "deck/c015-896509d0ec.json", "deck/c016-1a89cfc516.json", "deck/c017-b6ad98b3d7.json", "deck/c018-f87935536e.json", "deck/c019-fc9baad7ca.json", "deck/c020-76d4c01505.json", "deck/c021-3e6d0120e2.json", "deck/c022-079aa633bc.json", "deck/c023-9001d985cf.json", "deck/c024-e22141acb2.json", "deck/c025-30f4c3b3e9.json", "deck/c026-8e9a5e6904.json", "deck/c027-87b744f31f.json", "deck/c028-6ea6689b1b.json", "deck/c029-6e2e1eebe8.json", "deck/c030-8f911188e9.json", "deck/c031-7694437afc.json", "deck/c032-0bd07693e8.json", "deck/c033-fb9b528373.json", "deck/c034-6409ac9dc5.json", "deck/c035-bae172ac6a.json", "deck/c036-96233bf2be.json", "deck/c037-05f60aeaa8.json", "deck/c038-8e6d20c00a.json", "deck/c039-eda4157f20.json", "deck/c040-005f8c38fe.json", "deck/c041-00d09aec81.json", "deck/c042-b3f3430362.json", "deck/c043-e4fe70189e.json", "deck/c044-492559fb84.json", "deck/c045-305d337621.json", "deck/c046-51994d921b.json", "deck/c047-9293b66049.json", "deck/c048-ccea6c3ead.json", "deck/c049-e7a8e9e69d.json", "deck/c050-1fc970770b.json", "deck/c051-d11c89a412.json", "deck/c052-6abe136c3d.json", "deck/c053-59df52a697.json", "deck/c054-7e15a024f1.json", "deck/c055-d65474ac53.json", "deck/c056-9ac39efdee.json", "deck/c057-14b8c63b8e.json", "deck/c058-6bbfff3bbd.json", "deck/c059-9d13c1daa0.json", "deck/c060-9d6abd6b87.json", "deck/c061-b4c9b9c899.json", "deck/p000-64526eaa87.json", "deck/p001-57a12211a1.json", "deck/p002-37a33a4b54.json", "deck/p003-154fa58526.json", "deck/p004-d0b40a3084.json", "deck/p005-cdde6968b2.json", "deck/p006-de42321cd7.json", "deck/p007-80bda93b33.json", "deck/p008-ce69c34182.json", "deck/p009-f2ac31b0a3.json", "deck/p010-21c24c4867.json", "deck/p011-a1874ec62d.json", "deck/p012-fbf48df656.json", "deck/p013-ca26125b91.json", "deck/p014-2617eb6cd6.json", "deck/p015-f958b5c5e2.json", "deck/p016-ec28288b58.json", "deck/p017-5f917b4845.json", "deck/p018-13d6060f57.json", "deck/p019-f871ebc76e.json", "deck/p020-0613acda37.json", "deck/p021-998559990c.json", "deck/p022-9f8ab0ebf9.json", "deck/p023-8f40ed7b32.json", "deck/p024-b9f79f0d21.json", "deck/p025-9d189a060b.json", "deck/p026-536b43572c.json", "deck/p027-e9782b4ae0.json", "deck/p028-708d4d60d4.json", "deck/p029-4fa436863d.json", "deck/p030-8712abb29d.json", "deck/p031-fb7ac82bf7.json", "deck/p032-400a2abd31.json", "deck/p033-39a6cb14a9.json", "deck/p034-3a52e7e05a.json", "deck/p035-60081fdbca.json"];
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
