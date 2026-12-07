// Crux Drills offline support (written by publish_site.py). Version: 99e5d819842a
const SHELL = "crux-shell-99e5d819842a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9ab6a2837d.json", "deck/c001-87aac9f08f.json", "deck/c002-157c769989.json", "deck/c003-cb6ea46127.json", "deck/c004-789631d5ed.json", "deck/c005-ac5fc2e2c3.json", "deck/c006-fca45ded72.json", "deck/c007-32a6d75b6f.json", "deck/c008-8670af9d68.json", "deck/c009-6c7814ddc5.json", "deck/c010-94c24c1eea.json", "deck/c011-b7381f1aef.json", "deck/c012-84006a7868.json", "deck/c013-c5d2517b5c.json", "deck/c014-9bb92ddf74.json", "deck/c015-a17bc5b847.json", "deck/c016-432fef0adf.json", "deck/c017-9c13a12422.json", "deck/c018-ee2d759aa0.json", "deck/c019-7f8f6e3954.json", "deck/c020-6de9c4bf11.json", "deck/c021-13128f227e.json", "deck/c022-278b2ad219.json", "deck/c023-f7ff59bf12.json", "deck/c024-d148669c86.json", "deck/c025-73e0570073.json", "deck/c026-7c92bb5b20.json", "deck/c027-61ef4705e4.json", "deck/c028-89e2992ebd.json", "deck/c029-3e190cbbd3.json", "deck/c030-2a0c14d1db.json", "deck/c031-b68d61432d.json", "deck/c032-04f60686c1.json", "deck/c033-9128ba4162.json", "deck/c034-d8731b2b13.json", "deck/c035-04d46db353.json", "deck/c036-7b617875c3.json", "deck/c037-8cd5ba281e.json", "deck/c038-3033fd9851.json", "deck/c039-94961d2d85.json", "deck/c040-8d8ff1451a.json", "deck/c041-4fec6ba1f5.json", "deck/c042-e362093105.json", "deck/c043-7c0dd21126.json", "deck/c044-99f711a50e.json", "deck/c045-a554645e81.json", "deck/c046-642579f451.json", "deck/c047-14416885f6.json", "deck/c048-74fa201093.json", "deck/c049-f7a389f06c.json", "deck/c050-aabc2b883d.json", "deck/c051-3583b90b21.json", "deck/c052-f9e295ccd4.json", "deck/c053-3615887251.json", "deck/c054-cf84e6af6f.json", "deck/c055-49b4105bb9.json", "deck/c056-5bef4280c1.json", "deck/c057-ac8b796491.json", "deck/c058-6c29d97932.json", "deck/c059-e5a6ac9b57.json", "deck/c060-1001b556a5.json", "deck/c061-9504cab579.json", "deck/c062-cb9e48a474.json", "deck/c063-430c47a1ac.json", "deck/c064-341d2aea9d.json", "deck/c065-d9e0764996.json", "deck/c066-6fa7fe7a98.json", "deck/p000-b33c2c9aba.json", "deck/p001-a9c40bbbcc.json", "deck/p002-bd590af0b9.json", "deck/p003-0b09e5ed74.json", "deck/p004-2d4909cd00.json", "deck/p005-3fb2356c1c.json", "deck/p006-5d61e22d3f.json", "deck/p007-ed455279dc.json", "deck/p008-5acd19f94e.json", "deck/p009-4ddd6aa18d.json", "deck/p010-cf763a74b4.json", "deck/p011-3812862c4e.json", "deck/p012-7765125ab4.json", "deck/p013-34dad8da76.json", "deck/p014-7ccf237900.json", "deck/p015-3521b83358.json", "deck/p016-a1f5709101.json", "deck/p017-69bcd2b5c0.json", "deck/p018-940a135e53.json", "deck/p019-bf8e90eddd.json", "deck/p020-d68d47c174.json", "deck/p021-e7a8faf719.json", "deck/p022-11270a648a.json", "deck/p023-d621db9805.json", "deck/p024-a7b0e60129.json", "deck/p025-8756269b22.json", "deck/p026-c568c7f815.json", "deck/p027-8de5824672.json", "deck/p028-bd96e739fd.json", "deck/p029-7e56a139cb.json", "deck/p030-fe1d0932a2.json", "deck/p031-3da7b93fe5.json", "deck/p032-13b26f0c11.json", "deck/p033-4cdb53c4a6.json", "deck/p034-dad32dec2b.json", "deck/p035-c9b13b681e.json", "deck/p036-8a8200c1d5.json", "deck/p037-dec61e069d.json", "deck/p038-867ebbff05.json", "deck/p039-00b1b47f6e.json", "deck/p040-3267e95eff.json"];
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
