// Crux Drills offline support (written by publish_site.py). Version: d2152d08c9d8
const SHELL = "crux-shell-d2152d08c9d8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-714e11e21a.json", "deck/c001-8ade8837cb.json", "deck/c002-59defb9ef8.json", "deck/c003-84a089cf53.json", "deck/c004-d06c071cca.json", "deck/c005-b84b3a0769.json", "deck/c006-489555bcb8.json", "deck/c007-b621c1d445.json", "deck/c008-4032f221b0.json", "deck/c009-2b6c9f65f7.json", "deck/c010-01000888f4.json", "deck/c011-c7b156b9c4.json", "deck/c012-6faca28996.json", "deck/c013-b3e4fe3981.json", "deck/c014-eeb3a33a6c.json", "deck/c015-70b7a0ca6f.json", "deck/c016-10b5fb1796.json", "deck/c017-f60d407d1d.json", "deck/c018-4c44eba1d4.json", "deck/c019-3ede9ac8fc.json", "deck/c020-e967743975.json", "deck/c021-4276e13ca2.json", "deck/c022-1578bd6973.json", "deck/c023-038b56a780.json", "deck/c024-a8940a3bdb.json", "deck/c025-9108f93183.json", "deck/c026-8b0e0fa95d.json", "deck/c027-58dfcec967.json", "deck/c028-80c2ac47b4.json", "deck/c029-25d6a01ce2.json", "deck/c030-555025e1cc.json", "deck/c031-b5e4cc6174.json", "deck/c032-31546e9dd5.json", "deck/c033-236b1e326a.json", "deck/c034-b8609edf33.json", "deck/c035-c55b038bc4.json", "deck/c036-9a6e80aa36.json", "deck/c037-faeb35008f.json", "deck/c038-9e2f34c929.json", "deck/c039-c45bdcf68b.json", "deck/c040-e6e7ba2eb6.json", "deck/c041-32651431ae.json", "deck/c042-01de7fd2b7.json", "deck/c043-04945a0b59.json", "deck/c044-0da3c68ba6.json", "deck/c045-2429875602.json", "deck/c046-a40ca5a1f7.json", "deck/c047-6b4531b203.json", "deck/c048-33ad856e93.json", "deck/c049-6695184476.json", "deck/c050-66bd351019.json", "deck/c051-f811e5c2a0.json", "deck/c052-fbda478002.json", "deck/c053-d30c740dd6.json", "deck/c054-95456194f1.json", "deck/c055-d4e6cd9f5f.json", "deck/c056-e3e3725833.json", "deck/c057-096a448f63.json", "deck/c058-8e914782a0.json", "deck/c059-a795aa66d9.json", "deck/c060-95a0f78c9e.json", "deck/c061-82b68aab45.json", "deck/c062-a2cbdf10ca.json", "deck/c063-adcb0b9ca2.json", "deck/c064-5ded162ed3.json", "deck/p000-0a0de1c8b6.json", "deck/p001-cd0c962ab8.json", "deck/p002-7a32fce0f7.json", "deck/p003-f4b1f87aaf.json", "deck/p004-cddd92c4fd.json", "deck/p005-8bbbb75c92.json", "deck/p006-171fc9b464.json", "deck/p007-3ef230237a.json", "deck/p008-76473e9a6c.json", "deck/p009-be9e3a0ac7.json", "deck/p010-8b06457fe4.json", "deck/p011-4daf955223.json", "deck/p012-0ae1482c92.json", "deck/p013-dcb8fd0781.json", "deck/p014-23d6938909.json", "deck/p015-d12e19137e.json", "deck/p016-9383215fe9.json", "deck/p017-b16815b6a0.json", "deck/p018-1b74e6e946.json", "deck/p019-9af292017a.json", "deck/p020-5ecf48576a.json", "deck/p021-fd20d837f9.json", "deck/p022-0c1d17d86d.json", "deck/p023-03d0c76840.json", "deck/p024-9a3195beca.json", "deck/p025-2ff9326f21.json", "deck/p026-9bc6272080.json", "deck/p027-c2eaa5aa25.json", "deck/p028-c0d0a71948.json", "deck/p029-66643d3615.json", "deck/p030-21807e6b17.json", "deck/p031-83581ee6df.json", "deck/p032-5fd0907f69.json", "deck/p033-f579aeb0e8.json", "deck/p034-86b68f2dfc.json", "deck/p035-08a919e56d.json", "deck/p036-0ed0c4c571.json", "deck/p037-6f65727679.json", "deck/p038-c0458ce305.json"];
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
