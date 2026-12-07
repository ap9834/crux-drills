// Crux Drills offline support (written by publish_site.py). Version: aec240efd4ea
const SHELL = "crux-shell-aec240efd4ea";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b00334b299.json", "deck/c001-aa68830070.json", "deck/c002-7630818cb1.json", "deck/c003-c676283b35.json", "deck/c004-22ca312d99.json", "deck/c005-14d252f2dd.json", "deck/c006-071d186c32.json", "deck/c007-f8a65a5608.json", "deck/c008-5ddee0a96c.json", "deck/c009-f058dbbb26.json", "deck/c010-cbe46f9fee.json", "deck/c011-48320125dd.json", "deck/c012-6afb904a38.json", "deck/c013-885d646ed6.json", "deck/c014-d9faa095d9.json", "deck/c015-2d49801169.json", "deck/c016-3bd88bf45c.json", "deck/c017-4b73203322.json", "deck/c018-6cb9e00117.json", "deck/c019-24c7a520f3.json", "deck/c020-56bf37e4ee.json", "deck/c021-c199abf2e5.json", "deck/c022-35b0db1e89.json", "deck/c023-11a76fc827.json", "deck/c024-ae6fce4ea0.json", "deck/c025-4c23e6d46f.json", "deck/c026-edb99a87a0.json", "deck/c027-f0cad1767a.json", "deck/c028-1b1367b3f5.json", "deck/c029-b3249f074a.json", "deck/c030-4d70e161c6.json", "deck/c031-7a3176526a.json", "deck/c032-9eaa264c28.json", "deck/c033-b2ef37e70b.json", "deck/c034-94d7ea8429.json", "deck/c035-7575ed69ba.json", "deck/c036-78281a0061.json", "deck/c037-4753f58c1b.json", "deck/c038-88d1b225c0.json", "deck/c039-df47e4fac2.json", "deck/c040-b2b23723ca.json", "deck/c041-3902e28fb3.json", "deck/c042-6ca5b7663b.json", "deck/c043-7681f2b99b.json", "deck/c044-96a9d13f2e.json", "deck/c045-4c0348f146.json", "deck/c046-5cc45cc1bb.json", "deck/c047-d77ca97a64.json", "deck/c048-50ad089d3f.json", "deck/c049-fd1241606b.json", "deck/c050-7ba0c7e3f2.json", "deck/c051-b2839fc7fa.json", "deck/c052-26f80bc630.json", "deck/c053-fa1c192065.json", "deck/c054-9eb3ecab31.json", "deck/c055-6b8ca958b0.json", "deck/c056-f2840fa5c8.json", "deck/c057-9a72b40b84.json", "deck/c058-4a666018e5.json", "deck/c059-c9f1791e2b.json", "deck/c060-5a6f0d5e52.json", "deck/c061-91841a1766.json", "deck/c062-e97de55c57.json", "deck/c063-2f0623d663.json", "deck/c064-bc29dc9efb.json", "deck/c065-757bd8f56e.json", "deck/c066-aa307a46d2.json", "deck/c067-9a702365dc.json", "deck/p000-a1bea5624c.json", "deck/p001-8e0de406df.json", "deck/p002-be5a86f938.json", "deck/p003-54302c8355.json", "deck/p004-e720940268.json", "deck/p005-27382766c4.json", "deck/p006-b45806b334.json", "deck/p007-cc4e84125f.json", "deck/p008-9f85ace6e1.json", "deck/p009-a5e502f1fd.json", "deck/p010-c6ab78169d.json", "deck/p011-d250a1d4e0.json", "deck/p012-ee7239d773.json", "deck/p013-d73d3d0b80.json", "deck/p014-46bb1de833.json", "deck/p015-ce988bff64.json", "deck/p016-91fdee15e2.json", "deck/p017-1c7e1de308.json", "deck/p018-cdefab26ea.json", "deck/p019-bde7fea034.json", "deck/p020-628bcb32ba.json", "deck/p021-ad8e9349cd.json", "deck/p022-7ee38097c2.json", "deck/p023-5227b38255.json", "deck/p024-49e4d25da5.json", "deck/p025-d4a9fc752b.json", "deck/p026-9fdaea95d5.json", "deck/p027-f63d8273a2.json", "deck/p028-3996244259.json", "deck/p029-47a9071b66.json", "deck/p030-ac31e8102f.json", "deck/p031-75ca2923c4.json", "deck/p032-45595adab8.json", "deck/p033-bc3e2d422a.json", "deck/p034-f0ef73b51a.json", "deck/p035-cc2cca0ec3.json", "deck/p036-c33dea946a.json", "deck/p037-e4fbda5214.json", "deck/p038-4ea73bcde5.json", "deck/p039-649a6f7821.json", "deck/p040-92cfc30f81.json", "deck/p041-ed026aaa15.json"];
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
