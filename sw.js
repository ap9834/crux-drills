// Crux Drills offline support (written by publish_site.py). Version: d026ee0af742
const SHELL = "crux-shell-d026ee0af742";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-69c88774da.json", "deck/c001-cb8ec0295c.json", "deck/c002-0e086d0c16.json", "deck/c003-74401ec485.json", "deck/c004-5f7f1f115b.json", "deck/c005-b0da2c9cb1.json", "deck/c006-e3debf5a3b.json", "deck/c007-449af370df.json", "deck/c008-24cd3c4b7c.json", "deck/c009-b191407952.json", "deck/c010-d29be65dee.json", "deck/c011-fcdb7e0107.json", "deck/c012-79c1738747.json", "deck/c013-1ed4c00209.json", "deck/c014-284c74f451.json", "deck/c015-b7266d964e.json", "deck/c016-2a0a397b21.json", "deck/c017-44fd0b04a9.json", "deck/c018-bc84fe47a1.json", "deck/c019-5974f0eb87.json", "deck/c020-2ba121c863.json", "deck/c021-fd0578f989.json", "deck/c022-f25e09fb3e.json", "deck/c023-a8893f5e69.json", "deck/c024-3bbb0c26f8.json", "deck/c025-6ee7e21c70.json", "deck/c026-5449e40207.json", "deck/c027-29829dc761.json", "deck/c028-af98bd8b0e.json", "deck/c029-2b1214a3f4.json", "deck/c030-b718d5dc2c.json", "deck/c031-2c28bc7eec.json", "deck/c032-5fb411a747.json", "deck/c033-62b8c2ff3a.json", "deck/c034-483f5102ac.json", "deck/c035-e88fdfa7d0.json", "deck/c036-f50873739f.json", "deck/c037-f3f8cb07be.json", "deck/c038-b3a999d199.json", "deck/c039-3e7ad40089.json", "deck/c040-4f1620c87f.json", "deck/c041-d66cc86a63.json", "deck/c042-d24783e05e.json", "deck/c043-c64ba3a0e8.json", "deck/c044-333e073dce.json", "deck/c045-0073fde828.json", "deck/c046-4957b93942.json", "deck/c047-36843251a9.json", "deck/c048-77d19a0829.json", "deck/c049-1dfaccd3eb.json", "deck/c050-abbab7d02f.json", "deck/c051-824fe31c8c.json", "deck/c052-fac8a2ebac.json", "deck/c053-2bebbd17f3.json", "deck/c054-a38dc40f13.json", "deck/c055-ab79f57fac.json", "deck/c056-f3fa965f13.json", "deck/c057-8d989c9cf1.json", "deck/c058-2446817bda.json", "deck/c059-615db86e09.json", "deck/p000-994c588206.json", "deck/p001-8f79c821ad.json", "deck/p002-5c19fb3901.json", "deck/p003-1efe53f6e7.json", "deck/p004-126b2a2d12.json", "deck/p005-149cd15eab.json", "deck/p006-ba527bf4e8.json", "deck/p007-5cdaf260f7.json", "deck/p008-3c1737c184.json", "deck/p009-565328c9fd.json", "deck/p010-44af5c938b.json", "deck/p011-a70358f302.json", "deck/p012-73bb1a3bf2.json", "deck/p013-4b6dfb2d6b.json", "deck/p014-d798307378.json", "deck/p015-f0904fc9fa.json", "deck/p016-73fbb800ff.json", "deck/p017-84362f3ce3.json", "deck/p018-ded67bc7f9.json", "deck/p019-f6246ebfe5.json", "deck/p020-7f9ed4d065.json", "deck/p021-42db0db422.json", "deck/p022-158d66bb95.json", "deck/p023-ba24f77ba3.json", "deck/p024-c3bca61d7a.json", "deck/p025-7d7d757384.json", "deck/p026-b4f287bf3b.json", "deck/p027-6df071c5bc.json", "deck/p028-b235405b89.json", "deck/p029-b7da2a855b.json", "deck/p030-ceac15e106.json", "deck/p031-36d0fb54a6.json", "deck/p032-ebd069b4d4.json", "deck/p033-02dda9f70b.json", "deck/p034-324cc25640.json"];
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
