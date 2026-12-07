// Crux Drills offline support (written by publish_site.py). Version: 84e894b119f8
const SHELL = "crux-shell-84e894b119f8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-94b12113f7.json", "deck/c001-0695fe2f13.json", "deck/c002-9b4209f27f.json", "deck/c003-d8813cb255.json", "deck/c004-4170ddd37a.json", "deck/c005-1e2c6c47f8.json", "deck/c006-cf82a65c1c.json", "deck/c007-1c10d73084.json", "deck/c008-d39020ee51.json", "deck/c009-41f70bbc13.json", "deck/c010-a761d2834d.json", "deck/c011-193d737c62.json", "deck/c012-ab6b81ddf0.json", "deck/c013-4c843a921f.json", "deck/c014-706c1db716.json", "deck/c015-bd2bfadb92.json", "deck/c016-adbdef302e.json", "deck/c017-da2789ba93.json", "deck/c018-ef5fb35349.json", "deck/c019-d8123e50b2.json", "deck/c020-be80b74e99.json", "deck/c021-81b84cd33b.json", "deck/c022-b9aabf7e71.json", "deck/c023-a2724392cd.json", "deck/c024-ddf7eecb14.json", "deck/c025-fc59d2ae03.json", "deck/c026-9d21471b64.json", "deck/c027-c57d1af593.json", "deck/c028-0adea78bcf.json", "deck/c029-bd6232ae5c.json", "deck/c030-557ba140fa.json", "deck/c031-9db0face74.json", "deck/c032-a66b7c9867.json", "deck/c033-155ca64859.json", "deck/c034-0297365456.json", "deck/c035-c8cb6f7e72.json", "deck/c036-8dce0bd8b7.json", "deck/c037-948dc91bac.json", "deck/c038-56f6e290da.json", "deck/c039-aab47870c1.json", "deck/c040-4e4ef6ffe0.json", "deck/c041-e497d6e196.json", "deck/c042-7ecb108dd5.json", "deck/c043-eec77b521a.json", "deck/c044-5ad583da00.json", "deck/c045-11a940f4bc.json", "deck/c046-38cd2cd71e.json", "deck/c047-6207365cd0.json", "deck/c048-3634f3bfe4.json", "deck/c049-2280688290.json", "deck/c050-ca0df11aa6.json", "deck/c051-70ad9596ca.json", "deck/c052-b9a4d2561c.json", "deck/c053-f6558fd4f5.json", "deck/c054-0916f794ae.json", "deck/c055-f0273172cf.json", "deck/c056-1b3495b5ad.json", "deck/c057-6473621f64.json", "deck/c058-00e5f9c550.json", "deck/c059-058123c312.json", "deck/c060-504e08ac3e.json", "deck/c061-3f77671668.json", "deck/c062-6f6d7a1d13.json", "deck/c063-da1673b3a7.json", "deck/c064-fc22d941ea.json", "deck/c065-0076718549.json", "deck/p000-cdd4f78612.json", "deck/p001-e7811bbe9d.json", "deck/p002-0fdf149ae4.json", "deck/p003-f0161b7c26.json", "deck/p004-d48bcdcbc0.json", "deck/p005-5d93ec4023.json", "deck/p006-f38ac3c0d2.json", "deck/p007-9d4d62f1d4.json", "deck/p008-fd6f06aa70.json", "deck/p009-afb429894a.json", "deck/p010-44ff9a4b6e.json", "deck/p011-46bada3a8d.json", "deck/p012-326b745aff.json", "deck/p013-ddb789db0e.json", "deck/p014-11a385263b.json", "deck/p015-4ec2710cdc.json", "deck/p016-8811af8fa7.json", "deck/p017-64620b8bac.json", "deck/p018-d99a58dc8b.json", "deck/p019-fffe87c71d.json", "deck/p020-849ca6b43d.json", "deck/p021-14cfd8aa15.json", "deck/p022-376cd08481.json", "deck/p023-b996f121aa.json", "deck/p024-120d403901.json", "deck/p025-df574c1394.json", "deck/p026-bccec475bf.json", "deck/p027-ba98cc0e36.json", "deck/p028-1b19c4b2dd.json", "deck/p029-8af0d4dab4.json", "deck/p030-bceca2aad7.json", "deck/p031-56623c8d19.json", "deck/p032-5c9485c087.json", "deck/p033-2913e2ddbe.json", "deck/p034-307eb32111.json", "deck/p035-f0716f3be7.json", "deck/p036-4221b4f537.json", "deck/p037-8039d1da2e.json", "deck/p038-6e395def6c.json", "deck/p039-b495e382b4.json"];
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
