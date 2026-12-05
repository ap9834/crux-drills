// Crux Drills offline support (written by publish_site.py). Version: 3d5df7fc25af
const SHELL = "crux-shell-3d5df7fc25af";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-8823fbba3e.json", "deck/c001-80513fd869.json", "deck/c002-763fe9cf27.json", "deck/c003-6ef671ccb3.json", "deck/c004-ea35a87c97.json", "deck/c005-a2c946d486.json", "deck/c006-686f1b9569.json", "deck/c007-dd93aec0dc.json", "deck/c008-1b32e9ebb4.json", "deck/c009-bbf0f6d1d9.json", "deck/c010-6b22b60742.json", "deck/c011-24d176eb66.json", "deck/c012-e663ec51ab.json", "deck/c013-071f0677c5.json", "deck/c014-c8f4c1a450.json", "deck/c015-560ef6d11d.json", "deck/c016-f5b3400f38.json", "deck/c017-3a442b7d74.json", "deck/c018-99fba2cfdd.json", "deck/c019-fc07ac9e4d.json", "deck/c020-296bc47b83.json", "deck/c021-45e6c5160a.json", "deck/c022-4b870a7b3e.json", "deck/c023-a16677be4c.json", "deck/c024-9424a84042.json", "deck/c025-32f4b231aa.json", "deck/c026-36d22fc7f4.json", "deck/c027-5a69b38fe0.json", "deck/c028-56e5a16466.json", "deck/c029-9060880be6.json", "deck/c030-a56ae951ae.json", "deck/c031-9691b09d60.json", "deck/c032-906f74ecb6.json", "deck/c033-d3c4ce18d0.json", "deck/c034-a48489f4da.json", "deck/c035-cb5761c262.json", "deck/c036-01ce59f40c.json", "deck/c037-14062f4fad.json", "deck/c038-567c799183.json", "deck/c039-696771c895.json", "deck/c040-6eb313d288.json", "deck/c041-bfc77368b9.json", "deck/c042-25e453f94b.json", "deck/c043-ee524b1710.json", "deck/c044-6970af0fb6.json", "deck/c045-2e67b955d3.json", "deck/c046-9c1158489d.json", "deck/c047-55e0c2b72f.json", "deck/c048-2c6bc1e9c8.json", "deck/c049-3537e6a564.json", "deck/c050-de6f493009.json", "deck/c051-7a797ee951.json", "deck/c052-df1a4e5a13.json", "deck/c053-bb0cfd06c6.json", "deck/c054-5cd9d1be66.json", "deck/c055-862e840b7f.json", "deck/c056-c3858cdd6f.json", "deck/c057-10e6a2c8dc.json", "deck/c058-05f8c48f5f.json", "deck/c059-ca2dce8293.json", "deck/c060-97fe22392b.json", "deck/p000-2b6f213d17.json", "deck/p001-042adae3bc.json", "deck/p002-d784689f35.json", "deck/p003-423d543fcd.json", "deck/p004-f1f686107b.json", "deck/p005-cd299147d6.json", "deck/p006-c66e2b825e.json", "deck/p007-dd437b298a.json", "deck/p008-c765051d65.json", "deck/p009-554b399763.json", "deck/p010-d56bc6e593.json", "deck/p011-9fe8e23bd5.json", "deck/p012-8869f7326a.json", "deck/p013-a5b2ed39b3.json", "deck/p014-afdcb98142.json", "deck/p015-d253097d80.json", "deck/p016-cc7dea4fb0.json", "deck/p017-56736e91cb.json", "deck/p018-ef0f47fe77.json", "deck/p019-546fcc202c.json", "deck/p020-d0cca581d9.json", "deck/p021-7a93dd0f84.json", "deck/p022-40420e8475.json", "deck/p023-12d6dc285e.json", "deck/p024-150535ff2c.json", "deck/p025-a85a6acf53.json", "deck/p026-257f85b48c.json", "deck/p027-847d9dadc8.json", "deck/p028-d9c979f369.json", "deck/p029-8f3a16bb8f.json", "deck/p030-deba3b40be.json", "deck/p031-7d79564354.json", "deck/p032-11fe43b88a.json", "deck/p033-10e9dca658.json", "deck/p034-a4b47d343e.json"];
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
