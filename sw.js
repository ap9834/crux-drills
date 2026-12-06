// Crux Drills offline support (written by publish_site.py). Version: 0a0b2f7f9f0e
const SHELL = "crux-shell-0a0b2f7f9f0e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-25b422d5b7.json", "deck/c001-7a38d91d82.json", "deck/c002-0ef59e8dc7.json", "deck/c003-b0f229c48e.json", "deck/c004-9414edd9ea.json", "deck/c005-6132db779b.json", "deck/c006-a0bfc70c87.json", "deck/c007-6379972660.json", "deck/c008-35ce35a3f5.json", "deck/c009-d94d99632b.json", "deck/c010-1003a574c3.json", "deck/c011-82440774e9.json", "deck/c012-7164aad07b.json", "deck/c013-08af8b7896.json", "deck/c014-60a165eefe.json", "deck/c015-77f7703aa6.json", "deck/c016-732c1ab187.json", "deck/c017-2deda457ae.json", "deck/c018-1451591dab.json", "deck/c019-2c79a0c7d6.json", "deck/c020-aa3a4bb080.json", "deck/c021-8d1914c81c.json", "deck/c022-dd66a8b52c.json", "deck/c023-6672b30d63.json", "deck/c024-49b38f2f72.json", "deck/c025-c04147d2ed.json", "deck/c026-5ed0e3427e.json", "deck/c027-bec2e3811c.json", "deck/c028-3c3ed32562.json", "deck/c029-2b4b37047f.json", "deck/c030-bafc793906.json", "deck/c031-385936e457.json", "deck/c032-b2744e4f25.json", "deck/c033-15d3565243.json", "deck/c034-52aaff4aad.json", "deck/c035-098650917d.json", "deck/c036-f4a7595718.json", "deck/c037-36fc6e389d.json", "deck/c038-cedecbde5c.json", "deck/c039-107a7d6704.json", "deck/c040-8f855fa6be.json", "deck/c041-56f0f6a38b.json", "deck/c042-a6b0e2afab.json", "deck/c043-c419b844ad.json", "deck/c044-f62127a1cb.json", "deck/c045-11ca15446b.json", "deck/c046-a4454f2549.json", "deck/c047-30fef16efa.json", "deck/c048-b27087e777.json", "deck/c049-4111751ca2.json", "deck/c050-54eaf357c7.json", "deck/c051-c4bd7f8f8d.json", "deck/c052-523cfce188.json", "deck/c053-9cb79437da.json", "deck/c054-bc01065d84.json", "deck/c055-02f78b0b34.json", "deck/c056-551bb9ace1.json", "deck/c057-e448650bcb.json", "deck/c058-735c129dae.json", "deck/c059-36174dff43.json", "deck/c060-1288b5b3d8.json", "deck/c061-c1c8a0b54b.json", "deck/c062-4a592f1bca.json", "deck/c063-f1957b8b54.json", "deck/p000-4a9bfd89e9.json", "deck/p001-5820b04931.json", "deck/p002-449b7a8538.json", "deck/p003-81ad4e021e.json", "deck/p004-66b21de8cd.json", "deck/p005-945063baf5.json", "deck/p006-7060ad31c5.json", "deck/p007-636470012d.json", "deck/p008-25118f8bd9.json", "deck/p009-ad0cefd34a.json", "deck/p010-0ec1db492e.json", "deck/p011-7ab82bf803.json", "deck/p012-b3c7850a26.json", "deck/p013-f1f86f5b90.json", "deck/p014-5832fbf66f.json", "deck/p015-0a2e0bfdf3.json", "deck/p016-39b1cec05e.json", "deck/p017-9923c753fd.json", "deck/p018-39787d65e7.json", "deck/p019-ad9ed4629e.json", "deck/p020-66223dd9e7.json", "deck/p021-8c08dc38fa.json", "deck/p022-d1aaa03125.json", "deck/p023-f4f2ca7933.json", "deck/p024-2809b2bbd3.json", "deck/p025-0064717afa.json", "deck/p026-f8f045d0b3.json", "deck/p027-340899decb.json", "deck/p028-3911ded13d.json", "deck/p029-2280f11894.json", "deck/p030-6b5f20da03.json", "deck/p031-df9c20daf2.json", "deck/p032-43215a4ba8.json", "deck/p033-2e8dca44a3.json", "deck/p034-365959c83d.json", "deck/p035-4892542862.json", "deck/p036-7cdf5705a5.json", "deck/p037-2a1739b980.json"];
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
