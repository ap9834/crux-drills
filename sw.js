// Crux Drills offline support (written by publish_site.py). Version: d0a04b8923f2
const SHELL = "crux-shell-d0a04b8923f2";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b2616283bc.json", "deck/c001-e1d999bb45.json", "deck/c002-ebfe8fb208.json", "deck/c003-4bfb2d4539.json", "deck/c004-fd6cb4508a.json", "deck/c005-60581ccf4e.json", "deck/c006-da9bef7d72.json", "deck/c007-424d8983e3.json", "deck/c008-a1dc3ea547.json", "deck/c009-a70381237a.json", "deck/c010-f1c0cf4271.json", "deck/c011-027bee98bd.json", "deck/c012-fee2b1abce.json", "deck/c013-5705407bfc.json", "deck/c014-9a34678bda.json", "deck/c015-6ad3240e07.json", "deck/c016-40e9dd5dc9.json", "deck/c017-00f501b504.json", "deck/c018-01a6bb463f.json", "deck/c019-6dac332edf.json", "deck/c020-95fce39db4.json", "deck/c021-dd03443c8a.json", "deck/c022-5f21ea4ba3.json", "deck/c023-7932809cfe.json", "deck/c024-7419dbb983.json", "deck/c025-485e53dda7.json", "deck/c026-443b74a449.json", "deck/c027-2ed63b4fe2.json", "deck/c028-4193f36e52.json", "deck/c029-ccd7f7ce9f.json", "deck/c030-0fe1448667.json", "deck/c031-4bdcb09889.json", "deck/c032-a0e270a044.json", "deck/c033-3999ab1fc4.json", "deck/c034-fa01a99e4b.json", "deck/c035-e28b0d1f1c.json", "deck/c036-7bb678e06f.json", "deck/c037-0871733e57.json", "deck/c038-848cce31ac.json", "deck/c039-b3bf24e874.json", "deck/c040-a006c7d236.json", "deck/c041-40a60542fd.json", "deck/c042-61975c0972.json", "deck/c043-6b7d3bef0a.json", "deck/c044-98bb142ab9.json", "deck/c045-d4f649199f.json", "deck/c046-49b1ad38f7.json", "deck/c047-526b5c73eb.json", "deck/c048-d0cce14ccc.json", "deck/c049-8771048d64.json", "deck/c050-da1d529161.json", "deck/c051-cb3130cd7d.json", "deck/c052-f12f713016.json", "deck/c053-ed54f3948d.json", "deck/c054-a1adc75448.json", "deck/c055-a17dedf8e2.json", "deck/c056-08ec1a8844.json", "deck/c057-9b045492b3.json", "deck/c058-aa4ad78226.json", "deck/c059-0fb7d39701.json", "deck/c060-df62842b67.json", "deck/c061-e5e22c189c.json", "deck/c062-a4c6162b67.json", "deck/c063-cfed70e2ae.json", "deck/p000-e2da42d8e9.json", "deck/p001-4e01e4a1d5.json", "deck/p002-ba49f7a3df.json", "deck/p003-aaeccb86f1.json", "deck/p004-1a25794938.json", "deck/p005-2d26141810.json", "deck/p006-8027767709.json", "deck/p007-18ffe0e5b7.json", "deck/p008-2442921155.json", "deck/p009-10d724f6ed.json", "deck/p010-0ec1db492e.json", "deck/p011-102e4d2895.json", "deck/p012-03a1bdfba1.json", "deck/p013-36c9f3273f.json", "deck/p014-dae782cb16.json", "deck/p015-ce62ee7643.json", "deck/p016-d3a8433278.json", "deck/p017-1ed264980e.json", "deck/p018-d505506c72.json", "deck/p019-ed793fc9b7.json", "deck/p020-0c2a7f8932.json", "deck/p021-c050692e7e.json", "deck/p022-7fcbf04e87.json", "deck/p023-eaab1fcf6f.json", "deck/p024-89df5e50f3.json", "deck/p025-8478d24d75.json", "deck/p026-c9e67dd545.json", "deck/p027-44968d08d5.json", "deck/p028-a5d78c01d8.json", "deck/p029-e27dbcab22.json", "deck/p030-938e689e6d.json", "deck/p031-49962a7f1d.json", "deck/p032-18f5a5ef32.json", "deck/p033-f5a51b6108.json", "deck/p034-cbc7d9ce7c.json", "deck/p035-5d504d18b0.json", "deck/p036-5144665195.json", "deck/p037-61f843ce19.json"];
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
