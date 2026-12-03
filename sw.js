// Crux Drills offline support (written by publish_site.py). Version: e079de0f95d1
const SHELL = "crux-shell-e079de0f95d1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-e9f2ab9931.json", "deck/c001-38d736dfc3.json", "deck/c002-ca863228b0.json", "deck/c003-98e29e7c8e.json", "deck/c004-f453f9a336.json", "deck/c005-bac991015d.json", "deck/c006-555efec5d3.json", "deck/c007-65fb91066a.json", "deck/c008-bc83d4b92d.json", "deck/c009-c34e71201f.json", "deck/c010-e80845e129.json", "deck/c011-001b38e792.json", "deck/c012-9a5262283b.json", "deck/c013-365ba3331a.json", "deck/c014-3259c0f9bd.json", "deck/c015-d243c63479.json", "deck/c016-69ae82dc08.json", "deck/c017-d4f48ae33b.json", "deck/c018-6a7b685aa6.json", "deck/c019-74ac37fadd.json", "deck/c020-988b214534.json", "deck/c021-ee735026ed.json", "deck/c022-f5c9022e72.json", "deck/c023-1f2a71fd47.json", "deck/c024-bc95b0072e.json", "deck/c025-3c4f6161b9.json", "deck/c026-d0d7b2f508.json", "deck/c027-80af33757b.json", "deck/c028-540d32b486.json", "deck/c029-f4ba6fdf1e.json", "deck/c030-0cfe40a481.json", "deck/c031-9086a342f5.json", "deck/c032-a56be0dd88.json", "deck/c033-7472b1e57a.json", "deck/c034-03b3a007bc.json", "deck/c035-3a444e3703.json", "deck/c036-5fd0b7dcd0.json", "deck/c037-2c55dfc8a5.json", "deck/c038-f1fd3f4cc8.json", "deck/c039-4e80b776f7.json", "deck/c040-adf1c60e2b.json", "deck/c041-b30329fbfb.json", "deck/c042-1ad30ca215.json", "deck/c043-127311f664.json", "deck/c044-abc90a365e.json", "deck/c045-219ad23388.json", "deck/c046-46f603369e.json", "deck/c047-c9f3563be1.json", "deck/c048-2481f69e6e.json", "deck/c049-47e07b2970.json", "deck/c050-cee33ec77d.json", "deck/p000-1f2713d3ec.json", "deck/p001-fad2c63d40.json", "deck/p002-00bac952ed.json", "deck/p003-1d8e040438.json", "deck/p004-d0735c410f.json", "deck/p005-b473452c7a.json", "deck/p006-a880a54fc7.json", "deck/p007-3c23ca4d11.json", "deck/p008-88d207e4c7.json", "deck/p009-231e66aafb.json", "deck/p010-d5ef9f4aff.json", "deck/p011-dd06df6af6.json", "deck/p012-21a28cc999.json", "deck/p013-032e5388cc.json", "deck/p014-bc7adc6a1e.json", "deck/p015-567dac2dca.json", "deck/p016-f1f9caab9a.json", "deck/p017-50319a34e6.json", "deck/p018-0347e4fbb2.json", "deck/p019-aca261ab62.json", "deck/p020-cb25137252.json", "deck/p021-b2d8733713.json", "deck/p022-11a3e9d83a.json", "deck/p023-e2efdddf2f.json", "deck/p024-216a6fd560.json", "deck/p025-b4b5315cf6.json", "deck/p026-356bfa8ca9.json"];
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
